import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const dataDir = fs.mkdtempSync(path.resolve(".tmp-distributor-test-"));
const password = "DistTestPassword123!";
const hash = `salt:${crypto.scryptSync(password, "salt", 64).toString("hex")}`;

const users = [
  {
    id: "USR-DIST-1",
    username: "DIST100",
    referralCode: "DIST100",
    role: "distributor",
    name: "Primary Distributor",
    businessName: "Odisha Hub Network",
    email: "dist1@example.test",
    mobile: "+919876543211",
    distributorFeeStatus: "paid",
    status: "active",
    kycStatus: "verified",
    emailVerifiedAt: new Date().toISOString(),
    passwordHash: hash,
  },
  {
    id: "USR-DIST-PENDING",
    username: "DIST200",
    referralCode: "DIST200",
    role: "distributor",
    name: "Pending Distributor",
    businessName: "Pending Hub",
    email: "distpending@example.test",
    mobile: "+919876543212",
    distributorFeeStatus: "pending",
    status: "active",
    kycStatus: "pending",
    emailVerifiedAt: new Date().toISOString(),
    passwordHash: hash,
  },
  {
    id: "USR-RET-MAPPED",
    username: "RET100",
    role: "retailer",
    distributorId: "USR-DIST-1",
    name: "Mapped Retailer",
    businessName: "Mapped CSC",
    email: "retmapped@example.test",
    mobile: "+919876543213",
    supabaseUserId: "sb-ret-mapped",
    status: "active",
    kycStatus: "verified",
    panmitraVleId: "PANM-LD543213",
    emailVerifiedAt: new Date().toISOString(),
    passwordHash: hash,
  },
  {
    id: "USR-RET-SOLO",
    username: "RET200",
    role: "retailer",
    name: "Solo Retailer",
    businessName: "Solo CSC",
    email: "retsolo@example.test",
    mobile: "+919876543214",
    status: "active",
    kycStatus: "verified",
    emailVerifiedAt: new Date().toISOString(),
    passwordHash: hash,
  },
  {
    id: "USR-C1D58AF9D2",
    username: "admin",
    role: "admin",
    adminRole: "super_admin",
    name: "Super Admin",
    businessName: "LD SERVICE ZONE",
    email: "admin@ldservicezone.in",
    mobile: "+919876543210",
    status: "active",
    kycStatus: "verified",
    emailVerifiedAt: new Date().toISOString(),
    passwordHash: hash,
  },
];

const sessions = [
  {
    id: "SES-DIST-1",
    userId: "USR-DIST-1",
    tokenHash: crypto.createHash("sha256").update("dist-token").digest("hex"),
    expiresAt: "2099-01-01T00:00:00.000Z",
  },
  {
    id: "SES-DIST-PEND",
    userId: "USR-DIST-PENDING",
    tokenHash: crypto.createHash("sha256").update("dist-pending-token").digest("hex"),
    expiresAt: "2099-01-01T00:00:00.000Z",
  },
  {
    id: "SES-RET-MAP",
    userId: "USR-RET-MAPPED",
    tokenHash: crypto.createHash("sha256").update("ret-mapped-token").digest("hex"),
    expiresAt: "2099-01-01T00:00:00.000Z",
  },
  {
    id: "SES-RET-SOLO",
    userId: "USR-RET-SOLO",
    tokenHash: crypto.createHash("sha256").update("ret-solo-token").digest("hex"),
    expiresAt: "2099-01-01T00:00:00.000Z",
  },
  {
    id: "SES-ADMIN",
    userId: "USR-C1D58AF9D2",
    tokenHash: crypto.createHash("sha256").update("admin-token").digest("hex"),
    expiresAt: "2099-01-01T00:00:00.000Z",
  },
];

const wallets = {
  "USR-DIST-1": { userId: "USR-DIST-1", balance: 500, creditLimit: 0, pendingSettlement: 0 },
  "USR-DIST-PENDING": { userId: "USR-DIST-PENDING", balance: 300, creditLimit: 0, pendingSettlement: 0 },
  "USR-RET-MAPPED": { userId: "USR-RET-MAPPED", balance: 1000, creditLimit: 0, pendingSettlement: 0 },
  "USR-RET-SOLO": { userId: "USR-RET-SOLO", balance: 500, creditLimit: 0, pendingSettlement: 0 },
};

