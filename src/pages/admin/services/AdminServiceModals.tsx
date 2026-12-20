import {
  IndianRupee,
  Save,
  Ticket,
  UserPlus,
  X,
} from "lucide-react";
import { CATEGORIES, type Service, type VleItem } from "./adminServicesConfig";
import { Field } from "./ServiceCard";

interface AdminServiceModalsProps {
  // Allocate Coupons
  couponModalOpen: boolean;
  setCouponModalOpen: (v: boolean) => void;
  selectedVleId: string;
  setSelectedVleId: (v: string) => void;
  couponType: string;
  setCouponType: (v: string) => void;
  couponQty: number;
  setCouponQty: (v: number) => void;
  couponSubmitting: boolean;
  handleAllocateCoupons: () => void;

  // 1-Click Register Retailer
  registerModalOpen: boolean;
  setRegisterModalOpen: (v: boolean) => void;
  unassignedRetailers: any[];
  selectedUserId: string;
  setSelectedUserId: (v: string) => void;
  allUsers: any[];
  registeringUser: boolean;
  handleRegisterUserAsVle: () => void;

  // Manual VLE Registration
  manualVleModalOpen: boolean;
  setManualVleModalOpen: (v: boolean) => void;
  manualVleForm: {
    vleId: string;
    vleName: string;
    vleMobile: string;
    vleEmail: string;
    vleShop: string;
    vleLocation: string;
    vleState: string;
    vlePin: string;
    vleAadhaar: string;
    vlePan: string;
  };
  setManualVleForm: (v: any) => void;
  handleManualVleSubmit: () => void;

  // Edit / Add Service
  open: boolean;
  setOpen: (v: boolean) => void;
  editing: string | null;
  form: any;
  setForm: (v: any) => void;
  busy: boolean;
  error: string;
  saveCatalogService: () => void;

  // Quick Price & Commission Editor
  quickPriceModal: { service: Service; customerPrice: number; commission: number } | null;
  setQuickPriceModal: (v: { service: Service; customerPrice: number; commission: number } | null) => void;
  quickPriceSaving: boolean;
  handleQuickPriceSave: () => void;
}

