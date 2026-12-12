import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import QRCode from "qrcode";
import {
  Users,
  Wallet,
  Send,
  TrendingUp,
  UserPlus,
  Copy,
  Check,
  AlertCircle,
  CheckCircle2,
  X,
  ArrowRightLeft,
  ShieldCheck,
  QrCode,
  Sparkles,
  ExternalLink,
  RefreshCw,
} from "lucide-react";
import { api } from "@/shared/api/client";
import { useAuth, useWallet } from "@/features/session/AppContext";

type TabMode = "overview" | "retailers" | "transfer" | "commissions";

interface Props {
  initialTab?: TabMode;
}

export default function DistributorPage({ initialTab = "overview" }: Props) {
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();
  const { wallet, refreshWallet, updateBalance } = useWallet();

  const [tab, setTab] = useState<TabMode>(initialTab);
  const [summary, setSummary] = useState<any>(null);
  const [retailers, setRetailers] = useState<any[]>([]);
  const [commissions, setCommissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Referral copy state
  const [copiedRef, setCopiedRef] = useState(false);

  // Activation modal/card state
  const [activationQr, setActivationQr] = useState("");
  const [utrInput, setUtrInput] = useState("");
  const [activating, setActivating] = useState(false);

  // Add Retailer modal state
  const [showAddRetailer, setShowAddRetailer] = useState(false);
  const [retForm, setRetForm] = useState({
    name: "",
    businessName: "",
    email: "",
    mobile: "",
    password: "",
    initialBalance: "0",
    aadhaar: "",
    pan: "",
    city: "Bhubaneswar",
    state: "Odisha",
  });
  const [retBusy, setRetBusy] = useState(false);
  const [retError, setRetError] = useState("");
  const [createdCreds, setCreatedCreds] = useState<any>(null);
  const [copiedCreds, setCopiedCreds] = useState(false);

  // Transfer funds state
  const [transferRetailerId, setTransferRetailerId] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [transferNote, setTransferNote] = useState("");
  const [transferBusy, setTransferBusy] = useState(false);
  const [transferError, setTransferError] = useState("");

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const loadAll = async () => {
    setError("");
    try {
      const [sumRes, retRes, commRes] = await Promise.all([
        api<any>("/distributor/summary"),
        api<any>("/distributor/retailers"),
        api<any>("/distributor/commissions"),
      ]);
      setSummary(sumRes);
      setRetailers(retRes.retailers || []);
      setCommissions(commRes.rows || []);
      if (sumRes?.wallet?.balance !== undefined) {
        updateBalance(sumRes.wallet.balance);
      }
      if ((retRes.retailers || []).length > 0 && !transferRetailerId) {
        setTransferRetailerId(retRes.retailers[0].id);
      }
    } catch (e: any) {
      setError(e.message || "Failed to load distributor workspace");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const profile = summary?.profile || user || {};
  const settings = summary?.settings || {
    defaultServiceCommissionRate: 2,
    distributorSignupFee: 199,
    retailerCreationFee: 49,
    deductRetailerFeeFromDistributor: false,
  };
  const stats = summary?.stats || {};
  const transfers = summary?.recentTransfers || [];
  const activated = profile.activated !== false && (settings.distributorSignupFee <= 0 || profile.distributorFeeStatus !== "pending");
  const referralCode = profile.referralCode || profile.username || profile.id || "";
  const referralLink = `${window.location.origin}/register?ref=${encodeURIComponent(referralCode)}`;
  const effectiveRate = profile.effectiveCommissionRate ?? settings.defaultServiceCommissionRate ?? 2;
  const creationFee = settings.deductRetailerFeeFromDistributor ? Number(settings.retailerCreationFee || 0) : 0;

  useEffect(() => {
    if (activated || !summary?.merchantVpa) return;
    const fee = Number(settings.distributorSignupFee || 199);
    if (fee <= 0) return;
    const upi = `upi://pay?pa=${encodeURIComponent(summary.merchantVpa)}&pn=${encodeURIComponent("LD SERVICE ZONE")}&am=${fee}&cu=INR&tn=${encodeURIComponent(`DIST-ID-${referralCode}`)}`;
    QRCode.toDataURL(upi, { width: 220, margin: 1 })
      .then(setActivationQr)
      .catch(() => {});
  }, [activated, summary?.merchantVpa, settings.distributorSignupFee, referralCode]);

  const copyReferral = () => {
    navigator.clipboard.writeText(referralLink);
    setCopiedRef(true);
    setTimeout(() => setCopiedRef(false), 2000);
  };

  const handleActivateWallet = async () => {
    setError("");
    setSuccessMsg("");
    setActivating(true);
    try {
      const res = await api<any>("/distributor/activate-id", {
        method: "POST",
        body: JSON.stringify({ mode: "wallet" }),
      });
      setSuccessMsg(res.message || "Distributor ID activated!");
      await refreshUser();
      await refreshWallet();
      await loadAll();
    } catch (e: any) {
      setError(e.message || "Failed to activate from wallet");
    } finally {
      setActivating(false);
    }
  };

  const handleActivateUtr = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    if (utrInput.trim().length < 6) {
      return setError("Enter a valid 12-digit UPI UTR / reference number.");
    }
    setActivating(true);
    try {
      const res = await api<any>("/distributor/activate-id", {
        method: "POST",
        body: JSON.stringify({ mode: "upi_utr", utrNumber: utrInput.trim() }),
      });
      setSuccessMsg(res.message || "UTR submitted for Super Admin verification.");
      setUtrInput("");
      await refreshUser();
      await loadAll();
    } catch (e: any) {
      setError(e.message || "Failed to submit activation UTR");
    } finally {
      setActivating(false);
    }
  };

  const openAddRetailer = () => {
    setRetError("");
    setCreatedCreds(null);
    setCopiedCreds(false);
    setRetForm({
      name: "",
      businessName: "",
      email: "",
      mobile: "",
      password: "",
      initialBalance: "0",
      aadhaar: "",
      pan: "",
      city: "Bhubaneswar",
      state: "Odisha",
    });
    setShowAddRetailer(true);
  };

  const handleCreateRetailer = async (e: React.FormEvent) => {
    e.preventDefault();
    setRetError("");
    setRetBusy(true);
    try {
      const res = await api<any>("/distributor/retailers", {
        method: "POST",
        body: JSON.stringify({
          ...retForm,
          initialBalance: Number(retForm.initialBalance || 0),
        }),
      });
      setCreatedCreds(res.credentials);
      if (res.distributorWallet?.balance !== undefined) {
        updateBalance(res.distributorWallet.balance);
      }
      await loadAll();
    } catch (e: any) {
      setRetError(e.message || "Unable to create retailer account");
    } finally {
      setRetBusy(false);
    }
  };

  const handleTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTransferError("");
    setSuccessMsg("");
    const amt = Number(transferAmount);
    if (!transferRetailerId) {
      return setTransferError("Select a retailer from your network.");
    }
    if (!Number.isFinite(amt) || amt < 1) {
      return setTransferError("Enter an amount of ₹1 or more.");
    }
    setTransferBusy(true);
    try {
      const res = await api<any>("/distributor/transfer", {
        method: "POST",
        body: JSON.stringify({
          retailerId: transferRetailerId,
          amount: amt,
          note: transferNote,
        }),
      });
      setSuccessMsg(res.message || "Funds transferred successfully!");
      setTransferAmount("");
      setTransferNote("");
      if (res.wallet?.balance !== undefined) {
        updateBalance(res.wallet.balance);
      }
      await loadAll();
    } catch (e: any) {
      setTransferError(e.message || "Transfer failed");
    } finally {
      setTransferBusy(false);
    }
  };

  const switchTab = (next: TabMode) => {
    setTab(next);
    const routeMap: Record<TabMode, string> = {
      overview: "/dashboard",
      retailers: "/dashboard/distributor/retailers",
      transfer: "/dashboard/distributor/transfer",
      commissions: "/dashboard/distributor/commissions",
    };
    navigate(routeMap[next]);
  };

  return (
    <div className="p-6 space-y-6 max-w-[1400px]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-2xl font-extrabold text-[#0F172A]">
              Distributor Hub — {profile.name || "Partner"}
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-100 text-indigo-700 border border-indigo-200">
              {effectiveRate}% Service Margin
            </span>
          </div>
          <p className="text-[#64748B] text-sm mt-0.5">
            Onboard retailers, distribute wallet balance one-way, and earn {effectiveRate}% commission on every downline service.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => void loadAll()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs font-semibold"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
          <button
            onClick={openAddRetailer}
            disabled={!activated}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:brightness-110 text-white text-xs font-semibold shadow-sm disabled:opacity-50"
          >
            <UserPlus size={15} />
            + Add Retailer {creationFee > 0 ? `(₹${creationFee})` : "(Free)"}
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
          <AlertCircle size={16} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {successMsg && (
        <div role="status" className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
          <CheckCircle2 size={16} className="shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Pending ₹199 Distributor Activation Banner */}
      {!activated && (
        <div className="rounded-2xl border-2 border-amber-300 bg-amber-50/90 p-5 shadow-xs">
          <div className="grid md:grid-cols-[1fr_auto] gap-5 items-center">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-amber-200 text-amber-900 text-[11px] font-bold uppercase tracking-wider">
                  Activation Pending
                </span>
                <span className="text-xs font-semibold text-amber-800">
                  One-time Distributor ID Fee: ₹{Number(settings.distributorSignupFee || 199).toFixed(2)}
                </span>
              </div>
              <h2 className="font-display font-bold text-lg text-slate-900">
                Activate your Distributor ID to onboard Retailers & earn {effectiveRate}% commission
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Pay ₹{settings.distributorSignupFee} directly from your wallet balance (instant activation), or scan the UPI QR code and submit your 12-digit UTR for Super Admin verification.
              </p>

              {profile.distributorActivationUtr && (
                <div className="p-2.5 rounded-xl bg-white border border-amber-200 text-xs text-amber-900">
                  Submitted UTR: <b className="font-mono">{profile.distributorActivationUtr}</b> — awaiting Admin activation.
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  onClick={handleActivateWallet}
                  disabled={activating}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-50"
                >
                  <Wallet size={14} />
                  Pay ₹{settings.distributorSignupFee} from Wallet
                </button>
                <button
                  onClick={() => navigate("/dashboard/wallet")}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-300 bg-white text-amber-900 hover:bg-amber-100 text-xs font-semibold"
                >
                  Add Wallet Money →
                </button>
              </div>

              <form onSubmit={handleActivateUtr} className="flex flex-wrap gap-2 pt-2">
                <input
                  type="text"
                  value={utrInput}
                  onChange={(e) => setUtrInput(e.target.value)}
                  placeholder="Enter 12-digit UPI UTR after scanning QR"
                  className="flex-1 min-w-[220px] px-3 py-2 rounded-xl border border-amber-300 bg-white text-xs focus:border-blue-500 focus:outline-hidden"
                />
                <button
                  type="submit"
                  disabled={activating}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-50"
                >
                  Submit UTR
                </button>
              </form>
            </div>

            {activationQr && (
              <div className="bg-white rounded-2xl border border-amber-200 p-3 text-center shadow-xs mx-auto">
                <img src={activationQr} alt="Distributor ID UPI QR" className="w-40 h-40 mx-auto rounded-lg" />
                <p className="text-[11px] font-bold text-slate-800 mt-1.5 flex items-center justify-center gap-1">
                  <QrCode size={12} className="text-blue-600" />
                  Scan & Pay ₹{settings.distributorSignupFee}
                </p>
                <p className="text-[10px] font-mono text-slate-500 mt-0.5 break-all max-w-[170px]">
                  {summary?.merchantVpa}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
              Wallet Balance
            </span>
            <Wallet size={18} className="text-blue-600" />
          </div>
          <p className="font-mono-data font-extrabold text-2xl text-[#0F172A]">
            ₹{Number(wallet?.balance || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </p>
          <button
            onClick={() => navigate("/dashboard/wallet")}
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 mt-1.5 inline-block"
          >
            + Add Funds →
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
              My Retailers
            </span>
            <Users size={18} className="text-indigo-600" />
          </div>
          <p className="font-mono-data font-extrabold text-2xl text-[#0F172A]">
            {stats.totalRetailers || 0}
          </p>
          <p className="text-xs text-[#64748B] mt-1">
            {stats.activeRetailers || 0} active · {stats.verifiedRetailers || 0} KYC verified
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
              Total Commission
            </span>
            <TrendingUp size={18} className="text-emerald-600" />
          </div>
          <p className="font-mono-data font-extrabold text-2xl text-emerald-700">
            ₹{Number(stats.totalCommission || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </p>
          <p className="text-xs text-[#64748B] mt-1">
            Today: ₹{Number(stats.todayCommission || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
              Team Business
            </span>
            <ArrowRightLeft size={18} className="text-violet-600" />
          </div>
          <p className="font-mono-data font-extrabold text-2xl text-[#0F172A]">
            ₹{Number(stats.totalTeamVolume || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </p>
          <p className="text-xs text-[#64748B] mt-1">
            Transferred: ₹{Number(stats.totalTransferredToRetailers || 0).toLocaleString("en-IN")}
          </p>
        </div>
      </div>

      {/* Shareable Referral Banner */}
      <div className="bg-[#07111F] text-white rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-300">
            <Sparkles size={14} />
            Distributor Invite Link · Code: <span className="font-mono text-white">{referralCode}</span>
          </div>
          <p className="text-xs text-white/60">
            Share this link with shopkeepers. When they register as a Retailer using this link, they map automatically to your network.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <code className="px-3 py-2 rounded-xl bg-white/10 border border-white/10 text-xs font-mono text-blue-200 max-w-xs truncate">
            {referralLink}
          </code>
          <button
            onClick={copyReferral}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold"
          >
            {copiedRef ? <Check size={14} /> : <Copy size={14} />}
            {copiedRef ? "Copied!" : "Copy Link"}
          </button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(
              `Join LD SERVICE ZONE under my Distributor network!\nRegister here: ${referralLink}\nDistributor Code: ${referralCode}`,
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
          >
            <ExternalLink size={14} />
            WhatsApp
          </a>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {[
          { id: "overview", label: "Overview" },
          { id: "retailers", label: `My Retailers (${retailers.length})` },
          { id: "transfer", label: "Transfer Balance (1-Way)" },
          { id: "commissions", label: `Commission Passbook (${commissions.length})` },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => switchTab(item.id as TabMode)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              tab === item.id
                ? "bg-[#07111F] text-white shadow-xs"
                : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB CONTENT */}
      {(tab === "overview" || tab === "transfer") && (
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Quick One-Way Transfer Card */}
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display font-bold text-base text-slate-900 flex items-center gap-2">
                  <Send size={17} className="text-blue-600" />
                  Transfer Balance to Retailer
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Send funds directly from your wallet to any retailer in your network.
                </p>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-semibold shrink-0">
                <ShieldCheck size={13} />
                1-Way Only · No Reverse Debit
              </span>
            </div>

            {transferError && (
              <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                <AlertCircle size={15} className="shrink-0" />
                <span>{transferError}</span>
              </div>
            )}

            <form onSubmit={handleTransferSubmit} className="space-y-3.5">
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">
                  Select Mapped Retailer
                </label>
                <select
                  value={transferRetailerId}
                  onChange={(e) => setTransferRetailerId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:border-blue-500 focus:outline-hidden"
                >
                  {retailers.length === 0 && (
                    <option value="">No retailers in network yet</option>
                  )}
                  {retailers.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({r.businessName || r.username}) — Bal: ₹{Number(r.walletBalance || 0).toFixed(2)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">
                    Amount (₹)
                  </label>
                  <input
                    type="number"
                    min={1}
                    step="1"
                    required
                    value={transferAmount}
                    onChange={(e) => setTransferAmount(e.target.value)}
                    placeholder="e.g. 500"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-blue-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">
                    Note (Optional)
                  </label>
                  <input
                    type="text"
                    value={transferNote}
                    onChange={(e) => setTransferNote(e.target.value)}
                    placeholder="e.g. Cash collected"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-blue-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={transferBusy || !activated || retailers.length === 0}
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-50 transition-colors"
              >
                {transferBusy ? "Transferring..." : "Send Funds to Retailer Wallet →"}
              </button>
            </form>
          </div>

          {/* Transfer History */}
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
            <h2 className="font-display font-bold text-base text-slate-900">
              Recent Wallet Transfers
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-3 py-2 text-left">Retailer</th>
                    <th className="px-3 py-2 text-left">Amount</th>
                    <th className="px-3 py-2 text-left">Note</th>
                    <th className="px-3 py-2 text-left">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {transfers.slice(0, 12).map((t: any) => (
                    <tr key={t.id} className="border-t border-slate-100">
                      <td className="px-3 py-2.5 font-medium text-slate-900">
                        {t.retailerName}
                        <div className="text-[10px] font-mono text-slate-400">{t.id}</div>
                      </td>
                      <td className="px-3 py-2.5 font-mono font-bold text-blue-700">
                        ₹{Number(t.amount || 0).toFixed(2)}
                      </td>
                      <td className="px-3 py-2.5 text-slate-600">{t.note || "—"}</td>
                      <td className="px-3 py-2.5 text-slate-400">
                        {new Date(t.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                  {transfers.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-slate-400">
                        No transfers made yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {(tab === "overview" || tab === "retailers") && (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display font-bold text-base text-slate-900">
                My Retailers Network
              </h2>
              <p className="text-xs text-slate-500">
                Every service completed by these retailers credits {effectiveRate}% commission directly to your wallet.
              </p>
            </div>
            <button
              onClick={openAddRetailer}
              disabled={!activated}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-semibold disabled:opacity-50"
            >
              <UserPlus size={14} />
              Add Retailer
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F8FAFC] text-xs text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-left">Retailer</th>
                  <th className="px-4 py-3 text-left">Mobile / ID</th>
                  <th className="px-4 py-3 text-left">KYC / Status</th>
                  <th className="px-4 py-3 text-left">Wallet Balance</th>
                  <th className="px-4 py-3 text-left">Service Volume</th>
                  <th className="px-4 py-3 text-left">Commission Given</th>
                  <th className="px-4 py-3 text-left">Action</th>
                </tr>
              </thead>
              <tbody>
                {retailers.map((r) => (
                  <tr key={r.id} className="border-t border-slate-100 hover:bg-slate-50/50">
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-900">{r.name}</div>
                      <div className="text-xs text-slate-400">{r.businessName || "—"}</div>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <div className="font-mono text-slate-700">{r.mobile || "—"}</div>
                      <div className="font-mono text-slate-400">{r.username || r.id}</div>
                    </td>
                    <td className="px-4 py-3.5 text-xs capitalize">
                      <span
                        className={`px-2 py-0.5 rounded-full font-medium mr-1 ${
                          r.kycStatus === "verified"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {r.kycStatus || "pending"}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full font-medium ${
                          r.status === "active"
                            ? "bg-blue-50 text-blue-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 font-mono-data font-bold text-slate-900">
                      ₹{Number(r.walletBalance || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3.5 font-mono-data text-slate-700">
                      ₹{Number(r.totalVolume || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3.5 font-mono-data font-semibold text-emerald-700">
                      ₹{Number(r.commissionEarned || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3.5">
                      <button
                        onClick={() => {
                          setTransferRetailerId(r.id);
                          switchTab("transfer");
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-semibold"
                      >
                        <Send size={12} />
                        Send Money
                      </button>
                    </td>
                  </tr>
                ))}
                {retailers.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-sm text-slate-400">
                      No retailers under your network yet. Click "+ Add Retailer" or share your invite link above!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {(tab === "overview" || tab === "commissions") && (
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display font-bold text-base text-slate-900">
                Distributor Commission Passbook
              </h2>
              <p className="text-xs text-slate-500">
                Real-time commission credits from APINice, PanMitra, and citizen service applications.
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
              Earned: ₹{Number(stats.totalCommission || 0).toFixed(2)}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#F8FAFC] text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-left">Date</th>
                  <th className="px-4 py-3 text-left">Retailer</th>
                  <th className="px-4 py-3 text-left">Service</th>
                  <th className="px-4 py-3 text-left">Txn Amount</th>
                  <th className="px-4 py-3 text-left">Rate</th>
                  <th className="px-4 py-3 text-left">Commission</th>
                  <th className="px-4 py-3 text-left">Status</th>
                </tr>
              </thead>
              <tbody>
                {commissions.map((c) => (
                  <tr key={c.id} className="border-t border-slate-100">
                    <td className="px-4 py-3 text-slate-500">
                      {new Date(c.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">{c.retailerName}</td>
                    <td className="px-4 py-3 text-slate-700">{c.serviceName}</td>
                    <td className="px-4 py-3 font-mono text-slate-700">
                      ₹{Number(c.transactionAmount || 0).toFixed(2)}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-600">{c.commissionRate}%</td>
                    <td className="px-4 py-3 font-mono font-bold text-emerald-700">
                      +₹{Number(c.commissionAmount || 0).toFixed(2)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full font-semibold capitalize ${
                          c.status === "reversed"
                            ? "bg-red-100 text-red-700"
                            : "bg-emerald-100 text-emerald-700"
                        }`}
                      >
                        {c.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {commissions.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-sm text-slate-400">
                      No commissions credited yet. Credits appear automatically as soon as your retailers transact.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Retailer Modal */}
      {showAddRetailer && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !retBusy && setShowAddRetailer(false)}
        >
          <div
            className="bg-white rounded-2xl w-full max-w-lg p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-display font-bold text-lg text-slate-900">
                  {createdCreds ? "Retailer Added Successfully!" : "Onboard New Retailer"}
                </h3>
                <p className="text-xs text-slate-500">
                  {createdCreds
                    ? "Share these login credentials with your new retailer."
                    : creationFee > 0
                      ? `Retailer creation fee of ₹${creationFee.toFixed(2)} will be deducted from your wallet.`
                      : Number(settings.retailerCreationFee || 0) > 0
                        ? `No fee deducted from your wallet — ₹${Number(settings.retailerCreationFee).toFixed(2)} ID charge is deducted from the retailer's own wallet.`
                        : "Retailer creation is free for distributors (configured by Admin)."}
                </p>
              </div>
              <button
                onClick={() => !retBusy && setShowAddRetailer(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            {retError && (
              <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                <AlertCircle size={15} className="shrink-0" />
                <span>{retError}</span>
              </div>
            )}

            {createdCreds ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Name:</span>
                    <b className="text-slate-900">{createdCreds.name}</b>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Member ID:</span>
                    <b className="font-mono text-slate-900">{createdCreds.username}</b>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Login Email:</span>
                    <b className="font-mono text-blue-700">{createdCreds.email}</b>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Mobile:</span>
                    <b className="font-mono text-slate-900">{createdCreds.mobile}</b>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Temporary Password:</span>
                    <b className="font-mono text-purple-700">{createdCreds.password}</b>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => {
                      const txt = `Welcome to LD SERVICE ZONE!\nName: ${createdCreds.name}\nPortal: ${window.location.origin}/login\nID/Email: ${createdCreds.email}\nPassword: ${createdCreds.password}`;
                      navigator.clipboard.writeText(txt);
                      setCopiedCreds(true);
                      setTimeout(() => setCopiedCreds(false), 2000);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700"
                  >
                    {copiedCreds ? <Check size={14} /> : <Copy size={14} />}
                    {copiedCreds ? "Copied!" : "Copy Credentials"}
                  </button>
                  <a
                    href={`https://wa.me/91${String(createdCreds.mobile || "").replace(/\D/g, "").slice(-10)}?text=${encodeURIComponent(
                      `🎉 Welcome to LD SERVICE ZONE!\nYour Retailer Partner Account is active.\n\n👤 Name: ${createdCreds.name}\n🌐 Login: ${window.location.origin}/login\n📧 Email: ${createdCreds.email}\n🔑 Password: ${createdCreds.password}`,
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                  >
                    <ExternalLink size={14} />
                    Share via WhatsApp
                  </a>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCreateRetailer} className="space-y-3">
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-600 block mb-1">Full Name *</label>
                    <input
                      required
                      value={retForm.name}
                      onChange={(e) => setRetForm({ ...retForm, name: e.target.value })}
                      placeholder="Shop Owner Name"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600 block mb-1">Shop / Agency Name</label>
                    <input
                      value={retForm.businessName}
                      onChange={(e) => setRetForm({ ...retForm, businessName: e.target.value })}
                      placeholder="e.g. Sai Digital Seva"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600 block mb-1">Email *</label>
                    <input
                      required
                      type="email"
                      value={retForm.email}
                      onChange={(e) => setRetForm({ ...retForm, email: e.target.value })}
                      placeholder="retailer@gmail.com"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600 block mb-1">10-Digit Mobile *</label>
                    <input
                      required
                      value={retForm.mobile}
                      onChange={(e) =>
                        setRetForm({
                          ...retForm,
                          mobile: e.target.value.replace(/\D/g, "").slice(0, 10),
                        })
                      }
                      placeholder="9876543210"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600 block mb-1">
                      Password (Optional)
                    </label>
                    <input
                      value={retForm.password}
                      onChange={(e) => setRetForm({ ...retForm, password: e.target.value })}
                      placeholder="Auto: Retailer@Last4Digits"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-600 block mb-1">
                      Opening Wallet Balance (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={retForm.initialBalance}
                      onChange={(e) => setRetForm({ ...retForm, initialBalance: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex justify-between">
                  <span>Total Wallet Deduction Now:</span>
                  <b className="font-mono text-slate-900">
                    ₹{(creationFee + Number(retForm.initialBalance || 0)).toFixed(2)}
                  </b>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddRetailer(false)}
                    disabled={retBusy}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={retBusy}
                    className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-50"
                  >
                    {retBusy ? "Creating..." : "Create Retailer Account →"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

