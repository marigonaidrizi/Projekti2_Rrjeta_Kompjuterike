const net = require("net");

const client = net.createConnection({
    host: "192.168.0.23",
    port: 1200
}, () => {
    console.log("Connected");

    process.stdin.on("data", (data) => {
        client.write(data.toString().trim());
    });
});

client.on("data", (data) => {
    console.log("Server:", data.toString());
});

client.on("close", () => {
    console.log("Disconnected");
});