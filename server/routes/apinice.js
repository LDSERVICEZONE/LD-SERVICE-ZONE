import { parseJson } from "../lib/http.js"
import { createId, now } from "../lib/ids.js"
import { apiniceProvider } from "../services/apiniceProvider.js"
import { creditDistributorCommission } from "../services/distributorService.js"
import {
  DEFAULT_APINICE_SERVICES,
  seedApiniceServices,
  getServiceConfig,
} from "../data/apiniceServices.js"
import { handleApiniceLlBotRoutes } from "./apiniceLlBot.js"
import { handleApiniceExpandedRoutes } from "./apiniceExpanded.js"
import { handleApiniceCitizenVehicleRoutes } from "./apiniceCitizenVehicle.js"
import { handleApinicePanUtilityRoutes } from "./apinicePanUtility.js"
import { handleApiniceV2Routes } from "./apiniceV2Routes.js"

export { DEFAULT_APINICE_SERVICES, seedApiniceServices }

export async function handleApiniceRoutes(context) {
  const {
    req,
    res,
    pathName,
    db,
    send,
    saveDb,
    audit: baseAudit,
    requireAuth,
    ensureWallet,
  } = context

  // Automatically settle parent distributor commission alongside every APINice SERVICE_PURCHASE
  const audit = (targetDb, actor, action, entity, entityId, meta = {}) => {
    if (typeof baseAudit === "function") {
      baseAudit(targetDb, actor, action, entity, entityId, meta)
    }
    if (action === "SERVICE_PURCHASE") {
      creditDistributorCommission({
        db: targetDb,
        ensureWallet,
        user: actor,
        amount: meta?.amount,
        serviceId: meta?.serviceId,
        serviceName: meta?.serviceName,
        reference: entityId,
        category: "service",
        audit: baseAudit,
      })
    }
  }

  if (!pathName.startsWith("/api/apinice")) {
    return false
  }

  const respond = (status, payload) => {
    send(res, status, payload)
    return true
  }

  // Ensure services exist in catalog so admin can see and edit them
  seedApiniceServices(db)

  // 1. GET /api/apinice/balance
  if (pathName === "/api/apinice/balance" && req.method === "GET") {
    const auth = requireAuth(req, res, db)
    if (!auth) return true

    if (!apiniceProvider.configured()) {
      return respond(200, { configured: false, balance: 0, message: "APINICE API is not configured" })
    }

    try {
      const balanceData = await apiniceProvider.checkBalance()
      if (auth.user.role === "admin") {
        return respond(200, balanceData)
      }
      return respond(200, { configured: true, active: balanceData.success })
    } catch (err) {
      return respond(500, { error: err.message || "Failed to check APINICE balance" })
    }
  }

  // Helper for executing print transactions with dynamic admin pricing & wallet debit
  async function executePrintTransaction({
    serviceId,
    fallbackPrice,
    fallbackName,
    descriptionPrefix,
    executor,
  }) {
    const auth = requireAuth(req, res, db)
    if (!auth) return true

    const svcConfig = getServiceConfig(db, serviceId, fallbackPrice, fallbackName)
    if (svcConfig.status === "disabled") {
      return respond(403, {
        error: `${svcConfig.name} is temporarily disabled by admin. Please try again later.`,
      })
    }

    const wallet = ensureWallet(auth.user.id)
    const requiredPrice = svcConfig.price

    if (Number(wallet.balance) < requiredPrice) {
      return respond(400, {
        error: `Insufficient wallet balance. Required: ₹${requiredPrice.toFixed(2)}, Current: ₹${Number(wallet.balance).toFixed(2)}. Please recharge your wallet.`,
        required: requiredPrice,
        balance: Number(wallet.balance),
      })
    }

    const balanceBefore = Number(wallet.balance)
    const balanceAfter = Number((balanceBefore - requiredPrice).toFixed(2))
    wallet.balance = balanceAfter
    wallet.updatedAt = now()

    let input = {}
    try {
      input = await parseJson(req)
    } catch {
      input = {}
    }

    let result
    try {
      result = await executor(input)
    } catch (apiErr) {
      wallet.balance = balanceBefore
      wallet.updatedAt = now()
      return respond(400, {
        error: apiErr.message || "Provider service failed",
      })
    }

    const txId = createId("TXN")
    const description = `${descriptionPrefix} (${result.identifier || result.dlno || result.rcno || result.rationno})`

    if (!Array.isArray(db.walletLedger)) {
      db.walletLedger = []
    }

    const ledgerEntry = {
      id: txId,
      userId: auth.user.id,
      type: "debit",
      reference: txId,
      amount: requiredPrice,
      balanceBefore,
      balanceAfter,
      description,
      serviceId,
      referenceId: result.identifier || null,
      status: "success",
      createdAt: now(),
    }
    db.walletLedger.unshift(ledgerEntry)

    audit(db, auth.user, "SERVICE_PURCHASE", "wallet", txId, {
      serviceId,
      serviceName: svcConfig.name,
      amount: requiredPrice,
      balanceAfter,
      identifier: result.identifier || null,
    })

    await saveDb(db)

    return respond(200, {
      ok: true,
      service: serviceId,
      serviceId: serviceId,
      serviceName: svcConfig.name,
      debited: requiredPrice,
      balance: balanceAfter,
      pdf: result.pdf,
      data: result,
      ledgerId: txId,
      transactionId: txId,
      message: `${svcConfig.name} generated successfully`,
    })
  }

  // 2. POST /api/apinice/rc-print
  const routeCtx = {
    req,
    res,
    pathName,
    db,
    respond,
    saveDb,
    requireAuth,
    ensureWallet,
    audit,
    executePrintTransaction,
  }
  if (await handleApiniceCitizenVehicleRoutes(routeCtx)) return true
  if (await handleApinicePanUtilityRoutes(routeCtx)) return true
  if (await handleApiniceV2Routes(routeCtx)) return true

  const expandedHandled = await handleApiniceExpandedRoutes({
    req,
    pathName,
    executePrintTransaction,
  })
  if (expandedHandled) return true

  const llBotHandled = await handleApiniceLlBotRoutes({
    req,
    res,
    pathName,
    db,
    respond,
    saveDb,
    requireAuth,
    ensureWallet,
    audit,
  })
  if (llBotHandled) return true

  return false
}
