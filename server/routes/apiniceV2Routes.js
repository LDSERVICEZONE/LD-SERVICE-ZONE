import { parseJson } from "../lib/http.js"
import { createId, now } from "../lib/ids.js"
import { apiniceProvider } from "../services/apiniceProvider.js"
import { getServiceConfig } from "../data/apiniceServices.js"

export async function handleApiniceV2Routes({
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
  if (pathName === "/api/apinice/voter-manual-pdf" && req.method === "POST") {
    const auth = requireAuth(req, res, db)
    if (!auth) return true

    const svcConfig = getServiceConfig(
      db,
      "SVC-VOTER-MANUAL-PDF",
      25,
      "Voter Manual PDF Instant (v2)"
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

    const epicNo = String(input.epic_no || input.epic || "").trim().toUpperCase()
    const name = String(input.name || "").trim().toUpperCase()
    const gender = String(input.gender || "").trim().toUpperCase()
    const fatherName = String(input.father_name || input.fatherName || "").trim()
    const tahshil = String(input.tahshil || "").trim()
    const address = String(input.address || "").trim()
    const language = String(input.language || "HI").trim().toUpperCase()
    const photoBase64 = String(input.photoBase64 || input.imageBase64 || input.photo || "").trim()

    if (!epicNo) {
      return respond(400, { error: "Voter EPIC / ID Number is required." })
    }
    if (!name) {
      return respond(400, { error: "Voter full name in English is required." })
    }
    if (!gender) {
      return respond(400, { error: "Gender is required (MALE, FEMALE, or OTHER)." })
    }
    if (!fatherName) {
      return respond(400, { error: "Father or Husband name in English is required." })
    }
    if (!tahshil) {
      return respond(400, { error: "Tahshil / Block name is required." })
    }
    if (!address) {
      return respond(400, { error: "Full address in English is required." })
    }
    if (!photoBase64) {
      return respond(400, { error: "Applicant photo is required (JPEG/PNG, max 2MB)." })
    }

    let result
    try {
      result = await apiniceProvider.generateVoterManualPdf({
        epic_no: epicNo,
        name,
        gender,
        father_name: fatherName,
        tahshil,
        address,
        language,
        photoBase64,
        name_local: input.name_local,
        age: input.age,
        gender_local: input.gender_local,
        father_type: input.father_type,
        father_name_local: input.father_name_local,
        dob_local: input.dob_local,
        district: input.district,
        assembly_no_name: input.assembly_no_name,
        assembly_no_name_local: input.assembly_no_name_local,
        part_no: input.part_no,
        part_name: input.part_name,
        part_name_local: input.part_name_local,
        address_local: input.address_local,
      })
    } catch (apiErr) {
      return respond(400, {
        error: apiErr.message || "Failed to generate Voter ID manual card PDF.",
      })
    }

    const balanceBefore = Number(wallet.balance)
    const balanceAfter = Number((balanceBefore - requiredPrice).toFixed(2))
    wallet.balance = balanceAfter
    wallet.updatedAt = now()

    const txId = createId("TXN")
    const description = `Voter Manual PDF Instant (${epicNo})`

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
      serviceId: "SVC-VOTER-MANUAL-PDF",
      referenceId: epicNo,
      status: "success",
      createdAt: now(),
    }
    db.walletLedger.unshift(ledgerEntry)

    audit(db, auth.user, "SERVICE_PURCHASE", "wallet", txId, {
      serviceId: "SVC-VOTER-MANUAL-PDF",
      serviceName: svcConfig.name,
      amount: requiredPrice,
      balanceAfter,
      identifier: epicNo,
      name,
      language,
    })

    await saveDb(db)

    return respond(200, {
      ok: true,
      service: "SVC-VOTER-MANUAL-PDF",
      serviceName: svcConfig.name,
      debited: requiredPrice,
      balance: balanceAfter,
      epicNo,
      name,
      pdfUrl: result.pdfUrl,
      pdfBase64: result.pdfBase64,
      data: result,
      ledgerId: txId,
      transactionId: txId,
      message: "Voter card manual PDF generated successfully",
    })
  }

  // 24. POST /api/apinice/aadhar-manual
  if (pathName === "/api/apinice/aadhar-manual" && req.method === "POST") {
    const auth = requireAuth(req, res, db)
    if (!auth) return true

    const svcConfig = getServiceConfig(
      db,
      "SVC-AADHAAR-MANUAL",
      25,
      "Aadhaar Manual Print (v2)"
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

    const aadharno = String(input.aadharno || input.aadhaar || "").trim().replace(/\D/g, "")
    const name = String(input.name || "").trim()
    const fathername = String(input.fathername || input.father_name || "").trim()
    const dobadhar = String(input.dobadhar || input.dob || "").trim()
    const gender = String(input.gender || "Male").trim()
    const houseno = String(input.houseno || "").trim()
    const streetlocality = String(input.streetlocality || input.street || "").trim()
    const vtcandpost = String(input.vtcandpost || input.vtc || "").trim()
    const city = String(input.city || "").trim()
    const state = String(input.state || "").trim()
    const pincode = String(input.pincode || "").trim().replace(/\D/g, "")
    const language = String(input.language || "HI").trim().toUpperCase()
    const namelocal = String(input.namelocal || "").trim()
    const addresslocal = String(input.addresslocal || "").trim()
    const photoBase64 = String(input.photoBase64 || input.imageBase64 || input.photo || "").trim()

    if (!aadharno || aadharno.length !== 12) {
      return respond(400, { error: "Valid 12-digit Aadhaar number is required." })
    }
    if (!name) {
      return respond(400, { error: "Full name in English is required." })
    }
    if (!fathername) {
      return respond(400, { error: "Father/Guardian name in English is required." })
    }
    if (!dobadhar) {
      return respond(400, { error: "Date of birth is required." })
    }
    if (!houseno) {
      return respond(400, { error: "House/Building number is required." })
    }
    if (!streetlocality) {
      return respond(400, { error: "Street/Locality name is required." })
    }
    if (!vtcandpost) {
      return respond(400, { error: "Village/Town/Post Office is required." })
    }
    if (!city) {
      return respond(400, { error: "City or District name is required." })
    }
    if (!state) {
      return respond(400, { error: "State name is required." })
    }
    if (!pincode || pincode.length !== 6) {
      return respond(400, { error: "Valid 6-digit PIN code is required." })
    }
    if (!namelocal) {
      return respond(400, { error: "Name in local language script is required." })
    }
    if (!addresslocal) {
      return respond(400, { error: "Full address in local language script is required." })
    }
    if (!photoBase64) {
      return respond(400, { error: "Applicant photo is required (JPEG/PNG, max 2MB)." })
    }

    let result
    try {
      result = await apiniceProvider.generateAadhaarManual({
        aadharno,
        name,
        fathername,
        dobadhar,
        gender,
        houseno,
        streetlocality,
        vtcandpost,
        city,
        state,
        pincode,
        address: input.address,
        language,
        namelocal,
        birththithilocal: input.birththithilocal,
        genderlocal: input.genderlocal,
        addresslocal,
        photoBase64,
      })
    } catch (apiErr) {
      return respond(400, {
        error: apiErr.message || "Failed to generate Aadhaar card manual print PDF.",
      })
    }

    const balanceBefore = Number(wallet.balance)
    const balanceAfter = Number((balanceBefore - requiredPrice).toFixed(2))
    wallet.balance = balanceAfter
    wallet.updatedAt = now()

    const txId = createId("TXN")
    const description = `Aadhaar Manual Print (XXXX-XXXX-${aadharno.slice(-4)})`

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
      serviceId: "SVC-AADHAAR-MANUAL",
      referenceId: aadharno,
      status: "success",
      createdAt: now(),
    }
    db.walletLedger.unshift(ledgerEntry)

    audit(db, auth.user, "SERVICE_PURCHASE", "wallet", txId, {
      serviceId: "SVC-AADHAAR-MANUAL",
      serviceName: svcConfig.name,
      amount: requiredPrice,
      balanceAfter,
      identifier: `XXXX-XXXX-${aadharno.slice(-4)}`,
      name,
      language,
    })

    await saveDb(db)

    return respond(200, {
      ok: true,
      service: "SVC-AADHAAR-MANUAL",
      serviceName: svcConfig.name,
      debited: requiredPrice,
      balance: balanceAfter,
      aadhaarNo: aadharno,
      name,
      pdfUrl: result.pdfUrl,
      pdfBase64: result.pdfBase64,
      image: result.image,
      data: result,
      ledgerId: txId,
      transactionId: txId,
      message: "Aadhaar card manual print PDF generated successfully",
    })
  }

  // 25. POST /api/apinice/pan-print-v2
  if (pathName === "/api/apinice/pan-print-v2" && req.method === "POST") {
    const auth = requireAuth(req, res, db)
    if (!auth) return true

    const svcConfig = getServiceConfig(
      db,
      "SVC-PAN-PRINT-V2",
      25,
      "PAN Card High-Res Manual Print (v2)"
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

    const pan = String(input.pan || input.panno || "").trim().toUpperCase().replace(/\s+/g, "")
    const name = String(input.name || "").trim()
    const father_name = String(input.father_name || input.fatherName || "").trim()
    const dob = String(input.dob || "").trim()
    const gender = String(input.gender || "Male").trim()
    const pan_type = String(input.pan_type || "UTI-NONMINOR").trim().toUpperCase()
    const photoBase64 = String(input.photoBase64 || input.photo || "").trim()
    const signatureBase64 = String(input.signatureBase64 || input.signature || "").trim()

    if (!pan || !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(pan)) {
      return respond(400, { error: "Valid 10-character PAN number is required (e.g. ABCDE1234F)." })
    }
    if (!name) {
      return respond(400, { error: "Full name on PAN Card is required." })
    }
    if (!father_name) {
      return respond(400, { error: "Father's name on PAN Card is required." })
    }
    if (!dob) {
      return respond(400, { error: "Date of birth is required." })
    }
    if (!photoBase64) {
      return respond(400, { error: "Applicant photo is required." })
    }

    const isMinor = pan_type.includes("MINOR") && !pan_type.includes("NONMINOR")
    if (!isMinor && !signatureBase64) {
      return respond(400, { error: "Applicant signature is required for adult / NONMINOR cards." })
    }

    let result
    try {
      result = await apiniceProvider.generatePanCardPrintV2({
        pan,
        name,
        father_name,
        dob,
        gender,
        pan_type,
        photoBase64,
        signatureBase64,
      })
    } catch (apiErr) {
      return respond(400, {
        error: apiErr.message || "Failed to generate PAN card manual print.",
      })
    }

    const balanceBefore = Number(wallet.balance)
    const balanceAfter = Number((balanceBefore - requiredPrice).toFixed(2))
    wallet.balance = balanceAfter
    wallet.updatedAt = now()

    const txId = createId("TXN")
    const description = `PAN Card Manual Print (${pan} - ${pan_type})`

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
      serviceId: "SVC-PAN-PRINT-V2",
      referenceId: pan,
      status: "success",
      createdAt: now(),
    }
    db.walletLedger.unshift(ledgerEntry)

    audit(db, auth.user, "SERVICE_PURCHASE", "wallet", txId, {
      serviceId: "SVC-PAN-PRINT-V2",
      serviceName: svcConfig.name,
      amount: requiredPrice,
      balanceAfter,
      identifier: pan,
      name,
      pan_type,
    })

    await saveDb(db)

    return respond(200, {
      ok: true,
      service: "SVC-PAN-PRINT-V2",
      serviceName: svcConfig.name,
      debited: requiredPrice,
      balance: balanceAfter,
      panNumber: pan,
      name,
      panType: pan_type,
      pdfUrl: result.pdfUrl,
      pdfBase64: result.pdfBase64,
      data: result,
      ledgerId: txId,
      transactionId: txId,
      message: "High-resolution PAN card print generated successfully",
    })
  }

  // 25. POST /api/apinice/gst-to-pan
  if (pathName === "/api/apinice/gst-to-pan" && req.method === "POST") {
    const auth = requireAuth(req, res, db)
    if (!auth) return true

    let input = {}
    try {
      input = await parseJson(req)
    } catch {
      input = {}
    }

    const gst = String(input.gst || input.gstin || "").trim().toUpperCase().replace(/\s+/g, "")
    if (!gst || gst.length !== 15) {
      return respond(400, { error: "Valid 15-character GSTIN number is required (e.g. 24AAACC1206D1ZM)." })
    }

    const svcConfig = getServiceConfig(
      db,
      "SVC-GST-TO-PAN",
      15,
      "GST to PAN Verification"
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

    let result
    try {
      result = await apiniceProvider.fetchGstToPan({ gst })
    } catch (apiErr) {
      return respond(400, {
        error: apiErr.message || "Failed to find linked PAN from GST number.",
      })
    }

    const balanceBefore = Number(wallet.balance)
    const balanceAfter = Number((balanceBefore - requiredPrice).toFixed(2))
    wallet.balance = balanceAfter
    wallet.updatedAt = now()

    const txId = createId("TXN")
    const description = `GST to PAN Verification (GSTIN: ${gst}, PAN: ${result.pan})`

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
      serviceId: "SVC-GST-TO-PAN",
      referenceId: gst,
      status: "success",
      createdAt: now(),
    })

    audit(db, auth.user, "SERVICE_PURCHASE", "wallet", txId, {
      serviceId: "SVC-GST-TO-PAN",
      serviceName: svcConfig.name,
      amount: requiredPrice,
      balanceAfter,
      identifier: gst,
      pan: result.pan,
    })

    await saveDb(db)

    return respond(200, {
      ok: true,
      service: "SVC-GST-TO-PAN",
      serviceId: "SVC-GST-TO-PAN",
      serviceName: svcConfig.name,
      debited: requiredPrice,
      balance: balanceAfter,
      gst,
      pan: result.pan,
      data: result,
      ledgerId: txId,
      transactionId: txId,
      message: "GST to PAN linked record retrieved successfully",
    })
  }

  // 26. POST /api/apinice/pan-to-gst
  if (pathName === "/api/apinice/pan-to-gst" && req.method === "POST") {
    const auth = requireAuth(req, res, db)
    if (!auth) return true

    let input = {}
    try {
      input = await parseJson(req)
    } catch {
      input = {}
    }

    const pan = String(input.pan || input.panno || "").trim().toUpperCase().replace(/\s+/g, "")
    if (!pan || !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(pan)) {
      return respond(400, { error: "Valid 10-character PAN number is required (e.g. ABCDE1234F)." })
    }

    const svcConfig = getServiceConfig(
      db,
      "SVC-PAN-TO-GST",
      10,
      "PAN to GST Verification"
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

    let result
    try {
      result = await apiniceProvider.fetchPanToGst({ pan })
    } catch (apiErr) {
      return respond(400, {
        error: apiErr.message || "Failed to find registered GST numbers for this PAN.",
      })
    }

    const balanceBefore = Number(wallet.balance)
    const balanceAfter = Number((balanceBefore - requiredPrice).toFixed(2))
    wallet.balance = balanceAfter
    wallet.updatedAt = now()

    const txId = createId("TXN")
    const description = `PAN to GST Verification (PAN: ${pan}, ${result.count || 0} GSTINs found)`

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
      serviceId: "SVC-PAN-TO-GST",
      referenceId: pan,
      status: "success",
      createdAt: now(),
    })

    audit(db, auth.user, "SERVICE_PURCHASE", "wallet", txId, {
      serviceId: "SVC-PAN-TO-GST",
      serviceName: svcConfig.name,
      amount: requiredPrice,
      balanceAfter,
      identifier: pan,
      gstCount: result.count,
    })

    await saveDb(db)

    return respond(200, {
      ok: true,
      service: "SVC-PAN-TO-GST",
      serviceId: "SVC-PAN-TO-GST",
      serviceName: svcConfig.name,
      debited: requiredPrice,
      balance: balanceAfter,
      pan,
      count: result.count,
      items: result.items,
      data: result,
      ledgerId: txId,
      transactionId: txId,
      message: `Found ${result.count} registered GSTIN records for PAN ${pan}`,
    })
  }

  // 27. POST /api/apinice/pan-to-aadhaar
  if (pathName === "/api/apinice/pan-to-aadhaar" && req.method === "POST") {
    const auth = requireAuth(req, res, db)
    if (!auth) return true

    let input = {}
    try {
      input = await parseJson(req)
    } catch {
      input = {}
    }

    const pan = String(input.pan || input.panno || "").trim().toUpperCase().replace(/\s+/g, "")
    if (!pan || !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(pan)) {
      return respond(400, { error: "Valid 10-character PAN number is required (e.g. ABCDE1234F)." })
    }

    const svcConfig = getServiceConfig(
      db,
      "SVC-PAN-TO-AADHAAR",
      20,
      "PAN to Aadhaar Find"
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

    let result
    try {
      result = await apiniceProvider.fetchPanToAadhaar({ pan })
    } catch (apiErr) {
      return respond(400, {
        error: apiErr.message || "Failed to find linked Aadhaar number for this PAN.",
      })
    }

    const balanceBefore = Number(wallet.balance)
    const balanceAfter = Number((balanceBefore - requiredPrice).toFixed(2))
    wallet.balance = balanceAfter
    wallet.updatedAt = now()

    const txId = createId("TXN")
    const description = `PAN to Aadhaar Number Find (PAN: ${pan})`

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
      serviceId: "SVC-PAN-TO-AADHAAR",
      referenceId: pan,
      status: "success",
      createdAt: now(),
    })

    audit(db, auth.user, "SERVICE_PURCHASE", "wallet", txId, {
      serviceId: "SVC-PAN-TO-AADHAAR",
      serviceName: svcConfig.name,
      amount: requiredPrice,
      balanceAfter,
      identifier: pan,
    })

    await saveDb(db)

    return respond(200, {
      ok: true,
      service: "SVC-PAN-TO-AADHAAR",
      serviceId: "SVC-PAN-TO-AADHAAR",
      serviceName: svcConfig.name,
      debited: requiredPrice,
      balance: balanceAfter,
      pan,
      aadhaar: result.aadhaar,
      maskedAadhaar: result.maskedAadhaar || result.aadhaar,
      name: result.name,
      data: result,
      ledgerId: txId,
      transactionId: txId,
      message: "Linked Aadhaar number retrieved successfully",
    })
  }

  // 28. Mobile to RC Find
  if ((pathName === "/api/apinice/mobile-to-rc" || pathName === "/api/apinice/mobile_to_rc") && req.method === "POST") {
    const auth = requireAuth(req, res, db)
    if (!auth) return true

    let payload = {}
    try {
      payload = await parseJson(req)
    } catch {
      payload = {}
    }

    const mobile = String(payload.mobile || payload.mobileNumber || payload.contact || "").replace(/\D/g, "")
    if (!mobile || mobile.length !== 10) {
      return respond(400, { error: "Valid 10-digit mobile number is required (e.g. 9876543210)." })
    }

    const svcConfig = getServiceConfig(db, "SVC-MOBILE-TO-RC", 20, "Mobile to RC Find")
    if (svcConfig.status === "disabled") {
      return respond(403, { error: `${svcConfig.name} is temporarily disabled by admin. Please try again later.` })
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

    let result
    try {
      result = await apiniceProvider.lookupMobileToRc({ mobile })
    } catch (apiErr) {
      wallet.balance = balanceBefore
      wallet.updatedAt = now()
      return respond(400, {
        error: apiErr.message || "No vehicle RC records found for this mobile number.",
      })
    }

    const txId = createId("TXN")
    const description = `Mobile to RC Find (Mobile: ${mobile})`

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
      serviceId: "SVC-MOBILE-TO-RC",
      referenceId: mobile,
      status: "success",
      createdAt: now(),
    })

    audit(db, auth.user, "SERVICE_PURCHASE", "wallet", txId, {
      serviceId: "SVC-MOBILE-TO-RC",
      serviceName: svcConfig.name,
      amount: requiredPrice,
      balanceAfter,
      identifier: mobile,
    })

    await saveDb(db)

    return respond(200, {
      ok: true,
      service: "SVC-MOBILE-TO-RC",
      serviceId: "SVC-MOBILE-TO-RC",
      serviceName: svcConfig.name,
      debited: requiredPrice,
      balance: balanceAfter,
      mobile,
      count: result.count,
      rcNumbers: result.rcNumbers,
      data: result,
      ledgerId: txId,
      transactionId: txId,
      message: `Found ${result.count} registered vehicles for mobile ${mobile}`,
    })
  }

  // 29. PAN Card Address Details
  if ((pathName === "/api/apinice/pan-address-details" || pathName === "/api/apinice/pan_address_details") && req.method === "POST") {
    const auth = requireAuth(req, res, db)
    if (!auth) return true

    let payload = {}
    try {
      payload = await parseJson(req)
    } catch {
      payload = {}
    }

    const pan = String(payload.pan || payload.panno || payload.panNumber || "").replace(/[\s-]/g, "").toUpperCase()
    if (!pan || !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(pan)) {
      return respond(400, { error: "Valid 10-character PAN number is required (e.g. ABCDE1234F)." })
    }

    const svcConfig = getServiceConfig(db, "SVC-PAN-ADDRESS-DETAILS", 15, "PAN Card Address Details")
    if (svcConfig.status === "disabled") {
      return respond(403, { error: `${svcConfig.name} is temporarily disabled by admin. Please try again later.` })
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

    let result
    try {
      result = await apiniceProvider.fetchPanAddressDetails({ pan })
    } catch (apiErr) {
      wallet.balance = balanceBefore
      wallet.updatedAt = now()
      return respond(400, {
        error: apiErr.message || "Failed to retrieve address details for this PAN card.",
      })
    }

    const txId = createId("TXN")
    const description = `PAN Card Address Details (PAN: ${pan})`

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
      serviceId: "SVC-PAN-ADDRESS-DETAILS",
      referenceId: pan,
      status: "success",
      createdAt: now(),
    })

    audit(db, auth.user, "SERVICE_PURCHASE", "wallet", txId, {
      serviceId: "SVC-PAN-ADDRESS-DETAILS",
      serviceName: svcConfig.name,
      amount: requiredPrice,
      balanceAfter,
      identifier: pan,
    })

    await saveDb(db)

    return respond(200, {
      ok: true,
      service: "SVC-PAN-ADDRESS-DETAILS",
      serviceId: "SVC-PAN-ADDRESS-DETAILS",
      serviceName: svcConfig.name,
      debited: requiredPrice,
      balance: balanceAfter,
      pan,
      fullName: result.fullName,
      dob: result.dob,
      category: result.category,
      aadhaarLinked: result.aadhaarLinked,
      maskedAadhaar: result.maskedAadhaar,
      email: result.email,
      phone: result.phone,
      address: result.address,
      data: result,
      ledgerId: txId,
      transactionId: txId,
      message: "PAN address details retrieved successfully",
    })
  }

  // 30. PAN Card Details by PAN Image (OCR)
  if ((pathName === "/api/apinice/pan-ocr" || pathName === "/api/apinice/pan_ocr") && req.method === "POST") {
    const auth = requireAuth(req, res, db)
    if (!auth) return true

    let payload = {}
    try {
      payload = await parseJson(req)
    } catch {
      payload = {}
    }

    const photoBase64 = String(payload.photoBase64 || payload.image || payload.pan_image || "").trim()
    if (!photoBase64) {
      return respond(400, { error: "PAN card photo image (JPEG/PNG) is required." })
    }

    const svcConfig = getServiceConfig(db, "SVC-PAN-OCR", 15, "PAN Card Details by PAN Image")
    if (svcConfig.status === "disabled") {
      return respond(403, { error: `${svcConfig.name} is temporarily disabled by admin. Please try again later.` })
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

    let result
    try {
      result = await apiniceProvider.extractPanFromImage({
        photoBase64,
        mimeType: payload.mimeType || "image/jpeg",
      })
    } catch (apiErr) {
      wallet.balance = balanceBefore
      wallet.updatedAt = now()
      return respond(400, {
        error: apiErr.message || "Failed to extract PAN card details from the uploaded image.",
      })
    }

    const txId = createId("TXN")
    const description = `PAN Details by Image OCR (${result.panNumber || "Extracted"})`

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
      serviceId: "SVC-PAN-OCR",
      referenceId: result.panNumber || txId,
      status: "success",
      createdAt: now(),
    })

    audit(db, auth.user, "SERVICE_PURCHASE", "wallet", txId, {
      serviceId: "SVC-PAN-OCR",
      serviceName: svcConfig.name,
      amount: requiredPrice,
      balanceAfter,
      identifier: result.panNumber,
    })

    await saveDb(db)

    return respond(200, {
      ok: true,
      service: "SVC-PAN-OCR",
      serviceId: "SVC-PAN-OCR",
      serviceName: svcConfig.name,
      debited: requiredPrice,
      balance: balanceAfter,
      panNumber: result.panNumber,
      name: result.name,
      fatherName: result.fatherName,
      dob: result.dob,
      confidence: result.confidence,
      data: result,
      ledgerId: txId,
      transactionId: txId,
      message: "PAN card details extracted from image successfully",
    })
  }

  

  // =========================================================
  // EXPANDED 40 APINICE DIGITAL CITIZEN & INTELLIGENCE SERVICES
  // =========================================================

  return false
}
