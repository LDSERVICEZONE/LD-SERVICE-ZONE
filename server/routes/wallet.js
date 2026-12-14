import crypto from "node:crypto"
import { parseJson } from "../lib/http.js"
import { createId, now } from "../lib/ids.js"
import { safeEqual } from "../lib/security.js"
import { createPaytmClient } from "../services/paytmProvider.js"
import { settlePendingRetailerIdFee } from "../services/distributorService.js"
import {
  createAllApiClient,
  formatAllApiErrorMessage,
  markAllApiOrderPaid,
  reconcilePendingAllApiPayments,
} from "../services/allapiProvider.js"

let lastOpportunisticReconcileAt = 0

function parseMultipartFormData(raw, contentType) {
  const boundaryMatch = String(contentType || "").match(/boundary=(?:"([^"]+)"|([^;\s]+))/i)
  if (!boundaryMatch) return {}
  const boundary = boundaryMatch[1] || boundaryMatch[2]
  const parts = raw.split(`--${boundary}`)
  const parsed = {}
  for (const part of parts) {
    const crlfIndex = part.indexOf("\r\n\r\n")
    const lfIndex = crlfIndex === -1 ? part.indexOf("\n\n") : -1
    const headerEnd = crlfIndex !== -1 ? crlfIndex : lfIndex
    if (headerEnd === -1) continue
    const sepLen = crlfIndex !== -1 ? 4 : 2
    const headers = part.slice(0, headerEnd)
    const nameMatch = headers.match(/name="([^"]+)"/i)
    if (!nameMatch) continue
    let value = part.slice(headerEnd + sepLen)
    value = value.replace(/\r?\n--$/, "").replace(/\r?\n$/, "")
    parsed[nameMatch[1]] = value
  }
  return parsed
}

async function parseAllApiCallbackBody(req) {
  const rawContentType = String(req.headers["content-type"] || "")
  const contentType = rawContentType.toLowerCase()
  if (contentType.includes("application/json")) {
    return { contentType, body: await parseJson(req) }
  }
  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  const raw = Buffer.concat(chunks).toString("utf8")
  if (contentType.includes("multipart/form-data")) {
    return { contentType, body: parseMultipartFormData(raw, rawContentType) }
  }
  const params = new URLSearchParams(raw)
  const body = {}
  for (const [k, v] of params.entries()) {
    body[k] = v
  }
  return { contentType, body }
}

function buildAllApiReturnRedirect(payment, orderId, outcome) {
  const basePath = payment?.returnUrl || "/dashboard/wallet"
  const separator = basePath.includes("?") ? "&" : "?"
  const finalStatus = outcome?.status || payment?.status
  if (finalStatus === "paid") {
    return `${basePath}${separator}topup=success&amount=${payment?.amount || ""}&orderId=${encodeURIComponent(orderId)}`
  }
  if (finalStatus === "amount_mismatch") {
    return `${basePath}${separator}topup=amount_mismatch&orderId=${encodeURIComponent(orderId)}`
  }
  if (finalStatus === "failed") {
    return `${basePath}${separator}topup=failed&orderId=${encodeURIComponent(orderId)}`
  }
  return `${basePath}${separator}topup=pending&orderId=${encodeURIComponent(orderId)}`
}

