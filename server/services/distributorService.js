import { createId, now } from "../lib/ids.js"

export const DEFAULT_DISTRIBUTOR_SETTINGS = {
  defaultServiceCommissionRate: 2,
  rechargeCommissionRate: 0,
  distributorSignupFee: 199,
  retailerCreationFee: 49,
  deductRetailerFeeFromDistributor: false,
}

function clampRate(value, fallback) {
  const num = Number(value)
  if (!Number.isFinite(num) || num < 0) return fallback
  return Number(Math.min(50, num).toFixed(2))
}

function clampFee(value, fallback) {
  const num = Number(value)
  if (!Number.isFinite(num) || num < 0) return fallback
  return Number(Math.min(100000, num).toFixed(2))
}

export function getDistributorSettings(db) {
  const raw = db?.distributorSettings && typeof db.distributorSettings === "object"
    ? db.distributorSettings
    : {}

  return {
    defaultServiceCommissionRate: clampRate(
      raw.defaultServiceCommissionRate,
      DEFAULT_DISTRIBUTOR_SETTINGS.defaultServiceCommissionRate,
    ),
    rechargeCommissionRate: clampRate(
      raw.rechargeCommissionRate,
      DEFAULT_DISTRIBUTOR_SETTINGS.rechargeCommissionRate,
    ),
    distributorSignupFee: clampFee(
      raw.distributorSignupFee,
      DEFAULT_DISTRIBUTOR_SETTINGS.distributorSignupFee,
    ),
    retailerCreationFee: clampFee(
      raw.retailerCreationFee,
      DEFAULT_DISTRIBUTOR_SETTINGS.retailerCreationFee,
    ),
    deductRetailerFeeFromDistributor:
      raw.deductRetailerFeeFromDistributor !== undefined
        ? Boolean(raw.deductRetailerFeeFromDistributor)
        : DEFAULT_DISTRIBUTOR_SETTINGS.deductRetailerFeeFromDistributor,
    updatedAt: raw.updatedAt || null,
    updatedBy: raw.updatedBy || null,
  }
}

export function ensureDistributorCollections(db) {
  if (!Array.isArray(db.distributorCommissionLedger)) {
    db.distributorCommissionLedger = []
  }
  if (!Array.isArray(db.distributorTransfers)) {
    db.distributorTransfers = []
  }
  if (!Array.isArray(db.walletLedger)) {
    db.walletLedger = []
  }
  if (!db.distributorSettings || typeof db.distributorSettings !== "object") {
    db.distributorSettings = { ...DEFAULT_DISTRIBUTOR_SETTINGS }
  }
}

export function isPartnerRole(role) {
  return role === "retailer" || role === "distributor"
}

export function findDistributorByCode(db, code) {
  const cleanCode = String(code || "").trim().toLowerCase()
  if (!cleanCode) return null
  return (db.users || []).find(
    (u) =>
      u.role === "distributor" &&
      u.status === "active" &&
      (String(u.referralCode || "").trim().toLowerCase() === cleanCode ||
        String(u.username || "").trim().toLowerCase() === cleanCode ||
        String(u.id || "").trim().toLowerCase() === cleanCode),
  ) || null
}

export function isDistributorActivated(db, distributor) {
  if (!distributor || distributor.role !== "distributor" || distributor.status !== "active") {
    return false
  }
  const settings = getDistributorSettings(db)
  if (settings.distributorSignupFee <= 0) return true
  return distributor.distributorFeeStatus !== "pending"
}

export function getEffectiveDistributorRate(db, distributor, category = "service") {
  const settings = getDistributorSettings(db)
  if (category === "recharge") {
    return settings.rechargeCommissionRate
  }
  if (
    distributor &&
    distributor.distributorCommissionRate !== null &&
    distributor.distributorCommissionRate !== undefined &&
    distributor.distributorCommissionRate !== ""
  ) {
    const customRate = Number(distributor.distributorCommissionRate)
    if (Number.isFinite(customRate) && customRate >= 0 && customRate <= 50) {
      return Number(customRate.toFixed(2))
    }
  }
  return settings.defaultServiceCommissionRate
}

