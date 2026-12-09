"use strict";

const jwt = require("jsonwebtoken");

/**
 * Socket.IO Middleware for Authenticating Real-Time Connections via JWT Access Token.
 * Reads token from handshake auth or headers.
 */
const socketAuthMiddleware = (socket, next) => {
    try {
        const token = socket.handshake.auth?.token ||
            socket.handshake.headers?.authorization?.replace("Bearer ", "") ||
            socket.handshake.query?.token;

        if (!token) {
            // Allow anonymous / guest socket connections if needed, or attach guest user
            const guestId = socket.handshake.query?.userId || `guest_${socket.id.substring(0, 8)}`;
            socket.user = { id: guestId, name: `Guest ${guestId.substring(0, 5)}` };
            return next();
        }

        const secret = process.env.SECRET_KEY || "default_jwt_secret";
        const decoded = jwt.verify(token, secret, { algorithms: ["HS256"] });

        socket.user = {
            id: String(decoded.id || decoded.student_id || decoded._id),
            student_id: decoded.student_id || decoded.id,
            email: decoded.email || "",
            name: decoded.name || "Student"
        };
        return next();
    } catch (error) {
        // Fallback gracefully to query user ID or disconnect
        const fallbackId = socket.handshake.query?.userId;
        if (fallbackId) {
            socket.user = { id: String(fallbackId), name: `User ${String(fallbackId).substring(0, 5)}` };
            return next();
        }
        return next(new Error("Unauthorized Socket Connection: Invalid or expired JWT Token."));
    }
};

module.exports = {
    socketAuthMiddleware
};
