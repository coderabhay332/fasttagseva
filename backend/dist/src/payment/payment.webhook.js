"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyWebhook = void 0;
const express_async_handler_1 = __importDefault(require("express-async-handler"));
const crypto_1 = __importDefault(require("crypto"));
const payment_status_1 = require("./payment.status");
/**
 * Razorpay webhook: POST /api/payments/webhook
 *
 * Registered in index.ts with bodyParser.raw BEFORE express.json so the exact
 * bytes Razorpay signed are available for HMAC verification.
 *
 * Response policy (Razorpay retries any non-2xx and eventually disables a
 * webhook that keeps failing):
 *  - 400 only for requests that are not genuine Razorpay calls (bad signature / body).
 *  - 200 for every verified event, including ones we ignore (unsubscribed
 *    event types, or payments that don't belong to this app).
 *  - 500 for unexpected processing errors (e.g. DB down) so Razorpay retries.
 */
// Status is derived from the event type, not from entity status strings, so
// the mapping is explicit and can't drift.
const EVENT_STATUS = {
    "payment_link.paid": "PAID",
    "payment.captured": "PAID",
    "payment_link.partially_paid": "ATTEMPTED",
    "payment_link.cancelled": "CANCELLED",
    "payment_link.expired": "CANCELLED",
    "payment.failed": "FAILED",
};
const verifySignature = (rawBody, signature, secret) => {
    const expected = crypto_1.default.createHmac("sha256", secret).update(rawBody).digest("hex");
    const expectedBuf = Buffer.from(expected, "utf8");
    const signatureBuf = Buffer.from(signature, "utf8");
    // Constant-time comparison to avoid signature timing attacks.
    return expectedBuf.length === signatureBuf.length && crypto_1.default.timingSafeEqual(expectedBuf, signatureBuf);
};
/**
 * Collect every identifier the event carries. Payment-only events
 * (payment.captured / payment.failed) have no payment_link entity, so they are
 * matched via the payment id, the backing order id, our own notes.paymentRef,
 * or the "#<suffix>" description Razorpay sets for payment-link payments.
 */
const extractIdentifiers = (pl, pay) => {
    var _a, _b;
    let paymentLinkId = (pl === null || pl === void 0 ? void 0 : pl.id) || (pay === null || pay === void 0 ? void 0 : pay.link_id) || undefined;
    if (!paymentLinkId && typeof (pay === null || pay === void 0 ? void 0 : pay.description) === "string") {
        const m = /^#([A-Za-z0-9]{14})$/.exec(pay.description.trim());
        if (m)
            paymentLinkId = `plink_${m[1]}`;
    }
    return {
        paymentLinkId,
        paymentId: (pay === null || pay === void 0 ? void 0 : pay.id) || undefined,
        razorpayOrderId: (pl === null || pl === void 0 ? void 0 : pl.order_id) || (pay === null || pay === void 0 ? void 0 : pay.order_id) || undefined,
        paymentRef: ((_a = pay === null || pay === void 0 ? void 0 : pay.notes) === null || _a === void 0 ? void 0 : _a.paymentRef) || ((_b = pl === null || pl === void 0 ? void 0 : pl.notes) === null || _b === void 0 ? void 0 : _b.paymentRef) || undefined,
    };
};
exports.verifyWebhook = (0, express_async_handler_1.default)((req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a, _b, _c, _d, _e;
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || "";
    if (!webhookSecret) {
        console.error("RAZORPAY_WEBHOOK_SECRET is not set; rejecting webhook");
        res.status(500).json({ success: false, message: "Webhook secret not configured" });
        return;
    }
    const signature = req.headers["x-razorpay-signature"];
    const rawBody = Buffer.isBuffer(req.body) ? req.body : null;
    if (typeof signature !== "string" || !signature || !rawBody) {
        res.status(400).json({ success: false, message: "Missing webhook signature or body" });
        return;
    }
    if (!verifySignature(rawBody, signature, webhookSecret)) {
        console.warn("Razorpay webhook rejected: invalid signature");
        res.status(400).json({ success: false, message: "Invalid webhook signature" });
        return;
    }
    let event;
    try {
        event = JSON.parse(rawBody.toString("utf8"));
    }
    catch (_f) {
        res.status(400).json({ success: false, message: "Invalid JSON body" });
        return;
    }
    const eventType = (_a = event === null || event === void 0 ? void 0 : event.event) !== null && _a !== void 0 ? _a : "";
    const status = EVENT_STATUS[eventType];
    if (!status) {
        // Acknowledge so Razorpay doesn't retry or disable the webhook.
        console.log("Razorpay webhook ignored: unhandled event", { event: eventType });
        res.json({ success: true, message: `Ignored event ${eventType}` });
        return;
    }
    const pl = (_c = (_b = event.payload) === null || _b === void 0 ? void 0 : _b.payment_link) === null || _c === void 0 ? void 0 : _c.entity;
    const pay = (_e = (_d = event.payload) === null || _d === void 0 ? void 0 : _d.payment) === null || _e === void 0 ? void 0 : _e.entity;
    const identifiers = extractIdentifiers(pl, pay);
    const ts = (pay === null || pay === void 0 ? void 0 : pay.created_at) || (pl === null || pl === void 0 ? void 0 : pl.updated_at);
    try {
        const result = yield (0, payment_status_1.applyPaymentStatus)({
            identifiers,
            status,
            paidAt: ts ? new Date(Number(ts) * 1000) : undefined,
            raw: { event: eventType, id: req.headers["x-razorpay-event-id"], payload: event.payload },
            source: "webhook",
        });
        console.log("Razorpay webhook processed", {
            event: eventType,
            outcome: result.outcome,
            paymentId: result.paymentId,
            status: result.status,
            identifiers,
        });
        res.json({ success: true, message: `Webhook ${result.outcome}`, data: result });
    }
    catch (err) {
        console.error("Razorpay webhook processing error:", err);
        res.status(500).json({ success: false, message: "Webhook processing error" });
    }
}));