const walletLedger = [
  { id: "WL-INIT-1", userId: "USR-DIST-1", type: "credit", amount: 500, reference: "INIT-1", description: "Opening", status: "success", balanceAfter: 500, createdAt: "2026-12-01T00:00:00.000Z" },
  { id: "WL-INIT-2", userId: "USR-DIST-PENDING", type: "credit", amount: 300, reference: "INIT-2", description: "Opening", status: "success", balanceAfter: 300, createdAt: "2026-12-01T00:00:00.000Z" },
  { id: "WL-INIT-3", userId: "USR-RET-MAPPED", type: "credit", amount: 1000, reference: "INIT-3", description: "Opening", status: "success", balanceAfter: 1000, createdAt: "2026-12-01T00:00:00.000Z" },
  { id: "WL-INIT-4", userId: "USR-RET-SOLO", type: "credit", amount: 500, reference: "INIT-4", description: "Opening", status: "success", balanceAfter: 500, createdAt: "2026-12-01T00:00:00.000Z" },
];

fs.writeFileSync(
  path.join(dataDir, "db.json"),
  JSON.stringify({ users, sessions, wallets, walletLedger }),
);

Object.assign(process.env, {
  LD_SKIP_ENV: "true",
  LD_NO_LISTEN: "true",
  LD_DATA_DIR: dataDir,
  DATA_STORE: "json",
  DATA_ENCRYPTION_KEY: "dist-test-encryption-key",
  SUPABASE_URL: "https://auth.example.test",
  SUPABASE_ANON_KEY: "dist-anon",
  SUPABASE_SERVICE_ROLE_KEY: "dist-service",
  RAZORPAY_KEY_ID: "rzp_test",
  RAZORPAY_KEY_SECRET: "rzp_secret",
  APINICE_API_KEY: "mock-apinice-key",
  DEMO_MODE: "true",
});

let failNextApinice = false;
const originalFetch = globalThis.fetch;
globalThis.fetch = async (url, options = {}) => {
  const target = String(url);
  if (target.startsWith("https://auth.example.test")) {
    if (target.includes("/auth/v1/signup")) {
      const body = JSON.parse(options.body || "{}");
      return Response.json({ id: `sb-${body.email}`, email: body.email, user_metadata: body.data });
    }
    if (target.includes("/auth/v1/verify")) {
      const body = JSON.parse(options.body || "{}");
      return Response.json({
        user: {
          id: `sb-${body.email}`,
          email: body.email,
          email_confirmed_at: new Date().toISOString(),
        },
      });
    }
    if (target.includes("/auth/v1/admin/users/")) {
      const idPart = decodeURIComponent(target.split("/").pop());
      const emailPart = idPart.replace(/^sb-/, "");
      return Response.json({
        id: idPart,
        email: emailPart,
        email_confirmed_at: new Date().toISOString(),
      });
    }
    if (target.includes("/auth/v1/admin/users")) {
      return Response.json({ users: [] });
    }
    return Response.json({ ok: true });
  }
  if (target.startsWith("https://apinice.in")) {
    if (failNextApinice) {
      failNextApinice = false;
      return Response.json({ status: false, message: "Simulated provider failure" }, { status: 400 });
    }
    return Response.json({
      status: true,
      success: true,
      message: "Verified",
      data: { epic_number: "ABC1234567", full_name: "Test Citizen" },
    });
  }
  if (!target.startsWith("http://127.0.0.1:")) {
    throw new Error(`Unexpected external fetch blocked in test: ${target}`);
  }
  return originalFetch(url, options);
};

let server, base;
before(async () => {
  server = (await import("../server.js")).default;
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  globalThis.fetch = originalFetch;
  fs.rmSync(dataDir, { recursive: true, force: true });
});

