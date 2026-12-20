import { parseJson } from "../lib/http.js"
import { createId, now } from "../lib/ids.js"
import { apiniceProvider } from "../services/apiniceProvider.js"
import { getServiceConfig } from "../data/apiniceServices.js"

export async function handleApinicePanUtilityRoutes({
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
}) {
  if (pathName === "/api/apinice/eshram-card" && req.method === "POST") {
    const auth = requireAuth(req, res, db)
    if (!auth) return true

    const svcConfig = getServiceConfig(
      db,
      "SVC-ESHRAM-CARD",
      25,
      "e-Shram Card PDF & Verification",
    )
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

    let input = {}
    try {
      input = await parseJson(req)
    } catch {
      input = {}
    }

    const uidNumber = String(input.uidNumber || input.aadhaar || input.aadhaarNo || input.uid || "").trim().replace(/[\s-]/g, "")
    const dob = String(input.dob || "").trim()

    if (!uidNumber || uidNumber.length !== 12) {
      return respond(400, { error: "Valid 12-digit Aadhaar (UID) number is required." })
    }
    if (!dob) {
      return respond(400, { error: "Date of Birth is required." })
    }

    let result
    try {
      result = await apiniceProvider.downloadEshramCard({ uidNumber, dob })
    } catch (apiErr) {
      return respond(400, {
        error: apiErr.message || "Failed to download e-Shram card from provider",
      })
    }

    const balanceBefore = Number(wallet.balance)
    const balanceAfter = Number((balanceBefore - requiredPrice).toFixed(2))
    wallet.balance = balanceAfter
    wallet.updatedAt = now()

    const txId = createId("TXN")
    const description = `e-Shram Card Download (UID: ${uidNumber.slice(0, 4)}XXXX${uidNumber.slice(8)})`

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
      serviceId: "SVC-ESHRAM-CARD",
      referenceId: uidNumber,
      status: "success",
      createdAt: now(),
    }
    db.walletLedger.unshift(ledgerEntry)

    audit(db, auth.user, "SERVICE_PURCHASE", "wallet", txId, {
      serviceId: "SVC-ESHRAM-CARD",
      serviceName: svcConfig.name,
      amount: requiredPrice,
      balanceAfter,
      identifier: uidNumber,
    })

    await saveDb(db)

    return respond(200, {
      ok: true,
      service: "SVC-ESHRAM-CARD",
      serviceName: svcConfig.name,
      debited: requiredPrice,
      balance: balanceAfter,
      data: result,
      pdfBase64: result.pdfBase64,
      ledgerId: txId,
      transactionId: txId,
      message: "e-Shram card PDF downloaded successfully",
    })
  }

  // 14. POST /api/apinice/aadhar-pvc
  if (pathName === "/api/apinice/aadhar-pvc" && req.method === "POST") {
    const auth = requireAuth(req, res, db)
    if (!auth) return true

    const svcConfig = getServiceConfig(
      db,
      "SVC-AADHAAR-PVC",
      25,
      "Aadhaar PVC Card Print",
    )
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

    let input = {}
    try {
      input = await parseJson(req)
    } catch {
      input = {}
    }

    const pdfBase64 = String(input.pdfBase64 || input.file || input.pdf || "").trim()
    const password = String(input.password || "").trim()
    const mobilePrint = String(input.mobilePrint || "Yes").trim()
    const cardColor = String(input.cardColor || "White").trim()

    if (!pdfBase64) {
      return respond(400, { error: "e-Aadhaar PDF file or base64 stream is required." })
    }
    if (!password) {
      return respond(400, { error: "e-Aadhaar PDF password is required." })
    }

    let result
    try {
      result = await apiniceProvider.convertAadhaarPvc({
        pdfBase64,
        password,
        mobilePrint,
        cardColor,
      })
    } catch (apiErr) {
      return respond(400, {
        error: apiErr.message || "Failed to convert Aadhaar to PVC card format",
      })
    }

    const balanceBefore = Number(wallet.balance)
    const balanceAfter = Number((balanceBefore - requiredPrice).toFixed(2))
    wallet.balance = balanceAfter
    wallet.updatedAt = now()

    const txId = createId("TXN")
    const description = `Aadhaar PVC Card Print (${cardColor} Border)`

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
      serviceId: "SVC-AADHAAR-PVC",
      referenceId: txId,
      status: "success",
      createdAt: now(),
    }
    db.walletLedger.unshift(ledgerEntry)

    audit(db, auth.user, "SERVICE_PURCHASE", "wallet", txId, {
      serviceId: "SVC-AADHAAR-PVC",
      serviceName: svcConfig.name,
      amount: requiredPrice,
      balanceAfter,
      cardColor,
      mobilePrint,
    })

    await saveDb(db)

    return respond(200, {
      ok: true,
      service: "SVC-AADHAAR-PVC",
      serviceName: svcConfig.name,
      debited: requiredPrice,
      balance: balanceAfter,
      data: result,
      pdfBase64: result.pdfBase64,
      ledgerId: txId,
      transactionId: txId,
      message: "Aadhaar PVC card format generated successfully",
    })
  }

  // 15. POST /api/apinice/agristack-farmer
  if (pathName === "/api/apinice/agristack-farmer" && req.method === "POST") {
    const auth = requireAuth(req, res, db)
    if (!auth) return true

    const svcConfig = getServiceConfig(
      db,
      "SVC-AGRISTACK-FARMER",
      20,
      "AgriStack Farmer PDF Check",
    )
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

    let input = {}
    try {
      input = await parseJson(req)
    } catch {
      input = {}
    }

    const uidNumber = String(input.uidNumber || input.aadhaar || input.aadhaarNo || input.uid || "").trim().replace(/[\s-]/g, "")
    const state = String(input.state || input.stateCode || "OD").trim().toUpperCase()

    if (!uidNumber || uidNumber.length !== 12) {
      return respond(400, { error: "Valid 12-digit Farmer Aadhaar (UID) number is required." })
    }
    if (!state) {
      return respond(400, { error: "Farmer State is required (e.g. UP, BR, MH, OD, RJ, MP)." })
    }

    let result
    try {
      result = await apiniceProvider.fetchAgristackFarmerPdf({ uidNumber, state })
    } catch (apiErr) {
      return respond(400, {
        error: apiErr.message || "Failed to find approved farmer record in AgriStack registry",
      })
    }

    const balanceBefore = Number(wallet.balance)
    const balanceAfter = Number((balanceBefore - requiredPrice).toFixed(2))
    wallet.balance = balanceAfter
    wallet.updatedAt = now()

    const txId = createId("TXN")
    const description = `AgriStack Farmer PDF (${result.name ? result.name + ", " : ""}UID: ${uidNumber.slice(0, 4)}XXXX${uidNumber.slice(8)})`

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
      serviceId: "SVC-AGRISTACK-FARMER",
      referenceId: uidNumber,
      status: "success",
      createdAt: now(),
    }
    db.walletLedger.unshift(ledgerEntry)

    audit(db, auth.user, "SERVICE_PURCHASE", "wallet", txId, {
      serviceId: "SVC-AGRISTACK-FARMER",
      serviceName: svcConfig.name,
      amount: requiredPrice,
      balanceAfter,
      identifier: uidNumber,
      state,
      farmerName: result.name,
    })

    await saveDb(db)

    return respond(200, {
      ok: true,
      service: "SVC-AGRISTACK-FARMER",
      serviceName: svcConfig.name,
      debited: requiredPrice,
      balance: balanceAfter,
      data: result,
      name: result.name,
      pdfBase64: result.pdfBase64,
      applicationNo: result.applicationNo,
      ledgerId: txId,
      transactionId: txId,
      message: "AgriStack farmer document generated successfully",
    })
  }

  // 16. POST /api/apinice/udyog-aadhaar
  if (pathName === "/api/apinice/udyog-aadhaar" && req.method === "POST") {
    const auth = requireAuth(req, res, db)
    if (!auth) return true

    const svcConfig = getServiceConfig(
      db,
      "SVC-UDYOG-AADHAAR",
      15,
      "Udyog Aadhaar (MSME) Details",
    )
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

    let input = {}
    try {
      input = await parseJson(req)
    } catch {
      input = {}
    }

    const uan = String(input.uan || input.uam || "").trim().toUpperCase()

    if (!uan) {
      return respond(400, { error: "Valid Udyam Registration Number (UAN) is required (e.g. UDYAM-XX-00-0000000)." })
    }

    let result
    try {
      result = await apiniceProvider.fetchUdyogAadhaar({ uan })
    } catch (apiErr) {
      return respond(400, {
        error: apiErr.message || "Failed to find Udyog Aadhaar registration record",
      })
    }

    const balanceBefore = Number(wallet.balance)
    const balanceAfter = Number((balanceBefore - requiredPrice).toFixed(2))
    wallet.balance = balanceAfter
    wallet.updatedAt = now()

    const txId = createId("TXN")
    const description = `Udyog Aadhaar Verification (${result.enterpriseName ? result.enterpriseName + ", " : ""}UAN: ${uan})`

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
      serviceId: "SVC-UDYOG-AADHAAR",
      referenceId: uan,
      status: "success",
      createdAt: now(),
    }
    db.walletLedger.unshift(ledgerEntry)

    audit(db, auth.user, "SERVICE_PURCHASE", "wallet", txId, {
      serviceId: "SVC-UDYOG-AADHAAR",
      serviceName: svcConfig.name,
      amount: requiredPrice,
      balanceAfter,
      identifier: uan,
      enterpriseName: result.enterpriseName,
    })

    await saveDb(db)

    return respond(200, {
      ok: true,
      service: "SVC-UDYOG-AADHAAR",
      serviceName: svcConfig.name,
      debited: requiredPrice,
      balance: balanceAfter,
      data: result,
      uan,
      enterpriseName: result.enterpriseName,
      certificateUrl: result.certificateUrl,
      mainDetails: result.mainDetails,
      plants: result.plants,
      nicCode: result.nicCode,
      ledgerId: txId,
      transactionId: txId,
      message: "Udyog Aadhaar enterprise details retrieved successfully",
    })
  }

  // 17. POST /api/apinice/npci-status
  if (pathName === "/api/apinice/npci-status" && req.method === "POST") {
    const auth = requireAuth(req, res, db)
    if (!auth) return true

    const svcConfig = getServiceConfig(
      db,
      "SVC-NPCI-STATUS",
      20,
      "NPCI Aadhaar-Bank Link Status",
    )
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

    let input = {}
    try {
      input = await parseJson(req)
    } catch {
      input = {}
    }

    const aadhaar = String(input.aadhaar || input.aadhar || input.uidNumber || "").trim().replace(/[\s-]/g, "")

    if (!aadhaar || aadhaar.length !== 12) {
      return respond(400, { error: "Valid 12-digit Aadhaar number is required." })
    }

    let result
    try {
      result = await apiniceProvider.checkNpciAadhaarStatus({ aadhaar })
    } catch (apiErr) {
      return respond(400, {
        error: apiErr.message || "Failed to check NPCI Aadhaar bank link status",
      })
    }

    const balanceBefore = Number(wallet.balance)
    const balanceAfter = Number((balanceBefore - requiredPrice).toFixed(2))
    wallet.balance = balanceAfter
    wallet.updatedAt = now()

    const txId = createId("TXN")
    const description = `NPCI Aadhaar Link Status (${result.bank ? result.bank + ", " : ""}UID: ${aadhaar.slice(0, 4)}XXXX${aadhaar.slice(8)})`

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
      serviceId: "SVC-NPCI-STATUS",
      referenceId: aadhaar,
      status: "success",
      createdAt: now(),
    }
    db.walletLedger.unshift(ledgerEntry)

    audit(db, auth.user, "SERVICE_PURCHASE", "wallet", txId, {
      serviceId: "SVC-NPCI-STATUS",
      serviceName: svcConfig.name,
      amount: requiredPrice,
      balanceAfter,
      identifier: aadhaar,
      bank: result.bank,
      linkStatus: result.status,
    })

    await saveDb(db)

    return respond(200, {
      ok: true,
      service: "SVC-NPCI-STATUS",
      serviceName: svcConfig.name,
      debited: requiredPrice,
      balance: balanceAfter,
      data: result,
      aadhaar,
      bank: result.bank,
      status: result.status,
      lastUpdate: result.lastUpdate,
      ledgerId: txId,
      transactionId: txId,
      message: "NPCI Aadhaar bank mapping status retrieved successfully",
    })
  }

  // 18. POST /api/apinice/gst-details
  if (pathName === "/api/apinice/gst-details" && req.method === "POST") {
    const auth = requireAuth(req, res, db)
    if (!auth) return true

    const svcConfig = getServiceConfig(
      db,
      "SVC-GST-DETAILS",
      10,
      "GST Number Details Verification",
    )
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

    let input = {}
    try {
      input = await parseJson(req)
    } catch {
      input = {}
    }

    const gst = String(input.gst || input.gstin || "").trim().toUpperCase()

    if (!gst || gst.length !== 15) {
      return respond(400, { error: "Valid 15-character GSTIN number is required (e.g. 24AAACC1206D1ZM)." })
    }

    let result
    try {
      result = await apiniceProvider.fetchGstDetails({ gst })
    } catch (apiErr) {
      return respond(400, {
        error: apiErr.message || "Failed to find GST details",
      })
    }

    const balanceBefore = Number(wallet.balance)
    const balanceAfter = Number((balanceBefore - requiredPrice).toFixed(2))
    wallet.balance = balanceAfter
    wallet.updatedAt = now()

    const txId = createId("TXN")
    const description = `GST Verification (${result.details?.legalName ? result.details.legalName + ", " : ""}GSTIN: ${gst})`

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
      serviceId: "SVC-GST-DETAILS",
      referenceId: gst,
      status: "success",
      createdAt: now(),
    }
    db.walletLedger.unshift(ledgerEntry)

    audit(db, auth.user, "SERVICE_PURCHASE", "wallet", txId, {
      serviceId: "SVC-GST-DETAILS",
      serviceName: svcConfig.name,
      amount: requiredPrice,
      balanceAfter,
      identifier: gst,
      legalName: result.details?.legalName,
      tradeName: result.details?.tradeName,
    })

    await saveDb(db)

    return respond(200, {
      ok: true,
      service: "SVC-GST-DETAILS",
      serviceName: svcConfig.name,
      debited: requiredPrice,
      balance: balanceAfter,
      data: result,
      gst,
      details: result.details,
      legalName: result.details?.legalName,
      tradeName: result.details?.tradeName,
      status: result.details?.status,
      ledgerId: txId,
      transactionId: txId,
      message: "GSTIN registration details retrieved successfully",
    })
  }

  // 19. POST /api/apinice/passport-verify
  if (pathName === "/api/apinice/passport-verify" && req.method === "POST") {
    const auth = requireAuth(req, res, db)
    if (!auth) return true

    const svcConfig = getServiceConfig(
      db,
      "SVC-PASSPORT-VERIFY",
      20,
      "Passport Details Verification",
    )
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

    let input = {}
    try {
      input = await parseJson(req)
    } catch {
      input = {}
    }

    const fileNo = String(input.fileNo || input.file_no || input.fileNumber || "").trim().toUpperCase()
    const dob = String(input.dob || input.dateOfBirth || "").trim()

    if (!fileNo) {
      return respond(400, { error: "Valid Passport File Number is required (e.g. CA1073849182390)." })
    }
    if (!dob) {
      return respond(400, { error: "Citizen Date of Birth (DD-MM-YYYY) is required." })
    }

    let result
    try {
      result = await apiniceProvider.verifyPassport({ fileNo, dob })
    } catch (apiErr) {
      return respond(400, {
        error: apiErr.message || "Failed to verify passport details",
      })
    }

    const balanceBefore = Number(wallet.balance)
    const balanceAfter = Number((balanceBefore - requiredPrice).toFixed(2))
    wallet.balance = balanceAfter
    wallet.updatedAt = now()

    const txId = createId("TXN")
    const description = `Passport Verification (${result.holderName ? result.holderName + ", " : ""}File: ${fileNo})`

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
      serviceId: "SVC-PASSPORT-VERIFY",
      referenceId: fileNo,
      status: "success",
      createdAt: now(),
    }
    db.walletLedger.unshift(ledgerEntry)

    audit(db, auth.user, "SERVICE_PURCHASE", "wallet", txId, {
      serviceId: "SVC-PASSPORT-VERIFY",
      serviceName: svcConfig.name,
      amount: requiredPrice,
      balanceAfter,
      identifier: fileNo,
      holderName: result.holderName,
      passportNumber: result.passportNumber,
    })

    await saveDb(db)

    return respond(200, {
      ok: true,
      service: "SVC-PASSPORT-VERIFY",
      serviceName: svcConfig.name,
      debited: requiredPrice,
      balance: balanceAfter,
      data: result,
      fileNo,
      holderName: result.holderName,
      passportNumber: result.passportNumber,
      dob: result.dob,
      applicationDate: result.applicationDate,
      ledgerId: txId,
      transactionId: txId,
      message: "Passport details verified successfully",
    })
  }

  // 20. POST /api/apinice/ifsc-details
  if (pathName === "/api/apinice/ifsc-details" && req.method === "POST") {
    const auth = requireAuth(req, res, db)
    if (!auth) return true

    const svcConfig = getServiceConfig(
      db,
      "SVC-IFSC-DETAILS",
      5,
      "Bank IFSC Code Details",
    )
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

    let input = {}
    try {
      input = await parseJson(req)
    } catch {
      input = {}
    }

    const ifsc = String(input.ifsc || input.ifscCode || input.ifsc_code || "").trim().toUpperCase()

    if (!ifsc || ifsc.length !== 11) {
      return respond(400, { error: "Valid 11-character Bank IFSC Code is required (e.g. SBIN0001234)." })
    }

    let result
    try {
      result = await apiniceProvider.lookupIfscDetails({ ifsc })
    } catch (apiErr) {
      return respond(400, {
        error: apiErr.message || "Failed to lookup bank IFSC details",
      })
    }

    const balanceBefore = Number(wallet.balance)
    const balanceAfter = Number((balanceBefore - requiredPrice).toFixed(2))
    wallet.balance = balanceAfter
    wallet.updatedAt = now()

    const txId = createId("TXN")
    const description = `Bank IFSC Lookup (${result.bank || "Bank"}, ${result.branch || "Branch"} - IFSC: ${ifsc})`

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
      serviceId: "SVC-IFSC-DETAILS",
      referenceId: ifsc,
      status: "success",
      createdAt: now(),
    }
    db.walletLedger.unshift(ledgerEntry)

    audit(db, auth.user, "SERVICE_PURCHASE", "wallet", txId, {
      serviceId: "SVC-IFSC-DETAILS",
      serviceName: svcConfig.name,
      amount: requiredPrice,
      balanceAfter,
      identifier: ifsc,
      bank: result.bank,
      branch: result.branch,
      city: result.city,
    })

    await saveDb(db)

    return respond(200, {
      ok: true,
      service: "SVC-IFSC-DETAILS",
      serviceName: svcConfig.name,
      debited: requiredPrice,
      balance: balanceAfter,
      data: result,
      ifsc,
      bank: result.bank,
      branch: result.branch,
      city: result.city,
      district: result.district,
      state: result.state,
      address: result.address,
      contact: result.contact,
      micr: result.micr,
      imps: result.imps,
      neft: result.neft,
      rtgs: result.rtgs,
      upi: result.upi,
      ledgerId: txId,
      transactionId: txId,
      message: "Bank IFSC details fetched successfully",
    })
  }

  // 21. POST /api/apinice/electric-bill-pdf
  if (pathName === "/api/apinice/electric-bill-pdf" && req.method === "POST") {
    const auth = requireAuth(req, res, db)
    if (!auth) return true

    const svcConfig = getServiceConfig(
      db,
      "SVC-ELECTRIC-BILL",
      15,
      "Electricity Bill PDF Download",
    )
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

    let input = {}
    try {
      input = await parseJson(req)
    } catch {
      input = {}
    }

    const caNumber = String(
      input.caNumber || input.ca_number || input.consumerNumber || input.consumer_no || "",
    ).trim().toUpperCase()

    if (!caNumber) {
      return respond(400, { error: "Valid Consumer / CA Number is required." })
    }

    let result
    try {
      result = await apiniceProvider.downloadElectricBillPdf({ caNumber })
    } catch (apiErr) {
      return respond(400, {
        error: apiErr.message || "Failed to download electricity bill PDF",
      })
    }

    const balanceBefore = Number(wallet.balance)
    const balanceAfter = Number((balanceBefore - requiredPrice).toFixed(2))
    wallet.balance = balanceAfter
    wallet.updatedAt = now()

    const txId = createId("TXN")
    const description = `Electricity Bill PDF Download (CA No: ${caNumber})`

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
      serviceId: "SVC-ELECTRIC-BILL",
      referenceId: caNumber,
      status: "success",
      createdAt: now(),
    }
    db.walletLedger.unshift(ledgerEntry)

    audit(db, auth.user, "SERVICE_PURCHASE", "wallet", txId, {
      serviceId: "SVC-ELECTRIC-BILL",
      serviceName: svcConfig.name,
      amount: requiredPrice,
      balanceAfter,
      identifier: caNumber,
    })

    await saveDb(db)

    return respond(200, {
      ok: true,
      service: "SVC-ELECTRIC-BILL",
      serviceName: svcConfig.name,
      debited: requiredPrice,
      balance: balanceAfter,
      caNumber,
      pdf: result.pdf,
      data: result,
      ledgerId: txId,
      transactionId: txId,
      message: "Electricity bill PDF downloaded successfully",
    })
  }

  // 22. POST /api/apinice/find-pan
  if (pathName === "/api/apinice/find-pan" && req.method === "POST") {
    const auth = requireAuth(req, res, db)
    if (!auth) return true

    const svcConfig = getServiceConfig(
      db,
      "SVC-PAN-FIND",
      20,
      "PAN Find by Aadhaar",
    )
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

    let input = {}
    try {
      input = await parseJson(req)
    } catch {
      input = {}
    }

    const aadhaarNo = String(
      input.aadhaarNo || input.aadhaar_no || input.aadhaar || "",
    ).replace(/\s+/g, "")

    if (!aadhaarNo || aadhaarNo.length !== 12 || !/^\d{12}$/.test(aadhaarNo)) {
      return respond(400, { error: "Valid 12-digit Aadhaar number is required." })
    }

    let result
    try {
      result = await apiniceProvider.findPanByAadhaar({ aadhaarNo, provider: input.provider || "zone" })
    } catch (apiErr) {
      return respond(400, {
        error: apiErr.message || "Failed to find PAN by Aadhaar",
      })
    }

    const balanceBefore = Number(wallet.balance)
    const balanceAfter = Number((balanceBefore - requiredPrice).toFixed(2))
    wallet.balance = balanceAfter
    wallet.updatedAt = now()

    const txId = createId("TXN")
    const maskedAadhaar = `XXXX-XXXX-${aadhaarNo.slice(-4)}`
    const description = `Instant PAN Find (${result.panNumber ? result.panNumber + " - " : ""}${maskedAadhaar})`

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
      serviceId: "SVC-PAN-FIND",
      referenceId: result.panNumber || aadhaarNo,
      status: "success",
      createdAt: now(),
    }
    db.walletLedger.unshift(ledgerEntry)

    audit(db, auth.user, "SERVICE_PURCHASE", "wallet", txId, {
      serviceId: "SVC-PAN-FIND",
      serviceName: svcConfig.name,
      amount: requiredPrice,
      balanceAfter,
      identifier: maskedAadhaar,
      panNumber: result.panNumber,
      fullName: result.fullName,
    })

    await saveDb(db)

    return respond(200, {
      ok: true,
      service: "SVC-PAN-FIND",
      serviceName: svcConfig.name,
      debited: requiredPrice,
      balance: balanceAfter,
      panNumber: result.panNumber,
      fullName: result.fullName,
      maskedAadhaar,
      aadhaar: maskedAadhaar,
      data: result,
      ledgerId: txId,
      transactionId: txId,
      message: "PAN found successfully",
    })
  }

  // 23. POST /api/apinice/pan-details
  if (pathName === "/api/apinice/pan-details" && req.method === "POST") {
    const auth = requireAuth(req, res, db)
    if (!auth) return true

    const svcConfig = getServiceConfig(
      db,
      "SVC-PAN-DETAILS",
      15,
      "PAN Details Verification",
    )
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

    let input = {}
    try {
      input = await parseJson(req)
    } catch {
      input = {}
    }

    const panNo = String(
      input.panNo || input.pan_no || input.pan || input.panno || "",
    ).trim().toUpperCase()

    if (!panNo || !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(panNo)) {
      return respond(400, { error: "Valid 10-character PAN number is required (e.g. ABCDE1234F)." })
    }

    let result
    try {
      result = await apiniceProvider.verifyPanDetails({ panNo })
    } catch (apiErr) {
      return respond(400, {
        error: apiErr.message || "Failed to verify PAN details",
      })
    }

    const balanceBefore = Number(wallet.balance)
    const balanceAfter = Number((balanceBefore - requiredPrice).toFixed(2))
    wallet.balance = balanceAfter
    wallet.updatedAt = now()

    const txId = createId("TXN")
    const description = `PAN Details Verification (${result.name ? result.name + ", " : ""}${panNo})`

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
      serviceId: "SVC-PAN-DETAILS",
      referenceId: panNo,
      status: "success",
      createdAt: now(),
    }
    db.walletLedger.unshift(ledgerEntry)

    audit(db, auth.user, "SERVICE_PURCHASE", "wallet", txId, {
      serviceId: "SVC-PAN-DETAILS",
      serviceName: svcConfig.name,
      amount: requiredPrice,
      balanceAfter,
      identifier: panNo,
      name: result.name,
      fatherName: result.fatherName,
    })

    await saveDb(db)

    return respond(200, {
      ok: true,
      service: "SVC-PAN-DETAILS",
      serviceName: svcConfig.name,
      debited: requiredPrice,
      balance: balanceAfter,
      panNumber: result.panNumber,
      name: result.name,
      fatherName: result.fatherName,
      dob: result.dob,
      gender: result.gender,
      data: result,
      ledgerId: txId,
      transactionId: txId,
      message: "PAN details verified successfully",
    })
  }

  // 23. POST /api/apinice/voter-manual-pdf

  return false
}
