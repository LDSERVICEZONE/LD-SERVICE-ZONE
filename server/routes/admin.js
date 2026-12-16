import { parseJson } from "../lib/http.js"
import { createId, now } from "../lib/ids.js"
import {
  hashPassword,
  isEmail,
  normalizeIndianMobile,
  sanitizeUser,
} from "../lib/security.js"
import {
  createAllApiClient,
  markAllApiOrderPaid,
  reconcilePendingAllApiPayments,
} from "../services/allapiProvider.js"
import { createPaytmClient } from "../services/paytmProvider.js"
import {
  ensureDistributorCollections,
  getDistributorSettings,
  getEffectiveDistributorRate,
  settlePendingRetailerIdFee,
} from "../services/distributorService.js"

export async function handleAdminRoutes(context) {
  const { req, res, pathName, url, db, send, saveDb, audit, requireAuth, ensureWallet, syncPayment, provider, config } = context

  const respond = (status, payload) => {
    send(res, status, payload)
    return true
  }

  // GET /api/announcement (Public / Retailer accessible live ticker)
  if (pathName === "/api/announcement" && req.method === "GET") {
    const defaultAnnouncement = {
      text: "Welcome to LD Service Zone! All services (UTI PAN, BBPS, Recharge) are running smoothly. Fast turnaround & instant support.",
      tone: "success",
      active: true,
      speed: "normal",
    }
    return respond(200, { ok: true, announcement: db.announcement || defaultAnnouncement })
  }

  if (!pathName.startsWith("/api/admin/")) return false

  const auth = requireAuth(req, res, db, "admin")
  if (!auth) return true

  const isSuperAdmin =
    auth.user.role === "admin" &&
    (auth.user.adminRole === "super_admin" || !auth.user.adminRole)

  // POST /api/admin/announcement
  if (pathName === "/api/admin/announcement" && req.method === "POST") {
    if (!isSuperAdmin) {
      return respond(403, { error: "Only Super Admin can update the global announcement." })
    }
    const input = await parseJson(req)
    const text = String(input?.text || "").trim()
    const tone = ["info", "success", "warning", "critical"].includes(input?.tone) ? input.tone : "info"
    const active = input?.active !== undefined ? Boolean(input.active) : true
    const speed = ["slow", "normal", "fast"].includes(input?.speed) ? input.speed : "normal"

    if (!text) {
      return respond(400, { error: "Announcement text is required." })
    }

    db.announcement = {
      text,
      tone,
      active,
      speed,
      updatedAt: now(),
      updatedBy: auth.user.email || "admin",
    }

    if (audit) {
      audit(db, auth.user, "ANNOUNCEMENT_UPDATED", "settings", "announcement", {
        tone,
        active,
      })
    }
    if (saveDb) await saveDb(db)

    return respond(200, {
      ok: true,
      message: "Announcement ticker updated successfully.",
      announcement: db.announcement,
    })
  }

  if (pathName === "/api/admin/distributor-settings" && req.method === "GET") {
    ensureDistributorCollections(db)
    return respond(200, {
      ok: true,
      settings: getDistributorSettings(db),
    })
  }

  if (pathName === "/api/admin/distributor-settings" && req.method === "POST") {
    if (!isSuperAdmin) {
      return respond(403, {
        error: "Only Super Admin is authorized to update distributor commission & fee settings.",
      })
    }
    ensureDistributorCollections(db)
    const input = await parseJson(req)
    const current = getDistributorSettings(db)

    const parseRate = (val, fallback) => {
      if (val === undefined || val === null || val === "") return fallback
      const n = Number(val)
      if (!Number.isFinite(n) || n < 0 || n > 50) return NaN
      return Number(n.toFixed(2))
    }
    const parseFee = (val, fallback) => {
      if (val === undefined || val === null || val === "") return fallback
      const n = Number(val)
      if (!Number.isFinite(n) || n < 0 || n > 100000) return NaN
      return Number(n.toFixed(2))
    }

    const serviceRate = parseRate(input?.defaultServiceCommissionRate, current.defaultServiceCommissionRate)
    const rechargeRate = parseRate(input?.rechargeCommissionRate, current.rechargeCommissionRate)
    const signupFee = parseFee(input?.distributorSignupFee, current.distributorSignupFee)
    const retailerFee = parseFee(input?.retailerCreationFee, current.retailerCreationFee)

    if (Number.isNaN(serviceRate) || Number.isNaN(rechargeRate)) {
      return respond(400, { error: "Commission rates must be between 0% and 50%." })
    }
    if (Number.isNaN(signupFee) || Number.isNaN(retailerFee)) {
      return respond(400, { error: "ID fees must be ₹0 or greater." })
    }

    db.distributorSettings = {
      defaultServiceCommissionRate: serviceRate,
      rechargeCommissionRate: rechargeRate,
      distributorSignupFee: signupFee,
      retailerCreationFee: retailerFee,
      deductRetailerFeeFromDistributor:
        input?.deductRetailerFeeFromDistributor !== undefined
          ? Boolean(input.deductRetailerFeeFromDistributor)
          : current.deductRetailerFeeFromDistributor,
      updatedAt: now(),
      updatedBy: auth.user.email || auth.user.id,
    }

    if (audit) {
      audit(db, auth.user, "DISTRIBUTOR_SETTINGS_UPDATED", "settings", "distributorSettings", db.distributorSettings)
    }
    if (saveDb) await saveDb(db)

    return respond(200, {
      ok: true,
      message: "Distributor settings updated successfully.",
      settings: getDistributorSettings(db),
    })
  }

  if (pathName === "/api/admin/commissions" && req.method === "GET") {
    ensureDistributorCollections(db)
    const rows = db.commissionLedger
      .slice()
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    const distributorRows = (db.distributorCommissionLedger || [])
      .slice()
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    return respond(200, {
      totalProviderCommission: rows.reduce(
        (total, row) => total + Number(row.providerCommission || 0),
        0,
      ),
      totalAdminCommission: rows.reduce(
        (total, row) => total + Number(row.adminCommission || 0),
        0,
      ),
      totalUserCommission: rows.reduce(
        (total, row) => total + Number(row.userCommission || 0),
        0,
      ),
      totalDistributorCommission: distributorRows
        .filter((r) => r.status !== "reversed")
        .reduce((total, row) => total + Number(row.commissionAmount || 0), 0),
      rows,
      distributorRows,
    })
  }

  if (pathName === "/api/admin/transactions" && req.method === "GET") {
    const rechargeTransactions = db.rechargeTransactions.map((row) => ({
      id: row.id,
      userId: row.userId,
      service: row.type === "DTH" ? "DTH Recharge" : "Mobile Recharge",
      customer: row.mobile,
      amount: row.amount,
      commission: row.adminCommission || 0,
      date: row.createdAt,
      status: row.status,
      operator: row.operator,
    }))
    const applications = db.applications.map((row) => ({
      id: row.applicationId,
      userId: row.userId,
      service: row.serviceName,
      customer: row.applicant?.name || row.applicant?.fullName || "",
      amount: row.customerPrice,
      commission: row.adminCommission || 0,
      date: row.createdAt,
      status: row.status,
      operator: "",
    }))
    return respond(200, {
      transactions: [...rechargeTransactions, ...applications].sort(
        (a, b) => new Date(b.date) - new Date(a.date),
      ),
    })
  }

  if (pathName === "/api/admin/stats" && req.method === "GET") {
    const allTransactions = [...db.applications, ...db.rechargeTransactions]
    const statusCounts = allTransactions.reduce((counts, row) => {
      counts[row.status] = (counts[row.status] || 0) + 1
      return counts
    }, {})
    const revenue = [
      ...db.applications.filter(
        (row) => row.paymentId && row.status !== "payment_pending",
      ),
      ...db.rechargeTransactions.filter((row) => row.status === "success"),
    ].reduce(
      (total, row) => total + Number(row.customerPrice || row.amount || 0),
      0,
    )
    return respond(200, {
      users: db.users.length,
      retailers: db.users.filter((user) => user.role === "retailer").length,
      distributors: db.users.filter((user) => user.role === "distributor").length,
      applications: db.applications.length,
      payments: db.payments.filter((payment) => payment.status === "paid")
        .length,
      pending:
        (statusCounts.submitted || 0) +
        (statusCounts.processing || 0) +
        (statusCounts.pending || 0),
      revenue,
      statusCounts,
    })
  }

  if (pathName === "/api/admin/users" && req.method === "GET") {
    ensureDistributorCollections(db)
    const usersById = new Map((db.users || []).map((u) => [u.id, u]))
    const retailerCountMap = new Map()
    for (const u of db.users || []) {
      if (u.role === "retailer" && u.distributorId) {
        retailerCountMap.set(u.distributorId, (retailerCountMap.get(u.distributorId) || 0) + 1)
      }
    }
    return respond(200, {
      distributorSettings: getDistributorSettings(db),
      users: db.users.map((user) => {
        const parentDist = user.distributorId ? usersById.get(user.distributorId) : null
        return {
          ...sanitizeUser(user),
          wallet: ensureWallet(user.id).balance,
          distributorName: parentDist ? parentDist.name || parentDist.businessName || parentDist.username : null,
          retailerCount: user.role === "distributor" ? retailerCountMap.get(user.id) || 0 : 0,
          effectiveCommissionRate:
            user.role === "distributor"
              ? getEffectiveDistributorRate(db, user, "service")
              : null,
        }
      }),
    })
  }

  if (pathName === "/api/admin/wallet/adjust" && req.method === "POST") {
    if (!isSuperAdmin) {
      return respond(403, {
        error: "Only Super Admin is authorized to adjust wallet balances.",
      })
    }
    const input = await parseJson(req)
    const { userId, type, amount, reason, note } = input || {}
    const targetUser = db.users.find((u) => u.id === userId)
    if (!targetUser) return respond(404, { error: "User not found" })
    const numAmount = Number(amount || 0)
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      return respond(400, { error: "Amount must be greater than zero" })
    }
    if (type !== "credit" && type !== "debit") {
      return respond(400, { error: "Adjustment type must be 'credit' or 'debit'" })
    }
    const wallet = ensureWallet(targetUser.id)
    if (type === "debit" && Number(wallet.balance) < numAmount) {
      return respond(400, {
        error: `Insufficient balance for debit. Current balance is ₹${Number(wallet.balance).toFixed(2)}`,
      })
    }

    if (type === "credit") {
      wallet.balance = Number((wallet.balance + numAmount).toFixed(2))
    } else {
      wallet.balance = Number((wallet.balance - numAmount).toFixed(2))
    }
    wallet.updatedAt = now()

    const adjRef = `ADJ-${Date.now()}`
    const ledgerEntry = {
      id: createId("WL"),
      userId: targetUser.id,
      type,
      amount: numAmount,
      reference: adjRef,
      description: `Admin adjustment: ${reason || (type === "credit" ? "Credit" : "Debit")}${note ? ` (${note})` : ""}`,
      status: "success",
      createdAt: now(),
      balanceAfter: wallet.balance,
    }
    db.walletLedger.unshift(ledgerEntry)

    if (audit) {
      audit(db, auth.user, "ADMIN_WALLET_ADJUST", "wallet", targetUser.id, {
        type,
        amount: numAmount,
        reason,
        balanceAfter: wallet.balance,
      })
    }
    if (type === "credit") {
      settlePendingRetailerIdFee({ db, ensureWallet, user: targetUser, audit })
    }
    if (saveDb) {
      await saveDb(db)
    }

    return respond(200, {
      ok: true,
      message: `Wallet ${type === "credit" ? "credited" : "debited"} successfully`,
      wallet,
      ledgerEntry,
    })
  }

  // GET /api/admin/wallet/topups - List all top-up attempts with user details
  if (pathName === "/api/admin/wallet/topups" && req.method === "GET") {
    const allapiClient = createAllApiClient()
    await reconcilePendingAllApiPayments({
      db,
      ensureWallet,
      allapiClient,
      audit,
      saveDb,
      syncPayment,
    }).catch(() => {})
    const usersMap = new Map((db.users || []).map((u) => [u.id, u]))
    const topups = (db.payments || [])
      .filter((p) => !p.applicationId)
      .slice(0, 100)
      .map((p) => {
        const u = usersMap.get(p.userId)
        return {
          id: p.paymentId,
          orderId: p.orderId,
          userId: p.userId,
          userName: u?.name || u?.username || "Retailer",
          userMobile: u?.mobile || "",
          userEmail: u?.email || "",
          userRole: u?.role || "retailer",
          amount: p.amount,
          receivedAmount: p.receivedAmount ?? null,
          status: p.status,
          mode: p.mode || "upi_qr",
          provider: p.provider || "upi_qr",
          submittedUtr: p.submittedUtr,
          submittedUtrAt: p.submittedUtrAt,
          utrNumber: p.utrNumber,
          customerVpa: p.customerVpa || null,
          paymentMode: p.paymentMode || null,
          gatewayPaymentId: p.gatewayPaymentId,
          gatewayError: p.gatewayError || null,
          adminApprovedBy: p.adminApprovedBy,
          adminNote: p.adminNote,
          createdAt: p.createdAt,
          paidAt: p.paidAt,
          expiresAt: p.expiresAt,
        }
      })
    return respond(200, { ok: true, topups })
  }

  // POST /api/admin/wallet/approve-topup - Super Admin manual 1-click approval
  if (pathName === "/api/admin/wallet/approve-topup" && req.method === "POST") {
    if (!isSuperAdmin) {
      return respond(403, {
        error: "Only Super Admin is authorized to manually approve top-ups.",
      })
    }
    const input = await parseJson(req)
    const { orderId, utrNumber, note } = input || {}
    if (!orderId) return respond(400, { error: "orderId is required" })

    const payment = (db.payments || []).find((p) => p.orderId === orderId)
    if (!payment) return respond(404, { error: "Payment order not found" })

    if (payment.status === "paid") {
      return respond(400, { error: "Payment is already marked as paid and credited." })
    }

    const targetUser = (db.users || []).find((u) => u.id === payment.userId)
    if (!targetUser) return respond(404, { error: "Target retailer not found" })

    payment.status = "paid"
    payment.paidAt = now()
    payment.gatewayPaymentId =
      utrNumber || payment.submittedUtr || `ADMIN-APPROVAL-${Date.now()}`
    payment.utrNumber = utrNumber || payment.submittedUtr || payment.utrNumber
    payment.adminApprovedBy = auth.user.id
    payment.adminNote = note || "Manually verified & approved by Super Admin"

    const wallet = ensureWallet(targetUser.id)
    wallet.balance = Number((wallet.balance + Number(payment.amount)).toFixed(2))
    wallet.updatedAt = now()

    const adjRef = payment.paymentId || `ADJ-${Date.now()}`
    const ledgerEntry = {
      id: createId("WL"),
      userId: targetUser.id,
      type: "credit",
      amount: Number(payment.amount),
      reference: adjRef,
      description: `Admin Top-Up Approval (${payment.orderId.slice(-6)})${payment.utrNumber ? ` - UTR: ${payment.utrNumber}` : ""}`,
      status: "success",
      createdAt: now(),
      balanceAfter: wallet.balance,
    }
    db.walletLedger.unshift(ledgerEntry)

    if (audit) {
      audit(db, auth.user, "ADMIN_TOPUP_APPROVE", "wallet", targetUser.id, {
        amount: payment.amount,
        orderId: payment.orderId,
        utrNumber: payment.utrNumber,
        balanceAfter: wallet.balance,
      })
    }
    settlePendingRetailerIdFee({ db, ensureWallet, user: targetUser, audit })
    if (saveDb) await saveDb(db)
    if (syncPayment) syncPayment(payment)

    return respond(200, {
      ok: true,
      message: `Top-up approved! ₹${payment.amount} credited to ${targetUser.name || "retailer"}'s wallet.`,
      payment,
      wallet,
    })
  }

  // POST /api/admin/wallet/check-gateway - Admin live gateway check
  if (pathName === "/api/admin/wallet/check-gateway" && req.method === "POST") {
    const input = await parseJson(req)
    const { orderId } = input || {}
    if (!orderId) return respond(400, { error: "orderId is required" })

    const payment = (db.payments || []).find((p) => p.orderId === orderId)
    if (!payment) return respond(404, { error: "Payment order not found" })

    const allapiClient = createAllApiClient()
    if (!allapiClient.isConfigured) {
      return respond(400, { error: "Payment gateway is not configured for automatic checks" })
    }

    try {
      const outcome = await markAllApiOrderPaid({
        db,
        orderId,
        ensureWallet,
        allapiClient,
        audit,
        saveDb,
        syncPayment,
        actorName: auth.user.name || "Admin Gateway Check",
      })
      if (outcome.status === "paid") {
        return respond(200, {
          ok: true,
          status: "paid",
          message: `Gateway confirmed! ₹${payment.amount} credited to partner wallet.`,
        })
      }
      if (outcome.status === "amount_mismatch") {
        return respond(400, {
          error: "Payment received but amount does not match the order. Hold for manual review.",
          status: "amount_mismatch",
          receivedAmount: payment.receivedAmount,
          expectedAmount: payment.amount,
        })
      }

      return respond(200, {
        ok: true,
        status: outcome.status,
        message: outcome.gatewayMessage || `Gateway status: ${outcome.state || "Pending"}`,
      })
    } catch (err) {
      return respond(502, { error: err.message || "Failed to query gateway" })
    }
  }

  if (pathName === "/api/admin/staff" && req.method === "POST") {
    if (!isSuperAdmin) {
      return respond(403, {
        error: "Only Super Admin is authorized to create staff accounts.",
      })
    }
    const input = await parseJson(req)
    const name = String(input.name || "").trim()
    const email = String(input.email || "").trim().toLowerCase()
    const mobile = normalizeIndianMobile(input.mobile)
    const password = String(input.password || "")
    const adminRole = String(input.adminRole || "support_staff").trim()

    if (!name || !email || password.length < 8) {
      return respond(400, {
        error: "Name, valid email, and an 8+ character password are required.",
      })
    }
    if (
      !["super_admin", "verification_agent", "support_staff"].includes(
        adminRole,
      )
    ) {
      return respond(400, {
        error: "Role must be super_admin, verification_agent, or support_staff.",
      })
    }
    if (db.users.some((u) => String(u.email || "").toLowerCase() === email)) {
      return respond(409, { error: "An account with this email already exists." })
    }

    const defaultUsername =
      adminRole === "verification_agent"
        ? `verifier${Math.floor(100 + Math.random() * 900)}`
        : adminRole === "support_staff"
          ? `support${Math.floor(100 + Math.random() * 900)}`
          : `admin${Math.floor(100 + Math.random() * 900)}`

    const newStaff = {
      id: createId("USR"),
      username: String(input.username || defaultUsername).trim().toLowerCase(),
      supabaseUserId: "",
      name,
      businessName: "LD SERVICE ZONE Staff",
      email,
      mobile: mobile || "",
      role: "admin",
      adminRole,
      status: "active",
      kycStatus: "verified",
      passwordHash: hashPassword(password),
      createdAt: now(),
    }
    db.users.push(newStaff)
    ensureWallet(newStaff.id)

    if (audit) {
      audit(db, auth.user, "ADMIN_STAFF_CREATED", "user", newStaff.id, {
        adminRole,
        email,
      })
    }
    if (saveDb) await saveDb(db)

    return respond(201, {
      ok: true,
      message: "Staff member created successfully.",
      user: sanitizeUser(newStaff),
    })
  }

  if (
    /^\/api\/admin\/users\/[^/]+\/role$/.test(pathName) &&
    req.method === "PATCH"
  ) {
    if (!isSuperAdmin) {
      return respond(403, {
        error: "Only Super Admin is authorized to modify user roles.",
      })
    }
    const targetUserId = pathName.split("/")[4]
    const targetUser = db.users.find((u) => u.id === targetUserId)
    if (!targetUser) return respond(404, { error: "User not found." })

    const input = await parseJson(req)
    const newRole = input.role ? String(input.role).trim() : targetUser.role
    const newAdminRole = input.adminRole
      ? String(input.adminRole).trim()
      : targetUser.adminRole

    if (!["retailer", "distributor", "admin"].includes(newRole)) {
      return respond(400, { error: "Role must be 'retailer', 'distributor', or 'admin'." })
    }
    if (
      newRole === "admin" &&
      newAdminRole &&
      !["super_admin", "verification_agent", "support_staff"].includes(
        newAdminRole,
      )
    ) {
      return respond(400, {
        error:
          "adminRole must be super_admin, verification_agent, or support_staff.",
      })
    }

    if (
      targetUser.role === "admin" &&
      (targetUser.adminRole === "super_admin" || !targetUser.adminRole) &&
      (newRole !== "admin" || newAdminRole !== "super_admin")
    ) {
      const superAdminCount = db.users.filter(
        (u) =>
          u.role === "admin" &&
          (u.adminRole === "super_admin" || !u.adminRole) &&
          u.status === "active" &&
          u.id !== targetUserId,
      ).length
      if (superAdminCount < 1) {
        return respond(400, {
          error: "Cannot demote the only active Super Admin account.",
        })
      }
    }

    const previousRole = targetUser.role
    const previousAdminRole = targetUser.adminRole

    targetUser.role = newRole
    if (newRole === "admin") {
      targetUser.adminRole = newAdminRole || "support_staff"
    } else {
      delete targetUser.adminRole
    }
    if (newRole === "distributor") {
      targetUser.referralCode = targetUser.referralCode || targetUser.username || targetUser.id
      targetUser.distributorFeeStatus = "paid"
      delete targetUser.distributorId
    }
    targetUser.updatedAt = now()

    if (audit) {
      audit(db, auth.user, "USER_ROLE_UPDATED", "user", targetUser.id, {
        previousRole,
        previousAdminRole,
        newRole: targetUser.role,
        newAdminRole: targetUser.adminRole,
      })
    }
    if (saveDb) await saveDb(db)

    return respond(200, {
      ok: true,
      message: "User role authorized and updated successfully.",
      user: sanitizeUser(targetUser),
    })
  }

  // PATCH /api/admin/users/:userId/distributor - Configure distributor commission, fee status, or assign parent distributor
  if (/^\/api\/admin\/users\/[^/]+\/distributor$/.test(pathName) && req.method === "PATCH") {
    if (!isSuperAdmin) {
      return respond(403, {
        error: "Only Super Admin is authorized to modify distributor assignments or commission rates.",
      })
    }
    ensureDistributorCollections(db)
    const targetUserId = pathName.split("/")[4]
    const targetUser = db.users.find((u) => u.id === targetUserId)
    if (!targetUser) return respond(404, { error: "User not found." })

    const input = await parseJson(req)
    if (targetUser.role === "distributor") {
      if (input.distributorCommissionRate !== undefined) {
        if (input.distributorCommissionRate === null || input.distributorCommissionRate === "") {
          delete targetUser.distributorCommissionRate
        } else {
          const rate = Number(input.distributorCommissionRate)
          if (!Number.isFinite(rate) || rate < 0 || rate > 50) {
            return respond(400, { error: "Commission rate must be between 0% and 50%." })
          }
          targetUser.distributorCommissionRate = Number(rate.toFixed(2))
        }
      }
      if (input.distributorFeeStatus !== undefined) {
        if (!["paid", "pending"].includes(input.distributorFeeStatus)) {
          return respond(400, { error: "Fee status must be 'paid' or 'pending'." })
        }
        targetUser.distributorFeeStatus = input.distributorFeeStatus
        if (input.distributorFeeStatus === "paid") {
          targetUser.distributorFeePaidAt = now()
          targetUser.distributorFeeMode = targetUser.distributorFeeMode || "admin_approved"
        }
      }
      targetUser.referralCode = targetUser.referralCode || targetUser.username || targetUser.id
    } else if (targetUser.role === "retailer") {
      const nextDistId =
        input.distributorId === null || input.distributorId === "" || input.distributorId === "none"
          ? null
          : String(input.distributorId).trim()
      if (nextDistId) {
        const distUser = db.users.find((u) => u.id === nextDistId && u.role === "distributor")
        if (!distUser) {
          return respond(404, { error: "Selected distributor account not found." })
        }
        targetUser.distributorId = distUser.id
      } else {
        delete targetUser.distributorId
      }
    } else {
      return respond(400, { error: "Distributor configuration applies only to distributor or retailer accounts." })
    }

    targetUser.updatedAt = now()
    if (audit) {
      audit(db, auth.user, "ADMIN_DISTRIBUTOR_CONFIG_UPDATED", "user", targetUser.id, {
        role: targetUser.role,
        distributorId: targetUser.distributorId || null,
        distributorCommissionRate: targetUser.distributorCommissionRate ?? null,
        distributorFeeStatus: targetUser.distributorFeeStatus || null,
      })
    }
    if (saveDb) await saveDb(db)

    return respond(200, {
      ok: true,
      message: "Distributor configuration updated successfully.",
      user: sanitizeUser(targetUser),
      effectiveCommissionRate:
        targetUser.role === "distributor"
          ? getEffectiveDistributorRate(db, targetUser, "service")
          : null,
    })
  }

  // POST /api/admin/retailer (1-Click Onboard Retailer)
  if (pathName === "/api/admin/retailer" && req.method === "POST") {
    if (!isSuperAdmin && auth.user.adminRole !== "verification_agent") {
      return respond(403, { error: "Not authorized to onboard retailers." })
    }
    const input = await parseJson(req)
    const name = String(input.name || "").trim()
    const email = String(input.email || "").trim().toLowerCase()
    const rawMobile = String(input.mobile || "").trim()
    const mobile = normalizeIndianMobile(rawMobile)
    const aadhaar = String(input.aadhaar || input.aadhaarNumber || "").replace(/\D/g, "")
    const businessName = String(input.businessName || "").trim() || `${name} Digital Services`
    const pan = String(input.pan || input.panNumber || "").trim().toUpperCase()
    const city = String(input.city || "Bhubaneswar").trim()
    const state = String(input.state || "Odisha").trim()
    const pincode = String(input.pincode || "751001").trim()
    const initialBalance = Number(input.initialBalance || 0)
    const createPanMitraVle = Boolean(input.createPanMitraVle)
    const requestedDistId = input.distributorId ? String(input.distributorId).trim() : ""
    const mappedDistributor = requestedDistId
      ? db.users.find((u) => u.id === requestedDistId && u.role === "distributor")
      : null
    if (requestedDistId && !mappedDistributor) {
      return respond(404, { error: "Selected distributor account not found." })
    }

    if (!name) return respond(400, { error: "Retailer full name is required." })
    if (!email || !isEmail(email)) return respond(400, { error: "Valid Gmail or Email address is required." })
    if (!mobile) return respond(400, { error: "Valid 10-digit Indian mobile number is required." })
    if (!aadhaar || aadhaar.length !== 12) return respond(400, { error: "Valid 12-digit Aadhaar number is required." })

    if (db.users.some((u) => String(u.email || "").toLowerCase() === email)) {
      return respond(409, { error: "An account with this email already exists." })
    }
    if (db.users.some((u) => normalizeIndianMobile(u.mobile) === mobile)) {
      return respond(409, { error: "An account with this mobile number already exists." })
    }

    const plainPassword = String(input.password || "").trim() || `Retailer@${mobile.slice(-4)}`
    if (plainPassword.length < 6) {
      return respond(400, { error: "Password must be at least 6 characters." })
    }

    const newRetailer = {
      id: createId("USR"),
      username: (email.split("@")[0] || "retailer").toLowerCase().replace(/[^a-z0-9_]/g, "") + Math.floor(100 + Math.random() * 900),
      supabaseUserId: "",
      name,
      businessName,
      email,
      mobile,
      aadhaarNumber: aadhaar,
      panNumber: pan,
      city,
      state,
      pincode,
      role: "retailer",
      ...(mappedDistributor ? { distributorId: mappedDistributor.id } : {}),
      status: "active",
      kycStatus: "verified",
      emailVerifiedAt: now(),
      mobileVerifiedAt: now(),
      passwordHash: hashPassword(plainPassword),
      createdAt: now(),
      updatedAt: now(),
    }

    db.users.push(newRetailer)
    const wallet = ensureWallet(newRetailer.id)

    if (Number.isFinite(initialBalance) && initialBalance > 0) {
      wallet.balance = Number((wallet.balance + initialBalance).toFixed(2))
      wallet.updatedAt = now()
      const ledgerEntry = {
        id: createId("WL"),
        userId: newRetailer.id,
        type: "credit",
        amount: initialBalance,
        reference: `WELCOME-${Date.now()}`,
        description: "Initial wallet credit upon admin onboarding",
        status: "success",
        createdAt: now(),
        balanceAfter: wallet.balance,
      }
      db.walletLedger.unshift(ledgerEntry)
    }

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
      verifiedBy: auth.user.email || "admin",
    })

    let panMitraResult = null
    const requestedVleId = `LD${mobile.slice(-6)}`
    if (createPanMitraVle) {
      let realVleId = `PANM-${requestedVleId}`
      let registrationCode = null
      if (provider && typeof provider.configured === "function" && provider.configured()) {
        try {
          const providerRes = await provider.createVle({
            vleId: requestedVleId,
            vleName: name,
            vleMobile: mobile,
            vleEmail: email,
            vleShop: businessName,
            vleLocation: city,
            vleState: state,
            vlePin: pincode,
            vleAadhaar: aadhaar,
            vlePan: pan && /^[A-Z]{5}\d{4}[A-Z]$/i.test(pan) ? pan : "ABCDE1234F",
          })
          panMitraResult = providerRes
          realVleId = providerRes.vleId
            ? `PANM-${String(providerRes.vleId).replace(/^(PANM|LDSZ)[-_]/i, "")}`
            : `PANM-${requestedVleId}`
          registrationCode = providerRes.code || null
          newRetailer.panmitraVleId = realVleId
          newRetailer.panMitraVleId = realVleId
          newRetailer.panMitraRegistrationCode = registrationCode
          newRetailer.panMitraRegisteredAt = now()
          newRetailer.vleStatus = "APPROVED"
        } catch (err) {
          panMitraResult = { status: "failed", message: err.message || "PanMitra API error" }
          // Still save requested ID for later sync
          newRetailer.panmitraVleId = realVleId
          newRetailer.panMitraVleId = realVleId
        }
      } else {
        panMitraResult = { status: "local", vleId: realVleId }
        newRetailer.panmitraVleId = realVleId
        newRetailer.panMitraVleId = realVleId
        newRetailer.panMitraRegisteredAt = now()
      }
    }

    if (audit) {
      audit(db, auth.user, "ADMIN_RETAILER_CREATED", "user", newRetailer.id, {
        email,
        mobile,
        vleId: newRetailer.panmitraVleId || newRetailer.panMitraVleId || null,
        initialBalance,
      })
    }
    if (saveDb) await saveDb(db)

    return respond(201, {
      ok: true,
      message: "Retailer created successfully.",
      user: sanitizeUser(newRetailer),
      credentials: {
        username: newRetailer.username,
        email,
        mobile,
        password: plainPassword,
        vleId: newRetailer.panmitraVleId || newRetailer.panMitraVleId || null,
        initialBalance,
      },
      panMitraResult,
    })
  }

  // DELETE /api/admin/users/:userId (Remove Inactive/Fraud Retailer)
  if (/^\/api\/admin\/users\/[^/]+$/.test(pathName) && req.method === "DELETE") {
    if (!isSuperAdmin) {
      return respond(403, { error: "Only Super Admin is authorized to remove accounts." })
    }
    const targetUserId = pathName.split("/").pop()
    const targetUser = db.users.find((u) => u.id === targetUserId)
    if (!targetUser) return respond(404, { error: "User not found." })

    if (targetUser.id === auth.user.id) {
      return respond(400, { error: "You cannot delete your own logged-in admin account." })
    }

    if (targetUser.role === "admin" && (targetUser.adminRole === "super_admin" || !targetUser.adminRole)) {
      const superAdminCount = db.users.filter((u) => u.role === "admin" && (u.adminRole === "super_admin" || !u.adminRole)).length
      if (superAdminCount <= 1) {
        return respond(400, { error: "Cannot delete the only remaining Super Admin account." })
      }
    }

    db.users = db.users.filter((u) => u.id !== targetUserId)
    if (db.wallets && db.wallets[targetUserId]) {
      delete db.wallets[targetUserId]
    }
    if (Array.isArray(db.sessions)) {
      db.sessions = db.sessions.filter((s) => s.userId !== targetUserId)
    }

    if (config?.supabaseUrl && config?.supabaseServiceRoleKey) {
      try {
        await fetch(`${config.supabaseUrl}/rest/v1/User?id=eq.${encodeURIComponent(targetUserId)}`, {
          method: "DELETE",
          headers: {
            apikey: config.supabaseServiceRoleKey,
            Authorization: `Bearer ${config.supabaseServiceRoleKey}`,
            Prefer: "return=minimal",
          },
        })
      } catch (delErr) {
        console.warn("Could not delete relational user from Supabase:", delErr?.message)
      }
    }

    if (audit) {
      audit(db, auth.user, "USER_DELETED", "user", targetUserId, {
        name: targetUser.name,
        email: targetUser.email,
        role: targetUser.role,
      })
    }
    if (saveDb) await saveDb(db)

    return respond(200, {
      ok: true,
      message: `Account for ${targetUser.name || targetUser.email} has been removed successfully.`,
    })
  }

  // PATCH /api/admin/users/:userId/status (Toggle Active / Suspended)
  if (/^\/api\/admin\/users\/[^/]+\/status$/.test(pathName) && req.method === "PATCH") {
    if (!isSuperAdmin) {
      return respond(403, { error: "Only Super Admin is authorized to update account status." })
    }
    const parts = pathName.split("/")
    const targetUserId = parts[parts.length - 2]
    const targetUser = db.users.find((u) => u.id === targetUserId)
    if (!targetUser) return respond(404, { error: "User not found." })

    const input = await parseJson(req)
    const newStatus = input?.status === "suspended" ? "suspended" : "active"

    if (newStatus === "suspended" && targetUser.id === auth.user.id) {
      return respond(400, { error: "You cannot suspend your own admin account." })
    }

    targetUser.status = newStatus
    targetUser.updatedAt = now()

    if (newStatus === "suspended" && Array.isArray(db.sessions)) {
      db.sessions = db.sessions.filter((s) => s.userId !== targetUserId)
    }

    if (audit) {
      audit(db, auth.user, "USER_STATUS_UPDATED", "user", targetUserId, {
        previousStatus: targetUser.status,
        newStatus,
      })
    }
    if (saveDb) await saveDb(db)

    return respond(200, {
      ok: true,
      message: `User status changed to ${newStatus}.`,
      user: sanitizeUser(targetUser),
    })
  }

  // POST /api/admin/users/:userId/password (Admin Reset Retailer Password)
  if (/^\/api\/admin\/users\/[^/]+\/password$/.test(pathName) && req.method === "POST") {
    if (!isSuperAdmin) {
      return respond(403, { error: "Only Super Admin is authorized to reset passwords." })
    }
    const parts = pathName.split("/")
    const targetUserId = parts[parts.length - 2]
    const targetUser = db.users.find((u) => u.id === targetUserId)
    if (!targetUser) return respond(404, { error: "User not found." })

    const input = await parseJson(req)
    const newPassword = String(input?.password || "").trim() || `Retailer@${Math.floor(1000 + Math.random() * 9000)}`
    if (newPassword.length < 6) {
      return respond(400, { error: "Password must be at least 6 characters." })
    }

    targetUser.passwordHash = hashPassword(newPassword)
    targetUser.updatedAt = now()

    // Revoke any existing active sessions so they must sign in with the new password
    if (Array.isArray(db.sessions)) {
      db.sessions = db.sessions.filter((s) => s.userId !== targetUserId)
    }

    if (audit) {
      audit(db, auth.user, "ADMIN_RESET_PASSWORD", "user", targetUserId, {
        email: targetUser.email,
        mobile: targetUser.mobile,
      })
    }
    if (saveDb) await saveDb(db)

    return respond(200, {
      ok: true,
      message: "Password updated successfully.",
      credentials: {
        userId: targetUser.id,
        username: targetUser.username || targetUser.email,
        name: targetUser.name,
        email: targetUser.email,
        mobile: targetUser.mobile,
        password: newPassword,
      },
    })
  }

  if (pathName === "/api/admin/notifications" && req.method === "GET") {
    const list = Array.isArray(db.adminNotifications) ? db.adminNotifications : []
    const items = list.slice(0, 30).map((n) => ({
      ...n,
      read: Array.isArray(n.readBy) && n.readBy.includes(auth.user.id),
    }))
    const unreadCount = items.filter((n) => !n.read).length
    return respond(200, { notifications: items, unreadCount })
  }

  if (pathName === "/api/admin/notifications/read" && req.method === "POST") {
    const input = await parseJson(req).catch(() => ({}))
    const list = Array.isArray(db.adminNotifications) ? db.adminNotifications : []
    const targetId = String(input?.id || "").trim()
    for (const n of list) {
      if (!targetId || n.id === targetId) {
        if (!Array.isArray(n.readBy)) n.readBy = []
        if (!n.readBy.includes(auth.user.id)) n.readBy.push(auth.user.id)
      }
    }
    await saveDb(db)
    return respond(200, { ok: true })
  }

  if (pathName === "/api/admin/audit" && req.method === "GET") {
    if (!isSuperAdmin) {
      return respond(403, { error: "Only Super Admin can view system audit logs." })
    }
    return respond(200, { logs: db.auditLogs.slice(0, 300) })
  }

  return false
}
