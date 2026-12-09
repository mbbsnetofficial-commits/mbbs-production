"use strict";

const mongoose = require("mongoose");
const { cseConnection } = require("../../config/database");

const cseCountrySchema = new mongoose.Schema({
    _id: {
        type: mongoose.Schema.Types.Mixed,
        default: () => new mongoose.Types.ObjectId()
    },
    country_code: {
        type: String,
        trim: true
    },
    name: {
        type: String,
        required: true,
        trim: true
    },
    flag_icon: {
        type: String,
        default: ""
    },
    currency: {
        type: String,
        default: "USD"
    },
    avg_cost_range: {
        type: String,
        default: ""
    },
    description: {
        type: String,
        default: ""
    },
    popular_for: [{
        type: String
    }],
    is_active: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: true,
    strict: false
});

module.exports = cseConnection.model("CseCountry", cseCountrySchema, "countries");
