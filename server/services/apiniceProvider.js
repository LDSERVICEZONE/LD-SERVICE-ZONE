import { coreCitizenVehicleMethods } from "./apinice/coreCitizenVehicleMethods.js"
import { panUtilityV2Methods } from "./apinice/panUtilityV2Methods.js"
import { expandedMethods } from "./apinice/expandedMethods.js"
import { llBotMethods } from "./apinice/llBotMethods.js"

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

}

Object.assign(
  ApiniceProvider.prototype,
  coreCitizenVehicleMethods,
  panUtilityV2Methods,
  expandedMethods,
  llBotMethods,
)

export const apiniceProvider = new ApiniceProvider()



