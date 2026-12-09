"use strict";

const express = require("express");
const http = require("http");
const dotenv = require("dotenv");
const path = require("path");

// Load Environment Variables (config.env or .env)
dotenv.config({ path: path.join(__dirname, "config", "config.env") });
dotenv.config();

const app = require("./app");
const { connectDatabases, disconnectDatabases } = require("./config/database");
const { initSocketServer } = require("./socket/socket.server");

const defaultPort = parseInt(process.env.PORT || "3000", 10);

// Create HTTP Server & Initialize Socket.IO Real-Time Chat Engine
const httpServer = http.createServer(app);
initSocketServer(httpServer);

// Keep track of active sockets for instant graceful termination
const activeSockets = new Set();
httpServer.on("connection", (socket) => {
    activeSockets.add(socket);
    socket.on("close", () => activeSockets.delete(socket));
});

/**
 * Listens on target port with automatic dynamic fallback to next free port if occupied.
 */
const listenWithPortFallback = (server, startPort, host = "0.0.0.0") => {
    return new Promise((resolve, reject) => {
        let currentPort = startPort;

        const onError = (err) => {
            if (err.code === "EADDRINUSE") {
                console.log(`⚠️ Port ${currentPort} is currently in use. Auto-switching to port ${currentPort + 1}...`);
                currentPort += 1;
                server.listen(currentPort, host);
            } else {
                server.removeListener("listening", onListening);
                reject(err);
            }
        };

        const onListening = () => {
            server.removeListener("error", onError);
            resolve(currentPort);
        };

        server.on("error", onError);
        server.once("listening", onListening);

        server.listen(currentPort, host);
    });
};

const startServer = async () => {
    try {
        const databases = await connectDatabases();

        console.log(`NEET database connected: ${databases.neetDatabase}`);
        console.log(`CSE database connected: ${databases.cseDatabase}`);
        console.log(`Blog database connected: ${databases.blogDatabase}`);
        console.log(`UCAT database connected: ${databases.ucatDatabase}`);
        console.log(`Chat database connected: ${databases.chatDatabase}`);

        // Dynamically bind to defaultPort or next available free port
        const actualPort = await listenWithPortFallback(httpServer, defaultPort, "0.0.0.0");

        if (actualPort !== defaultPort) {
            console.log(`💡 Local environment note: Server port switched from ${defaultPort} to ${actualPort}.`);
        }
        console.log(`🚀 Server running on http://localhost:${actualPort} (Docs: http://localhost:${actualPort}/api-docs)`);

        let isShuttingDown = false;

        const shutdown = async (signal) => {
            if (isShuttingDown) return;
            isShuttingDown = true;

            console.log(`\n🛑 ${signal} received. Instantly closing server and database connections...`);

            // Hard exit fallback timer (1 second max timeout)
            const forceTimer = setTimeout(() => {
                process.exit(0);
            }, 1000);
            forceTimer.unref();

            try {
                // Destroy active Keep-Alive & WebSocket sockets immediately
                for (const socket of activeSockets) {
                    socket.destroy();
                }

                // Close Socket.IO instance
                try {
                    const { getIO } = require("./socket/socket.server");
                    const io = getIO();
                    if (io) io.close();
                } catch (_) {}

                // Close HTTP Server
                if (httpServer.listening) {
                    httpServer.close();
                }

                // Close MongoDB connections cleanly
                await disconnectDatabases();
                console.log("✔ All database connections closed cleanly.");
            } catch (error) {
                console.error("Error during shutdown:", error.message);
            } finally {
                process.exit(0);
            }
        };

        process.once("SIGTERM", () => shutdown("SIGTERM"));
        process.once("SIGINT", () => shutdown("SIGINT"));

    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();
