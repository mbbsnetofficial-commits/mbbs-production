const mongoose = require("mongoose");

const authSchema = new mongoose.Schema({
    student_id: { type: String, unique: true },
    fullName: String,
    firstName: String,
    lastName: String,
    email: String,
    phoneNumber: String,
    photo: String,
    avatar: String,
    token_version: { type: Number, default: 0 },
    is_active: { type: Boolean, default: true }
}, { timestamps: true });

// Uses existing 'neet-auth' collection created by Backend 1
module.exports = mongoose.model("Auth", authSchema, "neet-auth");