export function creditDistributorCommission({
  db,
  ensureWallet,
  user,
  amount,
  serviceId,
  serviceName,
  reference,
  category = "service",
  audit,
}) {
  if (!db || !ensureWallet || !user) return null
  if (user.role !== "retailer" || !user.distributorId) return null

  ensureDistributorCollections(db)

  // DTH & Mobile recharge distributor commission is disabled unless explicitly enabled
  if (category === "recharge" && getDistributorSettings(db).rechargeCommissionRate <= 0) {
    return null
  }

  const distributor = (db.users || []).find(
    (u) => u.id === user.distributorId && u.role === "distributor" && u.status === "active",
  )
  if (!distributor || distributor.id === user.id) return null
  if (!isDistributorActivated(db, distributor)) return null

  const grossAmount = Number(amount || 0)
  if (!Number.isFinite(grossAmount) || grossAmount <= 0) return null

  const cleanRef = String(reference || "").trim()
  if (!cleanRef) return null

  const existingActive = db.distributorCommissionLedger.find(
    (entry) => entry.reference === cleanRef && entry.status !== "reversed",
  )
  if (existingActive) return null

  const ratePercent = getEffectiveDistributorRate(db, distributor, category)
  const commissionAmount = Number(((grossAmount * ratePercent) / 100).toFixed(2))
  if (!Number.isFinite(commissionAmount) || commissionAmount <= 0) return null

  const distWallet = ensureWallet(distributor.id)
  const balanceBefore = Number(distWallet.balance || 0)
  const balanceAfter = Number((balanceBefore + commissionAmount).toFixed(2))
  distWallet.balance = balanceAfter
  distWallet.updatedAt = now()

  const entryId = createId("DCM")
  const timestamp = now()
  const retailerLabel = user.name || user.username || user.id

  const commRecord = {
    id: entryId,
    distributorId: distributor.id,
    distributorName: distributor.name || distributor.username || distributor.id,
    retailerId: user.id,
    retailerName: retailerLabel,
    serviceId: serviceId || null,
    serviceName: serviceName || "Service",
    category,
    transactionAmount: grossAmount,
    commissionRate: ratePercent,
    commissionAmount,
    reference: cleanRef,
    status: "credited",
    createdAt: timestamp,
  }
  db.distributorCommissionLedger.unshift(commRecord)

  db.walletLedger.unshift({
    id: createId("WL"),
    userId: distributor.id,
    type: "credit",
    amount: commissionAmount,
    reference: entryId,
    description: `Distributor commission (${ratePercent}%) - ${commRecord.serviceName} (${retailerLabel})`,
    serviceId: serviceId || null,
    status: "success",
    createdAt: timestamp,
    balanceBefore,
    balanceAfter,
  })

  if (typeof audit === "function") {
    audit(db, distributor, "DISTRIBUTOR_COMMISSION_CREDITED", "wallet", distributor.id, {
      commissionId: entryId,
      retailerId: user.id,
      serviceId: serviceId || null,
      serviceName: commRecord.serviceName,
      transactionAmount: grossAmount,
      commissionRate: ratePercent,
      commissionAmount,
      reference: cleanRef,
      balanceAfter,
    })
  }

  return commRecord
}

