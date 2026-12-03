import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const dataDir = fs.mkdtempSync(path.resolve(".tmp-allapi-test-"));
const password = "AllApiTestPassword123!";
const hash = `salt:${crypto.scryptSync(password, "salt", 64).toString("hex")}`;

const users = [
  {
    id: "retailer-1",
    username: "RETALLAPI",
    role: "retailer",
    name: "Rahul Sharma",
    businessName: "Sharma Kendra",
    email: "rahul@example.test",
    mobile: "9876543210",
    status: "active",
    kycStatus: "verified",
    emailVerifiedAt: new Date().toISOString(),
    passwordHash: hash,
  },
  {
    id: "admin-1",
    username: "ADMINALLAPI",
    role: "admin",
    name: "Super Admin",
    email: "admin@example.test",
    mobile: "9999999999",
    status: "active",
    kycStatus: "verified",
    emailVerifiedAt: new Date().toISOString(),
    passwordHash: hash,
  },
];

const oldPendingCreatedAt = new Date(Date.now() - 4 * 60 * 1000).toISOString();
const freshPendingCreatedAt = new Date(Date.now() - 20 * 1000).toISOString();

fs.writeFileSync(
  path.join(dataDir, "db.json"),
  JSON.stringify({
    users,
    sessions: users.map((u) => ({
      userId: u.id,
      tokenHash: crypto.createHash("sha256").update(u.id).digest("hex"),
      expiresAt: "2099-01-01T00:00:00.000Z",
    })),
    wallets: {
      "retailer-1": {
        id: "wallet_retailer-1",
        userId: "retailer-1",
        balance: 0,
        creditLimit: 0,
        pendingSettlement: 0,
      },
    },
    payments: [
      {
        paymentId: "pay_old_pending",
        userId: "retailer-1",
        orderId: "TOPUPOLD123456",
        amount: 350,
        mode: "upi_qr",
        provider: "allapi",
        status: "pending",
        createdAt: oldPendingCreatedAt,
        updatedAt: oldPendingCreatedAt,
      },
      {
        paymentId: "pay_fresh_pending",
        userId: "retailer-1",
        orderId: "TOPUPFRESH1234",
        amount: 400,
        mode: "upi_qr",
        provider: "allapi",
        status: "pending",
        createdAt: freshPendingCreatedAt,
        updatedAt: freshPendingCreatedAt,
      },
    ],
    walletLedger: [],
    auditLogs: [],
  }),
);

Object.assign(process.env, {
  LD_SKIP_ENV: "true",
  LD_NO_LISTEN: "true",
  LD_DATA_DIR: dataDir,
  DATA_STORE: "json",
  DATA_ENCRYPTION_KEY: "allapi-test-encryption-key",
  SUPABASE_URL: "",
  SUPABASE_ANON_KEY: "",
  SUPABASE_SERVICE_ROLE_KEY: "",
  ADMIN_PASSWORD: "",
  VERCEL: "",
  DEMO_MODE: "false",
  ALLAPI_TOKEN: "test-allapi-token-123456",
  ALLAPI_BASE_URL: "https://allapi.in",
  ALLAPI_CALLBACK_URL: "https://ldservicezone.in/api/wallet/allapi-callback",
  ALLAPI_MERCHANT_VPA: "ldservicezone@okbizaxis",
});

// Programmable AllAPI mock state per orderId
let nextCreateHandler = null;
const statusByOrder = new Map();
const gatewayCalls = [];
const originalFetch = globalThis.fetch;

