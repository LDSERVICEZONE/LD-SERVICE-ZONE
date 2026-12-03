import { parseJson } from "../lib/http.js"
import { createId, now } from "../lib/ids.js"
import {
  hashPassword,
  isEmail,
  normalizeIndianMobile,
  sanitizeUser,
} from "../lib/security.js"
import {
  ensureDistributorCollections,
  findDistributorByCode,
  getDistributorSettings,
  getEffectiveDistributorRate,
  isDistributorActivated,
  transferDistributorFunds,
} from "../services/distributorService.js"

export async function handleDistributorRoutes(context) {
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
  } = context

  const respond = (status, payload) => {
    send(res, status, payload)
    return true
  }

  // Public registration helper: exposes public ID fees and optional referral verification
  if (pathName === "/api/public/distributor-config" && req.method === "GET") {
    const settings = getDistributorSettings(db)
    const ref = url?.searchParams?.get("ref") || ""
    const referrer = ref ? findDistributorByCode(db, ref) : null
    return respond(200, {
      ok: true,
      distributorSignupFee: settings.distributorSignupFee,
      retailerCreationFee: settings.retailerCreationFee,
      defaultServiceCommissionRate: settings.defaultServiceCommissionRate,
      referrer: referrer
        ? {
            id: referrer.id,
            name: referrer.name,
            businessName: referrer.businessName || referrer.name,
            referralCode: referrer.referralCode || referrer.username || referrer.id,
          }
        : null,
    })
  }

  if (!pathName.startsWith("/api/distributor")) return false

  const auth = requireAuth(req, res, db, "distributor")
  if (!auth) return true

  const distributor = auth.user
  ensureDistributorCollections(db)

  const settings = getDistributorSettings(db)
  const effectiveRate = getEffectiveDistributorRate(db, distributor, "service")
  const activated = isDistributorActivated(db, distributor)

  // GET /api/distributor/summary
  if (pathName === "/api/distributor/summary" && req.method === "GET") {
    const downline = (db.users || []).filter(
      (u) => u.role === "retailer" && u.distributorId === distributor.id,
    )
    const commissions = (db.distributorCommissionLedger || []).filter(
      (entry) => entry.distributorId === distributor.id,
    )
    const transfers = (db.distributorTransfers || []).filter(
      (entry) => entry.distributorId === distributor.id,
    )
    const todayPrefix = new Date().toISOString().slice(0, 10)
    const creditedCommissions = commissions.filter((c) => c.status !== "reversed")
    const todayCommission = creditedCommissions
      .filter((c) => String(c.createdAt || "").startsWith(todayPrefix))
      .reduce((sum, c) => sum + Number(c.commissionAmount || 0), 0)
    const totalCommission = creditedCommissions.reduce(
      (sum, c) => sum + Number(c.commissionAmount || 0),
      0,
    )
    const totalTeamVolume = creditedCommissions.reduce(
      (sum, c) => sum + Number(c.transactionAmount || 0),
      0,
    )
    const totalTransferred = transfers.reduce(
      (sum, t) => sum + Number(t.amount || 0),
      0,
    )

    return respond(200, {
      ok: true,
      profile: {
        ...sanitizeUser(distributor),
        referralCode: distributor.referralCode || distributor.username || distributor.id,
        activated,
        distributorFeeStatus:
          settings.distributorSignupFee <= 0
            ? "paid"
            : distributor.distributorFeeStatus || "pending",
        effectiveCommissionRate: effectiveRate,
      },
      wallet: ensureWallet(distributor.id),
      settings,
      merchantVpa:
        process.env.ALLAPI_MERCHANT_VPA ||
        process.env.PAYTM_UPI_VPA ||
        process.env.MERCHANT_UPI_VPA ||
        "BHARATPE.8Q0A0L4F5K89444@fbpe",
      stats: {
        totalRetailers: downline.length,
        activeRetailers: downline.filter((r) => r.status === "active").length,
        verifiedRetailers: downline.filter((r) => r.kycStatus === "verified").length,
        todayCommission: Number(todayCommission.toFixed(2)),
        totalCommission: Number(totalCommission.toFixed(2)),
        totalTeamVolume: Number(totalTeamVolume.toFixed(2)),
        totalTransferredToRetailers: Number(totalTransferred.toFixed(2)),
      },
      recentCommissions: commissions.slice(0, 50),
      recentTransfers: transfers.slice(0, 50),
    })
  }

  // GET /api/distributor/retailers
  if (pathName === "/api/distributor/retailers" && req.method === "GET") {
    const downline = (db.users || []).filter(
      (u) => u.role === "retailer" && u.distributorId === distributor.id,
    )
    const commByRetailer = new Map()
    const volumeByRetailer = new Map()
    for (const entry of db.distributorCommissionLedger || []) {
      if (entry.distributorId !== distributor.id || entry.status === "reversed") continue
      commByRetailer.set(
        entry.retailerId,
        Number(((commByRetailer.get(entry.retailerId) || 0) + Number(entry.commissionAmount || 0)).toFixed(2)),
      )
      volumeByRetailer.set(
        entry.retailerId,
        Number(((volumeByRetailer.get(entry.retailerId) || 0) + Number(entry.transactionAmount || 0)).toFixed(2)),
      )
    }

    const retailers = downline
      .slice()
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
      .map((u) => ({
        ...sanitizeUser(u),
        walletBalance: Number(ensureWallet(u.id).balance || 0),
        totalVolume: volumeByRetailer.get(u.id) || 0,
        commissionEarned: commByRetailer.get(u.id) || 0,
      }))

    return respond(200, { ok: true, retailers, settings })
  }

  // POST /api/distributor/retailers - Create a mapped retailer under this distributor
  if (pathName === "/api/distributor/retailers" && req.method === "POST") {
    if (!activated) {
      return respond(403, {
        error: `Activate your distributor account (₹${settings.distributorSignupFee} ID fee) before onboarding retailers.`,
      })
    }

    const input = await parseJson(req)
    const name = String(input.name || "").trim()
    const email = String(input.email || "").trim().toLowerCase()
    const mobile = normalizeIndianMobile(input.mobile)
    const businessName =
      String(input.businessName || "").trim() || `${name} Digital Services`
    const aadhaar = String(input.aadhaar || input.aadhaarNumber || "").replace(/\D/g, "")
    const pan = String(input.pan || input.panNumber || "").trim().toUpperCase()
    const city = String(input.city || "Bhubaneswar").trim()
    const state = String(input.state || "Odisha").trim()
    const pincode = String(input.pincode || "751001").trim()
    const initialBalance = Number(input.initialBalance || 0)

    if (!name) return respond(400, { error: "Retailer full name is required." })
    if (!email || !isEmail(email)) return respond(400, { error: "Valid email address is required." })
    if (!mobile) return respond(400, { error: "Valid 10-digit Indian mobile number is required." })
    if (!Number.isFinite(initialBalance) || initialBalance < 0) {
      return respond(400, { error: "Initial wallet balance cannot be negative." })
    }

    if (db.users.some((u) => String(u.email || "").toLowerCase() === email)) {
      return respond(409, { error: "An account with this email already exists." })
    }
    if (db.users.some((u) => normalizeIndianMobile(u.mobile) === mobile)) {
      return respond(409, { error: "An account with this mobile number already exists." })
    }

    const plainPassword =
      String(input.password || "").trim() || `Retailer@${mobile.slice(-4)}`
    if (plainPassword.length < 6) {
      return respond(400, { error: "Password must be at least 6 characters." })
    }

    const creationFee = settings.deductRetailerFeeFromDistributor
      ? Number(settings.retailerCreationFee || 0)
      : 0
    const totalRequired = Number((creationFee + initialBalance).toFixed(2))
    const distWallet = ensureWallet(distributor.id)

    if (totalRequired > 0 && Number(distWallet.balance || 0) < totalRequired) {
      return respond(400, {
        error: `Insufficient wallet balance. Required: ₹${totalRequired.toFixed(2)} (Creation Fee ₹${creationFee.toFixed(2)}${initialBalance > 0 ? ` + Transfer ₹${initialBalance.toFixed(2)}` : ""}), Available: ₹${Number(distWallet.balance || 0).toFixed(2)}`,
        required: totalRequired,
        balance: Number(distWallet.balance || 0),
      })
    }

    const hasValidKycFields =
      aadhaar.length === 12 && (!pan || /^[A-Z]{5}\d{4}[A-Z]$/.test(pan))

    const newRetailer = {
      id: createId("USR"),
      username:
        (email.split("@")[0] || "retailer")
          .toLowerCase()
          .replace(/[^a-z0-9_]/g, "") + Math.floor(100 + Math.random() * 900),
      supabaseUserId: "",
      name,
      businessName,
      email,
      mobile,
      aadhaarNumber: aadhaar || "",
      panNumber: pan || "",
      city,
      state,
      pincode,
      role: "retailer",
      distributorId: distributor.id,
      createdByDistributorId: distributor.id,
      retailerFeeAmount: Number(settings.retailerCreationFee || 0),
      retailerFeeStatus:
        creationFee > 0 || settings.retailerCreationFee <= 0 ? "paid" : "pending",
      status: "active",
      kycStatus: hasValidKycFields ? "verified" : "pending",
      emailVerifiedAt: now(),
      mobileVerifiedAt: now(),
      passwordHash: hashPassword(plainPassword),
      createdAt: now(),
      updatedAt: now(),
    }

    db.users.push(newRetailer)
    ensureWallet(newRetailer.id)

    if (creationFee > 0) {
      const distBefore = Number(distWallet.balance || 0)
      const distAfter = Number((distBefore - creationFee).toFixed(2))
      const feeTs = new Date(Date.now()).toISOString()
      distWallet.balance = distAfter
      distWallet.updatedAt = feeTs
      db.walletLedger.unshift({
        id: createId("WL"),
        userId: distributor.id,
        type: "debit",
        amount: creationFee,
        reference: `RFEE-${newRetailer.id}`,
        description: `Retailer ID creation fee (₹${creationFee}) - ${name}`,
        status: "success",
        createdAt: feeTs,
        balanceBefore: distBefore,
        balanceAfter: distAfter,
      })
    }

    let transferResult = null
    if (initialBalance > 0) {
      // Slightly advance timestamp if creationFee also wrote to distributor ledger in same ms
      if (creationFee > 0) {
        await new Promise((resolve) => setTimeout(resolve, 2))
      }
      transferResult = transferDistributorFunds({
        db,
        ensureWallet,
        distributor,
        retailer: newRetailer,
        amount: initialBalance,
        note: "Initial onboarding transfer",
        audit,
      })
    }

    if (hasValidKycFields) {
      if (!Array.isArray(db.kycRecords)) db.kycRecords = []
      db.kycRecords.push({
        userId: newRetailer.id,
        aadhaarNumber: aadhaar,
        panNumber: pan || "",
        fullName: name,
        city,
        state,
        pincode,
        status: "verified",
        verifiedAt: now(),
        verifiedBy: distributor.email || distributor.id,
      })
    }

    if (audit) {
      audit(db, distributor, "DISTRIBUTOR_RETAILER_CREATED", "user", newRetailer.id, {
        retailerId: newRetailer.id,
        email,
        mobile,
        creationFeeDeducted: creationFee,
        initialBalance,
        distributorBalanceAfter: distWallet.balance,
      })
    }
    if (saveDb) await saveDb(db)

    return respond(201, {
      ok: true,
      message: "Retailer created and mapped to your network successfully.",
      user: sanitizeUser(newRetailer),
      creationFeeDeducted: creationFee,
      distributorWallet: distWallet,
      transfer: transferResult?.transfer || null,
      credentials: {
        username: newRetailer.username,
        name,
        businessName,
        email,
        mobile,
        password: plainPassword,
        initialBalance,
      },
    })
  }

  // POST /api/distributor/transfer - One-way credit transfer (Distributor -> Mapped Retailer)
  if (pathName === "/api/distributor/transfer" && req.method === "POST") {
    const input = await parseJson(req)
    if (
      input?.type &&
      String(input.type).toLowerCase() !== "credit" &&
      String(input.type).toLowerCase() !== "transfer"
    ) {
      return respond(400, {
        error:
          "Distributor wallet transfers are strictly one-way (Distributor to Retailer). Debiting retailer wallets is not permitted.",
      })
    }

    const retailerId = String(input.retailerId || input.userId || "").trim()
    const retailer = (db.users || []).find((u) => u.id === retailerId)
    if (!retailer) {
      return respond(404, { error: "Target retailer not found." })
    }

    const result = transferDistributorFunds({
      db,
      ensureWallet,
      distributor,
      retailer,
      amount: input.amount,
      note: input.note,
      audit,
    })

    if (saveDb) await saveDb(db)

    return respond(200, {
      ok: true,
      message: `₹${result.transfer.amount.toFixed(2)} transferred to ${retailer.name || retailer.username} successfully.`,
      transfer: result.transfer,
      wallet: result.distributorWallet,
    })
  }

  // GET /api/distributor/commissions
  if (pathName === "/api/distributor/commissions" && req.method === "GET") {
    const rows = (db.distributorCommissionLedger || [])
      .filter((c) => c.distributorId === distributor.id)
      .slice()
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))

    const totalEarned = rows
      .filter((c) => c.status !== "reversed")
      .reduce((sum, c) => sum + Number(c.commissionAmount || 0), 0)

    return respond(200, {
      ok: true,
      effectiveCommissionRate: effectiveRate,
      totalEarned: Number(totalEarned.toFixed(2)),
      rows,
    })
  }

  // POST /api/distributor/activate-id - Pay ₹199 fee from wallet or submit UPI UTR for activation
  if (pathName === "/api/distributor/activate-id" && req.method === "POST") {
    if (settings.distributorSignupFee <= 0 || distributor.distributorFeeStatus === "paid") {
      distributor.distributorFeeStatus = "paid"
      return respond(200, {
        ok: true,
        alreadyActivated: true,
        message: "Your distributor ID is already active.",
        user: sanitizeUser(distributor),
      })
    }

    const input = await parseJson(req)
    const mode = String(input.mode || "wallet").trim().toLowerCase()
    const feeAmount = Number(settings.distributorSignupFee)

    if (mode === "wallet") {
      const distWallet = ensureWallet(distributor.id)
      if (Number(distWallet.balance || 0) < feeAmount) {
        return respond(400, {
          error: `Insufficient wallet balance to pay ₹${feeAmount.toFixed(2)} ID activation fee. Current balance: ₹${Number(distWallet.balance || 0).toFixed(2)}.`,
          required: feeAmount,
          balance: Number(distWallet.balance || 0),
        })
      }

      const balanceBefore = Number(distWallet.balance || 0)
      const balanceAfter = Number((balanceBefore - feeAmount).toFixed(2))
      distWallet.balance = balanceAfter
      distWallet.updatedAt = now()

      db.walletLedger.unshift({
        id: createId("WL"),
        userId: distributor.id,
        type: "debit",
        amount: feeAmount,
        reference: `DISTACT-${distributor.id}`,
        description: `Distributor ID Activation Fee (₹${feeAmount.toFixed(2)})`,
        status: "success",
        createdAt: now(),
        balanceBefore,
        balanceAfter,
      })

      distributor.distributorFeeStatus = "paid"
      distributor.distributorFeePaidAt = now()
      distributor.distributorFeeMode = "wallet"
      distributor.updatedAt = now()

      if (audit) {
        audit(db, distributor, "DISTRIBUTOR_ID_ACTIVATED", "user", distributor.id, {
          amount: feeAmount,
          mode: "wallet",
          balanceAfter,
        })
      }
      if (saveDb) await saveDb(db)

      return respond(200, {
        ok: true,
        activated: true,
        message: `Distributor ID activated! ₹${feeAmount.toFixed(2)} paid from wallet.`,
        wallet: distWallet,
        user: sanitizeUser(distributor),
      })
    }

    if (mode === "upi_utr") {
      const cleanUtr = String(input.utrNumber || "").trim()
      if (cleanUtr.length < 6) {
        return respond(400, {
          error: "Enter a valid UPI UTR / transaction reference number (at least 6 characters).",
        })
      }
      const duplicateUtr =
        (db.users || []).some(
          (u) => u.id !== distributor.id && u.distributorActivationUtr === cleanUtr,
        ) ||
        (db.payments || []).some(
          (p) => p.utrNumber === cleanUtr || p.submittedUtr === cleanUtr,
        )
      if (duplicateUtr) {
        return respond(409, {
          error: "This UTR number has already been submitted. Contact support if needed.",
        })
      }

      distributor.distributorActivationUtr = cleanUtr
      distributor.distributorActivationSubmittedAt = now()
      distributor.distributorFeeMode = "upi_utr"
      distributor.updatedAt = now()

      if (audit) {
        audit(db, distributor, "DISTRIBUTOR_ACTIVATION_UTR_SUBMITTED", "user", distributor.id, {
          amount: feeAmount,
          utrNumber: cleanUtr,
        })
      }
      if (saveDb) await saveDb(db)

      return respond(200, {
        ok: true,
        activated: false,
        submittedUtr: cleanUtr,
        message: "Activation UTR submitted! Super Admin will verify and activate your distributor ID shortly.",
        user: sanitizeUser(distributor),
      })
    }

    return respond(400, { error: "Unsupported activation mode. Use 'wallet' or 'upi_utr'." })
  }

  return false
}
