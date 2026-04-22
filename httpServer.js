const http = require("http");

function startHttpServer(clients, messages) {

    const server = http.createServer((req, res) => {

        if (req.url === "/stats") {

            res.writeHead(200, {
                "Content-Type": "application/json"
            });

            res.end(JSON.stringify({
                activeClients: clients.length,
                ipAddresses: clients.map(c => c.remoteAddress),
                messageCount: messages.length,
                messages: messages
            }, null, 2));

        } else {
            res.end("404");
        }
    });

    server.listen(8080, () => {
        console.log("HTTP server running on 8080");
    });
}

module.exports = startHttpServer;