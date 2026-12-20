import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Download, RefreshCw, X } from "lucide-react";
import { api, downloadAuthenticatedFile } from "@/shared/api/client";

const INDIAN_STATES_UT = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat",
  "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh",
  "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab",
  "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh",
  "Uttarakhand", "West Bengal", "Andaman and Nicobar Islands", "Chandigarh", "Delhi",
  "Jammu and Kashmir", "Ladakh", "Puducherry",
];

interface LlManualModalProps {
  open: boolean;
  onClose: () => void;
  walletBalance: number;
  onBalanceChange: (balance: number) => void;
  onRefreshWallet: () => void;
  getDynamicService: (id: string, fallbackPrice: number) => { price: number; status?: string };
}

export default function LlManualModal({
  open,
  onClose,
  walletBalance,
  onBalanceChange,
  onRefreshWallet,
  getDynamicService,
}: LlManualModalProps) {
  const [llManualTab, setLlManualTab] = useState<"new_apply" | "forgot_password">("new_apply");
  const [llManualReapplyId, setLlManualReapplyId] = useState("");
  const [llManualReapplyReason, setLlManualReapplyReason] = useState("");
  const [llManualName, setLlManualName] = useState("");
  const [llManualAppNo, setLlManualAppNo] = useState("");
  const [llManualDob, setLlManualDob] = useState("");
  const [llManualPassword, setLlManualPassword] = useState("");
  const [llManualState, setLlManualState] = useState("");
  const [llManualPhotoDataUrl, setLlManualPhotoDataUrl] = useState("");
  const [llManualPhotoName, setLlManualPhotoName] = useState("");
  const [llManualLoading, setLlManualLoading] = useState(false);
  const [llManualError, setLlManualError] = useState("");
  const [llManualSuccessMsg, setLlManualSuccessMsg] = useState("");
  const [llManualRequests, setLlManualRequests] = useState<any[]>([]);
  const [llManualRequestsLoading, setLlManualRequestsLoading] = useState(false);

  const loadLlManualRequests = async () => {
    setLlManualRequestsLoading(true);
    try {
      const res = await api<any>("/ll-manual/requests");
      if (Array.isArray(res?.requests)) {
        setLlManualRequests(res.requests);
      }
    } catch {
      // Ignore silent fetch error
    } finally {
      setLlManualRequestsLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      loadLlManualRequests();
    }
  }, [open]);

  if (!open) return null;

  const handleLlManualPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setLlManualPhotoDataUrl("");
      setLlManualPhotoName("");
      return;
    }
    if (file.size > 2 * 1024 * 1024 || !/^image\/(jpeg|png)$/.test(file.type)) {
      setLlManualError("Photo must be a JPG or PNG image under 2 MB.");
      e.target.value = "";
      setLlManualPhotoDataUrl("");
      setLlManualPhotoName("");
      return;
    }
    setLlManualError("");
    setLlManualPhotoName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setLlManualPhotoDataUrl(String(reader.result || ""));
    };
    reader.readAsDataURL(file);
  };

  const handleLlManualReapplyStart = (reqItem: any) => {
    setLlManualTab("new_apply");
    setLlManualReapplyId(reqItem.id);
    setLlManualReapplyReason(reqItem.remarks || "Please verify and re-submit details.");
    setLlManualName(reqItem.name || "");
    setLlManualAppNo(reqItem.applicationNumber || "");
    setLlManualDob(reqItem.dob || "");
    setLlManualPassword(reqItem.password || "");
    setLlManualState(reqItem.state || "");
    setLlManualPhotoDataUrl("");
    setLlManualPhotoName("");
    setLlManualError("");
    setLlManualSuccessMsg("");
  };

  const resetLlManualForm = () => {
    setLlManualReapplyId("");
    setLlManualReapplyReason("");
    setLlManualName("");
    setLlManualAppNo("");
    setLlManualDob("");
    setLlManualPassword("");
    setLlManualState("");
    setLlManualPhotoDataUrl("");
    setLlManualPhotoName("");
  };

  const handleLlManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanAppNo = llManualAppNo.trim().toUpperCase().replace(/\s+/g, "");
    if (!cleanAppNo) {
      setLlManualError("Please enter Application Number.");
      return;
    }
    if (!llManualDob.trim()) {
      setLlManualError("Please enter Date of Birth.");
      return;
    }
    if (llManualTab === "new_apply") {
      if (!llManualName.trim()) {
        setLlManualError("Please enter Applicant Name.");
        return;
      }
      if (!llManualPassword.trim()) {
        setLlManualError("Please enter Sarathi / Portal Password.");
        return;
      }
      if (!llManualState.trim()) {
        setLlManualError("Please select State.");
        return;
      }
    }

    const dynamic = getDynamicService("SVC-LL-PASS-MANUAL", 100);
    if (dynamic.status === "disabled") {
      setLlManualError("LL Pass Application (Manual) is temporarily disabled by admin.");
      return;
    }
    const effectivePrice = llManualReapplyId
      ? 0
      : llManualTab === "forgot_password"
        ? getDynamicService("SVC-LL-PASS-FORGOT", 10).price
        : dynamic.price;

    if (effectivePrice > 0 && walletBalance < effectivePrice) {
      setLlManualError(
        `Insufficient wallet balance. Required: ₹${effectivePrice.toFixed(2)}, Current: ₹${walletBalance.toFixed(2)}`,
      );
      return;
    }

    setLlManualLoading(true);
    setLlManualError("");
    setLlManualSuccessMsg("");
    try {
      const res = await api<any>("/ll-manual/requests", {
        method: "POST",
        body: JSON.stringify({
          requestType: llManualTab,
          reapplyId: llManualReapplyId || undefined,
          name: llManualName.trim(),
          applicationNumber: cleanAppNo,
          dob: llManualDob.trim(),
          password: llManualPassword.trim(),
          state: llManualState.trim(),
          photoDataUrl: llManualPhotoDataUrl || undefined,
          photoName: llManualPhotoName || undefined,
        }),
      });
      if (res.balance !== undefined) {
        onBalanceChange(res.balance);
      } else if (!llManualReapplyId) {
        onRefreshWallet();
      }
      setLlManualSuccessMsg(res.message || "Request submitted successfully.");
      if (res.request) {
        setLlManualRequests((prev) => [res.request, ...prev.filter((r) => r.id !== res.request.id)]);
      } else {
        loadLlManualRequests();
      }
      resetLlManualForm();
    } catch (err: any) {
      setLlManualError(err.message || "Failed to submit LL Pass Application");
    } finally {
      setLlManualLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
        <button
          onClick={() => {
            onClose();
            setLlManualError("");
            setLlManualSuccessMsg("");
          }}
          className="absolute top-5 right-5 p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition z-10"
        >
          <X size={20} />
        </button>

        <div className="rounded-2xl bg-gradient-to-r from-pink-600 to-rose-500 p-4 text-white mb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/20 text-2xl">🪪</div>
            <div>
              <h3 className="text-lg font-bold">LL Pass Application</h3>
              <p className="text-xs text-pink-100">
                Apply for your LL PASS online — our Admin & Super Admin team processes every request manually.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 mb-4 text-center">
          <div className="p-2.5 rounded-2xl bg-slate-50 border border-slate-200">
            <div className="text-[11px] text-slate-500 font-semibold">Per Request</div>
            <div className="text-sm font-mono font-bold text-rose-600">
              ₹
              {(llManualTab === "forgot_password"
                ? getDynamicService("SVC-LL-PASS-FORGOT", 10).price
                : getDynamicService("SVC-LL-PASS-MANUAL", 100).price
              ).toFixed(2)}
            </div>
          </div>
          <div className="p-2.5 rounded-2xl bg-slate-50 border border-slate-200">
            <div className="text-[11px] text-slate-500 font-semibold">Your Balance</div>
            <div className="text-sm font-mono font-bold text-slate-900">₹{walletBalance.toFixed(2)}</div>
          </div>
          <div className="p-2.5 rounded-2xl bg-slate-50 border border-slate-200">
            <div className="text-[11px] text-slate-500 font-semibold">Fulfilled By</div>
            <div className="text-sm font-bold text-emerald-600">Admin / Super Admin</div>
          </div>
        </div>

        {llManualError && (
          <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0 text-rose-500" />
            <span>{llManualError}</span>
          </div>
        )}

        {llManualSuccessMsg && (
          <div className="mb-4 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
            <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
            <span>{llManualSuccessMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-100 mb-4">
          <button
            type="button"
            onClick={() => {
              setLlManualTab("new_apply");
              setLlManualError("");
            }}
            className={`py-2 rounded-xl text-xs font-bold transition ${
              llManualTab === "new_apply"
                ? "bg-gradient-to-r from-pink-600 to-rose-500 text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            New Apply (₹{getDynamicService("SVC-LL-PASS-MANUAL", 100).price.toFixed(2)})
          </button>
          <button
            type="button"
            onClick={() => {
              setLlManualTab("forgot_password");
              resetLlManualForm();
              setLlManualError("");
            }}
            className={`py-2 rounded-xl text-xs font-bold transition ${
              llManualTab === "forgot_password"
                ? "bg-gradient-to-r from-pink-600 to-rose-500 text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Forgot Password (₹{getDynamicService("SVC-LL-PASS-FORGOT", 10).price.toFixed(2)})
          </button>
        </div>

        {llManualReapplyId && llManualTab === "new_apply" && (
          <div className="mb-4 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-bold">Re-apply Mode (No new charge)</span>
              <button
                type="button"
                onClick={resetLlManualForm}
                className="text-amber-700 underline font-semibold"
              >
                Cancel Re-apply
              </button>
            </div>
            <div>Admin Reason: {llManualReapplyReason}</div>
          </div>
        )}

        <p className="text-xs text-slate-500 mb-4">
          {llManualTab === "new_apply"
            ? `Fill the learner-licence details below. The admin team will process the request and upload the result. ₹${getDynamicService("SVC-LL-PASS-MANUAL", 100).price.toFixed(2)} is deducted when you apply. If rejected, the amount is refunded to your wallet automatically.`
            : `Enter Application Number and Date of Birth — admin team will manually retrieve and send your Sarathi/portal password. ₹${getDynamicService("SVC-LL-PASS-FORGOT", 10).price.toFixed(2)} is deducted when you apply. If rejected, the amount is refunded automatically.`}
        </p>

        <form onSubmit={handleLlManualSubmit} className="space-y-3.5">
          {llManualTab === "new_apply" && (
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Applicant Name *
              </label>
              <input
                type="text"
                required
                maxLength={120}
                placeholder="Full name of applicant"
                value={llManualName}
                onChange={(e) => setLlManualName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-pink-500"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
              Application Number *
            </label>
            <input
              type="text"
              required
              maxLength={60}
              readOnly={Boolean(llManualReapplyId)}
              placeholder="e.g. App****6545"
              value={llManualAppNo}
              onChange={(e) => setLlManualAppNo(e.target.value.toUpperCase().replace(/\s+/g, ""))}
              className={`w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-pink-500 ${
                llManualReapplyId ? "bg-slate-100 text-slate-500 cursor-not-allowed" : ""
              }`}
            />
          </div>

          <div className={llManualTab === "new_apply" ? "grid grid-cols-1 sm:grid-cols-2 gap-3" : ""}>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Date Of Birth *
              </label>
              <input
                type="date"
                required
                value={llManualDob}
                onChange={(e) => setLlManualDob(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-pink-500"
              />
            </div>

            {llManualTab === "new_apply" && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Password *
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  placeholder="Sarathi / portal password"
                  value={llManualPassword}
                  onChange={(e) => setLlManualPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-pink-500"
                />
              </div>
            )}
          </div>

          {llManualTab === "new_apply" && (
            <>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  State *
                </label>
                <select
                  required
                  value={llManualState}
                  onChange={(e) => setLlManualState(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-pink-500"
                >
                  <option value="">Select state...</option>
                  {INDIAN_STATES_UT.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Passport Size Photo (Optional)
                </label>
                <input
                  type="file"
                  accept="image/jpeg,image/png"
                  onChange={handleLlManualPhotoChange}
                  className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-pink-50 file:text-pink-700 hover:file:bg-pink-100"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  {llManualReapplyId
                    ? "Old photo will be kept unless you choose a new one (JPG or PNG, max 2 MB)."
                    : "JPG or PNG, max 2 MB"}
                </p>
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={llManualLoading || !llManualAppNo}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-pink-600 to-rose-500 hover:from-pink-700 hover:to-rose-600 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-pink-500/20 transition flex items-center justify-center gap-2"
          >
            {llManualLoading ? (
              <>
                <RefreshCw size={16} className="animate-spin" />
                <span>Submitting...</span>
              </>
            ) : llManualReapplyId ? (
              <span>Re-submit (No New Charge)</span>
            ) : llManualTab === "forgot_password" ? (
              <span>Submit Forgot Password — ₹{getDynamicService("SVC-LL-PASS-FORGOT", 10).price.toFixed(2)}</span>
            ) : (
              <span>Submit Application (₹{getDynamicService("SVC-LL-PASS-MANUAL", 100).price.toFixed(2)})</span>
            )}
          </button>
        </form>

        <div className="mt-6 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
              My Requests ({llManualRequests.length})
            </h4>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
                Pending {llManualRequests.filter((r) => r.status === "pending").length}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                Processing {llManualRequests.filter((r) => r.status === "processing").length}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                Success {llManualRequests.filter((r) => r.status === "success").length}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
                Rejected {llManualRequests.filter((r) => r.status === "rejected").length}
              </span>
              <button
                type="button"
                onClick={loadLlManualRequests}
                disabled={llManualRequestsLoading}
                className="ml-1 text-xs font-semibold text-pink-600 hover:text-pink-700 flex items-center gap-1"
              >
                <RefreshCw size={12} className={llManualRequestsLoading ? "animate-spin" : ""} />
              </button>
            </div>
          </div>

          {llManualRequests.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-4">No manual LL Pass requests submitted yet.</p>
          ) : (
            <div className="space-y-3 max-h-72 overflow-y-auto">
              {llManualRequests.map((r) => {
                const st = String(r.status || "pending").toLowerCase();
                const badgeCls =
                  st === "success"
                    ? "bg-emerald-100 text-emerald-700"
                    : st === "rejected"
                      ? "bg-rose-100 text-rose-700"
                      : st === "reapply_needed"
                        ? "bg-orange-100 text-orange-700"
                        : st === "processing"
                          ? "bg-blue-100 text-blue-700"
                          : "bg-amber-100 text-amber-700";
                const step2Done = st !== "pending";
                const step3Done = st === "success" || st === "rejected" || st === "reapply_needed";
                const dotCls =
                  st === "rejected"
                    ? "bg-rose-600"
                    : st === "reapply_needed"
                      ? "bg-orange-500"
                      : "bg-emerald-600";

                return (
                  <div key={r.id} className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50 text-xs space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-slate-900 flex items-center gap-1.5 flex-wrap">
                          <span>{r.name}</span>
                          {r.state && (
                            <span className="px-2 py-0.5 rounded-full bg-pink-600 text-white text-[10px]">
                              {r.state}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                          #{r.id} · {r.applicationNumber} · DOB {r.dob}
                        </div>
                        <div className="text-[10px] text-slate-400">{new Date(r.createdAt).toLocaleString()}</div>
                      </div>
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${badgeCls}`}>
                        {st.replace("_", " ")}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-[10px] font-semibold text-slate-500">
                      <div className="flex items-center gap-1">
                        <span className={`h-2 w-2 rounded-full ${dotCls}`} />
                        <span>Submitted</span>
                      </div>
                      <div className={`flex-1 h-0.5 ${step2Done ? dotCls : "bg-slate-200"}`} />
                      <div className="flex items-center gap-1">
                        <span className={`h-2 w-2 rounded-full ${step2Done ? dotCls : "bg-slate-300"}`} />
                        <span>Processing</span>
                      </div>
                      <div className={`flex-1 h-0.5 ${step3Done ? dotCls : "bg-slate-200"}`} />
                      <div className="flex items-center gap-1">
                        <span className={`h-2 w-2 rounded-full ${step3Done ? dotCls : "bg-slate-300"}`} />
                        <span className="capitalize">
                          {st === "rejected" ? "Rejected" : st === "reapply_needed" ? "Re-apply" : "Success"}
                        </span>
                      </div>
                    </div>

                    {st === "success" && r.resultFile?.fileName && (
                      <button
                        type="button"
                        onClick={() =>
                          downloadAuthenticatedFile(
                            `/ll-manual/requests/${encodeURIComponent(r.id)}/result`,
                            r.resultFile.fileName,
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition"
                      >
                        <Download size={13} />
                        Result Download
                      </button>
                    )}

                    {st === "reapply_needed" && (
                      <button
                        type="button"
                        onClick={() => handleLlManualReapplyStart(r)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold transition"
                      >
                        <RefreshCw size={13} />
                        Re-apply (No New Charge)
                      </button>
                    )}

                    {r.remarks && (
                      <div
                        className={`text-[11px] p-2 rounded-xl border ${
                          st === "rejected"
                            ? "bg-rose-50 border-rose-200 text-rose-700"
                            : st === "reapply_needed"
                              ? "bg-amber-50 border-amber-200 text-amber-800"
                              : "bg-white border-slate-200 text-slate-600"
                        }`}
                      >
                        <span className="font-bold">
                          {st === "rejected" ? "Remarks / Rejection Reason: " : "Remarks: "}
                        </span>
                        {r.remarks}
                      </div>
                    )}

                    {st === "rejected" && r.refunded && (
                      <div className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
                        <RefreshCw size={11} />
                        ₹{Number(r.amountDebited || 0).toFixed(2)} refunded to wallet
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
