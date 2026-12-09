"use strict";

const twilio = require("twilio");
const {
    isGallaboxConfigured,
    sendGallaboxWhatsappOtp,
    normalizeGallaboxPhone
} = require("./gallaboxWhatsapp.service");

/**
 * Checks whether Twilio is configured and active.
 * Excludes accounts listed in TWILIO_DISABLED_ACCOUNT_SIDS unless explicitly forced.
 */
const isTwilioConfigured = () => {
    const accountSid = (process.env.TWILIO_ACCOUNT_SID || "").trim();
    const authToken = (process.env.TWILIO_AUTH_TOKEN || "").trim();
    const apiKey = (process.env.TWILIO_API_KEY || "").trim();
    const apiSecret = (process.env.TWILIO_API_SECRET || "").trim();
    const disabledSids = (process.env.TWILIO_DISABLED_ACCOUNT_SIDS || "")
        .split(",")
        .map((sid) => sid.trim())
        .filter(Boolean);

    if (accountSid && disabledSids.includes(accountSid) && process.env.TWILIO_FORCE_ENABLE !== "true") {
        return false;
    }

    return Boolean(accountSid && (authToken || (apiKey && apiSecret)));
};

/**
 * Initializes and returns the Twilio client using Account SID and Auth Token / API Key.
 */
const getTwilioClient = () => {
    const accountSid = process.env.TWILIO_ACCOUNT_SID ? process.env.TWILIO_ACCOUNT_SID.trim() : null;
    const authToken = process.env.TWILIO_AUTH_TOKEN ? process.env.TWILIO_AUTH_TOKEN.trim() : null;
    const apiKey = process.env.TWILIO_API_KEY ? process.env.TWILIO_API_KEY.trim() : null;
    const apiSecret = process.env.TWILIO_API_SECRET ? process.env.TWILIO_API_SECRET.trim() : null;

    if (accountSid && authToken) {
        return twilio(accountSid, authToken);
    }
    if (apiKey && apiSecret && accountSid) {
        return twilio(apiKey, apiSecret, { accountSid });
    }
    if (accountSid && apiSecret) {
        return twilio(accountSid, apiSecret);
    }
    throw new Error("Twilio is not completely configured. Please verify TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN in environment.");
};

/**
 * Normalizes phone number into international standard e.g. +919876543210
 */
const normalizePhone = (value) => {
    if (typeof value !== "string" && typeof value !== "number") return null;
    let cleaned = String(value).trim().replace(/[\s()-]/g, "");
    if (cleaned.startsWith("whatsapp:")) {
        cleaned = cleaned.replace("whatsapp:", "").trim();
    }
    if (/^\+[1-9]\d{7,14}$/.test(cleaned)) return cleaned;
    if (/^\d{10}$/.test(cleaned)) return `+91${cleaned}`;
    if (/^91\d{10}$/.test(cleaned)) return `+${cleaned}`;
    return null;
};

/**
 * Sends OTP to a phone number via WhatsApp.
 * Uses Gallabox WhatsApp as the primary provider with automated Twilio SMS/WhatsApp fallback.
 * 
 * @param {string|number} phoneNumber - Recipient phone number (e.g. 9444308959 or +919444308959)
 * @param {string|number} otp - OTP code generated server-side
 * @param {string} [purpose="verification"] - "registration" or "sign-in"
 * @param {object} [options={}] - Additional metadata (e.g. recipient name)
 * @returns {Promise<object>} Message delivery status
 */
