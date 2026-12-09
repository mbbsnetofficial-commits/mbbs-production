const jwt = require("jsonwebtoken");
const Auth = require("../models/Auth");
const AuthSession = require("../models/AuthSession");

// High-performance in-memory cache for validated access token sessions (15s TTL)
// Drastically eliminates database roundtrip latency (MongoDB Atlas remote queries) on high-frequency and parallel API calls
const sessionAuthCache = new Map();
const SESSION_CACHE_TTL_MS = 15 * 1000;

function getCachedSession(cacheKey) {
    const entry = sessionAuthCache.get(cacheKey);
    if (entry && (Date.now() - entry.timestamp < SESSION_CACHE_TTL_MS)) {
        return entry.data;
    }
    return null;
}

function setCachedSession(cacheKey, data) {
    if (sessionAuthCache.size > 5000) {
        const firstKey = sessionAuthCache.keys().next().value;
        sessionAuthCache.delete(firstKey);
    }
    sessionAuthCache.set(cacheKey, { data, timestamp: Date.now() });
}

function invalidateSessionCache(sessionId = null, userId = null) {
    if (!sessionId && !userId) {
        sessionAuthCache.clear();
        return;
    }
    for (const [key] of sessionAuthCache.entries()) {
        if ((sessionId && key.includes(String(sessionId))) || (userId && key.includes(String(userId)))) {
            sessionAuthCache.delete(key);
        }
    }
}

exports.invalidateSessionCache = invalidateSessionCache;

exports.protect = async (req, res, next) => {
    try {
        let token;
        if (req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
            token = req.headers.authorization.split(" ")[1];
        }
        
        if (!token) {
            return res.status(401).json({ status: "fail", message: "Token missing. Please login." });
        }

        // Verify JWT signature using shared SECRET_KEY
        const decoded = jwt.verify(token, process.env.SECRET_KEY, { algorithms: ["HS256"] });
        
        if (decoded.token_type !== "access" || !decoded.id || !decoded.session_id) {
            return res.status(401).json({ status: "fail", message: "Invalid access token structure." });
        }

        const cacheKey = `${decoded.id}_${decoded.session_id}_${decoded.token_version ?? 0}`;
        const cached = getCachedSession(cacheKey);

        let user;
        if (cached) {
            user = cached.user;
        } else {
            // Verify user status in DB
            user = await Auth.findById(decoded.id).select("student_id token_version is_active").lean();
            if (!user || user.is_active === false || (decoded.token_version ?? 0) !== (user.token_version ?? 0)) {
                return res.status(401).json({ status: "fail", message: "Session expired or user inactive." });
            }

            // Verify active session in DB
            const activeSession = await AuthSession.exists({
                _id: decoded.session_id,
                user_id: decoded.id,
                is_revoked: false,
                expires_at: { $gt: new Date() }
            });

            if (!activeSession) {
                return res.status(401).json({ status: "fail", message: "Session has been revoked." });
            }

            setCachedSession(cacheKey, { user });
        }

        // Attach user info to req
        req.user = {
            id: decoded.id,
            student_id: decoded.student_id || user.student_id,
            organization_id: decoded.organization_id || decoded.organizationId || decoded.id,
            organizationId: decoded.organizationId || decoded.organization_id || decoded.id,
            session_id: decoded.session_id,
            role: decoded.role || "user"
        };

        next();
    } catch (err) {
        return res.status(401).json({ status: "fail", message: "Invalid or expired token." });
    }
};