async function request(route, { token, body, method = body ? "POST" : "GET" } = {}) {
  const res = await fetch(`${base}${route}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: await res.json() };
}

test("distributor endpoints enforce role-based access control", async () => {
  for (const route of ["/distributor/summary", "/distributor/retailers", "/distributor/commissions"]) {
    assert.equal((await request(route)).status, 401);
    assert.equal((await request(route, { token: "ret-mapped-token" })).status, 403);
  }
  assert.equal(
    (await request("/admin/distributor-settings", {
      token: "dist-token",
      body: { defaultServiceCommissionRate: 10 },
    })).status,
    403,
  );
});

test("anyone can self-register as distributor and mapped retailer via referral code", async () => {
  const pubRes = await request("/public/distributor-config?ref=DIST100");
  assert.equal(pubRes.status, 200);
  assert.equal(pubRes.data.distributorSignupFee, 199);
  assert.equal(pubRes.data.retailerCreationFee, 49);
  assert.equal(pubRes.data.defaultServiceCommissionRate, 2);
  assert.equal(pubRes.data.referrer?.id, "USR-DIST-1");

  // Self-register Distributor
  const distSignup = await request("/auth/signup", {
    body: {
      name: "New Dist",
      businessName: "New Dist Agency",
      email: "newdist@example.test",
      mobile: "9876500011",
      password: "Password123!",
      accountType: "distributor",
    },
  });
  assert.equal(distSignup.status, 201);
  assert.equal(distSignup.data.role, "distributor");

  const distVerify = await request("/auth/signup/verify-email", {
    body: { email: "newdist@example.test", code: "123456" },
  });
  assert.equal(distVerify.status, 200);
  assert.equal(distVerify.data.user.role, "distributor");
  assert.equal(distVerify.data.user.distributorFeeStatus, "pending");
  assert.ok(distVerify.data.user.referralCode);

  // Self-register Retailer with distributor referral code
  const retSignup = await request("/auth/signup", {
    body: {
      name: "Ref Retailer",
      businessName: "Ref Shop",
      email: "refret@example.test",
      mobile: "9876500022",
      password: "Password123!",
      accountType: "retailer",
      referralCode: distVerify.data.user.referralCode,
    },
  });
  assert.equal(retSignup.status, 201);
  const retVerify = await request("/auth/signup/verify-email", {
    body: { email: "refret@example.test", code: "123456" },
  });
  assert.equal(retVerify.status, 200);
  assert.equal(retVerify.data.user.role, "retailer");
  assert.equal(retVerify.data.user.distributorId, distVerify.data.user.id);
});

test("pending distributor cannot onboard retailers until ₹199 activation fee is settled", async () => {
  const blocked = await request("/distributor/retailers", {
    token: "dist-pending-token",
    body: {
      name: "Blocked Ret",
      email: "blocked@example.test",
      mobile: "9876500033",
    },
  });
  assert.equal(blocked.status, 403);

  // Activate directly via wallet balance (300 - 199 = 101)
  const act = await request("/distributor/activate-id", {
    token: "dist-pending-token",
    body: { mode: "wallet" },
  });
  assert.equal(act.status, 200);
  assert.equal(act.data.activated, true);
  assert.equal(act.data.wallet.balance, 101);
});

test("distributor creates retailer without debiting ₹49 from distributor and deducts ₹49 from retailer wallet", async () => {
  // Primary dist has ₹500; creating retailer with ₹100 initial balance deducts ONLY ₹100 from distributor -> remaining ₹400
  // The ₹49 Retailer ID charge is deducted automatically from the Retailer's own wallet (100 - 49 = ₹51)
  const created = await request("/distributor/retailers", {
    token: "dist-token",
    body: {
      name: "Onboarded Shop",
      businessName: "Onboarded CSC",
      email: "onboarded@example.test",
      mobile: "9876500044",
      initialBalance: 100,
    },
  });
  assert.equal(created.status, 201);
  assert.equal(created.data.creationFeeDeducted, 0);
  assert.equal(created.data.distributorWallet.balance, 400);
  assert.equal(created.data.user.distributorId, "USR-DIST-1");
  assert.equal(created.data.user.retailerFeeStatus, "paid");

  // One-way transfer of ₹100 -> Distributor becomes ₹300
  const transfer = await request("/distributor/transfer", {
    token: "dist-token",
    body: {
      retailerId: created.data.user.id,
      amount: 100,
      note: "Cash deposit",
    },
  });
  assert.equal(transfer.status, 200);
  assert.equal(transfer.data.wallet.balance, 300);

  const retailersAfter = await request("/distributor/retailers", { token: "dist-token" });
  assert.equal(retailersAfter.status, 200);
  const onboardedRow = retailersAfter.data.retailers.find((r) => r.id === created.data.user.id);
  assert.equal(onboardedRow.walletBalance, 151);
  assert.equal(onboardedRow.retailerFeeStatus, "paid");

  // Debit attempt from retailer must be rejected ("Debit rahibani distributor ra")
  const debitBlocked = await request("/distributor/transfer", {
    token: "dist-token",
    body: { retailerId: created.data.user.id, amount: 50, type: "debit" },
  });
  assert.equal(debitBlocked.status, 400);

  // Insufficient balance transfer rejected (no negative/credit balance)
  const overdraw = await request("/distributor/transfer", {
    token: "dist-token",
    body: { retailerId: created.data.user.id, amount: 99999 },
  });
  assert.equal(overdraw.status, 400);

  // Unmapped solo retailer cannot receive transfer
  const unmapped = await request("/distributor/transfer", {
    token: "dist-token",
    body: { retailerId: "USR-RET-SOLO", amount: 10 },
  });
  assert.equal(unmapped.status, 403);
});

test("distributor earns automatic 2% commission on APINice, PanMitra, and completed Applications (not on failures)", async () => {
  const beforeSum = await request("/distributor/summary", { token: "dist-token" });
  const balStart = beforeSum.data.wallet.balance;

  // 1. APINice: SVC-VOTER-VERIFY price is ₹10 -> 2% = ₹0.20
  const apiRes = await request("/apinice/voter-verify", {
    token: "ret-mapped-token",
    body: { epic: "ABC1234567" },
  });
  assert.equal(apiRes.status, 200);

  // Failed APINice call must NOT credit distributor commission
  failNextApinice = true;
  const apiFailRes = await request("/apinice/voter-verify", {
    token: "ret-mapped-token",
    body: { epic: "ABC1234567" },
  });
  assert.equal(apiFailRes.status, 400);

  // 2. PanMitra: 1 Physical coupon = ₹107 -> 2% = ₹2.14
  const panRes = await request("/panmitra/buy-coupons", {
    token: "ret-mapped-token",
    body: { quantity: 1, type: "1" },
  });
  assert.equal(panRes.status, 200);

  // 3. Manual Application: PAN-NEW = ₹107 -> completed credits 2% = ₹2.14, rejected reverses ₹2.14
  const appCreate = await request("/applications", {
    token: "ret-mapped-token",
    body: { serviceId: "PAN-NEW", applicant: { "Full Name": "Citizen Dist Test" } },
  });
  assert.equal(appCreate.status, 201);
  const appId = appCreate.data.application.applicationId;
  const appPrice = Number(appCreate.data.application.customerPrice || 0);
  assert.ok(appPrice > 0);

  // Upload placeholder documents required by PAN-NEW
  for (const doc of appCreate.data.application.documents || []) {
    await request(`/applications/${appId}/documents`, {
      token: "ret-mapped-token",
      body: {
        documentName: doc.name,
        fileName: "doc.png",
        mimeType: "image/png",
        data: "data:image/png;base64,AA==",
      },
    });
  }

  const payApp = await request("/payments/pay-wallet", {
    token: "ret-mapped-token",
    body: { applicationId: appId },
  });
  assert.equal(payApp.status, 200);

  const completeApp = await request(`/applications/${appId}`, {
    token: "admin-token",
    method: "PATCH",
    body: { status: "completed", adminNote: "Done" },
  });
  assert.equal(completeApp.status, 200);

  const expectedAppComm = Number(((appPrice * 2) / 100).toFixed(2));
  const midSum = await request("/distributor/summary", { token: "dist-token" });
  const expectedEarned = Number((0.20 + 2.14 + expectedAppComm).toFixed(2));
  assert.equal(midSum.data.wallet.balance, Number((balStart + expectedEarned).toFixed(2)));

  // Reversing rejected application also reverses distributor commission
  const rejectApp = await request(`/applications/${appId}`, {
    token: "admin-token",
    method: "PATCH",
    body: { status: "rejected", adminNote: "Mismatch" },
  });
  assert.equal(rejectApp.status, 200);

  const afterRejectSum = await request("/distributor/summary", { token: "dist-token" });
  assert.equal(afterRejectSum.data.wallet.balance, Number((balStart + 0.20 + 2.14).toFixed(2)));
});

test("super admin can change global and per-distributor commission %, fees, and toggle distributor fee deduction", async () => {
  // Update global rate to 5% and toggle ON distributor fee deduction
  const updateSettings = await request("/admin/distributor-settings", {
    token: "admin-token",
    body: {
      defaultServiceCommissionRate: 5,
      rechargeCommissionRate: 0,
      distributorSignupFee: 199,
      retailerCreationFee: 49,
      deductRetailerFeeFromDistributor: true,
    },
  });
  assert.equal(updateSettings.status, 200);
  assert.equal(updateSettings.data.settings.defaultServiceCommissionRate, 5);
  assert.equal(updateSettings.data.settings.deductRetailerFeeFromDistributor, true);

  // With toggle ON, creating a retailer deducts ₹49 from distributor wallet
  const preDist = await request("/distributor/summary", { token: "dist-token" });
  const paidCreate = await request("/distributor/retailers", {
    token: "dist-token",
    body: {
      name: "Admin Toggle Fee Shop",
      email: "togglededuct@example.test",
      mobile: "9876500055",
      initialBalance: 0,
    },
  });
  assert.equal(paidCreate.status, 201);
  assert.equal(paidCreate.data.creationFeeDeducted, 49);
  assert.equal(paidCreate.data.distributorWallet.balance, Number((preDist.data.wallet.balance - 49).toFixed(2)));

  // Toggle back OFF (retailer pays ₹49 from own wallet when funded)
  const resetToggle = await request("/admin/distributor-settings", {
    token: "admin-token",
    body: {
      defaultServiceCommissionRate: 5,
      rechargeCommissionRate: 0,
      distributorSignupFee: 199,
      retailerCreationFee: 49,
      deductRetailerFeeFromDistributor: false,
    },
  });
  assert.equal(resetToggle.status, 200);

  const zeroBalanceRetailer = await request("/distributor/retailers", {
    token: "dist-token",
    body: {
      name: "Retailer Pays Own Fee Shop",
      email: "retailerownfee@example.test",
      mobile: "9876500066",
      initialBalance: 0,
    },
  });
  assert.equal(zeroBalanceRetailer.status, 201);
  assert.equal(zeroBalanceRetailer.data.creationFeeDeducted, 0);
  assert.equal(zeroBalanceRetailer.data.user.retailerFeeStatus, "pending");

  // Funding retailer wallet with ₹100 via admin credit automatically deducts ₹49 ID charge from retailer's wallet -> ₹51
  const fundRetailer = await request("/admin/wallet/adjust", {
    token: "admin-token",
    body: {
      userId: zeroBalanceRetailer.data.user.id,
      type: "credit",
      amount: 100,
      reason: "Test topup",
    },
  });
  assert.equal(fundRetailer.status, 200);
  assert.equal(fundRetailer.data.wallet.balance, 51);

  const distBalBeforeCommission = (await request("/distributor/summary", { token: "dist-token" })).data.wallet.balance;

  // Set custom per-distributor override rate of 10% for USR-DIST-1
  const customRateRes = await request("/admin/users/USR-DIST-1/distributor", {
    token: "admin-token",
    method: "PATCH",
    body: { distributorCommissionRate: 10 },
  });
  assert.equal(customRateRes.status, 200);
  assert.equal(customRateRes.data.effectiveCommissionRate, 10);

  // APINice ₹10 service now awards 10% = ₹1.00 to USR-DIST-1
  const apiRes = await request("/apinice/voter-verify", {
    token: "ret-mapped-token",
    body: { epic: "XYZ9876543" },
  });
  assert.equal(apiRes.status, 200);

  const postDist = await request("/distributor/summary", { token: "dist-token" });
  assert.equal(postDist.data.wallet.balance, Number((distBalBeforeCommission + 1.0).toFixed(2)));

  // Super Admin can assign solo retailer to USR-DIST-1 and promote another user to distributor
  const assignRes = await request("/admin/users/USR-RET-SOLO/distributor", {
    token: "admin-token",
    method: "PATCH",
    body: { distributorId: "USR-DIST-1" },
  });
  assert.equal(assignRes.status, 200);
  assert.equal(assignRes.data.user.distributorId, "USR-DIST-1");

  const kycRes = await request("/admin/kyc", { token: "admin-token" });
  assert.equal(kycRes.status, 200);
  assert.ok(kycRes.data.kyc.some((item) => item.id === "USR-DIST-1" && item.role === "distributor"));

  // Super Admin can promote a retailer to distributor and activate a pending distributor via UTR approval
  const promoteRes = await request("/admin/users/USR-RET-SOLO/role", {
    token: "admin-token",
    method: "PATCH",
    body: { role: "distributor" },
  });
  assert.equal(promoteRes.status, 200);
  assert.equal(promoteRes.data.user.role, "distributor");
  assert.equal(promoteRes.data.user.distributorFeeStatus, "paid");

  const usersList = await request("/admin/users", { token: "admin-token" });
  const selfRegDist = usersList.data.users.find((u) => u.email === "newdist@example.test");
  assert.ok(selfRegDist);
  assert.equal(selfRegDist.distributorFeeStatus, "pending");

  const approveDistRes = await request(`/admin/users/${selfRegDist.id}/distributor`, {
    token: "admin-token",
    method: "PATCH",
    body: { distributorFeeStatus: "paid" },
  });
  assert.equal(approveDistRes.status, 200);
  assert.equal(approveDistRes.data.user.distributorFeeStatus, "paid");
});