globalThis.fetch = async (url, options = {}) => {
  const target = String(url);
  if (target === "https://allapi.in/order/create") {
    const body = JSON.parse(String(options.body || "{}"));
    gatewayCalls.push({ endpoint: "/order/create", body });
    if (nextCreateHandler) {
      return nextCreateHandler(body);
    }
    return Response.json({
      status: true,
      message: "Order Created Successfully",
      results: {
        txn_id: 85548511,
        payment_url: `https://allapi.in/order/payment/${body.order_id}`,
        upi_intent: {
          bhim: `upi://pay?pa=ldservicezone@okbizaxis&am=${body.txn_amount}&tr=${body.order_id}`,
          phonepe: `phonepe://pay?pa=ldservicezone@okbizaxis&am=${body.txn_amount}&tr=${body.order_id}`,
          paytm: `paytmmp://pay?pa=ldservicezone@okbizaxis&am=${body.txn_amount}&tr=${body.order_id}`,
          gpay: `tez://upi/pay?pa=ldservicezone@okbizaxis&am=${body.txn_amount}&tr=${body.order_id}`,
        },
        qr_image: "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=",
      },
    });
  }

  if (target === "https://allapi.in/order/status") {
    const body = JSON.parse(String(options.body || "{}"));
    gatewayCalls.push({ endpoint: "/order/status", body });
    const mock = statusByOrder.get(body.order_id);
    if (!mock) {
      return Response.json({ status: false, message: "OrderID Not Found", results: [] });
    }
    return Response.json(typeof mock === "function" ? mock(body) : mock);
  }

  if (!target.startsWith("http://127.0.0.1:")) {
    throw new Error(`Unexpected external fetch blocked in test: ${target}`);
  }
  return originalFetch(url, options);
};

let server;
let baseUrl;
let providerModule;

before(async () => {
  providerModule = await import("../server/services/allapiProvider.js");
  server = (await import("../server.js")).default;
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  globalThis.fetch = originalFetch;
  fs.rmSync(dataDir, { recursive: true, force: true });
});

function readDb() {
  return JSON.parse(fs.readFileSync(path.join(dataDir, "db.json"), "utf8"));
}

