function clean(value) {
  return String(value ?? "").trim()
}

export const panUtilityV2Methods = {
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
  },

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
  },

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
  },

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
  },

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
  },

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
  },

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
  },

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
  },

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
  },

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
  },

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
  },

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
  },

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
  },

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
  },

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
  },


}
