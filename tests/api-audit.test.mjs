import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const dataDir = fs.mkdtempSync(path.resolve(".tmp-api-audit-"));
const password = "AuditPassword123!";
const hash = `salt:${crypto.scryptSync(password, "salt", 64).toString("hex")}`;
const users = [
  { id: "retailer", role: "retailer", email: "retailer@example.test", supabaseUserId: "sb-retailer", status: "active" },
  { id: "other", role: "retailer", email: "other@example.test", status: "active" },
  { id: "suspended", role: "retailer", email: "suspended@example.test", status: "suspended" },
  { id: "admin", role: "admin", email: "admin@example.test", status: "active" },
].map(u => ({ ...u, name: u.id, passwordHash: hash, emailVerifiedAt: new Date().toISOString() }));
fs.writeFileSync(path.join(dataDir, "db.json"), JSON.stringify({
  users,
  sessions: users.map(u => ({ userId: u.id, tokenHash: crypto.createHash("sha256").update(u.id).digest("hex"), expiresAt: "2099-01-01" })),
  applications: ["first", "second"].map(applicationId => ({ applicationId, userId: "retailer", customerPrice: 100, status: "payment_pending", documents: [] })),
  payments: [{ paymentId: "pay-first", applicationId: "first", userId: "retailer", orderId: "order-first", amount: 100, mode: "razorpay", status: "created" }],
}));
Object.assign(process.env, {
  LD_SKIP_ENV: "true", LD_NO_LISTEN: "true", LD_DATA_DIR: dataDir,
  DATA_STORE: "json",
  DATA_ENCRYPTION_KEY: "audit-only-encryption-key", SUPABASE_URL: "https://auth.example.test",
  SUPABASE_ANON_KEY: "audit-anon", SUPABASE_SERVICE_ROLE_KEY: "audit-service",
  RAZORPAY_KEY_ID: "audit", RAZORPAY_KEY_SECRET: "audit-payment-secret", RAZORPAY_WEBHOOK_SECRET: "audit-webhook-secret",
  GOOGLE_SHEET_ID: "", GOOGLE_SERVICE_ACCOUNT_JSON: "", ADMIN_PASSWORD: "", VERCEL: "",
  DEMO_MODE: "true",
});
const originalFetch = globalThis.fetch;
globalThis.fetch = async (url, options) => {
  if (String(url).startsWith("https://auth.example.test")) {
    if (String(url).endsWith("/auth/v1/user")) return Response.json({ id: "sb-retailer" });
    return Response.json({ error: "Invalid credentials" }, { status: 400 });
  }
  if (String(url).startsWith("https://apinice.in")) {
    if (String(url).includes("balance")) return Response.json({ success: true, status: "success", balance: 48.10, currency: "INR" });
    if (String(url).includes("challan")) return Response.json({ status: true, data: { vehicle_number: "OD02AB1234", challan_count: 0, total_amount: 0, challans: [] }, message: "No challan records found", balance: "48.10" });
    if (String(url).includes("abha")) return Response.json({ success: true, message: "ABHA Card generated", data: { image_base64: "data:image/png;base64,mock_image", pdf: "mock_pdf", fields: { name: "Test Citizen" } }, balance_remaining: "48.10" });
    if (String(url).includes("voter_id_verification")) return Response.json({ status: true, success: true, message: "done", data: { epic_number: "ABC1234567", full_name: "Rahul Sharma", relation_name: "Rajesh Sharma", relation_type: "Father", age: "32", gender: "Male", state: "Odisha", district: "Khordha", assembly: "Bhubaneswar", polling_station: "Govt High School" }, balance: "48.10" });
    if (String(url).includes("voter_pdf_download")) return Response.json({ success: true, status: "SUCCESS", message: "PDF Generated", order_id: "ORD-VTR-123", pdf_url: "https://apinice.in/sample_voter.pdf", balance_remaining: "48.10" });
    if (String(url).includes("voter_link_instant") || String(url).includes("voter_link_instent") || String(url).includes("voter_link_request")) return Response.json({ status: "success", success: true, message: "Voter Mobile Instant Link Successful, Payment Deducted", data: { request_id: 22, request_status: "completed", reference: "S18082V8C0411261200011 / VMLINK_CB645B5CDAC6BF09", charge: "28.50", balance: "144.80", note: "Number linked instantly — charge retained." }, ref_id: "REF-9988", application_no: "APP-5544", amount: "14.10", balance_left: "48.10" });
    if (String(url).includes("ll_pdf")) return Response.json({ success: true, message: "LL PDF fetched", data: { pdf_base64: "JVBERi0xLjQK...mock_ll_pdf" }, balance_remaining: "48.10" });
    if (String(url).includes("llpass_manual2_request")) {
      if (String(url).includes("action=status")) {
        const isFail = String(url).includes("request_id=9999");
        const st = isFail ? "failed" : "completed";
        return Response.json({ success: true, status: st, api_status: st, can_refresh: false });
      }
      if (String(url).includes("action=screenshot")) {
        return new Response(Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10]), {
          status: 200,
          headers: { "Content-Type": "image/png" },
        });
      }
      const bodyStr = String(options?.body || "");
      const isResend = bodyStr.includes("type=resend");
      return Response.json({
        success: true,
        message: isResend ? "Resend task submitted! ₹1.00 deducted." : "Exam task submitted! ₹60.00 deducted.",
        request_id: isResend ? 9999 : 1234,
        api_db_id: "db_mock_1",
        api_task_id: "task_mock_1",
        api_status: "pending",
        balance: "581.60",
        charge: isResend ? "1.00" : "60.00",
      });
    }
    if (String(url).includes("chassis_to_rc_p4p")) return Response.json({ StatusCode: 100, status: true, plate: "OD02AB1234", full_name: "Rahul Sharma", relation_name: "Rajesh Sharma", data: { query_result: { plate: "OD02AB1234", reg_date: "12-Apr-2023", expiry: "11-Apr-2038", rto_office: "Bhubaneswar", reg_status: "ACTIVE" } } });
    if (String(url).includes("rc_to_mobile")) return Response.json({ StatusCode: 100, status: true, holder: { full_name: "Rahul Sharma", relation_name: "Rajesh Sharma", contact: "9876543210" } });
    if (String(url).includes("eshram")) return Response.json({ success: true, message: "e-Shram PDF fetched", data: { pdf_base64: "data:application/pdf;base64,JVBERi0xLjQK...mock_eshram_pdf" }, balance_remaining: "48.10" });
    if (String(url).includes("aadhar_pvc_convert")) return Response.json({ success: true, message: "PVC PDF fetched", data: { pdf_base64: "data:application/pdf;base64,JVBERi0xLjQK...mock_pvc_pdf" }, balance_remaining: "48.10" });
    if (String(url).includes("agristack_approved_farmers_pdf")) return Response.json({ status: 100, statusMessage: "success", message: "Farmer PDF Generated Successfully", application_no: "AGRI-9988-77", data: { name: "Ramesh Pradhan", uidNumber: "543210987654", state: "OD", pdf: "data:application/pdf;base64,JVBERi0xLjQK...mock_farmer_pdf" }, balance: "48.10" });
    if (String(url).includes("udyog_aadhaar")) return Response.json({ status: true, data: { uan: "UDYAM-GJ-25-0000000", name_of_enterprise: "ABC INDUSTRIES", certificate_url: "", main_details: { major_activity: "Manufacturing", organization_type: "Proprietary", social_category: "General", date_of_commencement: "2012-10-17", city: "VAPI", state: "GUJARAT", pin: "396195" }, plants: [{ unit_name: "UNIT 1", city: "VAPI", state: "GUJARAT", pin: "396195" }] }, balance: "48.10" });
    if (String(url).includes("npci-aadhaar-link-status")) return Response.json({ status: true, StatusCode: 100, message: "NPCI Data fetched successfully", data: { aadhaar: "543210987654", bank: "STATE BANK OF INDIA", status: "ACTIVE", last_update: "2024-01-15" }, balance: "48.10" });
    if (String(url).includes("gst_details")) return Response.json({ status: "200", details: { gstin: "24AAACC1206D1ZM", legal_name: "ABC PRIVATE LIMITED", trade_name: "ABC TECH", status: "Active", constitution: "Private Limited Company", tax_payer_type: "Regular", registration_date: "01/07/2017", state_jurisdiction: "Ward 1, Range 2", principal_address: "123 Commercial Plaza, Ahmedabad, Gujarat, 380001" }, balance: "48.10" });
    if (String(url).includes("passport_verification")) return Response.json({ status: true, message: "Passport Data fetched successfully", data: { holder_name: "SURESH KUMAR PATEL", dob: "15-08-1988", passport_number: "M1234567", application_date: "10-02-2023", file_number: "CA1073849182390" }, balance: "48.10" });
    if (String(url).includes("ifsc_details")) return Response.json({ status: "200", data: { BANK: "STATE BANK OF INDIA", BRANCH: "BHUBANESWAR MAIN", CITY: "BHUBANESWAR", DISTRICT: "KHORDHA", STATE: "ODISHA", ADDRESS: "MAIN BRANCH, UNIT 1", CONTACT: "0674-2500000", IFSC: "SBIN0001234", MICR: "751002002", IMPS: true, NEFT: true, RTGS: true, UPI: true }, balance: "48.10" });
    if (String(url).includes("electric_bill_pdf")) return Response.json({ status: 100, message: "Bill PDF Generated", caNumber: "123456789", balance: 48.10, pdf_base64: "data:application/pdf;base64,JVBERi0xLjQK...mock_electric_bill" });
    if (String(url).includes("find_pan")) return Response.json({ status: "success", data: { pan_number: "ABCDE1234F", full_name: "RAHUL KUMAR", aadhaar: "123456789012", application_no: "APP-PAN-99", balance_remaining: "48.10" }, message: "PAN found successfully" });
    if (String(url).includes("pan_details")) return Response.json({ status: "success", data: { pan_no: "ABCDE1234F", name: "JOHN DOE", father: "ROBERT DOE", dob: "1990-01-15", gender: "M", balance_remaining: "48.10" } });
    if (String(url).includes("voter-manual-pdf")) return Response.json({ status: "success", message: "Voter PDF Manual submitted successfully", data: { epic_no: "ABC1234567", name: "RAHUL KUMAR", pdf_url: "https://apinice.in/sample_voter_card.pdf" }, balance_remaining: "48.10" });
    if (String(url).includes("aadhar-manual")) return Response.json({ status: "success", message: "Aadhaar Card Manual generated successfully", data: { aadharno: "123456789012", name: "Rahul Kumar", pdf_url: "https://apinice.in/sample_aadhaar.pdf" }, balance_remaining: "48.10" });
    if (String(url).includes("pan_card_print")) return Response.json({ status: "success", message: "PAN Card High-Res generated successfully", data: { id: "PAN-9988", pan_number: "ABCDE1234F", name: "RAHUL KUMAR", pdf_url: "https://apinice.in/sample_pan.pdf", status: "completed" }, balance: "48.10" });
    if (String(url).includes("gst_to_pan")) return Response.json({ status: true, gst: "24AAACC1206D1ZM", pan: "AAACC1206D", message: "GST to PAN verification successful", balance: "48.10" });
    if (String(url).includes("pan_to_gst")) return Response.json({ status: "200", message: "Success", pan: "AAACC1206D", count: 1, items: [{ gstin: "24AAACC1206D1ZM", auth_status: "Active", state: "Gujarat" }], balance: "48.10" });
    if (String(url).includes("pan_to_aadhaar")) return Response.json({ status: true, pan: "AAACC1206D", aadhaar: "XXXXXXXX1234", name: "MOCK HOLDER", message: "Success", balance: "48.10" });
    if (String(url).includes("mobile_to_rc")) return Response.json({ status: true, data: { mobile: "9876543210", count: 2, rc_numbers: ["OD02AB1234", "OD02CD5678"] }, balance: "48.10" });
    if (String(url).includes("pan_address_details")) return Response.json({ status: true, data: { pan_number: "AAACC1206D", full_name: "JOHN DOE", dob: "1990-01-15", category: "individual", aadhaar_linked: true, masked_aadhaar: "XXXXXXXX1234", email: "john@example.com", phone_number: "9876543210", address: { line_1: "Flat 101", line_2: "Green Park", street: "MG Road", city: "Bhubaneswar", state: "Odisha", zip: "751024", country: "INDIA", full: "Flat 101, Green Park, MG Road, Bhubaneswar, Odisha 751024" } }, balance: "48.10" });
    if (String(url).includes("pan_ocr")) return Response.json({ status: true, data: { pan_number: "ABCDE1234F", name: "JOHN DOE", father_name: "ROBERT DOE", dob: "15/01/1990", confidence: "High" }, balance: "48.10" });
    return Response.json({ status: "success", data: { pdf: "JVBERi0xLjQK...mock_pdf" }, balance_remaining: "38.70" });
  }
  if (!String(url).startsWith("http://127.0.0.1:")) throw new Error("External calls are forbidden in audit tests");
  return originalFetch(url, options);
};
let server, base;
before(async () => {
  server = (await import("../server.js")).default;
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${server.address().port}/api`;
});
after(async () => {
  await new Promise(resolve => server.close(resolve));
  globalThis.fetch = originalFetch;
});
async function request(route, { token, body, method = body ? "POST" : "GET", headers = {} } = {}) {
  const response = await fetch(base + route, { method, headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined });
  return { status: response.status, data: await response.json(), headers: response.headers };
}

test("protected routes require authentication", async () => {
  for (const route of ["/auth/me", "/wallet", "/applications", "/admin/users", "/admin/stats"]) assert.equal((await request(route)).status, 401, route);
});
test("retailers cannot access any admin endpoint", async () => {
  for (const route of ["/admin/users", "/admin/stats", "/admin/transactions", "/admin/commissions", "/admin/kyc", "/admin/audit"]) assert.equal((await request(route, { token: "retailer" })).status, 403, route);
});
test("suspended users cannot reuse existing sessions", async () => assert.equal((await request("/wallet", { token: "suspended" })).status, 401));
test("failed Supabase login cannot fall back to old local password", async () => assert.equal((await request("/auth/login", { body: { credential: users[0].email, password } })).status, 401));
test("local admin login remains available", async () => assert.equal((await request("/auth/login", { body: { credential: users[3].email, password } })).status, 200));
test("login by username and remember-me works", async () => {
  const res = await request("/auth/login", { body: { credential: "admin", password, remember: true } });
  assert.equal(res.status, 200);
  assert.ok(res.data.token);
  assert.equal(res.data.user.role, "admin");
});
test("application price and documents come from server catalogue", async () => {
  const result = await request("/applications", { token: "retailer", body: { serviceId: "PAN-NEW", serviceName: "Tampered", customerPrice: 0, commission: 999999, documents: [], applicant: { "Full Name": "Test Applicant" } } });
  assert.equal(result.status, 201);
  assert.notEqual(result.data.application.customerPrice, 0);
  assert.notEqual(result.data.application.commission, 999999);
  assert.ok(result.data.application.documents.length);
  assert.equal((await request("/payments/create-order", { token: "retailer", body: { applicationId: result.data.application.applicationId } })).status, 400);
});
test("unknown service rejected", async () => assert.equal((await request("/applications", { token: "retailer", body: { serviceId: "fake", applicant: { name: "Test" } } })).status, 400));
test("unknown application documents are rejected before storage", async () => {
  const created = await request("/applications", { token: "retailer", body: { serviceId: "PAN-NEW", applicant: { "Full Name": "Upload Audit" } } });
  assert.equal(created.status, 201);
  const applicationId = created.data.application.applicationId;
  const uploaded = await request(`/applications/${applicationId}/documents`, { token: "retailer", body: { documentName: "Not Required", fileName: "unknown.png", mimeType: "image/png", data: "data:image/png;base64,AA==" } });
  assert.equal(uploaded.status, 400);
  assert.equal(fs.existsSync(path.join(dataDir, "uploads", "applications", applicationId)), false);
});
test("demo application submission records without payment", async () => {
  const created = await request("/applications", { token: "retailer", body: { serviceId: "PAN-NEW", applicant: { "Full Name": "Demo Applicant", "Date of Birth": "2000-01-01", "Mobile Number": "9876543210", "Father's Name": "Parent" } } });
  assert.equal(created.status, 201);
  for (const document of created.data.application.documents) {
    const uploaded = await request(`/applications/${created.data.application.applicationId}/documents`, { token: "retailer", body: { documentName: document.name, fileName: `${document.name}.png`, mimeType: "image/png", data: "data:image/png;base64,AA==" } });
    assert.equal(uploaded.status, 201);
  }
  const submitted = await request("/payments/create-order", { token: "retailer", body: { applicationId: created.data.application.applicationId } });
  assert.equal(submitted.status, 200);
  assert.equal(submitted.data.mode, "demo");
  assert.equal(submitted.data.application.status, "submitted");
});
test("other users cannot list someone else's applications", async () => assert.equal((await request("/applications", { token: "other" })).data.applications.length, 0));
test("valid signature cannot pay a different application", async () => {
  const signature = crypto.createHmac("sha256", process.env.RAZORPAY_KEY_SECRET).update("order-first|gateway-first").digest("hex");
  assert.equal((await request("/payments/verify", { token: "retailer", body: { applicationId: "second", razorpay_order_id: "order-first", razorpay_payment_id: "gateway-first", razorpay_signature: signature } })).status, 400);
});
test("malformed payment signature returns 400 instead of crashing", async () => assert.equal((await request("/payments/verify", { token: "retailer", body: { applicationId: "first", razorpay_order_id: "order-first", razorpay_payment_id: "gateway-first", razorpay_signature: "x" } })).status, 400));
test("unsigned payment webhook rejected", async () => assert.equal((await request("/payments/webhook", { body: { event: "payment.captured" } })).status, 400));
test("payment verification is idempotent", async () => {
  const body = { applicationId: "first", razorpay_order_id: "order-first", razorpay_payment_id: "gateway-first", razorpay_signature: crypto.createHmac("sha256", process.env.RAZORPAY_KEY_SECRET).update("order-first|gateway-first").digest("hex") };
  assert.equal((await request("/payments/verify", { token: "retailer", body })).status, 200);
  assert.equal((await request("/payments/verify", { token: "retailer", body })).data.message, "Payment already verified");
});
test("untrusted origin is not reflected in CORS", async () => assert.notEqual((await request("/health", { headers: { Origin: "https://untrusted.vercel.app" } })).headers.get("access-control-allow-origin"), "https://untrusted.vercel.app"));
test("support tickets reach admin and replies reach their owner", async () => {
  const created = await request("/support/tickets", { token: "retailer", body: { subject: "Audit support", message: "Please check my application" } });
  assert.equal(created.status, 201);
  const id = created.data.ticket.id;
  assert.ok((await request("/admin/help", { token: "admin" })).data.helpRequests.some(item => item.id === id));
  assert.equal((await request(`/admin/help/${id}`, { token: "admin", method: "PATCH", body: { status: "resolved", adminReply: "Reviewed" } })).status, 200);
  assert.equal((await request("/support/tickets", { token: "retailer" })).data.tickets.find(item => item.id === id).adminReply, "Reviewed");
  assert.equal((await request("/support/tickets", { token: "other" })).data.tickets.length, 0);
});
test("KYC cannot be approved before submission", async () => assert.equal((await request("/admin/kyc/retailer", { token: "admin", method: "PATCH", body: { status: "verified" } })).status, 400));
test("KYC documents require admin authorization", async () => assert.equal((await request("/admin/kyc/retailer/documents/aadhaar", { token: "other" })).status, 403));
test("admin can download submitted KYC documents", async () => {
  const document = { fileName: "proof.png", mimeType: "image/png", data: "data:image/png;base64,AA==" };
  const submitted = await request("/kyc", { token: "retailer", body: {
    fullName: "Audit Retailer", dob: "1990-01-01", pan: "ABCDE1234F", aadhaar: "123456789012",
    address: "Audit Street", city: "Pune", state: "Maharashtra", pincode: "411001",
    bankAccount: "1234567890", ifsc: "SBIN0001234", accountHolder: "Audit Retailer",
    documents: { panCard: document, aadhaarCard: document, selfie: document, bankProof: document },
  } });
  assert.equal(submitted.status, 201);
  const response = await fetch(`${base}/admin/kyc/retailer/documents/panCard`, { headers: { Authorization: "Bearer admin" } });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "image/png");
  assert.equal((await response.arrayBuffer()).byteLength, 1);
});
test("admin cannot complete unpaid application", async () => assert.equal((await request("/applications/second", { token: "admin", method: "PATCH", body: { status: "completed" } })).status, 400));
test("signed webhook with wrong amount is rejected", async () => {
  const body = { event: "payment.captured", payload: { payment: { entity: { id: "another", order_id: "order-first", amount: 1, currency: "INR" } } } };
  const signature = crypto.createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET).update(JSON.stringify(body)).digest("hex");
  assert.equal((await request("/payments/webhook", { body, headers: { "x-razorpay-signature": signature } })).status, 400);
});

test("admin can adjust user wallet balance with credit and debit", async () => {
  const creditRes = await request("/admin/wallet/adjust", {
    token: "admin",
    body: { userId: "retailer", type: "credit", amount: 500, reason: "Cash deposit" },
  });
  assert.equal(creditRes.status, 200);
  assert.equal(creditRes.data.ok, true);
  assert.equal(creditRes.data.wallet.balance, 500);

  const debitRes = await request("/admin/wallet/adjust", {
    token: "admin",
    body: { userId: "retailer", type: "debit", amount: 150, reason: "Test debit" },
  });
  assert.equal(debitRes.status, 200);
  assert.equal(debitRes.data.ok, true);
  assert.equal(debitRes.data.wallet.balance, 350);
});

test("retailers cannot adjust wallet balances", async () => {
  const res = await request("/admin/wallet/adjust", {
    token: "retailer",
    body: { userId: "retailer", type: "credit", amount: 1000 },
  });
  assert.equal(res.status, 403);
});

test("retailer can pay for application using wallet balance", async () => {
  const created = await request("/applications", {
    token: "retailer",
    body: {
      serviceId: "PAN-NEW",
      applicant: { "Full Name": "Wallet Pay Applicant", "Date of Birth": "1995-05-05", "Mobile Number": "9988776655", "Father's Name": "Parent" },
    },
  });
  assert.equal(created.status, 201);
  const applicationId = created.data.application.applicationId;
  for (const document of created.data.application.documents) {
    await request(`/applications/${applicationId}/documents`, {
      token: "retailer",
      body: { documentName: document.name, fileName: `${document.name}.png`, mimeType: "image/png", data: "data:image/png;base64,AA==" },
    });
  }

  const walletBefore = (await request("/wallet", { token: "retailer" })).data.wallet.balance;
  const price = created.data.application.customerPrice;

  const paid = await request("/payments/pay-wallet", {
    token: "retailer",
    body: { applicationId },
  });
  assert.equal(paid.status, 200);
  assert.equal(paid.data.ok, true);
  assert.equal(paid.data.application.status, "submitted");
  assert.equal(paid.data.mode, "wallet");

  const walletAfter = (await request("/wallet", { token: "retailer" })).data.wallet.balance;
  assert.equal(Number(walletAfter.toFixed(2)), Number((walletBefore - price).toFixed(2)));
});

test("retailer cannot pay for application with insufficient wallet balance", async () => {
  const created = await request("/applications", {
    token: "other",
    body: {
      serviceId: "PAN-NEW",
      applicant: { "Full Name": "Broke Applicant", "Date of Birth": "1995-05-05", "Mobile Number": "9988776655", "Father's Name": "Parent" },
    },
  });
  assert.equal(created.status, 201);
  const applicationId = created.data.application.applicationId;
  for (const document of created.data.application.documents) {
    await request(`/applications/${applicationId}/documents`, {
      token: "other",
      body: { documentName: document.name, fileName: `${document.name}.png`, mimeType: "image/png", data: "data:image/png;base64,AA==" },
    });
  }

  const paid = await request("/payments/pay-wallet", {
    token: "other",
    body: { applicationId },
  });
  assert.equal(paid.status, 400);
  assert.match(paid.data.error, /Insufficient wallet balance/i);
});

test("wallet top-up rejects amount below ₹300", async () => {
  const rejected = await request("/wallet/create-order", {
    token: "other",
    body: { amount: 200 },
  });
  assert.equal(rejected.status, 400);
  assert.match(rejected.data.error, /Minimum wallet deposit is ₹300/i);
});

test("demo wallet top-up adds funds to wallet and ledger", async () => {
  const created = await request("/wallet/create-order", {
    token: "other",
    body: { amount: 300 },
  });
  assert.equal(created.status, 200);
  assert.equal(created.data.mode, "demo");

  const verified = await request("/wallet/verify", {
    token: "other",
    body: { mode: "demo", razorpay_order_id: created.data.orderId },
  });
  assert.equal(verified.status, 200);
  assert.equal(verified.data.ok, true);
  assert.equal(verified.data.wallet.balance, 300);

  const ledger = await request("/wallet/ledger", { token: "other" });
  assert.equal(ledger.status, 200);
  assert.ok(ledger.data.ledger.length > 0);
  assert.equal(ledger.data.ledger[0].amount, 300);
});

test("dynamic UPI QR wallet top-up creates order, checks status, and verifies credit", async () => {
  const created = await request("/wallet/create-order", {
    token: "retailer",
    body: { amount: 500, mode: "upi_qr" },
  });
  assert.equal(created.status, 200);
  assert.equal(created.data.mode, "upi_qr");
  assert.ok(created.data.orderId.startsWith("LDORD") || created.data.orderId.startsWith("LD-ORD-"));
  assert.ok(created.data.upiString.includes("upi://pay"));
  assert.equal(created.data.amountRupees, 500);

  // Check initial pending status
  const pendingStatus = await request(`/wallet/check-status?orderId=${created.data.orderId}`, {
    token: "retailer",
  });
  assert.equal(pendingStatus.status, 200);
  assert.equal(pendingStatus.data.status, "created");

  // Verify payment
  const verified = await request("/wallet/verify", {
    token: "retailer",
    body: { mode: "upi_qr", orderId: created.data.orderId },
  });
  assert.equal(verified.status, 200);
  assert.equal(verified.data.ok, true);
  assert.ok(verified.data.wallet.balance >= 500);

  // Check paid status
  const paidStatus = await request(`/wallet/check-status?orderId=${created.data.orderId}`, {
    token: "retailer",
  });
  assert.equal(paidStatus.status, 200);
  assert.equal(paidStatus.data.status, "paid");
  assert.equal(paidStatus.data.wallet.balance, verified.data.wallet.balance);

  // Ledger verification
  const ledger = await request("/wallet/ledger", { token: "retailer" });
  assert.equal(ledger.status, 200);
  assert.ok(ledger.data.ledger.some(entry => entry.reference === created.data.paymentId && entry.amount === 500));
});

test("paytm callback verifies order and credits user wallet", async () => {
  const created = await request("/wallet/create-order", {
    token: "retailer",
    body: { amount: 300, mode: "upi_qr" },
  });
  assert.equal(created.status, 200);

  // Call paytm callback with TXN_SUCCESS
  const callbackRes = await request("/wallet/paytm-callback", {
    method: "POST",
    body: {
      ORDERID: created.data.orderId,
      STATUS: "TXN_SUCCESS",
      TXNID: "PAYTM-TXN-123456",
      TXNAMOUNT: "300.00",
    },
  });
  assert.equal(callbackRes.status, 200);
  assert.equal(callbackRes.data.status, "OK");
  assert.equal(callbackRes.data.paymentStatus, "paid");

  // Verify status reflects paid
  const statusRes = await request(`/wallet/check-status?orderId=${created.data.orderId}`, {
    token: "retailer",
  });
  assert.equal(statusRes.status, 200);
  assert.equal(statusRes.data.status, "paid");
});

test("retailer can list pending wallet top-ups and submit UTR", async () => {
  const created = await request("/wallet/create-order", {
    token: "retailer",
    body: { amount: 350, mode: "upi_qr" },
  });
  assert.equal(created.status, 200);

  // List pending orders
  const pending = await request("/wallet/pending-orders", { token: "retailer" });
  assert.equal(pending.status, 200);
  assert.ok(pending.data.pending.some((p) => p.orderId === created.data.orderId));

  // Submit UTR to claim
  const claim = await request("/wallet/claim-pending", {
    token: "retailer",
    body: { orderId: created.data.orderId, utrNumber: "429381928471" },
  });
  assert.equal(claim.status, 200);
  assert.equal(claim.data.submittedUtr, "429381928471");
});

test("super admin can list top-up orders and approve uncredited top-up", async () => {
  const created = await request("/wallet/create-order", {
    token: "retailer",
    body: { amount: 450, mode: "upi_qr" },
  });
  assert.equal(created.status, 200);

  // Admin lists top-ups
  const topups = await request("/admin/wallet/topups", { token: "admin" });
  assert.equal(topups.status, 200);
  assert.ok(topups.data.topups.some((t) => t.orderId === created.data.orderId));

  // Super Admin approves top-up
  const approve = await request("/admin/wallet/approve-topup", {
    token: "admin",
    body: {
      orderId: created.data.orderId,
      utrNumber: "429381928472",
      note: "Customer payment confirmed via bank",
    },
  });
  assert.equal(approve.status, 200);
  assert.equal(approve.data.ok, true);
  assert.equal(approve.data.payment.status, "paid");

  // Wallet of retailer is credited
  const walletRes = await request("/wallet", { token: "retailer" });
  assert.equal(walletRes.status, 200);
  assert.ok(walletRes.data.wallet.balance >= 450);
});

test("allapi webhook callback verifies order and credits user wallet", async () => {
  const created = await request("/wallet/create-order", {
    token: "retailer",
    body: { amount: 300, mode: "upi_qr" },
  });
  assert.equal(created.status, 200);

  // Call allapi callback with status=success
  const callbackRes = await request("/wallet/allapi-callback", {
    method: "POST",
    body: {
      order_id: created.data.orderId,
      status: "success",
      txn_id: "ALLAPI-TXN-987654",
      utr_number: "UTR9876543210",
      txn_amount: "300.00",
    },
  });
  assert.equal(callbackRes.status, 200);
  assert.equal(callbackRes.data.status, "OK");
  assert.equal(callbackRes.data.paymentStatus, "paid");

  // Verify status reflects paid
  const statusRes = await request(`/wallet/check-status?orderId=${created.data.orderId}`, {
    token: "retailer",
  });
  assert.equal(statusRes.status, 200);
  assert.equal(statusRes.data.status, "paid");
});

test("password reset revokes existing local sessions", async () => {
  assert.equal((await request("/auth/reset-password", { body: { accessToken: "audit-reset", password: "NewAuditPassword123!" } })).status, 200);
  assert.equal((await request("/auth/me", { token: "retailer" })).status, 401);
});
test("logout invalidates session", async () => {
  assert.equal((await request("/auth/logout", { token: "other", body: {} })).status, 200);
  assert.equal((await request("/auth/me", { token: "other" })).status, 401);
});

test("super admin can create staff accounts and assign sub-admin roles", async () => {
  const res = await request("/admin/staff", {
    token: "admin",
    body: {
      name: "Support Staff Agent",
      email: "support.audit@example.test",
      mobile: "9876543210",
      password: "AuditPassword123!",
      adminRole: "support_staff",
    },
  });
  assert.equal(res.status, 201);
  assert.equal(res.data.ok, true);
  assert.equal(res.data.user.role, "admin");
  assert.equal(res.data.user.adminRole, "support_staff");
});

test("super admin can authorize and change user roles", async () => {
  const res = await request("/admin/users/retailer/role", {
    token: "admin",
    method: "PATCH",
    body: {
      role: "admin",
      adminRole: "verification_agent",
    },
  });
  assert.equal(res.status, 200);
  assert.equal(res.data.ok, true);
  assert.equal(res.data.user.role, "admin");
  assert.equal(res.data.user.adminRole, "verification_agent");
});

test("retailers cannot create staff accounts or authorize roles", async () => {
  const loginRes = await request("/auth/login", { body: { credential: "other@example.test", password } });
  const retailerToken = loginRes.data.token;
  assert.equal((await request("/admin/staff", { token: retailerToken, body: { name: "Fake", email: "fake@test.com", password: "pwd", adminRole: "super_admin" } })).status, 403);
  assert.equal((await request("/admin/users/other/role", { token: retailerToken, method: "PATCH", body: { role: "admin" } })).status, 403);
});

test("admin can query PanMitra balance and VLE endpoints", async () => {
  const balRes = await request("/admin/panmitra/balance", { token: "admin" });
  assert.equal(balRes.status, 200);
  assert.ok(balRes.data.balance !== undefined);

  const vleListRes = await request("/admin/panmitra/vles", { token: "admin" });
  assert.equal(vleListRes.status, 200);
  assert.ok(Array.isArray(vleListRes.data.vles));
});

test("retailer can fetch PanMitra VLE profile but cannot buy coupons without VLE", async () => {
  const loginRes = await request("/auth/login", { body: { credential: "other@example.test", password } });
  const retailerToken = loginRes.data.token;
  const profRes = await request("/panmitra/vle-profile", { token: retailerToken });
  assert.equal(profRes.status, 200);
  assert.equal(profRes.data.hasVle, false);

  const buyRes = await request("/panmitra/buy-coupons", {
    token: retailerToken,
    method: "POST",
    body: { quantity: 1, type: "1" },
  });
  assert.equal(buyRes.status, 400);

  const reqRes = await request("/panmitra/request-vle", {
    token: retailerToken,
    method: "POST",
  });
  assert.equal(reqRes.status, 200);
  assert.equal(reqRes.data.status, "success");
  assert.equal(reqRes.data.vleRequested, true);

  const updatedProf = await request("/panmitra/vle-profile", { token: retailerToken });
  assert.equal(updatedProf.data.vleRequested, true);
});

test("admin can auto-onboard retailer with Gmail, Mobile, Aadhaar, and UTI PSA ID", async () => {
  const newRetailerPayload = {
    name: "Subash Mohanty",
    businessName: "Mohanty Common Service Center",
    email: "subash.mohanty@gmail.com",
    mobile: "9437123456",
    aadhaar: "123456789012",
    pan: "ABCDE1234F",
    city: "Cuttack",
    state: "Odisha",
    pincode: "753001",
    initialBalance: 250,
    createPanMitraVle: true,
  };

  const createRes = await request("/admin/retailer", {
    token: "admin",
    method: "POST",
    body: newRetailerPayload,
  });

  assert.equal(createRes.status, 201);
  assert.equal(createRes.data.ok, true);
  assert.equal(createRes.data.user.email, "subash.mohanty@gmail.com");
  assert.equal(createRes.data.user.role, "retailer");
  assert.equal(createRes.data.user.kycStatus, "verified");
  assert.ok(createRes.data.credentials.password);
  assert.ok(createRes.data.credentials.vleId);

  // Verify wallet balance was credited with initial balance
  const usersRes = await request("/admin/users", { token: "admin" });
  const createdUser = usersRes.data.users.find((u) => u.email === "subash.mohanty@gmail.com");
  assert.ok(createdUser);
  assert.equal(createdUser.wallet, 250);

  // Verify retailer login and VLE profile recognition
  const loginRes = await request("/auth/login", {
    body: { credential: "subash.mohanty@gmail.com", password: createRes.data.credentials.password },
  });
  assert.equal(loginRes.status, 200);
  const vleProf = await request("/panmitra/vle-profile", { token: loginRes.data.token });
  assert.equal(vleProf.status, 200);
  assert.equal(vleProf.data.hasVle, true);
  // Test coupon purchase with active VLE and verify ledger balanceAfter
  const buyCouponRes = await request("/panmitra/buy-coupons", {
    token: loginRes.data.token,
    method: "POST",
    body: { quantity: 1, type: "1" },
  });
  assert.equal(buyCouponRes.status, 200);
  assert.equal(buyCouponRes.data.walletBalance, 250 - 107);

  const couponLedger = await request("/wallet/ledger", { token: loginRes.data.token });
  assert.equal(couponLedger.status, 200);
  const debitEntry = couponLedger.data.ledger.find((e) => e.type === "debit");
  assert.ok(debitEntry);
  assert.equal(debitEntry.balanceAfter, 250 - 107);

  // Test duplicate prevention
  const dupRes = await request("/admin/retailer", {
    token: "admin",
    method: "POST",
    body: newRetailerPayload,
  });
  assert.equal(dupRes.status, 409);
});

test("free status application is directly submitted without payment or documents", async () => {
  const loginRes = await request("/auth/login", { body: { credential: "other@example.test", password } });
  const res = await request("/applications", {
    token: loginRes.data.token,
    body: {
      serviceId: "PAN-UTI-STATUS",
      applicant: { "Application / Coupon No": "U-123456789", "Date of Birth": "1990-01-01" },
    },
  });
  assert.equal(res.status, 201);
  assert.equal(res.data.application.customerPrice, 0);
  assert.equal(res.data.application.status, "submitted");
});

test("admin can toggle user status between active and suspended", async () => {
  const usersRes = await request("/admin/users", { token: "admin" });
  const targetUser = usersRes.data.users.find((u) => u.email === "subash.mohanty@gmail.com");
  assert.ok(targetUser);

  // Suspend user
  const suspendRes = await request(`/admin/users/${targetUser.id}/status`, {
    token: "admin",
    method: "PATCH",
    body: { status: "suspended" },
  });
  assert.equal(suspendRes.status, 200);
  assert.equal(suspendRes.data.user.status, "suspended");

  // Reactivate user
  const activateRes = await request(`/admin/users/${targetUser.id}/status`, {
    token: "admin",
    method: "PATCH",
    body: { status: "active" },
  });
  assert.equal(activateRes.status, 200);
  assert.equal(activateRes.data.user.status, "active");
});

test("admin can delete inactive user but cannot delete themselves", async () => {
  // Try deleting self
  const selfDelRes = await request("/admin/users/admin", {
    token: "admin",
    method: "DELETE",
  });
  assert.equal(selfDelRes.status, 400);

  // Delete the test retailer
  const usersRes = await request("/admin/users", { token: "admin" });
  const targetUser = usersRes.data.users.find((u) => u.email === "subash.mohanty@gmail.com");
  assert.ok(targetUser);

  const delRes = await request(`/admin/users/${targetUser.id}`, {
    token: "admin",
    method: "DELETE",
  });
  assert.equal(delRes.status, 200);
  assert.equal(delRes.data.ok, true);

  // Verify user is gone from list
  const afterUsersRes = await request("/admin/users", { token: "admin" });
  assert.equal(
    afterUsersRes.data.users.some((u) => u.id === targetUser.id),
    false,
  );
});

test("announcement ticker can be fetched publicly and updated by admin", async () => {
  // Public fetch
  const getRes = await request("/announcement");
  assert.equal(getRes.status, 200);
  assert.ok(getRes.data.announcement);

  // Admin update
  const postRes = await request("/admin/announcement", {
    token: "admin",
    method: "POST",
    body: {
      text: "⚡ Scheduled maintenance tonight 11:30 PM to 12:00 AM IST. Please finish all PAN applications before 11:15 PM.",
      tone: "warning",
      active: true,
    },
  });
  assert.equal(postRes.status, 200);
  assert.equal(postRes.data.announcement.tone, "warning");

  // Verify public endpoint reflects the update
  const updatedGetRes = await request("/announcement");
  assert.equal(updatedGetRes.data.announcement.tone, "warning");
  assert.ok(updatedGetRes.data.announcement.text.includes("Scheduled maintenance"));
});

test("admin can delete a service from catalog", async () => {
  // Create dummy service first
  const createSvcRes = await request("/services", {
    token: "admin",
    method: "POST",
    body: {
      id: "SVC-TEST-REMOVE",
      name: "Temporary Test Service",
      category: "Other",
      processingTime: "1 day",
      customerPrice: 50,
      commission: 10,
      documents: ["Aadhaar"],
    },
  });
  assert.equal(createSvcRes.status, 201);

  // Delete it
  const delSvcRes = await request("/services/SVC-TEST-REMOVE", {
    token: "admin",
    method: "DELETE",
  });
  assert.equal(delSvcRes.status, 200);
  assert.equal(delSvcRes.data.ok, true);

  // Verify it's gone
  const catalogRes = await request("/services");
  assert.equal(catalogRes.data.services.some((s) => s.id === "SVC-TEST-REMOVE"), false);
});

test("admin can reset user password directly", async () => {
  // Retailer cannot reset another user's password
  const loginRes = await request("/auth/login", { body: { credential: "other@example.test", password } });
  const retailerToken = loginRes.data.token;
  const forbiddenRes = await request("/admin/users/other/password", {
    token: retailerToken,
    method: "POST",
    body: { password: "NewPassword123!" },
  });
  assert.equal(forbiddenRes.status, 403);

  // Admin can reset password
  const resetRes = await request("/admin/users/other/password", {
    token: "admin",
    method: "POST",
    body: { password: "BrandNewSecret99!" },
  });
  assert.equal(resetRes.status, 200);
  assert.equal(resetRes.data.ok, true);
  assert.equal(resetRes.data.credentials.password, "BrandNewSecret99!");
  assert.equal(resetRes.data.credentials.userId, "other");

  // Invalid password (< 6 chars) rejected
  const shortPassRes = await request("/admin/users/other/password", {
    token: "admin",
    method: "POST",
    body: { password: "123" },
  });
  assert.equal(shortPassRes.status, 400);
});

test("admin can query APINICE master balance endpoint", async () => {
  process.env.APINICE_API_KEY = "YNKMF8J6AM";
  const res = await request("/apinice/balance", { token: "admin" });
  assert.equal(res.status, 200);
  assert.equal(typeof res.data.balance, "number");
  assert.equal(res.data.configured, true);
});

let retailerToken;
test("retailer cannot access APINICE print services without sufficient balance", async () => {
  process.env.APINICE_API_KEY = "YNKMF8J6AM";
  const loginRes = await request("/auth/login", { body: { credential: "other@example.test", password: "BrandNewSecret99!" } });
  assert.equal(loginRes.status, 200);
  retailerToken = loginRes.data.token;
  assert.ok(retailerToken);

  const balRes = await request("/wallet", { token: retailerToken });
  const currentBal = Number(balRes.data?.wallet?.balance || 0);
  if (currentBal > 0) {
    await request("/admin/wallet/adjust", {
      token: "admin",
      body: { userId: "other", type: "debit", amount: currentBal, reason: "Zero out balance" },
    });
  }

  const res = await request("/apinice/rc-print", {
    token: retailerToken,
    method: "POST",
    body: { rcno: "OD02AB1234" },
  });

  assert.equal(res.status, 400);
  assert.match(res.data.error, /Insufficient wallet balance/i);
});

test("APINICE print endpoints reject missing parameters", async () => {
  process.env.APINICE_API_KEY = "YNKMF8J6AM";

  await request("/admin/wallet/adjust", {
    token: "admin",
    body: { userId: "other", type: "credit", amount: 1000, reason: "Test APINICE" },
  });

  const rcRes = await request("/apinice/rc-print", {
    token: retailerToken,
    method: "POST",
    body: { rcno: "" },
  });
  assert.equal(rcRes.status, 400);

  const dlRes = await request("/apinice/dl-print", {
    token: retailerToken,
    method: "POST",
    body: { dlno: "" },
  });
  assert.equal(dlRes.status, 400);

  const rationRes = await request("/apinice/ration-print", {
    token: retailerToken,
    method: "POST",
    body: { rationno: "" },
  });
  assert.equal(rationRes.status, 400);

  const abhaRes = await request("/apinice/abha-card", {
    token: retailerToken,
    method: "POST",
    body: { uidNumber: "123", dob: "" },
  });
  assert.equal(abhaRes.status, 400);
});

test("retailer with sufficient balance can generate APINICE print document", async () => {
  process.env.APINICE_API_KEY = "YNKMF8J6AM";

  const res = await request("/apinice/rc-print", {
    token: retailerToken,
    method: "POST",
    body: { rcno: "OD02AB1234" },
  });

  assert.equal(res.status, 200);
  assert.equal(res.data.ok, true);
  assert.ok(res.data.pdf);
  assert.ok(res.data.ledgerId);

  const walletRes = await request("/wallet", { token: retailerToken });
  assert.equal(walletRes.status, 200);
  assert.ok(walletRes.data.wallet.todayOutflow >= 30);

  const ledgerRes = await request("/wallet/ledger", { token: retailerToken });
  assert.equal(ledgerRes.status, 200);
  const rcEntry = ledgerRes.data.ledger.find((e) => e.id === res.data.ledgerId);
  assert.ok(rcEntry);
  assert.equal(rcEntry.type, "debit");
  assert.equal(rcEntry.status, "success");
  assert.equal(rcEntry.amount, 30);
});

test("retailer can perform vehicle e-challan check", async () => {
  process.env.APINICE_API_KEY = "YNKMF8J6AM";

  const emptyRes = await request("/apinice/vehicle-challan", {
    token: retailerToken,
    method: "POST",
    body: { vehicle: "" },
  });
  assert.equal(emptyRes.status, 400);

  const res = await request("/apinice/vehicle-challan", {
    token: retailerToken,
    method: "POST",
    body: { vehicle: "OD02AB1234" },
  });

  assert.equal(res.status, 200);
  assert.equal(res.data.ok, true);
  assert.equal(res.data.service, "SVC-VEHICLE-CHALLAN");
  assert.ok(res.data.data);
  assert.equal(res.data.data.vehicleNumber, "OD02AB1234");
  assert.ok(res.data.ledgerId);
});

test("retailer can download ABHA health card", async () => {
  process.env.APINICE_API_KEY = "YNKMF8J6AM";

  const res = await request("/apinice/abha-card", {
    token: retailerToken,
    method: "POST",
    body: { uidNumber: "123456789012", dob: "15-08-1995" },
  });

  assert.equal(res.status, 200);
  assert.equal(res.data.ok, true);
  assert.equal(res.data.service, "SVC-ABHA-CARD");
  assert.ok(res.data.imageBase64 || res.data.pdf);
  assert.ok(res.data.ledgerId);
});

test("retailer can verify voter ID details", async () => {
  process.env.APINICE_API_KEY = "YNKMF8J6AM";

  const emptyRes = await request("/apinice/voter-verify", {
    token: retailerToken,
    method: "POST",
    body: { epic: "" },
  });
  assert.equal(emptyRes.status, 400);

  const res = await request("/apinice/voter-verify", {
    token: retailerToken,
    method: "POST",
    body: { epic: "ABC1234567" },
  });

  assert.equal(res.status, 200);
  assert.equal(res.data.ok, true);
  assert.equal(res.data.service, "SVC-VOTER-VERIFY");
  assert.ok(res.data.data);
  assert.equal(res.data.data.epic_number, "ABC1234567");
  assert.ok(res.data.ledgerId);
});

test("retailer can download voter card PDF", async () => {
  process.env.APINICE_API_KEY = "YNKMF8J6AM";

  const emptyRes = await request("/apinice/voter-pdf", {
    token: retailerToken,
    method: "POST",
    body: { epicNumber: "", state: "" },
  });
  assert.equal(emptyRes.status, 400);

  const res = await request("/apinice/voter-pdf", {
    token: retailerToken,
    method: "POST",
    body: { epicNumber: "ABC1234567", state: "OD", name: "Rahul Sharma" },
  });

  assert.equal(res.status, 200);
  assert.equal(res.data.ok, true);
  assert.equal(res.data.service, "SVC-VOTER-PDF");
  assert.ok(res.data.orderId || res.data.pdfUrl);
  assert.ok(res.data.ledgerId);
});

test("retailer can submit voter mobile link without OTP", async () => {
  process.env.APINICE_API_KEY = "YNKMF8J6AM";

  const emptyRes = await request("/apinice/voter-mobile-link", {
    token: retailerToken,
    method: "POST",
    body: { epic: "", mobile: "123" },
  });
  assert.equal(emptyRes.status, 400);

  const res = await request("/apinice/voter-mobile-link", {
    token: retailerToken,
    method: "POST",
    body: { epic: "ABC1234567", mobile: "9876543210" },
  });

  assert.equal(res.status, 200);
  assert.equal(res.data.ok, true);
  assert.equal(res.data.service, "SVC-VOTER-MOBILE-LINK");
  assert.ok(res.data.refId || res.data.applicationNo);
  assert.ok(res.data.ledgerId);
});

test("retailer can download Learning Licence (LL) PDF", async () => {
  process.env.APINICE_API_KEY = "YNKMF8J6AM";

  const emptyRes = await request("/apinice/ll-pdf", {
    token: retailerToken,
    method: "POST",
    body: { idNumber: "" },
  });
  assert.equal(emptyRes.status, 400);

  const res = await request("/apinice/ll-pdf", {
    token: retailerToken,
    method: "POST",
    body: { idNumber: "DL0420230000000" },
  });

  assert.equal(res.status, 200);
  assert.equal(res.data.ok, true);
  assert.equal(res.data.service, "SVC-LL-PDF");
  assert.ok(res.data.pdfBase64);
  assert.ok(res.data.ledgerId);
});

test("retailer can lookup vehicle details by chassis number", async () => {
  process.env.APINICE_API_KEY = "YNKMF8J6AM";

  const emptyRes = await request("/apinice/chassis-to-rc", {
    token: retailerToken,
    method: "POST",
    body: { chassisNumber: "" },
  });
  assert.equal(emptyRes.status, 400);

  const res = await request("/apinice/chassis-to-rc", {
    token: retailerToken,
    method: "POST",
    body: { chassisNumber: "MBLJFW240GH09017" },
  });

  assert.equal(res.status, 200);
  assert.equal(res.data.ok, true);
  assert.equal(res.data.service, "SVC-CHASSIS-TO-RC");
  assert.equal(res.data.plate, "OD02AB1234");
  assert.ok(res.data.ledgerId);
});

test("retailer can find registered mobile number from vehicle RC", async () => {
  process.env.APINICE_API_KEY = "YNKMF8J6AM";

  const emptyRes = await request("/apinice/rc-to-mobile", {
    token: retailerToken,
    method: "POST",
    body: { vehicleNumber: "" },
  });
  assert.equal(emptyRes.status, 400);

  const res = await request("/apinice/rc-to-mobile", {
    token: retailerToken,
    method: "POST",
    body: { vehicleNumber: "OD02AB1234" },
  });

  assert.equal(res.status, 200);
  assert.equal(res.data.ok, true);
  assert.equal(res.data.service, "SVC-RC-TO-MOBILE");
  assert.equal(res.data.contact, "9876543210");
  assert.ok(res.data.ledgerId);
});

test("retailer can download e-Shram card PDF", async () => {
  process.env.APINICE_API_KEY = "YNKMF8J6AM";

  const emptyRes = await request("/apinice/eshram-card", {
    token: retailerToken,
    method: "POST",
    body: { uidNumber: "", dob: "" },
  });
  assert.equal(emptyRes.status, 400);

  const res = await request("/apinice/eshram-card", {
    token: retailerToken,
    method: "POST",
    body: { uidNumber: "123456789012", dob: "1990-01-01" },
  });

  assert.equal(res.status, 200);
  assert.equal(res.data.ok, true);
  assert.equal(res.data.service, "SVC-ESHRAM-CARD");
  assert.ok(res.data.pdfBase64);
  assert.ok(res.data.ledgerId);
});

test("retailer can convert Aadhaar to PVC card format", async () => {
  process.env.APINICE_API_KEY = "YNKMF8J6AM";

  const emptyRes = await request("/apinice/aadhar-pvc", {
    token: retailerToken,
    method: "POST",
    body: { pdfBase64: "", password: "" },
  });
  assert.equal(emptyRes.status, 400);

  const res = await request("/apinice/aadhar-pvc", {
    token: retailerToken,
    method: "POST",
    body: {
      pdfBase64: "data:application/pdf;base64,JVBERi0xLjQK...",
      password: "RAJU1990",
      cardColor: "White",
      mobilePrint: "Yes",
    },
  });

  assert.equal(res.status, 200);
  assert.equal(res.data.ok, true);
  assert.equal(res.data.service, "SVC-AADHAAR-PVC");
  assert.ok(res.data.pdfBase64);
  assert.ok(res.data.ledgerId);
});

test("retailer can check AgriStack approved farmer and download PDF", async () => {
  const invalidRes = await request("/apinice/agristack-farmer", {
    token: retailerToken,
    method: "POST",
    body: { uidNumber: "123", state: "OD" },
  });
  assert.equal(invalidRes.status, 400);

  const res = await request("/apinice/agristack-farmer", {
    token: retailerToken,
    method: "POST",
    body: { uidNumber: "543210987654", state: "OD" },
  });

  assert.equal(res.status, 200);
  assert.equal(res.data.ok, true);
  assert.equal(res.data.service, "SVC-AGRISTACK-FARMER");
  assert.equal(res.data.name, "Ramesh Pradhan");
  assert.ok(res.data.pdfBase64);
  assert.ok(res.data.ledgerId);
});

test("retailer can lookup Udyog Aadhaar enterprise details", async () => {
  const invalidRes = await request("/apinice/udyog-aadhaar", {
    token: retailerToken,
    method: "POST",
    body: { uan: "" },
  });
  assert.equal(invalidRes.status, 400);

  const res = await request("/apinice/udyog-aadhaar", {
    token: retailerToken,
    method: "POST",
    body: { uan: "UDYAM-GJ-25-0000000" },
  });

  assert.equal(res.status, 200);
  assert.equal(res.data.ok, true);
  assert.equal(res.data.service, "SVC-UDYOG-AADHAAR");
  assert.equal(res.data.enterpriseName, "ABC INDUSTRIES");
  assert.ok(res.data.mainDetails);
  assert.equal(res.data.mainDetails.major_activity, "Manufacturing");
  assert.ok(res.data.ledgerId);
});

test("retailer can check NPCI Aadhaar-Bank link status", async () => {
  const invalidRes = await request("/apinice/npci-status", {
    token: retailerToken,
    method: "POST",
    body: { aadhaar: "123" },
  });
  assert.equal(invalidRes.status, 400);

  const res = await request("/apinice/npci-status", {
    token: retailerToken,
    method: "POST",
    body: { aadhaar: "543210987654" },
  });

  assert.equal(res.status, 200);
  assert.equal(res.data.ok, true);
  assert.equal(res.data.service, "SVC-NPCI-STATUS");
  assert.equal(res.data.bank, "STATE BANK OF INDIA");
  assert.equal(res.data.status, "ACTIVE");
  assert.ok(res.data.ledgerId);
});

test("retailer can verify GST number details", async () => {
  const invalidRes = await request("/apinice/gst-details", {
    token: retailerToken,
    method: "POST",
    body: { gst: "123" },
  });
  assert.equal(invalidRes.status, 400);

  const res = await request("/apinice/gst-details", {
    token: retailerToken,
    method: "POST",
    body: { gst: "24AAACC1206D1ZM" },
  });

  assert.equal(res.status, 200);
  assert.equal(res.data.ok, true);
  assert.equal(res.data.service, "SVC-GST-DETAILS");
  assert.equal(res.data.legalName, "ABC PRIVATE LIMITED");
  assert.equal(res.data.status, "Active");
  assert.ok(res.data.ledgerId);
});

test("retailer can verify passport details", async () => {
  const invalidRes = await request("/apinice/passport-verify", {
    token: retailerToken,
    method: "POST",
    body: { fileNo: "" },
  });
  assert.equal(invalidRes.status, 400);

  const res = await request("/apinice/passport-verify", {
    token: retailerToken,
    method: "POST",
    body: { fileNo: "CA1073849182390", dob: "15-08-1988" },
  });

  assert.equal(res.status, 200);
  assert.equal(res.data.ok, true);
  assert.equal(res.data.service, "SVC-PASSPORT-VERIFY");
  assert.equal(res.data.holderName, "SURESH KUMAR PATEL");
  assert.equal(res.data.passportNumber, "M1234567");
  assert.ok(res.data.ledgerId);
});

test("retailer can lookup bank IFSC details", async () => {
  const invalidRes = await request("/apinice/ifsc-details", {
    token: retailerToken,
    method: "POST",
    body: { ifsc: "INVALID" },
  });
  assert.equal(invalidRes.status, 400);

  const res = await request("/apinice/ifsc-details", {
    token: retailerToken,
    method: "POST",
    body: { ifsc: "SBIN0001234" },
  });

  assert.equal(res.status, 200);
  assert.equal(res.data.ok, true);
  assert.equal(res.data.service, "SVC-IFSC-DETAILS");
  assert.equal(res.data.bank, "STATE BANK OF INDIA");
  assert.equal(res.data.branch, "BHUBANESWAR MAIN");
  assert.equal(res.data.ifsc, "SBIN0001234");
  assert.equal(res.data.micr, "751002002");
  assert.equal(res.data.upi, true);
  assert.ok(res.data.ledgerId);
});

test("retailer can download electricity bill PDF", async () => {
  const invalidRes = await request("/apinice/electric-bill-pdf", {
    token: retailerToken,
    method: "POST",
    body: { caNumber: "" },
  });
  assert.equal(invalidRes.status, 400);

  const res = await request("/apinice/electric-bill-pdf", {
    token: retailerToken,
    method: "POST",
    body: { caNumber: "123456789" },
  });

  assert.equal(res.status, 200);
  assert.equal(res.data.ok, true);
  assert.equal(res.data.service, "SVC-ELECTRIC-BILL");
  assert.equal(res.data.caNumber, "123456789");
  assert.ok(res.data.pdf);
  assert.ok(res.data.ledgerId);
});

test("retailer can find PAN number by Aadhaar", async () => {
  const invalidRes = await request("/apinice/find-pan", {
    token: retailerToken,
    method: "POST",
    body: { aadhaarNo: "123" },
  });
  assert.equal(invalidRes.status, 400);

  const res = await request("/apinice/find-pan", {
    token: retailerToken,
    method: "POST",
    body: { aadhaarNo: "123456789012" },
  });

  assert.equal(res.status, 200);
  assert.equal(res.data.ok, true);
  assert.equal(res.data.service, "SVC-PAN-FIND");
  assert.equal(res.data.panNumber, "ABCDE1234F");
  assert.equal(res.data.fullName, "RAHUL KUMAR");
  assert.ok(res.data.ledgerId);
});

test("retailer can verify PAN card details", async () => {
  const invalidRes = await request("/apinice/pan-details", {
    token: retailerToken,
    method: "POST",
    body: { panNo: "INVALID" },
  });
  assert.equal(invalidRes.status, 400);

  const res = await request("/apinice/pan-details", {
    token: retailerToken,
    method: "POST",
    body: { panNo: "ABCDE1234F" },
  });

  assert.equal(res.status, 200);
  assert.equal(res.data.ok, true);
  assert.equal(res.data.service, "SVC-PAN-DETAILS");
  assert.equal(res.data.panNumber, "ABCDE1234F");
  assert.equal(res.data.name, "JOHN DOE");
  assert.equal(res.data.fatherName, "ROBERT DOE");
  assert.equal(res.data.dob, "1990-01-15");
  assert.ok(res.data.ledgerId);
});

test("retailer can generate voter manual card PDF", async () => {
  const invalidRes = await request("/apinice/voter-manual-pdf", {
    token: retailerToken,
    method: "POST",
    body: { epic_no: "" },
  });
  assert.equal(invalidRes.status, 400);

  const res = await request("/apinice/voter-manual-pdf", {
    token: retailerToken,
    method: "POST",
    body: {
      epic_no: "ABC1234567",
      name: "RAHUL KUMAR",
      gender: "MALE",
      father_name: "SURESH KUMAR",
      tahshil: "Bhubaneswar",
      address: "123 Main Street, Bhubaneswar, Odisha",
      language: "HI",
      photoBase64: "data:image/jpeg;base64,/9j/4AAQSkZJRg==",
    },
  });

  assert.equal(res.status, 200);
  assert.equal(res.data.ok, true);
  assert.equal(res.data.service, "SVC-VOTER-MANUAL-PDF");
  assert.equal(res.data.epicNo, "ABC1234567");
  assert.equal(res.data.name, "RAHUL KUMAR");
  assert.equal(res.data.debited, 25);
  assert.ok(res.data.pdfUrl);
  assert.ok(res.data.ledgerId);
});

test("retailer can generate Aadhaar manual print card PDF", async () => {
  const invalidRes = await request("/apinice/aadhar-manual", {
    token: retailerToken,
    method: "POST",
    body: { aadharno: "" },
  });
  assert.equal(invalidRes.status, 400);

  const res = await request("/apinice/aadhar-manual", {
    token: retailerToken,
    method: "POST",
    body: {
      aadharno: "123456789012",
      name: "RAHUL KUMAR",
      fathername: "SURESH KUMAR",
      dobadhar: "1995-05-10",
      gender: "Male",
      houseno: "104",
      streetlocality: "Station Road",
      vtcandpost: "Bhubaneswar",
      city: "Khordha",
      state: "Odisha",
      pincode: "751001",
      language: "HI",
      namelocal: "राहुल कुमार",
      addresslocal: "१०४ स्टेशन रोड भुवनेश्वर",
      photoBase64: "data:image/jpeg;base64,/9j/4AAQSkZJRg==",
    },
  });

  assert.equal(res.status, 200);
  assert.equal(res.data.ok, true);
  assert.equal(res.data.service, "SVC-AADHAAR-MANUAL");
  assert.equal(res.data.aadhaarNo, "123456789012");
  assert.equal(res.data.name, "RAHUL KUMAR");
  assert.equal(res.data.debited, 25);
  assert.ok(res.data.pdfUrl);
  assert.ok(res.data.ledgerId);
});

test("retailer can generate high-resolution PAN card print PDF", async () => {
  const invalidRes = await request("/apinice/pan-print-v2", {
    token: retailerToken,
    method: "POST",
    body: { pan: "INVALID" },
  });
  assert.equal(invalidRes.status, 400);

  const res = await request("/apinice/pan-print-v2", {
    token: retailerToken,
    method: "POST",
    body: {
      pan: "ABCDE1234F",
      name: "RAHUL KUMAR",
      father_name: "SURESH KUMAR",
      dob: "1995-05-10",
      gender: "Male",
      pan_type: "UTI-NONMINOR",
      photoBase64: "data:image/jpeg;base64,/9j/4AAQSkZJRg==",
      signatureBase64: "data:image/jpeg;base64,/9j/4AAQSkZJRg==",
    },
  });

  assert.equal(res.status, 200);
  assert.equal(res.data.ok, true);
  assert.equal(res.data.service, "SVC-PAN-PRINT-V2");
  assert.equal(res.data.panNumber, "ABCDE1234F");
  assert.equal(res.data.name, "RAHUL KUMAR");
  assert.equal(res.data.debited, 25);
  assert.ok(res.data.pdfUrl);
  assert.ok(res.data.ledgerId);
});

test("retailer can verify GST to PAN", async () => {
  const invalidRes = await request("/apinice/gst-to-pan", {
    token: retailerToken,
    method: "POST",
    body: { gst: "123" },
  });
  assert.equal(invalidRes.status, 400);

  const res = await request("/apinice/gst-to-pan", {
    token: retailerToken,
    method: "POST",
    body: { gst: "24AAACC1206D1ZM" },
  });

  assert.equal(res.status, 200);
  assert.equal(res.data.ok, true);
  assert.equal(res.data.serviceId, "SVC-GST-TO-PAN");
  assert.equal(res.data.debited, 15);
  assert.equal(res.data.gst, "24AAACC1206D1ZM");
  assert.ok(res.data.pan);
  assert.ok(res.data.ledgerId);
});

test("retailer can verify PAN to GST", async () => {
  const invalidRes = await request("/apinice/pan-to-gst", {
    token: retailerToken,
    method: "POST",
    body: { pan: "INVALID" },
  });
  assert.equal(invalidRes.status, 400);

  const res = await request("/apinice/pan-to-gst", {
    token: retailerToken,
    method: "POST",
    body: { pan: "AAACC1206D" },
  });

  assert.equal(res.status, 200);
  assert.equal(res.data.ok, true);
  assert.equal(res.data.serviceId, "SVC-PAN-TO-GST");
  assert.equal(res.data.debited, 10);
  assert.equal(res.data.pan, "AAACC1206D");
  assert.ok(Array.isArray(res.data.items));
  assert.ok(res.data.ledgerId);
});

test("retailer can find PAN to Aadhaar", async () => {
  const invalidRes = await request("/apinice/pan-to-aadhaar", {
    token: retailerToken,
    method: "POST",
    body: { pan: "INVALID" },
  });
  assert.equal(invalidRes.status, 400);

  const res = await request("/apinice/pan-to-aadhaar", {
    token: retailerToken,
    method: "POST",
    body: { pan: "AAACC1206D" },
  });

  assert.equal(res.status, 200);
  assert.equal(res.data.ok, true);
  assert.equal(res.data.serviceId, "SVC-PAN-TO-AADHAAR");
  assert.ok(res.data.debited > 0);
  assert.equal(res.data.pan, "AAACC1206D");
  assert.ok(res.data.aadhaar || res.data.maskedAadhaar);
  assert.ok(res.data.ledgerId);
});

test("retailer can search vehicles by mobile number (Mobile to RC Find)", async () => {
  const invalidRes = await request("/apinice/mobile-to-rc", {
    token: retailerToken,
    method: "POST",
    body: { mobile: "123" },
  });
  assert.equal(invalidRes.status, 400);

  const res = await request("/apinice/mobile-to-rc", {
    token: retailerToken,
    method: "POST",
    body: { mobile: "9876543210" },
  });

  assert.equal(res.status, 200);
  assert.equal(res.data.ok, true);
  assert.equal(res.data.serviceId, "SVC-MOBILE-TO-RC");
  assert.equal(res.data.mobile, "9876543210");
  assert.equal(res.data.count, 2);
  assert.ok(Array.isArray(res.data.rcNumbers));
  assert.ok(res.data.ledgerId);
});

test("retailer can lookup PAN address details", async () => {
  const invalidRes = await request("/apinice/pan-address-details", {
    token: retailerToken,
    method: "POST",
    body: { pan: "BADPAN" },
  });
  assert.equal(invalidRes.status, 400);

  const res = await request("/apinice/pan-address-details", {
    token: retailerToken,
    method: "POST",
    body: { pan: "AAACC1206D" },
  });

  assert.equal(res.status, 200);
  assert.equal(res.data.ok, true);
  assert.equal(res.data.serviceId, "SVC-PAN-ADDRESS-DETAILS");
  assert.equal(res.data.pan, "AAACC1206D");
  assert.equal(res.data.fullName, "JOHN DOE");
  assert.ok(res.data.address);
  assert.ok(res.data.ledgerId);
});

test("retailer can extract PAN details from image (PAN OCR)", async () => {
  const invalidRes = await request("/apinice/pan-ocr", {
    token: retailerToken,
    method: "POST",
    body: {},
  });
  assert.equal(invalidRes.status, 400);

  const res = await request("/apinice/pan-ocr", {
    token: retailerToken,
    method: "POST",
    body: { photoBase64: "data:image/jpeg;base64,mock_image_bytes" },
  });

  assert.equal(res.status, 200);
  assert.equal(res.data.ok, true);
  assert.equal(res.data.serviceId, "SVC-PAN-OCR");
  assert.equal(res.data.panNumber, "ABCDE1234F");
  assert.equal(res.data.name, "JOHN DOE");
  assert.equal(res.data.fatherName, "ROBERT DOE");
  assert.ok(res.data.ledgerId);
});

// =========================================================
// TESTS FOR ALL 40 NEW EXPANDED APINICE SERVICES

test("fund test wallet for expanded 40 services", async () => {
  const res = await request("/admin/wallet/adjust", {
    token: "admin",
    body: { userId: "other", type: "credit", amount: 10000, reason: "Fund test wallet for 40 services" },
  });
  assert.equal(res.status, 200);
});

// =========================================================

test("retailer can execute #1 DL to Mobile Lookup (SVC-DL-TO-MOBILE)", async () => {
  const res = await request("/apinice/dl-to-mobile", {
    token: retailerToken,
    method: "POST",
    body: {"dlNo":"OD0220200001234","dob":"1995-05-10"},
  });
  assert.equal(res.status, 200, "SVC-DL-TO-MOBILE should return HTTP 200");
  assert.equal(res.data.ok, true, "SVC-DL-TO-MOBILE should return ok: true");
  assert.equal(res.data.serviceId, "SVC-DL-TO-MOBILE", "SVC-DL-TO-MOBILE serviceId should match");
  assert.ok(res.data.ledgerId, "SVC-DL-TO-MOBILE should produce a wallet ledger record");
});

test("retailer can execute #2 DL to Mobile Find (AKFast) (SVC-DL-TO-MOBILE-AKFAST)", async () => {
  const res = await request("/apinice/dl-to-mobile-akfast", {
    token: retailerToken,
    method: "POST",
    body: {"dlNumber":"OD0220200001234","dob":"1995-05-10"},
  });
  assert.equal(res.status, 200, "SVC-DL-TO-MOBILE-AKFAST should return HTTP 200");
  assert.equal(res.data.ok, true, "SVC-DL-TO-MOBILE-AKFAST should return ok: true");
  assert.equal(res.data.serviceId, "SVC-DL-TO-MOBILE-AKFAST", "SVC-DL-TO-MOBILE-AKFAST serviceId should match");
  assert.ok(res.data.ledgerId, "SVC-DL-TO-MOBILE-AKFAST should produce a wallet ledger record");
});

test("retailer can execute #3 Challan by Mobile Number (SVC-CHALLAN-MOBILE)", async () => {
  const res = await request("/apinice/challan-by-mobile", {
    token: retailerToken,
    method: "POST",
    body: {"mobile":"9876543210"},
  });
  assert.equal(res.status, 200, "SVC-CHALLAN-MOBILE should return HTTP 200");
  assert.equal(res.data.ok, true, "SVC-CHALLAN-MOBILE should return ok: true");
  assert.equal(res.data.serviceId, "SVC-CHALLAN-MOBILE", "SVC-CHALLAN-MOBILE serviceId should match");
  assert.ok(res.data.ledgerId, "SVC-CHALLAN-MOBILE should produce a wallet ledger record");
});

test("retailer can execute #4 Challan Details Check (AKFast) (SVC-CHALLAN-DETAILS)", async () => {
  const res = await request("/apinice/challan-details-akfast", {
    token: retailerToken,
    method: "POST",
    body: {"vehicleNumber":"OD02AB1234"},
  });
  assert.equal(res.status, 200, "SVC-CHALLAN-DETAILS should return HTTP 200");
  assert.equal(res.data.ok, true, "SVC-CHALLAN-DETAILS should return ok: true");
  assert.equal(res.data.serviceId, "SVC-CHALLAN-DETAILS", "SVC-CHALLAN-DETAILS serviceId should match");
  assert.ok(res.data.ledgerId, "SVC-CHALLAN-DETAILS should produce a wallet ledger record");
});

test("retailer can execute #5 Driving Licence Advance Details (SVC-DL-ADVANCE)", async () => {
  const res = await request("/apinice/dl-advance-details", {
    token: retailerToken,
    method: "POST",
    body: {"dl":"OD0220200001234","dob":"1995-05-10"},
  });
  assert.equal(res.status, 200, "SVC-DL-ADVANCE should return HTTP 200");
  assert.equal(res.data.ok, true, "SVC-DL-ADVANCE should return ok: true");
  assert.equal(res.data.serviceId, "SVC-DL-ADVANCE", "SVC-DL-ADVANCE serviceId should match");
  assert.ok(res.data.ledgerId, "SVC-DL-ADVANCE should produce a wallet ledger record");
});

test("retailer can execute #6 DL PDF (Blue Type Format) (SVC-DL-PDF-BLUE)", async () => {
  const res = await request("/apinice/dl-pdf-blue", {
    token: retailerToken,
    method: "POST",
    body: {"dlNumber":"OD0220200001234","dob":"1995-05-10"},
  });
  assert.equal(res.status, 200, "SVC-DL-PDF-BLUE should return HTTP 200");
  assert.equal(res.data.ok, true, "SVC-DL-PDF-BLUE should return ok: true");
  assert.equal(res.data.serviceId, "SVC-DL-PDF-BLUE", "SVC-DL-PDF-BLUE serviceId should match");
  assert.ok(res.data.ledgerId, "SVC-DL-PDF-BLUE should produce a wallet ledger record");
});

test("retailer can execute #7 DL PDF (White Type Format) (SVC-DL-PDF-WHITE)", async () => {
  const res = await request("/apinice/dl-pdf-white", {
    token: retailerToken,
    method: "POST",
    body: {"dlNumber":"OD0220200001234","dob":"1995-05-10","type":"1"},
  });
  assert.equal(res.status, 200, "SVC-DL-PDF-WHITE should return HTTP 200");
  assert.equal(res.data.ok, true, "SVC-DL-PDF-WHITE should return ok: true");
  assert.equal(res.data.serviceId, "SVC-DL-PDF-WHITE", "SVC-DL-PDF-WHITE serviceId should match");
  assert.ok(res.data.ledgerId, "SVC-DL-PDF-WHITE should produce a wallet ledger record");
});

test("retailer can execute #8 RC Details Verify (SVC-RC-DETAILS-VERIFY)", async () => {
  const res = await request("/apinice/rc-details-verify", {
    token: retailerToken,
    method: "POST",
    body: {"vehicleNumber":"OD02AB1234"},
  });
  assert.equal(res.status, 200, "SVC-RC-DETAILS-VERIFY should return HTTP 200");
  assert.equal(res.data.ok, true, "SVC-RC-DETAILS-VERIFY should return ok: true");
  assert.equal(res.data.serviceId, "SVC-RC-DETAILS-VERIFY", "SVC-RC-DETAILS-VERIFY serviceId should match");
  assert.ok(res.data.ledgerId, "SVC-RC-DETAILS-VERIFY should produce a wallet ledger record");
});

test("retailer can execute #9 RC PDF Download (AKFast) (SVC-RC-PDF-DOWNLOAD)", async () => {
  const res = await request("/apinice/rc-pdf-akfast", {
    token: retailerToken,
    method: "POST",
    body: {"vehicleNumber":"OD02AB1234","fatherName":"Rajesh Sharma"},
  });
  assert.equal(res.status, 200, "SVC-RC-PDF-DOWNLOAD should return HTTP 200");
  assert.equal(res.data.ok, true, "SVC-RC-PDF-DOWNLOAD should return ok: true");
  assert.equal(res.data.serviceId, "SVC-RC-PDF-DOWNLOAD", "SVC-RC-PDF-DOWNLOAD serviceId should match");
  assert.ok(res.data.ledgerId, "SVC-RC-PDF-DOWNLOAD should produce a wallet ledger record");
});

test("retailer can execute #10 RC Print (Other Format) (SVC-RC-PRINT-OTHER)", async () => {
  const res = await request("/apinice/rc-print-other", {
    token: retailerToken,
    method: "POST",
    body: {"vehicalNo":"OD02AB1234","pdfType":"1","fatherName":"Rajesh Sharma"},
  });
  assert.equal(res.status, 200, "SVC-RC-PRINT-OTHER should return HTTP 200");
  assert.equal(res.data.ok, true, "SVC-RC-PRINT-OTHER should return ok: true");
  assert.equal(res.data.serviceId, "SVC-RC-PRINT-OTHER", "SVC-RC-PRINT-OTHER serviceId should match");
  assert.ok(res.data.ledgerId, "SVC-RC-PRINT-OTHER should produce a wallet ledger record");
});

test("retailer can execute #11 Vehicle RC PDF (Next) (SVC-VEHICLE-RC-PDF-V2)", async () => {
  const res = await request("/apinice/vehicle-rc-pdf-v2", {
    token: retailerToken,
    method: "POST",
    body: {"vehicle_number":"OD02AB1234","rc_type":"NEW"},
  });
  assert.equal(res.status, 200, "SVC-VEHICLE-RC-PDF-V2 should return HTTP 200");
  assert.equal(res.data.ok, true, "SVC-VEHICLE-RC-PDF-V2 should return ok: true");
  assert.equal(res.data.serviceId, "SVC-VEHICLE-RC-PDF-V2", "SVC-VEHICLE-RC-PDF-V2 serviceId should match");
  assert.ok(res.data.ledgerId, "SVC-VEHICLE-RC-PDF-V2 should produce a wallet ledger record");
});

test("retailer can execute #12 NSDL Payment Bank Account Opening (SVC-NSDL-ACCOUNT-OPENING)", async () => {
  const res = await request("/apinice/nsdl-account-opening", {
    token: retailerToken,
    method: "POST",
    body: {"name":"Rahul Sharma","mobile":"9876543210","email":"rahul@example.com","date_of_birth":"1995-05-10","address":"Bhubaneswar, Odisha","state_name":"Odisha","city_name":"Bhubaneswar","pincode":"751024","pancard":"ABCDE1234F","account_type":"SAVINGS"},
  });
  assert.equal(res.status, 200, "SVC-NSDL-ACCOUNT-OPENING should return HTTP 200");
  assert.equal(res.data.ok, true, "SVC-NSDL-ACCOUNT-OPENING should return ok: true");
  assert.equal(res.data.serviceId, "SVC-NSDL-ACCOUNT-OPENING", "SVC-NSDL-ACCOUNT-OPENING serviceId should match");
  assert.ok(res.data.ledgerId, "SVC-NSDL-ACCOUNT-OPENING should produce a wallet ledger record");
});

test("retailer can execute #13 MCA Company CIN Search (SVC-MCA-CIN-SEARCH)", async () => {
  const res = await request("/apinice/mca-cin-search", {
    token: retailerToken,
    method: "POST",
    body: {"cin":"U72200MH2010PTC204567"},
  });
  assert.equal(res.status, 200, "SVC-MCA-CIN-SEARCH should return HTTP 200");
  assert.equal(res.data.ok, true, "SVC-MCA-CIN-SEARCH should return ok: true");
  assert.equal(res.data.serviceId, "SVC-MCA-CIN-SEARCH", "SVC-MCA-CIN-SEARCH serviceId should match");
  assert.ok(res.data.ledgerId, "SVC-MCA-CIN-SEARCH should produce a wallet ledger record");
});

test("retailer can execute #14 Company Director DIN Verification (SVC-DIN-VERIFICATION)", async () => {
  const res = await request("/apinice/din-verification", {
    token: retailerToken,
    method: "POST",
    body: {"din":"01234567","dob":"1995-05-10"},
  });
  assert.equal(res.status, 200, "SVC-DIN-VERIFICATION should return HTTP 200");
  assert.equal(res.data.ok, true, "SVC-DIN-VERIFICATION should return ok: true");
  assert.equal(res.data.serviceId, "SVC-DIN-VERIFICATION", "SVC-DIN-VERIFICATION serviceId should match");
  assert.ok(res.data.ledgerId, "SVC-DIN-VERIFICATION should produce a wallet ledger record");
});

test("retailer can execute #15 TIN Number Verification (SVC-TIN-VERIFICATION)", async () => {
  const res = await request("/apinice/tin-verification", {
    token: retailerToken,
    method: "POST",
    body: {"tin":"1234567890"},
  });
  assert.equal(res.status, 200, "SVC-TIN-VERIFICATION should return HTTP 200");
  assert.equal(res.data.ok, true, "SVC-TIN-VERIFICATION should return ok: true");
  assert.equal(res.data.serviceId, "SVC-TIN-VERIFICATION", "SVC-TIN-VERIFICATION serviceId should match");
  assert.ok(res.data.ledgerId, "SVC-TIN-VERIFICATION should produce a wallet ledger record");
});

test("retailer can execute #16 Mobile to Multiple Bank Accounts (SVC-MOBILE-TO-MULTI-ACCOUNT)", async () => {
  const res = await request("/apinice/mobile-to-multi-account", {
    token: retailerToken,
    method: "POST",
    body: {"mobile":"9876543210"},
  });
  assert.equal(res.status, 200, "SVC-MOBILE-TO-MULTI-ACCOUNT should return HTTP 200");
  assert.equal(res.data.ok, true, "SVC-MOBILE-TO-MULTI-ACCOUNT should return ok: true");
  assert.equal(res.data.serviceId, "SVC-MOBILE-TO-MULTI-ACCOUNT", "SVC-MOBILE-TO-MULTI-ACCOUNT serviceId should match");
  assert.ok(res.data.ledgerId, "SVC-MOBILE-TO-MULTI-ACCOUNT should produce a wallet ledger record");
});

test("retailer can execute #17 Mobile to Multiple Bank Account (AKFast) (SVC-MOBILE-TO-MULTI-BANK-AKFAST)", async () => {
  const res = await request("/apinice/mobile-to-multi-bank-akfast", {
    token: retailerToken,
    method: "POST",
    body: {"mobile":"9876543210"},
  });
  assert.equal(res.status, 200, "SVC-MOBILE-TO-MULTI-BANK-AKFAST should return HTTP 200");
  assert.equal(res.data.ok, true, "SVC-MOBILE-TO-MULTI-BANK-AKFAST should return ok: true");
  assert.equal(res.data.serviceId, "SVC-MOBILE-TO-MULTI-BANK-AKFAST", "SVC-MOBILE-TO-MULTI-BANK-AKFAST serviceId should match");
  assert.ok(res.data.ledgerId, "SVC-MOBILE-TO-MULTI-BANK-AKFAST should produce a wallet ledger record");
});

test("retailer can execute #18 Mobile to IFSC Account Details (SVC-MOBILE-TO-IFSC-ACCOUNT)", async () => {
  const res = await request("/apinice/mobile-to-ifsc-account", {
    token: retailerToken,
    method: "POST",
    body: {"mobile":"9876543210"},
  });
  assert.equal(res.status, 200, "SVC-MOBILE-TO-IFSC-ACCOUNT should return HTTP 200");
  assert.equal(res.data.ok, true, "SVC-MOBILE-TO-IFSC-ACCOUNT should return ok: true");
  assert.equal(res.data.serviceId, "SVC-MOBILE-TO-IFSC-ACCOUNT", "SVC-MOBILE-TO-IFSC-ACCOUNT serviceId should match");
  assert.ok(res.data.ledgerId, "SVC-MOBILE-TO-IFSC-ACCOUNT should produce a wallet ledger record");
});

test("retailer can execute #19 Aadhaar-PAN Link Check (SVC-AADHAAR-PAN-LINK-CHECK)", async () => {
  const res = await request("/apinice/aadhaar-pan-link-check", {
    token: retailerToken,
    method: "POST",
    body: {"aadhaar":"123456789012","pan":"ABCDE1234F"},
  });
  assert.equal(res.status, 200, "SVC-AADHAAR-PAN-LINK-CHECK should return HTTP 200");
  assert.equal(res.data.ok, true, "SVC-AADHAAR-PAN-LINK-CHECK should return ok: true");
  assert.equal(res.data.serviceId, "SVC-AADHAAR-PAN-LINK-CHECK", "SVC-AADHAAR-PAN-LINK-CHECK serviceId should match");
  assert.ok(res.data.ledgerId, "SVC-AADHAAR-PAN-LINK-CHECK should produce a wallet ledger record");
});

test("retailer can execute #20 Mobile Number to PAN Link Check (SVC-MOBILE-TO-PAN-LINK)", async () => {
  const res = await request("/apinice/mobile-to-pan-link", {
    token: retailerToken,
    method: "POST",
    body: {"mobile":"9876543210"},
  });
  assert.equal(res.status, 200, "SVC-MOBILE-TO-PAN-LINK should return HTTP 200");
  assert.equal(res.data.ok, true, "SVC-MOBILE-TO-PAN-LINK should return ok: true");
  assert.equal(res.data.serviceId, "SVC-MOBILE-TO-PAN-LINK", "SVC-MOBILE-TO-PAN-LINK serviceId should match");
  assert.ok(res.data.ledgerId, "SVC-MOBILE-TO-PAN-LINK should produce a wallet ledger record");
});

test("retailer can execute #21 PAN to Bank Account Details (SVC-PAN-TO-BANK-LINK)", async () => {
  const res = await request("/apinice/pan-to-bank-link", {
    token: retailerToken,
    method: "POST",
    body: {"pan":"ABCDE1234F","account":"1234567890123","ifsc":"SBIN0001234"},
  });
  assert.equal(res.status, 200, "SVC-PAN-TO-BANK-LINK should return HTTP 200");
  assert.equal(res.data.ok, true, "SVC-PAN-TO-BANK-LINK should return ok: true");
  assert.equal(res.data.serviceId, "SVC-PAN-TO-BANK-LINK", "SVC-PAN-TO-BANK-LINK serviceId should match");
  assert.ok(res.data.ledgerId, "SVC-PAN-TO-BANK-LINK should produce a wallet ledger record");
});

test("retailer can execute #22 Aadhaar to PAN Find (V2) (SVC-AADHAAR-TO-PAN-V2)", async () => {
  const res = await request("/apinice/aadhar-to-pan-v2", {
    token: retailerToken,
    method: "POST",
    body: {"uidNumber":"123456789012"},
  });
  assert.equal(res.status, 200, "SVC-AADHAAR-TO-PAN-V2 should return HTTP 200");
  assert.equal(res.data.ok, true, "SVC-AADHAAR-TO-PAN-V2 should return ok: true");
  assert.equal(res.data.serviceId, "SVC-AADHAAR-TO-PAN-V2", "SVC-AADHAAR-TO-PAN-V2 serviceId should match");
  assert.ok(res.data.ledgerId, "SVC-AADHAAR-TO-PAN-V2 should produce a wallet ledger record");
});

test("retailer can execute #23 Masked PAN Verification (SVC-MASK-PAN-VERIFICATION)", async () => {
  const res = await request("/apinice/mask-pan-verification", {
    token: retailerToken,
    method: "POST",
    body: {"aadhaarNumber":"123456789012"},
  });
  assert.equal(res.status, 200, "SVC-MASK-PAN-VERIFICATION should return HTTP 200");
  assert.equal(res.data.ok, true, "SVC-MASK-PAN-VERIFICATION should return ok: true");
  assert.equal(res.data.serviceId, "SVC-MASK-PAN-VERIFICATION", "SVC-MASK-PAN-VERIFICATION serviceId should match");
  assert.ok(res.data.ledgerId, "SVC-MASK-PAN-VERIFICATION should produce a wallet ledger record");
});

test("retailer can execute #24 PAN to Full Details (SVC-PAN-TO-DETAILS)", async () => {
  const res = await request("/apinice/pan-to-details", {
    token: retailerToken,
    method: "POST",
    body: {"panNumber":"ABCDE1234F"},
  });
  assert.equal(res.status, 200, "SVC-PAN-TO-DETAILS should return HTTP 200");
  assert.equal(res.data.ok, true, "SVC-PAN-TO-DETAILS should return ok: true");
  assert.equal(res.data.serviceId, "SVC-PAN-TO-DETAILS", "SVC-PAN-TO-DETAILS serviceId should match");
  assert.ok(res.data.ledgerId, "SVC-PAN-TO-DETAILS should produce a wallet ledger record");
});

test("retailer can execute #25 Aadhaar Masking Service (SVC-AADHAAR-MASKING)", async () => {
  const res = await request("/apinice/aadhaar-masking", {
    token: retailerToken,
    method: "POST",
    body: {"front_image":"data:image/jpeg;base64,mock_image"},
  });
  assert.equal(res.status, 200, "SVC-AADHAAR-MASKING should return HTTP 200");
  assert.equal(res.data.ok, true, "SVC-AADHAAR-MASKING should return ok: true");
  assert.equal(res.data.serviceId, "SVC-AADHAAR-MASKING", "SVC-AADHAAR-MASKING serviceId should match");
  assert.ok(res.data.ledgerId, "SVC-AADHAAR-MASKING should produce a wallet ledger record");
});

test("retailer can execute #26 Masked Aadhaar Verification (SVC-MASK-AADHAAR-VERIFICATION)", async () => {
  const res = await request("/apinice/mask-aadhar-verification", {
    token: retailerToken,
    method: "POST",
    body: {"panNumber":"ABCDE1234F"},
  });
  assert.equal(res.status, 200, "SVC-MASK-AADHAAR-VERIFICATION should return HTTP 200");
  assert.equal(res.data.ok, true, "SVC-MASK-AADHAAR-VERIFICATION should return ok: true");
  assert.equal(res.data.serviceId, "SVC-MASK-AADHAAR-VERIFICATION", "SVC-MASK-AADHAAR-VERIFICATION serviceId should match");
  assert.ok(res.data.ledgerId, "SVC-MASK-AADHAAR-VERIFICATION should produce a wallet ledger record");
});

test("retailer can execute #27 UP Ration to Aadhaar Link Check (SVC-UP-RATION-TO-AADHAAR)", async () => {
  const res = await request("/apinice/up-ration-to-aadhaar", {
    token: retailerToken,
    method: "POST",
    body: {"ration_no":"123456789012"},
  });
  assert.equal(res.status, 200, "SVC-UP-RATION-TO-AADHAAR should return HTTP 200");
  assert.equal(res.data.ok, true, "SVC-UP-RATION-TO-AADHAAR should return ok: true");
  assert.equal(res.data.serviceId, "SVC-UP-RATION-TO-AADHAAR", "SVC-UP-RATION-TO-AADHAAR serviceId should match");
  assert.ok(res.data.ledgerId, "SVC-UP-RATION-TO-AADHAAR should produce a wallet ledger record");
});

test("retailer can execute #28 NPCI Status Check (AKFast Engine) (SVC-NPCI-STATUS-AKFAST)", async () => {
  const res = await request("/apinice/npci-status-akfast", {
    token: retailerToken,
    method: "POST",
    body: {"aadhaarNumber":"123456789012"},
  });
  assert.equal(res.status, 200, "SVC-NPCI-STATUS-AKFAST should return HTTP 200");
  assert.equal(res.data.ok, true, "SVC-NPCI-STATUS-AKFAST should return ok: true");
  assert.equal(res.data.serviceId, "SVC-NPCI-STATUS-AKFAST", "SVC-NPCI-STATUS-AKFAST serviceId should match");
  assert.ok(res.data.ledgerId, "SVC-NPCI-STATUS-AKFAST should produce a wallet ledger record");
});

test("retailer can execute #29 e-Shram Mobile Number Update (SVC-ESHRAM-MOBILE-UPDATE)", async () => {
  const res = await request("/apinice/eshram-mobile-update", {
    token: retailerToken,
    method: "POST",
    body: {"uidNumber":"123456789012","dob":"1995-05-10","newMobile":"9876543211"},
  });
  assert.equal(res.status, 200, "SVC-ESHRAM-MOBILE-UPDATE should return HTTP 200");
  assert.equal(res.data.ok, true, "SVC-ESHRAM-MOBILE-UPDATE should return ok: true");
  assert.equal(res.data.serviceId, "SVC-ESHRAM-MOBILE-UPDATE", "SVC-ESHRAM-MOBILE-UPDATE serviceId should match");
  assert.ok(res.data.ledgerId, "SVC-ESHRAM-MOBILE-UPDATE should produce a wallet ledger record");
});

test("retailer can execute #30 UID to Full Demographic Details (SVC-UID-TO-FULL-DETAILS)", async () => {
  const res = await request("/apinice/uid-to-full-details", {
    token: retailerToken,
    method: "POST",
    body: {"uidNumber":"123456789012"},
  });
  assert.equal(res.status, 200, "SVC-UID-TO-FULL-DETAILS should return HTTP 200");
  assert.equal(res.data.ok, true, "SVC-UID-TO-FULL-DETAILS should return ok: true");
  assert.equal(res.data.serviceId, "SVC-UID-TO-FULL-DETAILS", "SVC-UID-TO-FULL-DETAILS serviceId should match");
  assert.ok(res.data.ledgerId, "SVC-UID-TO-FULL-DETAILS should produce a wallet ledger record");
});

test("retailer can execute #31 Ration PDF by Aadhaar Number (SVC-RATION-PDF-BY-AADHAAR)", async () => {
  const res = await request("/apinice/ration-pdf-by-aadhaar", {
    token: retailerToken,
    method: "POST",
    body: {"uidNumber":"123456789012"},
  });
  assert.equal(res.status, 200, "SVC-RATION-PDF-BY-AADHAAR should return HTTP 200");
  assert.equal(res.data.ok, true, "SVC-RATION-PDF-BY-AADHAAR should return ok: true");
  assert.equal(res.data.serviceId, "SVC-RATION-PDF-BY-AADHAAR", "SVC-RATION-PDF-BY-AADHAAR serviceId should match");
  assert.ok(res.data.ledgerId, "SVC-RATION-PDF-BY-AADHAAR should produce a wallet ledger record");
});

test("retailer can execute #32 Ration PDF by Ration Card Number (SVC-RATION-PDF-BY-RATION)", async () => {
  const res = await request("/apinice/ration-pdf-by-ration", {
    token: retailerToken,
    method: "POST",
    body: {"rationNumber":"123456789012"},
  });
  assert.equal(res.status, 200, "SVC-RATION-PDF-BY-RATION should return HTTP 200");
  assert.equal(res.data.ok, true, "SVC-RATION-PDF-BY-RATION should return ok: true");
  assert.equal(res.data.serviceId, "SVC-RATION-PDF-BY-RATION", "SVC-RATION-PDF-BY-RATION serviceId should match");
  assert.ok(res.data.ledgerId, "SVC-RATION-PDF-BY-RATION should produce a wallet ledger record");
});

test("retailer can execute #33 Ration to Aadhaar (All State Search) (SVC-RATION-TO-AADHAAR-ALL)", async () => {
  const res = await request("/apinice/ration-to-aadhar-all", {
    token: retailerToken,
    method: "POST",
    body: {"rationNumber":"123456789012"},
  });
  assert.equal(res.status, 200, "SVC-RATION-TO-AADHAAR-ALL should return HTTP 200");
  assert.equal(res.data.ok, true, "SVC-RATION-TO-AADHAAR-ALL should return ok: true");
  assert.equal(res.data.serviceId, "SVC-RATION-TO-AADHAAR-ALL", "SVC-RATION-TO-AADHAAR-ALL serviceId should match");
  assert.ok(res.data.ledgerId, "SVC-RATION-TO-AADHAAR-ALL should produce a wallet ledger record");
});

test("retailer can execute #34 Ration to UID (All State V2) (SVC-RATION-TO-UID-ALL-V2)", async () => {
  const res = await request("/apinice/ration-to-uid-all-v2", {
    token: retailerToken,
    method: "POST",
    body: {"stateCode":"OD","rationNumber":"123456789012"},
  });
  assert.equal(res.status, 200, "SVC-RATION-TO-UID-ALL-V2 should return HTTP 200");
  assert.equal(res.data.ok, true, "SVC-RATION-TO-UID-ALL-V2 should return ok: true");
  assert.equal(res.data.serviceId, "SVC-RATION-TO-UID-ALL-V2", "SVC-RATION-TO-UID-ALL-V2 serviceId should match");
  assert.ok(res.data.ledgerId, "SVC-RATION-TO-UID-ALL-V2 should produce a wallet ledger record");
});

test("retailer can execute #35 AgriStack Farmer Status Check (SVC-AGRISTACK-FARMER-STATUS)", async () => {
  const res = await request("/apinice/agristack-farmer-status", {
    token: retailerToken,
    method: "POST",
    body: {"uidNumber":"123456789012","state":"OD"},
  });
  assert.equal(res.status, 200, "SVC-AGRISTACK-FARMER-STATUS should return HTTP 200");
  assert.equal(res.data.ok, true, "SVC-AGRISTACK-FARMER-STATUS should return ok: true");
  assert.equal(res.data.serviceId, "SVC-AGRISTACK-FARMER-STATUS", "SVC-AGRISTACK-FARMER-STATUS serviceId should match");
  assert.ok(res.data.ledgerId, "SVC-AGRISTACK-FARMER-STATUS should produce a wallet ledger record");
});

test("retailer can execute #36 Farmer Beneficiary PDF (AKFast) (SVC-FARMER-PDF-AKFAST)", async () => {
  const res = await request("/apinice/farmer-pdf-akfast", {
    token: retailerToken,
    method: "POST",
    body: {"aadhaarNumber":"123456789012","language":"HI"},
  });
  assert.equal(res.status, 200, "SVC-FARMER-PDF-AKFAST should return HTTP 200");
  assert.equal(res.data.ok, true, "SVC-FARMER-PDF-AKFAST should return ok: true");
  assert.equal(res.data.serviceId, "SVC-FARMER-PDF-AKFAST", "SVC-FARMER-PDF-AKFAST serviceId should match");
  assert.ok(res.data.ledgerId, "SVC-FARMER-PDF-AKFAST should produce a wallet ledger record");
});

test("retailer can execute #37 RTPS Citizen Certificate Download (Bihar) (SVC-RTPS-CERTIFICATE-BR)", async () => {
  const res = await request("/apinice/rtps-certificate-br", {
    token: retailerToken,
    method: "POST",
    body: {"applicationNumber":"APP123456"},
  });
  assert.equal(res.status, 200, "SVC-RTPS-CERTIFICATE-BR should return HTTP 200");
  assert.equal(res.data.ok, true, "SVC-RTPS-CERTIFICATE-BR should return ok: true");
  assert.equal(res.data.serviceId, "SVC-RTPS-CERTIFICATE-BR", "SVC-RTPS-CERTIFICATE-BR serviceId should match");
  assert.ok(res.data.ledgerId, "SVC-RTPS-CERTIFICATE-BR should produce a wallet ledger record");
});

test("retailer can execute #38 Voter Mobile Link Request (Next Engine) (SVC-VOTER-LINK-REQUEST-NEXT)", async () => {
  const res = await request("/apinice/voter-link-request-next", {
    token: retailerToken,
    method: "POST",
    body: {"epic_number":"ABC1234567","mobile":"9876543210","state":"OD"},
  });
  assert.equal(res.status, 200, "SVC-VOTER-LINK-REQUEST-NEXT should return HTTP 200");
  assert.equal(res.data.ok, true, "SVC-VOTER-LINK-REQUEST-NEXT should return ok: true");
  assert.equal(res.data.serviceId, "SVC-VOTER-LINK-REQUEST-NEXT", "SVC-VOTER-LINK-REQUEST-NEXT serviceId should match");
  assert.ok(res.data.ledgerId, "SVC-VOTER-LINK-REQUEST-NEXT should produce a wallet ledger record");
});

test("retailer can execute #39 Mobile Details Lookup (Owner & Circle Info) (SVC-MOBILE-DETAILS-FIND)", async () => {
  const res = await request("/apinice/mobile-details-lookup", {
    token: retailerToken,
    method: "POST",
    body: {"mobile":"9876543210"},
  });
  assert.equal(res.status, 200, "SVC-MOBILE-DETAILS-FIND should return HTTP 200");
  assert.equal(res.data.ok, true, "SVC-MOBILE-DETAILS-FIND should return ok: true");
  assert.equal(res.data.serviceId, "SVC-MOBILE-DETAILS-FIND", "SVC-MOBILE-DETAILS-FIND serviceId should match");
  assert.ok(res.data.ledgerId, "SVC-MOBILE-DETAILS-FIND should produce a wallet ledger record");
});

test("retailer can execute #40 Mobile Number Intelligence (SVC-MOBILE-NUMBER-INFO)", async () => {
  const res = await request("/apinice/mobile-number-info", {
    token: retailerToken,
    method: "POST",
    body: {"mobile":"9876543210"},
  });
  assert.equal(res.status, 200, "SVC-MOBILE-NUMBER-INFO should return HTTP 200");
  assert.equal(res.data.ok, true, "SVC-MOBILE-NUMBER-INFO should return ok: true");
  assert.equal(res.data.serviceId, "SVC-MOBILE-NUMBER-INFO", "SVC-MOBILE-NUMBER-INFO serviceId should match");
  assert.ok(res.data.ledgerId, "SVC-MOBILE-NUMBER-INFO should produce a wallet ledger record");
});

test("search engines can access robots.txt and sitemap.xml", async () => {
  const root = base.replace(/\/api$/, "");
  const robotsRes = await fetch(`${root}/robots.txt`);
  assert.equal(robotsRes.status, 200);
  assert.match(robotsRes.headers.get("content-type"), /text\/plain/);
  const robotsText = await robotsRes.text();
  assert.ok(robotsText.includes("Sitemap: https://ldservicezone.in/sitemap.xml"));
  assert.ok(robotsText.includes("Disallow: /admin/"));

  const sitemapRes = await fetch(`${root}/sitemap.xml`);
  assert.equal(sitemapRes.status, 200);
  assert.match(sitemapRes.headers.get("content-type"), /application\/xml/);
  const sitemapXml = await sitemapRes.text();
  assert.ok(sitemapXml.includes("https://ldservicezone.in/"));
});

test("retailer can submit LL Pass Bot exam task, check status, fetch screenshot, and auto-refund on failed", async () => {
  const disabledRes = await request("/apinice/ll-pass-bot", {
    token: retailerToken,
    method: "POST",
    body: { type: "exam", applicationNumber: "MH01202400012345", dob: "1998-05-15", password: "Pass@123" },
  });
  assert.equal(disabledRes.status, 403, "Disabled SVC-LL-PASS-BOT should return 403");

  const enableRes = await request("/services/SVC-LL-PASS-BOT", {
    token: "admin",
    method: "PATCH",
    body: { status: "active" },
  });
  assert.equal(enableRes.status, 200);

  const topupRes = await request("/admin/wallet/adjust", {
    token: "admin",
    body: { userId: "retailer", type: "credit", amount: 200, reason: "LL Pass Bot test topup" },
  });
  assert.equal(topupRes.status, 200);

  const submitRes = await request("/apinice/ll-pass-bot", {
    token: retailerToken,
    method: "POST",
    body: {
      type: "exam",
      applicationNumber: "MH01202400012345",
      dob: "1998-05-15",
      password: "Pass@123",
      pin: "1234",
    },
  });
  assert.equal(submitRes.status, 200, `LL Pass Bot exam submit should return HTTP 200: ${JSON.stringify(submitRes.data)}`);
  assert.equal(submitRes.data.ok, true);
  assert.equal(submitRes.data.requestId, "1234");
  assert.equal(submitRes.data.debited, 100);
  const balanceAfterExam = submitRes.data.balance;

  const statusRes = await request("/apinice/ll-pass-bot/status?requestId=1234", {
    token: retailerToken,
  });
  assert.equal(statusRes.status, 200);
  assert.equal(statusRes.data.status, "completed");
  assert.equal(statusRes.data.refunded, false);

  const shotRes = await request("/apinice/ll-pass-bot/screenshot?requestId=1234", {
    token: retailerToken,
  });
  assert.equal(shotRes.status, 200);
  assert.ok(shotRes.data.imageBase64.startsWith("data:image/png;base64,"));

  const resendRes = await request("/apinice/ll-pass-bot", {
    token: retailerToken,
    method: "POST",
    body: {
      type: "resend",
      applicationNumber: "MH01202400012345",
    },
  });
  assert.equal(resendRes.status, 200);
  assert.equal(resendRes.data.requestId, "9999");
  assert.equal(resendRes.data.debited, 5);

  const failStatusRes = await request("/apinice/ll-pass-bot/status?requestId=9999", {
    token: retailerToken,
  });
  assert.equal(failStatusRes.status, 200);
  assert.equal(failStatusRes.data.status, "failed");
  assert.equal(failStatusRes.data.refunded, true);
  assert.equal(failStatusRes.data.refundedAmount, 5);
  assert.equal(failStatusRes.data.balance, balanceAfterExam);
});

test("retailer can submit LL Pass Manual 2 with documents and admin receives notification", async () => {
  const topupRes = await request("/admin/wallet/adjust", {
    token: "admin",
    body: { userId: "retailer", type: "credit", amount: 150, reason: "LL Pass Manual 2 topup" },
  });
  assert.equal(topupRes.status, 200);

  const createRes = await request("/applications", {
    token: retailerToken,
    method: "POST",
    body: {
      serviceId: "LL-PASS-MANUAL-2",
      applicant: { fullName: "Suresh Das", mobile: "9876543210", applicationNumber: "OD0220260001122" },
    },
  });
  assert.equal(createRes.status, 201);
  const app = createRes.data.application;
  assert.equal(app.documents.length, 3);

  const pngBase64 = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
  for (const doc of app.documents) {
    const upRes = await request(`/applications/${app.applicationId}/documents`, {
      token: retailerToken,
      method: "POST",
      body: { documentName: doc.name, fileName: `${doc.name}.png`, mimeType: "image/png", data: pngBase64 },
    });
    assert.equal(upRes.status, 201);
  }

  const payRes = await request("/payments/pay-wallet", {
    token: retailerToken,
    method: "POST",
    body: { applicationId: app.applicationId },
  });
  assert.equal(payRes.status, 200);
  assert.equal(payRes.data.application.status, "submitted");

  const notifRes = await request("/admin/notifications", { token: "admin" });
  assert.equal(notifRes.status, 200);
  const found = notifRes.data.notifications.find((n) => n.applicationId === app.applicationId);
  assert.ok(found, "Admin should receive a notification for LL Pass Manual 2 submission");
  assert.equal(found.read, false);

  const readRes = await request("/admin/notifications/read", {
    token: "admin",
    method: "POST",
    body: { id: found.id },
  });
  assert.equal(readRes.status, 200);

  const notifAfterRes = await request("/admin/notifications", { token: "admin" });
  const foundAfter = notifAfterRes.data.notifications.find((n) => n.applicationId === app.applicationId);
  assert.equal(foundAfter.read, true);
});
