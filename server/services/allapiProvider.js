import { createId, now } from "../lib/ids.js"
import { settlePendingRetailerIdFee } from "./distributorService.js"

const DEFAULT_BASE_URL = "https://allapi.in"
const REQUEST_TIMEOUT_MS = 30_000
const inFlightOrders = new Set()

export function toPaise(amount) {
  const num = parseFloat(String(amount ?? ""))
  if (!Number.isFinite(num)) return NaN
  return Math.round(num * 100)
}

export function amountMatches(expectedFromDb, statusResults) {
  const state = String(statusResults?.status || "").trim().toLowerCase()
  if (state !== "success") return false
  const expectedPaise = toPaise(expectedFromDb)
  const paidPaise = toPaise(statusResults?.txn_amount)
  return Number.isFinite(expectedPaise) && Number.isFinite(paidPaise) && paidPaise === expectedPaise
}

export function formatAllApiErrorMessage(rawMessage) {
  const msg = String(rawMessage || "").trim()
  if (!msg) return "Unable to connect to payment gateway. Please try again."

  const mappings = [
    [/Duplicate OrderID/i, "Duplicate order reference detected. Please retry generating a fresh payment."],
    [/Token Not Valid/i, "Payment gateway token is invalid. Please contact administrator."],
    [/No Active Plan Available/i, "Payment gateway subscription plan is expired. Please renew the AllAPI plan."],
    [/Transactions Limit Not Available/i, "Payment gateway transaction limit exhausted on the current plan."],
    [/Merchant Not Active|Merchant Login Expired/i, "UPI merchant connection in AllAPI needs re-linking or activation in the merchant dashboard."],
    [/Account Not Active/i, "Merchant AllAPI account is currently inactive."],
    [/Merchant selection temporarily unavailable/i, "UPI gateway is temporarily busy. Please retry in a few seconds."],
    [/Permission Denied For this plan/i, "Current AllAPI plan does not allow the linked UPI merchant type."],
    [/Customer Mobile OR Email Not Valid/i, "Valid 10-digit mobile number and email address are required for UPI checkout."],
    [/Minimum OrderID 6 Digits Required/i, "Order ID must be at least 6 characters."],
    [/Txn Amount Not Valid/i, "Invalid transaction amount for UPI checkout."],
  ]

  for (const [pattern, friendly] of mappings) {
    if (pattern.test(msg)) return friendly
  }
  return msg
}

