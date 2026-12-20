import { useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileCheck,
  Printer,
  RefreshCw,
  Search,
  Upload,
  X,
} from "lucide-react";
import { api } from "@/shared/api/client";
import { downloadBase64Pdf, escapeHtml, openBase64Pdf, PARAM_CONFIG } from "../catalogData";

interface DynamicServiceModalProps {
  open: boolean;
  selectedService: any;
  onClose: () => void;
  walletBalance: number;
  onBalanceChange: (balance: number) => void;
  onRefreshWallet: () => void;
  getDynamicService: (id: string, fallbackPrice: number) => { price: number; status?: string };
}

export default function DynamicServiceModal({
  open,
  selectedService,
  onClose,
  walletBalance,
  onBalanceChange,
  onRefreshWallet,
  getDynamicService,
}: DynamicServiceModalProps) {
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
    if (!selectedService) return;
    const dyn = getDynamicService(selectedService.id, selectedService.defaultPrice);
    if (dyn.status === "disabled") {
      setDynamicError("This service is temporarily disabled by admin.");
      return;
    }
    if (walletBalance < dyn.price) {
      setDynamicError(
        `Insufficient wallet balance. Required: ₹${dyn.price.toFixed(2)}, Current: ₹${walletBalance.toFixed(2)}. Please recharge your wallet.`
      );
      return;
    }

    const missing = selectedService.params?.find(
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
      const res = await api<any>(selectedService.routePath, {
        method: "POST",
        body: JSON.stringify(dynamicForm),
      });
      if (res.balance !== undefined) {
        onBalanceChange(res.balance);
      } else {
        onRefreshWallet();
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
    if (open) {
      setDynamicForm({});
      setDynamicFile(null);
      setDynamicFileBase64("");
      setDynamicError("");
      setDynamicResult(null);
    }
  }, [open, selectedService]);

  if (!open || !selectedService) return null;

  return (
    <>
      {/* Universal Dynamic APINice Service Modal */}
      {open && selectedService && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-100 overflow-hidden my-auto max-h-[92vh] flex flex-col">
            {/* Header */}
            <div className="p-5 sm:p-6 border-b border-slate-100 flex items-start justify-between bg-gradient-to-r from-slate-50 via-white to-blue-50/40">
              <div className="flex items-center gap-3.5">
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shadow-sm"
                  style={{ backgroundColor: (selectedService.color || "#4F46E5") + "20" }}
                >
                  {selectedService.icon || "📄"}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 uppercase tracking-wide">
                      {selectedService.badge || "LIVE API"}
                    </span>
                    <span className="text-xs text-slate-400 font-medium">
                      {selectedService.category}
                    </span>
                  </div>
                  <h3 className="font-display font-extrabold text-lg text-slate-900 mt-0.5">
                    {selectedService.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {selectedService.description}
                  </p>
                </div>
              </div>
              <button
                onClick={() => onClose()}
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
                    ₹{getDynamicService(selectedService.id, selectedService.defaultPrice).price.toFixed(2)}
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
                    walletBalance <
                      getDynamicService(selectedService.id, selectedService.defaultPrice).price
                      ? "text-rose-600 font-bold"
                      : "text-slate-900 font-semibold"
                  }
                >
                  ₹{walletBalance.toFixed(2)}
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
                        Transaction Ref: <span className="font-mono font-bold">{dynamicResult.ledgerId || dynamicResult.transactionId || "N/A"}</span> · Debited: ₹{(dynamicResult.debited || getDynamicService(selectedService.id, selectedService.defaultPrice).price).toFixed(2)}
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
                            {selectedService.name} Document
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
                                `${selectedService.name.replace(/\s+/g, "_")}.pdf`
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
                          onClick={() => printCustomerReceiptSlip(selectedService, dynamicForm, dynamicResult)}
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
                          onClick={() => printCustomerReceiptSlip(selectedService, dynamicForm, dynamicResult)}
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
                      onClick={() => onClose()}
                      className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
                    >
                      Done / Close
                    </button>
                  </div>
                </div>
              ) : (
                /* INPUT FORM VIEW */
                <form onSubmit={handleDynamicSubmit} className="space-y-4">
                  {selectedService.params?.map((paramName: string) => {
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
                        walletBalance <
                        getDynamicService(selectedService.id, selectedService.defaultPrice).price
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
                              selectedService.id,
                              selectedService.defaultPrice
                            ).price.toFixed(2)}{" "}
                            & Execute {selectedService.name}
                          </span>
                        </>
                      )}
                    </button>
                    {walletBalance <
                      getDynamicService(selectedService.id, selectedService.defaultPrice).price && (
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

    </>
  );
}
