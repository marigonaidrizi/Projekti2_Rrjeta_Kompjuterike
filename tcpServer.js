const net = require("net");
const fs = require("fs");
const { exec } = require("child_process");
const startHttpServer = require("./httpServer");


const HOST = "192.168.0.23";
const PORT = 1200;


const FILE_DIR = "./files";// folderi ku ruhen file-at


if (!fs.existsSync(FILE_DIR)) {
    fs.mkdirSync(FILE_DIR);
}


let clients = [];// lista e klienteve aktiv


let messages = [];// lista e mesazheve 


startHttpServer(clients, messages);// start HTTP server paralel


const ADMIN_PASSWORD = "1234";


const MAX_CLIENTS = 3;


// krijimi i TCP serverit
const server = net.createServer((socket) => {

    console.log("Klient u lidh");

    // nese serveri eshte full
    if (clients.length >= MAX_CLIENTS) {
        socket.write("Server full");
        socket.end();
        return;
    }

    clients.push(socket);

    // pyet a eshte admin
    socket.write("Are you admin? yes/no: ");
    socket.stage = "role";

    // timeout 3 minuta
    socket.setTimeout(180000);

    socket.on("timeout", () => {
        socket.write("Disconnected due to inactivity");
        socket.end();
    });

    socket.on("data", (data) => {

        const msg = data.toString().trim();

        // ================= ZGJEDHJA E ROLIT =================
        if (socket.stage === "role") {

            if (msg.toLowerCase() === "yes") {
                socket.write("Enter admin password: ");
                socket.stage = "password";
                return;
            } else {
                socket.role = "user";
                socket.stage = "ready";
                socket.write("Connected as user\n");
                return;
            }
        }

        // ================= PASSWORD ADMIN =================
        if (socket.stage === "password") {

            if (msg === ADMIN_PASSWORD) {
                socket.role = "admin";
                socket.stage = "ready";
                socket.write("Connected as admin\n");
            } else {
                socket.write("Wrong password\n");
                socket.end();
            }
            return;
        }

        // ================= KOMANDAT =================
        const parts = msg.split(" ");
        const cmd = parts[0];

        // ruaj mesazhet
        messages.push({
            ip: socket.remoteAddress,
            role: socket.role,
            msg,
            time: new Date().toISOString()
        });

        // user delay 2 sekonda
        const delay = socket.role === "admin" ? 0 : 2000;

        setTimeout(() => {

            // ===== READ COMMANDS =====
            if (cmd === "/list") {
                const files = fs.readdirSync(FILE_DIR);
                socket.write(files.join("\n") || "No files");
            }

            else if (cmd === "/read") {
                const file = FILE_DIR + "/" + parts[1];

                if (fs.existsSync(file)) {
                    socket.write(fs.readFileSync(file, "utf-8"));
                } else {
                    socket.write("File not found");
                }
            }

            else if (cmd === "/download") {
                const file = FILE_DIR + "/" + parts[1];

                if (fs.existsSync(file)) {
                    socket.write(fs.readFileSync(file));
                } else {
                    socket.write("File not found");
                }
            }

            else if (cmd === "/search") {
                const key = parts[1];
                const files = fs.readdirSync(FILE_DIR);

                const result = files.filter(f => f.includes(key));
                socket.write(result.join("\n") || "No match");
            }

            else if (cmd === "/info") {
                const file = FILE_DIR + "/" + parts[1];

                if (fs.existsSync(file)) {
                    const st = fs.statSync(file);

                    socket.write(JSON.stringify({
                        size: st.size,
                        created: st.birthtime,
                        modified: st.mtime
                    }, null, 2));
                } else {
                    socket.write("File not found");
                }
            }

            // ===== ADMIN ONLY =====
            else if (cmd === "/upload") {

                if (socket.role !== "admin") {
                    socket.write("No permission");
                    return;
                }

                const file = FILE_DIR + "/" + parts[1];
                const content = parts.slice(2).join(" ");

                fs.writeFileSync(file, content);
                socket.write("File uploaded");
            }

            else if (cmd === "/delete") {

                if (socket.role !== "admin") {
                    socket.write("No permission");
                    return;
                }

                const file = FILE_DIR + "/" + parts[1];

                if (fs.existsSync(file)) {
                    fs.unlinkSync(file);
                    socket.write("File deleted");
                } else {
                    socket.write("File not found");
                }
            }

            else if (cmd === "/exec") {

                if (socket.role !== "admin") {
                    socket.write("No permission");
                    return;
                }

                exec(parts.slice(1).join(" "), (err, stdout, stderr) => {
                    if (err) return socket.write("Error");
                    socket.write(stdout || stderr);
                });
            }

            else {
                socket.write("Unknown command");
            }

        }, delay);

    });

    // kur klienti largohet
    socket.on("end", () => {
        clients = clients.filter(c => c !== socket);
    });

});

// start server
server.listen(PORT, HOST, () => {
    console.log(`Server running on ${HOST}:${PORT}`);
});