export function createAllApiClient(config = {}) {
  const token = String(config.token ?? process.env.ALLAPI_TOKEN ?? "").trim()
  const baseUrl = String(config.baseUrl || process.env.ALLAPI_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, "")
  const isConfigured = Boolean(token)

  async function allapiPost(apiPath, body = {}) {
    if (!isConfigured) {
      return {
        status: false,
        isSimulated: true,
        message: "AllAPI token is not configured",
        results: [],
      }
    }

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

    try {
      const response = await fetch(`${baseUrl}${apiPath}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, token }),
        signal: controller.signal,
      })

      const rawText = await response.text()
      let data = null
      try {
        data = rawText ? JSON.parse(rawText) : null
      } catch {
        data = null
      }

      if (!data || typeof data !== "object") {
        return {
          status: false,
          message: `Invalid response from AllAPI (${response.status})`,
          results: [],
          rawText,
        }
      }
      return data
    } catch (err) {
      const isTimeout = err?.name === "AbortError"
      return {
        status: false,
        message: isTimeout
          ? "Payment gateway timed out after 30 seconds"
          : `Network error: ${err?.message || "request failed"}`,
        results: [],
      }
    } finally {
      clearTimeout(timer)
    }
  }

  async function createOrder({
    orderId,
    amount,
    note,
    productName,
    customerName,
    customerMobile,
    customerEmail,
    redirectUrl,
  }) {
    const cleanMobile = String(customerMobile || "").replace(/\D/g, "").slice(-10)
    const validMobile = /^\d{10}$/.test(cleanMobile) ? cleanMobile : "9999999999"
    const cleanEmail = String(customerEmail || "").trim()
    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
      ? cleanEmail
      : "customer@ldservicezone.in"

    return allapiPost("/order/create", {
      order_id: String(orderId),
      txn_amount: Number(amount),
      txn_note: String(note || "Wallet Topup").slice(0, 50),
      product_name: String(productName || "Wallet Recharge").slice(0, 50),
      customer_name: String(customerName || "Retailer").slice(0, 50),
      customer_mobile: validMobile,
      customer_email: validEmail,
      redirect_url: String(
        redirectUrl ||
          process.env.ALLAPI_CALLBACK_URL ||
          `${process.env.PUBLIC_APP_URL || "https://ldservicezone.in"}/api/wallet/allapi-callback`,
      ),
    })
  }

  async function getOrderStatus(orderId) {
    return allapiPost("/order/status", {
      order_id: String(orderId),
    })
  }

  return {
    isConfigured,
    token,
    baseUrl,
    allapiPost,
    createOrder,
    getOrderStatus,
    // Backward-compatible alias
    checkStatus: getOrderStatus,
    verifyCallback(body) {
      if (!body) return false
      const status = String(body.status || body.STATUS || "").toLowerCase()
      return status === "success"
    },
  }
}

/**
 * Shared idempotent payment verification & wallet fulfillment used by:
 * - Return URL handler (`redirect_url`)
 * - Server Webhook handler (`POST /api/wallet/allapi-callback`)
 * - Check Status & Claim Pending endpoints
 * - Admin Gateway Check
 * - Periodic 2-minute reconciliation job
 */
export async function markAllApiOrderPaid({
  db,
  orderId,
  ensureWallet,
  allapiClient,
  audit,
  saveDb,
  syncPayment,
  actorName = "AllAPI Gateway",
  demoPayload = null,
}) {
  const cleanOrderId = String(orderId || "").trim()
  if (!cleanOrderId) return { state: "Unknown", status: "unknown", payment: null }

  const payment = (db?.payments || []).find((p) => p.orderId === cleanOrderId)
  if (!payment) return { state: "Unknown", status: "unknown", payment: null }

  if (payment.status === "paid") {
    return {
      state: "Success",
      status: "paid",
      payment,
      wallet: ensureWallet(payment.userId),
      alreadyProcessed: true,
    }
  }
  if (payment.status === "amount_mismatch") {
    return { state: "AmountMismatch", status: "amount_mismatch", payment, alreadyProcessed: true }
  }
  if (payment.status === "failed") {
    return { state: "Failed", status: "failed", payment, alreadyProcessed: true }
  }

  if (inFlightOrders.has(cleanOrderId)) {
    return { state: "Pending", status: payment.status, payment, inFlight: true }
  }
  inFlightOrders.add(cleanOrderId)

  try {
    let statusResponse = null
    const isDemo = String(process.env.DEMO_MODE || "").toLowerCase() === "true"

    if (allapiClient?.isConfigured) {
      statusResponse = await allapiClient.getOrderStatus(cleanOrderId)
    } else if (isDemo && demoPayload) {
      statusResponse = {
        status: String(demoPayload.status || "").toLowerCase() === "success",
        message: demoPayload.message || "Demo callback verification",
        results: {
          txn_id: demoPayload.txn_id || `DEMO-${Date.now()}`,
          order_id: cleanOrderId,
          txn_amount: demoPayload.txn_amount ?? payment.amount,
          utr_number: demoPayload.utr_number || "",
          payment_mode: demoPayload.payment_mode || "UPI",
          customer_vpa: demoPayload.customer_vpa || "",
          status:
            String(demoPayload.status || "").toLowerCase() === "success"
              ? "Success"
              : String(demoPayload.status || "").toLowerCase() === "failed"
                ? "Failed"
                : "Pending",
        },
      }
    } else {
      return {
        state: "Pending",
        status: payment.status,
        payment,
        message: "Gateway verification is not configured.",
      }
    }

    const r =
      statusResponse?.results && !Array.isArray(statusResponse.results)
        ? statusResponse.results
        : {}
    const rawState = String(r.status || "").trim()
    const stateLower = rawState.toLowerCase()
    const rawSerialized = JSON.stringify(statusResponse || {})

    if (stateLower === "success") {
      const returnedOrderId = String(r.order_id || cleanOrderId).trim()
      const expectedPaise = toPaise(payment.amount)
      const paidPaise = toPaise(r.txn_amount)

      // Section 6 mandatory check: order_id must match and paid paise === DB amount paise
      if (
        returnedOrderId !== cleanOrderId ||
        !Number.isFinite(paidPaise) ||
        !Number.isFinite(expectedPaise) ||
        paidPaise !== expectedPaise
      ) {
        payment.status = "amount_mismatch"
        payment.allapiTxnId = r.txn_id || payment.allapiTxnId || null
        payment.utrNumber = r.utr_number || payment.utrNumber || null
        payment.paymentMode = r.payment_mode || payment.paymentMode || null
        payment.customerVpa = r.customer_vpa || payment.customerVpa || null
        payment.receivedAmount = Number.isFinite(paidPaise) ? Number((paidPaise / 100).toFixed(2)) : null
        payment.expectedAmountPaise = expectedPaise
        payment.paidAmountPaise = paidPaise
        payment.rawResponse = rawSerialized
        payment.updatedAt = now()

        console.warn(
          `[ALLAPI AmountMismatch] order=${cleanOrderId} expectedPaise=${expectedPaise} paidPaise=${paidPaise}`,
        )
        if (typeof audit === "function") {
          audit(
            db,
            { id: payment.userId, name: actorName },
            "ALLAPI_AMOUNT_MISMATCH",
            "payment",
            payment.paymentId,
            {
              orderId: cleanOrderId,
              expectedAmount: payment.amount,
              receivedAmount: r.txn_amount ?? null,
              expectedPaise,
              paidPaise,
              utrNumber: r.utr_number || null,
            },
          )
        }
        if (saveDb) await saveDb(db)
        if (syncPayment) syncPayment(payment)

        return {
          state: "AmountMismatch",
          status: "amount_mismatch",
          payment,
          message: "Payment received but amount does not match the order. Our team will review it.",
        }
      }

      // Atomic transition guard: only fulfil if still pending/created
      if (payment.status !== "paid") {
        payment.status = "paid"
        payment.allapiTxnId = r.txn_id || payment.allapiTxnId || null
        payment.gatewayPaymentId =
          r.txn_id || r.utr_number || payment.submittedUtr || `ALLAPI-${Date.now()}`
        payment.utrNumber = r.utr_number || payment.submittedUtr || null
        payment.paymentMode = r.payment_mode || "UPI"
        payment.customerVpa = r.customer_vpa || null
        payment.rawResponse = rawSerialized
        payment.paidAt = now()
        payment.updatedAt = now()

        const wallet = ensureWallet(payment.userId)
        const balanceBefore = Number(wallet.balance || 0)
        const balanceAfter = Number((balanceBefore + Number(payment.amount)).toFixed(2))
        wallet.balance = balanceAfter
        wallet.updatedAt = now()

        if (!Array.isArray(db.walletLedger)) db.walletLedger = []
        db.walletLedger.unshift({
          id: createId("WL"),
          userId: payment.userId,
          type: "credit",
          amount: Number(payment.amount),
          reference: payment.paymentId,
          description: `AllAPI Instant UPI Top-Up (${cleanOrderId.slice(-6)})${payment.utrNumber ? ` - UTR: ${payment.utrNumber}` : ""}`,
          status: "success",
          createdAt: now(),
          balanceBefore,
          balanceAfter,
        })

        if (typeof audit === "function") {
          audit(
            db,
            { id: payment.userId, name: actorName },
            "WALLET_TOPUP_ALLAPI",
            "wallet",
            payment.userId,
            {
              amount: payment.amount,
              paymentId: payment.paymentId,
              orderId: cleanOrderId,
              allapiTxnId: payment.allapiTxnId,
              utrNumber: payment.utrNumber,
              paymentMode: payment.paymentMode,
              customerVpa: payment.customerVpa,
              balanceAfter,
            },
          )
        }
        if (saveDb) await saveDb(db)
        if (syncPayment) syncPayment(payment)
      }

      const payer = db.users?.find((u) => u.id === payment.userId)
      const feeResult = settlePendingRetailerIdFee({ db, ensureWallet, user: payer, audit })
      if (feeResult.settled && saveDb) {
        await saveDb(db)
      }

      return {
        state: "Success",
        status: "paid",
        payment,
        wallet: ensureWallet(payment.userId),
      }
    }

    if (stateLower === "failed") {
      payment.status = "failed"
      payment.allapiTxnId = r.txn_id || payment.allapiTxnId || null
      payment.paymentMode = r.payment_mode || payment.paymentMode || null
      payment.customerVpa = r.customer_vpa || payment.customerVpa || null
      payment.rawResponse = rawSerialized
      payment.updatedAt = now()

      if (typeof audit === "function") {
        audit(
          db,
          { id: payment.userId, name: actorName },
          "ALLAPI_PAYMENT_FAILED",
          "payment",
          payment.paymentId,
          { orderId: cleanOrderId, message: statusResponse?.message || "Failed" },
        )
      }
      if (saveDb) await saveDb(db)
      if (syncPayment) syncPayment(payment)

      return {
        state: "Failed",
        status: "failed",
        payment,
        message: formatAllApiErrorMessage(statusResponse?.message || "Payment failed or expired."),
      }
    }

    // Pending or gateway error (leave pending; never mark Failed unless Status API confirms Failed)
    return {
      state: "Pending",
      status: payment.status,
      payment,
      gatewayMessage: statusResponse?.message ? formatAllApiErrorMessage(statusResponse.message) : undefined,
    }
  } finally {
    inFlightOrders.delete(cleanOrderId)
  }
}

/**
 * Reconciles pending AllAPI orders older than 2 minutes (stopped once final).
 */
export async function reconcilePendingAllApiPayments({
  db,
  ensureWallet,
  allapiClient,
  audit,
  saveDb,
  syncPayment,
  minAgeMs = 120_000,
  maxAgeMs = 48 * 60 * 60 * 1000,
}) {
  if (!allapiClient?.isConfigured || String(process.env.DEMO_MODE || "").toLowerCase() === "true") {
    return { checked: 0, results: [] }
  }

  const nowMs = Date.now()
  const candidates = (db?.payments || []).filter((p) => {
    if (!p || !p.orderId) return false
    if (!["created", "pending"].includes(String(p.status || "").toLowerCase())) return false
    if (p.provider && p.provider !== "allapi") return false
    if (!p.provider && p.mode !== "upi_qr") return false
    const createdMs = new Date(p.createdAt || 0).getTime()
    if (!Number.isFinite(createdMs) || createdMs <= 0) return false
    const ageMs = nowMs - createdMs
    return ageMs >= minAgeMs && ageMs <= maxAgeMs
  })

  const results = []
  for (const payment of candidates.slice(0, 25)) {
    try {
      const outcome = await markAllApiOrderPaid({
        db,
        orderId: payment.orderId,
        ensureWallet,
        allapiClient,
        audit,
        saveDb,
        syncPayment,
        actorName: "AllAPI Reconcile",
      })
      results.push({ orderId: payment.orderId, state: outcome.state, status: outcome.status })
    } catch (err) {
      results.push({ orderId: payment.orderId, error: err?.message || "reconcile failed" })
    }
  }

  return { checked: results.length, results }
}
