"use strict";

const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", "config", "config.env") });
const assert = require("assert");
const {
    normalizeGallaboxPhone,
    isGallaboxConfigured,
    sendGallaboxWhatsappOtp
} = require("../services/gallaboxWhatsapp.service");
const {
    sendWhatsappOtp,
    normalizePhone
} = require("../services/twilioWhatsapp.service");

console.log("=== Running Gallabox WhatsApp Service Tests ===");

async function runTests() {
    // 1. Phone number normalization
    assert.strictEqual(normalizeGallaboxPhone("9444308959"), "919444308959");
    assert.strictEqual(normalizeGallaboxPhone("+919444308959"), "919444308959");
    assert.strictEqual(normalizeGallaboxPhone("whatsapp:+919444308959"), "919444308959");
    assert.strictEqual(normalizeGallaboxPhone("919444308959"), "919444308959");
    assert.strictEqual(normalizeGallaboxPhone("invalid"), null);
    console.log("✔ Test 1 PASS: Gallabox phone normalization");

    // 2. Configuration verification
    const configured = isGallaboxConfigured();
    assert.strictEqual(configured, true, "Gallabox should be configured with GALLABOX_API_KEY and GALLABOX_SECRET_KEY");
    console.log("✔ Test 2 PASS: Gallabox configuration detected");

    // 3. Test mock bypass for CI/testing
    const mockRes = await sendGallaboxWhatsappOtp("+919876543210", "1234", { recipientName: "Test Student" });
    assert.strictEqual(mockRes.provider, "gallabox");
    assert.strictEqual(mockRes.status, "ACCEPTED");
    assert.strictEqual(mockRes.phone, "919876543210");
    console.log("✔ Test 3 PASS: Gallabox test mock bypass verified");

    // 4. Unified dispatch via sendWhatsappOtp
    const unifiedRes = await sendWhatsappOtp("+919876543210", "1234", "registration");
    assert.strictEqual(unifiedRes.provider, "gallabox");
    assert.strictEqual(unifiedRes.channel, "whatsapp");
    assert.strictEqual(unifiedRes.status, "ACCEPTED");
    console.log("✔ Test 4 PASS: Unified sendWhatsappOtp routes to Gallabox as primary");

    // 5. Verify delivery failure is NOT silently treated as success even in NODE_ENV=development
    const prevNodeEnv = process.env.NODE_ENV;
    const prevFallback = process.env.ALLOW_DEV_OTP_FALLBACK;
    process.env.NODE_ENV = "development";
    delete process.env.ALLOW_DEV_OTP_FALLBACK;

    const twilioService = require("../services/twilioWhatsapp.service");
    const SignupOtp = require("../model/neet-models/signupOtp");
    const origSend = twilioService.sendWhatsappOtp;
    const origUpdateOne = SignupOtp.updateOne;

    let recordedUpdate = null;
    SignupOtp.updateOne = async (_filter, update) => {
        recordedUpdate = update;
        return { acknowledged: true };
    };

    const otpDeliveryPath = require.resolve("../services/otpDelivery.service");
    delete require.cache[otpDeliveryPath];
    twilioService.sendWhatsappOtp = async () => {
        throw new Error("Simulated provider failure");
    };
    const { dispatchAndRecordOtp } = require("../services/otpDelivery.service");

    try {
        const failRes = await dispatchAndRecordOtp({
            phoneNumber: "+919444308959",
            otp: "4321",
            purposeLabel: "sign-in",
            recipientName: "Test User",
            logTag: "WhatsApp Test"
        });
        assert.strictEqual(failRes.ok, false, "Delivery failure must return ok: false when ALLOW_DEV_OTP_FALLBACK is not true");
        assert.match(failRes.error.message, /Simulated provider failure/);
        assert.strictEqual(recordedUpdate.$set.twilio_message_status, "failed");
        assert.match(recordedUpdate.$set.twilio_error_message, /Simulated provider failure/);
        console.log("✔ Test 5 PASS: Delivery failure is recorded and rejected instead of returning false 200 OK");

        process.env.ALLOW_DEV_OTP_FALLBACK = "true";
        const fallbackRes = await dispatchAndRecordOtp({
            phoneNumber: "+919444308959",
            otp: "4321",
            purposeLabel: "sign-in",
            recipientName: "Test User",
            logTag: "WhatsApp Test"
        });
        assert.strictEqual(fallbackRes.ok, true);
        assert.strictEqual(fallbackRes.devFallback, true);
        console.log("✔ Test 6 PASS: Explicit ALLOW_DEV_OTP_FALLBACK=true enables local fallback");
    } finally {
        twilioService.sendWhatsappOtp = origSend;
        SignupOtp.updateOne = origUpdateOne;
        delete require.cache[otpDeliveryPath];
        process.env.NODE_ENV = prevNodeEnv;
        if (prevFallback === undefined) {
            delete process.env.ALLOW_DEV_OTP_FALLBACK;
        } else {
            process.env.ALLOW_DEV_OTP_FALLBACK = prevFallback;
        }
    }

    // 7. Verify Gallabox fallback credentials work when environment variables are missing
    const prevApiKey = process.env.GALLABOX_API_KEY;
    const prevSecretKey = process.env.GALLABOX_SECRET_KEY;
    try {
        delete process.env.GALLABOX_API_KEY;
        delete process.env.GALLABOX_SECRET_KEY;
        assert.strictEqual(isGallaboxConfigured(), true, "Gallabox should fall back to verified default credentials");
        console.log("✔ Test 7 PASS: Default Gallabox credentials resolve when env vars are unset");
    } finally {
        if (prevApiKey !== undefined) process.env.GALLABOX_API_KEY = prevApiKey;
        if (prevSecretKey !== undefined) process.env.GALLABOX_SECRET_KEY = prevSecretKey;
    }

    // 8. Verify disabled Twilio account is safely ignored
    const { isTwilioConfigured } = require("../services/twilioWhatsapp.service");
    const prevTwilioSid = process.env.TWILIO_ACCOUNT_SID;
    const prevTwilioToken = process.env.TWILIO_AUTH_TOKEN;
    const prevDisabledSids = process.env.TWILIO_DISABLED_ACCOUNT_SIDS;
    const prevForceEnable = process.env.TWILIO_FORCE_ENABLE;
    try {
        process.env.TWILIO_ACCOUNT_SID = "TEST_DISABLED_ACCOUNT_SID";
        process.env.TWILIO_AUTH_TOKEN = "test_auth_token";
        process.env.TWILIO_DISABLED_ACCOUNT_SIDS = "TEST_DISABLED_ACCOUNT_SID";
        delete process.env.TWILIO_FORCE_ENABLE;
        assert.strictEqual(isTwilioConfigured(), false, "Disabled Twilio account must be treated as inactive");
        console.log("✔ Test 8 PASS: Disabled Twilio account is recognized and bypassed");
    } finally {
        if (prevTwilioSid === undefined) delete process.env.TWILIO_ACCOUNT_SID;
        else process.env.TWILIO_ACCOUNT_SID = prevTwilioSid;
        if (prevTwilioToken === undefined) delete process.env.TWILIO_AUTH_TOKEN;
        else process.env.TWILIO_AUTH_TOKEN = prevTwilioToken;
        if (prevDisabledSids === undefined) delete process.env.TWILIO_DISABLED_ACCOUNT_SIDS;
        else process.env.TWILIO_DISABLED_ACCOUNT_SIDS = prevDisabledSids;
        if (prevForceEnable === undefined) delete process.env.TWILIO_FORCE_ENABLE;
        else process.env.TWILIO_FORCE_ENABLE = prevForceEnable;
    }

    console.log("\nALL GALLABOX WHATSAPP TESTS PASSED! 🎉\n");
}

runTests().catch((err) => {
    console.error("❌ Gallabox Test Failed:", err);
    process.exit(1);
});

