import { parseJson } from "../lib/http.js"
import { createId, now } from "../lib/ids.js"
import { withUserLock } from "../lib/security.js"
import { apiniceProvider } from "../services/apiniceProvider.js"
import { getServiceConfig } from "../data/apiniceServices.js"

export async function handleApiniceLlBotRoutes({
  req,
  res,
  pathName,
  db,
  respond,
  saveDb,
  requireAuth,
  ensureWallet,
  audit,
}) {
  // SVC-LL-PASS-BOT - LL Pass Exam Bot (Submit, Tasks, Status + Auto-Refund, Screenshot)
  if (pathName === "/api/apinice/ll-pass-bot" && req.method === "POST") {
    const auth = requireAuth(req, res, db)
    if (!auth) return true

    const svcConfig = getServiceConfig(db, "SVC-LL-PASS-BOT", 100, "LL Pass Exam Bot")
    if (svcConfig.status === "disabled") {
      return respond(403, {
        error: `${svcConfig.name} is temporarily disabled by admin. Please try again later.`,
      })
    }

    let input = {}
    try {
      input = await parseJson(req)
    } catch {
      input = {}
    }

    const taskType = String(input.type || "exam").trim().toLowerCase() === "resend" ? "resend" : "exam"
    const applicationNumber = String(input.applicationNumber || input.application_number || "")
      .trim()
      .toUpperCase()
      .replace(/\s+/g, "")
    const dob = String(input.dob || "").trim()
    const password = String(input.password || "").trim()
    const pin = String(input.pin || "").trim()

    if (!applicationNumber) {
      return respond(400, { error: "LL Application Number is required." })
    }
    if (taskType === "exam") {
      if (!dob) return respond(400, { error: "Date of Birth is required for Exam mode." })
      if (!password) return respond(400, { error: "Sarathi Login Password is required for Exam mode." })
    }

    return await withUserLock(auth.user.id, async () => {
      const requiredPrice =
        taskType === "resend"
          ? getServiceConfig(db, "SVC-LL-PASS-BOT-RESEND", 5, "LL Pass Bot (Resend OTP)").price
          : svcConfig.price

      const wallet = ensureWallet(auth.user.id)
      if (Number(wallet.balance) < requiredPrice) {
        return respond(400, {
          error: `Insufficient wallet balance. Required: ₹${requiredPrice.toFixed(2)}, Current: ₹${Number(wallet.balance).toFixed(2)}. Please recharge your wallet.`,
          required: requiredPrice,
          balance: Number(wallet.balance),
        })
      }

      let result
      try {
        result = await apiniceProvider.submitLlPassBot({
          type: taskType,
          applicationNumber,
          dob,
          password,
          pin,
        })
      } catch (apiErr) {
        return respond(400, {
          error: apiErr.message || "Failed to submit LL Pass Bot task",
        })
      }

      const balanceBefore = Number(wallet.balance)
      const balanceAfter = Number((balanceBefore - requiredPrice).toFixed(2))
      wallet.balance = balanceAfter
      wallet.updatedAt = now()

      const txId = createId("TXN")
      const description = `LL Pass Exam Bot (${taskType.toUpperCase()}, App: ${applicationNumber}, Req #${result.requestId || "N/A"})`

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
        description,
        serviceId: "SVC-LL-PASS-BOT",
        referenceId: applicationNumber,
        status: "success",
        createdAt: now(),
      })

      if (!Array.isArray(db.llPassTasks)) {
        db.llPassTasks = []
      }
      const taskRecord = {
        id: createId("LLBOT"),
        userId: auth.user.id,
        requestId: String(result.requestId ?? ""),
        apiDbId: result.apiDbId || null,
        apiTaskId: result.apiTaskId || null,
        applicationNumber,
        type: taskType,
        amountDebited: requiredPrice,
        status: result.status || "pending",
        refunded: false,
        ledgerId: txId,
        createdAt: now(),
        updatedAt: now(),
      }
      db.llPassTasks.unshift(taskRecord)

      audit(db, auth.user, "SERVICE_PURCHASE", "wallet", txId, {
        serviceId: "SVC-LL-PASS-BOT",
        serviceName: svcConfig.name,
        taskType,
        requestId: taskRecord.requestId,
        amount: requiredPrice,
        balanceAfter,
        identifier: applicationNumber,
      })

      await saveDb(db)

      return respond(200, {
        ok: true,
        service: "SVC-LL-PASS-BOT",
        serviceName: svcConfig.name,
        type: taskType,
        requestId: taskRecord.requestId,
        status: taskRecord.status,
        debited: requiredPrice,
        balance: balanceAfter,
        task: taskRecord,
        ledgerId: txId,
        transactionId: txId,
        message: result.message || "LL Pass Bot task submitted successfully",
      })
    })
  }

  if (pathName === "/api/apinice/ll-pass-bot/tasks" && req.method === "GET") {
    const auth = requireAuth(req, res, db)
    if (!auth) return true

    const allTasks = Array.isArray(db.llPassTasks) ? db.llPassTasks : []
    const tasks =
      auth.user.role === "admin"
        ? allTasks.slice(0, 50)
        : allTasks.filter((t) => t.userId === auth.user.id).slice(0, 25)

    return respond(200, { ok: true, tasks })
  }

  if (pathName === "/api/apinice/ll-pass-bot/status" && req.method === "GET") {
    const auth = requireAuth(req, res, db)
    if (!auth) return true

    const searchParams = new URL(req.url, "http://localhost").searchParams
    const requestId = String(searchParams.get("requestId") || searchParams.get("request_id") || "").trim()
    if (!requestId) {
      return respond(400, { error: "requestId is required." })
    }

    const tasks = Array.isArray(db.llPassTasks) ? db.llPassTasks : []
    const task = tasks.find(
      (t) => String(t.requestId) === requestId && (auth.user.role === "admin" || t.userId === auth.user.id),
    )
    if (!task) {
      return respond(404, { error: "LL Pass Bot task not found." })
    }

    let statusRes
    try {
      statusRes = await apiniceProvider.checkLlPassBotStatus({ requestId })
    } catch (apiErr) {
      return respond(400, { error: apiErr.message || "Failed to check LL Pass Bot status" })
    }

    return await withUserLock(task.userId, async () => {
      task.status = statusRes.status || task.status
      task.updatedAt = now()

      let refundedAmount = 0
      const wallet = ensureWallet(task.userId)

      if (String(task.status).trim().toLowerCase() === "failed" && !task.refunded && Number(task.amountDebited) > 0) {
        refundedAmount = Number(task.amountDebited)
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
          userId: task.userId,
          type: "credit",
          reference: refundTxId,
          amount: refundedAmount,
          balanceBefore,
          balanceAfter,
          description: `Auto-Refund: LL Pass Bot Failed (App: ${task.applicationNumber}, Req #${requestId})`,
          serviceId: "SVC-LL-PASS-BOT",
          referenceId: task.applicationNumber,
          status: "success",
          createdAt: now(),
        })

        task.refunded = true
        task.refundedAt = now()
        task.refundLedgerId = refundTxId

        audit(db, auth.user, "LL_PASS_BOT_REFUND", "wallet", refundTxId, {
          serviceId: "SVC-LL-PASS-BOT",
          requestId,
          applicationNumber: task.applicationNumber,
          refundedAmount,
          balanceAfter,
        })
      }

      await saveDb(db)

      return respond(200, {
        ok: true,
        requestId,
        status: task.status,
        canRefresh: statusRes.canRefresh,
        refunded: Boolean(task.refunded),
        refundedAmount,
        balance: Number(wallet.balance),
        task,
      })
    })
  }

  if (pathName === "/api/apinice/ll-pass-bot/screenshot" && req.method === "GET") {
    const auth = requireAuth(req, res, db)
    if (!auth) return true

    const searchParams = new URL(req.url, "http://localhost").searchParams
    const requestId = String(searchParams.get("requestId") || searchParams.get("request_id") || "").trim()
    if (!requestId) {
      return respond(400, { error: "requestId is required." })
    }

    const tasks = Array.isArray(db.llPassTasks) ? db.llPassTasks : []
    const task = tasks.find(
      (t) => String(t.requestId) === requestId && (auth.user.role === "admin" || t.userId === auth.user.id),
    )
    if (!task) {
      return respond(404, { error: "LL Pass Bot task not found." })
    }

    try {
      const shot = await apiniceProvider.getLlPassBotScreenshot({ requestId })
      return respond(200, {
        ok: true,
        requestId,
        contentType: shot.contentType,
        imageBase64: shot.base64,
      })
    } catch (apiErr) {
      return respond(400, { error: apiErr.message || "Screenshot not available yet" })
    }
  }


  return false
}
