import { parseJson } from "../lib/http.js"
import { createId, now } from "../lib/ids.js"
import { verifyFileMagicBytes, withUserLock } from "../lib/security.js"
import { creditDistributorCommission } from "../services/distributorService.js"

const ALLOWED_PHOTO_TYPES = new Set(["image/jpeg", "image/png"])
const MAX_PHOTO_BYTES = 2 * 1024 * 1024 // 2 MB

const ALLOWED_RESULT_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
])
const MAX_RESULT_BYTES = 5 * 1024 * 1024 // 5 MB

export const DEFAULT_LL_MANUAL_SERVICE = {
  id: "SVC-LL-PASS-MANUAL",
  name: "LL Pass Application",
  category: "Vehicle Services",
  customerPrice: 100,
  commission: 10,
  processingTime: "Manual (Admin)",
  documents: ["Applicant Name", "Application Number", "Date of Birth", "Sarathi Password", "State"],
  color: "#EC4899",
  status: "active",
  provider: "manual",
}

export function seedLlManualService(db) {
  if (!Array.isArray(db.services)) {
    db.services = []
  }
  const existing = db.services.find((s) => s.id === DEFAULT_LL_MANUAL_SERVICE.id)
  if (!existing) {
    db.services.push({
      ...DEFAULT_LL_MANUAL_SERVICE,
      createdAt: now(),
      updatedAt: now(),
    })
  }
}

function getManualPrice(db, serviceId, fallbackPrice) {
  const svc = (db.services || []).find((s) => s.id === serviceId)
  if (!svc) return { price: fallbackPrice, status: "active", name: DEFAULT_LL_MANUAL_SERVICE.name }
  const price = Number(svc.customerPrice)
  return {
    price: Number.isFinite(price) && price >= 0 ? price : fallbackPrice,
    status: svc.status || "active",
    name: svc.name || DEFAULT_LL_MANUAL_SERVICE.name,
  }
}

function parseDataUrl(dataUrl) {
  const raw = String(dataUrl || "").trim()
  const match = /^data:([^;]+);base64,(.+)$/i.exec(raw)
  if (!match) return null
  const mimeType = match[1].toLowerCase()
  const buffer = Buffer.from(match[2], "base64")
  return { mimeType, buffer }
}

function pushAdminNotification(db, request) {
  if (!Array.isArray(db.adminNotifications)) {
    db.adminNotifications = []
  }
  const label =
    request.requestType === "forgot_password"
      ? "LL Forgot Password"
      : "LL Pass Application (Manual)"
  db.adminNotifications.unshift({
    id: createId("NTF"),
    type: "ll_manual_submitted",
    requestId: request.id,
    serviceId: "SVC-LL-PASS-MANUAL",
    serviceName: label,
    retailerName: request.retailerName || "Retailer",
    title: `New ${label}`,
    message: `${request.retailerName || "Retailer"} submitted ${label} (${request.applicationNumber})`,
    readBy: [],
    createdAt: now(),
  })
  if (db.adminNotifications.length > 100) {
    db.adminNotifications.length = 100
  }
}

