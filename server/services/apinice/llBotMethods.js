function clean(value) {
  return String(value ?? "").trim()
}

export const llBotMethods = {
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
  },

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
  },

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
  },

}
