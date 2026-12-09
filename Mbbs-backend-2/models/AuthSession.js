const mongoose = require("mongoose");

const authSessionSchema = new mongoose.Schema({
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: "Auth", required: true },
    refresh_jti: { type: String, required: true },
    is_revoked: { type: Boolean, default: false, index: true },
    expires_at: { type: Date, required: true, index: true }
}, { 
    collection: "auth-sessions", 
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" } 
});

authSessionSchema.index({ user_id: 1, is_revoked: 1, expires_at: 1 });

module.exports = mongoose.model("AuthSession", authSessionSchema);