const sendWhatsappOtp = async (phoneNumber, otp, purpose = "verification", options = {}) => {
    const normalized = normalizePhone(phoneNumber);
    if (!normalized) {
        throw new Error("A valid international phone number is required (e.g. +919876543210 or 9444308959).");
    }

    // 1. Primary: Gallabox WhatsApp Delivery
    let gallaboxErrorMessage = null;
    if (isGallaboxConfigured()) {
        try {
            const gallaboxDelivery = await sendGallaboxWhatsappOtp(normalized, otp, {
                recipientName: options.name || options.recipientName || "Student",
                ...options
            });
            console.log(`[WhatsApp OTP] Successfully dispatched via Gallabox to ${gallaboxDelivery.phone}, ID: ${gallaboxDelivery.id}`);
            return {
                provider: "gallabox",
                channel: "whatsapp",
                sid: gallaboxDelivery.id,
                id: gallaboxDelivery.id,
                status: gallaboxDelivery.status,
                to: gallaboxDelivery.phone,
                from: "Gallabox WhatsApp"
            };
        } catch (gallaboxError) {
            gallaboxErrorMessage = gallaboxError.message;
            console.warn(`[Gallabox WhatsApp Notice] (${gallaboxError.message}). Attempting fallback delivery...`);
            if (!isTwilioConfigured()) {
                throw gallaboxError;
            }
        }
    }

    // 2. Secondary / Fallback: Twilio WhatsApp Delivery
    if (!isTwilioConfigured()) {
        if (gallaboxErrorMessage) {
            throw new Error(`WhatsApp delivery failed: ${gallaboxErrorMessage}`);
        }
        throw new Error("WhatsApp delivery service is not configured.");
    }

    const client = getTwilioClient();
    const toWhatsapp = `whatsapp:${normalized}`;
    const rawSender = process.env.TWILIO_PHONE_NUMBER ? process.env.TWILIO_PHONE_NUMBER.trim() : "+14244048607";
    const waSender = rawSender.startsWith("whatsapp:") ? rawSender : `whatsapp:${rawSender}`;
    const messagingServiceSid = process.env.TWILIO_MESSAGING_SERVICE_SID ? process.env.TWILIO_MESSAGING_SERVICE_SID.trim() : null;
    const messageBody = `Your MBBS.NET ${purpose} code is: *${otp}*\n\nValid for 5 minutes. Please do not share this code with anyone.`;

    try {
        const waPayload = {
            to: toWhatsapp,
            body: messageBody
        };
        if (messagingServiceSid) {
            waPayload.messagingServiceSid = messagingServiceSid;
        } else {
            waPayload.from = waSender;
        }

        const message = await client.messages.create(waPayload);
        console.log(`[Twilio WhatsApp] OTP dispatched to ${toWhatsapp}, SID: ${message.sid}, Status: ${message.status}`);
        return {
            provider: "twilio",
            channel: "whatsapp",
            sid: message.sid,
            id: message.sid,
            status: message.status,
            to: toWhatsapp,
            from: messagingServiceSid || waSender
        };
    } catch (waError) {
        console.warn(`[Twilio WhatsApp Notice] (${waError.message}). Attempting instant SMS fallback to ${normalized}...`);
        
        // 3. Instant SMS Fallback for full delivery reliability
        try {
            const smsPayload = {
                to: normalized,
                body: `Your MBBS.NET ${purpose} code is: ${otp}. Valid for 5 minutes. Do not share this OTP.`
            };
            if (messagingServiceSid) {
                smsPayload.messagingServiceSid = messagingServiceSid;
            } else {
                smsPayload.from = rawSender.replace("whatsapp:", "");
            }

            const smsMessage = await client.messages.create(smsPayload);
            console.log(`[Twilio SMS Fallback] OTP dispatched via SMS to ${normalized}, SID: ${smsMessage.sid}, Status: ${smsMessage.status}`);
            return {
                provider: "twilio",
                channel: "sms",
                sid: smsMessage.sid,
                id: smsMessage.sid,
                status: smsMessage.status,
                to: normalized,
                from: messagingServiceSid || rawSender
            };
        } catch (smsError) {
            console.error(`[Twilio SMS Fallback Failed] Error: ${smsError.message}`);
            if (gallaboxErrorMessage) {
                throw new Error(`Gallabox failed (${gallaboxErrorMessage}); Twilio fallback failed (${waError.message})`);
            }
            throw waError;
        }
    }
};

module.exports = {
    getTwilioClient,
    normalizePhone,
    normalizeGallaboxPhone,
    isGallaboxConfigured,
    isTwilioConfigured,
    sendWhatsappOtp,
    sendGallaboxWhatsappOtp
};