export async function handleWalletRoutes(context) {
  const {
    req,
    res,
    pathName,
    url,
    db,
    send,
    saveDb,
    requireAuth,
    audit,
    ensureWallet,
    razorpayRequest,
    syncPayment,
    config,
  } = context
  if (!pathName.startsWith("/api/wallet")) return false

  const paytmClient = createPaytmClient()
  const allapiClient = createAllApiClient()
  const respond = (status, payload) => {
    send(res, status, payload)
    return true
  }

  // Handle unauthenticated Paytm gateway callback / webhook
  if (pathName === "/api/wallet/paytm-callback" && req.method === "POST") {
    let body = {}
    try {
      const contentType = req.headers["content-type"] || ""
      if (contentType.includes("application/json")) {
        body = await parseJson(req)
      } else {
        const chunks = []
        for await (const chunk of req) chunks.push(chunk)
        const raw = Buffer.concat(chunks).toString("utf8")
        const params = new URLSearchParams(raw)
        for (const [k, v] of params.entries()) {
          body[k] = v
        }
      }
    } catch {
      return respond(400, { error: "Failed to parse Paytm callback payload" })
    }

    const orderId = body.ORDERID || body.orderId
    const checksum = body.CHECKSUMHASH || body.checksum || ""
    if (!orderId) return respond(400, { error: "Missing ORDERID in callback" })

    if (paytmClient.isConfigured) {
      const isValid = await paytmClient.verifyCallback(body, checksum)
      if (!isValid) {
        return respond(400, { error: "Invalid Paytm checksum signature" })
      }
    }

    const payment = db.payments.find((p) => p.orderId === orderId)
    if (!payment) return respond(404, { error: "Payment record not found" })

    const status = body.STATUS || body.status
    if (status === "TXN_SUCCESS" && payment.status !== "paid") {
      payment.status = "paid"
      payment.gatewayPaymentId = body.TXNID || body.txnId || `PAYTM-${Date.now()}`
      payment.paidAt = now()
      const wallet = ensureWallet(payment.userId)
      wallet.balance = Number((wallet.balance + Number(payment.amount)).toFixed(2))
      wallet.updatedAt = now()
      db.walletLedger.unshift({
        id: createId("WL"),
        userId: payment.userId,
        type: "credit",
        amount: Number(payment.amount),
        reference: payment.paymentId,
        description: `Paytm Dynamic UPI Top-Up (${orderId.slice(-6)})`,
        status: "success",
        createdAt: now(),
        balanceAfter: wallet.balance,
      })
      audit(db, { id: payment.userId, name: "Paytm Gateway" }, "WALLET_TOPUP_PAYTM", "wallet", payment.userId, {
        amount: payment.amount,
        paymentId: payment.paymentId,
        orderId,
      })
      const payer = db.users?.find((u) => u.id === payment.userId)
      settlePendingRetailerIdFee({ db, ensureWallet, user: payer, audit })
      await saveDb(db)
      syncPayment(payment)
    }

    if (req.headers.accept?.includes("text/html")) {
      res.writeHead(302, { Location: "/dashboard/wallet" })
      res.end()
      return true
    }
    return respond(200, { status: "OK", paymentStatus: payment.status })
  }

  // Handle unauthenticated AllAPI gateway return URL & server webhook (Section 4)
  if (pathName === "/api/wallet/allapi-callback") {
    // 1. Browser GET redirect
    if (req.method === "GET") {
      const orderId =
        url.searchParams.get("order_id") ||
        url.searchParams.get("orderId") ||
        url.searchParams.get("id")

      if (orderId) {
        const outcome = await markAllApiOrderPaid({
          db,
          orderId,
          ensureWallet,
          allapiClient,
          audit,
          saveDb,
          syncPayment,
          actorName: "AllAPI Return",
        })
        const payment = outcome.payment || db.payments.find((p) => p.orderId === orderId)
        res.writeHead(302, { Location: buildAllApiReturnRedirect(payment, orderId, outcome) })
        res.end()
        return true
      }
      res.writeHead(302, { Location: "/dashboard/wallet" })
      res.end()
      return true
    }

    // 2. POST: either Browser Return URL (application/x-www-form-urlencoded) OR Server Webhook (multipart/form-data or JSON)
    if (req.method === "POST") {
      let parsed
      try {
        parsed = await parseAllApiCallbackBody(req)
      } catch {
        return respond(400, { error: "Failed to parse AllAPI callback payload" })
      }
      const { contentType, body } = parsed
      const orderId = String(body.order_id || body.orderId || url.searchParams.get("order_id") || "").trim()
      const isBrowserReturn =
        contentType.includes("application/x-www-form-urlencoded") ||
        String(req.headers.accept || "").includes("text/html")

      if (isBrowserReturn) {
        if (!orderId) {
          res.writeHead(302, { Location: "/dashboard/wallet" })
          res.end()
          return true
        }
        // Never trust browser POST status or amount — verify strictly via Status API
        const outcome = await markAllApiOrderPaid({
          db,
          orderId,
          ensureWallet,
          allapiClient,
          audit,
          saveDb,
          syncPayment,
          actorName: "AllAPI Return",
        })
        const payment = outcome.payment || db.payments.find((p) => p.orderId === orderId)
        res.writeHead(302, { Location: buildAllApiReturnRedirect(payment, orderId, outcome) })
        res.end()
        return true
      }

      if (!orderId) return respond(400, { error: "Missing order_id in callback" })

      const payment = db.payments.find((p) => p.orderId === orderId)
      if (!payment) return respond(404, { error: "Payment record not found" })

      const outcome = await markAllApiOrderPaid({
        db,
        orderId,
        ensureWallet,
        allapiClient,
        audit,
        saveDb,
        syncPayment,
        actorName: "AllAPI Webhook",
        demoPayload: body,
      })

      if (contentType.includes("multipart/form-data")) {
        res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" })
        res.end("OK")
        return true
      }
      return respond(200, {
        status: "OK",
        paymentStatus: outcome.status,
        state: outcome.state,
      })
    }
  }

  // Cron / manual reconciliation endpoint for pending AllAPI orders older than 2 minutes
  if (pathName === "/api/wallet/reconcile" && (req.method === "POST" || req.method === "GET")) {
    const cronSecret = process.env.CRON_SECRET || ""
    const providedAuth = String(req.headers.authorization || "")
    const isCronAuthorized = Boolean(cronSecret && safeEqual(`Bearer ${cronSecret}`, providedAuth))
    if (!isCronAuthorized) {
      const auth = requireAuth(req, res, db)
      if (!auth) return true
    }
    const summary = await reconcilePendingAllApiPayments({
      db,
      ensureWallet,
      allapiClient,
      audit,
      saveDb,
      syncPayment,
    })
    return respond(200, { ok: true, ...summary })
  }

  const auth = requireAuth(req, res, db)
  if (!auth) return true

  if (pathName === "/api/wallet" && req.method === "GET") {
    const wallet = ensureWallet(auth.user.id)
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const ledger = db.walletLedger.filter(
      (entry) => entry.userId === auth.user.id,
    )
    const todayInflow = ledger
      .filter(
        (entry) =>
          String(entry.type || "").toLowerCase() === "credit" && new Date(entry.createdAt) >= today,
      )
      .reduce((total, entry) => total + Number(entry.amount || 0), 0)
    const todayOutflow = ledger
      .filter(
        (entry) => String(entry.type || "").toLowerCase() === "debit" && new Date(entry.createdAt) >= today,
      )
      .reduce((total, entry) => total + Number(entry.amount || 0), 0)
    return respond(200, { wallet: { ...wallet, todayInflow, todayOutflow } })
  }

  if (pathName === "/api/wallet/ledger" && req.method === "GET") {
    const page = Math.max(1, Number(url.searchParams.get("page") || 1))
    const limit = Math.min(
      100,
      Math.max(1, Number(url.searchParams.get("limit") || 25)),
    )
    const rows = db.walletLedger
      .filter((entry) => entry.userId === auth.user.id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    return respond(200, {
      ledger: rows.slice((page - 1) * limit, page * limit),
      page,
      limit,
      total: rows.length,
    })
  }

  if (pathName === "/api/wallet/check-status" && req.method === "GET") {
    const orderId = url.searchParams.get("orderId")
    if (!orderId) return respond(400, { error: "orderId is required" })
    const payment = db.payments.find(
      (p) => p.orderId === orderId && p.userId === auth.user.id,
    )
    if (!payment) return respond(404, { error: "Payment order not found" })

    // Check AllAPI live gateway status first via shared idempotent markPaid
    if (payment.status !== "paid" && payment.status !== "failed" && payment.status !== "amount_mismatch" && allapiClient.isConfigured) {
      await markAllApiOrderPaid({
        db,
        orderId: payment.orderId,
        ensureWallet,
        allapiClient,
        audit,
        saveDb,
        syncPayment,
        actorName: "AllAPI Status Check",
      })
    }

    // Check Paytm live gateway status fallback if configured and payment is not yet paid
    if (payment.status !== "paid" && payment.mode === "upi_qr" && paytmClient.isConfigured) {
      try {
        const txnStatus = await paytmClient.checkStatus(payment.orderId)
        if (
          txnStatus?.resultInfo?.resultStatus === "TXN_SUCCESS" ||
          txnStatus?.STATUS === "TXN_SUCCESS"
        ) {
          payment.status = "paid"
          payment.gatewayPaymentId = txnStatus.txnId || txnStatus.TXNID || `PAYTM-${Date.now()}`
          payment.paidAt = now()
          const wallet = ensureWallet(auth.user.id)
          wallet.balance = Number((wallet.balance + Number(payment.amount)).toFixed(2))
          wallet.updatedAt = now()
          db.walletLedger.unshift({
            id: createId("WL"),
            userId: auth.user.id,
            type: "credit",
            amount: Number(payment.amount),
            reference: payment.paymentId,
            description: `Dynamic UPI Payment Verified (${payment.orderId.slice(-6)})`,
            status: "success",
            createdAt: now(),
            balanceAfter: wallet.balance,
          })
          audit(db, auth.user, "WALLET_TOPUP_UPI", "wallet", auth.user.id, {
            amount: payment.amount,
            paymentId: payment.paymentId,
            orderId: payment.orderId,
            gatewayPaymentId: payment.gatewayPaymentId,
          })
          settlePendingRetailerIdFee({ db, ensureWallet, user: auth.user, audit })
          await saveDb(db)
          syncPayment(payment)
        }
      } catch {
        // Continue if gateway check is in-flight
      }
    }

    return respond(200, {
      status: payment.status,
      paidAt: payment.paidAt,
      amount: payment.amount,
      message:
        payment.status === "amount_mismatch"
          ? "Payment received but amount does not match the order. Our team will review it."
          : undefined,
      wallet: payment.status === "paid" ? ensureWallet(auth.user.id) : undefined,
    })
  }

  // List recent uncredited/pending top-ups so retailers can claim or re-check
  if (pathName === "/api/wallet/pending-orders" && req.method === "GET") {
    if (Date.now() - lastOpportunisticReconcileAt >= 120_000) {
      lastOpportunisticReconcileAt = Date.now()
      await reconcilePendingAllApiPayments({
        db,
        ensureWallet,
        allapiClient,
        audit,
        saveDb,
        syncPayment,
      }).catch(() => {})
    }
    const twoDaysAgo = Date.now() - 48 * 60 * 60 * 1000
    const pendingList = (db.payments || [])
      .filter(
        (p) =>
          p.userId === auth.user.id &&
          !p.applicationId &&
          p.status !== "paid" &&
          (new Date(p.createdAt).getTime() > twoDaysAgo || (p.expiresAt && p.expiresAt > twoDaysAgo))
      )
      .slice(0, 5)
      .map((p) => ({
        orderId: p.orderId,
        paymentId: p.paymentId,
        amount: p.amount,
        status: p.status,
        provider: p.provider || p.mode,
        paymentUrl: p.paymentUrl,
        upiString: p.upiString,
        merchantVpa: p.merchantVpa || p.vpa,
        submittedUtr: p.submittedUtr,
        createdAt: p.createdAt,
        expiresAt: p.expiresAt,
      }))
    return respond(200, { pending: pendingList })
  }

  // Retailer claims or attaches a 12-digit UTR to an uncredited top-up order
  if (pathName === "/api/wallet/claim-pending" && req.method === "POST") {
    const input = await parseJson(req)
    const { orderId, utrNumber } = input || {}
    if (!orderId) return respond(400, { error: "orderId is required" })

    const payment = (db.payments || []).find(
      (p) => p.orderId === orderId && p.userId === auth.user.id
    )
    if (!payment) return respond(404, { error: "Payment order not found" })

    if (payment.status === "paid") {
      return respond(200, {
        ok: true,
        status: "paid",
        message: "Payment is already verified and credited to your wallet.",
        wallet: ensureWallet(auth.user.id),
      })
    }

    if (utrNumber) {
      const cleanUtr = String(utrNumber).trim()
      if (cleanUtr.length >= 6) {
        payment.submittedUtr = cleanUtr
        payment.submittedUtrAt = now()
      }
    }

    // Check AllAPI live status via shared idempotent markPaid (with paise amount verification)
    if (allapiClient.isConfigured && String(process.env.DEMO_MODE).toLowerCase() !== "true") {
      const outcome = await markAllApiOrderPaid({
        db,
        orderId: payment.orderId,
        ensureWallet,
        allapiClient,
        audit,
        saveDb,
        syncPayment,
        actorName: "AllAPI UTR Claim",
      })
      if (outcome.status === "paid") {
        return respond(200, {
          ok: true,
          status: "paid",
          message: `Payment verified! ₹${payment.amount} credited to your wallet.`,
          wallet: outcome.wallet || ensureWallet(auth.user.id),
        })
      }
      if (outcome.status === "amount_mismatch") {
        return respond(400, {
          error: "Payment received but amount does not match the order. Our team will review it.",
          status: "amount_mismatch",
        })
      }
    }

    await saveDb(db)
    syncPayment(payment)

    return respond(200, {
      ok: true,
      status: payment.status,
      submittedUtr: payment.submittedUtr,
      message: payment.submittedUtr
        ? "UTR submitted. Our system is checking with the bank. If not updated shortly, Admin will verify and credit your wallet."
        : "Payment status refreshed.",
    })
  }

  if (pathName === "/api/wallet/create-order" && req.method === "POST") {
    const input = await parseJson(req)
    const amount = Math.round(Number(input.amount || 0) * 100)
    if (!Number.isSafeInteger(amount) || amount < 30000) {
      return respond(400, { error: "Minimum wallet deposit is ₹300" })
    }

    // Support Dynamic UPI QR mode
    if (input.mode === "upi_qr" || input.method === "upi_qr") {
      const amountRupees = Number((amount / 100).toFixed(2))
      const orderId = `LDORD${Date.now()}${Math.floor(1000 + Math.random() * 9000)}`
      const defaultVpa =
        process.env.ALLAPI_MERCHANT_VPA ||
        process.env.PAYTM_UPI_VPA ||
        process.env.MERCHANT_UPI_VPA ||
        "gpay-12197410813@okbizaxis"
      const returnUrl =
        typeof input.returnUrl === "string" && input.returnUrl.startsWith("/")
          ? input.returnUrl
          : "/dashboard/wallet"

      // Save Pending payment in DB BEFORE calling Create Order (Section 6 Rule 1)
      const payment = {
        paymentId: createId("PAY"),
        applicationId: null,
        userId: auth.user.id,
        amount: amountRupees,
        mode: "upi_qr",
        status: "created",
        orderId,
        returnUrl,
        vpa: defaultVpa,
        expiresAt: Date.now() + 30 * 60 * 1000,
        createdAt: now(),
        updatedAt: now(),
      }
      db.payments.unshift(payment)
      await saveDb(db)

      let gatewayWarning = ""

      // 1. Prioritize AllAPI if configured
      if (allapiClient.isConfigured && String(process.env.DEMO_MODE).toLowerCase() !== "true") {
        try {
          const rawMobile = String(auth.user.mobile || "").replace(/\D/g, "")
          const mobile = rawMobile.length >= 10 ? rawMobile.slice(-10) : "9999999999"
          const allapiRes = await allapiClient.createOrder({
            orderId,
            amount: amountRupees,
            note: `Wallet Topup - ${auth.user.username || auth.user.name || "Retailer"}`,
            productName: "Wallet Balance",
            customerName: auth.user.name || "Retailer",
            customerMobile: mobile,
            customerEmail: auth.user.email || "customer@ldservicezone.in",
            redirectUrl:
              process.env.ALLAPI_CALLBACK_URL ||
              `${process.env.PUBLIC_APP_URL || "https://ldservicezone.in"}/api/wallet/allapi-callback`,
          })

          if (allapiRes?.status === true && allapiRes?.results && !Array.isArray(allapiRes.results)) {
            const results = allapiRes.results
            const vpaMatch = String(results.upi_intent?.bhim || "").match(/[?&]pa=([^&]+)/i)
            const realMerchantVpa = vpaMatch
              ? decodeURIComponent(vpaMatch[1])
              : defaultVpa

            const upiString =
              results.upi_intent?.bhim ||
              `upi://pay?pa=${encodeURIComponent(realMerchantVpa)}&pn=LD%20SERVICE%20ZONE&am=${amountRupees}&cu=INR&tn=Wallet%20Topup&tr=${orderId}`
            const expiresAt = Date.now() + 30 * 60 * 1000 // 30 minutes per AllAPI

            Object.assign(payment, {
              provider: "allapi",
              status: "pending",
              allapiTxnId: results.txn_id,
              paymentUrl: results.payment_url,
              upiIntent: results.upi_intent,
              qrImage: results.qr_image,
              merchantVpa: realMerchantVpa,
              expiresAt,
              updatedAt: now(),
            })
            await saveDb(db)
            syncPayment(payment)

            return respond(200, {
              mode: "upi_qr",
              provider: "allapi",
              orderId,
              paymentId: payment.paymentId,
              amount,
              amountRupees,
              currency: "INR",
              upiString,
              paymentUrl: results.payment_url,
              upiIntent: results.upi_intent,
              qrDataUrl: results.qr_image,
              merchantVpa: realMerchantVpa,
              merchantName: "LD SERVICE ZONE",
              expiresAt,
              isTestMode: false,
            })
          }

          gatewayWarning = formatAllApiErrorMessage(allapiRes?.message)
          payment.gatewayError = gatewayWarning
          if (input.hostedOnly === true) {
            payment.status = "failed"
            payment.updatedAt = now()
            await saveDb(db)
            return respond(400, { error: gatewayWarning })
          }
        } catch (err) {
          gatewayWarning = formatAllApiErrorMessage(err?.message)
          console.error("AllAPI order creation error, falling back to static UPI QR:", err)
        }
      }

      // 2. Fallback static UPI QR / Demo
      const vpa = defaultVpa
      const merchantName = "LD SERVICE ZONE"
      const note = `WALLET-${auth.user.username || auth.user.id}-${orderId.slice(-6)}`
      const upiString = `upi://pay?pa=${encodeURIComponent(vpa)}&pn=${encodeURIComponent(merchantName)}&am=${amountRupees}&cu=INR&tn=${encodeURIComponent(note)}&tr=${orderId}`
      const expiresAt = Date.now() + 5 * 60 * 1000 // 5 minutes

      Object.assign(payment, {
        vpa,
        upiString,
        expiresAt,
        updatedAt: now(),
      })
      await saveDb(db)
      syncPayment(payment)

      const isTestMode =
        String(process.env.DEMO_MODE).toLowerCase() === "true" ||
        !paytmClient.isConfigured

      return respond(200, {
        mode: "upi_qr",
        orderId,
        paymentId: payment.paymentId,
        amount,
        amountRupees,
        currency: "INR",
        upiString,
        merchantVpa: vpa,
        merchantName,
        expiresAt,
        isTestMode,
        ...(gatewayWarning ? { gatewayWarning } : {}),
      })
    }

    if (
      String(process.env.DEMO_MODE).toLowerCase() === "true" ||
      (!config.razorpayKeyId || !config.razorpayKeySecret)
    ) {
      const orderId = `DEMO-WALLET-${createId("ORD")}`
      const payment = {
        paymentId: createId("PAY"),
        applicationId: null,
        userId: auth.user.id,
        amount: amount / 100,
        mode: "demo_wallet",
        status: "created",
        orderId,
        createdAt: now(),
      }
      db.payments.unshift(payment)
      await saveDb(db)
      syncPayment(payment)
      return respond(200, {
        mode: "demo",
        orderId,
        amount,
        currency: "INR",
        paymentId: payment.paymentId,
        message: "Demo top-up ready",
      })
    }

    const order = await razorpayRequest("orders", "POST", {
      amount,
      currency: "INR",
      receipt: `WALLET-${auth.user.id}-${Date.now()}`,
      notes: {
        userId: auth.user.id,
        memberId: auth.user.username || auth.user.id,
        type: "wallet_topup",
      },
    })
    const payment = {
      paymentId: createId("PAY"),
      applicationId: null,
      userId: auth.user.id,
      amount: amount / 100,
      mode: "razorpay_wallet",
      status: "created",
      orderId: order.id,
      createdAt: now(),
    }
    db.payments.unshift(payment)
    await saveDb(db)
    syncPayment(payment)
    return respond(200, {
      mode: "razorpay",
      keyId: config.razorpayKeyId,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      paymentId: payment.paymentId,
    })
  }

  if (pathName === "/api/wallet/verify" && req.method === "POST") {
    const input = await parseJson(req)

    // Handle demo/test verification
    if (
      input.mode === "demo" ||
      (typeof input.razorpay_order_id === "string" &&
        input.razorpay_order_id.startsWith("DEMO-"))
    ) {
      const payment = db.payments.find(
        (candidate) =>
          candidate.orderId === input.razorpay_order_id &&
          candidate.userId === auth.user.id &&
          candidate.mode === "demo_wallet",
      )
      if (!payment) return respond(404, { error: "Demo wallet payment not found" })
      if (payment.status !== "paid") {
        payment.status = "paid"
        payment.gatewayPaymentId = `DEMO-GW-${createId("GW")}`
        payment.paidAt = now()
        const wallet = ensureWallet(auth.user.id)
        wallet.balance = Number((wallet.balance + Number(payment.amount)).toFixed(2))
        wallet.updatedAt = now()
        db.walletLedger.unshift({
          id: createId("WL"),
          userId: auth.user.id,
          type: "credit",
          amount: Number(payment.amount),
          reference: payment.paymentId,
          description: "Demo wallet top-up",
          status: "success",
          createdAt: now(),
          balanceAfter: wallet.balance,
        })
        audit(db, auth.user, "WALLET_TOPUP_DEMO", "wallet", auth.user.id, {
          amount: payment.amount,
          paymentId: payment.paymentId,
        })
        settlePendingRetailerIdFee({ db, ensureWallet, user: auth.user, audit })
        await saveDb(db)
        syncPayment(payment)
      }
      return respond(200, {
        ok: true,
        wallet: ensureWallet(auth.user.id),
        payment,
      })
    }

    // Handle Dynamic UPI QR verification (Test/Manual Confirmation or Webhook)
    if (
      input.mode === "upi_qr" ||
      (typeof input.orderId === "string" &&
        (input.orderId.startsWith("ORD") || input.orderId.startsWith("LD-ORD-") || input.orderId.startsWith("LDORD"))) ||
      (typeof input.razorpay_order_id === "string" &&
        (input.razorpay_order_id.startsWith("ORD") || input.razorpay_order_id.startsWith("LD-ORD-") || input.razorpay_order_id.startsWith("LDORD")))
    ) {
      const targetOrderId = input.orderId || input.razorpay_order_id
      const payment = db.payments.find(
        (candidate) =>
          candidate.orderId === targetOrderId &&
          candidate.userId === auth.user.id &&
          candidate.mode === "upi_qr",
      )
      if (!payment) return respond(404, { error: "UPI wallet payment not found" })

      if (allapiClient.isConfigured && String(process.env.DEMO_MODE).toLowerCase() !== "true") {
        const outcome = await markAllApiOrderPaid({
          db,
          orderId: payment.orderId,
          ensureWallet,
          allapiClient,
          audit,
          saveDb,
          syncPayment,
          actorName: "AllAPI Verify",
        })
        if (outcome.status === "amount_mismatch") {
          return respond(400, {
            error: "Payment received but amount does not match the order. Our team will review it.",
            status: "amount_mismatch",
          })
        }
        if (outcome.status !== "paid") {
          return respond(400, {
            error: outcome.gatewayMessage || "Payment has not been confirmed by the UPI gateway yet",
          })
        }
        return respond(200, {
          ok: true,
          wallet: outcome.wallet || ensureWallet(auth.user.id),
          payment: outcome.payment || payment,
        })
      } else if (paytmClient.isConfigured && String(process.env.DEMO_MODE).toLowerCase() !== "true") {
        try {
          const txnStatus = await paytmClient.checkStatus(payment.orderId)
          if (
            txnStatus?.resultInfo?.resultStatus !== "TXN_SUCCESS" &&
            txnStatus?.STATUS !== "TXN_SUCCESS"
          ) {
            return respond(400, {
              error: "Payment has not been confirmed by the UPI gateway yet",
            })
          }
        } catch (err) {
          return respond(502, {
            error: err.message || "Failed to verify transaction with payment provider",
          })
        }
      } else if (
        String(process.env.DEMO_MODE).toLowerCase() !== "true" &&
        config.razorpayKeySecret
      ) {
        return respond(400, {
          error: "Manual simulation is disabled in live mode. Payment must be verified via gateway callback.",
        })
      }

      if (payment.status !== "paid") {
        payment.status = "paid"
        payment.gatewayPaymentId = input.transactionId || `UPI-TXN-${Date.now()}`
        payment.paidAt = now()
        const wallet = ensureWallet(auth.user.id)
        wallet.balance = Number((wallet.balance + Number(payment.amount)).toFixed(2))
        wallet.updatedAt = now()
        db.walletLedger.unshift({
          id: createId("WL"),
          userId: auth.user.id,
          type: "credit",
          amount: Number(payment.amount),
          reference: payment.paymentId,
          description: `Instant Dynamic UPI Top-Up (${payment.orderId.slice(-6)})`,
          status: "success",
          createdAt: now(),
          balanceAfter: wallet.balance,
        })
        audit(db, auth.user, "WALLET_TOPUP_UPI", "wallet", auth.user.id, {
          amount: payment.amount,
          paymentId: payment.paymentId,
          orderId: payment.orderId,
        })
        settlePendingRetailerIdFee({ db, ensureWallet, user: auth.user, audit })
        await saveDb(db)
        syncPayment(payment)
      }
      return respond(200, {
        ok: true,
        wallet: ensureWallet(auth.user.id),
        payment,
      })
    }

    if (!config.razorpayKeySecret) {
      return respond(503, { error: "Razorpay is not configured" })
    }
    if (
      !input.razorpay_order_id ||
      !input.razorpay_payment_id ||
      !input.razorpay_signature
    ) {
      return respond(400, { error: "Payment verification data is incomplete" })
    }
    const expectedSignature = crypto
      .createHmac("sha256", config.razorpayKeySecret)
      .update(`${input.razorpay_order_id}|${input.razorpay_payment_id}`)
      .digest("hex")
    if (!safeEqual(expectedSignature, input.razorpay_signature)) {
      return respond(400, { error: "Invalid payment signature" })
    }
    const payment = db.payments.find(
      (candidate) =>
        candidate.orderId === input.razorpay_order_id &&
        candidate.userId === auth.user.id &&
        candidate.mode === "razorpay_wallet",
    )
    if (!payment) return respond(404, { error: "Wallet payment not found" })
    if (payment.status !== "paid") {
      payment.status = "paid"
      payment.gatewayPaymentId = input.razorpay_payment_id
      payment.paidAt = now()
      const wallet = ensureWallet(auth.user.id)
      wallet.balance = Number((wallet.balance + Number(payment.amount)).toFixed(2))
      wallet.updatedAt = now()
      db.walletLedger.unshift({
        id: createId("WL"),
        userId: auth.user.id,
        type: "credit",
        amount: Number(payment.amount),
        reference: payment.paymentId,
        description: "Razorpay wallet top-up",
        status: "success",
        createdAt: now(),
        balanceAfter: wallet.balance,
      })
      audit(db, auth.user, "WALLET_TOPUP", "wallet", auth.user.id, {
        amount: payment.amount,
        paymentId: payment.paymentId,
      })
      settlePendingRetailerIdFee({ db, ensureWallet, user: auth.user, audit })
      await saveDb(db)
      syncPayment(payment)
    }
    return respond(200, {
      ok: true,
      wallet: ensureWallet(auth.user.id),
      payment,
    })
  }

  return false
}