async function apiJson(route, { token = "retailer-1", method, body } = {}) {
  const res = await fetch(`${baseUrl}${route}`, {
    method: method || (body ? "POST" : "GET"),
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  return { status: res.status, data: text ? JSON.parse(text) : null, headers: res.headers };
}

test("paise helpers validate exact amounts without floating-point drift", () => {
  const { toPaise, amountMatches, formatAllApiErrorMessage } = providerModule;
  assert.equal(toPaise("100"), 10000);
  assert.equal(toPaise(99.5), 9950);
  assert.equal(toPaise("99.50"), 9950);
  assert.equal(amountMatches(300, { status: "Success", txn_amount: "300.00" }), true);
  assert.equal(amountMatches(300, { status: "Success", txn_amount: "1" }), false);
  assert.equal(amountMatches(300, { status: "Pending", txn_amount: "300.00" }), false);
  assert.equal(amountMatches(99.5, { status: "Success", txn_amount: "99.50" }), true);
  assert.match(formatAllApiErrorMessage("Merchant Not Active"), /merchant/i);
  assert.match(formatAllApiErrorMessage("No Active Plan Available"), /plan/i);
  assert.match(formatAllApiErrorMessage("Token Not Valid"), /token/i);
});

test("reconcile settles abandoned pending order (>2m) while skipping fresh pending orders (<2m)", async () => {
  statusByOrder.set("TOPUPOLD123456", {
    status: true,
    message: "Transaction Details",
    results: {
      txn_id: 770011,
      order_id: "TOPUPOLD123456",
      txn_amount: "350.00",
      utr_number: "UTRRECON001",
      payment_mode: "UPI",
      customer_vpa: "abandoned@oksbi",
      status: "Success",
    },
  });
  statusByOrder.set("TOPUPFRESH1234", {
    status: true,
    message: "Transaction Details",
    results: {
      txn_id: 770012,
      order_id: "TOPUPFRESH1234",
      txn_amount: "400.00",
      status: "Success",
    },
  });

  const callsBefore = gatewayCalls.length;
  const reconcileRes = await apiJson("/wallet/reconcile", { token: "admin-1", method: "POST" });
  assert.equal(reconcileRes.status, 200);

  const statusCalls = gatewayCalls.slice(callsBefore).filter((c) => c.endpoint === "/order/status");
  assert.equal(statusCalls.some((c) => c.body.order_id === "TOPUPOLD123456"), true);
  assert.equal(statusCalls.some((c) => c.body.order_id === "TOPUPFRESH1234"), false);

  const db = readDb();
  assert.equal(db.wallets["retailer-1"].balance, 350);
  const oldTopup = db.payments.find((p) => p.orderId === "TOPUPOLD123456");
  assert.equal(oldTopup.status, "paid");
  assert.equal(oldTopup.utrNumber, "UTRRECON001");
  assert.equal(oldTopup.customerVpa, "abandoned@oksbi");

  // Running reconcile again must not re-call status API on finalized order or double-credit
  const callsBeforeSecond = gatewayCalls.length;
  await apiJson("/wallet/reconcile", { token: "admin-1", method: "POST" });
  const secondCalls = gatewayCalls.slice(callsBeforeSecond).filter((c) => c.body?.order_id === "TOPUPOLD123456");
  assert.equal(secondCalls.length, 0);
  assert.equal(readDb().wallets["retailer-1"].balance, 350);
});

test("create-order persists Pending record before gateway call and maps gateway errors cleanly", async () => {
  nextCreateHandler = () =>
    Response.json({
      status: false,
      message: "Merchant Not Active",
      results: [],
    });

  const fallbackRes = await apiJson("/wallet/create-order", {
    body: { amount: 300, mode: "upi_qr" },
  });
  assert.equal(fallbackRes.status, 200);
  assert.ok(fallbackRes.data.orderId);
  assert.match(fallbackRes.data.gatewayWarning || "", /merchant/i);
  nextCreateHandler = null;

  const okRes = await apiJson("/wallet/create-order", {
    body: { amount: 300, mode: "upi_qr" },
  });
  assert.equal(okRes.status, 200);
  assert.equal(okRes.data.provider, "allapi");
  assert.ok(okRes.data.paymentUrl.startsWith("https://allapi.in/order/payment/"));

  const createCall = gatewayCalls.find((c) => c.endpoint === "/order/create" && c.body.order_id === okRes.data.orderId);
  assert.ok(createCall);
  assert.equal(createCall.body.token, "test-allapi-token-123456");
  assert.equal(createCall.body.redirect_url, "https://ldservicezone.in/api/wallet/allapi-callback");
  assert.equal(createCall.body.txn_amount, 300);

  const db = readDb();
  const saved = db.payments.find((p) => p.orderId === okRes.data.orderId);
  assert.equal(saved.status, "pending");
  assert.equal(saved.amount, 300);
});

test("browser Return POST (form-urlencoded) ignores forged fields, verifies with Status API, and is idempotent across Multipart Webhook", async () => {
  const created = await apiJson("/wallet/create-order", {
    body: { amount: 500, mode: "upi_qr" },
  });
  const { orderId } = created.data;
  const startingBalance = readDb().wallets["retailer-1"].balance;

  // Attempt 1: forged browser POST claiming Success while Status API still says Pending
  statusByOrder.set(orderId, {
    status: true,
    message: "Transaction Details",
    results: {
      txn_id: 991001,
      order_id: orderId,
      txn_amount: "500",
      status: "Pending",
    },
  });

  const pendingReturn = await fetch(`${baseUrl}/wallet/allapi-callback`, {
    method: "POST",
    redirect: "manual",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "text/html",
    },
    body: new URLSearchParams({ order_id: orderId, status: "Success", txn_amount: "99999" }).toString(),
  });
  assert.equal(pendingReturn.status, 302);
  assert.match(pendingReturn.headers.get("location") || "", /topup=pending/);
  assert.equal(readDb().wallets["retailer-1"].balance, startingBalance);

  // Attempt 2: Status API now returns Success with exact matching amount 500.00
  statusByOrder.set(orderId, {
    status: true,
    message: "Transaction Details",
    results: {
      txn_id: 991001,
      order_id: orderId,
      txn_amount: "500.00",
      utr_number: "349626059899",
      payment_mode: "UPI",
      customer_vpa: "rahul@okicici",
      status: "Success",
    },
  });

  const boundary = "----AllApiTestBoundary7MA4YWxkTrZu0gW";
  const multipartBody = [
    `--${boundary}`,
    'Content-Disposition: form-data; name="order_id"',
    "",
    orderId,
    `--${boundary}`,
    'Content-Disposition: form-data; name="status"',
    "",
    "Success",
    `--${boundary}`,
    'Content-Disposition: form-data; name="utr_number"',
    "",
    "349626059899",
    `--${boundary}--`,
    "",
  ].join("\r\n");

  // Trigger Return POST and Multipart Webhook concurrently to prove idempotency lock
  const [returnRes, webhookRes1, webhookRes2] = await Promise.all([
    fetch(`${baseUrl}/wallet/allapi-callback`, {
      method: "POST",
      redirect: "manual",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "text/html",
      },
      body: new URLSearchParams({ order_id: orderId, status: "Success" }).toString(),
    }),
    fetch(`${baseUrl}/wallet/allapi-callback`, {
      method: "POST",
      headers: { "Content-Type": `multipart/form-data; boundary=${boundary}` },
      body: multipartBody,
    }),
    fetch(`${baseUrl}/wallet/allapi-callback`, {
      method: "POST",
      headers: { "Content-Type": `multipart/form-data; boundary=${boundary}` },
      body: multipartBody,
    }),
  ]);

  assert.equal(returnRes.status, 302);
  assert.match(returnRes.headers.get("location") || "", /topup=success/);
  assert.equal(webhookRes1.status, 200);
  assert.equal(webhookRes2.status, 200);

  const db = readDb();
  assert.equal(db.wallets["retailer-1"].balance, startingBalance + 500);
  const settled = db.payments.find((p) => p.orderId === orderId);
  assert.equal(settled.status, "paid");
  assert.equal(settled.utrNumber, "349626059899");
  assert.equal(settled.paymentMode, "UPI");
  assert.equal(settled.customerVpa, "rahul@okicici");
  assert.equal(String(settled.allapiTxnId), "991001");
  const ledgerMatches = db.walletLedger.filter((l) => l.reference === settled.paymentId);
  assert.equal(ledgerMatches.length, 1);
});

