const DEFAULT_BASE_URL = "https://apinice.in/api/v1"

function clean(value) {
  return String(value ?? "").trim()
}

export class ApiniceProvider {
  constructor(options = {}) {
    this.apiKey = options.apiKey || process.env.APINICE_API_KEY || ""
    this.baseUrl = (options.baseUrl || process.env.APINICE_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, "")
  }

  getApiKey() {
    return this.apiKey || process.env.APINICE_API_KEY || ""
  }

  configured() {
    return Boolean(this.getApiKey())
  }

  async request(endpoint, options = {}) {
    const key = this.getApiKey()
    let url
    if (endpoint.startsWith("http://") || endpoint.startsWith("https://")) {
      url = endpoint
    } else if (endpoint.startsWith("v2/") || endpoint.startsWith("/v2/")) {
      const cleanEp = endpoint.replace(/^\/+/, "")
      const epWithPhp = cleanEp.endsWith(".php") ? cleanEp : `${cleanEp}.php`
      url = `${this.baseUrl.replace(/\/api\/v1\/?$/, "")}/api/${epWithPhp}`
    } else {
      url = `${this.baseUrl}/${endpoint.replace(/^\/+/, "")}`
    }
    const method = options.method || "GET"
    const headers = {
      "X-API-Key": key,
      ...(options.headers || {}),
    }

    let body
    if (typeof FormData !== "undefined" && options.body instanceof FormData) {
      body = options.body
      if (typeof body.has === "function") {
        if (!body.has("api_key")) body.append("api_key", key)
        if (!body.has("apiKey")) body.append("apiKey", key)
      }
    } else if (typeof options.body === "string") {
      body = options.body
    } else if (options.body && typeof options.body === "object") {
      headers["Content-Type"] = "application/json"
      body = JSON.stringify({
        apiKey: key,
        api_key: key,
        ...options.body,
      })
    }

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), options.timeoutMs || 45000)

    try {
      const res = await fetch(url, {
        method,
        headers,
        body,
        signal: controller.signal,
      })

      const text = await res.text()
      let json
      try {
        json = JSON.parse(text)
      } catch {
        json = null
      }

      if (!res.ok) {
        const errorMsg = json?.message || json?.error || `HTTP ${res.status}: ${res.statusText}`
        throw new Error(errorMsg)
      }

      return json || { raw: text }
    } finally {
      clearTimeout(timer)
    }
  }

  async checkBalance() {
    if (!this.configured()) {
      return { configured: false, balance: 0, message: "APINICE API key is not configured" }
    }

    try {
      const data = await this.request("balance.php")
      const balance = Number(data.balance || 0)
      return {
        configured: true,
        success: data.success || data.status === "success",
        balance: Number.isFinite(balance) ? balance : 0,
        currency: data.currency || "INR",
        username: data.username || "APINICE19",
        message: data.message || "Balance retrieved successfully",
      }
    } catch (err) {
      return {
        configured: true,
        success: false,
        balance: 0,
        error: err.message,
      }
    }
  }

  async printRc({ rcno, cardtype = "2", chiptype = "1" }) {
    const cleanRc = clean(rcno).replace(/[\s-]/g, "").toUpperCase()
    if (!cleanRc) {
      throw new Error("Vehicle Registration Number (RC Number) is required")
    }

    const response = await this.request("rc_print", {
      method: "POST",
      body: {
        rcno: cleanRc,
        cardtype: String(cardtype || "2"),
        chiptype: String(chiptype || "1"),
      },
      timeoutMs: 60000,
    })

    const pdf = response.pdf || response.data?.pdf || response.data?.url || null
    if (
      response.status === "error" ||
      response.status === "404" ||
      response.status === 400 ||
      (!pdf && !response.data)
    ) {
      throw new Error(response.message || response.data?.message || "Failed to generate RC print")
    }

    return {
      success: true,
      service: "RC_PRINT",
      rcno: cleanRc,
      pdf,
      applicationNo: response.application_no || response.data?.application_no || null,
      balanceRemaining: response.balance_remaining || response.balance,
      raw: response,
    }
  }

  async printDl({ dlno, dob, cardtype = "1" }) {
    const cleanDl = clean(dlno).replace(/\s+/g, "").toUpperCase()
    const cleanDob = clean(dob)

    if (!cleanDl) throw new Error("Driving Licence Number is required")
    if (!cleanDob) throw new Error("Date of Birth is required (format: DD-MM-YYYY)")

    // Normalize DOB if format is YYYY-MM-DD
    let formattedDob = cleanDob
    if (/^\d{4}-\d{2}-\d{2}$/.test(cleanDob)) {
      const [yyyy, mm, dd] = cleanDob.split("-")
      formattedDob = `${dd}-${mm}-${yyyy}`
    }

    const response = await this.request("dl_print", {
      method: "POST",
      body: {
        dlno: cleanDl,
        dob: formattedDob,
        cardtype: String(cardtype || "1"),
      },
      timeoutMs: 60000,
    })

    const pdf = response.pdf || response.data?.pdf || response.data?.url || null
    if (
      response.status === "error" ||
      response.status === "404" ||
      response.status === 400 ||
      (!pdf && !response.data)
    ) {
      throw new Error(response.message || response.data?.message || "Failed to generate Driving Licence print")
    }

    return {
      success: true,
      service: "DL_PRINT",
      dlno: cleanDl,
      pdf,
      applicationNo: response.application_no || response.data?.application_no || null,
      balanceRemaining: response.balance_remaining || response.balance,
      raw: response,
    }
  }

  async printRation({ rationno, card_type = "1" }) {
    const cleanRation = clean(rationno).replace(/\s+/g, "")
    if (!cleanRation) throw new Error("Ration Card Number is required")

    const response = await this.request("ration_print", {
      method: "POST",
      body: {
        rationno: cleanRation,
        card_type: String(card_type || "1"),
      },
      timeoutMs: 60000,
    })

    const pdf = response.pdf || response.data?.pdf || response.data?.url || null
    if (
      response.status === "error" ||
      response.status === "404" ||
      response.status === 400 ||
      (!pdf && !response.data)
    ) {
      throw new Error(response.message || response.data?.message || "Failed to generate Ration Card print")
    }

    return {
      success: true,
      service: "RATION_PRINT",
      rationno: cleanRation,
      pdf,
      applicationNo: response.application_no || response.data?.application_no || null,
      balanceRemaining: response.balance_remaining || response.balance,
      raw: response,
    }
  }

  async checkVehicleChallan(vehicleNumber) {
    const cleanVehicle = clean(vehicleNumber).replace(/[\s-]/g, "").toUpperCase()
    if (!cleanVehicle) {
      throw new Error("Vehicle Registration Number is required")
    }

    const response = await this.request("challan_by_vehicle", {
      method: "POST",
      body: {
        vehicle: cleanVehicle,
      },
      timeoutMs: 45000,
    })

    if (response.status === false && !response.data) {
      throw new Error(response.message || "Failed to fetch vehicle challan records")
    }

    const data = response.data || {}
    return {
      success: true,
      service: "VEHICLE_CHALLAN",
      vehicleNumber: cleanVehicle,
      challanCount: data.challan_count ?? (Array.isArray(data.challans) ? data.challans.length : 0),
      totalAmount: data.total_amount ?? 0,
      challans: Array.isArray(data.challans) ? data.challans : [],
      message: response.message || "Vehicle challan lookup completed",
      balanceRemaining: response.balance || response.balance_remaining,
    }
  }

  async downloadAbhaCard({ uidNumber, dob }) {
    const cleanUid = clean(uidNumber).replace(/[\s-]/g, "")
    const cleanDob = clean(dob)

    if (!cleanUid || cleanUid.length !== 12) {
      throw new Error("Valid 12-digit Aadhaar / UID number is required")
    }
    if (!cleanDob) {
      throw new Error("Date of Birth is required (format: DD-MM-YYYY)")
    }

    // Normalize DOB if YYYY-MM-DD
    let formattedDob = cleanDob
    if (/^\d{4}-\d{2}-\d{2}$/.test(cleanDob)) {
      const [yyyy, mm, dd] = cleanDob.split("-")
      formattedDob = `${dd}-${mm}-${yyyy}`
    }

    const key = this.getApiKey()
    const query = new URLSearchParams({
      apiKey: key,
      api_key: key,
      uidNumber: cleanUid,
      dob: formattedDob,
    })

    const response = await this.request(`abha_card_download?${query.toString()}`, {
      method: "GET",
      timeoutMs: 60000,
    })

    if (
      response.success === false ||
      response.status === "101" ||
      (!response.data && !response.pdf && !response.image_base64)
    ) {
      throw new Error(response.message || "Failed to download ABHA Health Card")
    }

    const data = response.data || {}
    const imageBase64 = data.image_base64 || response.image_base64 || null
    const pdf = data.pdf || response.pdf || null

    return {
      success: true,
      service: "ABHA_CARD",
      uidNumber: cleanUid,
      dob: formattedDob,
      imageBase64,
      pdf,
      fields: data.fields || null,
      balanceRemaining: response.balance_remaining || response.balance,
      raw: response,
    }
  }

  async verifyVoterId({ epic, stateId = "" }) {
    const cleanEpic = clean(epic).replace(/\s+/g, "").toUpperCase()
    if (!cleanEpic) {
      throw new Error("Valid Voter ID / EPIC number is required")
    }

    const body = {
      epic: cleanEpic,
    }
    if (stateId) body.state_id = clean(stateId).toUpperCase()

    const response = await this.request("voter_id_verification", {
      method: "POST",
      body,
      timeoutMs: 45000,
    })

    if (response.status === false || response.success === false || !response.data) {
      throw new Error(response.message || "No voter record found for this EPIC number.")
    }

    return {
      success: true,
      service: "VOTER_VERIFICATION",
      epic: cleanEpic,
      data: response.data,
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    }
  }

  async downloadVoterPdf({ epicNumber, state, name = "", partnerRef = "" }) {
    const cleanEpic = clean(epicNumber).replace(/\s+/g, "").toUpperCase()
    const cleanState = clean(state).toUpperCase()

    if (!cleanEpic) {
      throw new Error("Valid Voter ID / EPIC number is required")
    }
    if (!cleanState) {
      throw new Error("State code (e.g. BR, UP, OD, MH) is required")
    }

    const body = {
      epic_number: cleanEpic,
      state: cleanState,
    }
    if (name) body.name = clean(name)
    if (partnerRef) body.partner_ref = clean(partnerRef)

    const response = await this.request("voter_pdf_download", {
      method: "POST",
      body,
      timeoutMs: 60000,
    })

    if (response.status === false || response.success === false) {
      throw new Error(response.message || "Failed to initiate Voter Card PDF download")
    }

    return {
      success: true,
      service: "VOTER_PDF",
      epic: cleanEpic,
      state: cleanState,
      orderId: response.order_id || response.ref_id || response.id,
      pdfUrl: response.pdf_url || response.url || response.data?.pdf || null,
      status: response.status || "PENDING",
      balanceRemaining: response.balance_remaining || response.balance,
      raw: response,
    }
  }

  async linkVoterMobile({ epic, mobile, name, state }) {
    const cleanEpic = clean(epic).replace(/\s+/g, "").toUpperCase()
    const cleanMobile = clean(mobile).replace(/\D/g, "")
    const cleanName = clean(name) || "Citizen Applicant"
    const cleanState = clean(state) || "Odisha"

    if (!cleanEpic) {
      throw new Error("Valid Voter ID / EPIC number is required")
    }
    if (!cleanMobile || cleanMobile.length !== 10) {
      throw new Error("Valid 10-digit mobile number is required")
    }

    const key = this.getApiKey()
    const response = await this.request("voter_link_instent", {
      method: "POST",
      body: {
        apiKey: key,
        api_key: key,
        epic_number: cleanEpic,
        epic: cleanEpic,
        mobile: cleanMobile,
        name: cleanName,
        state: cleanState,
      },
      timeoutMs: 60000,
    })

    const isSuccess =
      response.status === "success" ||
      response.status === true ||
      response.status === 200 ||
      response.status === "200" ||
      response.success === true

    if (!isSuccess) {
      throw new Error(response.message || response.error || "Failed to initiate Voter Mobile linking")
    }

    const resData = response.data || {}
    const refId = resData.reference || response.ref_id || response.reference_id || (resData.request_id ? `REQ-${resData.request_id}` : `VMLINK-${Date.now()}`)
    const requestId = resData.request_id || response.application_no || response.order_id

    return {
      success: true,
      service: "VOTER_MOBILE_LINK",
      epic: cleanEpic,
      mobile: cleanMobile,
      name: cleanName,
      state: cleanState,
      refId: String(refId),
      requestId: requestId,
      applicationNo: requestId ? String(requestId) : (response.application_no || response.order_id || null),
      amount: resData.charge || response.amount,
      message: response.message || resData.note || "Voter mobile linked successfully.",
      balanceRemaining: resData.balance || response.balance_left || response.balance,
      raw: response,
    }
  }

  async fetchLearningLicencePdf({ idNumber }) {
    const cleanId = clean(idNumber).replace(/\s+/g, "").toUpperCase()
    if (!cleanId) {
      throw new Error("Learning Licence (LL) Number / ID is required")
    }

    const key = this.getApiKey()
    const endpoint = `ll_pdf_p4p?apiKey=${encodeURIComponent(key)}&api_key=${encodeURIComponent(key)}&idNumber=${encodeURIComponent(cleanId)}`

    const response = await this.request(endpoint, {
      method: "GET",
      timeoutMs: 60000,
    })

    if (response.success === false || response.status === "101" || (!response.data && !response.pdf_base64 && !response.pdf)) {
      throw new Error(response.message || "Failed to download Learning Licence PDF")
    }

    const pdfBase64 = response.data?.pdf_base64 || response.pdf_base64 || response.pdf || null

    return {
      success: true,
      service: "LL_PDF",
      idNumber: cleanId,
      pdfBase64,
      balanceRemaining: response.balance_remaining || response.balance,
      raw: response,
    }
  }

  async lookupChassisToRc({ chassisNumber }) {
    const cleanChassis = clean(chassisNumber).replace(/\s+/g, "").toUpperCase()
    if (!cleanChassis) {
      throw new Error("Vehicle Chassis Number is required")
    }

    const key = this.getApiKey()
    const endpoint = `chassis_to_rc_p4p?apiKey=${encodeURIComponent(key)}&chassisNumber=${encodeURIComponent(cleanChassis)}`

    const response = await this.request(endpoint, {
      method: "GET",
      timeoutMs: 45000,
    })

    if (response.status === false || response.StatusCode === 404 || !response.plate) {
      throw new Error(response.message || "Vehicle not found for this chassis number")
    }

    const queryResult = response.data?.query_result || {}
    const location = response.data?.location || {}

    return {
      success: true,
      service: "CHASSIS_TO_RC",
      chassisNumber: cleanChassis,
      plate: response.plate,
      fullName: response.full_name || "",
      relationName: response.relation_name || "",
      queryResult,
      location,
      raw: response,
    }
  }

  async lookupRcToMobile({ vehicleNumber }) {
    const cleanVehicle = clean(vehicleNumber).replace(/[\s-]/g, "").toUpperCase()
    if (!cleanVehicle) {
      throw new Error("Vehicle Registration Number is required")
    }

    const key = this.getApiKey()
    const endpoint = `rc_to_mobile?apiKey=${encodeURIComponent(key)}&api_key=${encodeURIComponent(key)}&vehicalNumber=${encodeURIComponent(cleanVehicle)}&vehicle=${encodeURIComponent(cleanVehicle)}&rcno=${encodeURIComponent(cleanVehicle)}`

    const response = await this.request(endpoint, {
      method: "GET",
      timeoutMs: 45000,
    })

    if (response.status === false || response.StatusCode === 422 || !response.holder) {
      throw new Error(response.error || response.message || "RC contact mobile number not found")
    }

    const holder = response.holder || {}

    return {
      success: true,
      service: "RC_TO_MOBILE",
      vehicleNumber: cleanVehicle,
      holder,
      fullName: holder.full_name || "",
      relationName: holder.relation_name || "",
      contact: holder.contact || "",
      raw: response,
    }
  }

  async downloadEshramCard({ uidNumber, dob }) {
    const cleanUid = clean(uidNumber).replace(/[\s-]/g, "")
    const cleanDob = clean(dob)

    if (!cleanUid || cleanUid.length !== 12) {
      throw new Error("Valid 12-digit Aadhaar (UID) number is required")
    }
    if (!cleanDob) {
      throw new Error("Date of Birth is required (format: DD-MM-YYYY)")
    }

    let formattedDob = cleanDob
    if (/^\d{4}-\d{2}-\d{2}$/.test(cleanDob)) {
      const [yyyy, mm, dd] = cleanDob.split("-")
      formattedDob = `${dd}-${mm}-${yyyy}`
    }

    const key = this.getApiKey()

    // 1. Try eshram_verification (low rate, reliable)
    let response
    try {
      const endpoint = `eshram_verification?apiKey=${encodeURIComponent(key)}&uidNumber=${encodeURIComponent(cleanUid)}&dob=${encodeURIComponent(formattedDob)}`
      response = await this.request(endpoint, {
        method: "GET",
        timeoutMs: 45000,
      })
    } catch (err) {
      // Fallback to eshram_pdf
      const fallbackEndpoint = `eshram_pdf?apiKey=${encodeURIComponent(key)}&uidNumber=${encodeURIComponent(cleanUid)}&dob=${encodeURIComponent(formattedDob)}`
      response = await this.request(fallbackEndpoint, {
        method: "GET",
        timeoutMs: 45000,
      })
    }

    if (
      response.success === false ||
      response.status === "101" ||
      (!response.data && !response.pdf_base64 && !response.pdf)
    ) {
      throw new Error(response.message || "Failed to download e-Shram card PDF. Please verify Aadhaar & DOB.")
    }

    const pdfBase64 =
      response.data?.pdf_base64 ||
      response.pdf_base64 ||
      response.pdf ||
      (typeof response.data === "string" ? response.data : null)

    return {
      success: true,
      service: "ESHRAM_CARD",
      uidNumber: cleanUid,
      dob: formattedDob,
      pdfBase64,
      balanceRemaining: response.balance_remaining || response.balance,
      raw: response,
    }
  }

  async convertAadhaarPvc({ pdfBase64, password, mobilePrint = "Yes", cardColor = "White" }) {
    if (!pdfBase64) {
      throw new Error("Aadhaar PDF file or base64 stream is required")
    }
    const cleanPassword = clean(password)
    if (!cleanPassword) {
      throw new Error("e-Aadhaar PDF password is required")
    }

    const key = this.getApiKey()
    const cleanB64 = String(pdfBase64).replace(/^data:application\/pdf;base64,/, "").trim()
    const buffer = Buffer.from(cleanB64, "base64")
    const blob = new Blob([buffer], { type: "application/pdf" })

    const fd = new FormData()
    fd.append("apiKey", key)
    fd.append("file", blob, "aadhaar.pdf")
    fd.append("password", cleanPassword)
    fd.append("mobilePrint", mobilePrint || "Yes")
    fd.append("cardColor", cardColor || "White")

    const response = await this.request("aadhar_pvc_convert", {
      method: "POST",
      body: fd,
      timeoutMs: 60000,
    })

    if (
      response.success === false ||
      response.status === "101" ||
      (!response.data && !response.pdf_base64 && !response.pdf)
    ) {
      throw new Error(response.message || "Failed to convert Aadhaar to PVC card. Please check PDF password.")
    }

    const resultPdf = response.data?.pdf_base64 || response.pdf_base64 || response.pdf || null

    return {
      success: true,
      service: "AADHAAR_PVC_CONVERT",
      pdfBase64: resultPdf,
      cardColor: cardColor || "White",
      mobilePrint: mobilePrint || "Yes",
      balanceRemaining: response.balance_remaining || response.balance,
      raw: response,
    }
  }

  async fetchAgristackFarmerPdf({ uidNumber, state }) {
    const cleanUid = clean(uidNumber).replace(/[\s-]/g, "")
    const cleanState = clean(state).toUpperCase()

    if (!cleanUid || cleanUid.length !== 12) {
      throw new Error("Valid 12-digit Aadhaar (UID) of the farmer is required")
    }
    if (!cleanState) {
      throw new Error("State code (e.g. UP, BR, MH, OD, RJ) is required")
    }

    const key = this.getApiKey()
    const endpoint = `agristack_approved_farmers_pdf?apiKey=${encodeURIComponent(key)}&uidNumber=${encodeURIComponent(cleanUid)}&state=${encodeURIComponent(cleanState)}`

    const response = await this.request(endpoint, {
      method: "GET",
      timeoutMs: 45000,
    })

    if (response.status !== 100 && response.status !== "100" && response.statusMessage !== "success") {
      throw new Error(response.message || "Farmer record not found or not approved in AgriStack registry")
    }

    const farmerData = response.data || {}
    const pdf = farmerData.pdf || response.pdf || null

    return {
      success: true,
      service: "AGRISTACK_FARMER",
      uidNumber: cleanUid,
      state: cleanState,
      name: farmerData.name || "",
      applicationNo: response.application_no || "",
      pdfBase64: pdf,
      raw: response,
    }
  }

  async fetchUdyogAadhaar({ uan }) {
    const cleanUan = clean(uan).replace(/\s+/g, "").toUpperCase()
    if (!cleanUan) {
      throw new Error("Valid Udyam Registration Number (UAN) is required (e.g. UDYAM-XX-00-0000000)")
    }

    const key = this.getApiKey()
    const body = {
      apiKey: key,
      uan: cleanUan,
    }

    const response = await this.request("udyog_aadhaar", {
      method: "POST",
      body,
      timeoutMs: 45000,
    })

    if (response.status === false || (response.data === undefined && !response.name_of_enterprise)) {
      throw new Error(response.message || "Udyog Aadhaar / Udyam registration not found")
    }

    const details = response.data || response
    return {
      success: true,
      service: "UDYOG_AADHAAR",
      uan: cleanUan,
      enterpriseName: details.name_of_enterprise || details.enterprise_name || "",
      certificateUrl: details.certificate_url || null,
      mainDetails: details.main_details || {},
      plants: details.plants || [],
      nicCode: details.nic_code || [],
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    }
  }

  async checkNpciAadhaarStatus({ aadhaar }) {
    const cleanAadhaar = clean(aadhaar).replace(/[\s-]/g, "")
    if (!cleanAadhaar || cleanAadhaar.length !== 12) {
      throw new Error("Valid 12-digit Aadhaar number is required")
    }

    const key = this.getApiKey()
    const response = await this.request("npci-aadhaar-link-status", {
      method: "POST",
      body: {
        apiKey: key,
        api_key: key,
        aadhaar: cleanAadhaar,
        aadhar: cleanAadhaar,
      },
      timeoutMs: 45000,
    })

    if (response.status === false || (response.StatusCode !== 100 && response.StatusCode !== "100" && !response.data)) {
      throw new Error(response.message || "NPCI record not found for this Aadhaar")
    }

    const npciData = response.data || response
    return {
      success: true,
      service: "NPCI_STATUS",
      aadhaar: cleanAadhaar,
      bank: npciData.bank || npciData.bank_name || "Linked Bank",
      status: npciData.status || "ACTIVE",
      lastUpdate: npciData.last_update || npciData.date || null,
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    }
  }

  async fetchGstDetails({ gst }) {
    const cleanGst = clean(gst).replace(/[\s-]/g, "").toUpperCase()
    if (!cleanGst || cleanGst.length !== 15) {
      throw new Error("Valid 15-character GSTIN number is required")
    }

    const key = this.getApiKey()
    const endpoint = `gst_details?api_key=${encodeURIComponent(key)}&gst=${encodeURIComponent(cleanGst)}`

    const response = await this.request(endpoint, {
      method: "GET",
      timeoutMs: 45000,
    })

    if (response.status === false || (response.status !== "200" && response.status !== 200 && !response.details)) {
      throw new Error(response.message || "GSTIN record not found or invalid")
    }

    const details = response.details || response.data || response
    return {
      success: true,
      service: "GST_DETAILS",
      gst: cleanGst,
      details: {
        legalName: details.legal_name || details.lgnm || "",
        tradeName: details.trade_name || details.tradeNam || details.legal_name || "",
        status: details.status || details.sts || "Active",
        constitution: details.constitution || details.ctb || "",
        taxPayerType: details.tax_payer_type || details.dty || "",
        registrationDate: details.registration_date || details.rgdt || "",
        address: details.principal_address || details.pradr || details.address || "",
        stateJurisdiction: details.state_jurisdiction || details.stj || "",
      },
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    }
  }

  async verifyPassport({ fileNo, dob }) {
    const cleanFileNo = clean(fileNo).replace(/\s+/g, "").toUpperCase()
    let cleanDob = clean(dob).trim()
    if (cleanDob.includes("/")) {
      cleanDob = cleanDob.replace(/\//g, "-")
    }

    if (!cleanFileNo) {
      throw new Error("Valid Passport File Number is required (e.g. CA1073849182390)")
    }
    if (!cleanDob) {
      throw new Error("Citizen Date of Birth (DD-MM-YYYY) is required")
    }

    const key = this.getApiKey()
    const body = {
      apiKey: key,
      file_no: cleanFileNo,
      dob: cleanDob,
    }

    const response = await this.request("passport_verification", {
      method: "POST",
      body,
      timeoutMs: 45000,
    })

    if (response.status === false || (!response.data && !response.holder_name)) {
      throw new Error(response.message || "Passport record not found or details mismatched")
    }

    const data = response.data || response
    return {
      success: true,
      service: "PASSPORT_VERIFY",
      fileNo: cleanFileNo,
      holderName: data.holder_name || data.name || "",
      dob: data.dob || cleanDob,
      passportNumber: data.passport_number || data.passport_no || "",
      applicationDate: data.application_date || "",
      fileNumber: data.file_number || cleanFileNo,
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    }
  }

  async lookupIfscDetails({ ifsc }) {
    const cleanIfsc = clean(ifsc).replace(/\s+/g, "").toUpperCase()

    if (!cleanIfsc || cleanIfsc.length !== 11) {
      throw new Error("Valid 11-character Bank IFSC Code is required (e.g. SBIN0001234)")
    }

    const key = this.getApiKey()
    const endpoint = `ifsc_details?api_key=${encodeURIComponent(key)}&ifsc=${encodeURIComponent(cleanIfsc)}`

    const response = await this.request(endpoint, {
      method: "GET",
      timeoutMs: 30000,
    })

    if (
      response.status === false ||
      response.status === "404" ||
      (!response.data && !response.BANK && !response.bank)
    ) {
      throw new Error(response.message || "Invalid IFSC code or bank branch details not found")
    }

    const data = response.data || response
    return {
      success: true,
      service: "IFSC_DETAILS",
      ifsc: cleanIfsc,
      bank: data.BANK || data.bank || data.bank_name || "",
      branch: data.BRANCH || data.branch || "",
      city: data.CITY || data.city || "",
      district: data.DISTRICT || data.district || "",
      state: data.STATE || data.state || "",
      address: data.ADDRESS || data.address || "",
      contact: data.CONTACT || data.contact || "",
      micr: data.MICR || data.micr || "",
      imps: Boolean(data.IMPS ?? data.imps),
      neft: Boolean(data.NEFT ?? data.neft),
      rtgs: Boolean(data.RTGS ?? data.rtgs),
      upi: Boolean(data.UPI ?? data.upi),
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    }
  }

  async downloadElectricBillPdf({ caNumber }) {
    const cleanCa = clean(caNumber).replace(/\s+/g, "").toUpperCase()

    if (!cleanCa) {
      throw new Error("Valid Consumer / CA Number is required (e.g. 102938475)")
    }

    const key = this.getApiKey()
    const endpoint = `electric_bill_pdf?apiKey=${encodeURIComponent(key)}&caNumber=${encodeURIComponent(cleanCa)}`

    const response = await this.request(endpoint, {
      method: "GET",
      timeoutMs: 45000,
    })

    if (
      response.status === false ||
      response.status === 0 ||
      response.StatusCode === 0 ||
      (!response.pdf_base64 && !response.pdf && !response.data?.pdf_base64 && !response.data?.pdf && !response.pdf_url)
    ) {
      throw new Error(response.message || "Failed to generate electricity bill PDF or CA number not found")
    }

    let pdfData =
      response.pdf_base64 ||
      response.pdf ||
      response.data?.pdf_base64 ||
      response.data?.pdf ||
      response.pdf_url ||
      ""

    if (pdfData && !pdfData.startsWith("http") && !pdfData.startsWith("data:")) {
      pdfData = `data:application/pdf;base64,${pdfData}`
    }

    return {
      success: true,
      service: "ELECTRIC_BILL_PDF",
      caNumber: cleanCa,
      pdf: pdfData,
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    }
  }

  async findPanByAadhaar({ aadhaarNo, provider = "zone" }) {
    const cleanAadhaar = clean(aadhaarNo).replace(/\s+/g, "")

    if (!cleanAadhaar || cleanAadhaar.length !== 12 || !/^\d{12}$/.test(cleanAadhaar)) {
      throw new Error("Valid 12-digit Aadhaar number is required")
    }

    const key = this.getApiKey()
    const body = {
      api_key: key,
      aadhaar_no: cleanAadhaar,
      provider: provider || "zone",
    }

    const response = await this.request("find_pan", {
      method: "POST",
      body,
      timeoutMs: 45000,
    })

    if (
      response.status === "error" ||
      response.status === false ||
      (!response.data && !response.pan_number && !response.pan)
    ) {
      throw new Error(response.message || "PAN record not found for this Aadhaar number")
    }

    const data = response.data || response
    return {
      success: true,
      service: "PAN_FIND",
      panNumber: (data.pan_number || data.pan || "").toUpperCase(),
      fullName: data.full_name || data.name || "",
      aadhaar: cleanAadhaar,
      applicationNo: data.application_no || "",
      balanceRemaining: data.balance_remaining || response.balance,
      raw: response,
    }
  }

  async verifyPanDetails({ panNo }) {
    const cleanPan = clean(panNo).replace(/\s+/g, "").toUpperCase()

    if (!cleanPan || !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(cleanPan)) {
      throw new Error("Valid 10-character PAN number is required (e.g. ABCDE1234F)")
    }

    const key = this.getApiKey()
    const body = {
      api_key: key,
      panno: cleanPan,
    }

    const response = await this.request("pan_details", {
      method: "POST",
      body,
      timeoutMs: 45000,
    })

    if (
      response.status === "error" ||
      response.status === false ||
      (!response.data && !response.name && !response.pan_no)
    ) {
      throw new Error(response.message || "PAN details not found or invalid PAN number")
    }

    const data = response.data || response
    return {
      success: true,
      service: "PAN_DETAILS",
      panNumber: (data.pan_no || data.pan || cleanPan).toUpperCase(),
      name: data.name || data.full_name || "",
      fatherName: data.father || data.father_name || "",
      dob: data.dob || "",
      gender: data.gender || "",
      balanceRemaining: data.balance_remaining || response.balance,
      raw: response,
    }
  }

  async generateVoterManualPdf({
    epic_no,
    name,
    gender,
    father_name,
    tahshil,
    address,
    language = "HI",
    photoBase64,
    // Optional
    name_local,
    age,
    gender_local,
    father_type,
    father_name_local,
    dob_local,
    district,
    assembly_no_name,
    assembly_no_name_local,
    part_no,
    part_name,
    part_name_local,
    address_local,
  }) {
    const cleanEpic = clean(epic_no).replace(/\s+/g, "").toUpperCase()
    const cleanName = clean(name).toUpperCase()
    const cleanGender = clean(gender).toUpperCase()
    const cleanFather = clean(father_name)
    const cleanTahshil = clean(tahshil)
    const cleanAddress = clean(address)
    const cleanLang = clean(language || "HI").toUpperCase()

    if (!cleanEpic) throw new Error("Voter EPIC / ID Number is required")
    if (!cleanName) throw new Error("Voter full name in English is required")
    if (!cleanGender) throw new Error("Gender is required (MALE, FEMALE, or OTHER)")
    if (!cleanFather) throw new Error("Father or Husband name in English is required")
    if (!cleanTahshil) throw new Error("Tahshil / Block name is required")
    if (!cleanAddress) throw new Error("Full address in English is required")
    if (!photoBase64) throw new Error("Applicant photo is required (JPEG/PNG, max 2MB)")

    const key = this.getApiKey()
    const cleanB64 = String(photoBase64).replace(/^data:image\/[a-zA-Z]+;base64,/, "").trim()
    const buffer = Buffer.from(cleanB64, "base64")
    const blob = new Blob([buffer], { type: "image/jpeg" })

    const fd = new FormData()
    fd.append("api_key", key)
    fd.append("epic_no", cleanEpic)
    fd.append("name", cleanName)
    fd.append("gender", cleanGender)
    fd.append("father_name", cleanFather)
    fd.append("tahshil", cleanTahshil)
    fd.append("address", cleanAddress)
    fd.append("language", cleanLang)
    fd.append("imagefile", blob, "photo.jpg")

    if (name_local) fd.append("name_local", clean(name_local))
    if (age) fd.append("age", clean(age))
    if (gender_local) fd.append("gender_local", clean(gender_local))
    if (father_type) fd.append("father_type", clean(father_type))
    if (father_name_local) fd.append("father_name_local", clean(father_name_local))
    if (dob_local) fd.append("dob_local", clean(dob_local))
    if (district) fd.append("district", clean(district))
    if (assembly_no_name) fd.append("assembly_no_name", clean(assembly_no_name))
    if (assembly_no_name_local) fd.append("assembly_no_name_local", clean(assembly_no_name_local))
    if (part_no) fd.append("part_no", clean(part_no))
    if (part_name) fd.append("part_name", clean(part_name))
    if (part_name_local) fd.append("part_name_local", clean(part_name_local))
    if (address_local) fd.append("address_local", clean(address_local))

    const response = await this.request("v2/voter-manual-pdf", {
      method: "POST",
      body: fd,
      timeoutMs: 60000,
    })

    if (
      response.status === "error" ||
      response.status === false ||
      response.status === "101" ||
      (!response.data && !response.pdf_url)
    ) {
      throw new Error(response.message || "Failed to generate Voter ID manual card PDF")
    }

    const data = response.data || response
    return {
      success: true,
      service: "VOTER_MANUAL_PDF",
      epicNo: cleanEpic,
      name: cleanName,
      pdfUrl: data.pdf_url || response.pdf_url || null,
      pdfBase64: data.pdf_base64 || response.pdf_base64 || null,
      balanceRemaining: response.balance_remaining || response.balance,
      data,
      raw: response,
    }
  }

  async generateAadhaarManual({
    aadharno,
    name,
    fathername,
    dobadhar,
    gender = "Male",
    houseno,
    streetlocality,
    vtcandpost,
    city,
    state,
    pincode,
    address = "",
    language = "HI",
    namelocal,
    birththithilocal = "",
    genderlocal = "",
    addresslocal,
    photoBase64,
  }) {
    const cleanAadhaar = clean(aadharno).replace(/\D/g, "")
    const cleanName = clean(name)
    const cleanFather = clean(fathername)
    const cleanDob = clean(dobadhar)
    const cleanGender = clean(gender)
    const cleanHouseno = clean(houseno)
    const cleanStreet = clean(streetlocality)
    const cleanVtc = clean(vtcandpost)
    const cleanCity = clean(city)
    const cleanState = clean(state)
    const cleanPincode = clean(pincode).replace(/\D/g, "")
    const cleanLang = clean(language || "HI").toUpperCase()
    const cleanNameLocal = clean(namelocal)
    const cleanAddressLocal = clean(addresslocal)

    if (!cleanAadhaar || cleanAadhaar.length !== 12) {
      throw new Error("Valid 12-digit Aadhaar number is required")
    }
    if (!cleanName) throw new Error("Full name in English is required")
    if (!cleanFather) throw new Error("Father/Guardian name in English is required")
    if (!cleanDob) throw new Error("Date of birth is required")
    if (!cleanPincode || cleanPincode.length !== 6) {
      throw new Error("Valid 6-digit PIN code is required")
    }
    if (!cleanHouseno) throw new Error("House/Building number is required")
    if (!cleanStreet) throw new Error("Street/Locality name is required")
    if (!cleanVtc) throw new Error("Village/Town/Post Office is required")
    if (!cleanCity) throw new Error("City or District name is required")
    if (!cleanState) throw new Error("State name is required")
    if (!cleanNameLocal) throw new Error("Name in local language script is required")
    if (!cleanAddressLocal) throw new Error("Full address in local language script is required")
    if (!photoBase64) throw new Error("Applicant photo is required (JPEG/PNG, max 2MB)")

    // Normalize DOB to DD-MM-YYYY
    let formattedDob = cleanDob
    if (/^\d{4}-\d{2}-\d{2}$/.test(cleanDob)) {
      const [yyyy, mm, dd] = cleanDob.split("-")
      formattedDob = `${dd}-${mm}-${yyyy}`
    } else if (/^\d{2}\/\d{2}\/\d{4}$/.test(cleanDob)) {
      formattedDob = cleanDob.replace(/\//g, "-")
    }

    const key = this.getApiKey()
    const cleanB64 = String(photoBase64).replace(/^data:image\/[a-zA-Z]+;base64,/, "").trim()
    const buffer = Buffer.from(cleanB64, "base64")
    const blob = new Blob([buffer], { type: "image/jpeg" })

    const fd = new FormData()
    fd.append("api_key", key)
    fd.append("aadharno", cleanAadhaar)
    fd.append("name", cleanName)
    fd.append("fathername", cleanFather)
    fd.append("dobadhar", formattedDob)
    fd.append("gender", cleanGender)
    fd.append("imagefile", blob, "photo.jpg")
    fd.append("houseno", cleanHouseno)
    fd.append("streetlocality", cleanStreet)
    fd.append("vtcandpost", cleanVtc)
    fd.append("city", cleanCity)
    fd.append("state", cleanState)
    fd.append("pincode", cleanPincode)
    if (address) fd.append("address", clean(address))
    fd.append("language", cleanLang)
    fd.append("namelocal", cleanNameLocal)
    if (birththithilocal) fd.append("birththithilocal", clean(birththithilocal))
    if (genderlocal) fd.append("genderlocal", clean(genderlocal))
    fd.append("addresslocal", cleanAddressLocal)

    const response = await this.request("v2/aadhar-manual", {
      method: "POST",
      body: fd,
      timeoutMs: 60000,
    })

    if (
      response.status === "error" ||
      response.status === false ||
      response.status === "101" ||
      (!response.data && !response.pdf_url)
    ) {
      throw new Error(response.message || "Failed to generate Aadhaar card manual print PDF")
    }

    const data = response.data || response
    return {
      success: true,
      service: "AADHAAR_MANUAL",
      aadhaarNo: cleanAadhaar,
      name: cleanName,
      pdfUrl: data.pdf_url || response.pdf_url || null,
      pdfBase64: data.pdf_base64 || response.pdf_base64 || null,
      image: data.image || null,
      balanceRemaining: response.new_balance || response.balance_remaining || response.balance,
      data,
      raw: response,
    }
  }

  async generatePanCardPrintV2({
    pan,
    name,
    father_name,
    dob,
    gender = "Male",
    pan_type = "UTI-NONMINOR",
    photoBase64,
    signatureBase64 = "",
  }) {
    const cleanPan = clean(pan).replace(/\s+/g, "").toUpperCase()
    const cleanName = clean(name)
    const cleanFather = clean(father_name)
    const cleanDob = clean(dob)
    const cleanGender = clean(gender)
    const cleanPanType = clean(pan_type || "UTI-NONMINOR").toUpperCase()

    if (!cleanPan || !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(cleanPan)) {
      throw new Error("Valid 10-character PAN number is required (e.g. ABCDE1234F)")
    }
    if (!cleanName) throw new Error("Full name on PAN Card is required")
    if (!cleanFather) throw new Error("Father's name on PAN Card is required")
    if (!cleanDob) throw new Error("Date of birth is required")
    if (!photoBase64) throw new Error("Applicant photo is required (Base64 data URI)")

    const isMinor = cleanPanType.includes("MINOR") && !cleanPanType.includes("NONMINOR")
    if (!isMinor && !signatureBase64) {
      throw new Error("Applicant signature is required for adult / NONMINOR PAN cards")
    }

    // Normalize DOB to DD/MM/YYYY
    let formattedDob = cleanDob
    if (/^\d{4}-\d{2}-\d{2}$/.test(cleanDob)) {
      const [yyyy, mm, dd] = cleanDob.split("-")
      formattedDob = `${dd}/${mm}/${yyyy}`
    } else if (/^\d{2}-\d{2}-\d{4}$/.test(cleanDob)) {
      formattedDob = cleanDob.replace(/-/g, "/")
    }

    // Ensure photo and signature have data URI prefix as required by API
    let formattedPhoto = photoBase64.trim()
    if (!formattedPhoto.startsWith("data:")) {
      formattedPhoto = `data:image/jpeg;base64,${formattedPhoto}`
    }

    let formattedSig = signatureBase64.trim()
    if (formattedSig && !formattedSig.startsWith("data:")) {
      formattedSig = `data:image/png;base64,${formattedSig}`
    }

    const key = this.getApiKey()
    const body = {
      api_key: key,
      pan: cleanPan,
      name: cleanName,
      father_name: cleanFather,
      dob: formattedDob,
      gender: cleanGender,
      pan_type: cleanPanType,
      photo: formattedPhoto,
      signature: formattedSig,
    }

    const response = await this.request("v2/pan_card_print", {
      method: "POST",
      body,
      timeoutMs: 60000,
    })

    if (
      response.status === "error" ||
      response.status === false ||
      response.error_code ||
      (!response.data && !response.pdf_url)
    ) {
      throw new Error(response.message || "Failed to generate high-resolution PAN Card print")
    }

    const data = response.data || response
    return {
      success: true,
      service: "PAN_PRINT_V2",
      panNumber: cleanPan,
      name: cleanName,
      panType: cleanPanType,
      pdfUrl: data.pdf_url || response.pdf_url || null,
      pdfBase64: data.pdf_base64 || response.pdf_base64 || null,
      balanceRemaining: response.balance || response.balance_remaining,
      data,
      raw: response,
    }
  }

  async fetchGstToPan({ gst }) {
    const cleanGst = clean(gst).replace(/[\s-]/g, "").toUpperCase()
    if (!cleanGst || cleanGst.length !== 15) {
      throw new Error("Valid 15-character GSTIN number is required (e.g. 24AAACC1206D1ZM)")
    }

    const key = this.getApiKey()
    const query = new URLSearchParams({
      apiKey: key,
      api_key: key,
      gst: cleanGst,
    })

    const response = await this.request(`gst_to_pan_verification?${query.toString()}`, {
      method: "GET",
      timeoutMs: 45000,
    })

    if (response.status === false || response.error_code || (!response.pan && !response.data?.pan)) {
      throw new Error(response.message || "Failed to find linked PAN from GST number")
    }

    const data = response.data || response
    return {
      success: true,
      service: "GST_TO_PAN",
      gst: cleanGst,
      pan: (data.pan || response.pan || cleanGst.slice(2, 12)).toUpperCase(),
      message: response.message || "GST to PAN fetched successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    }
  }

  async fetchPanToGst({ pan }) {
    const cleanPan = clean(pan).replace(/[\s-]/g, "").toUpperCase()
    if (!cleanPan || !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(cleanPan)) {
      throw new Error("Valid 10-character PAN number is required (e.g. ABCDE1234F)")
    }

    const key = this.getApiKey()
    const body = {
      api_key: key,
      pan: cleanPan,
    }

    const response = await this.request("pan_to_gst", {
      method: "POST",
      body,
      timeoutMs: 45000,
    })

    if (response.status === "error" || response.status === false || response.error_code) {
      throw new Error(response.message || "Failed to find registered GST numbers for this PAN")
    }

    const items = Array.isArray(response.items)
      ? response.items
      : Array.isArray(response.data?.items)
      ? response.data.items
      : Array.isArray(response.data)
      ? response.data
      : []

    return {
      success: true,
      service: "PAN_TO_GST",
      pan: cleanPan,
      count: Number(response.count ?? items.length),
      items: items.map((it) => ({
        gstin: it.gstin || it.gst || "",
        authStatus: it.auth_status || it.authStatus || it.status || "Active",
        auth_status: it.auth_status || it.authStatus || it.status || "Active",
        state: it.state || it.state_jurisdiction || "",
      })),
      message: response.message || "PAN to GST retrieved successfully",
      balanceRemaining: response.balance || response.balance_left,
      raw: response,
    }
  }

  async fetchPanToAadhaar({ pan }) {
    const cleanPan = clean(pan).replace(/[\s-]/g, "").toUpperCase()
    if (!cleanPan || !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(cleanPan)) {
      throw new Error("Valid 10-character PAN number is required (e.g. ABCDE1234F)")
    }

    const key = this.getApiKey()
    const body = {
      api_key: key,
      pan: cleanPan,
      panno: cleanPan,
    }

    const response = await this.request("pan_to_aadhaar", {
      method: "POST",
      body,
      timeoutMs: 45000,
    })

    if (
      response.status === "error" ||
      response.status === false ||
      response.status === "404" ||
      response.error_code ||
      (!response.aadhaar && !response.data?.aadhaar && !response.aadhaar_no && !response.data?.aadhaar_no)
    ) {
      throw new Error(response.message || "Aadhaar record not linked or temporarily unavailable for this PAN")
    }

    const data = response.data || response
    return {
      success: true,
      service: "PAN_TO_AADHAAR",
      pan: cleanPan,
      aadhaar: data.aadhaar || data.aadhaar_no || data.aadhaar_number || response.aadhaar || "",
      name: data.name || data.full_name || "",
      message: response.message || "Linked Aadhaar number retrieved successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    }
  }

  async lookupMobileToRc({ mobile }) {
    const cleanMobile = clean(mobile).replace(/\D/g, "")
    if (!cleanMobile || cleanMobile.length !== 10) {
      throw new Error("Valid 10-digit mobile number is required (e.g. 9876543210)")
    }

    const key = this.getApiKey()
    const body = {
      api_key: key,
      mobile: cleanMobile,
      mobileNumber: cleanMobile,
    }

    const response = await this.request("mobile_to_rc", {
      method: "POST",
      body,
      timeoutMs: 45000,
    })

    if (
      response.status === false ||
      response.status === "error" ||
      response.error_code ||
      (!response.data && !Array.isArray(response.rc_numbers))
    ) {
      throw new Error(response.message || "No registered vehicle RC records found for this mobile number")
    }

    const data = response.data || response
    const rcList = Array.isArray(data.rc_numbers)
      ? data.rc_numbers
      : Array.isArray(data.vehicles)
      ? data.vehicles
      : []

    return {
      success: true,
      service: "MOBILE_TO_RC",
      mobile: cleanMobile,
      count: Number(data.count ?? rcList.length),
      rcNumbers: rcList,
      message: response.message || "Vehicles found successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    }
  }

  async fetchPanAddressDetails({ pan }) {
    const cleanPan = clean(pan).replace(/[\s-]/g, "").toUpperCase()
    if (!cleanPan || !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(cleanPan)) {
      throw new Error("Valid 10-character PAN number is required (e.g. ABCDE1234F)")
    }

    const key = this.getApiKey()
    const body = {
      api_key: key,
      pan: cleanPan,
      panno: cleanPan,
    }

    const response = await this.request("pan_address_details", {
      method: "POST",
      body,
      timeoutMs: 45000,
    })

    if (
      response.status === false ||
      response.status === "error" ||
      response.error_code ||
      (!response.data && !response.address)
    ) {
      throw new Error(response.message || "PAN address record not found or temporarily unavailable")
    }

    const data = response.data || response
    const addr = data.address || {}

    return {
      success: true,
      service: "PAN_ADDRESS_DETAILS",
      pan: cleanPan,
      fullName: data.full_name || data.name || "",
      dob: data.dob || "",
      category: data.category || "",
      aadhaarLinked: Boolean(data.aadhaar_linked),
      maskedAadhaar: data.masked_aadhaar || "",
      email: data.email || "",
      phone: data.phone_number || data.phone || "",
      address: {
        line1: addr.line_1 || addr.line1 || "",
        line2: addr.line_2 || addr.line2 || "",
        street: addr.street || "",
        city: addr.city || "",
        state: addr.state || "",
        zip: addr.zip || addr.pincode || "",
        country: addr.country || "INDIA",
        full: addr.full || [addr.line_1, addr.line_2, addr.street, addr.city, addr.state, addr.zip].filter(Boolean).join(", "),
      },
      message: response.message || "PAN address details retrieved successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    }
  }

  async extractPanFromImage({ photoBase64, mimeType = "image/jpeg" }) {
    if (!photoBase64) {
      throw new Error("PAN card image is required (JPEG/PNG, max 5MB)")
    }

    const key = this.getApiKey()
    const cleanB64 = String(photoBase64).replace(/^data:image\/[a-zA-Z]+;base64,/, "").trim()
    const buffer = Buffer.from(cleanB64, "base64")
    const blob = new Blob([buffer], { type: mimeType || "image/jpeg" })

    const form = new FormData()
    form.append("apiKey", key)
    form.append("api_key", key)
    form.append("pan_image", blob, "pan_card.jpg")

    const response = await this.request("pan_ocr", {
      method: "POST",
      body: form,
      timeoutMs: 60000,
    })

    if (
      response.status === false ||
      response.status === "error" ||
      response.error_code ||
      (!response.data && !response.pan_number && !response.pan)
    ) {
      throw new Error(response.message || "Failed to extract PAN card details from image")
    }

    const data = response.data || response
    return {
      success: true,
      service: "PAN_OCR",
      panNumber: data.pan_number || data.pan || data.pan_no || "",
      name: data.name || data.full_name || "",
      fatherName: data.father_name || data.fatherName || data.father || "",
      dob: data.dob || data.date_of_birth || "",
      confidence: data.confidence || "High",
      message: response.message || "PAN card details extracted successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    }
  }


  async lookupDlToMobile(input = {}) {
    const key = this.getApiKey();
    const query = new URLSearchParams({ apiKey: key, api_key: key });
    if (input.dlNo !== undefined) query.set("dlNo", String(input.dlNo));
    if (input.dob !== undefined) query.set("dob", String(input.dob));
    
    // Also set common aliases
    if (input.dlNumber) query.set("dlNo", String(input.dlNumber));
    
    
    
    
    
    
    

    const response = await this.request(`dl_to_mobile_p4p?${query.toString()}`, {
      method: "GET",
      timeoutMs: 60000,
    });

    if (response.status === false || response.success === false || response.error) {
      throw new Error(response.message || response.error || "Failed to process DL to Mobile Lookup");
    }

    return {
      success: true,
      service: "SVC-DL-TO-MOBILE",
      identifier: input.dlNo || input.dob,
      data: response.data || response,
      pdfBase64: response.pdf_base64 || response.pdf || response.data?.pdf || null,
      pdfUrl: response.pdf_url || response.url || response.data?.pdf_url || null,
      message: response.message || "DL to Mobile Lookup processed successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    };
  }

  async findDlToMobileAkfast(input = {}) {
    const key = this.getApiKey();
    const query = new URLSearchParams({ apiKey: key, api_key: key });
    if (input.dlNumber !== undefined) query.set("dlNumber", String(input.dlNumber));
    if (input.dob !== undefined) query.set("dob", String(input.dob));
    
    // Also set common aliases
    
    if (input.dlNo) query.set("dlNumber", String(input.dlNo));
    
    
    
    
    
    

    const response = await this.request(`dl_mobile_find?${query.toString()}`, {
      method: "GET",
      timeoutMs: 60000,
    });

    if (response.status === false || response.success === false || response.error) {
      throw new Error(response.message || response.error || "Failed to process DL to Mobile Find (AKFast)");
    }

    return {
      success: true,
      service: "SVC-DL-TO-MOBILE-AKFAST",
      identifier: input.dlNumber || input.dob,
      data: response.data || response,
      pdfBase64: response.pdf_base64 || response.pdf || response.data?.pdf || null,
      pdfUrl: response.pdf_url || response.url || response.data?.pdf_url || null,
      message: response.message || "DL to Mobile Find (AKFast) processed successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    };
  }

  async checkChallanByMobile(input = {}) {
    const key = this.getApiKey();
    const body = { apiKey: key, api_key: key };
    if (input.mobile !== undefined) body.mobile = input.mobile;

    const response = await this.request("challan_by_mobile", {
      method: "POST",
      body,
      timeoutMs: 60000,
    });

    if (response.status === false || response.success === false || response.error) {
      throw new Error(response.message || response.error || "Failed to process Challan by Mobile Number");
    }

    return {
      success: true,
      service: "SVC-CHALLAN-MOBILE",
      identifier: input.mobile,
      data: response.data || response,
      pdfBase64: response.pdf_base64 || response.pdf || response.data?.pdf || null,
      pdfUrl: response.pdf_url || response.url || response.data?.pdf_url || null,
      message: response.message || "Challan by Mobile Number processed successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    };
  }

  async checkChallanDetailsAkfast(input = {}) {
    const key = this.getApiKey();
    const query = new URLSearchParams({ apiKey: key, api_key: key });
    if (input.vehicleNumber !== undefined) query.set("vehicleNumber", String(input.vehicleNumber));
    
    // Also set common aliases
    
    
    if (input.vehicalNo || input.vehicle_number) query.set("vehicleNumber", String(input.vehicalNo || input.vehicle_number));
    
    
    
    
    

    const response = await this.request(`challan_details_check?${query.toString()}`, {
      method: "GET",
      timeoutMs: 60000,
    });

    if (response.status === false || response.success === false || response.error) {
      throw new Error(response.message || response.error || "Failed to process Challan Details Check (AKFast)");
    }

    return {
      success: true,
      service: "SVC-CHALLAN-DETAILS",
      identifier: input.vehicleNumber,
      data: response.data || response,
      pdfBase64: response.pdf_base64 || response.pdf || response.data?.pdf || null,
      pdfUrl: response.pdf_url || response.url || response.data?.pdf_url || null,
      message: response.message || "Challan Details Check (AKFast) processed successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    };
  }

  async fetchDlAdvanceDetails(input = {}) {
    const key = this.getApiKey();
    const body = { apiKey: key, api_key: key };
    if (input.dl !== undefined) body.dl = input.dl;
    if (input.dob !== undefined) body.dob = input.dob;

    const response = await this.request("dl_advance_details", {
      method: "POST",
      body,
      timeoutMs: 60000,
    });

    if (response.status === false || response.success === false || response.error) {
      throw new Error(response.message || response.error || "Failed to process Driving Licence Advance Details");
    }

    return {
      success: true,
      service: "SVC-DL-ADVANCE",
      identifier: input.dl || input.dob,
      data: response.data || response,
      pdfBase64: response.pdf_base64 || response.pdf || response.data?.pdf || null,
      pdfUrl: response.pdf_url || response.url || response.data?.pdf_url || null,
      message: response.message || "Driving Licence Advance Details processed successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    };
  }

  async downloadDlPdfBlue(input = {}) {
    const key = this.getApiKey();
    const query = new URLSearchParams({ apiKey: key, api_key: key });
    if (input.dlNumber !== undefined) query.set("dlNumber", String(input.dlNumber));
    if (input.dob !== undefined) query.set("dob", String(input.dob));
    
    // Also set common aliases
    
    if (input.dlNo) query.set("dlNumber", String(input.dlNo));
    
    
    
    
    
    

    const response = await this.request(`dl_pdf_blue?${query.toString()}`, {
      method: "GET",
      timeoutMs: 60000,
    });

    if (response.status === false || response.success === false || response.error) {
      throw new Error(response.message || response.error || "Failed to process DL PDF (Blue Type Format)");
    }

    return {
      success: true,
      service: "SVC-DL-PDF-BLUE",
      identifier: input.dlNumber || input.dob,
      data: response.data || response,
      pdfBase64: response.pdf_base64 || response.pdf || response.data?.pdf || null,
      pdfUrl: response.pdf_url || response.url || response.data?.pdf_url || null,
      message: response.message || "DL PDF (Blue Type Format) processed successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    };
  }

  async downloadDlPdfWhite(input = {}) {
    const key = this.getApiKey();
    const query = new URLSearchParams({ apiKey: key, api_key: key });
    if (input.dlNumber !== undefined) query.set("dlNumber", String(input.dlNumber));
    if (input.dob !== undefined) query.set("dob", String(input.dob));
    if (input.type !== undefined) query.set("type", String(input.type));
    
    // Also set common aliases
    
    if (input.dlNo) query.set("dlNumber", String(input.dlNo));
    
    
    
    
    
    

    const response = await this.request(`dl_pdf_white?${query.toString()}`, {
      method: "GET",
      timeoutMs: 60000,
    });

    if (response.status === false || response.success === false || response.error) {
      throw new Error(response.message || response.error || "Failed to process DL PDF (White Type Format)");
    }

    return {
      success: true,
      service: "SVC-DL-PDF-WHITE",
      identifier: input.dlNumber || input.dob || input.type,
      data: response.data || response,
      pdfBase64: response.pdf_base64 || response.pdf || response.data?.pdf || null,
      pdfUrl: response.pdf_url || response.url || response.data?.pdf_url || null,
      message: response.message || "DL PDF (White Type Format) processed successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    };
  }

  async verifyRcDetailsAkfast(input = {}) {
    const key = this.getApiKey();
    const query = new URLSearchParams({ apiKey: key, api_key: key });
    if (input.vehicleNumber !== undefined) query.set("vehicleNumber", String(input.vehicleNumber));
    
    // Also set common aliases
    
    
    if (input.vehicalNo || input.vehicle_number) query.set("vehicleNumber", String(input.vehicalNo || input.vehicle_number));
    
    
    
    
    

    const response = await this.request(`rc_details_verify?${query.toString()}`, {
      method: "GET",
      timeoutMs: 60000,
    });

    if (response.status === false || response.success === false || response.error) {
      throw new Error(response.message || response.error || "Failed to process RC Details Verify");
    }

    return {
      success: true,
      service: "SVC-RC-DETAILS-VERIFY",
      identifier: input.vehicleNumber,
      data: response.data || response,
      pdfBase64: response.pdf_base64 || response.pdf || response.data?.pdf || null,
      pdfUrl: response.pdf_url || response.url || response.data?.pdf_url || null,
      message: response.message || "RC Details Verify processed successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    };
  }

  async downloadRcPdfAkfast(input = {}) {
    const key = this.getApiKey();
    const query = new URLSearchParams({ apiKey: key, api_key: key });
    if (input.vehicleNumber !== undefined) query.set("vehicleNumber", String(input.vehicleNumber));
    if (input.fatherName !== undefined) query.set("fatherName", String(input.fatherName));
    
    // Also set common aliases
    
    
    if (input.vehicalNo || input.vehicle_number) query.set("vehicleNumber", String(input.vehicalNo || input.vehicle_number));
    
    
    
    
    

    const response = await this.request(`rc_pdf_download?${query.toString()}`, {
      method: "GET",
      timeoutMs: 60000,
    });

    if (response.status === false || response.success === false || response.error) {
      throw new Error(response.message || response.error || "Failed to process RC PDF Download (AKFast)");
    }

    return {
      success: true,
      service: "SVC-RC-PDF-DOWNLOAD",
      identifier: input.vehicleNumber || input.fatherName,
      data: response.data || response,
      pdfBase64: response.pdf_base64 || response.pdf || response.data?.pdf || null,
      pdfUrl: response.pdf_url || response.url || response.data?.pdf_url || null,
      message: response.message || "RC PDF Download (AKFast) processed successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    };
  }

  async printRcOther(input = {}) {
    const key = this.getApiKey();
    const query = new URLSearchParams({ apiKey: key, api_key: key });
    if (input.vehicalNo !== undefined) query.set("vehicalNo", String(input.vehicalNo));
    if (input.pdfType !== undefined) query.set("pdfType", String(input.pdfType));
    if (input.fatherName !== undefined) query.set("fatherName", String(input.fatherName));
    
    // Also set common aliases
    
    
    
    
    
    
    
    

    const response = await this.request(`rc_pdf_verification?${query.toString()}`, {
      method: "GET",
      timeoutMs: 60000,
    });

    if (response.status === false || response.success === false || response.error) {
      throw new Error(response.message || response.error || "Failed to process RC Print (Other Format)");
    }

    return {
      success: true,
      service: "SVC-RC-PRINT-OTHER",
      identifier: input.vehicalNo || input.pdfType || input.fatherName,
      data: response.data || response,
      pdfBase64: response.pdf_base64 || response.pdf || response.data?.pdf || null,
      pdfUrl: response.pdf_url || response.url || response.data?.pdf_url || null,
      message: response.message || "RC Print (Other Format) processed successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    };
  }

  async generateVehicleRcPdfV2(input = {}) {
    const key = this.getApiKey();
    const body = { apiKey: key, api_key: key };
    if (input.vehicle_number !== undefined) body.vehicle_number = input.vehicle_number;
    if (input.rc_type !== undefined) body.rc_type = input.rc_type;

    const response = await this.request("v2/vehicle-rc-pdf", {
      method: "POST",
      body,
      timeoutMs: 60000,
    });

    if (response.status === false || response.success === false || response.error) {
      throw new Error(response.message || response.error || "Failed to process Vehicle RC PDF (Next)");
    }

    return {
      success: true,
      service: "SVC-VEHICLE-RC-PDF-V2",
      identifier: input.vehicle_number || input.rc_type,
      data: response.data || response,
      pdfBase64: response.pdf_base64 || response.pdf || response.data?.pdf || null,
      pdfUrl: response.pdf_url || response.url || response.data?.pdf_url || null,
      message: response.message || "Vehicle RC PDF (Next) processed successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    };
  }

  async openNsdlAccount(input = {}) {
    const key = this.getApiKey();
    const body = { apiKey: key, api_key: key };
    if (input.name !== undefined) body.name = input.name;
    if (input.mobile !== undefined) body.mobile = input.mobile;
    if (input.email !== undefined) body.email = input.email;
    if (input.date_of_birth !== undefined) body.date_of_birth = input.date_of_birth;
    if (input.address !== undefined) body.address = input.address;
    if (input.state_name !== undefined) body.state_name = input.state_name;
    if (input.city_name !== undefined) body.city_name = input.city_name;
    if (input.pincode !== undefined) body.pincode = input.pincode;
    if (input.pancard !== undefined) body.pancard = input.pancard;
    if (input.account_type !== undefined) body.account_type = input.account_type;

    const response = await this.request("nsdl_account_opening", {
      method: "POST",
      body,
      timeoutMs: 60000,
    });

    if (response.status === false || response.success === false || response.error) {
      throw new Error(response.message || response.error || "Failed to process NSDL Payment Bank Account Opening");
    }

    return {
      success: true,
      service: "SVC-NSDL-ACCOUNT-OPENING",
      identifier: input.name || input.mobile || input.email || input.date_of_birth || input.address || input.state_name || input.city_name || input.pincode || input.pancard || input.account_type,
      data: response.data || response,
      pdfBase64: response.pdf_base64 || response.pdf || response.data?.pdf || null,
      pdfUrl: response.pdf_url || response.url || response.data?.pdf_url || null,
      message: response.message || "NSDL Payment Bank Account Opening processed successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    };
  }

  async searchMcaCin(input = {}) {
    const key = this.getApiKey();
    const body = { apiKey: key, api_key: key };
    if (input.cin !== undefined) body.cin = input.cin;

    const response = await this.request("mca_cin_search", {
      method: "POST",
      body,
      timeoutMs: 60000,
    });

    if (response.status === false || response.success === false || response.error) {
      throw new Error(response.message || response.error || "Failed to process MCA Company CIN Search");
    }

    return {
      success: true,
      service: "SVC-MCA-CIN-SEARCH",
      identifier: input.cin,
      data: response.data || response,
      pdfBase64: response.pdf_base64 || response.pdf || response.data?.pdf || null,
      pdfUrl: response.pdf_url || response.url || response.data?.pdf_url || null,
      message: response.message || "MCA Company CIN Search processed successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    };
  }

  async verifyDirectorDin(input = {}) {
    const key = this.getApiKey();
    const body = { apiKey: key, api_key: key };
    if (input.din !== undefined) body.din = input.din;
    if (input.dob !== undefined) body.dob = input.dob;

    const response = await this.request("din_verification", {
      method: "POST",
      body,
      timeoutMs: 60000,
    });

    if (response.status === false || response.success === false || response.error) {
      throw new Error(response.message || response.error || "Failed to process Company Director DIN Verification");
    }

    return {
      success: true,
      service: "SVC-DIN-VERIFICATION",
      identifier: input.din || input.dob,
      data: response.data || response,
      pdfBase64: response.pdf_base64 || response.pdf || response.data?.pdf || null,
      pdfUrl: response.pdf_url || response.url || response.data?.pdf_url || null,
      message: response.message || "Company Director DIN Verification processed successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    };
  }

  async verifyTinNumber(input = {}) {
    const key = this.getApiKey();
    const body = { apiKey: key, api_key: key };
    if (input.tin !== undefined) body.tin = input.tin;

    const response = await this.request("tin_verification", {
      method: "POST",
      body,
      timeoutMs: 60000,
    });

    if (response.status === false || response.success === false || response.error) {
      throw new Error(response.message || response.error || "Failed to process TIN Number Verification");
    }

    return {
      success: true,
      service: "SVC-TIN-VERIFICATION",
      identifier: input.tin,
      data: response.data || response,
      pdfBase64: response.pdf_base64 || response.pdf || response.data?.pdf || null,
      pdfUrl: response.pdf_url || response.url || response.data?.pdf_url || null,
      message: response.message || "TIN Number Verification processed successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    };
  }

  async findMobileToMultiAccount(input = {}) {
    const key = this.getApiKey();
    const body = { apiKey: key, api_key: key };
    if (input.mobile !== undefined) body.mobile = input.mobile;

    const response = await this.request("mobile_to_multi_account", {
      method: "POST",
      body,
      timeoutMs: 60000,
    });

    if (response.status === false || response.success === false || response.error) {
      throw new Error(response.message || response.error || "Failed to process Mobile to Multiple Bank Accounts");
    }

    return {
      success: true,
      service: "SVC-MOBILE-TO-MULTI-ACCOUNT",
      identifier: input.mobile,
      data: response.data || response,
      pdfBase64: response.pdf_base64 || response.pdf || response.data?.pdf || null,
      pdfUrl: response.pdf_url || response.url || response.data?.pdf_url || null,
      message: response.message || "Mobile to Multiple Bank Accounts processed successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    };
  }

  async findMobileToMultiBankAkfast(input = {}) {
    const key = this.getApiKey();
    const body = { apiKey: key, api_key: key };
    if (input.mobile !== undefined) body.mobile = input.mobile;

    const response = await this.request("mobile_to_multiple_bank_account", {
      method: "POST",
      body,
      timeoutMs: 60000,
    });

    if (response.status === false || response.success === false || response.error) {
      throw new Error(response.message || response.error || "Failed to process Mobile to Multiple Bank Account (AKFast)");
    }

    return {
      success: true,
      service: "SVC-MOBILE-TO-MULTI-BANK-AKFAST",
      identifier: input.mobile,
      data: response.data || response,
      pdfBase64: response.pdf_base64 || response.pdf || response.data?.pdf || null,
      pdfUrl: response.pdf_url || response.url || response.data?.pdf_url || null,
      message: response.message || "Mobile to Multiple Bank Account (AKFast) processed successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    };
  }

  async fetchMobileToIfscAccount(input = {}) {
    const key = this.getApiKey();
    const body = { apiKey: key, api_key: key };
    if (input.mobile !== undefined) body.mobile = input.mobile;

    const response = await this.request("mobile_to_ifsc_account", {
      method: "POST",
      body,
      timeoutMs: 60000,
    });

    if (response.status === false || response.success === false || response.error) {
      throw new Error(response.message || response.error || "Failed to process Mobile to IFSC Account Details");
    }

    return {
      success: true,
      service: "SVC-MOBILE-TO-IFSC-ACCOUNT",
      identifier: input.mobile,
      data: response.data || response,
      pdfBase64: response.pdf_base64 || response.pdf || response.data?.pdf || null,
      pdfUrl: response.pdf_url || response.url || response.data?.pdf_url || null,
      message: response.message || "Mobile to IFSC Account Details processed successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    };
  }

  async checkAadhaarPanLink(input = {}) {
    const key = this.getApiKey();
    const body = { apiKey: key, api_key: key };
    if (input.aadhaar !== undefined) body.aadhaar = input.aadhaar;
    if (input.pan !== undefined) body.pan = input.pan;

    const response = await this.request("aadhaar_pan_link_check", {
      method: "POST",
      body,
      timeoutMs: 60000,
    });

    if (response.status === false || response.success === false || response.error) {
      throw new Error(response.message || response.error || "Failed to process Aadhaar-PAN Link Check");
    }

    return {
      success: true,
      service: "SVC-AADHAAR-PAN-LINK-CHECK",
      identifier: input.aadhaar || input.pan,
      data: response.data || response,
      pdfBase64: response.pdf_base64 || response.pdf || response.data?.pdf || null,
      pdfUrl: response.pdf_url || response.url || response.data?.pdf_url || null,
      message: response.message || "Aadhaar-PAN Link Check processed successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    };
  }

  async checkMobileToPanLink(input = {}) {
    const key = this.getApiKey();
    const body = { apiKey: key, api_key: key };
    if (input.mobile !== undefined) body.mobile = input.mobile;

    const response = await this.request("mobile_to_pan_link", {
      method: "POST",
      body,
      timeoutMs: 60000,
    });

    if (response.status === false || response.success === false || response.error) {
      throw new Error(response.message || response.error || "Failed to process Mobile Number to PAN Link Check");
    }

    return {
      success: true,
      service: "SVC-MOBILE-TO-PAN-LINK",
      identifier: input.mobile,
      data: response.data || response,
      pdfBase64: response.pdf_base64 || response.pdf || response.data?.pdf || null,
      pdfUrl: response.pdf_url || response.url || response.data?.pdf_url || null,
      message: response.message || "Mobile Number to PAN Link Check processed successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    };
  }

  async checkPanToBankLink(input = {}) {
    const key = this.getApiKey();
    const body = { apiKey: key, api_key: key };
    if (input.pan !== undefined) body.pan = input.pan;
    if (input.account !== undefined) body.account = input.account;
    if (input.ifsc !== undefined) body.ifsc = input.ifsc;

    const response = await this.request("pan_to_bank_link", {
      method: "POST",
      body,
      timeoutMs: 60000,
    });

    if (response.status === false || response.success === false || response.error) {
      throw new Error(response.message || response.error || "Failed to process PAN to Bank Account Details");
    }

    return {
      success: true,
      service: "SVC-PAN-TO-BANK-LINK",
      identifier: input.pan || input.account || input.ifsc,
      data: response.data || response,
      pdfBase64: response.pdf_base64 || response.pdf || response.data?.pdf || null,
      pdfUrl: response.pdf_url || response.url || response.data?.pdf_url || null,
      message: response.message || "PAN to Bank Account Details processed successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    };
  }

  async findAadhaarToPanV2(input = {}) {
    const key = this.getApiKey();
    const query = new URLSearchParams({ apiKey: key, api_key: key });
    if (input.uidNumber !== undefined) query.set("uidNumber", String(input.uidNumber));
    
    // Also set common aliases
    
    
    
    if (input.aadhaar || input.aadhaarNumber) query.set("uidNumber", String(input.aadhaar || input.aadhaarNumber));
    
    
    
    

    const response = await this.request(`aadhar_to_pan_find_v2?${query.toString()}`, {
      method: "GET",
      timeoutMs: 60000,
    });

    if (response.status === false || response.success === false || response.error) {
      throw new Error(response.message || response.error || "Failed to process Aadhaar to PAN Find (V2)");
    }

    return {
      success: true,
      service: "SVC-AADHAAR-TO-PAN-V2",
      identifier: input.uidNumber,
      data: response.data || response,
      pdfBase64: response.pdf_base64 || response.pdf || response.data?.pdf || null,
      pdfUrl: response.pdf_url || response.url || response.data?.pdf_url || null,
      message: response.message || "Aadhaar to PAN Find (V2) processed successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    };
  }

  async verifyMaskPanAkfast(input = {}) {
    const key = this.getApiKey();
    const query = new URLSearchParams({ apiKey: key, api_key: key });
    if (input.aadhaarNumber !== undefined) query.set("aadhaarNumber", String(input.aadhaarNumber));
    
    // Also set common aliases
    
    
    
    
    if (input.uidNumber || input.aadhaar) query.set("aadhaarNumber", String(input.uidNumber || input.aadhaar));
    
    
    

    const response = await this.request(`mask_pan_verification?${query.toString()}`, {
      method: "GET",
      timeoutMs: 60000,
    });

    if (response.status === false || response.success === false || response.error) {
      throw new Error(response.message || response.error || "Failed to process Masked PAN Verification");
    }

    return {
      success: true,
      service: "SVC-MASK-PAN-VERIFICATION",
      identifier: input.aadhaarNumber,
      data: response.data || response,
      pdfBase64: response.pdf_base64 || response.pdf || response.data?.pdf || null,
      pdfUrl: response.pdf_url || response.url || response.data?.pdf_url || null,
      message: response.message || "Masked PAN Verification processed successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    };
  }

  async fetchPanToDetails(input = {}) {
    const key = this.getApiKey();
    const query = new URLSearchParams({ apiKey: key, api_key: key });
    if (input.panNumber !== undefined) query.set("panNumber", String(input.panNumber));
    
    // Also set common aliases
    
    
    
    
    
    if (input.pan) query.set("panNumber", String(input.pan));
    
    

    const response = await this.request(`pan_to_details?${query.toString()}`, {
      method: "GET",
      timeoutMs: 60000,
    });

    if (response.status === false || response.success === false || response.error) {
      throw new Error(response.message || response.error || "Failed to process PAN to Full Details");
    }

    return {
      success: true,
      service: "SVC-PAN-TO-DETAILS",
      identifier: input.panNumber,
      data: response.data || response,
      pdfBase64: response.pdf_base64 || response.pdf || response.data?.pdf || null,
      pdfUrl: response.pdf_url || response.url || response.data?.pdf_url || null,
      message: response.message || "PAN to Full Details processed successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    };
  }

  async maskAadhaarImage(input = {}) {
    const rawPhoto = input.photoBase64 || input.front_image || input.image || input.photo;
    if (!rawPhoto) {
      throw new Error("Aadhaar front image is required (JPEG/PNG, max 5MB)");
    }
    const mimeType = input.mimeType || "image/jpeg";
    const key = this.getApiKey();
    const cleanB64 = String(rawPhoto).replace(/^data:image\/[a-zA-Z]+;base64,/, "").trim();
    const buffer = Buffer.from(cleanB64, "base64");
    const blob = new Blob([buffer], { type: mimeType || "image/jpeg" });
    const form = new FormData();
    form.append("apiKey", key);
    form.append("api_key", key);
    form.append("front_image", blob, "aadhaar_front.jpg");

    const response = await this.request("aadhaar_masking", {
      method: "POST",
      body: form,
      timeoutMs: 60000,
    });

    if (response.status === false || response.error_code) {
      throw new Error(response.message || "Failed to mask Aadhaar card");
    }

    return {
      success: true,
      service: "SVC-AADHAAR-MASKING",
      maskedImageUrl: response.masked_image_url || response.url || response.image || null,
      message: response.message || "Aadhaar card masked successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    };
  }

  async verifyMaskAadhaarAkfast(input = {}) {
    const key = this.getApiKey();
    const query = new URLSearchParams({ apiKey: key, api_key: key });
    if (input.panNumber !== undefined) query.set("panNumber", String(input.panNumber));
    
    // Also set common aliases
    
    
    
    
    
    if (input.pan) query.set("panNumber", String(input.pan));
    
    

    const response = await this.request(`mask_aadhar_verification?${query.toString()}`, {
      method: "GET",
      timeoutMs: 60000,
    });

    if (response.status === false || response.success === false || response.error) {
      throw new Error(response.message || response.error || "Failed to process Masked Aadhaar Verification");
    }

    return {
      success: true,
      service: "SVC-MASK-AADHAAR-VERIFICATION",
      identifier: input.panNumber,
      data: response.data || response,
      pdfBase64: response.pdf_base64 || response.pdf || response.data?.pdf || null,
      pdfUrl: response.pdf_url || response.url || response.data?.pdf_url || null,
      message: response.message || "Masked Aadhaar Verification processed successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    };
  }

  async checkUpRationToAadhaar(input = {}) {
    const key = this.getApiKey();
    const query = new URLSearchParams({ apiKey: key, api_key: key });
    if (input.ration_no !== undefined) query.set("ration_no", String(input.ration_no));
    
    // Also set common aliases
    
    
    
    
    
    
    if (input.rationNumber) query.set("ration_no", String(input.rationNumber));
    

    const response = await this.request(`up_ration_to_aadhaar?${query.toString()}`, {
      method: "GET",
      timeoutMs: 60000,
    });

    if (response.status === false || response.success === false || response.error) {
      throw new Error(response.message || response.error || "Failed to process UP Ration to Aadhaar Link Check");
    }

    return {
      success: true,
      service: "SVC-UP-RATION-TO-AADHAAR",
      identifier: input.ration_no,
      data: response.data || response,
      pdfBase64: response.pdf_base64 || response.pdf || response.data?.pdf || null,
      pdfUrl: response.pdf_url || response.url || response.data?.pdf_url || null,
      message: response.message || "UP Ration to Aadhaar Link Check processed successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    };
  }

  async checkNpciStatusAkfast(input = {}) {
    const key = this.getApiKey();
    const query = new URLSearchParams({ apiKey: key, api_key: key });
    if (input.aadhaarNumber !== undefined) query.set("aadhaarNumber", String(input.aadhaarNumber));
    
    // Also set common aliases
    
    
    
    
    if (input.uidNumber || input.aadhaar) query.set("aadhaarNumber", String(input.uidNumber || input.aadhaar));
    
    
    

    const response = await this.request(`npci_status_check?${query.toString()}`, {
      method: "GET",
      timeoutMs: 60000,
    });

    if (response.status === false || response.success === false || response.error) {
      throw new Error(response.message || response.error || "Failed to process NPCI Status Check (AKFast Engine)");
    }

    return {
      success: true,
      service: "SVC-NPCI-STATUS-AKFAST",
      identifier: input.aadhaarNumber,
      data: response.data || response,
      pdfBase64: response.pdf_base64 || response.pdf || response.data?.pdf || null,
      pdfUrl: response.pdf_url || response.url || response.data?.pdf_url || null,
      message: response.message || "NPCI Status Check (AKFast Engine) processed successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    };
  }

  async updateEshramMobile(input = {}) {
    const key = this.getApiKey();
    const query = new URLSearchParams({ apiKey: key, api_key: key });
    if (input.uidNumber !== undefined) query.set("uidNumber", String(input.uidNumber));
    if (input.dob !== undefined) query.set("dob", String(input.dob));
    if (input.newMobile !== undefined) query.set("newMobile", String(input.newMobile));
    
    // Also set common aliases
    
    
    
    if (input.aadhaar || input.aadhaarNumber) query.set("uidNumber", String(input.aadhaar || input.aadhaarNumber));
    
    
    
    

    const response = await this.request(`eshram_mobile_update?${query.toString()}`, {
      method: "GET",
      timeoutMs: 60000,
    });

    if (response.status === false || response.success === false || response.error) {
      throw new Error(response.message || response.error || "Failed to process e-Shram Mobile Number Update");
    }

    return {
      success: true,
      service: "SVC-ESHRAM-MOBILE-UPDATE",
      identifier: input.uidNumber || input.dob || input.newMobile,
      data: response.data || response,
      pdfBase64: response.pdf_base64 || response.pdf || response.data?.pdf || null,
      pdfUrl: response.pdf_url || response.url || response.data?.pdf_url || null,
      message: response.message || "e-Shram Mobile Number Update processed successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    };
  }

  async fetchUidToFullDetails(input = {}) {
    const key = this.getApiKey();
    const query = new URLSearchParams({ apiKey: key, api_key: key });
    if (input.uidNumber !== undefined) query.set("uidNumber", String(input.uidNumber));
    
    // Also set common aliases
    
    
    
    if (input.aadhaar || input.aadhaarNumber) query.set("uidNumber", String(input.aadhaar || input.aadhaarNumber));
    
    
    
    

    const response = await this.request(`uid_to_full_details?${query.toString()}`, {
      method: "GET",
      timeoutMs: 60000,
    });

    if (response.status === false || response.success === false || response.error) {
      throw new Error(response.message || response.error || "Failed to process UID to Full Demographic Details");
    }

    return {
      success: true,
      service: "SVC-UID-TO-FULL-DETAILS",
      identifier: input.uidNumber,
      data: response.data || response,
      pdfBase64: response.pdf_base64 || response.pdf || response.data?.pdf || null,
      pdfUrl: response.pdf_url || response.url || response.data?.pdf_url || null,
      message: response.message || "UID to Full Demographic Details processed successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    };
  }

  async downloadRationPdfByAadhaar(input = {}) {
    const key = this.getApiKey();
    const query = new URLSearchParams({ apiKey: key, api_key: key });
    if (input.uidNumber !== undefined) query.set("uidNumber", String(input.uidNumber));
    
    // Also set common aliases
    
    
    
    if (input.aadhaar || input.aadhaarNumber) query.set("uidNumber", String(input.aadhaar || input.aadhaarNumber));
    
    
    
    

    const response = await this.request(`aadhar_to_ration_pdf?${query.toString()}`, {
      method: "GET",
      timeoutMs: 60000,
    });

    if (response.status === false || response.success === false || response.error) {
      throw new Error(response.message || response.error || "Failed to process Ration PDF by Aadhaar Number");
    }

    return {
      success: true,
      service: "SVC-RATION-PDF-BY-AADHAAR",
      identifier: input.uidNumber,
      data: response.data || response,
      pdfBase64: response.pdf_base64 || response.pdf || response.data?.pdf || null,
      pdfUrl: response.pdf_url || response.url || response.data?.pdf_url || null,
      message: response.message || "Ration PDF by Aadhaar Number processed successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    };
  }

  async downloadRationPdfByRation(input = {}) {
    const key = this.getApiKey();
    const query = new URLSearchParams({ apiKey: key, api_key: key });
    if (input.rationNumber !== undefined) query.set("rationNumber", String(input.rationNumber));
    
    // Also set common aliases
    
    
    
    
    
    
    
    if (input.ration_no) query.set("rationNumber", String(input.ration_no));

    const response = await this.request(`ration_to_ration_pdf?${query.toString()}`, {
      method: "GET",
      timeoutMs: 60000,
    });

    if (response.status === false || response.success === false || response.error) {
      throw new Error(response.message || response.error || "Failed to process Ration PDF by Ration Card Number");
    }

    return {
      success: true,
      service: "SVC-RATION-PDF-BY-RATION",
      identifier: input.rationNumber,
      data: response.data || response,
      pdfBase64: response.pdf_base64 || response.pdf || response.data?.pdf || null,
      pdfUrl: response.pdf_url || response.url || response.data?.pdf_url || null,
      message: response.message || "Ration PDF by Ration Card Number processed successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    };
  }

  async findRationToAadhaarAll(input = {}) {
    const key = this.getApiKey();
    const query = new URLSearchParams({ apiKey: key, api_key: key });
    if (input.rationNumber !== undefined) query.set("rationNumber", String(input.rationNumber));
    
    // Also set common aliases
    
    
    
    
    
    
    
    if (input.ration_no) query.set("rationNumber", String(input.ration_no));

    const response = await this.request(`ration_to_aadhar_all?${query.toString()}`, {
      method: "GET",
      timeoutMs: 60000,
    });

    if (response.status === false || response.success === false || response.error) {
      throw new Error(response.message || response.error || "Failed to process Ration to Aadhaar (All State Search)");
    }

    return {
      success: true,
      service: "SVC-RATION-TO-AADHAAR-ALL",
      identifier: input.rationNumber,
      data: response.data || response,
      pdfBase64: response.pdf_base64 || response.pdf || response.data?.pdf || null,
      pdfUrl: response.pdf_url || response.url || response.data?.pdf_url || null,
      message: response.message || "Ration to Aadhaar (All State Search) processed successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    };
  }

  async findRationToUidAllV2(input = {}) {
    const key = this.getApiKey();
    const query = new URLSearchParams({ apiKey: key, api_key: key });
    if (input.stateCode !== undefined) query.set("stateCode", String(input.stateCode));
    if (input.rationNumber !== undefined) query.set("rationNumber", String(input.rationNumber));
    
    // Also set common aliases
    
    
    
    
    
    
    
    if (input.ration_no) query.set("rationNumber", String(input.ration_no));

    const response = await this.request(`ration_to_uid_all_state_v2?${query.toString()}`, {
      method: "GET",
      timeoutMs: 60000,
    });

    if (response.status === false || response.success === false || response.error) {
      throw new Error(response.message || response.error || "Failed to process Ration to UID (All State V2)");
    }

    return {
      success: true,
      service: "SVC-RATION-TO-UID-ALL-V2",
      identifier: input.stateCode || input.rationNumber,
      data: response.data || response,
      pdfBase64: response.pdf_base64 || response.pdf || response.data?.pdf || null,
      pdfUrl: response.pdf_url || response.url || response.data?.pdf_url || null,
      message: response.message || "Ration to UID (All State V2) processed successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    };
  }

  async checkAgristackFarmerStatus(input = {}) {
    const key = this.getApiKey();
    const query = new URLSearchParams({ apiKey: key, api_key: key });
    if (input.uidNumber !== undefined) query.set("uidNumber", String(input.uidNumber));
    if (input.state !== undefined) query.set("state", String(input.state));
    
    // Also set common aliases
    
    
    
    if (input.aadhaar || input.aadhaarNumber) query.set("uidNumber", String(input.aadhaar || input.aadhaarNumber));
    
    
    
    

    const response = await this.request(`agristack_farmer_status_check?${query.toString()}`, {
      method: "GET",
      timeoutMs: 60000,
    });

    if (response.status === false || response.success === false || response.error) {
      throw new Error(response.message || response.error || "Failed to process AgriStack Farmer Status Check");
    }

    return {
      success: true,
      service: "SVC-AGRISTACK-FARMER-STATUS",
      identifier: input.uidNumber || input.state,
      data: response.data || response,
      pdfBase64: response.pdf_base64 || response.pdf || response.data?.pdf || null,
      pdfUrl: response.pdf_url || response.url || response.data?.pdf_url || null,
      message: response.message || "AgriStack Farmer Status Check processed successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    };
  }

  async downloadFarmerPdfAkfast(input = {}) {
    const key = this.getApiKey();
    const query = new URLSearchParams({ apiKey: key, api_key: key });
    if (input.aadhaarNumber !== undefined) query.set("aadhaarNumber", String(input.aadhaarNumber));
    if (input.language !== undefined) query.set("language", String(input.language));
    
    // Also set common aliases
    
    
    
    
    if (input.uidNumber || input.aadhaar) query.set("aadhaarNumber", String(input.uidNumber || input.aadhaar));
    
    
    

    const response = await this.request(`farmer_pdf?${query.toString()}`, {
      method: "GET",
      timeoutMs: 60000,
    });

    if (response.status === false || response.success === false || response.error) {
      throw new Error(response.message || response.error || "Failed to process Farmer Beneficiary PDF (AKFast)");
    }

    return {
      success: true,
      service: "SVC-FARMER-PDF-AKFAST",
      identifier: input.aadhaarNumber || input.language,
      data: response.data || response,
      pdfBase64: response.pdf_base64 || response.pdf || response.data?.pdf || null,
      pdfUrl: response.pdf_url || response.url || response.data?.pdf_url || null,
      message: response.message || "Farmer Beneficiary PDF (AKFast) processed successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    };
  }

  async downloadRtpsCertificateBr(input = {}) {
    const key = this.getApiKey();
    const query = new URLSearchParams({ apiKey: key, api_key: key });
    if (input.applicationNumber !== undefined) query.set("applicationNumber", String(input.applicationNumber));
    const applicantName = input.name ?? input.applicantName ?? "";
    if (applicantName) query.set("name", String(applicantName));
    
    // Also set common aliases
    
    
    
    
    
    
    
    

    const response = await this.request(`rtps_certificate_br_p4p?${query.toString()}`, {
      method: "GET",
      timeoutMs: 60000,
    });

    if (response.status === false || response.success === false || response.error) {
      throw new Error(response.message || response.error || "Failed to process RTPS Citizen Certificate Download (Bihar)");
    }

    return {
      success: true,
      service: "SVC-RTPS-CERTIFICATE-BR",
      identifier: input.applicationNumber,
      data: response.data || response,
      pdfBase64: response.pdf_base64 || response.pdf || response.data?.pdf || null,
      pdfUrl: response.pdf_url || response.url || response.data?.pdf_url || null,
      message: response.message || "RTPS Citizen Certificate Download (Bihar) processed successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    };
  }

  async requestVoterMobileLinkNext(input = {}) {
    const key = this.getApiKey();
    const body = { apiKey: key, api_key: key };
    if (input.epic_number !== undefined) body.epic_number = input.epic_number;
    if (input.epic !== undefined && !body.epic_number) body.epic_number = input.epic;
    if (input.mobile !== undefined) body.mobile = input.mobile;
    if (input.name !== undefined) body.name = input.name;
    if (input.state !== undefined) body.state = input.state;
    if (!body.name) body.name = "Citizen Applicant";
    if (!body.state) body.state = "Odisha";

    const response = await this.request("voter_link_request", {
      method: "POST",
      body,
      timeoutMs: 60000,
    });

    const isSuccess =
      response.status === "success" ||
      response.status === true ||
      response.status === 200 ||
      response.status === "200" ||
      response.success === true;

    if (!isSuccess || response.error) {
      throw new Error(response.message || response.error || "Failed to process Voter Mobile Link Request (Next Engine)");
    }

    return {
      success: true,
      service: "SVC-VOTER-LINK-REQUEST-NEXT",
      identifier: input.epic_number || input.epic || input.mobile || input.state,
      data: response.data || response,
      pdfBase64: response.pdf_base64 || response.pdf || response.data?.pdf || null,
      pdfUrl: response.pdf_url || response.url || response.data?.pdf_url || null,
      message: response.message || "Voter Mobile Link Request (Next Engine) processed successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    };
  }

  async lookupMobileDetails(input = {}) {
    const key = this.getApiKey();
    const query = new URLSearchParams({ apiKey: key, api_key: key });
    if (input.mobile !== undefined) query.set("mobile", String(input.mobile));
    
    // Also set common aliases
    
    
    
    
    
    
    
    

    const response = await this.request(`v2/mobile_details_lookup.php?${query.toString()}`, {
      method: "GET",
      timeoutMs: 60000,
    });

    if (response.status === false || response.success === false || response.error) {
      throw new Error(response.message || response.error || "Failed to process Mobile Details Lookup (Owner & Circle Info)");
    }

    return {
      success: true,
      service: "SVC-MOBILE-DETAILS-FIND",
      identifier: input.mobile,
      data: response.data || response,
      pdfBase64: response.pdf_base64 || response.pdf || response.data?.pdf || null,
      pdfUrl: response.pdf_url || response.url || response.data?.pdf_url || null,
      message: response.message || "Mobile Details Lookup (Owner & Circle Info) processed successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    };
  }

  async fetchMobileNumberInfo(input = {}) {
    const key = this.getApiKey();
    const query = new URLSearchParams({ apiKey: key, api_key: key });
    if (input.mobile !== undefined) query.set("mobile", String(input.mobile));
    
    // Also set common aliases
    
    
    
    
    
    
    
    

    const response = await this.request(`mobile_number_info?${query.toString()}`, {
      method: "GET",
      timeoutMs: 60000,
    });

    if (response.status === false || response.success === false || response.error) {
      throw new Error(response.message || response.error || "Failed to process Mobile Number Intelligence");
    }

    return {
      success: true,
      service: "SVC-MOBILE-NUMBER-INFO",
      identifier: input.mobile,
      data: response.data || response,
      pdfBase64: response.pdf_base64 || response.pdf || response.data?.pdf || null,
      pdfUrl: response.pdf_url || response.url || response.data?.pdf_url || null,
      message: response.message || "Mobile Number Intelligence processed successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    };
  }

  async submitLlPassBot({ type = "exam", applicationNumber, dob = "", password = "", pin = "" } = {}) {
    const cleanType = clean(type).toLowerCase() === "resend" ? "resend" : "exam";
    const cleanAppNo = clean(applicationNumber).replace(/\s+/g, "").toUpperCase();
    const cleanDob = clean(dob);
    const cleanPassword = String(password ?? "").trim();
    const cleanPin = clean(pin);

    if (!cleanAppNo) {
      throw new Error("Application Number is required");
    }

    let formattedDob = cleanDob;
    if (/^\d{4}-\d{2}-\d{2}$/.test(cleanDob)) {
      const [yyyy, mm, dd] = cleanDob.split("-");
      formattedDob = `${dd}-${mm}-${yyyy}`;
    }

    if (cleanType === "exam") {
      if (!formattedDob) {
        throw new Error("Date of Birth is required for Exam type (DD-MM-YYYY)");
      }
      if (!cleanPassword) {
        throw new Error("Sarathi Login Password is required for Exam type");
      }
    }

    const key = this.getApiKey();
    const params = new URLSearchParams({
      apiKey: key,
      type: cleanType,
      application_number: cleanAppNo,
    });
    if (cleanType === "exam") {
      params.set("dob", formattedDob);
      params.set("password", cleanPassword);
      if (cleanPin) params.set("pin", cleanPin);
    }

    const response = await this.request("llpass_manual2_request", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString(),
      timeoutMs: 60000,
    });

    if (response.success === false || response.status === false || response.error) {
      throw new Error(response.message || response.error || "Failed to submit LL Pass Bot task");
    }

    return {
      success: true,
      service: "SVC-LL-PASS-BOT",
      type: cleanType,
      applicationNumber: cleanAppNo,
      requestId: response.request_id ?? response.requestId ?? null,
      apiDbId: response.api_db_id || null,
      apiTaskId: response.api_task_id || null,
      status: response.api_status || response.status || "pending",
      charge: response.charge || null,
      message: response.message || "LL Pass Bot task submitted successfully",
      balanceRemaining: response.balance || response.balance_remaining,
      raw: response,
    };
  }

  async checkLlPassBotStatus({ requestId } = {}) {
    const cleanReqId = clean(requestId);
    if (!cleanReqId) {
      throw new Error("request_id is required");
    }

    const key = this.getApiKey();
    const query = new URLSearchParams({
      action: "status",
      apiKey: key,
      request_id: cleanReqId,
    });

    const response = await this.request(`llpass_manual2_request?${query.toString()}`, {
      method: "GET",
      timeoutMs: 30000,
    });

    if (response.success === false || response.error) {
      throw new Error(response.message || response.error || "Failed to check LL Pass Bot task status");
    }

    return {
      success: true,
      requestId: cleanReqId,
      status: response.api_status || response.status || "pending",
      apiStatus: response.api_status || response.status || "pending",
      canRefresh: Boolean(response.can_refresh),
      raw: response,
    };
  }

  async getLlPassBotScreenshot({ requestId } = {}) {
    const cleanReqId = clean(requestId);
    if (!cleanReqId) {
      throw new Error("request_id is required");
    }

    const key = this.getApiKey();
    const query = new URLSearchParams({
      action: "screenshot",
      apiKey: key,
      request_id: cleanReqId,
    });
    const url = `${this.baseUrl}/llpass_manual2_request?${query.toString()}`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    try {
      const res = await fetch(url, {
        method: "GET",
        headers: { "X-API-Key": key },
        signal: controller.signal,
      });

      const contentType = res.headers.get("content-type") || "image/png";
      if (!res.ok || contentType.includes("application/json") || contentType.includes("text/")) {
        const text = await res.text();
        let errMsg = `HTTP ${res.status}: ${res.statusText}`;
        try {
          const parsed = JSON.parse(text);
          errMsg = parsed.message || parsed.error || errMsg;
        } catch {
          if (text) errMsg = text.slice(0, 200);
        }
        throw new Error(errMsg);
      }

      const arrayBuffer = await res.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      return {
        buffer,
        contentType,
        base64: `data:${contentType};base64,${buffer.toString("base64")}`,
      };
    } finally {
      clearTimeout(timer);
    }
  }

}

export const apiniceProvider = new ApiniceProvider()



