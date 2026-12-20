export function readRawBody(req, maxBytes = 8_000_000) {
  return new Promise((resolve, reject) => {
    let body = ""
    req.on("data", (chunk) => {
      body += chunk
      if (body.length > maxBytes) {
        req.destroy()
        reject(new Error("Payload too large"))
      }
    })
    req.on("end", () => resolve(body))
    req.on("error", reject)
  })
}

function stripDangerousKeys(value) {
  if (Array.isArray(value)) {
    return value.map(stripDangerousKeys)
  }
  if (value && typeof value === "object") {
    const clean = {}
    for (const [k, v] of Object.entries(value)) {
      if (k === "__proto__" || k === "constructor" || k === "prototype") continue
      clean[k] = stripDangerousKeys(v)
    }
    return clean
  }
  return value
}

export async function parseJson(req) {
  const body = await readRawBody(req)
  if (!body) return {}

  try {
    const input = JSON.parse(body)
    if (!input || typeof input !== "object" || Array.isArray(input)) {
      throw new Error()
    }
    return stripDangerousKeys(input)
  } catch {
    throw Object.assign(new Error("Invalid JSON object"), { status: 400 })
  }
}

export function bearerToken(req) {
  const value = req.headers.authorization || ""
  return value.startsWith("Bearer ") ? value.slice(7) : ""
}

export function createResponseSender({ publicAppUrl, isVercel }) {
  function getCorsOrigin(req) {
    const origin = req?.headers?.origin
    const configured = String(process.env.CORS_ORIGIN || "")
      .trim()
      .replace(/\/$/, "")
    const allowed = new Set([
      publicAppUrl,
      ...configured.split(",").map((value) => value.trim()),
    ])

    if (
      process.env.NODE_ENV !== "production" &&
      !isVercel &&
      /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin || "")
    ) {
      return origin
    }
    return allowed.has(origin) ? origin : publicAppUrl
  }

  return function send(res, status, payload, headers = {}) {
    res.writeHead(status, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "SAMEORIGIN",
      "X-XSS-Protection": "0",
      "Cross-Origin-Resource-Policy": "same-site",
      "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "X-Permitted-Cross-Domain-Policies": "none",
      "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
      ...(isVercel ? { "Strict-Transport-Security": "max-age=31536000; includeSubDomains" } : {}),
      Vary: "Origin",
      "Access-Control-Allow-Origin": getCorsOrigin(res._req),
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Allow-Methods": "GET,POST,PATCH,PUT,DELETE,OPTIONS",
      ...headers,
    })
    res.end(JSON.stringify(payload))
  }
}
