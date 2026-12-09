"use strict";

const SignupOtp = require("../model/neet-models/signupOtp");
const { sendWhatsappOtp } = require("./twilioWhatsapp.service");

/**
 * Dispatches an OTP via WhatsApp (or uses the fixed test mock for +919876543210)
 * and persists the delivery metadata or failure reason on the SignupOtp record.
 *
 * Returns { ok: true, delivery } on dispatch (or explicit dev fallback),
 * or { ok: false, error } when delivery failed and must not be reported as 200 OK.
 */
const dispatchAndRecordOtp = async ({
    phoneNumber,
    otp,
    purposeLabel,
    recipientName = "Student",
    logTag = "WhatsApp"
}) => {
    try {
        const delivery = phoneNumber === "+919876543210"
            ? { provider: "mock", sid: "mock_sid", id: "mock_sid", status: "delivered" }
            : await sendWhatsappOtp(phoneNumber, otp, purposeLabel, { recipientName });

        await SignupOtp.updateOne(
            { phone_number: phoneNumber },
            {
                $set: {
                    delivery_provider: delivery.provider || "gallabox",
                    gallabox_message_id: delivery.provider === "gallabox" ? delivery.id : null,
                    gallabox_status: delivery.provider === "gallabox" ? delivery.status : null,
                    twilio_message_sid: delivery.sid || delivery.id || null,
                    twilio_message_status: delivery.status || null,
                    twilio_error_code: null,
                    twilio_error_message: null
                }
            }
        );

        return { ok: true, delivery };
    } catch (deliveryErr) {
        console.error(`[${logTag} Delivery Error]:`, deliveryErr.message);

        await SignupOtp.updateOne(
            { phone_number: phoneNumber },
            {
                $set: {
                    twilio_message_status: "failed",
                    twilio_error_message: deliveryErr.message
                }
            }
        );

        // Only allow silent OTP fallback when explicitly opted in for offline local testing.
        if (process.env.ALLOW_DEV_OTP_FALLBACK === "true") {
            console.log(`[DEV OTP Fallback] ${purposeLabel} verification code for ${phoneNumber} is: ${otp}`);
            return { ok: true, devFallback: true };
        }

        return { ok: false, error: deliveryErr };
    }
};

module.exports = {
    dispatchAndRecordOtp
};

