const mongoose = require("mongoose");
const { cseConnection } = require("../../config/database");

const cseItemSchema = new mongoose.Schema({
    title: { type: String, required: true },
    description: String,
    is_active: { type: Boolean, default: true }
}, {
    timestamps: true
});

module.exports = cseConnection.model("CseItem", cseItemSchema, "cse_items");