export function reverseDistributorCommission({
  db,
  ensureWallet,
  reference,
  reason = "Application rejected",
  audit,
}) {
  if (!db || !ensureWallet || !reference) return null
  ensureDistributorCollections(db)

  const cleanRef = String(reference).trim()
  const entry = db.distributorCommissionLedger.find(
    (item) => item.reference === cleanRef && item.status === "credited",
  )
  if (!entry) return null

  const distributor = (db.users || []).find((u) => u.id === entry.distributorId)
  if (!distributor) return null

  const amount = Number(entry.commissionAmount || 0)
  const distWallet = ensureWallet(distributor.id)
  const balanceBefore = Number(distWallet.balance || 0)
  const deductAmount = Math.min(balanceBefore, amount)
  const balanceAfter = Number((balanceBefore - deductAmount).toFixed(2))
  distWallet.balance = balanceAfter
  distWallet.updatedAt = now()

  const timestamp = now()
  entry.status = "reversed"
  entry.reversedAt = timestamp
  entry.reversalReason = reason

  if (deductAmount > 0) {
    db.walletLedger.unshift({
      id: createId("WL"),
      userId: distributor.id,
      type: "reversal",
      amount: deductAmount,
      reference: `REV-${entry.id}`,
      description: `Distributor commission reversal - ${entry.serviceName} (${reason})`,
      status: "success",
      createdAt: timestamp,
      balanceBefore,
      balanceAfter,
    })
  }

  if (typeof audit === "function") {
    audit(db, distributor, "DISTRIBUTOR_COMMISSION_REVERSED", "wallet", distributor.id, {
      commissionId: entry.id,
      reference: cleanRef,
      reversedAmount: deductAmount,
      reason,
      balanceAfter,
    })
  }

  return entry
}

export function transferDistributorFunds({
  db,
  ensureWallet,
  distributor,
  retailer,
  amount,
  note = "",
  audit,
}) {
  if (!db || !ensureWallet || !distributor || !retailer) {
    const err = new Error("Distributor and target retailer are required.")
    err.status = 400
    throw err
  }
  ensureDistributorCollections(db)

  if (distributor.role !== "distributor" || distributor.status !== "active") {
    const err = new Error("Active distributor account required.")
    err.status = 403
    throw err
  }
  if (!isDistributorActivated(db, distributor)) {
    const err = new Error("Complete your distributor ID activation before transferring funds.")
    err.status = 403
    throw err
  }
  if (retailer.role !== "retailer" || retailer.distributorId !== distributor.id) {
    const err = new Error("You can only transfer balance to retailers mapped under your distributor network.")
    err.status = 403
    throw err
  }
  if (retailer.status !== "active") {
    const err = new Error("Cannot transfer funds to a suspended retailer account.")
    err.status = 400
    throw err
  }

  const numAmount = Number(amount)
  if (!Number.isFinite(numAmount) || numAmount < 1) {
    const err = new Error("Transfer amount must be at least ₹1.")
    err.status = 400
    throw err
  }
  const transferAmount = Number(numAmount.toFixed(2))

  // Strict prepaid / one-way guard: Debit is strictly from Distributor to Retailer only
  // after verifying sufficient distributor balance (no negative/udhaar balance allowed).
  const distWallet = ensureWallet(distributor.id)
  if (Number(distWallet.balance || 0) < transferAmount) {
    const err = new Error(
      `Insufficient wallet balance. Available: ₹${Number(distWallet.balance || 0).toFixed(2)}, Required: ₹${transferAmount.toFixed(2)}`,
    )
    err.status = 400
    throw err
  }

  const retWallet = ensureWallet(retailer.id)
  const distBefore = Number(distWallet.balance || 0)
  const distAfter = Number((distBefore - transferAmount).toFixed(2))
  const retBefore = Number(retWallet.balance || 0)
  const retAfter = Number((retBefore + transferAmount).toFixed(2))

  const tsMs = Date.now()
  const timestamp = new Date(tsMs).toISOString()

  distWallet.balance = distAfter
  distWallet.updatedAt = timestamp
  retWallet.balance = retAfter
  retWallet.updatedAt = timestamp

  const transferId = createId("DTR")
  const cleanNote = String(note || "").trim()
  const transferRecord = {
    id: transferId,
    distributorId: distributor.id,
    distributorName: distributor.name || distributor.username,
    retailerId: retailer.id,
    retailerName: retailer.name || retailer.username,
    retailerMobile: retailer.mobile || "",
    amount: transferAmount,
    note: cleanNote,
    direction: "distributor_to_retailer",
    status: "success",
    createdAt: timestamp,
  }
  db.distributorTransfers.unshift(transferRecord)

  db.walletLedger.unshift({
    id: createId("WL"),
    userId: distributor.id,
    type: "debit",
    amount: transferAmount,
    reference: transferId,
    description: `Fund transfer to retailer ${retailer.name || retailer.username}${cleanNote ? ` (${cleanNote})` : ""}`,
    status: "success",
    createdAt: timestamp,
    balanceBefore: distBefore,
    balanceAfter: distAfter,
  })

  db.walletLedger.unshift({
    id: createId("WL"),
    userId: retailer.id,
    type: "credit",
    amount: transferAmount,
    reference: transferId,
    description: `Funds received from Distributor ${distributor.name || distributor.username}${cleanNote ? ` (${cleanNote})` : ""}`,
    status: "success",
    createdAt: timestamp,
    balanceBefore: retBefore,
    balanceAfter: retAfter,
  })

  if (typeof audit === "function") {
    audit(db, distributor, "DISTRIBUTOR_WALLET_TRANSFER", "wallet", transferId, {
      distributorId: distributor.id,
      retailerId: retailer.id,
      amount: transferAmount,
      distributorBalanceAfter: distAfter,
      retailerBalanceAfter: retAfter,
    })
  }

  // Automatically deduct pending Retailer ID creation fee from Retailer's own wallet once funded
  settlePendingRetailerIdFee({ db, ensureWallet, user: retailer, audit })

  return {
    transfer: transferRecord,
    distributorWallet: distWallet,
    retailerWallet: ensureWallet(retailer.id),
  }
}

