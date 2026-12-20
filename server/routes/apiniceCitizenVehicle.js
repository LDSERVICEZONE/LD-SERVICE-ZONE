import { parseJson } from "../lib/http.js"
import { createId, now } from "../lib/ids.js"
import { apiniceProvider } from "../services/apiniceProvider.js"
import { getServiceConfig } from "../data/apiniceServices.js"

export async function handleApiniceCitizenVehicleRoutes({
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
  if (pathName === "/api/apinice/rc-print" && req.method === "POST") {
    return executePrintTransaction({
      serviceId: "SVC-RC-PRINT",
      fallbackPrice: 30,
      fallbackName: "RC Smart Card Print",
      descriptionPrefix: "Vehicle RC Print",
      executor: async (input) => {
        const rcno = String(input.rcno || "").trim()
        if (!rcno) throw new Error("Vehicle Registration Number (RC Number) is required")
        const cardtype = String(input.cardtype || "2")
        const chiptype = String(input.chiptype || "1")
        const res = await apiniceProvider.printRc({ rcno, cardtype, chiptype })
        return { ...res, identifier: rcno }
      },
    })
  }

  // 3. POST /api/apinice/dl-print
  if (pathName === "/api/apinice/dl-print" && req.method === "POST") {
    return executePrintTransaction({
      serviceId: "SVC-DL-PRINT",
      fallbackPrice: 25,
      fallbackName: "Driving Licence Print",
      descriptionPrefix: "Driving Licence Print",
      executor: async (input) => {
        const dlno = String(input.dlno || "").trim()
        const dob = String(input.dob || "").trim()
        if (!dlno) throw new Error("Driving Licence Number is required")
        if (!dob) throw new Error("Date of Birth is required")
        const cardtype = String(input.cardtype || "1")
        const res = await apiniceProvider.printDl({ dlno, dob, cardtype })
        return { ...res, identifier: dlno }
      },
    })
  }

  // 4. POST /api/apinice/ration-print
  if (pathName === "/api/apinice/ration-print" && req.method === "POST") {
    return executePrintTransaction({
      serviceId: "SVC-RATION-PRINT",
      fallbackPrice: 25,
      fallbackName: "Ration Card Print",
      descriptionPrefix: "Ration Card Print",
      executor: async (input) => {
        const rationno = String(input.rationno || "").trim()
        if (!rationno) throw new Error("Ration Card Number is required")
        const card_type = String(input.card_type || "1")
        const res = await apiniceProvider.printRation({ rationno, card_type })
        return { ...res, identifier: rationno }
      },
    })
  }

  // 5. POST /api/apinice/vehicle-challan
  if (pathName === "/api/apinice/vehicle-challan" && req.method === "POST") {
    const auth = requireAuth(req, res, db)
    if (!auth) return true

    const svcConfig = getServiceConfig(
      db,
      "SVC-VEHICLE-CHALLAN",
      15,
      "Vehicle e-Challan Check",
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

    const vehicleNumber = String(
      input.vehicle || input.vehicleNumber || input.rcno || "",
    )
      .trim()
      .toUpperCase()
      .replace(/\s+/g, "")

    if (!vehicleNumber) {
      return respond(400, { error: "Vehicle registration number is required." })
    }

    let result
    try {
      result = await apiniceProvider.checkVehicleChallan(vehicleNumber)
    } catch (apiErr) {
      return respond(400, {
        error: apiErr.message || "Failed to query vehicle challan from provider",
      })
    }

    // Provider call succeeded — atomically debit wallet and append to immutable ledger
    const balanceBefore = Number(wallet.balance)
    const balanceAfter = Number((balanceBefore - requiredPrice).toFixed(2))
    wallet.balance = balanceAfter
    wallet.updatedAt = now()

    const txId = createId("TXN")
    const description = `Vehicle e-Challan Check (${vehicleNumber})`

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
      serviceId: "SVC-VEHICLE-CHALLAN",
      referenceId: vehicleNumber,
      status: "success",
      createdAt: now(),
    }
    db.walletLedger.unshift(ledgerEntry)

    audit(db, auth.user, "SERVICE_PURCHASE", "wallet", txId, {
      serviceId: "SVC-VEHICLE-CHALLAN",
      serviceName: svcConfig.name,
      amount: requiredPrice,
      balanceAfter,
      identifier: vehicleNumber,
      challanCount: result.challanCount,
      totalAmount: result.totalAmount,
    })

    await saveDb(db)

    return respond(200, {
      ok: true,
      service: "SVC-VEHICLE-CHALLAN",
      serviceName: svcConfig.name,
      debited: requiredPrice,
      balance: balanceAfter,
      data: result,
      ledgerId: txId,
      transactionId: txId,
      message: `${svcConfig.name} completed successfully`,
    })
  }

  // 6. POST /api/apinice/abha-card
  if (pathName === "/api/apinice/abha-card" && req.method === "POST") {
    const auth = requireAuth(req, res, db)
    if (!auth) return true

    const svcConfig = getServiceConfig(
      db,
      "SVC-ABHA-CARD",
      35,
      "ABHA Health Card Print",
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

    const uidNumber = String(
      input.uidNumber || input.aadhaar || input.aadhaarNo || "",
    )
      .trim()
      .replace(/[\s-]/g, "")
    const dob = String(input.dob || "").trim()

    if (!uidNumber || uidNumber.length !== 12) {
      return respond(400, {
        error: "Valid 12-digit Aadhaar / UID number is required.",
      })
    }
    if (!dob) {
      return respond(400, { error: "Date of Birth is required." })
    }

    let result
    try {
      result = await apiniceProvider.downloadAbhaCard({ uidNumber, dob })
    } catch (apiErr) {
      return respond(400, {
        error: apiErr.message || "Failed to download ABHA card from provider",
      })
    }

    // Provider call succeeded — atomically debit wallet and append to immutable ledger
    const balanceBefore = Number(wallet.balance)
    const balanceAfter = Number((balanceBefore - requiredPrice).toFixed(2))
    wallet.balance = balanceAfter
    wallet.updatedAt = now()

    const txId = createId("TXN")
    const description = `ABHA Health Card Print (UID: ${uidNumber.slice(0, 4)}XXXX${uidNumber.slice(8)})`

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
      serviceId: "SVC-ABHA-CARD",
      referenceId: uidNumber,
      status: "success",
      createdAt: now(),
    }
    db.walletLedger.unshift(ledgerEntry)

    audit(db, auth.user, "SERVICE_PURCHASE", "wallet", txId, {
      serviceId: "SVC-ABHA-CARD",
      serviceName: svcConfig.name,
      amount: requiredPrice,
      balanceAfter,
      identifier: uidNumber,
    })

    await saveDb(db)

    return respond(200, {
      ok: true,
      service: "SVC-ABHA-CARD",
      serviceName: svcConfig.name,
      debited: requiredPrice,
      balance: balanceAfter,
      data: result,
      imageBase64: result.imageBase64,
      pdf: result.pdf,
      ledgerId: txId,
      transactionId: txId,
      message: `${svcConfig.name} generated successfully`,
    })
  }

  // 7. POST /api/apinice/voter-verify
  if (pathName === "/api/apinice/voter-verify" && req.method === "POST") {
    const auth = requireAuth(req, res, db)
    if (!auth) return true

    const svcConfig = getServiceConfig(
      db,
      "SVC-VOTER-VERIFY",
      10,
      "Voter ID Verification",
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

    const epic = String(input.epic || input.epicNo || input.voterId || "").trim().toUpperCase().replace(/\s+/g, "")
    const stateId = String(input.stateId || input.state || "").trim().toUpperCase()

    if (!epic) {
      return respond(400, { error: "Voter ID / EPIC number is required." })
    }

    let result
    try {
      result = await apiniceProvider.verifyVoterId({ epic, stateId })
    } catch (apiErr) {
      return respond(400, {
        error: apiErr.message || "Failed to verify Voter ID from provider",
      })
    }

    const balanceBefore = Number(wallet.balance)
    const balanceAfter = Number((balanceBefore - requiredPrice).toFixed(2))
    wallet.balance = balanceAfter
    wallet.updatedAt = now()

    const txId = createId("TXN")
    const description = `Voter ID Verification (EPIC: ${epic})`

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
      serviceId: "SVC-VOTER-VERIFY",
      referenceId: epic,
      status: "success",
      createdAt: now(),
    }
    db.walletLedger.unshift(ledgerEntry)

    audit(db, auth.user, "SERVICE_PURCHASE", "wallet", txId, {
      serviceId: "SVC-VOTER-VERIFY",
      serviceName: svcConfig.name,
      amount: requiredPrice,
      balanceAfter,
      identifier: epic,
    })

    await saveDb(db)

    return respond(200, {
      ok: true,
      service: "SVC-VOTER-VERIFY",
      serviceName: svcConfig.name,
      debited: requiredPrice,
      balance: balanceAfter,
      data: result.data,
      ledgerId: txId,
      transactionId: txId,
      message: "Voter details verified successfully",
    })
  }

  // 8. POST /api/apinice/voter-pdf
  if (pathName === "/api/apinice/voter-pdf" && req.method === "POST") {
    const auth = requireAuth(req, res, db)
    if (!auth) return true

    const svcConfig = getServiceConfig(
      db,
      "SVC-VOTER-PDF",
      55,
      "Voter Card PDF Download",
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

    const epicNumber = String(input.epicNumber || input.epic || input.epicNo || "").trim().toUpperCase().replace(/\s+/g, "")
    const state = String(input.state || input.stateCode || "").trim().toUpperCase()
    const name = String(input.name || "").trim()

    if (!epicNumber) {
      return respond(400, { error: "Voter ID / EPIC number is required." })
    }
    if (!state) {
      return respond(400, { error: "State is required." })
    }

    const partnerRef = createId("VTR")

    let result
    try {
      result = await apiniceProvider.downloadVoterPdf({ epicNumber, state, name, partnerRef })
    } catch (apiErr) {
      return respond(400, {
        error: apiErr.message || "Failed to download Voter Card PDF from provider",
      })
    }

    const balanceBefore = Number(wallet.balance)
    const balanceAfter = Number((balanceBefore - requiredPrice).toFixed(2))
    wallet.balance = balanceAfter
    wallet.updatedAt = now()

    const txId = createId("TXN")
    const description = `Voter Card PDF Download (EPIC: ${epicNumber}, State: ${state})`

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
      serviceId: "SVC-VOTER-PDF",
      referenceId: epicNumber,
      status: "success",
      createdAt: now(),
    }
    db.walletLedger.unshift(ledgerEntry)

    audit(db, auth.user, "SERVICE_PURCHASE", "wallet", txId, {
      serviceId: "SVC-VOTER-PDF",
      serviceName: svcConfig.name,
      amount: requiredPrice,
      balanceAfter,
      identifier: epicNumber,
    })

    await saveDb(db)

    return respond(200, {
      ok: true,
      service: "SVC-VOTER-PDF",
      serviceName: svcConfig.name,
      debited: requiredPrice,
      balance: balanceAfter,
      data: result,
      pdfUrl: result.pdfUrl,
      orderId: result.orderId,
      status: result.status,
      ledgerId: txId,
      transactionId: txId,
      message: "Voter Card PDF request processed successfully",
    })
  }

  // 9. POST /api/apinice/voter-mobile-link
  if (pathName === "/api/apinice/voter-mobile-link" && req.method === "POST") {
    const auth = requireAuth(req, res, db)
    if (!auth) return true

    const svcConfig = getServiceConfig(
      db,
      "SVC-VOTER-MOBILE-LINK",
      25,
      "Voter Mobile Link Without OTP",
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

    const epic = String(input.epic || input.epicNo || input.voterId || input.epic_number || "").trim().toUpperCase().replace(/\s+/g, "")
    const mobile = String(input.mobile || input.mobileNumber || "").trim().replace(/\D/g, "")
    const name = String(input.name || input.fullName || input.applicantName || "").trim()
    const state = String(input.state || "").trim()

    if (!epic) {
      return respond(400, { error: "Voter ID / EPIC number is required." })
    }
    if (!mobile || mobile.length !== 10) {
      return respond(400, { error: "Valid 10-digit mobile number is required." })
    }

    let result
    try {
      result = await apiniceProvider.linkVoterMobile({ epic, mobile, name, state })
    } catch (apiErr) {
      return respond(400, {
        error: apiErr.message || "Failed to initiate Voter mobile linking from provider",
      })
    }

    const balanceBefore = Number(wallet.balance)
    const balanceAfter = Number((balanceBefore - requiredPrice).toFixed(2))
    wallet.balance = balanceAfter
    wallet.updatedAt = now()

    const txId = createId("TXN")
    const description = `Voter Mobile Link Without OTP (EPIC: ${epic}, Mob: ${mobile})`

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
      serviceId: "SVC-VOTER-MOBILE-LINK",
      referenceId: epic,
      status: "success",
      createdAt: now(),
    }
    db.walletLedger.unshift(ledgerEntry)

    audit(db, auth.user, "SERVICE_PURCHASE", "wallet", txId, {
      serviceId: "SVC-VOTER-MOBILE-LINK",
      serviceName: svcConfig.name,
      amount: requiredPrice,
      balanceAfter,
      identifier: epic,
      mobile,
      name: result.name || name,
      state: result.state || state,
    })

    await saveDb(db)

    return respond(200, {
      ok: true,
      service: "SVC-VOTER-MOBILE-LINK",
      serviceName: svcConfig.name,
      debited: requiredPrice,
      balance: balanceAfter,
      data: result,
      refId: result.refId,
      applicationNo: result.applicationNo,
      requestId: result.requestId,
      ledgerId: txId,
      transactionId: txId,
      message: result.message || "Voter mobile link request submitted successfully",
    })
  }

  // 10. POST /api/apinice/ll-pdf
  if (pathName === "/api/apinice/ll-pdf" && req.method === "POST") {
    const auth = requireAuth(req, res, db)
    if (!auth) return true

    const svcConfig = getServiceConfig(
      db,
      "SVC-LL-PDF",
      25,
      "Learning Licence (LL) PDF",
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

    const idNumber = String(input.idNumber || input.llNo || input.llNumber || "").trim().toUpperCase().replace(/\s+/g, "")

    if (!idNumber) {
      return respond(400, { error: "Learning Licence (LL) number or ID is required." })
    }

    let result
    try {
      result = await apiniceProvider.fetchLearningLicencePdf({ idNumber })
    } catch (apiErr) {
      return respond(400, {
        error: apiErr.message || "Failed to download Learning Licence PDF from provider",
      })
    }

    const balanceBefore = Number(wallet.balance)
    const balanceAfter = Number((balanceBefore - requiredPrice).toFixed(2))
    wallet.balance = balanceAfter
    wallet.updatedAt = now()

    const txId = createId("TXN")
    const description = `Learning Licence PDF Download (LL: ${idNumber})`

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
      serviceId: "SVC-LL-PDF",
      referenceId: idNumber,
      status: "success",
      createdAt: now(),
    }
    db.walletLedger.unshift(ledgerEntry)

    audit(db, auth.user, "SERVICE_PURCHASE", "wallet", txId, {
      serviceId: "SVC-LL-PDF",
      serviceName: svcConfig.name,
      amount: requiredPrice,
      balanceAfter,
      identifier: idNumber,
    })

    await saveDb(db)

    return respond(200, {
      ok: true,
      service: "SVC-LL-PDF",
      serviceName: svcConfig.name,
      debited: requiredPrice,
      balance: balanceAfter,
      data: result,
      pdfBase64: result.pdfBase64,
      ledgerId: txId,
      transactionId: txId,
      message: "Learning Licence PDF generated successfully",
    })
  }

  // 11. POST /api/apinice/chassis-to-rc
  if (pathName === "/api/apinice/chassis-to-rc" && req.method === "POST") {
    const auth = requireAuth(req, res, db)
    if (!auth) return true

    const svcConfig = getServiceConfig(
      db,
      "SVC-CHASSIS-TO-RC",
      60,
      "Chassis Number to RC Details",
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

    const chassisNumber = String(input.chassisNumber || input.chassisNo || "").trim().toUpperCase().replace(/\s+/g, "")

    if (!chassisNumber) {
      return respond(400, { error: "Vehicle chassis number is required." })
    }

    let result
    try {
      result = await apiniceProvider.lookupChassisToRc({ chassisNumber })
    } catch (apiErr) {
      return respond(400, {
        error: apiErr.message || "Failed to find vehicle details from chassis number",
      })
    }

    const balanceBefore = Number(wallet.balance)
    const balanceAfter = Number((balanceBefore - requiredPrice).toFixed(2))
    wallet.balance = balanceAfter
    wallet.updatedAt = now()

    const txId = createId("TXN")
    const description = `Chassis to RC Search (Chassis: ${chassisNumber})`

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
      serviceId: "SVC-CHASSIS-TO-RC",
      referenceId: chassisNumber,
      status: "success",
      createdAt: now(),
    }
    db.walletLedger.unshift(ledgerEntry)

    audit(db, auth.user, "SERVICE_PURCHASE", "wallet", txId, {
      serviceId: "SVC-CHASSIS-TO-RC",
      serviceName: svcConfig.name,
      amount: requiredPrice,
      balanceAfter,
      identifier: chassisNumber,
      plate: result.plate,
    })

    await saveDb(db)

    return respond(200, {
      ok: true,
      service: "SVC-CHASSIS-TO-RC",
      serviceName: svcConfig.name,
      debited: requiredPrice,
      balance: balanceAfter,
      data: result,
      plate: result.plate,
      fullName: result.fullName,
      relationName: result.relationName,
      queryResult: result.queryResult,
      location: result.location,
      ledgerId: txId,
      transactionId: txId,
      message: "Vehicle details found successfully",
    })
  }

  // 12. POST /api/apinice/rc-to-mobile
  if (pathName === "/api/apinice/rc-to-mobile" && req.method === "POST") {
    const auth = requireAuth(req, res, db)
    if (!auth) return true

    const svcConfig = getServiceConfig(
      db,
      "SVC-RC-TO-MOBILE",
      35,
      "RC to Mobile Number Search",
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

    const vehicleNumber = String(input.vehicleNumber || input.rcno || input.plate || input.vehicleNo || "").trim().toUpperCase().replace(/[\s-]/g, "")

    if (!vehicleNumber) {
      return respond(400, { error: "Vehicle registration number is required." })
    }

    let result
    try {
      result = await apiniceProvider.lookupRcToMobile({ vehicleNumber })
    } catch (apiErr) {
      return respond(400, {
        error: apiErr.message || "Failed to find registered mobile number from vehicle RC",
      })
    }

    const balanceBefore = Number(wallet.balance)
    const balanceAfter = Number((balanceBefore - requiredPrice).toFixed(2))
    wallet.balance = balanceAfter
    wallet.updatedAt = now()

    const txId = createId("TXN")
    const description = `RC to Mobile Search (Vehicle: ${vehicleNumber})`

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
      serviceId: "SVC-RC-TO-MOBILE",
      referenceId: vehicleNumber,
      status: "success",
      createdAt: now(),
    }
    db.walletLedger.unshift(ledgerEntry)

    audit(db, auth.user, "SERVICE_PURCHASE", "wallet", txId, {
      serviceId: "SVC-RC-TO-MOBILE",
      serviceName: svcConfig.name,
      amount: requiredPrice,
      balanceAfter,
      identifier: vehicleNumber,
      contact: result.contact,
    })

    await saveDb(db)

    return respond(200, {
      ok: true,
      service: "SVC-RC-TO-MOBILE",
      serviceName: svcConfig.name,
      debited: requiredPrice,
      balance: balanceAfter,
      data: result,
      holder: result.holder,
      fullName: result.fullName,
      relationName: result.relationName,
      contact: result.contact,
      ledgerId: txId,
      transactionId: txId,
      message: "RC mobile contact found successfully",
    })
  }

  // 13. POST /api/apinice/eshram-card

  return false
}
