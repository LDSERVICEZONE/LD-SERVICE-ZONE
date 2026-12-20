import { useEffect, useMemo, useRef, useState } from "react";
import {
  Download,
  Printer,
  AlertCircle,
  CheckCircle2,
  X, 
  FileText,
  Car,
  FileCheck,
  Shield,
  Clock,
  RefreshCw,
  Search,
  Smartphone,
  Upload,
  ExternalLink,
  Copy,
  Check,
} from "lucide-react";
import { api } from "@/shared/api/client";
import LlPassBotModal from "./services/modals/LlPassBotModal";
import LlManualModal from "./services/modals/LlManualModal";
import VoterManualModal from "./services/modals/VoterManualModal";
import AadhaarManualModal from "./services/modals/AadhaarManualModal";
import PanPrintManualModal from "./services/modals/PanPrintManualModal";
import VehicleModals from "./services/modals/VehicleModals";
import VoterModals from "./services/modals/VoterModals";
import AadhaarCitizenModals from "./services/modals/AadhaarCitizenModals";
import PanGstUtilityModals from "./services/modals/PanGstUtilityModals";
import { useWallet } from "@/features/session/AppContext";

import {
  downloadBase64Pdf,
  openBase64Pdf,
  escapeHtml,
  BASE_CATEGORIES,
  PARAM_CONFIG,
  PRINT_SERVICES,
  PAN_SERVICES,
  iconFor,
} from "./services/catalogData";