/**
 * Deducts a pending Retailer ID creation fee from the retailer's own wallet
 * (never from the distributor's wallet) once the retailer has sufficient balance.
 */
export function settlePendingRetailerIdFee({ db, ensureWallet, user, audit }) {
  if (!db || !ensureWallet || !user || user.role !== "retailer") {
    return { settled: false, amount: 0 }
  }
  if (user.retailerFeeStatus !== "pending") {
    return { settled: false, amount: 0 }
  }

  const fee = Number(user.retailerFeeAmount ?? 0)
  if (!Number.isFinite(fee) || fee <= 0) {
    user.retailerFeeStatus = "paid"
    user.updatedAt = now()
    return { settled: false, amount: 0 }
  }

  const wallet = ensureWallet(user.id)
  const balanceBefore = Number(wallet.balance || 0)
  if (balanceBefore < fee) {
    return { settled: false, amount: 0, required: fee, balance: balanceBefore }
  }

  const balanceAfter = Number((balanceBefore - fee).toFixed(2))
  const timestamp = new Date(Date.now() + 1).toISOString()
  wallet.balance = balanceAfter
  wallet.updatedAt = timestamp

  user.retailerFeeStatus = "paid"
  user.retailerFeePaidAt = timestamp
  user.updatedAt = timestamp

  if (!Array.isArray(db.walletLedger)) db.walletLedger = []
  db.walletLedger.unshift({
    id: createId("WL"),
    userId: user.id,
    type: "debit",
    amount: fee,
    reference: `RFEE-${user.id}`,
    description: `Retailer ID charge deducted (₹${fee.toFixed(2)})`,
    status: "success",
    createdAt: timestamp,
    balanceBefore,
    balanceAfter,
  })

  if (typeof audit === "function") {
    audit(
      db,
      { id: user.id, name: user.name || user.username || "Retailer" },
      "RETAILER_ID_FEE_SETTLED",
      "wallet",
      user.id,
      {
        amount: fee,
        balanceBefore,
        balanceAfter,
      },
    )
  }

  return { settled: true, amount: fee, wallet }
}

