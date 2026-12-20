import { useState } from "react";
import { AlertCircle, CheckCircle2, Clock, Download, FileCheck, Printer, RefreshCw, X } from "lucide-react";
import { api } from "@/shared/api/client";
import { downloadBase64Pdf, escapeHtml, openBase64Pdf } from "../catalogData";

interface PanPrintManualModalProps {
  open: boolean;
  onClose: () => void;
  walletBalance: number;
  onBalanceChange: (balance: number) => void;
  onRefreshWallet: () => void;
  getDynamicService: (id: string, fallbackPrice: number) => { price: number; status?: string };
}

export default function PanPrintManualModal({
  open,
  onClose,
  walletBalance,
  onBalanceChange,
  onRefreshWallet,
  getDynamicService,
}: PanPrintManualModalProps) {
  // PAN Card Manual Print (v2) modal states
  const [panPrintPanNo, setPanPrintPanNo] = useState("");
  const [panPrintName, setPanPrintName] = useState("");
  const [panPrintFatherName, setPanPrintFatherName] = useState("");
  const [panPrintDob, setPanPrintDob] = useState("");
  const [panPrintGender, setPanPrintGender] = useState("Male");
  const [panPrintType, setPanPrintType] = useState("UTI-NONMINOR");
  const [panPrintPhotoBase64, setPanPrintPhotoBase64] = useState("");
  const [panPrintSigBase64, setPanPrintSigBase64] = useState("");
  const [panPrintLoading, setPanPrintLoading] = useState(false);
  const [panPrintError, setPanPrintError] = useState("");
  const [panPrintResult, setPanPrintResult] = useState<any>(null);


  const handlePanPrintPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setPanPrintError("Photo size must be less than 2MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setPanPrintPhotoBase64(reader.result as string);
      setPanPrintError("");
    };
    reader.readAsDataURL(file);
  };

  const handlePanPrintSigUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setPanPrintError("Signature size must be less than 2MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setPanPrintSigBase64(reader.result as string);
      setPanPrintError("");
    };
    reader.readAsDataURL(file);
  };

  const handlePanPrintSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPan = panPrintPanNo.trim().toUpperCase().replace(/\s+/g, "");
    if (!cleanPan || !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(cleanPan)) {
      setPanPrintError("Please enter valid 10-character PAN number (e.g. ABCDE1234F)");
      return;
    }
    if (!panPrintName.trim()) {
      setPanPrintError("Please enter full name as printed on PAN");
      return;
    }
    if (!panPrintFatherName.trim()) {
      setPanPrintError("Please enter father's name as printed on PAN");
      return;
    }
    if (!panPrintDob.trim()) {
      setPanPrintError("Please select date of birth");
      return;
    }
    if (!panPrintPhotoBase64) {
      setPanPrintError("Please upload applicant photo");
      return;
    }
    const isMinor = panPrintType.includes("MINOR") && !panPrintType.includes("NONMINOR");
    if (!isMinor && !panPrintSigBase64) {
      setPanPrintError("Please upload applicant signature for adult / NONMINOR card");
      return;
    }

    const dynamic = getDynamicService("SVC-PAN-PRINT-V2", 25);
    if (dynamic.status === "disabled") {
      setPanPrintError("This service is temporarily disabled by admin.");
      return;
    }
    if (walletBalance < dynamic.price) {
      setPanPrintError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${walletBalance.toFixed(2)}`);
      return;
    }

    setPanPrintLoading(true);
    setPanPrintError("");
    try {
      const res = await api<any>("/apinice/pan-print-v2", {
        method: "POST",
        body: JSON.stringify({
          pan: cleanPan,
          name: panPrintName.trim().toUpperCase(),
          father_name: panPrintFatherName.trim().toUpperCase(),
          dob: panPrintDob.trim(),
          gender: panPrintGender,
          pan_type: panPrintType,
          photoBase64: panPrintPhotoBase64,
          signatureBase64: panPrintSigBase64,
        }),
      });
      if (res.balance !== undefined) {
        onBalanceChange(res.balance);
      } else {
        onRefreshWallet();
      }
      if (res.pdfUrl || res.pdfBase64 || res.data) {
        setPanPrintResult(res);
      } else {
        setPanPrintError("No PDF generated for this request. Please try again.");
      }
    } catch (err: any) {
      setPanPrintError(err.message || "Failed to generate PAN card high-res print");
    } finally {
      setPanPrintLoading(false);
    }
  };

  const printPanPrintSlip = (res: any) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      alert("Please allow popups to print receipt slip");
      return;
    }
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>PAN Card Print Receipt - ${escapeHtml(panPrintPanNo)}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 24px; color: #1e293b; }
            .header { text-align: center; border-bottom: 2px solid #4338ca; padding-bottom: 12px; margin-bottom: 16px; }
            .meta { display: flex; justify-content: space-between; font-size: 12px; color: #64748b; margin-bottom: 16px; }
            .table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
            .table td { padding: 8px 12px; border: 1px solid #e2e8f0; font-size: 13px; }
            .table td.label { font-weight: bold; background: #eef2ff; width: 40%; color: #3730a3; }
            .footer { text-align: center; font-size: 11px; color: #64748b; margin-top: 24px; border-top: 1px dashed #cbd5e1; padding-top: 12px; }
            @media print { body { padding: 0; } }
          </style>
        </head>
        <body>
          <div class="header">
            <h2 style="margin:0;color:#3730a3;letter-spacing:0.5px;">LD SERVICE ZONE</h2>
            <p style="margin:4px 0 0;font-size:12px;color:#64748b;">Official E-Governance & Digital Citizen Services Center</p>
            <h3 style="margin:8px 0 0;color:#4338ca;">High-Resolution PAN Card Manual Print Receipt</h3>
          </div>
          <div class="meta">
            <div><strong>PAN Number:</strong> <span style="font-weight:bold;font-size:14px;font-family:monospace;color:#4338ca;">${escapeHtml(res.panNumber || panPrintPanNo)}</span></div>
            <div><strong>Date:</strong> ${escapeHtml(new Date().toLocaleString("en-IN"))}</div>
          </div>
          <table class="table">
            <tr><td class="label">Permanent Account Number (PAN)</td><td><strong style="font-size:15px;color:#4338ca;font-family:monospace;">${escapeHtml(res.panNumber || panPrintPanNo)}</strong></td></tr>
            <tr><td class="label">Cardholder Full Name</td><td><strong style="font-size:14px;color:#0f172a;">${escapeHtml(panPrintName)}</strong></td></tr>
            <tr><td class="label">Father's Name</td><td><strong>${escapeHtml(panPrintFatherName)}</strong></td></tr>
            <tr><td class="label">DOB / Gender</td><td>${escapeHtml(panPrintDob)} | ${escapeHtml(panPrintGender)}</td></tr>
            <tr><td class="label">Print Template / Type</td><td>${escapeHtml(panPrintType)}</td></tr>
            <tr><td class="label">Print Status</td><td><strong style="color:#16a34a;">HIGH-RES PDF GENERATED ✓</strong></td></tr>
            <tr><td class="label">Transaction Reference</td><td>${escapeHtml(res.ledgerId || res.transactionId || "N/A")}</td></tr>
          </table>
          <div class="footer">
            Official UTI/NSDL formatted PAN card custom print receipt issued by LD Service Zone.<br/>
            Valid for citizen identity verification, banking KYC, and physical card printing.
          </div>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };


  if (!open) return null;

      {/* MODAL 25: PAN CARD HIGH-RES MANUAL PRINT (V2)                 */}
      return (
        <div className="fixed inset-0 z-50 bg-[#07111F]/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 max-h-[92vh] flex flex-col">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-indigo-50 to-blue-50 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center text-xl">
                  💳
                </div>
                <div>
                  <h3 className="font-display font-extrabold text-slate-900 text-lg">PAN Card High-Res Manual Print</h3>
                  <p className="text-xs text-slate-500">UTI / NSDL High-Resolution Reprint Layout with Signature</p>
                </div>
              </div>
              <button
                onClick={() => {
                  onClose();
                  setPanPrintError("");
                  setPanPrintResult(null);
                }}
                className="w-8 h-8 rounded-full bg-white text-slate-400 hover:text-slate-600 flex items-center justify-center border border-slate-200"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto">
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-100 text-xs">
                <div className="flex items-center gap-2 text-indigo-900">
                  <Clock size={16} className="text-indigo-600" />
                  <span>Instant High-Resolution Print Ready PDF</span>
                </div>
                <span className="font-extrabold text-sm text-indigo-700">
                  Fee: ₹{getDynamicService("SVC-PAN-PRINT-V2", 25).price.toFixed(2)}
                </span>
              </div>

              {panPrintError && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle size={16} className="shrink-0 text-rose-500" />
                  <span>{panPrintError}</span>
                </div>
              )}

              {panPrintResult ? (
                <div className="space-y-4 py-2">
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-center space-y-2">
                    <CheckCircle2 size={32} className="mx-auto text-emerald-600" />
                    <h4 className="font-bold text-sm">PAN Card PDF Generated Successfully!</h4>
                    <p className="text-xs text-emerald-700">
                      High-resolution reprint layout for PAN <strong className="font-mono">{panPrintPanNo.toUpperCase()}</strong> is ready.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        const pdfTarget = panPrintResult.pdfUrl || panPrintResult.pdfBase64 || panPrintResult.pdf || panPrintResult.data?.pdf_url;
                        if (pdfTarget) {
                          if (pdfTarget.startsWith("http")) {
                            window.open(pdfTarget, "_blank");
                          } else {
                            downloadBase64Pdf(pdfTarget, `PAN_${panPrintPanNo.toUpperCase()}.pdf`);
                          }
                        }
                      }}
                      className="py-3 px-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/20 transition"
                    >
                      <Download size={16} />
                      Download PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => printPanPrintSlip(panPrintResult)}
                      className="py-3 px-4 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg transition"
                    >
                      <Printer size={16} />
                      Print Slip
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setPanPrintResult(null);
                      setPanPrintPanNo("");
                      setPanPrintName("");
                      setPanPrintFatherName("");
                      setPanPrintPhotoBase64("");
                      setPanPrintSigBase64("");
                    }}
                    className="w-full py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 font-semibold text-xs transition"
                  >
                    Print Another PAN Card
                  </button>
                </div>
              ) : (
                <form onSubmit={handlePanPrintSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Permanent Account Number (PAN) *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={10}
                      placeholder="e.g. ABCDE1234F"
                      value={panPrintPanNo}
                      onChange={(e) => setPanPrintPanNo(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono text-xs tracking-wider uppercase focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Cardholder Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. RAHUL KUMAR NAYAK"
                        value={panPrintName}
                        onChange={(e) => setPanPrintName(e.target.value.toUpperCase())}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Father's Name *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. BIJAY KUMAR NAYAK"
                        value={panPrintFatherName}
                        onChange={(e) => setPanPrintFatherName(e.target.value.toUpperCase())}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Date of Birth (DOB) *
                      </label>
                      <input
                        type="date"
                        required
                        value={panPrintDob}
                        onChange={(e) => setPanPrintDob(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Gender *
                      </label>
                      <select
                        value={panPrintGender}
                        onChange={(e) => setPanPrintGender(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      PAN Card Layout Template *
                    </label>
                    <select
                      value={panPrintType}
                      onChange={(e) => setPanPrintType(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="UTI-NONMINOR">UTI Layout (Adult - Photo & Signature)</option>
                      <option value="NSDL-NONMINOR">NSDL Layout (Adult - Photo & Signature)</option>
                      <option value="UTI-MINOR">UTI Layout (Minor - Photo Only)</option>
                      <option value="NSDL-MINOR">NSDL Layout (Minor - Photo Only)</option>
                    </select>
                  </div>

                  {/* Photo & Signature Upload */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Applicant Photo * (Max 2MB)
                      </label>
                      <div className="flex items-center gap-3 p-3 rounded-2xl border-2 border-dashed border-indigo-200 bg-indigo-50/50">
                        {panPrintPhotoBase64 ? (
                          <div className="relative">
                            <img
                              src={panPrintPhotoBase64}
                              alt="Photo"
                              className="w-12 h-14 object-cover rounded-lg border border-indigo-400"
                            />
                            <button
                              type="button"
                              onClick={() => setPanPrintPhotoBase64("")}
                              className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] flex items-center justify-center font-bold"
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          <div className="w-12 h-14 rounded-lg bg-indigo-100 flex items-center justify-center text-xs">
                            📷
                          </div>
                        )}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/jpg"
                          onChange={handlePanPrintPhotoUpload}
                          className="text-[11px] text-slate-600 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[11px] file:bg-indigo-600 file:text-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Signature {panPrintType.includes("MINOR") && !panPrintType.includes("NONMINOR") ? "(Optional)" : "* (Adult)"}
                      </label>
                      <div className="flex items-center gap-3 p-3 rounded-2xl border-2 border-dashed border-indigo-200 bg-indigo-50/50">
                        {panPrintSigBase64 ? (
                          <div className="relative">
                            <img
                              src={panPrintSigBase64}
                              alt="Signature"
                              className="w-14 h-10 object-contain rounded-lg border border-indigo-400 bg-white"
                            />
                            <button
                              type="button"
                              onClick={() => setPanPrintSigBase64("")}
                              className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] flex items-center justify-center font-bold"
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          <div className="w-14 h-10 rounded-lg bg-indigo-100 flex items-center justify-center text-xs">
                            ✍️
                          </div>
                        )}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/jpg"
                          onChange={handlePanPrintSigUpload}
                          className="text-[11px] text-slate-600 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[11px] file:bg-indigo-600 file:text-white"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
                    <span className="font-semibold text-slate-600">Your Wallet Balance:</span>
                    <span className="font-mono font-bold text-slate-900">
                      ₹{walletBalance.toFixed(2)}
                    </span>
                  </div>

                  <button
                    type="submit"
                    disabled={panPrintLoading || !panPrintPanNo || !panPrintName || !panPrintPhotoBase64}
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-indigo-500/20 transition flex items-center justify-center gap-2"
                  >
                    {panPrintLoading ? (
                      <>
                        <RefreshCw size={16} className="animate-spin" />
                        <span>Generating High-Resolution PAN PDF...</span>
                      </>
                    ) : (
                      <>
                        <Printer size={16} />
                        <span>
                          Pay ₹{getDynamicService("SVC-PAN-PRINT-V2", 25).price.toFixed(2)} & Generate Print
                        </span>
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
  );
}