export default function ServicesPage() {
  const [services, setServices] = useState<any[]>([]);
  const [activeCategory, setActiveCategory] = useState("All Services");
  const [search, setSearch] = useState("");
  const [selectedService, setSelectedService] = useState<any>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [files, setFiles] = useState<Record<string, string>>({});
  const [selectedFiles, setSelectedFiles] = useState<Record<string, File>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState("");
  const fileRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const { wallet, refreshWallet, updateBalance } = useWallet();

  // PanMitra VLE agency state
  const [vleProfile, setVleProfile] = useState<any>(null);
  const [buyCouponOpen, setBuyCouponOpen] = useState(false);
  const [buyQty, setBuyQty] = useState(5);
  const [buyType, setBuyType] = useState("1"); // 1: Physical, 2: Electronic
  const [buyingCoupon, setBuyingCoupon] = useState(false);
  const [couponFeedback, setCouponFeedback] = useState("");
  // Client 6-item PAN workflow states
  const [utiModalOpen, setUtiModalOpen] = useState(false);
  const [requestingVle, setRequestingVle] = useState(false);
  const [requestVleMsg, setRequestVleMsg] = useState("");
  const [utiStatusOpen, setUtiStatusOpen] = useState(false);
  const [utiAppNo, setUtiAppNo] = useState("");
  const [utiDob, setUtiDob] = useState("");
  const [nsdlStatusOpen, setNsdlStatusOpen] = useState(false);
  const [nsdlAckNo, setNsdlAckNo] = useState("");
  const [nsdlModalOpen, setNsdlModalOpen] = useState(false);

  // Dynamic service price & status helper
  const getDynamicService = (serviceId: string, defaultPrice: number) => {
    const match = services.find((s) => s.id === serviceId);
    const price = match && Number.isFinite(Number(match.customerPrice)) ? Number(match.customerPrice) : defaultPrice;
    const status = match?.status || "active";
    const name = match?.name;
    return { price, status, name };
  };

  const [rcModalOpen, setRcModalOpen] = useState(false);
  const [dlModalOpen, setDlModalOpen] = useState(false);
  const [challanModalOpen, setChallanModalOpen] = useState(false);

  const [rationModalOpen, setRationModalOpen] = useState(false);
  const [abhaModalOpen, setAbhaModalOpen] = useState(false);

  const [voterVerifyModalOpen, setVoterVerifyModalOpen] = useState(false);
  const [voterPdfModalOpen, setVoterPdfModalOpen] = useState(false);
  const [voterLinkModalOpen, setVoterLinkModalOpen] = useState(false);

  const [llModalOpen, setLlModalOpen] = useState(false);


  const [llPassModalOpen, setLlPassModalOpen] = useState(false);
  const [llManualModalOpen, setLlManualModalOpen] = useState(false);

  const [chassisModalOpen, setChassisModalOpen] = useState(false);
  const [rcMobileModalOpen, setRcMobileModalOpen] = useState(false);

  const [eshramModalOpen, setEshramModalOpen] = useState(false);
  const [pvcModalOpen, setPvcModalOpen] = useState(false);
  const [farmerModalOpen, setFarmerModalOpen] = useState(false);
  const [udyamModalOpen, setUdyamModalOpen] = useState(false);
  const [npciModalOpen, setNpciModalOpen] = useState(false);

  const [gstModalOpen, setGstModalOpen] = useState(false);
  const [passportModalOpen, setPassportModalOpen] = useState(false);
  const [ifscModalOpen, setIfscModalOpen] = useState(false);
  const [billModalOpen, setBillModalOpen] = useState(false);
  const [panFindModalOpen, setPanFindModalOpen] = useState(false);
  const [panDetailsModalOpen, setPanDetailsModalOpen] = useState(false);
  const [gstToPanModalOpen, setGstToPanModalOpen] = useState(false);
  const [panToGstModalOpen, setPanToGstModalOpen] = useState(false);
  const [panToAadhaarModalOpen, setPanToAadhaarModalOpen] = useState(false);
  const [mobileToRcModalOpen, setMobileToRcModalOpen] = useState(false);
  const [panAddressModalOpen, setPanAddressModalOpen] = useState(false);
  const [panOcrModalOpen, setPanOcrModalOpen] = useState(false);

  const [voterManualModalOpen, setVoterManualModalOpen] = useState(false);
  const [aadhaarManualModalOpen, setAadhaarManualModalOpen] = useState(false);
  const [panPrintModalOpen, setPanPrintModalOpen] = useState(false);





  const [dynamicModalOpen, setDynamicModalOpen] = useState(false);
  const [selectedDynamicService, setSelectedDynamicService] = useState<any>(null);
  const [dynamicForm, setDynamicForm] = useState<Record<string, string>>({});
  const [dynamicFile, setDynamicFile] = useState<File | null>(null);
  const [dynamicFileBase64, setDynamicFileBase64] = useState<string>("");
  const [dynamicLoading, setDynamicLoading] = useState(false);
  const [dynamicError, setDynamicError] = useState("");
  const [dynamicResult, setDynamicResult] = useState<any>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyToClipboard = (text: string, keyName: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(keyName);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleDynamicFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setDynamicError("File size must be under 5MB");
      return;
    }
    setDynamicFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = String(reader.result);
      setDynamicFileBase64(base64);
      setDynamicForm((prev) => ({ ...prev, front_image: base64 }));
      setDynamicError("");
    };
    reader.readAsDataURL(file);
  };

  const handleDynamicSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDynamicService) return;
    const dyn = getDynamicService(selectedDynamicService.id, selectedDynamicService.defaultPrice);
    if (dyn.status === "disabled") {
      setDynamicError("This service is temporarily disabled by admin.");
      return;
    }
    if (Number(wallet?.balance || 0) < dyn.price) {
      setDynamicError(
        `Insufficient wallet balance. Required: ₹${dyn.price.toFixed(2)}, Current: ₹${Number(wallet?.balance || 0).toFixed(2)}. Please recharge your wallet.`
      );
      return;
    }

    const missing = selectedDynamicService.params?.find(
      (p: string) => !dynamicForm[p] || !String(dynamicForm[p]).trim()
    );
    if (missing) {
      const label = PARAM_CONFIG[missing]?.label || missing;
      setDynamicError(`Please provide ${label}.`);
      return;
    }

    setDynamicLoading(true);
    setDynamicError("");
    try {
      const res = await api<any>(selectedDynamicService.routePath, {
        method: "POST",
        body: JSON.stringify(dynamicForm),
      });
      if (res.balance !== undefined) {
        updateBalance(res.balance);
      } else {
        refreshWallet();
      }
      setDynamicResult(res);
    } catch (err: any) {
      setDynamicError(err.message || "Failed to execute service with provider");
    } finally {
      setDynamicLoading(false);
    }
  };

  const printCustomerReceiptSlip = (svc: any, inputData: Record<string, any>, resData: any) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      alert("Please allow popups to print verification slip");
      return;
    }
    const txId = resData.ledgerId || resData.transactionId || "TXN-" + Date.now();
    const d = resData.data || resData;

    const queryRows = Object.entries(inputData)
      .filter(([k, v]) => v && typeof v === "string" && !v.startsWith("data:") && k !== "photoBase64" && k !== "signatureBase64")
      .map(([k, v]) => `<tr><td class="label">${escapeHtml(PARAM_CONFIG[k]?.label || k)}</td><td><strong>${escapeHtml(v)}</strong></td></tr>`)
      .join("");

    const formatVal = (v: any): string => {
      if (v === null || v === undefined) return "N/A";
      if (typeof v === "object") {
        if (Array.isArray(v)) {
          return `<div class="sub-list">${v.map((item, idx) => `<div class="sub-item">#${idx + 1}: ${typeof item === "object" ? Object.entries(item).map(([k2, v2]) => `<span><strong>${escapeHtml(k2)}:</strong> ${escapeHtml(String(v2))}</span>`).join(" | ") : escapeHtml(String(item))}</div>`).join("")}</div>`;
        }
        return Object.entries(v)
          .filter(([k2]) => !k2.includes("base64") && !k2.includes("Base64") && !k2.includes("image"))
          .map(([k2, v2]) => `<div><strong>${escapeHtml(k2)}:</strong> ${escapeHtml(String(v2))}</div>`)
          .join("");
      }
      return escapeHtml(String(v));
    };

    const resultRows = Object.entries(d)
      .filter(([k, v]) => !["ok", "service", "serviceId", "serviceName", "debited", "balance", "ledgerId", "transactionId", "pdfBase64", "pdf", "pdfUrl", "rawResponse"].includes(k) && typeof v !== "function")
      .map(([k, v]) => `<tr><td class="label">${escapeHtml(k.replace(/([A-Z])/g, " $1").replace(/_/g, " ").toUpperCase())}</td><td>${formatVal(v)}</td></tr>`)
      .join("");

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${escapeHtml(svc.name)} - Verification Slip</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 24px; color: #1e293b; max-width: 750px; margin: auto; }
            .header { text-align: center; border-bottom: 2px solid #4f46e5; padding-bottom: 12px; margin-bottom: 16px; }
            .meta { display: flex; justify-content: space-between; font-size: 12px; color: #64748b; margin-bottom: 16px; }
            .table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
            .table td { padding: 8px 12px; border: 1px solid #e2e8f0; font-size: 13px; vertical-align: top; }
            .table td.label { font-weight: bold; background: #f8fafc; width: 38%; color: #3730a3; }
            .sub-list { display: flex; flex-direction: column; gap: 4px; }
            .sub-item { background: #f1f5f9; padding: 4px 8px; border-radius: 4px; font-size: 12px; }
            .footer { text-align: center; font-size: 11px; color: #64748b; margin-top: 24px; border-top: 1px dashed #cbd5e1; padding-top: 12px; }
            @media print { body { padding: 0; } }
          </style>
        </head>
        <body>
          <div class="header">
            <h2 style="margin:0;color:#1e293b;letter-spacing:0.5px;">LD SERVICE ZONE</h2>
            <p style="margin:4px 0 0;font-size:12px;color:#64748b;">Official E-Governance & Digital Citizen Services Center</p>
            <h3 style="margin:8px 0 0;color:#4f46e5;">${escapeHtml(svc.name)} Enquiry & Verification Receipt</h3>
          </div>
          <div class="meta">
            <div><strong>Service:</strong> ${escapeHtml(svc.name)}</div>
            <div><strong>Txn ID:</strong> <span style="font-family:monospace;font-weight:bold;">${escapeHtml(txId)}</span></div>
            <div><strong>Date:</strong> ${new Date().toLocaleString("en-IN")}</div>
          </div>
          <table class="table">
            ${queryRows}
            <tr><td class="label">Status</td><td><strong style="color:#16a34a;">OFFICIALLY VERIFIED & COMPLETED ✓</strong></td></tr>
            ${resultRows}
          </table>
          <div class="footer">
            This is an official computerized electronic verification enquiry receipt issued by LD Service Zone.<br/>
            Data retrieved directly via authenticated government and departmental registries.
          </div>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const renderDynamicResultFields = (data: any) => {
    if (!data || typeof data !== "object") {
      return <div className="p-3 text-slate-600">{String(data)}</div>;
    }

    if (Array.isArray(data)) {
      if (data.length === 0) {
        return <div className="p-3 text-slate-500">No records found.</div>;
      }
      return (
        <div className="p-3 space-y-2">
          {data.map((item, index) => (
            <div key={index} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[10px] font-bold text-blue-600 uppercase">Item #{index + 1}</span>
              {typeof item === "object" ? renderDynamicResultFields(item) : <p className="font-semibold">{String(item)}</p>}
            </div>
          ))}
        </div>
      );
    }

    return Object.entries(data)
      .filter(([k, v]) => !k.includes("base64") && !k.includes("Base64") && !k.includes("rawResponse") && typeof v !== "function")
      .map(([k, v]) => {
        const valStr = typeof v === "object" && v !== null ? JSON.stringify(v) : String(v ?? "N/A");
        const isPrimitive = typeof v !== "object" || v === null;
        return (
          <div key={k} className="p-2.5 flex items-start justify-between gap-3 hover:bg-slate-50/70 transition">
            <span className="font-semibold text-slate-500 w-1/3 shrink-0 uppercase tracking-tight text-[11px]">
              {k.replace(/([A-Z])/g, " $1").replace(/_/g, " ")}
            </span>
            <div className="flex-1 flex items-center justify-between gap-2 overflow-hidden">
              <span className="text-slate-900 font-medium break-all select-all">
                {isPrimitive ? valStr : <pre className="text-[10px] font-mono whitespace-pre-wrap">{valStr}</pre>}
              </span>
              {isPrimitive && valStr !== "N/A" && (
                <button
                  type="button"
                  title="Copy"
                  onClick={() => copyToClipboard(valStr, k)}
                  className="p-1 rounded hover:bg-slate-200 text-slate-400 hover:text-slate-700 transition shrink-0"
                >
                  {copiedKey === k ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                </button>
              )}
            </div>
          </div>
        );
      });
  };


  useEffect(() => {
    api<any>("/services").then(d => setServices(d.services || [])).catch(() => setServices([]));
    api<any>("/panmitra/vle-profile").then(setVleProfile).catch(() => { });
  }, []);

  const catalogExtraServices = useMemo(() => {
    const printIds = new Set(PRINT_SERVICES.map((s) => s.id));
    const panIds = new Set(PAN_SERVICES.map((p) => p.id));
    const ignoredIds = new Set(["S001", "S002", "S003", "S004", "S005", "S007"]);

    return services
      .filter((s) => !printIds.has(s.id) && !panIds.has(s.id) && !ignoredIds.has(s.id))
      .map((s) => {
        let badge = "OFFICIAL SERVICE";
        let icon = "📄";
        let defaultDesc = `${s.name} - official application processing and document verification`;
        let cat = s.category || "General";

        if (s.id.startsWith("CASTE-")) {
          badge = "CASTE CERTIFICATE";
          icon = "📜";
          cat = "Certificates";
          defaultDesc = "Official State Government Caste / Community Certificate application & verification";
        } else if (s.id.startsWith("INCOME-")) {
          badge = "INCOME CERTIFICATE";
          icon = "💰";
          cat = "Certificates";
          defaultDesc = "Official Revenue Department Income & Asset Certificate application & issuance";
        } else if (s.id.startsWith("VOTER-")) {
          badge = "VOTER ID CARD";
          icon = "🗳️";
          cat = "Voter Services";
          defaultDesc = "Election Commission of India (ECI) Voter ID application, correction & download";
        } else if (s.id.startsWith("DL-")) {
          badge = "DRIVING LICENCE";
          icon = "🪪";
          cat = "Vehicle Services";
          defaultDesc = "State Transport Department Driving Licence learner, new, renewal & duplicate issue";
        } else if (s.id.startsWith("RC-")) {
          badge = "RC SMART CARD";
          icon = "🚗";
          cat = "Vehicle Services";
          defaultDesc = "Parivahan RTO Vehicle Registration Certificate smart card, transfer & renewal";
        } else if (s.id.startsWith("ITR-")) {
          badge = "INCOME TAX (ITR)";
          icon = "📊";
          cat = "Utilities & Banking";
          defaultDesc = "Income Tax Department ITR e-filing, verification & revised computation";
        } else if (s.id.startsWith("GST-")) {
          badge = "GST SERVICES";
          icon = "💼";
          cat = "Utilities & Banking";
          defaultDesc = "Goods & Services Tax (GSTIN) new business registration & amendment filing";
        } else if (s.category === "Certificate") {
          badge = "CERTIFICATE";
          icon = "📜";
          cat = "Certificates";
        }

        return {
          id: s.id,
          name: s.name,
          category: cat,
          badge: (s as any).badge || badge,
          icon: (s as any).icon || icon,
          processingTime: s.processingTime || "1-3 days",
          customerPrice: Number(s.customerPrice || 0),
          status: s.status || "active",
          documents: Array.isArray(s.documents) ? s.documents : [],
          color: s.color || "#4F46E5",
          description: (s as any).description || defaultDesc,
          isPrintService: false,
          isCatalogService: true,
        };
      });
  }, [services]);

  const allAvailableServices = useMemo(() => {
    return [
      ...PRINT_SERVICES.map((s) => {
        const dyn = getDynamicService(s.id, s.defaultPrice);
        return {
          ...s,
          customerPrice: dyn.price,
          status: dyn.status,
          name: dyn.name || s.name,
          isPrintService: true,
        };
      }),
      ...PAN_SERVICES.map((p) => {
        const matched = services.find((s) => s.id === p.id);
        return {
          ...p,
          category: "PAN Card Services",
          customerPrice: matched && Number.isFinite(matched.customerPrice) ? matched.customerPrice : p.customerPrice,
          status: matched?.status || "active",
          name: matched?.name || p.name,
          badge: "PAN SERVICE",
          isPrintService: false,
        };
      }),
      ...catalogExtraServices,
    ];
  }, [services, catalogExtraServices]);

  const categories = useMemo(() => {
    const dynamicCategories = new Set(BASE_CATEGORIES);
    for (const s of allAvailableServices) {
      if (s.status !== "disabled" && s.category && !BASE_CATEGORIES.includes(s.category)) {
        if (s.category !== "Government" && s.category !== "General") {
          dynamicCategories.add(s.category);
        }
      }
    }
    return Array.from(dynamicCategories);
  }, [allAvailableServices]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { "All Services": 0 };
    for (const c of categories) {
      if (c !== "All Services") counts[c] = 0;
    }
    const activeList = allAvailableServices.filter((s: any) => s.status !== "disabled");
    counts["All Services"] = activeList.length;

    for (const s of activeList) {
      if (
        s.category === "Vehicle Services" ||
        s.category === "Vehicle" ||
        ((s.category === "Government" || s.category === "Transport") && (s.id.startsWith("DL-") || s.id.startsWith("RC-"))) ||
        s.id.startsWith("SVC-DL") ||
        s.id.startsWith("SVC-RC") ||
        s.id.startsWith("SVC-CHALLAN") ||
        s.id.startsWith("SVC-VEHICLE")
      ) {
        counts["Vehicle Services"] = (counts["Vehicle Services"] || 0) + 1;
      } else if (
        s.category === "Aadhaar Services" ||
        s.category === "Aadhaar" ||
        s.id.includes("AADHAAR") ||
        s.id === "SVC-ABHA-CARD" ||
        s.id === "SVC-ESHRAM-CARD" ||
        s.id === "SVC-NPCI-STATUS" ||
        s.id.startsWith("SVC-ESHRAM") ||
        s.id.startsWith("SVC-UID")
      ) {
        counts["Aadhaar Services"] = (counts["Aadhaar Services"] || 0) + 1;
      } else if (s.category === "Voter Services" || s.category === "Voter" || s.id.includes("VOTER")) {
        counts["Voter Services"] = (counts["Voter Services"] || 0) + 1;
      } else if (s.category === "PAN Card Services" || s.category === "PAN" || s.id.includes("PAN")) {
        counts["PAN Card Services"] = (counts["PAN Card Services"] || 0) + 1;
      } else if (
        s.category === "Certificates" ||
        s.category === "Certificate" ||
        s.id.startsWith("CASTE-") ||
        s.id.startsWith("INCOME-") ||
        s.id === "SVC-RTPS-CERTIFICATE-BR" ||
        /caste|income|certificate/i.test(s.name)
      ) {
        counts["Certificates"] = (counts["Certificates"] || 0) + 1;
      } else if (
        s.category === "Citizen Documents" ||
        s.category === "Citizen" ||
        s.id === "SVC-RATION-PRINT" ||
        s.id === "SVC-AGRISTACK-FARMER" ||
        s.id === "SVC-UDYOG-AADHAAR" ||
        s.id === "SVC-PASSPORT-VERIFY" ||
        s.id.startsWith("SVC-RATION") ||
        s.id.startsWith("SVC-FARMER")
      ) {
        counts["Citizen Documents"] = (counts["Citizen Documents"] || 0) + 1;
      } else if (
        s.category === "Utilities & Banking" ||
        s.category === "Tax" ||
        s.category === "Financial Documents" ||
        s.category === "Utilities Documents" ||
        s.id.startsWith("ITR-") ||
        s.id.startsWith("GST-") ||
        s.id.startsWith("SVC-MOBILE-TO-") ||
        s.id.startsWith("SVC-MCA") ||
        s.id.startsWith("SVC-DIN") ||
        s.id.startsWith("SVC-TIN") ||
        s.id === "SVC-ELECTRIC-BILL" ||
        s.id === "SVC-GST-DETAILS" ||
        s.id === "SVC-IFSC-DETAILS"
      ) {
        counts["Utilities & Banking"] = (counts["Utilities & Banking"] || 0) + 1;
      } else if (counts[s.category] !== undefined) {
        counts[s.category] = (counts[s.category] || 0) + 1;
      }
    }
    return counts;
  }, [allAvailableServices, categories]);

  const filteredServices = useMemo(() => {
    return allAvailableServices.filter((s) => {
      if ((s as any).status === "disabled") return false;

      const matchesSearch =
        s.name.toLowerCase().includes(search.toLowerCase()) ||
        s.description.toLowerCase().includes(search.toLowerCase()) ||
        s.id.toLowerCase().includes(search.toLowerCase());
      if (!matchesSearch) return false;

      if (activeCategory === "All Services" || activeCategory === "All") return true;
      if (activeCategory === "Vehicle Services") {
        return (
          s.category === "Vehicle Services" ||
          s.category === "Vehicle" ||
          ((s.category === "Government" || s.category === "Transport") && (s.id.startsWith("DL-") || s.id.startsWith("RC-"))) ||
          s.id.startsWith("SVC-DL") ||
          s.id.startsWith("SVC-RC") ||
          s.id.startsWith("SVC-CHALLAN") ||
          s.id.startsWith("SVC-VEHICLE")
        );
      }
      if (activeCategory === "Aadhaar Services") {
        return (
          s.category === "Aadhaar Services" ||
          s.category === "Aadhaar" ||
          s.id.includes("AADHAAR") ||
          s.id === "SVC-ABHA-CARD" ||
          s.id === "SVC-ESHRAM-CARD" ||
          s.id === "SVC-NPCI-STATUS" ||
          s.id.startsWith("SVC-ESHRAM") ||
          s.id.startsWith("SVC-UID")
        );
      }
      if (activeCategory === "Voter Services") return s.category === "Voter Services" || s.category === "Voter" || s.id.includes("VOTER");
      if (activeCategory === "PAN Card Services" || activeCategory === "PAN Services") {
        return s.category === "PAN Card Services" || s.category === "PAN" || s.id.includes("PAN");
      }
      if (activeCategory === "Certificates") {
        return (
          s.category === "Certificates" ||
          s.category === "Certificate" ||
          s.id.startsWith("CASTE-") ||
          s.id.startsWith("INCOME-") ||
          s.id === "SVC-RTPS-CERTIFICATE-BR" ||
          /caste|income|certificate/i.test(s.name)
        );
      }
      if (activeCategory === "Citizen Documents") {
        return (
          s.category === "Citizen Documents" ||
          s.category === "Citizen" ||
          s.id === "SVC-RATION-PRINT" ||
          s.id === "SVC-AGRISTACK-FARMER" ||
          s.id === "SVC-UDYOG-AADHAAR" ||
          s.id === "SVC-PASSPORT-VERIFY" ||
          s.id.startsWith("SVC-RATION") ||
          s.id.startsWith("SVC-FARMER")
        );
      }
      if (activeCategory === "Utilities & Banking") {
        return (
          s.category === "Utilities & Banking" ||
          s.category === "Tax" ||
          s.category === "Financial Documents" ||
          s.category === "Utilities Documents" ||
          s.id.startsWith("ITR-") ||
          s.id.startsWith("GST-") ||
          s.id.startsWith("SVC-MOBILE-TO-") ||
          s.id.startsWith("SVC-MCA") ||
          s.id.startsWith("SVC-DIN") ||
          s.id.startsWith("SVC-TIN") ||
          s.id === "SVC-ELECTRIC-BILL" ||
          s.id === "SVC-GST-DETAILS" ||
          s.id === "SVC-IFSC-DETAILS"
        );
      }
      return s.category === activeCategory;
    });
  }, [search, activeCategory, allAvailableServices]);

  const openApplication = (service: any) => {
    if (service.status === "disabled") {
      alert("This service is currently disabled by administrator.");
      return;
    }
    setForm({});
    setFiles({});
    setSelectedFiles({});
    setSubmitMessage("");
    const current = services.find(s => s.id === service.id);
    if (!current) {
      setSelectedService({
        ...service,
        customerPrice: service.customerPrice ?? 107,
        documents: service.documents || [],
      });
      return;
    }
    setSelectedService({ ...service, ...current });
  };

  const fieldDefs = useMemo(() => {
    if (!selectedService) return [];
    const names = ["Full Name", "Date of Birth", "Mobile Number", "Email Address", "Father's Name"];
    if (selectedService.id?.startsWith("PAN-")) {
      if (selectedService.id === "PAN-FIND") return ["Aadhaar Number", "Mobile Number"];
      if (selectedService.id === "PAN-STATUS" || selectedService.id === "PAN-UTI-STATUS") return ["Application / Coupon No", "Date of Birth"];
      if (selectedService.id === "PAN-NSDL-STATUS") return ["15-Digit Acknowledgement No"];
      if (selectedService.id === "PAN-REPRINT") return ["Full Name", "PAN Number", "Aadhaar Number", "Mobile Number"];
      if (selectedService.id === "PAN-CORRECTION") return ["Full Name", "PAN Number", "Date of Birth", "Mobile Number", "Father's Name", "Aadhaar Number"];
      if (selectedService.id === "PAN-NSDL") return ["Full Name", "Date of Birth", "Mobile Number", "Email Address", "Aadhaar Number"];
      return ["Full Name", "Date of Birth", "Mobile Number", "Email Address", "Father's Name", "Aadhaar Number"];
    }
    if (selectedService.id?.startsWith("VOTER-")) return [...names, "Aadhaar Number", "Address"];
    if (selectedService.id?.startsWith("DL-")) return [...names, "Aadhaar Number", "Address", "Licence Number"];
    if (selectedService.id?.startsWith("RC-")) return [...names, "Aadhaar Number", "Vehicle Registration Number"];
    if (selectedService.id?.startsWith("ITR-")) return [...names, "PAN Number", "Assessment Year"];
    if (selectedService.id?.startsWith("GST-")) return [...names, "PAN Number", "Business Name", "Business Address"];
    if (selectedService.id?.startsWith("CASTE-")) return [...names, "Aadhaar Number", "Caste / Category", "Address"];
    if (selectedService.id?.startsWith("INCOME-")) return [...names, "Aadhaar Number", "Annual Family Income (INR)", "Address"];
    return [...names, "Aadhaar Number", "Address"];
  }, [selectedService]);

  const submitApplication = async () => {
    if (!selectedService) return;
    const required = fieldDefs.filter(f => f !== "Email Address");
    const missing = required.find(f => !(form[f] || "").trim());
    if (missing) { setSubmitMessage(`Please enter ${missing}.`); return; }
    const missingDocument = selectedService.documents.find((name: string) => !selectedFiles[name]);
    if (missingDocument) { setSubmitMessage(`Please upload ${missingDocument}.`); return; }
    setSubmitting(true); setSubmitMessage("");
    try {
      const created = await api<any>("/applications", {
        method: "POST",
        body: JSON.stringify({
          serviceId: selectedService.id, serviceName: selectedService.name,
          category: selectedService.category || "Government", customerPrice: selectedService.customerPrice,
          commission: 0, applicant: form,
          documents: selectedService.documents.map((name: string) => ({ name, fileName: files[name] || null })),
        }),
      });
      const application = created.application;
      for (const doc of selectedService.documents) {
        const file = selectedFiles[doc];
        if (!file) continue;
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(new Error(`Could not read ${doc}`)); reader.readAsDataURL(file);
        });
        await api(`/applications/${application.applicationId}/documents`, { method: "POST", body: JSON.stringify({ documentName: doc, fileName: file.name, mimeType: file.type, data: dataUrl }) });
      }
      const price = Number(selectedService.customerPrice || 0);
      if (price <= 0) {
        setSubmitMessage(`Application ${application.applicationId} submitted successfully.`);
        setForm({}); setFiles({}); setSelectedFiles({});
        return;
      }

      const currentBalance = Number(wallet?.balance || 0);
      if (currentBalance < price) {
        setSubmitMessage(
          `Application ${application.applicationId} saved! Insufficient LD Wallet balance (Available: ₹${currentBalance.toFixed(2)}, Required: ₹${price.toFixed(2)}). Under platform policy, all services are paid from your wallet. Please top up your wallet in the Wallet page or Applications tab to complete payment.`
        );
        setForm({}); setFiles({}); setSelectedFiles({});
        return;
      }

      const res = await api<any>("/payments/pay-wallet", {
        method: "POST",
        body: JSON.stringify({ applicationId: application.applicationId }),
      });
      if (res.wallet?.balance !== undefined) {
        updateBalance(res.wallet.balance);
      } else {
        await refreshWallet();
      }
      setSubmitMessage(
        `Application ${application.applicationId} submitted successfully! ₹${price} paid from your LD Wallet. Remaining balance: ₹${Number(res.wallet?.balance || 0).toFixed(2)}.`
      );
      setForm({}); setFiles({}); setSelectedFiles({});
    } catch (e: any) { setSubmitMessage(e.message || "Unable to submit application"); }
    finally { setSubmitting(false); }
  };

  const handleBuyCoupons = async () => {
    setBuyingCoupon(true);
    setCouponFeedback("");
    try {
      const res = await api<any>("/panmitra/buy-coupons", {
        method: "POST",
        body: JSON.stringify({ quantity: buyQty, type: buyType }),
      });
      if (res.walletBalance !== undefined) {
        updateBalance(res.walletBalance);
      } else {
        await refreshWallet();
      }
      setCouponFeedback(res.message || "Coupons allocated successfully!");
      setBuyCouponOpen(false);
      api<any>("/panmitra/vle-profile").then(setVleProfile).catch(() => { });
    } catch (err: any) {
      setCouponFeedback(err.message || "Failed to purchase coupons");
    } finally {
      setBuyingCoupon(false);
    }
  };

  const handleRequestVle = async () => {
    setRequestingVle(true);
    setRequestVleMsg("");
    try {
      const res = await api<any>("/panmitra/request-vle", { method: "POST" });
      setRequestVleMsg(res.message || "Request submitted successfully to LD Service Zone!");
      api<any>("/panmitra/vle-profile").then(setVleProfile).catch(() => { });
    } catch (e: any) {
      setRequestVleMsg(e.message || "Failed to submit request.");
    } finally {
      setRequestingVle(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-[1180px]">
      <section className="relative overflow-hidden rounded-3xl border border-[#E2E8F0] bg-gradient-to-br from-white via-[#F7F9FF] to-[#EEF4FF] p-6 sm:p-7 shadow-sm">
        <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-[#6D5DFB]/10 blur-2xl" />
        <div className="relative flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-[#E2E8F0] text-xs font-semibold text-[#4F46E5] shadow-sm">
              ✨ Official Citizen & Digital Services Hub
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F172A] mt-3">All Services</h1>
            <p className="text-[#64748B] text-sm mt-1 max-w-xl">Official paperless PAN card issuance, instant vehicle prints, citizen document downloads, and live tracking.</p>
          </div>
          <div className="grid grid-cols-3 gap-2 min-w-[290px]">
            {[
              ["24/7", "Digital Access", "bg-blue-50 text-blue-700"],
              ["UTIITSL", "PSA Channel", "bg-emerald-50 text-emerald-700"],
              ["Fast", "e-KYC & Status", "bg-violet-50 text-violet-700"],
            ].map(([v, l, c]) => (
              <div key={l} className={`rounded-2xl p-3 ${c}`}>
                <p className="font-bold text-sm">{v}</p><p className="text-[10px] mt-0.5 opacity-80">{l}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* VLE Agency Banner */}
      {vleProfile?.hasVle ? (
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-violet-950 via-indigo-950 to-slate-900 p-6 text-white shadow-xl border border-violet-700/50">
          <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                  Official UTI PSA Agency Active
                </span>
                <span className="text-[10px] text-violet-300 bg-white/10 px-2.5 py-0.5 rounded-full">
                  via LD Service Zone
                </span>
              </div>
              <div className="flex flex-wrap items-baseline gap-3">
                <h4 className="font-display text-xl font-extrabold text-white">UTIITSL Paperless Agent Portal</h4>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-violet-800/40 border border-violet-500/40">
                  <span className="text-xs text-violet-300">PSA Login ID:</span>
                  <span className="font-mono text-sm font-black text-amber-300 tracking-wide select-all">{vleProfile.vleId}</span>
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(vleProfile.vleId);
                      alert("PSA Login ID copied: " + vleProfile.vleId);
                    }}
                    title="Copy PSA ID"
                    className="ml-1 text-[11px] px-1.5 py-0.5 rounded bg-violet-700/60 hover:bg-violet-600 text-white font-medium"
                  >
                    Copy
                  </button>
                </div>
                {vleProfile.registrationCode && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-900/40 border border-emerald-500/40">
                    <span className="text-xs text-emerald-300">Reg Code:</span>
                    <span className="font-mono text-sm font-black text-emerald-200 tracking-wide select-all">{vleProfile.registrationCode}</span>
                  </div>
                )}
              </div>
              <p className="text-xs text-slate-300 leading-relaxed max-w-2xl">
                🔐 <strong>First Login Instructions:</strong> Log in at UTI PSA portal using your ID <span className="font-mono text-amber-300 font-semibold">{vleProfile.vleId}</span>. Check your email ({vleProfile.user?.email || "registered email"}) for your initial login password sent by UTIITSL.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => setBuyCouponOpen(true)}
                className="px-4 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 active:scale-95 text-white text-xs font-bold transition shadow-lg shadow-violet-600/30 flex items-center gap-2"
              >
                <span>🎟️</span> Buy PAN Coupons
              </button>
              <a
                href={vleProfile.psaLoginUrl || "https://www.psaonline.utiitsl.com/psapanservices/forms/login.html/loginHome"}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 active:scale-95 text-white text-xs font-bold transition shadow-lg shadow-emerald-700/30 flex items-center gap-1.5"
              >
                <span>↗</span> Launch PSA Login Portal
              </a>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-3xl bg-gradient-to-r from-blue-50 via-indigo-50 to-violet-50 border border-blue-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-violet-100 text-violet-700 flex items-center justify-center text-2xl">🏢</div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-widest text-violet-700 bg-violet-100 px-2 py-0.5 rounded-md">Direct Agent ID</span>
                <span className="text-[11px] font-semibold text-slate-500">Issued by LD Service Zone</span>
              </div>
              <p className="font-bold text-sm text-[#0F172A] mt-0.5">Official UTI PSA Partner ID</p>
              <p className="text-[11px] text-[#64748B]">
                Get your official UTI PSA VLE credentials through LD Service Zone to process paperless PAN cards directly.
              </p>
              {requestVleMsg && (
                <p className="text-xs font-semibold text-emerald-700 mt-1">{requestVleMsg}</p>
              )}
            </div>
          </div>
          <button
            onClick={handleRequestVle}
            disabled={requestingVle || vleProfile?.vleRequested}
            className="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:bg-emerald-600 text-white text-xs font-bold transition shadow-md shadow-violet-500/20 whitespace-nowrap"
          >
            {requestingVle ? "Submitting..." : vleProfile?.vleRequested ? "✓ ID Requested (Pending Admin Approval)" : "Request UTI ID Activation →"}
          </button>
        </div>
      )}

      {couponFeedback && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex justify-between items-center">
          <span>{couponFeedback}</span>
          <button onClick={() => setCouponFeedback("")} className="text-emerald-700 font-bold text-sm">×</button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="flex flex-col lg:flex-row gap-3">
        <div className="flex-1 relative">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg">🔍</span>
          <input
            aria-label="Search services"
            placeholder="Search services across Vehicle, Aadhaar, Voter, PAN, Citizen documents..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-11 pr-4 py-3.5 rounded-2xl border border-[#E2E8F0] bg-white text-[#0F172A] text-sm shadow-sm focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-[#1D56D8] placeholder-[#A0AEC0]"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {categories.map(c => {
            const count = categoryCounts[c];
            return (
              <button
                key={c}
                onClick={() => setActiveCategory(c)}
                className={`whitespace-nowrap px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold border transition-all flex items-center gap-2 ${activeCategory === c
                  ? "bg-[#1D56D8] text-white border-[#1D56D8] shadow-md shadow-blue-200"
                  : "bg-white border-[#E2E8F0] text-[#475569] hover:border-blue-300 hover:bg-blue-50/50"
                  }`}
              >
                <span>{c}</span>
                {typeof count === "number" && (
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${activeCategory === c
                      ? "bg-white/20 text-white"
                      : "bg-slate-100 text-slate-500"
                      }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Direct Grid of PAN Services */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="font-display font-bold text-[#0F172A]">Available Services</h2>
            <p className="text-xs text-[#94A3B8]">Select an option to apply, buy coupons, or track status.</p>
          </div>
          <span className="text-xs font-semibold text-[#64748B] bg-[#F8FAFC] px-3 py-1.5 rounded-full border border-[#E2E8F0]">
            {filteredServices.length} Services Available
          </span>
        </div>

        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredServices.map((item: any) => {
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === "SVC-RC-PRINT") {
                    setRcModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-DL-PRINT") {
                    setDlModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-RATION-PRINT") {
                    setRationModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-VEHICLE-CHALLAN") {
                    setChallanModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-ABHA-CARD") {
                    setAbhaModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-VOTER-VERIFY") {
                    setVoterVerifyModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-VOTER-PDF") {
                    setVoterPdfModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-VOTER-MOBILE-LINK") {
                    setVoterLinkModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-VOTER-MANUAL-PDF") {
                    setVoterManualModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-LL-PDF") {
                    setLlModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-LL-PASS-BOT") {
                    setLlPassModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-LL-PASS-MANUAL") {
                    setLlManualModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-CHASSIS-TO-RC") {
                    setChassisModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-RC-TO-MOBILE") {
                    setRcMobileModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-ESHRAM-CARD") {
                    setEshramModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-AADHAAR-PVC") {
                    setPvcModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-AADHAAR-MANUAL") {
                    setAadhaarManualModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-AGRISTACK-FARMER") {
                    setFarmerModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-UDYOG-AADHAAR") {
                    setUdyamModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-NPCI-STATUS") {
                    setNpciModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-GST-DETAILS") {
                    setGstModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-PASSPORT-VERIFY") {
                    setPassportModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-IFSC-DETAILS") {
                    setIfscModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-ELECTRIC-BILL") {
                    setBillModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-PAN-DETAILS") {
                    setPanDetailsModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-GST-TO-PAN") {
                    setGstToPanModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-PAN-TO-GST") {
                    setPanToGstModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-PAN-TO-AADHAAR") {
                    setPanToAadhaarModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-MOBILE-TO-RC") {
                    setMobileToRcModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-PAN-ADDRESS-DETAILS") {
                    setPanAddressModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-PAN-OCR") {
                    setPanOcrModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-PAN-PRINT-V2") {
                    setPanPrintModalOpen(true);
                    return;
                  }
                  if (item.id === "PAN-FIND") {
                    setPanFindModalOpen(true);
                    return;
                  }
                  if (item.id === "PAN-UTI") {
                    setUtiModalOpen(true);
                    return;
                  }
                  if (item.id === "PAN-UTI-COUPON") {
                    setBuyCouponOpen(true);
                    return;
                  }
                  if (item.id === "PAN-UTI-STATUS") {
                    setUtiStatusOpen(true);
                    return;
                  }
                  if (item.id === "PAN-NSDL-STATUS") {
                    setNsdlStatusOpen(true);
                    return;
                  }
                  if (item.id === "PAN-NSDL") {
                    setNsdlModalOpen(true);
                    return;
                  }
                  if (item.isDynamicApinice || item.routePath) {
                    setSelectedDynamicService(item);
                    setDynamicForm({});
                    setDynamicFile(null);
                    setDynamicFileBase64("");
                    setDynamicError("");
                    setDynamicResult(null);
                    setDynamicModalOpen(true);
                    return;
                  }
                  openApplication({ ...item, category: item.category || "PAN" });
                }}
                className="group rounded-3xl border border-[#E2E8F0] bg-white p-5 text-left hover:border-violet-300 hover:shadow-xl hover:-translate-y-1 transition-all"
              >
                <div className="flex items-start justify-between">
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shadow-inner" style={{ backgroundColor: (item.color || "#4F46E5") + "20" }}>
                    {item.icon}
                  </div>
                  <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${item.badge === "VEHICLE PRINT"
                    ? "bg-cyan-50 text-cyan-700 border border-cyan-200"
                    : item.badge === "TRAFFIC CHALLAN"
                      ? "bg-amber-50 text-amber-700 border border-amber-200"
                      : item.badge === "CITIZEN PRINT"
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : item.badge === "HEALTH CARD"
                          ? "bg-teal-50 text-teal-700 border border-teal-200"
                          : item.badge === "VOTER VERIFY"
                            ? "bg-indigo-50 text-indigo-700 border border-indigo-200"
                            : item.badge === "VOTER PDF"
                              ? "bg-purple-50 text-purple-700 border border-purple-200"
                              : item.badge === "VOTER LINK"
                                ? "bg-pink-50 text-pink-700 border border-pink-200"
                                : item.badge === "LL PDF"
                                  ? "bg-sky-50 text-sky-700 border border-sky-200"
                                  : item.badge === "CHASSIS SEARCH"
                                    ? "bg-orange-50 text-orange-700 border border-orange-200"
                                    : item.badge === "RC MOBILE"
                                      ? "bg-blue-50 text-blue-700 border border-blue-200"
                                      : item.badge === "ESHRAM CARD"
                                        ? "bg-orange-50 text-orange-700 border border-orange-200"
                                        : item.badge === "AADHAAR PVC"
                                          ? "bg-sky-50 text-sky-700 border border-sky-200"
                                          : item.badge === "FARMER PDF"
                                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                            : item.badge === "MSME / UDYAM"
                                              ? "bg-amber-50 text-amber-700 border border-amber-200"
                                              : item.badge === "NPCI / DBT"
                                                ? "bg-blue-50 text-blue-700 border border-blue-200"
                                                : item.badge === "GST VERIFY"
                                                  ? "bg-indigo-50 text-indigo-700 border border-indigo-200"
                                                  : item.badge === "PASSPORT VERIFY"
                                                    ? "bg-teal-50 text-teal-700 border border-teal-200"
                                                    : item.badge === "IFSC LOOKUP"
                                                      ? "bg-blue-50 text-blue-700 border border-blue-200"
                                                      : item.badge === "ELECTRIC BILL"
                                                        ? "bg-amber-50 text-amber-700 border border-amber-200"
                                                        : item.badge === "PAN VERIFY"
                                                          ? "bg-indigo-50 text-indigo-700 border border-indigo-200"
                                                          : "bg-violet-50 text-violet-700"
                    }`}>
                    {item.badge || "PAN SERVICE"}
                  </span>
                </div>
                <h4 className="font-bold text-[#0F172A] mt-4">{item.name}</h4>
                <p className="text-xs text-[#64748B] mt-1">⏱ {item.processingTime}</p>
                <p className="text-[11px] text-slate-500 mt-1 line-clamp-1">{item.description}</p>
                <div className="mt-4 rounded-xl bg-[#F8FAFC] border border-[#EEF2F7] p-3 flex justify-between items-center">
                  <span className="text-[11px] text-[#64748B]">Service Fee</span>
                  <span className="font-bold text-sm text-[#0F172A]">
                    {item.customerPrice === 0 ? "Free" : `₹${Number(item.customerPrice).toFixed(2)}`}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5 mt-4">
                  {item.documents?.map((d: string) => (
                    <span key={d} className="text-[9px] px-2 py-1 rounded-full bg-[#F1F4F9] text-[#475569]">{d}</span>
                  ))}
                </div>
                <div className="mt-4 text-sm font-bold text-[#4F46E5] group-hover:translate-x-1 transition-transform flex items-center gap-1">
                  <span>Open {item.name}</span>
                  <span>→</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          ["🏛️", "Authorized Channel", "Direct UTIITSL & NSDL paperless portal access", "bg-emerald-50"],
          ["⚡", "Fast Processing", "Instant biometric & OTP verification", "bg-amber-50"],
          ["🛡️", "Secure & Safe", "Protected government application workflow", "bg-blue-50"],
          ["🎧", "24/7 Support", "Help your customers with confidence", "bg-violet-50"],
        ].map(([i, t, d, bg]) => (
          <div key={t} className={`rounded-2xl border border-[#E2E8F0] ${bg} p-4`}>
            <div className="text-2xl">{i}</div>
            <p className="font-bold text-sm text-[#0F172A] mt-2">{t}</p>
            <p className="text-[11px] text-[#64748B] mt-1">{d}</p>
          </div>
        ))}
      </section>

      {/* Buy Coupons Modal */}
      {buyCouponOpen && (
        <div className="fixed inset-0 z-50 bg-[#07111F]/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-base text-[#0F172A]">Buy UTI/NSDL PAN Coupons</h3>
                <p className="text-[11px] text-slate-400">Deducted directly from your LD Wallet balance</p>
              </div>
              <button onClick={() => setBuyCouponOpen(false)} className="text-slate-400 hover:text-slate-600 text-xl font-bold">×</button>
            </div>

            <div className="space-y-3 text-xs">
              <label className="block">
                <span className="font-semibold text-slate-700 mb-1 block">Coupon Type</span>
                <select
                  value={buyType}
                  onChange={(e) => setBuyType(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:border-violet-500 bg-white"
                >
                  <option value="1">Physical PAN Card Coupon (₹107)</option>
                  <option value="2">Electronic e-PAN Coupon (₹72)</option>
                </select>
              </label>

              <label className="block">
                <span className="font-semibold text-slate-700 mb-1 block">Quantity</span>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={buyQty}
                  onChange={(e) => setBuyQty(Math.max(1, parseInt(e.target.value, 10) || 1))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:border-violet-500"
                />
              </label>

              <div className="rounded-2xl bg-violet-50 border border-violet-100 p-3 space-y-1">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-violet-700 font-medium">Total Cost:</span>
                  <span className="font-mono font-bold text-violet-900 text-sm">
                    ₹{(buyQty * (buyType === "2" ? 72 : 107)).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between items-center text-[11px] text-violet-600 pt-1 border-t border-violet-200/50">
                  <span>Available Wallet Balance:</span>
                  <span className="font-mono font-bold">₹{Number(wallet?.balance || 0).toFixed(2)}</span>
                </div>
              </div>
            </div>

            <button
              onClick={handleBuyCoupons}
              disabled={buyingCoupon || (Number(wallet?.balance || 0) < (buyQty * (buyType === "2" ? 72 : 107)))}
              className="w-full py-3 bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs rounded-xl transition shadow-md shadow-violet-500/20 disabled:opacity-50"
            >
              {buyingCoupon ? "Processing Allocation..." : Number(wallet?.balance || 0) < (buyQty * (buyType === "2" ? 72 : 107)) ? "Insufficient Wallet Balance" : "Confirm & Pay from Wallet"}
            </button>
          </div>
        </div>
      )}

      {/* UTI PAN Hub Modal */}
      {utiModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#07111F]/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setUtiModalOpen(false)}>
          <div className="bg-white rounded-3xl w-full max-w-lg p-6 shadow-2xl space-y-5" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-violet-100 text-violet-700 flex items-center justify-center text-xl">🏢</div>
                <div>
                  <h3 className="font-bold text-base text-[#0F172A]">UTI PSA Paperless PAN Hub</h3>
                  <p className="text-[11px] text-slate-400">Official Government Channel via LD Service Zone</p>
                </div>
              </div>
              <button onClick={() => setUtiModalOpen(false)} className="text-slate-400 hover:text-slate-600 text-xl font-bold">×</button>
            </div>

            {vleProfile?.hasVle ? (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-gradient-to-br from-violet-900 to-indigo-950 text-white space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-400">Official Agent Active</span>
                    <span className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-white/10 font-bold text-violet-200">
                      ID: {vleProfile.vleId}
                    </span>
                  </div>
                  <p className="text-sm font-extrabold">UTIITSL PSA Authorized VLE</p>
                  <p className="text-xs text-slate-300">
                    Available Coupons: <span className="font-mono font-bold text-emerald-300">{vleProfile.vleStatus?.couponsAvailable ?? "Active"}</span>
                  </p>
                  <p className="text-[10px] text-violet-300">Credential issued & backed by LD Service Zone</p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => {
                      setUtiModalOpen(false);
                      setBuyCouponOpen(true);
                    }}
                    className="p-3.5 rounded-2xl bg-violet-50 hover:bg-violet-100 border border-violet-200 text-left space-y-1 transition"
                  >
                    <span className="text-lg">🎟️</span>
                    <p className="font-bold text-xs text-violet-900">Buy UTI Coupons</p>
                    <p className="text-[10px] text-violet-700">Add coupons to your UTI ID</p>
                  </button>

                  <a
                    href="https://www.psaonline.utiitsl.com/psaonline/"
                    target="_blank"
                    rel="noreferrer"
                    className="p-3.5 rounded-2xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-left space-y-1 transition"
                  >
                    <span className="text-lg">↗</span>
                    <p className="font-bold text-xs text-indigo-900">Launch UTI Portal</p>
                    <p className="text-[10px] text-indigo-700">Login to PSAonline</p>
                  </a>
                </div>

                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
                  <p className="font-bold text-slate-800">Need a password reset for your UTI PSA portal?</p>
                  <p className="text-[11px]">Contact your LD Service Zone distributor support or ask admin to reset your credentials instantly.</p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-gradient-to-br from-violet-50 via-indigo-50 to-blue-50 border border-violet-200 space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-violet-700 bg-white px-2 py-0.5 rounded-md border border-violet-200">
                    ID Via LD Service Zone
                  </span>
                  <h4 className="font-bold text-sm text-[#0F172A]">Get Your Official UTI PSA ID Through Us</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    LD Service Zone is an authorized distributor providing direct government UTIITSL VLE Agent IDs.
                    With your ID, you can issue paperless biometric thumbprint & Aadhaar OTP PAN cards in minutes!
                  </p>
                </div>

                {requestVleMsg && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
                    {requestVleMsg}
                  </div>
                )}

                <button
                  onClick={handleRequestVle}
                  disabled={requestingVle || vleProfile?.vleRequested}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 disabled:from-emerald-600 disabled:to-emerald-700 text-white font-bold text-xs transition shadow-lg shadow-violet-500/20"
                >
                  {requestingVle
                    ? "Submitting to LD Service Zone..."
                    : vleProfile?.vleRequested
                      ? "✓ UTI ID Requested — Admin is Activating"
                      : "Request Official UTI PSA ID Now →"}
                </button>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs text-slate-500">Need to apply for a customer right now?</span>
                  <button
                    onClick={() => {
                      setUtiModalOpen(false);
                      const s = services.find(x => x.id === "PAN-NEW") || { id: "PAN-NEW", name: "New PAN Card", customerPrice: 107, commission: 0, documents: ["Aadhaar", "DOB Proof", "Photograph"] };
                      openApplication({ ...s, category: "PAN" });
                    }}
                    className="text-xs font-bold text-violet-700 hover:underline"
                  >
                    Use Assisted Form 49A →
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* UTI PAN Status Modal */}
      {utiStatusOpen && (
        <div className="fixed inset-0 z-50 bg-[#07111F]/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setUtiStatusOpen(false)}>
          <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">⏱️</span>
                <div>
                  <h3 className="font-bold text-base text-[#0F172A]">UTI PAN Application Status</h3>
                  <p className="text-[11px] text-slate-400">Track UTIITSL Application / Coupon</p>
                </div>
              </div>
              <button onClick={() => setUtiStatusOpen(false)} className="text-slate-400 hover:text-slate-600 text-xl font-bold">×</button>
            </div>

            <div className="space-y-3 text-xs">
              <label className="block">
                <span className="font-semibold text-slate-700 mb-1 block">Application / Coupon Number *</span>
                <input
                  type="text"
                  value={utiAppNo}
                  onChange={e => setUtiAppNo(e.target.value)}
                  placeholder="e.g. U-A123456789 or Coupon No"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 outline-none focus:border-violet-500 font-mono uppercase"
                />
              </label>

              <label className="block">
                <span className="font-semibold text-slate-700 mb-1 block">Applicant Date of Birth (Optional)</span>
                <input
                  type="date"
                  value={utiDob}
                  onChange={e => setUtiDob(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 outline-none focus:border-violet-500"
                />
              </label>
            </div>

            <div className="p-3 rounded-2xl bg-violet-50 border border-violet-100 text-[11px] text-violet-800">
              ℹ️ Opens the official Government UTIITSL Live PAN Tracking portal in real-time.
            </div>

            <a
              href="https://www.trackpan.utiitsl.com/PANONLINE/trackApp"
              target="_blank"
              rel="noreferrer"
              className="w-full py-3 bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs rounded-xl transition shadow-md shadow-violet-500/20 flex items-center justify-center gap-2 text-center"
            >
              <span>Track Live on Official UTI Portal ↗</span>
            </a>
          </div>
        </div>
      )}

      {/* NSDL PAN Status Modal */}
      {nsdlStatusOpen && (
        <div className="fixed inset-0 z-50 bg-[#07111F]/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setNsdlStatusOpen(false)}>
          <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">🔎</span>
                <div>
                  <h3 className="font-bold text-base text-[#0F172A]">NSDL PAN Application Status</h3>
                  <p className="text-[11px] text-slate-400">Track NSDL TIN 15-Digit Acknowledgement</p>
                </div>
              </div>
              <button onClick={() => setNsdlStatusOpen(false)} className="text-slate-400 hover:text-slate-600 text-xl font-bold">×</button>
            </div>

            <div className="space-y-3 text-xs">
              <label className="block">
                <span className="font-semibold text-slate-700 mb-1 block">15-Digit Acknowledgement Number *</span>
                <input
                  type="text"
                  value={nsdlAckNo}
                  onChange={e => setNsdlAckNo(e.target.value.replace(/\D/g, "").slice(0, 15))}
                  placeholder="e.g. 881010101010101"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 outline-none focus:border-blue-500 font-mono text-sm"
                />
              </label>
            </div>

            <div className="p-3 rounded-2xl bg-blue-50 border border-blue-100 text-[11px] text-blue-800">
              ℹ️ Opens the official Protean / NSDL TIN e-Gov Tracking system.
            </div>

            <a
              href="https://tin.tin.nsdl.com/pantan/StatusTrack.html"
              target="_blank"
              rel="noreferrer"
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl transition shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 text-center"
            >
              <span>Track Live on Official NSDL TIN Portal ↗</span>
            </a>
          </div>
        </div>
      )}

      {/* NSDL (Protean) PAN Portal Modal */}
      {nsdlModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#07111F]/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setNsdlModalOpen(false)}>
          <div className="bg-white rounded-3xl w-full max-w-lg p-6 shadow-2xl space-y-5" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center text-xl">📑</div>
                <div>
                  <h3 className="font-bold text-base text-[#0F172A]">NSDL (Protean) eKYC PAN Portal</h3>
                  <p className="text-[11px] text-slate-400">Fast Paperless Biometric & OTP PAN Application</p>
                </div>
              </div>
              <button onClick={() => setNsdlModalOpen(false)} className="text-slate-400 hover:text-slate-600 text-xl font-bold">×</button>
            </div>

            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-900 via-indigo-900 to-slate-900 text-white space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-blue-300">Protean Official Portal</span>
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-white/10 font-bold text-emerald-300">Fast 2-Hour e-PAN</span>
                </div>
                <h4 className="text-sm font-extrabold">Instant Paperless Biometric PAN Application</h4>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Retailers submit applications directly on the official Protean / NSDL portal using customer Aadhaar biometric thumbprint or mobile OTP. No physical paper sending required!
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-2">
                <p className="font-bold text-slate-900">How to process on NSDL portal:</p>
                <ol className="list-decimal pl-4 space-y-1 text-[11px] text-slate-600">
                  <li>Launch the official Protean / NSDL Online Services portal.</li>
                  <li>Select Application Type: <strong>New PAN - Indian Citizen (Form 49A)</strong>.</li>
                  <li>Select <strong>Paperless e-KYC & e-Sign</strong> (Scan thumbprint on biometric device).</li>
                  <li>e-PAN is generated and emailed within 2 hours; physical card is mailed to customer address.</li>
                </ol>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <a
                  href="https://onlineservices.nsdl.com/paam/endUserRegisterContact.html"
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl transition shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 text-center"
                >
                  <span>Launch Official NSDL Portal ↗</span>
                </a>
                <button
                  onClick={() => {
                    setNsdlModalOpen(false);
                    setNsdlStatusOpen(true);
                  }}
                  className="px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition"
                >
                  Track Application Status →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedService && (
        <div className="fixed inset-0 bg-[#07111F]/70 backdrop-blur-sm z-50 flex items-center justify-end" onClick={() => setSelectedService(null)}>
          <div className="bg-[#F8FAFC] w-full max-w-xl h-full overflow-y-auto shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-[#E2E8F0] p-5 sm:p-6 flex items-start justify-between">
              <div><div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold uppercase">{selectedService.category || "SERVICE"}</div><h3 className="font-display font-extrabold text-[#0F172A] text-xl mt-2">{selectedService.name}</h3><div className="flex gap-2 mt-2"><span className="text-xs px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-semibold">Government Processing Fee: ₹{selectedService.customerPrice}</span></div></div>
              <button onClick={() => setSelectedService(null)} className="w-10 h-10 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[#64748B] hover:text-[#0F172A] text-xl">×</button>
            </div>

            <div className="p-5 sm:p-6 space-y-5">
              <div className="grid grid-cols-5 gap-1.5">
                {["Details", "Documents", "Review", "Payment", "Submit"].map((st, i) => <div key={st} className="text-center"><div className={`mx-auto w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${i === 0 ? "bg-gradient-to-br from-[#1D56D8] to-[#6D5DFB] text-white shadow-md" : "bg-white border border-[#E2E8F0] text-[#94A3B8]"}`}>{i + 1}</div><p className={`text-[9px] mt-1.5 ${i === 0 ? "font-bold text-[#1D56D8]" : "text-[#94A3B8]"}`}>{st}</p></div>)}
              </div>

              <div className="rounded-3xl bg-gradient-to-r from-violet-50 to-blue-50 border border-violet-100 p-4 flex gap-3">
                <div className="w-11 h-11 shrink-0 rounded-2xl bg-white flex items-center justify-center text-2xl shadow-sm">{selectedService.id?.startsWith("PAN-") ? "🪪" : iconFor(selectedService.category)}</div>
                <div><p className="font-bold text-[#0F172A]">Start your {selectedService.name}</p><p className="text-xs text-[#64748B] mt-1">Enter applicant details below. Your application will be saved to the project backend.</p></div>
              </div>

              <section className="rounded-3xl bg-white border border-[#E2E8F0] p-5 shadow-sm">
                <div className="flex items-center gap-2 mb-4"><span className="w-8 h-8 rounded-xl bg-blue-50 flex items-center justify-center">👤</span><div><h4 className="font-bold text-[#0F172A]">Applicant Details</h4><p className="text-[10px] text-[#94A3B8]">Customer information</p></div></div>
                <div className="grid sm:grid-cols-2 gap-3">
                  {fieldDefs.map(f => {
                    const key = f;
                    const type = f === "Email Address" ? "email" : f === "Date of Birth" ? "date" : f.includes("Number") || f === "Mobile Number" ? "tel" : "text";
                    return <label key={f} className="block"><span className="block text-[11px] font-semibold text-[#64748B] mb-1.5">{f}</span><input type={type} value={form[key] || ""} onChange={e => setForm(prev => ({ ...prev, [key]: e.target.value }))} placeholder={`Enter ${f.toLowerCase()}`} className="w-full px-3.5 py-3 rounded-2xl border border-[#E2E8F0] bg-[#FCFDFE] text-sm text-[#0F172A] outline-none focus:border-[#1D56D8] focus:ring-4 focus:ring-blue-50 transition-all" /></label>;
                  })}
                </div>
              </section>

              <section className="rounded-3xl bg-white border border-[#E2E8F0] p-5 shadow-sm">
                <div className="flex items-center gap-2 mb-4"><span className="w-8 h-8 rounded-xl bg-violet-50 flex items-center justify-center">📎</span><div><h4 className="font-bold text-[#0F172A]">Required Documents</h4><p className="text-[10px] text-[#94A3B8]">Attach files for the application</p></div></div>
                <div className="space-y-2.5">
                  {selectedService.documents.map((d: string) => (
                    <button key={d} type="button" onClick={() => fileRefs.current[d]?.click()} className="w-full flex items-center justify-between gap-3 p-3 rounded-2xl border border-dashed border-[#D8E0EA] bg-[#FCFDFE] hover:bg-blue-50/40 hover:border-blue-300 transition-all text-left">
                      <div className="flex items-center gap-3"><span className={`w-10 h-10 rounded-xl flex items-center justify-center ${files[d] ? "bg-emerald-50" : "bg-slate-100"}`}>{files[d] ? "✓" : "📄"}</span><div><p className="text-sm font-semibold text-[#0F172A]">{d}</p><p className="text-[10px] text-[#94A3B8]">{files[d] || "Click to choose a file"}</p></div></div><span className="text-xs font-bold text-[#1D56D8]">{files[d] ? "Change" : "Upload"}</span><input ref={el => { fileRefs.current[d] = el; }} type="file" className="hidden" accept=".jpg,.jpeg,.png,.pdf" onChange={e => { const file = e.target.files?.[0]; if (file) { setFiles(prev => ({ ...prev, [d]: file.name })); setSelectedFiles(prev => ({ ...prev, [d]: file })); } }} />
                    </button>
                  ))}
                </div>
              </section>

              <div className="rounded-2xl border border-blue-100 bg-blue-50/70 p-4 flex gap-3"><span className="text-lg">🛡️</span><div><p className="text-xs font-bold text-blue-900">Important</p><p className="text-[10px] text-blue-700 mt-1">Use valid customer details and clear documents. Your application is stored by the backend and visible to authorized admin users.</p></div></div>

              {selectedService.customerPrice > 0 && (
                <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
                  <span className="font-semibold text-slate-700">LD Wallet Balance:</span>
                  <span className="font-mono font-bold text-slate-900">
                    ₹{Number(wallet?.balance || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </span>
                </div>
              )}

              {submitMessage && <div className={`rounded-2xl p-4 text-sm font-semibold ${submitMessage.includes("successfully") ? "bg-emerald-50 text-emerald-700 border border-emerald-100" : "bg-rose-50 text-rose-700 border border-rose-100"}`}>{submitMessage}</div>}

              <button type="button" disabled={submitting} onClick={submitApplication} className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#1D56D8] to-[#6D5DFB] hover:from-[#1849C0] hover:to-[#5B4CE0] disabled:opacity-60 text-white font-bold shadow-lg shadow-blue-200 transition-all">
                {submitting ? "Processing…" : selectedService.customerPrice > 0 ? `Pay ₹${selectedService.customerPrice} from Wallet & Submit →` : "Submit Application →"}
              </button>
              <p className="text-center text-[10px] text-[#94A3B8]">🔒 Form data is sent to your local /api/applications backend.</p>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      <VehicleModals
        rcModalOpen={rcModalOpen}
        onCloseRc={() => setRcModalOpen(false)}
        dlModalOpen={dlModalOpen}
        onCloseDl={() => setDlModalOpen(false)}
        challanModalOpen={challanModalOpen}
        onCloseChallan={() => setChallanModalOpen(false)}
        llModalOpen={llModalOpen}
        onCloseLl={() => setLlModalOpen(false)}
        chassisModalOpen={chassisModalOpen}
        onCloseChassis={() => setChassisModalOpen(false)}
        rcMobileModalOpen={rcMobileModalOpen}
        onCloseRcMobile={() => setRcMobileModalOpen(false)}
        walletBalance={Number(wallet?.balance || 0)}
        onBalanceChange={updateBalance}
        onRefreshWallet={refreshWallet}
        getDynamicService={getDynamicService}
      />

      <LlPassBotModal
        open={llPassModalOpen}
        onClose={() => setLlPassModalOpen(false)}
        walletBalance={Number(wallet?.balance || 0)}
        onBalanceChange={updateBalance}
        onRefreshWallet={refreshWallet}
        getDynamicService={getDynamicService}
      />

      <LlManualModal
        open={llManualModalOpen}
        onClose={() => setLlManualModalOpen(false)}
        walletBalance={Number(wallet?.balance || 0)}
        onBalanceChange={updateBalance}
        onRefreshWallet={refreshWallet}
        getDynamicService={getDynamicService}
      />

      <LlPassBotModal
        open={llPassModalOpen}
        onClose={() => setLlPassModalOpen(false)}
        walletBalance={Number(wallet?.balance || 0)}
        onBalanceChange={updateBalance}
        onRefreshWallet={refreshWallet}
        getDynamicService={getDynamicService}
      />

      <LlManualModal
        open={llManualModalOpen}
        onClose={() => setLlManualModalOpen(false)}
        walletBalance={Number(wallet?.balance || 0)}
        onBalanceChange={updateBalance}
        onRefreshWallet={refreshWallet}
        getDynamicService={getDynamicService}
      />

      <AadhaarCitizenModals
        rationModalOpen={rationModalOpen}
        onCloseRation={() => setRationModalOpen(false)}
        abhaModalOpen={abhaModalOpen}
        onCloseAbha={() => setAbhaModalOpen(false)}
        eshramModalOpen={eshramModalOpen}
        onCloseEshram={() => setEshramModalOpen(false)}
        pvcModalOpen={pvcModalOpen}
        onClosePvc={() => setPvcModalOpen(false)}
        farmerModalOpen={farmerModalOpen}
        onCloseFarmer={() => setFarmerModalOpen(false)}
        udyamModalOpen={udyamModalOpen}
        onCloseUdyam={() => setUdyamModalOpen(false)}
        npciModalOpen={npciModalOpen}
        onCloseNpci={() => setNpciModalOpen(false)}
        walletBalance={Number(wallet?.balance || 0)}
        onBalanceChange={updateBalance}
        onRefreshWallet={refreshWallet}
        getDynamicService={getDynamicService}
      />

      <VoterModals
        voterVerifyModalOpen={voterVerifyModalOpen}
        onCloseVoterVerify={() => setVoterVerifyModalOpen(false)}
        voterPdfModalOpen={voterPdfModalOpen}
        onCloseVoterPdf={() => setVoterPdfModalOpen(false)}
        voterLinkModalOpen={voterLinkModalOpen}
        onCloseVoterLink={() => setVoterLinkModalOpen(false)}
        walletBalance={Number(wallet?.balance || 0)}
        onBalanceChange={updateBalance}
        onRefreshWallet={refreshWallet}
        getDynamicService={getDynamicService}
      />



      <VoterManualModal
        open={voterManualModalOpen}
        onClose={() => setVoterManualModalOpen(false)}
        walletBalance={Number(wallet?.balance || 0)}
        onBalanceChange={updateBalance}
        onRefreshWallet={refreshWallet}
        getDynamicService={getDynamicService}
      />

      <LlPassBotModal
        open={llPassModalOpen}
        onClose={() => setLlPassModalOpen(false)}
        walletBalance={Number(wallet?.balance || 0)}
        onBalanceChange={updateBalance}
        onRefreshWallet={refreshWallet}
        getDynamicService={getDynamicService}
      />

      <LlManualModal
        open={llManualModalOpen}
        onClose={() => setLlManualModalOpen(false)}
        walletBalance={Number(wallet?.balance || 0)}
        onBalanceChange={updateBalance}
        onRefreshWallet={refreshWallet}
        getDynamicService={getDynamicService}
      />

      <AadhaarManualModal
        open={aadhaarManualModalOpen}
        onClose={() => setAadhaarManualModalOpen(false)}
        walletBalance={Number(wallet?.balance || 0)}
        onBalanceChange={updateBalance}
        onRefreshWallet={refreshWallet}
        getDynamicService={getDynamicService}
      />

      <LlPassBotModal
        open={llPassModalOpen}
        onClose={() => setLlPassModalOpen(false)}
        walletBalance={Number(wallet?.balance || 0)}
        onBalanceChange={updateBalance}
        onRefreshWallet={refreshWallet}
        getDynamicService={getDynamicService}
      />

      <LlManualModal
        open={llManualModalOpen}
        onClose={() => setLlManualModalOpen(false)}
        walletBalance={Number(wallet?.balance || 0)}
        onBalanceChange={updateBalance}
        onRefreshWallet={refreshWallet}
        getDynamicService={getDynamicService}
      />

      <PanPrintManualModal
        open={panPrintModalOpen}
        onClose={() => setPanPrintModalOpen(false)}
        walletBalance={Number(wallet?.balance || 0)}
        onBalanceChange={updateBalance}
        onRefreshWallet={refreshWallet}
        getDynamicService={getDynamicService}
      />



      <LlPassBotModal
        open={llPassModalOpen}
        onClose={() => setLlPassModalOpen(false)}
        walletBalance={Number(wallet?.balance || 0)}
        onBalanceChange={updateBalance}
        onRefreshWallet={refreshWallet}
        getDynamicService={getDynamicService}
      />

      <LlManualModal
        open={llManualModalOpen}
        onClose={() => setLlManualModalOpen(false)}
        walletBalance={Number(wallet?.balance || 0)}
        onBalanceChange={updateBalance}
        onRefreshWallet={refreshWallet}
        getDynamicService={getDynamicService}
      />

      <PanGstUtilityModals
        gstModalOpen={gstModalOpen}
        onCloseGst={() => setGstModalOpen(false)}
        passportModalOpen={passportModalOpen}
        onClosePassport={() => setPassportModalOpen(false)}
        ifscModalOpen={ifscModalOpen}
        onCloseIfsc={() => setIfscModalOpen(false)}
        billModalOpen={billModalOpen}
        onCloseBill={() => setBillModalOpen(false)}
        panFindModalOpen={panFindModalOpen}
        onClosePanFind={() => setPanFindModalOpen(false)}
        panDetailsModalOpen={panDetailsModalOpen}
        onClosePanDetails={() => setPanDetailsModalOpen(false)}
        gstToPanModalOpen={gstToPanModalOpen}
        onCloseGstToPan={() => setGstToPanModalOpen(false)}
        panToGstModalOpen={panToGstModalOpen}
        onClosePanToGst={() => setPanToGstModalOpen(false)}
        panToAadhaarModalOpen={panToAadhaarModalOpen}
        onClosePanToAadhaar={() => setPanToAadhaarModalOpen(false)}
        mobileToRcModalOpen={mobileToRcModalOpen}
        onCloseMobileToRc={() => setMobileToRcModalOpen(false)}
        panAddressModalOpen={panAddressModalOpen}
        onClosePanAddress={() => setPanAddressModalOpen(false)}
        panOcrModalOpen={panOcrModalOpen}
        onClosePanOcr={() => setPanOcrModalOpen(false)}
        walletBalance={Number(wallet?.balance || 0)}
        onBalanceChange={updateBalance}
        onRefreshWallet={refreshWallet}
        getDynamicService={getDynamicService}
      />

      {/* Universal Dynamic APINice Service Modal */}
      {dynamicModalOpen && selectedDynamicService && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-100 overflow-hidden my-auto max-h-[92vh] flex flex-col">
            {/* Header */}
            <div className="p-5 sm:p-6 border-b border-slate-100 flex items-start justify-between bg-gradient-to-r from-slate-50 via-white to-blue-50/40">
              <div className="flex items-center gap-3.5">
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shadow-sm"
                  style={{ backgroundColor: (selectedDynamicService.color || "#4F46E5") + "20" }}
                >
                  {selectedDynamicService.icon || "📄"}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 uppercase tracking-wide">
                      {selectedDynamicService.badge || "LIVE API"}
                    </span>
                    <span className="text-xs text-slate-400 font-medium">
                      {selectedDynamicService.category}
                    </span>
                  </div>
                  <h3 className="font-display font-extrabold text-lg text-slate-900 mt-0.5">
                    {selectedDynamicService.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {selectedDynamicService.description}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setDynamicModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition"
              >
                <X size={16} />
              </button>
            </div>

            {/* Service Pricing & Wallet Bar */}
            <div className="px-6 py-3 bg-slate-50 border-b border-slate-100 flex flex-wrap items-center justify-between text-xs gap-2">
              <div className="flex items-center gap-3">
                <span className="text-slate-600 font-medium">
                  Service Fee:{" "}
                  <strong className="text-slate-900 text-sm">
                    ₹{getDynamicService(selectedDynamicService.id, selectedDynamicService.defaultPrice).price.toFixed(2)}
                  </strong>
                </span>
                <span className="text-slate-300">|</span>
                <span className="text-emerald-700 font-medium bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                  ⚡ Instant Electronic Delivery
                </span>
              </div>
              <div className="text-slate-500">
                Wallet Balance:{" "}
                <strong
                  className={
                    Number(wallet?.balance || 0) <
                      getDynamicService(selectedDynamicService.id, selectedDynamicService.defaultPrice).price
                      ? "text-rose-600 font-bold"
                      : "text-slate-900 font-semibold"
                  }
                >
                  ₹{Number(wallet?.balance || 0).toFixed(2)}
                </strong>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-5 flex-1">
              {dynamicError && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2 font-medium">
                  <AlertCircle size={16} className="shrink-0" />
                  <span>{dynamicError}</span>
                </div>
              )}

              {/* SUCCESS RESULT VIEW */}
              {dynamicResult ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2.5">
                    <CheckCircle2 size={18} className="text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-sm">Service Request Processed Successfully!</p>
                      <p className="text-[11px] text-emerald-700 mt-0.5">
                        Transaction Ref: <span className="font-mono font-bold">{dynamicResult.ledgerId || dynamicResult.transactionId || "N/A"}</span> · Debited: ₹{(dynamicResult.debited || getDynamicService(selectedDynamicService.id, selectedDynamicService.defaultPrice).price).toFixed(2)}
                      </p>
                    </div>
                  </div>

                  {/* If PDF Output */}
                  {(dynamicResult.pdf || dynamicResult.pdfBase64 || dynamicResult.pdfUrl) && (
                    <div className="p-5 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 space-y-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center text-xl shadow-md">
                          📄
                        </div>
                        <div>
                          <h4 className="font-bold text-sm text-slate-900">
                            {selectedDynamicService.name} Document
                          </h4>
                          <p className="text-xs text-slate-500">
                            Official digital format PDF document ready for printing or download.
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2.5 pt-2">
                        <button
                          onClick={() => {
                            if (dynamicResult.pdfBase64 || dynamicResult.pdf) {
                              downloadBase64Pdf(
                                dynamicResult.pdfBase64 || dynamicResult.pdf,
                                `${selectedDynamicService.name.replace(/\s+/g, "_")}.pdf`
                              );
                            } else if (dynamicResult.pdfUrl) {
                              window.open(dynamicResult.pdfUrl, "_blank");
                            }
                          }}
                          className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
                        >
                          <Download size={14} />
                          <span>Download PDF Document</span>
                        </button>
                        <button
                          onClick={() => {
                            if (dynamicResult.pdfBase64 || dynamicResult.pdf) {
                              openBase64Pdf(dynamicResult.pdfBase64 || dynamicResult.pdf);
                            } else if (dynamicResult.pdfUrl) {
                              window.open(dynamicResult.pdfUrl, "_blank");
                            }
                          }}
                          className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold transition flex items-center gap-1.5"
                        >
                          <ExternalLink size={14} />
                          <span>Open in New Tab</span>
                        </button>
                        <button
                          onClick={() => printCustomerReceiptSlip(selectedDynamicService, dynamicForm, dynamicResult)}
                          className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
                        >
                          <Printer size={14} />
                          <span>Print Customer Slip</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* If Data Details Output */}
                  {dynamicResult.data && (
                    <div className="rounded-2xl border border-slate-200 overflow-hidden text-xs">
                      <div className="bg-slate-100 px-4 py-2.5 font-bold text-slate-700 border-b border-slate-200 flex justify-between items-center">
                        <span>Verified Result Information</span>
                        <button
                          onClick={() => printCustomerReceiptSlip(selectedDynamicService, dynamicForm, dynamicResult)}
                          className="px-3 py-1 bg-white hover:bg-slate-50 text-slate-700 rounded-lg border border-slate-300 font-semibold text-[11px] flex items-center gap-1"
                        >
                          <Printer size={12} />
                          <span>Print Slip</span>
                        </button>
                      </div>
                      <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                        {renderDynamicResultFields(dynamicResult.data)}
                      </div>
                    </div>
                  )}

                  <div className="pt-2 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setDynamicResult(null);
                        setDynamicForm({});
                        setDynamicFile(null);
                        setDynamicFileBase64("");
                      }}
                      className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold"
                    >
                      Process Another Enquiry
                    </button>
                    <button
                      type="button"
                      onClick={() => setDynamicModalOpen(false)}
                      className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
                    >
                      Done / Close
                    </button>
                  </div>
                </div>
              ) : (
                /* INPUT FORM VIEW */
                <form onSubmit={handleDynamicSubmit} className="space-y-4">
                  {selectedDynamicService.params?.map((paramName: string) => {
                    const cfg = PARAM_CONFIG[paramName] || {
                      label: paramName.replace(/([A-Z])/g, " $1").replace(/_/g, " "),
                      placeholder: `Enter ${paramName}`,
                    };

                    if (cfg.type === "file") {
                      return (
                        <div key={paramName} className="space-y-1.5">
                          <label className="text-xs font-bold text-slate-700">
                            {cfg.label} <span className="text-rose-500">*</span>
                          </label>
                          <div className="border-2 border-dashed border-slate-200 hover:border-blue-400 rounded-2xl p-4 text-center cursor-pointer transition bg-slate-50/50">
                            <input
                              type="file"
                              accept="image/*,.pdf"
                              id={`dynamic-file-${paramName}`}
                              className="hidden"
                              onChange={handleDynamicFileUpload}
                            />
                            <label
                              htmlFor={`dynamic-file-${paramName}`}
                              className="cursor-pointer flex flex-col items-center justify-center gap-2"
                            >
                              <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
                                <Upload size={18} />
                              </div>
                              {dynamicFile ? (
                                <div>
                                  <p className="text-xs font-bold text-slate-900">{dynamicFile.name}</p>
                                  <p className="text-[11px] text-slate-400">
                                    {(dynamicFile.size / 1024).toFixed(1)} KB · Click to change
                                  </p>
                                </div>
                              ) : (
                                <div>
                                  <p className="text-xs font-bold text-slate-700">
                                    Click or drag image to upload
                                  </p>
                                  <p className="text-[11px] text-slate-400">
                                    JPG, PNG, or PDF under 5MB
                                  </p>
                                </div>
                              )}
                            </label>
                          </div>
                        </div>
                      );
                    }

                    if (cfg.options) {
                      return (
                        <div key={paramName} className="space-y-1.5">
                          <label className="text-xs font-bold text-slate-700">
                            {cfg.label} <span className="text-rose-500">*</span>
                          </label>
                          <select
                            value={dynamicForm[paramName] || cfg.options[0]?.value || ""}
                            onChange={(e) =>
                              setDynamicForm((prev) => ({ ...prev, [paramName]: e.target.value }))
                            }
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            {cfg.options.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      );
                    }

                    return (
                      <div key={paramName} className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700">
                          {cfg.label} <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type={cfg.type || "text"}
                          placeholder={cfg.placeholder}
                          value={dynamicForm[paramName] || ""}
                          maxLength={
                            cfg.type === "tel" && (paramName.toLowerCase().includes("aadhaar") || paramName.toLowerCase().includes("uid"))
                              ? 12
                              : cfg.type === "tel" && paramName.toLowerCase().includes("mobile")
                                ? 10
                                : cfg.type === "tel" && paramName.toLowerCase().includes("pin")
                                  ? 6
                                  : undefined
                          }
                          style={
                            !cfg.type || cfg.type === "text"
                              ? { textTransform: "uppercase" }
                              : undefined
                          }
                          onChange={(e) => {
                            const val =
                              !cfg.type || cfg.type === "text"
                                ? e.target.value.toUpperCase()
                                : e.target.value;
                            setDynamicForm((prev) => ({ ...prev, [paramName]: val }));
                          }}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder-slate-400"
                        />
                      </div>
                    );
                  })}

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={
                        dynamicLoading ||
                        Number(wallet?.balance || 0) <
                        getDynamicService(selectedDynamicService.id, selectedDynamicService.defaultPrice).price
                      }
                      className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-blue-500/20 transition flex items-center justify-center gap-2"
                    >
                      {dynamicLoading ? (
                        <>
                          <RefreshCw size={16} className="animate-spin" />
                          <span>Processing Enquiry with Provider API...</span>
                        </>
                      ) : (
                        <>
                          <Search size={16} />
                          <span>
                            Pay ₹
                            {getDynamicService(
                              selectedDynamicService.id,
                              selectedDynamicService.defaultPrice
                            ).price.toFixed(2)}{" "}
                            & Execute {selectedDynamicService.name}
                          </span>
                        </>
                      )}
                    </button>
                    {Number(wallet?.balance || 0) <
                      getDynamicService(selectedDynamicService.id, selectedDynamicService.defaultPrice).price && (
                        <p className="text-[11px] text-rose-600 font-semibold text-center mt-2">
                          Insufficient wallet balance. Please top up your wallet in the Wallet page.
                        </p>
                      )}
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