test("mandatory security check: AmountMismatch holds order, never credits wallet, and writes audit log", async () => {
  const created = await apiJson("/wallet/create-order", {
    body: { amount: 300, mode: "upi_qr" },
  });
  const { orderId } = created.data;
  const startingBalance = readDb().wallets["retailer-1"].balance;

  // Gateway reports Success for ₹1 instead of expected ₹300
  statusByOrder.set(orderId, {
    status: true,
    message: "Transaction Details",
    results: {
      txn_id: 992200,
      order_id: orderId,
      txn_amount: "1",
      utr_number: "998877665544",
      payment_mode: "UPI",
      customer_vpa: "attacker@okaxis",
      status: "Success",
    },
  });

  const returnRes = await fetch(`${baseUrl}/wallet/allapi-callback`, {
    method: "POST",
    redirect: "manual",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "text/html",
    },
    body: new URLSearchParams({ order_id: orderId, status: "Success" }).toString(),
  });
  assert.equal(returnRes.status, 302);
  assert.match(returnRes.headers.get("location") || "", /topup=amount_mismatch/);

  const statusRes = await apiJson(`/wallet/check-status?orderId=${encodeURIComponent(orderId)}`);
  assert.equal(statusRes.status, 200);
  assert.equal(statusRes.data.status, "amount_mismatch");

  const db = readDb();
  assert.equal(db.wallets["retailer-1"].balance, startingBalance);
  const topup = db.payments.find((p) => p.orderId === orderId);
  assert.equal(topup.status, "amount_mismatch");
  assert.equal(topup.receivedAmount, 1);
  const audit = db.auditLogs.find((a) => a.action === "ALLAPI_AMOUNT_MISMATCH" && a.entityId === topup.paymentId);
  assert.ok(audit, "Expected ALLAPI_AMOUNT_MISMATCH audit log entry");
});

test("failed gateway status marks order failed without crediting wallet", async () => {
  const created = await apiJson("/wallet/create-order", {
    body: { amount: 300, mode: "upi_qr" },
  });
  const { orderId } = created.data;
  const startingBalance = readDb().wallets["retailer-1"].balance;

  statusByOrder.set(orderId, {
    status: false,
    message: "Transaction Failed",
    results: {
      txn_id: 993300,
      order_id: orderId,
      txn_amount: "300",
      status: "Failed",
    },
  });

  const returnRes = await fetch(`${baseUrl}/wallet/allapi-callback`, {
    method: "POST",
    redirect: "manual",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "text/html",
    },
    body: new URLSearchParams({ order_id: orderId, status: "Failed" }).toString(),
  });
  assert.equal(returnRes.status, 302);
  assert.match(returnRes.headers.get("location") || "", /topup=failed/);

  const db = readDb();
  assert.equal(db.wallets["retailer-1"].balance, startingBalance);
  const topup = db.payments.find((p) => p.orderId === orderId);
  assert.equal(topup.status, "failed");
});

