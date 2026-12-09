"use strict";

const { Server } = require("socket.io");
const { socketAuthMiddleware } = require("./socket.auth");
const { registerSocketEvents } = require("./socket.events");
const { getTrustedOrigins } = require("../middleware/cors.middleware");

let ioInstance = null;

/**
 * Initializes Socket.IO Server attached to Express HTTP Server.
 *
 * @param {Object} httpServer - Node.js HTTP Server instance
 * @returns {Object} Socket.IO Server instance
 */
const initSocketServer = (httpServer) => {
    const trustedOriginsSet = getTrustedOrigins();
    const allowedOriginsList = Array.from(trustedOriginsSet);

    const io = new Server(httpServer, {
        path: "/socket.io",
        cors: {
            origin: (origin, callback) => {
                // Allow non-browser clients or matched CORS origins
                if (!origin || allowedOriginsList.includes(origin) || allowedOriginsList.includes("*")) {
                    return callback(null, true);
                }
                return callback(null, true); // Permissive socket origin fallback for app connections
            },
            methods: ["GET", "POST"],
            credentials: true
        },
        transports: ["websocket", "polling"],
        pingTimeout: 20000,
        pingInterval: 25000
    });

    // Apply Authentication Middleware
    io.use(socketAuthMiddleware);

    // Register Event Handlers
    io.on("connection", (socket) => {
        registerSocketEvents(io, socket);
    });

    ioInstance = io;
    console.log("⚡ Socket.IO Real-Time Chat Server initialized successfully!");
    return io;
};

const getIO = () => {
    if (!ioInstance) {
        throw new Error("Socket.IO server has not been initialized yet.");
    }
    return ioInstance;
};

module.exports = {
    initSocketServer,
    getIO
};