export default function AdminServiceModals({
  couponModalOpen,
  setCouponModalOpen,
  selectedVleId,
  setSelectedVleId,
  couponType,
  setCouponType,
  couponQty,
  setCouponQty,
  couponSubmitting,
  handleAllocateCoupons,
  registerModalOpen,
  setRegisterModalOpen,
  unassignedRetailers,
  selectedUserId,
  setSelectedUserId,
  allUsers,
  registeringUser,
  handleRegisterUserAsVle,
  manualVleModalOpen,
  setManualVleModalOpen,
  manualVleForm,
  setManualVleForm,
  handleManualVleSubmit,
  open,
  setOpen,
  editing,
  form,
  setForm,
  busy,
  error,
  saveCatalogService,
  quickPriceModal,
  setQuickPriceModal,
  quickPriceSaving,
  handleQuickPriceSave,
}: AdminServiceModalsProps) {
  return (
    <>
      {/* MODAL: Allocate Coupons                                       */}
      {/* ------------------------------------------------------------- */}
      {couponModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Ticket className="text-violet-600" size={20} />
                <h3 className="font-bold text-base text-slate-900">Allocate PAN Coupons</h3>
              </div>
              <button onClick={() => setCouponModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Purchases and allocates UTI / NSDL application coupons to the VLE on PanMitra.
            </p>

            <div className="space-y-3 text-xs">
              <label className="block">
                <span className="font-semibold text-slate-700 mb-1 block">Target VLE ID</span>
                <input
                  type="text"
                  value={selectedVleId}
                  onChange={(e) => setSelectedVleId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono uppercase outline-none focus:border-violet-500"
                />
              </label>

              <label className="block">
                <span className="font-semibold text-slate-700 mb-1 block">Coupon Type</span>
                <select
                  value={couponType}
                  onChange={(e) => setCouponType(e.target.value)}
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
                  value={couponQty}
                  onChange={(e) => setCouponQty(parseInt(e.target.value, 10) || 1)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:border-violet-500"
                />
              </label>

              <div className="rounded-xl bg-violet-50 border border-violet-100 p-3 flex justify-between items-center text-xs">
                <span className="text-violet-700 font-medium">Estimated Provider Cost:</span>
                <span className="font-mono font-bold text-violet-900">
                  ₹{(couponQty * (couponType === "2" ? 72 : 107)).toFixed(2)}
                </span>
              </div>
            </div>

            <button
              onClick={handleAllocateCoupons}
              disabled={couponSubmitting || !selectedVleId}
              className="w-full py-3 bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs rounded-xl transition shadow-md shadow-violet-500/20 disabled:opacity-50"
            >
              {couponSubmitting ? "Allocating Coupons..." : "Confirm & Allocate"}
            </button>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL: 1-Click Register Retailer                              */}
      {/* ------------------------------------------------------------- */}
      {registerModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <UserPlus className="text-emerald-600" size={20} />
                <h3 className="font-bold text-base text-slate-900">1-Click VLE Onboarding</h3>
              </div>
              <button onClick={() => setRegisterModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Select any KYC-verified retailer to auto-format and register them as an authorized PanMitra VLE.
            </p>

            {unassignedRetailers.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-50 text-center text-xs text-slate-500">
                All existing retailers are already registered as VLE partners!
              </div>
            ) : (
              <div className="space-y-3">
                <label className="block text-xs">
                  <span className="font-semibold text-slate-700 mb-1 block">Select Retailer</span>
                  <select
                    value={selectedUserId}
                    onChange={(e) => setSelectedUserId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 outline-none focus:border-emerald-500 bg-white"
                  >
                    <option value="">-- Choose Retailer --</option>
                    {unassignedRetailers.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.vleRequested ? "🔥 [REQUESTED UTI ID] " : ""}
                        {u.name} ({u.mobile}) · {u.businessName || "Shop"}
                      </option>
                    ))}
                  </select>
                </label>

                {selectedUserId && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-100 text-xs text-emerald-800 space-y-1">
                    <p className="font-semibold">Selected Retailer Details:</p>
                    {(() => {
                      const u = allUsers.find((x) => x.id === selectedUserId);
                      return (
                        <>
                          <p>Name: {u?.name}</p>
                          <p>Mobile: {u?.mobile}</p>
                          <p>Email: {u?.email}</p>
                          <p>KYC Status: {u?.kycStatus || "pending"}</p>
                        </>
                      );
                    })()}
                  </div>
                )}

                <button
                  onClick={handleRegisterUserAsVle}
                  disabled={registeringUser || !selectedUserId}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition shadow-md shadow-emerald-500/20 disabled:opacity-50"
                >
                  {registeringUser ? "Registering on PanMitra..." : "Register as VLE"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL: Manual VLE Registration                                */}
      {/* ------------------------------------------------------------- */}
      {manualVleModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-xl p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="font-bold text-base text-slate-900">Manual VLE Registration</h3>
              <button onClick={() => setManualVleModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              <label className="block">
                <span className="font-semibold text-slate-700 mb-1 block">VLE ID *</span>
                <input
                  type="text"
                  placeholder="e.g. PANM-LD001"
                  value={manualVleForm.vleId}
                  onChange={(e) => setManualVleForm({ ...manualVleForm, vleId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:border-violet-500 uppercase"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-slate-700 mb-1 block">Full Name *</span>
                <input
                  type="text"
                  placeholder="Retailer Full Name"
                  value={manualVleForm.vleName}
                  onChange={(e) => setManualVleForm({ ...manualVleForm, vleName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:border-violet-500"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-slate-700 mb-1 block">Mobile (10 digits) *</span>
                <input
                  type="text"
                  placeholder="9876543210"
                  value={manualVleForm.vleMobile}
                  onChange={(e) => setManualVleForm({ ...manualVleForm, vleMobile: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:border-violet-500"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-slate-700 mb-1 block">Email Address *</span>
                <input
                  type="email"
                  placeholder="partner@example.com"
                  value={manualVleForm.vleEmail}
                  onChange={(e) => setManualVleForm({ ...manualVleForm, vleEmail: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:border-violet-500"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-slate-700 mb-1 block">Shop Name *</span>
                <input
                  type="text"
                  placeholder="Shop / Center Name"
                  value={manualVleForm.vleShop}
                  onChange={(e) => setManualVleForm({ ...manualVleForm, vleShop: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:border-violet-500"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-slate-700 mb-1 block">Location / City *</span>
                <input
                  type="text"
                  placeholder="City / Area"
                  value={manualVleForm.vleLocation}
                  onChange={(e) => setManualVleForm({ ...manualVleForm, vleLocation: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:border-violet-500"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-slate-700 mb-1 block">State *</span>
                <input
                  type="text"
                  placeholder="State"
                  value={manualVleForm.vleState}
                  onChange={(e) => setManualVleForm({ ...manualVleForm, vleState: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:border-violet-500"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-slate-700 mb-1 block">PIN Code (6 digits) *</span>
                <input
                  type="text"
                  placeholder="751001"
                  value={manualVleForm.vlePin}
                  onChange={(e) => setManualVleForm({ ...manualVleForm, vlePin: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:border-violet-500"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-slate-700 mb-1 block">Aadhaar (12 digits) *</span>
                <input
                  type="text"
                  placeholder="123456789012"
                  value={manualVleForm.vleAadhaar}
                  onChange={(e) => setManualVleForm({ ...manualVleForm, vleAadhaar: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:border-violet-500"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-slate-700 mb-1 block">PAN (10 characters) *</span>
                <input
                  type="text"
                  placeholder="ABCDE1234F"
                  value={manualVleForm.vlePan}
                  onChange={(e) => setManualVleForm({ ...manualVleForm, vlePan: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:border-violet-500 uppercase"
                />
              </label>
            </div>

            <button
              onClick={handleManualVleSubmit}
              disabled={registeringUser}
              className="w-full py-3 bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs rounded-xl transition shadow-md shadow-violet-500/20 disabled:opacity-50"
            >
              {registeringUser ? "Submitting to PanMitra..." : "Register VLE"}
            </button>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL: Edit / Add Service (Catalogue)                         */}
      {/* ------------------------------------------------------------- */}
      {open && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => !busy && setOpen(false)}
        >
          <div
            className="bg-white rounded-3xl w-full max-w-xl p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5 pb-2 border-b">
              <div>
                <h2 className="font-display text-xl font-bold text-[#0F172A]">
                  {editing ? "Edit Service" : "Add Service"}
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Retailers will see saved changes immediately in their catalog.
                </p>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <Field
                label="Service name"
                value={form.name}
                onChange={(v: any) => setForm({ ...form, name: v })}
              />
              <label className="block">
                <span className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Category
                </span>
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white outline-none focus:border-violet-500"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <div className="sm:col-span-2">
                <Field
                  label="Subcategory (e.g. RC Services, Driving Licence, Voter ID, GST)"
                  value={form.subCategory}
                  onChange={(v: any) => setForm({ ...form, subCategory: v })}
                />
              </div>
              <Field
                label="Customer price (₹)"
                type="number"
                value={form.customerPrice}
                onChange={(v: any) => setForm({ ...form, customerPrice: v })}
              />
              <Field
                label="Retailer commission (₹)"
                type="number"
                value={form.commission}
                onChange={(v: any) => setForm({ ...form, commission: v })}
              />
              <div className="sm:col-span-2">
                <Field
                  label="Processing time"
                  value={form.processingTime}
                  onChange={(v: any) => setForm({ ...form, processingTime: v })}
                />
              </div>
              <div className="sm:col-span-2">
                <Field
                  label="Required documents (comma separated)"
                  value={form.documents}
                  onChange={(v: any) => setForm({ ...form, documents: v })}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block">
                  <span className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Service Status & Visibility
                  </span>
                  <select
                    value={form.status || "active"}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold bg-white outline-none focus:border-violet-500"
                  >
                    <option value="active">Visible / Active (Shown to all retailers)</option>
                    <option value="disabled">Hidden / Disabled (Hidden from retailers)</option>
                  </select>
                </label>
              </div>
            </div>

            {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

            <button
              disabled={busy}
              onClick={saveCatalogService}
              className="mt-6 w-full inline-flex justify-center items-center gap-2 py-3 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-semibold shadow-md shadow-violet-500/20 transition disabled:opacity-50"
            >
              <Save size={16} />
              {busy ? "Saving..." : editing ? "Save Changes" : "Create Service"}
            </button>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL: Quick Price & Commission Editor                         */}
      {/* ------------------------------------------------------------- */}
      {quickPriceModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
          onClick={() => !quickPriceSaving && setQuickPriceModal(null)}
        >
          <div
            className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl border border-slate-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between mb-4 pb-3 border-b border-slate-100">
              <div>
                <span className="text-[10px] font-bold text-violet-600 uppercase tracking-widest flex items-center gap-1">
                  <IndianRupee size={12} />
                  Super Admin Price Setting
                </span>
                <h3 className="font-display text-lg font-bold text-slate-900 mt-0.5">
                  {quickPriceModal.service.name}
                </h3>
                <p className="text-xs text-slate-400 font-mono mt-0.5">
                  {quickPriceModal.service.id} · {quickPriceModal.service.category}
                </p>
              </div>
              <button
                onClick={() => setQuickPriceModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center justify-between">
                  <span>Customer Price (₹)</span>
                  <span className="text-[10px] font-normal text-slate-400">Total citizen application cost</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">₹</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={quickPriceModal.customerPrice}
                    onChange={(e) => setQuickPriceModal({ ...quickPriceModal, customerPrice: Number(e.target.value) })}
                    className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono font-bold text-slate-900 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/10"
                    placeholder="0"
                    autoFocus
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center justify-between">
                  <span>Retailer Commission (₹)</span>
                  <span className="text-[10px] font-normal text-slate-400">Profit margin credited to retailer</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-600 font-bold text-sm">₹</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={quickPriceModal.commission}
                    onChange={(e) => setQuickPriceModal({ ...quickPriceModal, commission: Number(e.target.value) })}
                    className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono font-bold text-emerald-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10"
                    placeholder="0"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between text-xs">
                <span className="text-slate-500 font-medium">Estimated Platform Net:</span>
                <span className="font-mono font-bold text-slate-900">
                  ₹{Math.max(0, (quickPriceModal.customerPrice || 0) - (quickPriceModal.commission || 0)).toFixed(2)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 mt-6">
              <button
                type="button"
                onClick={() => setQuickPriceModal(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 font-bold text-xs transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={quickPriceSaving}
                onClick={handleQuickPriceSave}
                className="flex-1 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs shadow-md shadow-violet-500/20 transition disabled:opacity-50 inline-flex items-center justify-center gap-2"
              >
                <Save size={14} />
                {quickPriceSaving ? "Saving..." : "Save Price"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
