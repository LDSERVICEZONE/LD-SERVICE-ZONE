import fs from "node:fs"
import path from "node:path"

export const EMPTY_STATE = {
  users: [],
  sessions: [],
  applications: [],
  payments: [],
  auditLogs: [],
  otpVerifications: [],
  wallets: {},
  walletLedger: [],
  rechargeTransactions: [],
  rechargeStatusHistory: [],
  commissionLedger: [],
  supportTickets: [],
  helpRequests: [],
  services: [],
  llPassTasks: [],
  llManualRequests: [],
  pendingSignups: [],
  distributorCommissionLedger: [],
  distributorTransfers: [],
  distributorSettings: {
    defaultServiceCommissionRate: 2,
    rechargeCommissionRate: 0,
    distributorSignupFee: 199,
    retailerCreationFee: 49,
    deductRetailerFeeFromDistributor: false,
  },
}

export function createStateRepository(config) {
  const {
    dataStore,
    dataDir,
    supabaseUrl,
    supabaseServiceRoleKey,
    supabaseStateTable,
  } = config
  const dbFile = path.join(dataDir, "db.json")
  let persistQueue = Promise.resolve()

  async function load() {
    if (dataStore === "supabase") {
      if (!supabaseUrl || !supabaseServiceRoleKey) {
        throw new Error(
          "Supabase database mode requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY",
        )
      }
      const response = await fetch(
        `${supabaseUrl}/rest/v1/${supabaseStateTable}?id=eq.singleton&select=state`,
        {
          headers: {
            apikey: supabaseServiceRoleKey,
            Authorization: `Bearer ${supabaseServiceRoleKey}`,
          },
        },
      )
      if (!response.ok) {
        throw new Error(
          `Supabase database read failed (${response.status}). Run supabase/schema.sql first.`,
        )
      }
      const rows = await response.json()
      if (!rows[0]?.state) {
        const seedResponse = await fetch(`${supabaseUrl}/rest/v1/${supabaseStateTable}`, {
          method: "POST",
          headers: {
            apikey: supabaseServiceRoleKey,
            Authorization: `Bearer ${supabaseServiceRoleKey}`,
            "Content-Type": "application/json",
            Prefer: "return=minimal",
          },
          body: JSON.stringify({ id: "singleton", state: EMPTY_STATE }),
        })
        if (!seedResponse.ok) {
          throw new Error("Supabase database initialization failed. Run supabase/schema.sql first.")
        }
        return structuredClone(EMPTY_STATE)
      }
      const state = rows[0]?.state ? { ...EMPTY_STATE, ...rows[0].state } : structuredClone(EMPTY_STATE)
      // Authentication records are read from relational tables. The snapshot
      // remains available for domains that have not been migrated yet.
      const relationalUsers = await fetch(
        `${supabaseUrl}/rest/v1/User?select=*`,
        { headers: { apikey: supabaseServiceRoleKey, Authorization: `Bearer ${supabaseServiceRoleKey}` } },
      )
      const relationalSessions = await fetch(
        `${supabaseUrl}/rest/v1/Session?select=*`,
        { headers: { apikey: supabaseServiceRoleKey, Authorization: `Bearer ${supabaseServiceRoleKey}` } },
      )
      if (!relationalUsers.ok || !relationalSessions.ok) {
        throw new Error("Supabase relational authentication read failed")
      }
      const userRows = await relationalUsers.json()
      const sessionRows = await relationalSessions.json()
      const relationalKyc = await fetch(`${supabaseUrl}/rest/v1/KycProfile?select=*`, {
        headers: { apikey: supabaseServiceRoleKey, Authorization: `Bearer ${supabaseServiceRoleKey}` },
      })
      const relationalKycDocuments = await fetch(`${supabaseUrl}/rest/v1/KycDocument?select=*`, {
        headers: { apikey: supabaseServiceRoleKey, Authorization: `Bearer ${supabaseServiceRoleKey}` },
      })
      if (!relationalKyc.ok || !relationalKycDocuments.ok) throw new Error("Supabase relational KYC read failed")
      const kycRows = await relationalKyc.json()
      const kycDocumentRows = await relationalKycDocuments.json()
      const relationalCategories = await fetch(
        `${supabaseUrl}/rest/v1/ServiceCategory?select=*`,
        { headers: { apikey: supabaseServiceRoleKey, Authorization: `Bearer ${supabaseServiceRoleKey}` } },
      )
      const relationalServices = await fetch(
        `${supabaseUrl}/rest/v1/Service?select=*`,
        { headers: { apikey: supabaseServiceRoleKey, Authorization: `Bearer ${supabaseServiceRoleKey}` } },
      )
      if (!relationalCategories.ok || !relationalServices.ok) {
        throw new Error("Supabase relational catalog read failed")
      }
      const categoryRows = await relationalCategories.json()
      const serviceRows = await relationalServices.json()
      if (userRows.length) {
        const relationalMap = new Map(userRows.map((user) => [user.id, user]))
        if (Array.isArray(state.users) && state.users.length > 0) {
          state.users = state.users.map((existing) => {
            const rel = relationalMap.get(existing.id)
            if (!rel) return existing
            const relRole = String(rel.role || "").toLowerCase()
            const preservedRole =
              existing.role === "distributor" && relRole === "retailer"
                ? "distributor"
                : relRole || existing.role || "retailer"
            return {
              ...existing,
              email: rel.email || existing.email,
              mobile: rel.mobile || existing.mobile,
              passwordHash: rel.passwordHash || existing.passwordHash,
              name: rel.name || existing.name,
              businessName: rel.businessName || existing.businessName,
              role: preservedRole,
              status: rel.active === false ? "suspended" : (existing.status || "active"),
              emailVerifiedAt: rel.emailVerifiedAt || existing.emailVerifiedAt,
              mobileVerifiedAt: rel.mobileVerifiedAt || existing.mobileVerifiedAt,
              supabaseUserId: rel.supabaseUserId || existing.supabaseUserId,
              createdAt: rel.createdAt || existing.createdAt,
              updatedAt: rel.updatedAt || existing.updatedAt,
            }
          })
        } else {
          state.users = userRows.map((user) => ({
            id: user.id,
            email: user.email,
            mobile: user.mobile,
            passwordHash: user.passwordHash,
            name: user.name,
            businessName: user.businessName,
            role: String(user.role || "RETAILER").toLowerCase(),
            status: user.active === false ? "suspended" : "active",
            emailVerifiedAt: user.emailVerifiedAt,
            mobileVerifiedAt: user.mobileVerifiedAt,
            supabaseUserId: user.supabaseUserId,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt,
          }))
        }
        const kycByUser = new Map(kycRows.map((kyc) => [kyc.userId, kyc]))
        const docsByKyc = new Map()
        for (const document of kycDocumentRows) {
          const docs = docsByKyc.get(document.kycId) || {}
          docs[document.type] = { fileName: document.originalName, storageName: document.storageKey, mimeType: document.mimeType, size: document.sizeBytes, uploadedAt: document.createdAt }
          docsByKyc.set(document.kycId, docs)
        }
        for (const user of state.users) {
          const kyc = kycByUser.get(user.id)
          if (kyc) {
            const details = typeof kyc.encryptedData === "string" ? JSON.parse(kyc.encryptedData || "{}") : (kyc.encryptedData || {})
            user.kyc = { ...details, documents: docsByKyc.get(kyc.id) || {}, reviewedAt: kyc.reviewedAt, adminNote: kyc.rejectionReason || details.adminNote || "" }
            user.kycStatus = String(kyc.status || "PENDING").toLowerCase() === "approved" ? "verified" : String(kyc.status || "PENDING").toLowerCase()
          }
          if (typeof user.panmitraVleId === "string" && user.panmitraVleId.startsWith("LDSZ-")) {
            user.panmitraVleId = user.panmitraVleId.replace(/^LDSZ-/i, "PANM-")
          }
          if (typeof user.panMitraVleId === "string" && user.panMitraVleId.startsWith("LDSZ-")) {
            user.panMitraVleId = user.panMitraVleId.replace(/^LDSZ-/i, "PANM-")
          }
        }
      }
      // Merge relational sessions from Supabase with any active snapshot sessions
      const validUserIds = new Set((state.users || []).map((u) => u.id))
      const sessionMap = new Map()

      // Preserve active sessions from state snapshot
      if (Array.isArray(state.sessions)) {
        for (const s of state.sessions) {
          if (
            s?.id &&
            s?.tokenHash &&
            new Date(s.expiresAt) > new Date() &&
            validUserIds.has(s.userId)
          ) {
            sessionMap.set(s.tokenHash, s)
          }
        }
      }

      // Merge relational sessions from Supabase table
      if (Array.isArray(sessionRows)) {
        for (const s of sessionRows) {
          if (
            s?.id &&
            s?.tokenHash &&
            new Date(s.expiresAt) > new Date() &&
            validUserIds.has(s.userId)
          ) {
            sessionMap.set(s.tokenHash, {
              id: s.id,
              userId: s.userId,
              tokenHash: s.tokenHash,
              createdAt: s.createdAt,
              expiresAt: s.expiresAt,
              revokedAt: s.revokedAt,
            })
          }
        }
      }
      state.sessions = Array.from(sessionMap.values())
      if (serviceRows.length) {
        const categoryNames = new Map(categoryRows.map((category) => [category.id, category.name]))
        const relationalMap = new Map(serviceRows.map((s) => [s.id, s]))
        if (Array.isArray(state.services) && state.services.length > 0) {
          state.services = state.services.map((existing) => {
            const rel = relationalMap.get(existing.id)
            if (!rel) return existing
            return {
              ...existing,
              category: categoryNames.get(rel.categoryId) || existing.category || "General",
              name: rel.name || existing.name,
              slug: rel.slug || existing.slug,
              description: rel.description !== undefined && rel.description !== null ? rel.description : existing.description,
              customerPrice: Number(rel.customerPrice !== undefined ? rel.customerPrice : existing.customerPrice || 0),
              commission: Number(rel.retailerCommission !== undefined ? rel.retailerCommission : existing.commission || 0),
              processingDays: rel.processingDays !== undefined ? rel.processingDays : existing.processingDays,
              processingTime: existing.processingTime || (rel.processingDays ? `${rel.processingDays} days` : "Instant"),
              active: rel.active !== undefined ? (rel.active !== false) : (existing.active !== false),
              status: existing.status || (rel.active === false ? "disabled" : "active"),
              documents: rel.requiredDocuments || existing.documents || [],
            }
          })
        } else {
          state.services = serviceRows.map((service) => ({
            id: service.id,
            category: categoryNames.get(service.categoryId) || "General",
            name: service.name,
            slug: service.slug,
            description: service.description || "",
            customerPrice: Number(service.customerPrice || 0),
            commission: Number(service.retailerCommission || 0),
            processingDays: service.processingDays,
            processingTime: service.processingDays ? `${service.processingDays} days` : "Instant",
            active: service.active !== false,
            status: service.active === false ? "disabled" : "active",
            formSchema: service.formSchema || null,
            documents: service.requiredDocuments || [],
            createdAt: service.createdAt,
            updatedAt: service.updatedAt,
          }))
        }
      }
      const relationalApplications = await fetch(
        `${supabaseUrl}/rest/v1/Application?select=*`,
        { headers: { apikey: supabaseServiceRoleKey, Authorization: `Bearer ${supabaseServiceRoleKey}` } },
      )
      const relationalDocuments = await fetch(
        `${supabaseUrl}/rest/v1/ApplicationDocument?select=*`,
        { headers: { apikey: supabaseServiceRoleKey, Authorization: `Bearer ${supabaseServiceRoleKey}` } },
      )
      if (!relationalApplications.ok || !relationalDocuments.ok) {
        throw new Error("Supabase relational application read failed")
      }
      const applicationRows = await relationalApplications.json()
      const documentRows = await relationalDocuments.json()
      if (applicationRows.length) {
        const usersById = new Map(state.users.map((user) => [user.id, user]))
        const servicesById = new Map(state.services.map((service) => [service.id, service]))
        const docsByApplication = new Map()
        for (const document of documentRows) {
          const documents = docsByApplication.get(document.applicationId) || []
          documents.push({
            name: document.documentType || document.originalName,
            fileName: document.originalName,
            storageName: document.storageKey,
            mimeType: document.mimeType,
            size: document.sizeBytes,
            uploadedAt: document.createdAt,
          })
          docsByApplication.set(document.applicationId, documents)
        }
        state.applications = applicationRows.map((application) => {
          const service = servicesById.get(application.serviceId) || {}
          const user = usersById.get(application.userId) || {}
          const required = Array.isArray(service.documents) ? service.documents : []
          const uploaded = docsByApplication.get(application.id) || []
          const uploadedByName = new Map(uploaded.map((document) => [document.name, document]))
          return {
            applicationId: application.id,
            userId: application.userId,
            retailerName: user.name || "Retailer",
            serviceId: application.serviceId,
            serviceName: service.name || "Service",
            category: service.category || "General",
            customerPrice: Number(application.amount || service.customerPrice || 0),
            commission: Number(service.commission || 0),
            applicant: application.customerData || {},
            documents: required.map((name) => uploadedByName.get(name) || { name }),
            status: String(application.status || "SUBMITTED").toLowerCase(),
            adminNote: application.rejectionReason || "",
            createdAt: application.createdAt,
            updatedAt: application.updatedAt,
            paymentId: null,
            orderId: null,
          }
        })
      }
      const relationalPayments = await fetch(`${supabaseUrl}/rest/v1/Payment?select=*`, {
        headers: { apikey: supabaseServiceRoleKey, Authorization: `Bearer ${supabaseServiceRoleKey}` },
      })
      const relationalWallets = await fetch(`${supabaseUrl}/rest/v1/Wallet?select=*`, {
        headers: { apikey: supabaseServiceRoleKey, Authorization: `Bearer ${supabaseServiceRoleKey}` },
      })
      const relationalLedger = await fetch(`${supabaseUrl}/rest/v1/WalletLedger?select=*&order=createdAt.desc`, {
        headers: { apikey: supabaseServiceRoleKey, Authorization: `Bearer ${supabaseServiceRoleKey}` },
      })
      if (!relationalPayments.ok || !relationalWallets.ok || !relationalLedger.ok) {
        throw new Error("Supabase relational payment read failed")
      }
      const paymentRows = await relationalPayments.json()
      const walletRows = await relationalWallets.json()
      const ledgerRows = await relationalLedger.json()
      if (paymentRows.length) {
        state.payments = paymentRows.map((payment) => ({
          paymentId: payment.id, applicationId: payment.applicationId || null, userId: payment.userId,
          amount: Number(payment.amount || 0), mode: payment.mode || "razorpay",
          status: String(payment.status || "CREATED").toLowerCase(), orderId: payment.providerOrderId || null,
          gatewayPaymentId: payment.gatewayPaymentId || payment.providerPaymentId || null,
          createdAt: payment.createdAt, paidAt: payment.paidAt || null, updatedAt: payment.updatedAt,
        }))
      }
      if (walletRows.length) {
        if (!state.wallets || typeof state.wallets !== "object") state.wallets = {}
        for (const wallet of walletRows) {
          // If no wallet exists in state snapshot, populate from relational table
          if (!state.wallets[wallet.userId]) {
            state.wallets[wallet.userId] = {
              id: wallet.id,
              userId: wallet.userId,
              balance: Number(wallet.balance || 0),
              creditLimit: Number(wallet.creditLimit || 0),
              pendingSettlement: Number(wallet.pendingSettlement || 0),
              createdAt: wallet.createdAt,
              updatedAt: wallet.updatedAt,
            }
          }
        }
      }
      if (ledgerRows.length) {
        state.walletLedger = ledgerRows
          .map((entry) => ({
            id: entry.id, userId: entry.userId, type: String(entry.type || "ADJUSTMENT").toLowerCase(),
            amount: Number(entry.amount || 0), reference: entry.reference, description: entry.description || "",
            status: String(entry.status || "success").toLowerCase(), balanceAfter: Number(entry.balanceAfter || 0), createdAt: entry.createdAt,
          }))
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      }
      // Reconcile wallets with the immutable ledger source of truth
      if (Array.isArray(state.walletLedger) && state.walletLedger.length > 0) {
        // Guarantee descending sort order so latest transaction is first
        state.walletLedger.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        for (const [userId, wallet] of Object.entries(state.wallets || {})) {
          const latest = state.walletLedger.find(
            (e) =>
              e.userId === userId &&
              (String(e.status || "").toLowerCase() === "success" || String(e.status || "").toLowerCase() === "paid") &&
              typeof e.balanceAfter === "number" &&
              !isNaN(e.balanceAfter),
          )
          if (latest) {
            wallet.balance = Number(latest.balanceAfter.toFixed(2))
            wallet.updatedAt = latest.createdAt || wallet.updatedAt
          }
        }
      }
      const relationalRecharges = await fetch(`${supabaseUrl}/rest/v1/RechargeTransaction?select=*`, {
        headers: { apikey: supabaseServiceRoleKey, Authorization: `Bearer ${supabaseServiceRoleKey}` },
      })
      if (!relationalRecharges.ok) throw new Error("Supabase relational recharge read failed")
      const rechargeRows = await relationalRecharges.json()
      const relationalRechargeHistory = await fetch(`${supabaseUrl}/rest/v1/RechargeStatusHistory?select=*`, {
        headers: { apikey: supabaseServiceRoleKey, Authorization: `Bearer ${supabaseServiceRoleKey}` },
      })
      if (!relationalRechargeHistory.ok) throw new Error("Supabase recharge history read failed")
      const rechargeHistoryRows = await relationalRechargeHistory.json()
      if (rechargeRows.length) {
        state.rechargeTransactions = rechargeRows.map((row) => ({
          id: row.id, clientId: row.clientId || row.externalRef, providerTxnId: row.providerTxnId || row.externalRef,
          userId: row.userId, mobile: row.mobile, operator: row.operator, circle: row.circle || "",
          providerId: row.providerId, type: row.type || "MOBILE", amount: Number(row.amount || 0),
          providerCommission: Number(row.providerCommission || row.commission || 0), userCommission: Number(row.userCommission || 0),
          adminCommission: Number(row.adminCommission || 0), commission: Number(row.commission || 0),
          commissionCredited: row.commissionCredited === true, status: String(row.status || "PENDING").toLowerCase(),
          message: row.message || "", refunded: row.refunded === true, createdAt: row.createdAt, updatedAt: row.updatedAt,
        }))
      }
      if (rechargeHistoryRows.length) {
        state.rechargeStatusHistory = rechargeHistoryRows.map((row) => ({
          id: row.id, transactionId: row.transactionId, status: String(row.status || "PENDING").toLowerCase(),
          payload: row.payload || null, createdAt: row.createdAt,
        }))
      }
      return state
    }

    if (!fs.existsSync(dbFile)) {
      fs.writeFileSync(dbFile, JSON.stringify(EMPTY_STATE, null, 2))
    }
    try {
      const state = JSON.parse(fs.readFileSync(dbFile, "utf8"))
      return { ...EMPTY_STATE, ...state }
    } catch (error) {
      throw new Error(
        "Unable to read database; refusing to overwrite existing records",
        { cause: error },
      )
    }
  }

  function save(state) {
    if (dataStore === "supabase") {
      const snapshot = structuredClone(state)
      persistQueue = persistQueue
        .catch((error) => {
          console.warn("Supabase persistence queue recovered from error:", error?.message || error)
        })
        .then(async () => {
          const authHeaders = {
            apikey: supabaseServiceRoleKey,
            Authorization: `Bearer ${supabaseServiceRoleKey}`,
            "Content-Type": "application/json",
          }

          // 1. Primary snapshot persistence: write to platform_state first so no application data is ever lost.
          try {
            const response = await fetch(
              `${supabaseUrl}/rest/v1/${supabaseStateTable}?on_conflict=id`,
              {
                method: "POST",
                headers: {
                  ...authHeaders,
                  Prefer: "resolution=merge-duplicates,return=minimal",
                },
                body: JSON.stringify({
                  id: "singleton",
                  state: snapshot,
                  updated_at: new Date().toISOString(),
                }),
              },
            )
            if (!response.ok) {
              const errText = await response.text().catch(() => "")
              console.error(`Supabase platform_state database write failed (${response.status}): ${errText}`)
            }
          } catch (stateErr) {
            console.error("Supabase platform_state write exception:", stateErr?.message || stateErr)
          }

          // 2. Relational tables synchronization (graceful and isolated)
          try {
            const users = (snapshot.users || []).map((user) => ({
              id: user.id,
              email: user.email || null,
              mobile: user.mobile || null,
              passwordHash: user.passwordHash || null,
              name: user.name || "Unknown user",
              businessName: user.businessName || null,
              role: String(user.role || "retailer").toUpperCase(),
              active: user.status !== "suspended",
              emailVerifiedAt: user.emailVerifiedAt || null,
              mobileVerifiedAt: user.mobileVerifiedAt || null,
              supabaseUserId: user.supabaseUserId || null,
              createdAt: user.createdAt || new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            }))

            for (const user of users) {
              try {
                let userResponse = await fetch(
                  `${supabaseUrl}/rest/v1/User?on_conflict=id`,
                  {
                    method: "POST",
                    headers: {
                      ...authHeaders,
                      Prefer: "resolution=merge-duplicates,return=minimal",
                    },
                    body: JSON.stringify(user),
                  },
                )
                // Graceful fallback if Postgres UserRole enum has not yet added 'DISTRIBUTOR'
                if (!userResponse.ok && user.role === "DISTRIBUTOR") {
                  const errText = await userResponse.text().catch(() => "")
                  if (/invalid input value for enum|UserRole/i.test(errText)) {
                    userResponse = await fetch(
                      `${supabaseUrl}/rest/v1/User?on_conflict=id`,
                      {
                        method: "POST",
                        headers: {
                          ...authHeaders,
                          Prefer: "resolution=merge-duplicates,return=minimal",
                        },
                        body: JSON.stringify({ ...user, role: "RETAILER" }),
                      },
                    )
                  }
                }
                if (!userResponse.ok) {
                  const errText = await userResponse.text().catch(() => "")
                  console.warn(`Supabase User sync notice (${userResponse.status}) for ${user.id}: ${errText}`)
                }
              } catch (userSyncErr) {
                console.warn(`Supabase User sync exception for ${user.id}:`, userSyncErr?.message)
              }
            }
          } catch (usersErr) {
            console.warn("Supabase Users sync batch error:", usersErr?.message)
          }

          try {
            const kycProfiles = (snapshot.users || []).filter((user) => user.kyc).map((user) => ({
              id: `kyc_${user.id}`, userId: user.id,
              status: user.kycStatus === "verified" ? "APPROVED" : String(user.kycStatus || "pending").toUpperCase(),
              encryptedData: JSON.stringify({ ...user.kyc, documents: undefined }),
              rejectionReason: user.kyc.adminNote || null, reviewedAt: user.kyc.reviewedAt || null,
              createdAt: user.kyc.submittedAt || new Date().toISOString(), updatedAt: new Date().toISOString(),
            }))
            if (kycProfiles.length) {
              await fetch(`${supabaseUrl}/rest/v1/KycProfile?on_conflict=userId`, {
                method: "POST", headers: { ...authHeaders, Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(kycProfiles),
              })
            }
          } catch (kycErr) {
            console.warn("Supabase KycProfile sync notice:", kycErr?.message)
          }

          try {
            const kycDocuments = []
            for (const user of snapshot.users || []) for (const [type, document] of Object.entries(user.kyc?.documents || {})) {
              if (!document.storageName) continue
              kycDocuments.push({ id: `kycdoc_${user.id}_${type}`, kycId: `kyc_${user.id}`, type, storageKey: document.storageName, originalName: document.fileName || type, mimeType: document.mimeType || "application/octet-stream", sizeBytes: Number(document.size || 0), createdAt: document.uploadedAt || new Date().toISOString() })
            }
            if (kycDocuments.length) {
              await fetch(`${supabaseUrl}/rest/v1/KycDocument?on_conflict=id`, {
                method: "POST", headers: { ...authHeaders, Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(kycDocuments),
              })
            }
          } catch (docErr) {
            console.warn("Supabase KycDocument sync notice:", docErr?.message)
          }

          try {
            // Prune only expired sessions from Supabase (never wipe active sessions!)
            await fetch(
              `${supabaseUrl}/rest/v1/Session?expiresAt=lt.${encodeURIComponent(new Date().toISOString())}`,
              {
                method: "DELETE",
                headers: { ...authHeaders, Prefer: "return=minimal" },
              },
            )

            // Only sync active sessions belonging to users that exist in Supabase
            const validUserIds = new Set(
              (snapshot.users || []).map((u) => u.id),
            )
            const sessions = (snapshot.sessions || [])
              .filter(
                (session) =>
                  new Date(session.expiresAt) > new Date() &&
                  validUserIds.has(session.userId),
              )
              .map((session) => ({
                id: session.id,
                userId: session.userId,
                tokenHash: session.tokenHash,
                expiresAt: session.expiresAt,
                revokedAt: session.revokedAt || null,
                createdAt: session.createdAt || new Date().toISOString(),
              }))

            if (sessions.length) {
              await fetch(`${supabaseUrl}/rest/v1/Session?on_conflict=id`, {
                method: "POST",
                headers: {
                  ...authHeaders,
                  Prefer: "resolution=merge-duplicates,return=minimal",
                },
                body: JSON.stringify(sessions),
              })
            }
          } catch (sessionErr) {
            console.warn("Supabase Session sync notice:", sessionErr?.message)
          }

          try {
            const categoryIds = new Map()
            for (const service of snapshot.services || []) {
              const name = service.category || "General"
              if (!categoryIds.has(name)) categoryIds.set(name, `cat_${name.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`)
            }
            const categoryRows = [...categoryIds].map(([name, id]) => ({ id, name, active: true }))
            if (categoryRows.length) {
              const catRes = await fetch(`${supabaseUrl}/rest/v1/ServiceCategory?on_conflict=id`, {
                method: "POST",
                headers: { ...authHeaders, Prefer: "resolution=merge-duplicates,return=minimal" },
                body: JSON.stringify(categoryRows),
              })
              if (!catRes.ok) {
                const txt = await catRes.text().catch(() => "")
                console.warn(`Supabase ServiceCategory sync notice (${catRes.status}):`, txt)
              }
            }

            const services = (snapshot.services || []).map((service) => ({
              id: service.id,
              categoryId: categoryIds.get(service.category || "General"),
              name: service.name,
              slug: service.slug || service.id,
              description: service.description || null,
              customerPrice: Number(service.customerPrice || 0),
              retailerCommission: Number(service.commission || service.retailerCommission || 0),
              processingDays: Number.parseInt(String(service.processingDays || "0"), 10) || null,
              active: service.active !== false,
              formSchema: service.formSchema || null,
              requiredDocuments: service.documents || service.requiredDocuments || [],
              createdAt: service.createdAt || new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            }))
            if (services.length) {
              const svcRes = await fetch(`${supabaseUrl}/rest/v1/Service?on_conflict=id`, {
                method: "POST",
                headers: { ...authHeaders, Prefer: "resolution=merge-duplicates,return=minimal" },
                body: JSON.stringify(services),
              })
              if (!svcRes.ok) {
                const txt = await svcRes.text().catch(() => "")
                console.warn(`Supabase Service sync notice (${svcRes.status}):`, txt)
              }
            }
          } catch (serviceErr) {
            console.warn("Supabase Service sync notice:", serviceErr?.message)
          }

          try {
            const applications = (snapshot.applications || []).map((application) => ({
              id: application.applicationId || application.id,
              userId: application.userId,
              serviceId: application.serviceId,
              status: String(application.status || "submitted").toUpperCase(),
              amount: Number(application.customerPrice || application.amount || 0),
              customerData: application.applicant || application.customerData || {},
              rejectionReason: application.adminNote || application.rejectionReason || null,
              createdAt: application.createdAt || new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            }))
            if (applications.length) {
              await fetch(`${supabaseUrl}/rest/v1/Application?on_conflict=id`, {
                method: "POST",
                headers: { ...authHeaders, Prefer: "resolution=merge-duplicates,return=minimal" },
                body: JSON.stringify(applications),
              })
            }
          } catch (appErr) {
            console.warn("Supabase Application sync notice:", appErr?.message)
          }

          try {
            const documents = []
            for (const application of snapshot.applications || []) {
              for (const document of application.documents || []) {
                if (!document.storageName) continue
                documents.push({
                  id: document.id || `${application.applicationId}_${document.name}`,
                  applicationId: application.applicationId || application.id,
                  documentType: document.name,
                  storageKey: document.storageName,
                  originalName: document.fileName || document.name,
                  mimeType: document.mimeType || "application/octet-stream",
                  sizeBytes: Number(document.size || 0),
                  createdAt: document.uploadedAt || new Date().toISOString(),
                })
              }
            }
            if (documents.length) {
              await fetch(`${supabaseUrl}/rest/v1/ApplicationDocument?on_conflict=id`, {
                method: "POST",
                headers: { ...authHeaders, Prefer: "resolution=merge-duplicates,return=minimal" },
                body: JSON.stringify(documents),
              })
            }
          } catch (docSyncErr) {
            console.warn("Supabase ApplicationDocument sync notice:", docSyncErr?.message)
          }

          try {
            const validUserIds = new Set((snapshot.users || []).map((u) => u.id))
            const mapPaymentStatus = (raw) => {
              const s = String(raw || "created").toLowerCase()
              if (s === "paid" || s === "success") return "PAID"
              if (s === "amount_mismatch" || s === "amountmismatch") return "AMOUNT_MISMATCH"
              if (s === "failed") return "FAILED"
              if (s === "refunded") return "REFUNDED"
              if (s === "pending") return "PENDING"
              return "CREATED"
            }
            const payments = (snapshot.payments || [])
              .filter((payment) => validUserIds.has(payment.userId))
              .map((payment) => ({
                id: payment.paymentId || payment.id,
                applicationId: payment.applicationId || null,
                userId: payment.userId,
                provider: payment.provider || "razorpay",
                providerOrderId: payment.orderId || null,
                providerPaymentId:
                  payment.gatewayPaymentId ||
                  payment.providerPaymentId ||
                  (payment.utrNumber || payment.allapiTxnId
                    ? String(payment.utrNumber || payment.allapiTxnId)
                    : null),
                amount: Number(payment.amount || 0),
                status: mapPaymentStatus(payment.status),
                mode: payment.mode || "razorpay",
                gatewayPaymentId:
                  payment.gatewayPaymentId ||
                  (payment.utrNumber || payment.allapiTxnId
                    ? String(payment.utrNumber || payment.allapiTxnId)
                    : null),
                paidAt: payment.paidAt || null,
                allapiTxnId: payment.allapiTxnId ? String(payment.allapiTxnId) : null,
                utrNumber: payment.utrNumber ? String(payment.utrNumber) : null,
                paymentMode: payment.paymentMode || null,
                customerVpa: payment.customerVpa || null,
                rawResponse: payment.rawResponse || null,
                createdAt: payment.createdAt || new Date().toISOString(),
                updatedAt: payment.updatedAt || new Date().toISOString(),
              }))
            if (payments.length) {
              let payRes = await fetch(`${supabaseUrl}/rest/v1/Payment?on_conflict=id`, {
                method: "POST",
                headers: { ...authHeaders, Prefer: "resolution=merge-duplicates,return=minimal" },
                body: JSON.stringify(payments),
              })
              // Graceful fallback if Supabase Payment table/enum has not yet run the AllAPI migration
              if (!payRes.ok) {
                const errText = await payRes.text().catch(() => "")
                if (/allapiTxnId|utrNumber|paymentMode|customerVpa|rawResponse|invalid input value for enum|PaymentStatus/i.test(errText)) {
                  const legacyPayments = payments.map((p) => {
                    const { allapiTxnId: _a, utrNumber: _u, paymentMode: _m, customerVpa: _c, rawResponse: _r, ...rest } = p
                    let fallbackStatus = rest.status
                    if (fallbackStatus === "PENDING") fallbackStatus = "CREATED"
                    if (fallbackStatus === "AMOUNT_MISMATCH") fallbackStatus = "FAILED"
                    return { ...rest, status: fallbackStatus }
                  })
                  payRes = await fetch(`${supabaseUrl}/rest/v1/Payment?on_conflict=id`, {
                    method: "POST",
                    headers: { ...authHeaders, Prefer: "resolution=merge-duplicates,return=minimal" },
                    body: JSON.stringify(legacyPayments),
                  })
                } else {
                  console.warn(`Supabase Payment sync notice (${payRes.status}):`, errText)
                }
              }
            }
          } catch (payErr) {
            console.warn("Supabase Payment sync notice:", payErr?.message)
          }

          try {
            const validUserIds = new Set((snapshot.users || []).map((u) => u.id))
            const walletRows = Object.values(snapshot.wallets || {})
              .filter((wallet) => validUserIds.has(wallet.userId))
              .map((wallet) => ({
                id: wallet.id || `wallet_${wallet.userId}`,
                userId: wallet.userId,
                balance: Number(wallet.balance || 0),
                creditLimit: Number(wallet.creditLimit || 0),
                pendingSettlement: Number(wallet.pendingSettlement || 0),
                createdAt: wallet.createdAt || new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              }))
            if (walletRows.length) {
              await fetch(`${supabaseUrl}/rest/v1/Wallet?on_conflict=userId`, {
                method: "POST",
                headers: { ...authHeaders, Prefer: "resolution=merge-duplicates,return=minimal" },
                body: JSON.stringify(walletRows),
              })
            }
          } catch (wallErr) {
            console.warn("Supabase Wallet sync notice:", wallErr?.message)
          }

          try {
            const validUserIds = new Set((snapshot.users || []).map((u) => u.id))
            const ledgerRows = (snapshot.walletLedger || [])
              .filter((entry) => validUserIds.has(entry.userId))
              .map((entry) => ({
                id: entry.id,
                userId: entry.userId,
                walletId: snapshot.wallets?.[entry.userId]?.id || `wallet_${entry.userId}`,
                type: String(entry.type || "adjustment").toUpperCase(),
                amount: Number(entry.amount || 0),
                reference: entry.reference || entry.id,
                description: entry.description || null,
                status: entry.status || "success",
                balanceAfter: Number(entry.balanceAfter || 0),
                createdAt: entry.createdAt || new Date().toISOString(),
              }))
            if (ledgerRows.length) {
              await fetch(`${supabaseUrl}/rest/v1/WalletLedger?on_conflict=id`, {
                method: "POST",
                headers: { ...authHeaders, Prefer: "resolution=merge-duplicates,return=minimal" },
                body: JSON.stringify(ledgerRows),
              })
            }
          } catch (ledgErr) {
            console.warn("Supabase WalletLedger sync notice:", ledgErr?.message)
          }

          try {
            const rechargeRows = (snapshot.rechargeTransactions || []).map((transaction) => ({
              id: transaction.id, clientId: transaction.clientId || null, externalRef: transaction.clientId || null,
              providerTxnId: transaction.providerTxnId || null, userId: transaction.userId, provider: transaction.provider || "pay2all",
              providerId: transaction.providerId || null, mobile: transaction.mobile, operator: transaction.operator,
              circle: transaction.circle || null, type: transaction.type || "MOBILE", amount: Number(transaction.amount || 0),
              status: String(transaction.status || "pending").toUpperCase(), commission: Number(transaction.commission || 0),
              providerCommission: Number(transaction.providerCommission || 0), userCommission: Number(transaction.userCommission || 0),
              adminCommission: Number(transaction.adminCommission || 0), commissionCredited: transaction.commissionCredited === true,
              message: transaction.message || null, refunded: transaction.refunded === true,
              createdAt: transaction.createdAt || new Date().toISOString(), updatedAt: new Date().toISOString(),
            }))
            if (rechargeRows.length) {
              await fetch(`${supabaseUrl}/rest/v1/RechargeTransaction?on_conflict=id`, {
                method: "POST", headers: { ...authHeaders, Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(rechargeRows),
              })
            }
          } catch (rechErr) {
            console.warn("Supabase RechargeTransaction sync notice:", rechErr?.message)
          }

          try {
            const rechargeHistory = (snapshot.rechargeStatusHistory || []).map((entry) => ({
              id: entry.id, transactionId: entry.transactionId, status: String(entry.status || "pending").toUpperCase(),
              payload: entry.payload || null, createdAt: entry.createdAt || new Date().toISOString(),
            }))
            if (rechargeHistory.length) {
              await fetch(`${supabaseUrl}/rest/v1/RechargeStatusHistory?on_conflict=id`, {
                method: "POST", headers: { ...authHeaders, Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(rechargeHistory),
              })
            }
          } catch (histErr) {
            console.warn("Supabase RechargeStatusHistory sync notice:", histErr?.message)
          }
        })
        .catch((error) =>
          console.error("Supabase persistence queue failed:", error.message),
        )
      return persistQueue
    }

    const temporaryFile = `${dbFile}.tmp`
    fs.writeFileSync(temporaryFile, JSON.stringify(state, null, 2))
    fs.renameSync(temporaryFile, dbFile)
    return Promise.resolve()
  }

  return { load, save }
}
