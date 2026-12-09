"use strict";

const mongoose = require("mongoose");

/**
 * ============================================================================
 * MBBS BACKEND 2 - MULTI-DATABASE CONNECTION REGISTRY & STRICT ISOLATION RULES
 * ============================================================================
 * 1. mbbs-neet (Default connection): ONLY student auth (`neet-auth`, `authsessions`).
 *    -> NEVER register or create blog, university, invite, CSE, or UCAT models here!
 * 2. blog (blogConnection): Dedicated database for blog posts and content.
 * 3. CSE (cseConnection): Dedicated database for universities, countries, courses, QAs.
 * 4. mbbs-UCAT (ucatConnection): Dedicated database for GAMSAT, ISAT, MCAT test modules.
 * 5. chat (chatConnection): Dedicated database for conversations, messages, blocks, bans.
 * 6. Invites (inviteConnection): Dedicated database for university-credentials, profiles, invites.
 * ============================================================================
 */

// Dedicated CSE database connection
const cseConnection = mongoose.createConnection();

// Dedicated Blog database connection
const blogConnection = mongoose.createConnection();

// Dedicated UCAT database connection
const ucatConnection = mongoose.createConnection();

// Dedicated Chat database connection for all real-time chat processing
const chatConnection = mongoose.createConnection();

// Dedicated Invites database connection
const inviteConnection = mongoose.createConnection();

const HIGH_CONCURRENCY_POOL_OPTIONS = {
    maxPoolSize: 100,
    minPoolSize: 2,
    maxIdleTimeMS: 30000,
    socketTimeoutMS: 45000,
    serverSelectionTimeoutMS: 15000,
    heartbeatFrequencyMS: 10000,
    autoIndex: process.env.NODE_ENV !== "production"
};

const connectDatabases = async () => {
    const connectionString = process.env.CONNECTION_STRING;

    if (!connectionString) {
        throw new Error("CONNECTION_STRING is not configured.");
    }

    try {
        // Connect all databases in parallel for blazing fast initialization
        await Promise.all([
            mongoose.connection.readyState === 0
                ? mongoose.connect(connectionString, {
                    ...HIGH_CONCURRENCY_POOL_OPTIONS,
                    dbName: "mbbs-neet"
                })
                : Promise.resolve(),

            cseConnection.readyState === 0
                ? cseConnection.openUri(connectionString, {
                    ...HIGH_CONCURRENCY_POOL_OPTIONS,
                    dbName: "CSE"
                })
                : Promise.resolve(),

            blogConnection.readyState === 0
                ? blogConnection.openUri(connectionString, {
                    ...HIGH_CONCURRENCY_POOL_OPTIONS,
                    dbName: "blog"
                })
                : Promise.resolve(),

            ucatConnection.readyState === 0
                ? ucatConnection.openUri(connectionString, {
                    ...HIGH_CONCURRENCY_POOL_OPTIONS,
                    dbName: "mbbs-UCAT"
                })
                : Promise.resolve(),

            chatConnection.readyState === 0
                ? chatConnection.openUri(connectionString, {
                    ...HIGH_CONCURRENCY_POOL_OPTIONS,
                    dbName: "chat"
                })
                : Promise.resolve(),

            inviteConnection.readyState === 0
                ? inviteConnection.openUri(connectionString, {
                    ...HIGH_CONCURRENCY_POOL_OPTIONS,
                    dbName: "Invites"
                })
                : Promise.resolve()
        ]);

        return {
            neetDatabase: mongoose.connection.name,
            cseDatabase: cseConnection.name,
            blogDatabase: blogConnection.name,
            ucatDatabase: ucatConnection.name,
            chatDatabase: chatConnection.name,
            inviteDatabase: inviteConnection.name
        };
    } catch (error) {
        await Promise.allSettled([
            mongoose.connection.readyState !== 0
                ? mongoose.disconnect()
                : Promise.resolve(),

            cseConnection.readyState !== 0
                ? cseConnection.close()
                : Promise.resolve(),

            blogConnection.readyState !== 0
                ? blogConnection.close()
                : Promise.resolve(),

            ucatConnection.readyState !== 0
                ? ucatConnection.close()
                : Promise.resolve(),

            chatConnection.readyState !== 0
                ? chatConnection.close()
                : Promise.resolve(),

            inviteConnection.readyState !== 0
                ? inviteConnection.close()
                : Promise.resolve()
        ]);

        throw error;
    }
};

const disconnectDatabases = async () => {
    await Promise.allSettled([
        mongoose.connection.readyState !== 0
            ? mongoose.disconnect()
            : Promise.resolve(),

        cseConnection.readyState !== 0
                ? cseConnection.close()
                : Promise.resolve(),

        blogConnection.readyState !== 0
                ? blogConnection.close()
                : Promise.resolve(),

        ucatConnection.readyState !== 0
                ? ucatConnection.close()
                : Promise.resolve(),

        chatConnection.readyState !== 0
                ? chatConnection.close()
                : Promise.resolve(),

        inviteConnection.readyState !== 0
                ? inviteConnection.close()
                : Promise.resolve()
    ]);
};

module.exports = {
    cseConnection,
    blogConnection,
    ucatConnection,
    chatConnection,
    inviteConnection,
    connectDatabases,
    disconnectDatabases
};
