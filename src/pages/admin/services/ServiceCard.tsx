import {
  Building2,
  Clock3,
  IndianRupee,
  Pencil,
  Power,
  PowerOff,
  Trash2,
  Zap,
} from "lucide-react";
import { type Service, getServiceSubCategory, getSubCategoryIcon } from "./adminServicesConfig";

export default function ServiceCard({
  service,
  isApinice,
  isSuperAdmin = true,
  onToggleStatus,
  onEdit,
  onQuickPrice,
  onDelete,
}: {
  service: Service;
  isApinice: boolean;
  isSuperAdmin?: boolean;
  onToggleStatus: () => void;
  onEdit: () => void;
  onQuickPrice: () => void;
  onDelete: () => void;
}) {
  const isHidden = service.status === "disabled";

  return (
    <article
      className={`rounded-2xl border transition-all flex flex-col justify-between group p-5 ${
        isHidden
          ? "bg-slate-50/70 border-rose-200 shadow-none opacity-90"
          : "bg-white border-slate-200 hover:shadow-lg hover:border-slate-300"
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                isHidden
                  ? "bg-rose-50 text-rose-500"
                  : isApinice
                  ? "bg-cyan-50 text-cyan-600"
                  : "bg-violet-50 text-violet-600"
              }`}
            >
              {isApinice ? <Zap size={20} /> : <Building2 size={20} />}
            </div>
            <div>
              <button
                type="button"
                onClick={onToggleStatus}
                disabled={!isSuperAdmin}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider transition border ${
                  !isSuperAdmin ? "opacity-75 cursor-not-allowed" : "cursor-pointer"
                } ${
                  isHidden
                    ? "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100"
                    : "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                }`}
                title={!isSuperAdmin ? "Super Admin access required to toggle visibility" : isHidden ? "Service is currently HIDDEN from retailers. Click to Show." : "Service is VISIBLE to retailers. Click to Hide."}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${isHidden ? "bg-rose-500" : "bg-emerald-500"}`} />
                <span>{isHidden ? "Hidden / Disabled" : "Visible / Active"}</span>
              </button>
              {isApinice && (
                <span className="ml-1.5 inline-block px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-cyan-100 text-cyan-800 border border-cyan-200">
                  APINICE API
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={onToggleStatus}
              className={`p-2 rounded-lg transition ${
                isHidden
                  ? "bg-rose-100 text-rose-700 hover:bg-emerald-100 hover:text-emerald-700"
                  : "bg-emerald-50 text-emerald-600 hover:bg-rose-50 hover:text-rose-600"
              }`}
              title={isHidden ? "Click to Show to Retailers (Activate)" : "Click to Hide from Retailers (Disable)"}
            >
              {isHidden ? <PowerOff size={15} /> : <Power size={15} />}
            </button>
            <button
              onClick={onEdit}
              className="p-2 rounded-lg bg-slate-50 text-slate-500 hover:text-violet-600 hover:bg-violet-50 transition"
              title="Full Edit Service"
            >
              <Pencil size={14} />
            </button>
            {!isApinice && (
              <button
                onClick={onDelete}
                className="p-2 rounded-lg bg-slate-50 text-slate-500 hover:text-red-600 hover:bg-red-50 transition"
                title="Delete Service"
              >
                <Trash2 size={14} />
              </button>
            )}
          </div>
        </div>

        <h2 className="font-bold text-[#0F172A] mt-3.5 text-base leading-snug">
          {service.name}
        </h2>
        <div className="text-xs text-[#64748B] mt-1 flex items-center gap-1.5 flex-wrap">
          <span className="font-semibold text-slate-700">{service.category}</span>
          <span>·</span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium text-[11px] border border-slate-200">
            {getSubCategoryIcon(getServiceSubCategory(service))}
            <span>{getServiceSubCategory(service)}</span>
          </span>
          <span>·</span>
          <span className="font-mono text-[11px] text-slate-400">{service.id}</span>
        </div>

        {/* Pricing Blocks with Quick Price Action */}
        <div className="grid grid-cols-2 gap-2 mt-4">
          <div
            onClick={onQuickPrice}
            className="rounded-xl bg-slate-50 hover:bg-violet-50/50 border border-slate-100 p-2.5 transition cursor-pointer group/price"
            title="Click to quickly change customer price"
          >
            <div className="flex items-center justify-between text-[10px] text-slate-400 font-bold uppercase">
              <span>Customer Price</span>
              <Pencil size={10} className="opacity-0 group-hover/price:opacity-100 text-violet-600 transition" />
            </div>
            <b className="font-mono text-base text-slate-900 mt-0.5 block">
              ₹{service.customerPrice}
            </b>
          </div>

          <div
            onClick={onQuickPrice}
            className="rounded-xl bg-emerald-50/70 hover:bg-emerald-100/50 border border-emerald-100/80 p-2.5 transition cursor-pointer group/comm"
            title="Click to quickly change retailer commission"
          >
            <div className="flex items-center justify-between text-[10px] text-emerald-700 font-bold uppercase">
              <span>Commission</span>
              <Pencil size={10} className="opacity-0 group-hover/comm:opacity-100 text-emerald-700 transition" />
            </div>
            <b className="font-mono text-base text-emerald-700 mt-0.5 block">
              ₹{service.commission}
            </b>
          </div>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-[#64748B]">
        <span className="flex items-center gap-1 text-[11px]">
          <Clock3 size={13} />
          {service.processingTime || "Instant"}
        </span>
        <button
          onClick={onQuickPrice}
          className="inline-flex items-center gap-1 text-[11px] font-bold text-violet-600 hover:text-violet-800 hover:underline"
        >
          <IndianRupee size={12} />
          Edit Price
        </button>
      </div>
    </article>
  );
}

export function Field({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: any;
  onChange: (v: string) => void;
  type?: string;
}) {
  return (
    <label className="block">
      <span className="block text-xs font-semibold text-slate-600 mb-1.5">
        {label}
      </span>
      <input
        type={type}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-violet-500"
      />
    </label>
  );
}

