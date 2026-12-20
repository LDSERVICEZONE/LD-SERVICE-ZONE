import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Download, RefreshCw, X } from "lucide-react";
import { api } from "@/shared/api/client";

interface LlPassBotModalProps {
  open: boolean;
  onClose: () => void;
  walletBalance: number;
  onBalanceChange: (balance: number) => void;
  onRefreshWallet: () => void;
  getDynamicService: (id: string, fallbackPrice: number) => { price: number; status?: string };
}

export default function LlPassBotModal({
  open,
  onClose,
  walletBalance,
  onBalanceChange,
  onRefreshWallet,
  getDynamicService,
}: LlPassBotModalProps) {
  const [llPassType, setLlPassType] = useState<"exam" | "resend">("exam");
  const [llPassAppNo, setLlPassAppNo] = useState("");
  const [llPassDob, setLlPassDob] = useState("");
  const [llPassPassword, setLlPassPassword] = useState("");
  const [llPassPin, setLlPassPin] = useState("");
  const [llPassLoading, setLlPassLoading] = useState(false);
  const [llPassError, setLlPassError] = useState("");
  const [llPassSuccessMsg, setLlPassSuccessMsg] = useState("");
  const [llPassTasks, setLlPassTasks] = useState<any[]>([]);
  const [llPassTasksLoading, setLlPassTasksLoading] = useState(false);
  const [llPassCheckingId, setLlPassCheckingId] = useState<string | null>(null);
  const [llPassScreenshot, setLlPassScreenshot] = useState<{ requestId: string; imageBase64: string } | null>(null);

  const loadLlPassTasks = async () => {
    setLlPassTasksLoading(true);
    try {
      const res = await api<any>("/apinice/ll-pass-bot/tasks");
      if (Array.isArray(res?.tasks)) {
        setLlPassTasks(res.tasks);
      }
    } catch {
      // Ignore silent list fetch failure
    } finally {
      setLlPassTasksLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      loadLlPassTasks();
    }
  }, [open]);

  if (!open) return null;

  const handleLlPassSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanAppNo = llPassAppNo.trim().toUpperCase().replace(/\s+/g, "");
    if (!cleanAppNo) {
      setLlPassError("Please enter LL Application Number");
      return;
    }
    if (llPassType === "exam") {
      if (!llPassDob.trim()) {
        setLlPassError("Please enter Date of Birth");
        return;
      }
      if (!llPassPassword.trim()) {
        setLlPassError("Please enter Sarathi Login Password");
        return;
      }
    }

    const dynamic = getDynamicService("SVC-LL-PASS-BOT", 100);
    if (dynamic.status === "disabled") {
      setLlPassError("This service is temporarily disabled by admin.");
      return;
    }
    const effectivePrice =
      llPassType === "resend" ? getDynamicService("SVC-LL-PASS-BOT-RESEND", 5).price : dynamic.price;
    if (walletBalance < effectivePrice) {
      setLlPassError(
        `Insufficient wallet balance. Required: ₹${effectivePrice.toFixed(2)}, Current: ₹${walletBalance.toFixed(2)}`,
      );
      return;
    }

    setLlPassLoading(true);
    setLlPassError("");
    setLlPassSuccessMsg("");
    try {
      const res = await api<any>("/apinice/ll-pass-bot", {
        method: "POST",
        body: JSON.stringify({
          type: llPassType,
          applicationNumber: cleanAppNo,
          dob: llPassDob.trim(),
          password: llPassPassword.trim(),
          pin: llPassPin.trim(),
        }),
      });
      if (res.balance !== undefined) {
        onBalanceChange(res.balance);
      } else {
        onRefreshWallet();
      }
      setLlPassSuccessMsg(`Task #${res.requestId} submitted (${res.status}).`);
      if (res.task) {
        setLlPassTasks((prev) => [res.task, ...prev.filter((t) => t.id !== res.task.id)]);
      } else {
        loadLlPassTasks();
      }
      setLlPassPassword("");
      setLlPassPin("");
    } catch (err: any) {
      setLlPassError(err.message || "Failed to submit LL Pass Bot task");
    } finally {
      setLlPassLoading(false);
    }
  };

  const handleLlPassCheckStatus = async (requestId: string) => {
    setLlPassCheckingId(requestId);
    setLlPassError("");
    try {
      const res = await api<any>(`/apinice/ll-pass-bot/status?requestId=${encodeURIComponent(requestId)}`);
      if (res.balance !== undefined) {
        onBalanceChange(res.balance);
      }
      if (res.refunded && res.refundedAmount > 0) {
        setLlPassSuccessMsg(
          `Task #${requestId} failed — ₹${Number(res.refundedAmount).toFixed(2)} auto-refunded to your wallet.`,
        );
      }
      if (res.task) {
        setLlPassTasks((prev) => prev.map((t) => (String(t.requestId) === String(requestId) ? res.task : t)));
      }
    } catch (err: any) {
      setLlPassError(err.message || "Failed to refresh task status");
    } finally {
      setLlPassCheckingId(null);
    }
  };

  const handleLlPassScreenshot = async (requestId: string) => {
    setLlPassCheckingId(requestId);
    setLlPassError("");
    try {
      const res = await api<any>(`/apinice/ll-pass-bot/screenshot?requestId=${encodeURIComponent(requestId)}`);
      if (res.imageBase64) {
        setLlPassScreenshot({ requestId, imageBase64: res.imageBase64 });
      }
    } catch (err: any) {
      setLlPassError(err.message || "Screenshot not available yet");
    } finally {
      setLlPassCheckingId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
        <button
          onClick={() => {
            onClose();
            setLlPassError("");
            setLlPassSuccessMsg("");
            setLlPassScreenshot(null);
          }}
          className="absolute top-5 right-5 p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition"
        >
          <X size={20} />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-100 text-sky-600 text-2xl">
            🤖
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">LL Pass Exam Bot</h3>
            <p className="text-xs text-slate-500">
              Exam Fee: ₹{getDynamicService("SVC-LL-PASS-BOT", 100).price.toFixed(2)} · Resend OTP: ₹
              {getDynamicService("SVC-LL-PASS-BOT-RESEND", 5).price.toFixed(2)} · Auto-refund if failed
            </p>
          </div>
        </div>

        {llPassError && (
          <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0 text-rose-500" />
            <span>{llPassError}</span>
          </div>
        )}

        {llPassSuccessMsg && (
          <div className="mb-4 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
            <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
            <span>{llPassSuccessMsg}</span>
          </div>
        )}

        <form onSubmit={handleLlPassSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-100">
            <button
              type="button"
              onClick={() => setLlPassType("exam")}
              className={`py-2 rounded-xl text-xs font-bold transition ${
                llPassType === "exam" ? "bg-white text-sky-700 shadow-sm" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Full LL Exam (₹{getDynamicService("SVC-LL-PASS-BOT", 100).price.toFixed(2)})
            </button>
            <button
              type="button"
              onClick={() => setLlPassType("resend")}
              className={`py-2 rounded-xl text-xs font-bold transition ${
                llPassType === "resend" ? "bg-white text-sky-700 shadow-sm" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Resend OTP / Slot (₹{getDynamicService("SVC-LL-PASS-BOT-RESEND", 5).price.toFixed(2)})
            </button>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              LL Application Number *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. MH01202400012345"
              value={llPassAppNo}
              onChange={(e) => setLlPassAppNo(e.target.value.toUpperCase().replace(/\s+/g, ""))}
              className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          {llPassType === "exam" && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Date of Birth *
                </label>
                <input
                  type="date"
                  required
                  value={llPassDob}
                  onChange={(e) => setLlPassDob(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Sarathi Password *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Sarathi password"
                  value={llPassPassword}
                  onChange={(e) => setLlPassPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  PIN (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. 1234"
                  value={llPassPin}
                  onChange={(e) => setLlPassPin(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
            <span className="font-semibold text-slate-600">Your Wallet Balance:</span>
            <span className="font-mono font-bold text-slate-900">₹{walletBalance.toFixed(2)}</span>
          </div>

          <button
            type="submit"
            disabled={llPassLoading || !llPassAppNo}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-700 hover:to-blue-700 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-sky-500/20 transition flex items-center justify-center gap-2"
          >
            {llPassLoading ? (
              <>
                <RefreshCw size={16} className="animate-spin" />
                <span>Submitting to LL Pass Bot...</span>
              </>
            ) : (
              <span>
                Pay ₹
                {(llPassType === "resend"
                  ? getDynamicService("SVC-LL-PASS-BOT-RESEND", 5).price
                  : getDynamicService("SVC-LL-PASS-BOT", 100).price
                ).toFixed(2)}{" "}
                & Submit {llPassType === "resend" ? "Resend" : "Exam"} Task
              </span>
            )}
          </button>
        </form>

        {llPassScreenshot && (
          <div className="mt-5 p-4 rounded-2xl border border-sky-200 bg-sky-50 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-sky-900">
                Result Screenshot (Req #{llPassScreenshot.requestId})
              </span>
              <a
                href={llPassScreenshot.imageBase64}
                download={`LL_Pass_Bot_${llPassScreenshot.requestId}.png`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-600 text-white text-xs font-bold hover:bg-sky-700 transition"
              >
                <Download size={14} />
                Download PNG
              </a>
            </div>
            <img
              src={llPassScreenshot.imageBase64}
              alt={`LL Pass Bot Screenshot ${llPassScreenshot.requestId}`}
              className="w-full rounded-xl border border-sky-200 bg-white"
            />
          </div>
        )}

        <div className="mt-6 border-t border-slate-100 pt-4">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Recent LL Pass Bot Tasks</h4>
            <button
              type="button"
              onClick={loadLlPassTasks}
              disabled={llPassTasksLoading}
              className="text-xs font-semibold text-sky-600 hover:text-sky-700 flex items-center gap-1"
            >
              <RefreshCw size={12} className={llPassTasksLoading ? "animate-spin" : ""} />
              Refresh List
            </button>
          </div>

          {llPassTasks.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-4">No LL Pass Bot tasks submitted yet.</p>
          ) : (
            <div className="space-y-2 max-h-56 overflow-y-auto">
              {llPassTasks.map((t) => {
                const statusLower = String(t.status || "pending").toLowerCase();
                const badgeClass =
                  statusLower === "completed"
                    ? "bg-emerald-100 text-emerald-700"
                    : statusLower === "failed"
                      ? "bg-rose-100 text-rose-700"
                      : "bg-amber-100 text-amber-700";
                return (
                  <div
                    key={t.id || t.requestId}
                    className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl border border-slate-200 bg-slate-50 text-xs"
                  >
                    <div>
                      <div className="font-mono font-bold text-slate-800">
                        {t.applicationNumber}{" "}
                        <span className="text-slate-400 font-normal">· Req #{t.requestId}</span>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {String(t.type || "exam").toUpperCase()} · ₹{Number(t.amountDebited || 0).toFixed(2)}
                        {t.refunded ? " · Auto-Refunded" : ""}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold uppercase ${badgeClass}`}>
                        {statusLower}
                      </span>
                      {statusLower !== "completed" && statusLower !== "failed" && (
                        <button
                          type="button"
                          onClick={() => handleLlPassCheckStatus(String(t.requestId))}
                          disabled={llPassCheckingId === String(t.requestId)}
                          className="px-2.5 py-1 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 font-semibold text-slate-700 flex items-center gap-1"
                        >
                          <RefreshCw
                            size={12}
                            className={llPassCheckingId === String(t.requestId) ? "animate-spin" : ""}
                          />
                          Check
                        </button>
                      )}
                      {statusLower === "completed" && (
                        <button
                          type="button"
                          onClick={() => handleLlPassScreenshot(String(t.requestId))}
                          disabled={llPassCheckingId === String(t.requestId)}
                          className="px-2.5 py-1 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold flex items-center gap-1"
                        >
                          <Download size={12} />
                          Screenshot
                        </button>
                      )}
                    </div>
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