export async function handleLlManualRoutes(context) {
  const {
    req,
    res,
    pathName,
    db,
    send,
    saveDb,
    requireAuth,
    audit: baseAudit,
    ensureWallet,
    encrypt = (v) => v,
    decrypt = (v) => v,
    storePrivateFile,
    readPrivateFile,
  } = context

  const publicRecord = (r) => ({
    ...r,
    password: r?.password ? decrypt(r.password) : "",
  })

  if (!pathName.startsWith("/api/ll-manual")) {
    return false
  }

  seedLlManualService(db)
  if (!Array.isArray(db.llManualRequests)) {
    db.llManualRequests = []
  }

  const respond = (status, payload) => {
    send(res, status, payload)
    return true
  }

  const auditWithCommission = (targetDb, actor, action, entity, entityId, meta = {}) => {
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

  // GET /api/ll-manual/requests - List requests (all for admin/super_admin, own for others)
  if (pathName === "/api/ll-manual/requests" && req.method === "GET") {
    const auth = requireAuth(req, res, db)
    if (!auth) return true

    const list =
      auth.user.role === "admin"
        ? db.llManualRequests
        : db.llManualRequests.filter((r) => r.userId === auth.user.id)

    return respond(200, {
      ok: true,
      requests: list.map(publicRecord),
    })
  }

  // POST /api/ll-manual/requests - Submit New Apply, Forgot Password, or Re-apply
  if (pathName === "/api/ll-manual/requests" && req.method === "POST") {
    const auth = requireAuth(req, res, db)
    if (!auth) return true

    const svcCfg = getManualPrice(db, "SVC-LL-PASS-MANUAL", 100)
    if (svcCfg.status === "disabled") {
      return respond(403, { error: "LL Pass Application (Manual) is temporarily disabled by admin." })
    }

    let input = {}
    try {
      input = await parseJson(req)
    } catch {
      input = {}
    }

    const requestType =
      String(input.requestType || "new_apply").trim().toLowerCase() === "forgot_password"
        ? "forgot_password"
        : "new_apply"
    const reapplyId = String(input.reapplyId || "").trim()
    const name = String(input.name || "").trim().slice(0, 120)
    const applicationNumber = String(input.applicationNumber || "")
      .trim()
      .toUpperCase()
      .replace(/\s+/g, "")
      .slice(0, 60)
    const dob = String(input.dob || "").trim()
    const password = String(input.password || "").trim().slice(0, 120)
    const state = String(input.state || "").trim().slice(0, 80)

    if (!applicationNumber) {
      return respond(400, { error: "Application Number is required." })
    }
    if (!dob) {
      return respond(400, { error: "Date of Birth is required." })
    }

    if (requestType === "new_apply") {
      if (!name) return respond(400, { error: "Applicant Name is required." })
      if (!password) return respond(400, { error: "Sarathi / Portal Password is required." })
      if (!state) return respond(400, { error: "State is required." })
    }

    // Optional passport photo validation (JPG/PNG, max 2 MB + magic-byte check)
    let photoMeta = null
    if (input.photoDataUrl) {
      const parsed = parseDataUrl(input.photoDataUrl)
      if (!parsed || !ALLOWED_PHOTO_TYPES.has(parsed.mimeType) || !verifyFileMagicBytes(parsed.buffer, parsed.mimeType)) {
        return respond(400, { error: "Photo must be a valid JPG or PNG image." })
      }
      if (parsed.buffer.length > MAX_PHOTO_BYTES) {
        return respond(400, { error: "Photo must be under 2 MB." })
      }
      const ext = parsed.mimeType === "image/png" ? "png" : "jpg"
      const fileName = String(input.photoName || `photo.${ext}`).replace(/[^a-zA-Z0-9._-]/g, "_")
      const storageKey = storePrivateFile({
        category: "ll-manual-photos",
        originalName: fileName,
        buffer: parsed.buffer,
      })
      photoMeta = {
        storageKey,
        fileName,
        mimeType: parsed.mimeType,
        size: parsed.buffer.length,
      }
    }

    // Re-apply flow (no new charge, money already held)
    if (reapplyId) {
      const existing = db.llManualRequests.find(
        (r) => r.id === reapplyId && r.userId === auth.user.id,
      )
      if (!existing) {
        return respond(404, { error: "Original request not found for re-apply." })
      }
      if (existing.status !== "reapply_needed") {
        return respond(400, { error: "This request is not marked as Re-apply Needed." })
      }

      existing.name = name || existing.name
      existing.dob = dob
      existing.password = password ? encrypt(password) : existing.password
      existing.state = state || existing.state
      if (photoMeta) {
        existing.photo = photoMeta
      }
      existing.status = "pending"
      existing.reapplyCount = Number(existing.reapplyCount || 0) + 1
      existing.updatedAt = now()

      pushAdminNotification(db, existing)
      if (typeof baseAudit === "function") {
        baseAudit(db, auth.user, "LL_MANUAL_REAPPLIED", "ll_manual_request", existing.id, {
          applicationNumber: existing.applicationNumber,
        })
      }
      await saveDb(db)

      return respond(200, {
        ok: true,
        reapplied: true,
        request: publicRecord(existing),
        message: "Application re-submitted successfully (no new charge).",
      })
    }

    // New submission: serialize per-user wallet debit to prevent concurrent double-spend
    return await withUserLock(auth.user.id, async () => {
      const requiredPrice =
        requestType === "forgot_password"
          ? getManualPrice(db, "SVC-LL-PASS-FORGOT", 10).price
          : svcCfg.price

      const wallet = ensureWallet(auth.user.id)
      if (Number(wallet.balance) < requiredPrice) {
        return respond(400, {
          error: `Insufficient wallet balance. Required: ₹${requiredPrice.toFixed(2)}, Current: ₹${Number(wallet.balance).toFixed(2)}.`,
          required: requiredPrice,
          balance: Number(wallet.balance),
        })
      }

      const balanceBefore = Number(wallet.balance)
      const balanceAfter = Number((balanceBefore - requiredPrice).toFixed(2))
      wallet.balance = balanceAfter
      wallet.updatedAt = now()

      const txId = createId("TXN")
      const reqId = createId("LLM")
      const shortType = requestType === "forgot_password" ? "Forgot Password" : "New Apply"

      if (!Array.isArray(db.walletLedger)) {
        db.walletLedger = []
      }
      db.walletLedger.unshift({
        id: txId,
        userId: auth.user.id,
        type: "debit",
        reference: txId,
        amount: requiredPrice,
        balanceBefore,
        balanceAfter,
        description: `LL Pass Application (${shortType}, App: ${applicationNumber})`,
        serviceId: "SVC-LL-PASS-MANUAL",
        referenceId: applicationNumber,
        status: "success",
        createdAt: now(),
      })

      const record = {
        id: reqId,
        userId: auth.user.id,
        retailerName: auth.user.name || auth.user.email || "Retailer",
        requestType,
        name: requestType === "forgot_password" ? "Forgot Password Request" : name,
        applicationNumber,
        dob,
        password: requestType === "forgot_password" ? "" : encrypt(password),
        state: requestType === "forgot_password" ? "" : state,
        photo: photoMeta,
        resultFile: null,
        remarks: "",
        status: "pending",
        amountDebited: requiredPrice,
        refunded: false,
        ledgerId: txId,
        createdAt: now(),
        updatedAt: now(),
      }

      db.llManualRequests.unshift(record)
      pushAdminNotification(db, record)

      auditWithCommission(db, auth.user, "SERVICE_PURCHASE", "wallet", txId, {
        serviceId: "SVC-LL-PASS-MANUAL",
        serviceName: svcCfg.name,
        requestType,
        requestId: reqId,
        amount: requiredPrice,
        balanceAfter,
        identifier: applicationNumber,
      })

      await saveDb(db)

      return respond(201, {
        ok: true,
        request: publicRecord(record),
        debited: requiredPrice,
        balance: balanceAfter,
        message: `${shortType} request submitted to Admin queue.`,
      })
    })
  }

  // GET /api/ll-manual/requests/:id/photo - Download/view applicant photo
  const photoMatch = /^\/api\/ll-manual\/requests\/([^/]+)\/photo$/.exec(pathName)
  if (photoMatch && req.method === "GET") {
    const auth = requireAuth(req, res, db)
    if (!auth) return true

    const reqId = decodeURIComponent(photoMatch[1])
    const record = db.llManualRequests.find((r) => r.id === reqId)
    if (!record || !record.photo?.storageKey) {
      return respond(404, { error: "Applicant photo not found." })
    }
    if (auth.user.role !== "admin" && record.userId !== auth.user.id) {
      return respond(403, { error: "Forbidden" })
    }

    const buffer = readPrivateFile(record.photo.storageKey)
    if (!buffer) {
      return respond(404, { error: "Photo file missing on server." })
    }

    res.writeHead(200, {
      "Content-Type": record.photo.mimeType || "image/jpeg",
      "Content-Disposition": `inline; filename="${record.photo.fileName || "photo.jpg"}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
      "Content-Security-Policy": "sandbox",
    })
    res.end(buffer)
    return true
  }

  // GET /api/ll-manual/requests/:id/result - Download/view admin-uploaded result
  const resultMatch = /^\/api\/ll-manual\/requests\/([^/]+)\/result$/.exec(pathName)
  if (resultMatch && req.method === "GET") {
    const auth = requireAuth(req, res, db)
    if (!auth) return true

    const reqId = decodeURIComponent(resultMatch[1])
    const record = db.llManualRequests.find((r) => r.id === reqId)
    if (!record || !record.resultFile?.storageKey) {
      return respond(404, { error: "Result file not uploaded yet." })
    }
    if (auth.user.role !== "admin" && record.userId !== auth.user.id) {
      return respond(403, { error: "Forbidden" })
    }

    const buffer = readPrivateFile(record.resultFile.storageKey)
    if (!buffer) {
      return respond(404, { error: "Result file missing on server." })
    }

    res.writeHead(200, {
      "Content-Type": record.resultFile.mimeType || "application/octet-stream",
      "Content-Disposition": `attachment; filename="${record.resultFile.fileName || "ll-result"}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
      "Content-Security-Policy": "sandbox",
    })
    res.end(buffer)
    return true
  }

  // PATCH /api/ll-manual/requests/:id - Admin & Super Admin review/process/upload result/reject
  const patchMatch = /^\/api\/ll-manual\/requests\/([^/]+)$/.exec(pathName)
  if (patchMatch && req.method === "PATCH") {
    const auth = requireAuth(req, res, db, "admin")
    if (!auth) return true

    const reqId = decodeURIComponent(patchMatch[1])
    const record = db.llManualRequests.find((r) => r.id === reqId)
    if (!record) {
      return respond(404, { error: "LL Manual request not found." })
    }

    let input = {}
    try {
      input = await parseJson(req)
    } catch {
      input = {}
    }

    const nextStatus = String(input.status || "").trim().toLowerCase()
    const allowedStatuses = new Set(["pending", "processing", "reapply_needed", "success", "rejected"])
    if (!allowedStatuses.has(nextStatus)) {
      return respond(400, { error: "Invalid status value." })
    }

    const remarks = String(input.remarks ?? record.remarks ?? "").trim().slice(0, 500)
    if ((nextStatus === "rejected" || nextStatus === "reapply_needed") && !remarks) {
      return respond(400, { error: "Please enter remarks / reason for rejection or re-apply." })
    }

    // Optional result file upload (when marking success) + magic-byte validation
    if (input.resultDataUrl) {
      const parsed = parseDataUrl(input.resultDataUrl)
      if (!parsed || !ALLOWED_RESULT_TYPES.has(parsed.mimeType) || !verifyFileMagicBytes(parsed.buffer, parsed.mimeType)) {
        return respond(400, { error: "Result file must be a valid JPG, PNG, WEBP, or PDF." })
      }
      if (parsed.buffer.length > MAX_RESULT_BYTES) {
        return respond(400, { error: "Result file must be under 5 MB." })
      }
      const extMap = {
        "application/pdf": "pdf",
        "image/png": "png",
        "image/webp": "webp",
        "image/jpeg": "jpg",
      }
      const ext = extMap[parsed.mimeType] || "bin"
      const fileName = String(input.resultFileName || `ll-result-${record.applicationNumber}.${ext}`).replace(
        /[^a-zA-Z0-9._-]/g,
        "_",
      )
      const storageKey = storePrivateFile({
        category: "ll-manual-results",
        originalName: fileName,
        buffer: parsed.buffer,
      })
      record.resultFile = {
        storageKey,
        fileName,
        mimeType: parsed.mimeType,
        size: parsed.buffer.length,
        uploadedAt: now(),
      }
    }

    return await withUserLock(record.userId, async () => {
      record.status = nextStatus
      record.remarks = remarks
      record.reviewedBy = auth.user.id
      record.reviewedByName = auth.user.name || auth.user.email || "Admin"
      record.reviewedByRole = auth.user.adminRole || auth.user.role
      record.updatedAt = now()

      let refundedAmount = 0
      if (nextStatus === "rejected" && !record.refunded && Number(record.amountDebited) > 0) {
        refundedAmount = Number(record.amountDebited)
        const wallet = ensureWallet(record.userId)
        const balanceBefore = Number(wallet.balance)
        const balanceAfter = Number((balanceBefore + refundedAmount).toFixed(2))
        wallet.balance = balanceAfter
        wallet.updatedAt = now()

        const refundTxId = createId("TXN")
        if (!Array.isArray(db.walletLedger)) {
          db.walletLedger = []
        }
        db.walletLedger.unshift({
          id: refundTxId,
          userId: record.userId,
          type: "credit",
          reference: refundTxId,
          amount: refundedAmount,
          balanceBefore,
          balanceAfter,
          description: `Refund: LL Pass Application Rejected (App: ${record.applicationNumber})`,
          serviceId: "SVC-LL-PASS-MANUAL",
          referenceId: record.applicationNumber,
          status: "success",
          createdAt: now(),
        })

        record.refunded = true
        record.refundedAt = now()
        record.refundLedgerId = refundTxId

        if (typeof baseAudit === "function") {
          baseAudit(db, auth.user, "LL_MANUAL_REFUND", "wallet", refundTxId, {
            requestId: record.id,
            applicationNumber: record.applicationNumber,
            refundedAmount,
            balanceAfter,
          })
        }
      }

      if (typeof baseAudit === "function") {
        baseAudit(db, auth.user, "LL_MANUAL_REVIEWED", "ll_manual_request", record.id, {
          status: nextStatus,
          remarks,
          refundedAmount,
        })
      }

      await saveDb(db)

      return respond(200, {
        ok: true,
        request: publicRecord(record),
        refundedAmount,
      })
    })
  }

  return false
}
