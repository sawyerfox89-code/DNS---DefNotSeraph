import { createServer } from "node:http";
import { WebSocketServer } from "ws";
import { server as wisp, logging } from "@mercuryworkshop/wisp-js/server";

logging.set_level(logging.NONE);

Object.assign(wisp.options, {
    allow_udp_streams: false,
    hostname_blacklist: [
        /example\.com/,
        /localhost/,
        /127\.0\.0\.1/,
        /0\.0\.0\.0/,
        /\[::1\]/,
        /10\.\d+\.\d+\.\d+/,
        /172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+/,
        /192\.168\.\d+\.\d+/,
    ],
    dns_servers: ["1.1.1.3", "1.0.0.3"],
});

const ALLOWED_ORIGIN = "https://sawyerfox89-code.github.io";

const httpServer = createServer((req, res) => {
    res.setHeader("Access-Control-Allow-Origin", ALLOWED_ORIGIN);
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
    res.setHeader("Cross-Origin-Embedder-Policy", "require-corp");

    if (req.method === "OPTIONS") {
        res.writeHead(204);
        res.end();
        return;
    }

    res.writeHead(200, { "Content-Type": "text/plain" });
    res.end("Seraph Wisp Backend - WebSocket endpoint at /wisp/");
});

const wss = new WebSocketServer({ noServer: true });

httpServer.on("upgrade", (req, socket, head) => {
    const origin = req.headers.origin;
    if (origin && origin !== ALLOWED_ORIGIN) {
        console.log(`Rejected connection from origin: ${origin}`);
        socket.destroy();
        return;
    }

    if (req.url?.endsWith("/wisp/")) {
        wss.handleUpgrade(req, socket, head, (ws) => {
            wisp.routeRequest(req, socket, head);
        });
    } else {
        socket.destroy();
    }
});

const PORT = parseInt(process.env.PORT || "8080", 10);

httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Wisp backend listening on port ${PORT}`);
    console.log(`Allowed origin: ${ALLOWED_ORIGIN}`);
    console.log(`WebSocket endpoint: wss://<your-domain>/wisp/`);
});

process.on("SIGINT", () => {
    console.log("Shutting down...");
    httpServer.close(() => process.exit(0));
});

process.on("SIGTERM", () => {
    console.log("Shutting down...");
    httpServer.close(() => process.exit(0));
});