import { useState } from "react";
import {
  AlertCircle,
  Car,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileCheck,
  Printer,
  RefreshCw,
  Search,
  Smartphone,
  X,
} from "lucide-react";
import { api } from "@/shared/api/client";
import { downloadBase64Pdf, escapeHtml, openBase64Pdf } from "../catalogData";

interface VehicleModalsProps {
  rcModalOpen: boolean;
  onCloseRc: () => void;
  dlModalOpen: boolean;
  onCloseDl: () => void;
  challanModalOpen: boolean;
  onCloseChallan: () => void;
  llModalOpen: boolean;
  onCloseLl: () => void;
  chassisModalOpen: boolean;
  onCloseChassis: () => void;
  rcMobileModalOpen: boolean;
  onCloseRcMobile: () => void;
  walletBalance: number;
  onBalanceChange: (balance: number) => void;
  onRefreshWallet: () => void;
  getDynamicService: (id: string, fallbackPrice: number) => { price: number; status?: string };
}

export default function VehicleModals({
  rcModalOpen,
  onCloseRc,
  dlModalOpen,
  onCloseDl,
  challanModalOpen,
  onCloseChallan,
  llModalOpen,
  onCloseLl,
  chassisModalOpen,
  onCloseChassis,
  rcMobileModalOpen,
  onCloseRcMobile,
  walletBalance,
  onBalanceChange,
  onRefreshWallet,
  getDynamicService,
}: VehicleModalsProps) {
  // RC Print modal states
  const [rcNo, setRcNo] = useState("");
  const [rcCardType, setRcCardType] = useState("2"); // 1=Old, 2=New
  const [rcChipType, setRcChipType] = useState("1"); // 1=Chip, 2=Non-chip
  const [rcLoading, setRcLoading] = useState(false);
  const [rcError, setRcError] = useState("");
  const [rcResultPdf, setRcResultPdf] = useState<string | null>(null);

  // DL Print modal states
  const [dlNo, setDlNo] = useState("");
  const [dlDob, setDlDob] = useState("");
  const [dlCardType, setDlCardType] = useState("1"); // 1=White, 2=Light Blue
  const [dlLoading, setDlLoading] = useState(false);
  const [dlError, setDlError] = useState("");
  const [dlResultPdf, setDlResultPdf] = useState<string | null>(null);


  // Vehicle Challan modal states
  const [challanVehicleNo, setChallanVehicleNo] = useState("");
  const [challanLoading, setChallanLoading] = useState(false);
  const [challanError, setChallanError] = useState("");
  const [challanResult, setChallanResult] = useState<any>(null);


  // Learning Licence (LL) PDF modal states
  const [llId, setLlId] = useState("");
  const [llLoading, setLlLoading] = useState(false);
  const [llError, setLlError] = useState("");
  const [llPdfBase64, setLlPdfBase64] = useState<string | null>(null);


  // Chassis to RC modal states
  const [chassisNo, setChassisNo] = useState("");
  const [chassisLoading, setChassisLoading] = useState(false);
  const [chassisError, setChassisError] = useState("");
  const [chassisResult, setChassisResult] = useState<any>(null);

  // RC to Mobile modal states
  const [rcMobileVehicle, setRcMobileVehicle] = useState("");
  const [rcMobileLoading, setRcMobileLoading] = useState(false);
  const [rcMobileError, setRcMobileError] = useState("");
  const [rcMobileResult, setRcMobileResult] = useState<any>(null);


  const handleRcSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanRc = rcNo.trim().toUpperCase();
    if (!cleanRc) {
      setRcError("Please enter vehicle registration number");
      return;
    }
    const dynamic = getDynamicService("SVC-RC-PRINT", 30);
    if (dynamic.status === "disabled") {
      setRcError("This service is temporarily disabled by admin.");
      return;
    }
    if (walletBalance < dynamic.price) {
      setRcError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${walletBalance.toFixed(2)}`);
      return;
    }

    setRcLoading(true);
    setRcError("");
    try {
      const res = await api<any>("/apinice/rc-print", {
        method: "POST",
        body: JSON.stringify({ rcno: cleanRc, cardtype: rcCardType, chiptype: rcChipType }),
      });
      if (res.balance !== undefined) {
        onBalanceChange(res.balance);
      } else {
        onRefreshWallet();
      }
      if (res.pdf) {
        setRcResultPdf(res.pdf);
      } else {
        setRcError("Document generated, but no download stream was returned.");
      }
    } catch (err: any) {
      setRcError(err.message || "Failed to generate RC print");
    } finally {
      setRcLoading(false);
    }
  };

  const handleDlSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanDl = dlNo.trim().toUpperCase();
    const cleanDob = dlDob.trim();
    if (!cleanDl) {
      setDlError("Please enter driving licence number");
      return;
    }
    if (!cleanDob) {
      setDlError("Please select date of birth");
      return;
    }
    const dynamic = getDynamicService("SVC-DL-PRINT", 25);
    if (dynamic.status === "disabled") {
      setDlError("This service is temporarily disabled by admin.");
      return;
    }
    if (walletBalance < dynamic.price) {
      setDlError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${walletBalance.toFixed(2)}`);
      return;
    }

    setDlLoading(true);
    setDlError("");
    try {
      const res = await api<any>("/apinice/dl-print", {
        method: "POST",
        body: JSON.stringify({ dlno: cleanDl, dob: cleanDob, cardtype: dlCardType }),
      });
      if (res.balance !== undefined) {
        onBalanceChange(res.balance);
      } else {
        onRefreshWallet();
      }
      if (res.pdf) {
        setDlResultPdf(res.pdf);
      } else {
        setDlError("Document generated, but no download stream was returned.");
      }
    } catch (err: any) {
      setDlError(err.message || "Failed to generate Driving Licence print");
    } finally {
      setDlLoading(false);
    }
  };


  const handleChallanSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanVehicle = challanVehicleNo.trim().toUpperCase().replace(/[\s-]/g, "");
    if (!cleanVehicle) {
      setChallanError("Please enter vehicle registration number");
      return;
    }
    const dynamic = getDynamicService("SVC-VEHICLE-CHALLAN", 15);
    if (dynamic.status === "disabled") {
      setChallanError("This service is temporarily disabled by admin.");
      return;
    }
    if (walletBalance < dynamic.price) {
      setChallanError(
        `Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${walletBalance.toFixed(2)}`
      );
      return;
    }

    setChallanLoading(true);
    setChallanError("");
    try {
      const res = await api<any>("/apinice/vehicle-challan", {
        method: "POST",
        body: JSON.stringify({ vehicle: cleanVehicle }),
      });
      if (res.balance !== undefined) {
        onBalanceChange(res.balance);
      } else {
        onRefreshWallet();
      }
      if (res.data) {
        setChallanResult(res.data);
      } else {
        setChallanError("No challan details returned by server.");
      }
    } catch (err: any) {
      setChallanError(err.message || "Failed to check vehicle challan");
    } finally {
      setChallanLoading(false);
    }
  };

  const printChallanSlip = (data: any) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;
    const challansHtml = (data.challans || [])
      .map(
        (c: any, i: number) => `
      <div style="border-bottom:1px solid #e2e8f0;padding:10px 0;">
        <div style="display:flex;justify-content:space-between;font-weight:bold;font-size:13px;">
          <span>#${i + 1} Challan: ${c.challan_no || "N/A"}</span>
          <span style="color:${String(c.challan_status).toLowerCase() === "paid" ? "#059669" : "#dc2626"};">₹${c.challan_amount || 0} (${c.challan_status || "Pending"})</span>
        </div>
        <div style="font-size:12px;color:#475569;margin-top:4px;line-height:1.5;">
          <strong>Offence:</strong> ${c.offences || "Traffic Violation"}<br/>
          <strong>Location / RTO:</strong> ${c.challan_place || ""} ${c.office_name ? "· " + c.office_name : ""}<br/>
          <strong>Date:</strong> ${c.challan_date || "N/A"} ${c.owner_name ? "<br/><strong>Owner:</strong> " + c.owner_name : ""}
        </div>
      </div>
    `
      )
      .join("");

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>e-Challan Report - ${data.vehicleNumber}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 24px; color: #0f172a; max-width: 650px; margin: auto; }
            .header { text-align: center; border-bottom: 2px solid #1e293b; padding-bottom: 12px; margin-bottom: 16px; }
            .meta { display: flex; justify-content: space-between; margin-bottom: 16px; font-size: 13px; }
            .summary { background: #f8fafc; border: 1px solid #e2e8f0; padding: 12px; border-radius: 8px; margin-bottom: 16px; }
            .footer { text-align: center; font-size: 11px; color: #64748b; margin-top: 24px; border-top: 1px dashed #cbd5e1; padding-top: 12px; }
            @media print { body { padding: 0; } }
          </style>
        </head>
        <body>
          <div class="header">
            <h2 style="margin:0;color:#1e293b;letter-spacing:0.5px;">LD SERVICE ZONE</h2>
            <p style="margin:4px 0 0;font-size:12px;color:#64748b;">Official E-Governance & Digital Citizen Services Center</p>
            <h3 style="margin:8px 0 0;color:#d97706;">Vehicle Traffic e-Challan Report</h3>
          </div>
          <div class="meta">
            <div><strong>Vehicle No:</strong> ${data.vehicleNumber}</div>
            <div><strong>Report Date:</strong> ${new Date().toLocaleString("en-IN")}</div>
          </div>
          <div class="summary">
            <div style="font-size:13px;font-weight:bold;margin-bottom:4px;">Challan Status Summary:</div>
            <div style="font-size:13px;">
              Total Challans: <strong>${data.challanCount}</strong> &nbsp;|&nbsp; 
              Total Pending Fine: <strong style="color:${data.totalAmount > 0 ? "#dc2626" : "#059669"};">₹${data.totalAmount}</strong>
            </div>
          </div>
          ${data.challanCount === 0 ? '<div style="padding:20px;background:#ecfdf5;color:#065f46;text-align:center;border-radius:8px;font-weight:bold;font-size:14px;border:1px solid #a7f3d0;">✅ NO PENDING CHALLANS FOUND. VEHICLE RECORD IS 100% CLEAN.</div>' : challansHtml}
          <div class="footer">
            This is a verified computerized electronic enquiry report issued by LD Service Zone.<br/>
            To pay or dispute traffic challans, please visit your local traffic department or the official Parivahan e-Challan portal.
          </div>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };


  const handleLlSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = llId.trim().toUpperCase().replace(/\s+/g, "");
    if (!cleanId) {
      setLlError("Please enter Learning Licence (LL) Number / Application ID");
      return;
    }
    const dynamic = getDynamicService("SVC-LL-PDF", 25);
    if (dynamic.status === "disabled") {
      setLlError("This service is temporarily disabled by admin.");
      return;
    }
    if (walletBalance < dynamic.price) {
      setLlError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${walletBalance.toFixed(2)}`);
      return;
    }

    setLlLoading(true);
    setLlError("");
    try {
      const res = await api<any>("/apinice/ll-pdf", {
        method: "POST",
        body: JSON.stringify({ idNumber: cleanId }),
      });
      if (res.balance !== undefined) {
        onBalanceChange(res.balance);
      } else {
        onRefreshWallet();
      }
      if (res.pdfBase64) {
        setLlPdfBase64(res.pdfBase64);
      } else {
        setLlError("LL document generated, but no download stream was returned.");
      }
    } catch (err: any) {
      setLlError(err.message || "Failed to download Learning Licence PDF");
    } finally {
      setLlLoading(false);
    }
  };

  const handleChassisSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanChassis = chassisNo.trim().toUpperCase().replace(/\s+/g, "");
    if (!cleanChassis) {
      setChassisError("Please enter vehicle chassis number");
      return;
    }
    const dynamic = getDynamicService("SVC-CHASSIS-TO-RC", 60);
    if (dynamic.status === "disabled") {
      setChassisError("This service is temporarily disabled by admin.");
      return;
    }
    if (walletBalance < dynamic.price) {
      setChassisError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${walletBalance.toFixed(2)}`);
      return;
    }

    setChassisLoading(true);
    setChassisError("");
    try {
      const res = await api<any>("/apinice/chassis-to-rc", {
        method: "POST",
        body: JSON.stringify({ chassisNumber: cleanChassis }),
      });
      if (res.balance !== undefined) {
        onBalanceChange(res.balance);
      } else {
        onRefreshWallet();
      }
      if (res.plate) {
        setChassisResult(res);
      } else {
        setChassisError("No vehicle details returned for this chassis number.");
      }
    } catch (err: any) {
      setChassisError(err.message || "Failed to find vehicle details from chassis number");
    } finally {
      setChassisLoading(false);
    }
  };

  const printChassisSlip = (res: any) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;
    const q = res.queryResult || {};
    const loc = res.location?.permanent || res.location?.current || {};
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Chassis Vehicle Search - ${res.plate || "RC"}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 24px; color: #0f172a; max-width: 650px; margin: auto; }
            .header { text-align: center; border-bottom: 2px solid #1e293b; padding-bottom: 12px; margin-bottom: 16px; }
            .meta { display: flex; justify-content: space-between; margin-bottom: 16px; font-size: 13px; }
            .table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
            .table td { padding: 8px 12px; border: 1px solid #e2e8f0; font-size: 13px; }
            .table td.label { font-weight: bold; background: #f8fafc; width: 38%; color: #475569; }
            .footer { text-align: center; font-size: 11px; color: #64748b; margin-top: 24px; border-top: 1px dashed #cbd5e1; padding-top: 12px; }
            @media print { body { padding: 0; } }
          </style>
        </head>
        <body>
          <div class="header">
            <h2 style="margin:0;color:#1e293b;letter-spacing:0.5px;">LD SERVICE ZONE</h2>
            <p style="margin:4px 0 0;font-size:12px;color:#64748b;">Official E-Governance & Digital Citizen Services Center</p>
            <h3 style="margin:8px 0 0;color:#d97706;">Vehicle Chassis to RC Lookup Report</h3>
          </div>
          <div class="meta">
            <div><strong>Vehicle Plate:</strong> <span style="font-size:16px;font-weight:bold;color:#1d4ed8;">${res.plate || "N/A"}</span></div>
            <div><strong>Search Date:</strong> ${new Date().toLocaleString("en-IN")}</div>
          </div>
          <table class="table">
            <tr><td class="label">Chassis Number</td><td><strong style="font-family:monospace;">${chassisNo}</strong></td></tr>
            <tr><td class="label">Registered Owner</td><td><strong>${res.fullName || "N/A"}</strong></td></tr>
            <tr><td class="label">Father / Relative Name</td><td>${res.relationName || "N/A"}</td></tr>
            <tr><td class="label">Registration Date</td><td>${q.reg_date || "N/A"}</td></tr>
            <tr><td class="label">Fitness / RC Expiry</td><td>${q.expiry || "N/A"}</td></tr>
            <tr><td class="label">Registering RTO Office</td><td>${q.rto_office || "N/A"}</td></tr>
            <tr><td class="label">Registration Status</td><td><strong style="color:#059669;">${q.reg_status || "ACTIVE"}</strong></td></tr>
            ${loc.full_address ? `<tr><td class="label">Registered Address</td><td>${loc.full_address}</td></tr>` : ""}
          </table>
          <div class="footer">
            Computerized electronic enquiry search report issued by LD Service Zone.<br/>
            Data verified from Parivahan National Vehicle Registry.
          </div>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleRcMobileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanVehicle = rcMobileVehicle.trim().toUpperCase().replace(/[\s-]/g, "");
    if (!cleanVehicle) {
      setRcMobileError("Please enter vehicle registration number");
      return;
    }
    const dynamic = getDynamicService("SVC-RC-TO-MOBILE", 35);
    if (dynamic.status === "disabled") {
      setRcMobileError("This service is temporarily disabled by admin.");
      return;
    }
    if (walletBalance < dynamic.price) {
      setRcMobileError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${walletBalance.toFixed(2)}`);
      return;
    }

    setRcMobileLoading(true);
    setRcMobileError("");
    try {
      const res = await api<any>("/apinice/rc-to-mobile", {
        method: "POST",
        body: JSON.stringify({ vehicleNumber: cleanVehicle }),
      });
      if (res.balance !== undefined) {
        onBalanceChange(res.balance);
      } else {
        onRefreshWallet();
      }
      if (res.contact || res.fullName) {
        setRcMobileResult(res);
      } else {
        setRcMobileError("No contact mobile found for this vehicle RC.");
      }
    } catch (err: any) {
      setRcMobileError(err.message || "Failed to find registered mobile number from vehicle RC");
    } finally {
      setRcMobileLoading(false);
    }
  };

  const printRcMobileSlip = (res: any) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>RC Mobile Contact Slip - ${rcMobileVehicle}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 24px; color: #0f172a; max-width: 600px; margin: auto; }
            .header { text-align: center; border-bottom: 2px solid #1e293b; padding-bottom: 12px; margin-bottom: 16px; }
            .meta { display: flex; justify-content: space-between; margin-bottom: 16px; font-size: 13px; }
            .table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
            .table td { padding: 8px 12px; border: 1px solid #e2e8f0; font-size: 13px; }
            .table td.label { font-weight: bold; background: #f8fafc; width: 40%; color: #475569; }
            .contact-box { background: #eff6ff; border: 1px solid #bfdbfe; padding: 14px; border-radius: 8px; margin-bottom: 16px; text-align: center; }
            .footer { text-align: center; font-size: 11px; color: #64748b; margin-top: 24px; border-top: 1px dashed #cbd5e1; padding-top: 12px; }
            @media print { body { padding: 0; } }
          </style>
        </head>
        <body>
          <div class="header">
            <h2 style="margin:0;color:#1e293b;letter-spacing:0.5px;">LD SERVICE ZONE</h2>
            <p style="margin:4px 0 0;font-size:12px;color:#64748b;">Official E-Governance & Digital Citizen Services Center</p>
            <h3 style="margin:8px 0 0;color:#2563eb;">Vehicle RC Registered Contact Receipt</h3>
          </div>
          <div class="meta">
            <div><strong>Vehicle Plate:</strong> <span style="font-weight:bold;font-size:15px;">${rcMobileVehicle}</span></div>
            <div><strong>Search Date:</strong> ${new Date().toLocaleString("en-IN")}</div>
          </div>
          <div class="contact-box">
            <span style="font-size:12px;color:#1e40af;font-weight:bold;text-transform:uppercase;letter-spacing:0.5px;">Registered Mobile Number:</span><br/>
            <span style="font-size:22px;font-weight:900;color:#1d4ed8;font-family:monospace;letter-spacing:1px;">${res.contact || "N/A"}</span>
          </div>
          <table class="table">
            <tr><td class="label">Vehicle Owner</td><td><strong>${res.fullName || "N/A"}</strong></td></tr>
            <tr><td class="label">Father / Relative Name</td><td>${res.relationName || "N/A"}</td></tr>
            <tr><td class="label">Vehicle Registration No</td><td><strong>${rcMobileVehicle}</strong></td></tr>
            <tr><td class="label">Transaction Reference</td><td>${res.ledgerId || res.transactionId || "N/A"}</td></tr>
          </table>
          <div class="footer">
            Computerized verification report issued by LD Service Zone. Information retrieved from official vehicle registry records.
          </div>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };


  return (
    <>
      {/* MODAL 1: RC SMART CARD PRINT                                  */}
      {/* ------------------------------------------------------------- */}
      {rcModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#07111F]/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-cyan-50 to-blue-50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-cyan-100 text-cyan-700 flex items-center justify-center text-xl">
                  🚗
                </div>
                <div>
                  <h3 className="font-display font-extrabold text-slate-900 text-lg">RC Smart Card Print</h3>
                  <p className="text-xs text-slate-500">Official Printable RC PDF via Parivahan API</p>
                </div>
              </div>
              <button
                onClick={() => {
                  onCloseRc();
                  setRcError("");
                  setRcResultPdf(null);
                }}
                className="w-8 h-8 rounded-full bg-white text-slate-400 hover:text-slate-600 flex items-center justify-center border border-slate-200"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-cyan-50/60 border border-cyan-100 text-xs">
                <div className="flex items-center gap-2 text-cyan-900">
                  <Clock size={16} className="text-cyan-600" />
                  <span>Instant Verification & PDF Generation</span>
                </div>
                <span className="font-extrabold text-sm text-cyan-700">
                  Fee: ₹{getDynamicService("SVC-RC-PRINT", 30).price.toFixed(2)}
                </span>
              </div>

              {rcError && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle size={16} className="shrink-0 text-rose-500" />
                  <span>{rcError}</span>
                </div>
              )}

              {rcResultPdf ? (
                <div className="space-y-4 py-2">
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-center space-y-2">
                    <CheckCircle2 size={32} className="mx-auto text-emerald-600" />
                    <h4 className="font-bold text-sm">Vehicle RC PDF Generated Successfully!</h4>
                    <p className="text-xs text-emerald-700">
                      RC Smart Card for <strong className="font-mono">{rcNo.toUpperCase()}</strong> is ready to print.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => downloadBase64Pdf(rcResultPdf, `RC_${rcNo.toUpperCase()}.pdf`)}
                      className="py-3 px-4 rounded-2xl bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-cyan-600/20 transition"
                    >
                      <Download size={16} />
                      Download PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => openBase64Pdf(rcResultPdf)}
                      className="py-3 px-4 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg transition"
                    >
                      <Printer size={16} />
                      Open & Print
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setRcResultPdf(null);
                      setRcNo("");
                    }}
                    className="w-full py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 font-semibold text-xs transition"
                  >
                    Print Another Vehicle RC
                  </button>
                </div>
              ) : (
                <form onSubmit={handleRcSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Vehicle Registration Number (RC No) *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. OD02AB1234 or DL01AB1234"
                      value={rcNo}
                      onChange={(e) => setRcNo(e.target.value.toUpperCase().replace(/[\s-]/g, ""))}
                      className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 font-mono text-sm uppercase tracking-wider focus:bg-white focus:outline-none focus:ring-4 focus:ring-cyan-100 focus:border-cyan-500"
                    />
                    <p className="text-[11px] text-slate-400 mt-1">Enter complete vehicle registration number without spaces</p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Card Design Format
                      </label>
                      <select
                        value={rcCardType}
                        onChange={(e) => setRcCardType(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-cyan-500"
                      >
                        <option value="2">New Smart Card Format</option>
                        <option value="1">Classical Format</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Smart Chip Style
                      </label>
                      <select
                        value={rcChipType}
                        onChange={(e) => setRcChipType(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-cyan-500"
                      >
                        <option value="1">With Smart Chip</option>
                        <option value="2">Without Chip</option>
                      </select>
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
                    disabled={rcLoading || !rcNo}
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-cyan-600/20 transition flex items-center justify-center gap-2"
                  >
                    {rcLoading ? (
                      <>
                        <RefreshCw size={16} className="animate-spin" />
                        <span>Verifying & Generating RC PDF...</span>
                      </>
                    ) : (
                      <>
                        <Printer size={16} />
                        <span>Pay ₹{getDynamicService("SVC-RC-PRINT", 30).price.toFixed(2)} & Generate RC PDF</span>
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL 2: DRIVING LICENCE PRINT                                */}
      {/* ------------------------------------------------------------- */}
      {dlModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#07111F]/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-blue-50 to-indigo-50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center text-xl">
                  🛵
                </div>
                <div>
                  <h3 className="font-display font-extrabold text-slate-900 text-lg">Driving Licence Print</h3>
                  <p className="text-xs text-slate-500">Official Printable DL PDF via Sarathi API</p>
                </div>
              </div>
              <button
                onClick={() => {
                  onCloseDl();
                  setDlError("");
                  setDlResultPdf(null);
                }}
                className="w-8 h-8 rounded-full bg-white text-slate-400 hover:text-slate-600 flex items-center justify-center border border-slate-200"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-blue-50/60 border border-blue-100 text-xs">
                <div className="flex items-center gap-2 text-blue-900">
                  <Clock size={16} className="text-blue-600" />
                  <span>Instant Verification & PDF Generation</span>
                </div>
                <span className="font-extrabold text-sm text-blue-700">
                  Fee: ₹{getDynamicService("SVC-DL-PRINT", 25).price.toFixed(2)}
                </span>
              </div>

              {dlError && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle size={16} className="shrink-0 text-rose-500" />
                  <span>{dlError}</span>
                </div>
              )}

              {dlResultPdf ? (
                <div className="space-y-4 py-2">
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-center space-y-2">
                    <CheckCircle2 size={32} className="mx-auto text-emerald-600" />
                    <h4 className="font-bold text-sm">Driving Licence PDF Generated Successfully!</h4>
                    <p className="text-xs text-emerald-700">
                      Smart Card for DL <strong className="font-mono">{dlNo.toUpperCase()}</strong> is ready to print.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => downloadBase64Pdf(dlResultPdf, `DL_${dlNo.toUpperCase()}.pdf`)}
                      className="py-3 px-4 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20 transition"
                    >
                      <Download size={16} />
                      Download PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => openBase64Pdf(dlResultPdf)}
                      className="py-3 px-4 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg transition"
                    >
                      <Printer size={16} />
                      Open & Print
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setDlResultPdf(null);
                      setDlNo("");
                    }}
                    className="w-full py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 font-semibold text-xs transition"
                  >
                    Print Another Driving Licence
                  </button>
                </div>
              ) : (
                <form onSubmit={handleDlSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Driving Licence Number (DL No) *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. OD0220190012345 or DL-0420110012345"
                      value={dlNo}
                      onChange={(e) => setDlNo(e.target.value.toUpperCase())}
                      className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 font-mono text-sm uppercase tracking-wider focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Date of Birth (DOB) *
                      </label>
                      <input
                        type="date"
                        required
                        value={dlDob}
                        onChange={(e) => setDlDob(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Card Color Style
                      </label>
                      <select
                        value={dlCardType}
                        onChange={(e) => setDlCardType(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="1">White Background Style</option>
                        <option value="2">Light Blue Background Style</option>
                      </select>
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
                    disabled={dlLoading || !dlNo || !dlDob}
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-blue-600/20 transition flex items-center justify-center gap-2"
                  >
                    {dlLoading ? (
                      <>
                        <RefreshCw size={16} className="animate-spin" />
                        <span>Verifying & Generating DL PDF...</span>
                      </>
                    ) : (
                      <>
                        <Printer size={16} />
                        <span>Pay ₹{getDynamicService("SVC-DL-PRINT", 25).price.toFixed(2)} & Generate DL PDF</span>
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}

      {/* MODAL 4: VEHICLE E-CHALLAN CHECK                               */}
      {/* ------------------------------------------------------------- */}
      {challanModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#07111F]/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] flex flex-col">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-amber-50 to-orange-50 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center text-xl">
                  🚨
                </div>
                <div>
                  <h3 className="font-display font-extrabold text-slate-900 text-lg">Vehicle e-Challan Check</h3>
                  <p className="text-xs text-slate-500">Live Traffic Violation & Pending Fine Enquiry</p>
                </div>
              </div>
              <button
                onClick={() => {
                  onCloseChallan();
                  setChallanError("");
                  setChallanResult(null);
                }}
                className="w-8 h-8 rounded-full bg-white text-slate-400 hover:text-slate-600 flex items-center justify-center border border-slate-200"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto">
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-amber-50/60 border border-amber-100 text-xs">
                <div className="flex items-center gap-2 text-amber-900">
                  <Clock size={16} className="text-amber-600" />
                  <span>Real-time Traffic Police & Parivahan Database Lookup</span>
                </div>
                <span className="font-extrabold text-sm text-amber-700">
                  Fee: ₹{getDynamicService("SVC-VEHICLE-CHALLAN", 15).price.toFixed(2)}
                </span>
              </div>

              {challanError && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle size={16} className="shrink-0 text-rose-500" />
                  <span>{challanError}</span>
                </div>
              )}

              {challanResult ? (
                <div className="space-y-4 py-1">
                  {challanResult.challanCount === 0 ? (
                    <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-center space-y-2">
                      <CheckCircle2 size={36} className="mx-auto text-emerald-600" />
                      <h4 className="font-bold text-base">Vehicle is 100% Clean!</h4>
                      <p className="text-xs text-emerald-700">
                        No pending challans or fines found for <strong className="font-mono">{challanResult.vehicleNumber}</strong>.
                      </p>
                    </div>
                  ) : (
                    <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <AlertCircle size={20} className="text-rose-600" />
                          <h4 className="font-bold text-sm">
                            {challanResult.challanCount} Pending Challan{challanResult.challanCount > 1 ? "s" : ""} Found
                          </h4>
                        </div>
                        <span className="font-extrabold text-base text-rose-700 font-mono">
                          Total: ₹{challanResult.totalAmount}
                        </span>
                      </div>
                      <p className="text-xs text-rose-700">
                        Vehicle <strong className="font-mono">{challanResult.vehicleNumber}</strong> has pending traffic violation fines.
                      </p>
                    </div>
                  )}

                  {/* List of Challans */}
                  {challanResult.challans && challanResult.challans.length > 0 && (
                    <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                      {challanResult.challans.map((c: any, idx: number) => (
                        <div key={idx} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-bold text-slate-800">
                              #{idx + 1} {c.challan_no || "Challan Record"}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${String(c.challan_status).toLowerCase() === "paid"
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-rose-100 text-rose-800"
                                }`}
                            >
                              ₹{c.challan_amount || 0} · {c.challan_status || "Pending"}
                            </span>
                          </div>
                          <div className="text-slate-600 text-[11px] space-y-0.5">
                            <div><strong className="text-slate-700">Offence:</strong> {c.offences || "Traffic rule violation"}</div>
                            <div><strong className="text-slate-700">Location:</strong> {c.challan_place || "N/A"} {c.office_name ? `(${c.office_name})` : ""}</div>
                            {c.challan_date && <div><strong className="text-slate-700">Date:</strong> {c.challan_date}</div>}
                            {c.owner_name && <div><strong className="text-slate-700">Owner:</strong> {c.owner_name}</div>}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => printChallanSlip(challanResult)}
                      className="py-3 px-4 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg transition"
                    >
                      <Printer size={16} />
                      Print Challan Slip
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setChallanResult(null);
                        setChallanVehicleNo("");
                      }}
                      className="py-3 px-4 rounded-2xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center justify-center gap-2 transition"
                    >
                      Check Another
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleChallanSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Vehicle Registration Number *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. OD02AB1234, DL01AB9999, HR03AM4335"
                      value={challanVehicleNo}
                      onChange={(e) => setChallanVehicleNo(e.target.value.toUpperCase().replace(/\s+/g, ""))}
                      className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 font-mono text-sm tracking-wider uppercase focus:bg-white focus:outline-none focus:ring-4 focus:ring-amber-100 focus:border-amber-500"
                    />
                    <p className="text-[11px] text-slate-400 mt-1">
                      Enter full vehicle registration number without spaces or special symbols.
                    </p>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
                    <span className="font-semibold text-slate-600">Your Wallet Balance:</span>
                    <span className="font-mono font-bold text-slate-900">
                      ₹{walletBalance.toFixed(2)}
                    </span>
                  </div>

                  <button
                    type="submit"
                    disabled={challanLoading || !challanVehicleNo}
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-amber-500/20 transition flex items-center justify-center gap-2"
                  >
                    {challanLoading ? (
                      <>
                        <RefreshCw size={16} className="animate-spin" />
                        <span>Fetching Live Challan Records...</span>
                      </>
                    ) : (
                      <>
                        <Printer size={16} />
                        <span>Pay ₹{getDynamicService("SVC-VEHICLE-CHALLAN", 15).price.toFixed(2)} & Check Challans</span>
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}


      {/* MODAL 9: LEARNING LICENCE (LL) PDF */}
      {llModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => {
                onCloseLl();
                setLlError("");
                setLlPdfBase64(null);
                setLlId("");
              }}
              className="absolute top-5 right-5 p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition"
            >
              <X size={20} />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-12 h-12 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center text-2xl shadow-inner">
                📜
              </div>
              <div>
                <h3 className="font-extrabold text-lg text-slate-900">Learning Licence (LL) PDF</h3>
                <p className="text-xs text-slate-500">
                  Fee: ₹{getDynamicService("SVC-LL-PDF", 25).price.toFixed(2)} · Official Sarathi LL Download
                </p>
              </div>
            </div>

            {llError && (
              <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0 text-rose-500" />
                <span>{llError}</span>
              </div>
            )}

            {llPdfBase64 ? (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200 text-sky-900 space-y-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 size={20} className="text-sky-600" />
                      <h4 className="font-bold text-sm">Learning Licence Generated!</h4>
                    </div>
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-full bg-sky-200 text-sky-900">
                      {llId}
                    </span>
                  </div>
                  <p className="text-xs text-sky-700">
                    Your official Learning Licence document PDF is ready for download.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => downloadBase64Pdf(llPdfBase64, `Learning-Licence-${llId}.pdf`)}
                    className="col-span-2 py-3.5 px-4 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-sky-600/20 transition"
                  >
                    <Download size={16} />
                    Download Learning Licence PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLlPdfBase64(null);
                      setLlId("");
                    }}
                    className="col-span-2 py-2.5 rounded-2xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs transition"
                  >
                    Download Another Licence
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleLlSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Learning Licence Number / Application ID *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. DL0420230000000, OD02LL12345"
                    value={llId}
                    onChange={(e) => setLlId(e.target.value.toUpperCase().replace(/\s+/g, ""))}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 font-mono text-sm tracking-wider uppercase focus:bg-white focus:outline-none focus:ring-4 focus:ring-sky-100 focus:border-sky-500"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Enter Sarathi Learning Licence number or application reference ID.
                  </p>
                </div>

                <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
                  <span className="font-semibold text-slate-600">Your Wallet Balance:</span>
                  <span className="font-mono font-bold text-slate-900">
                    ₹{walletBalance.toFixed(2)}
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={llLoading || !llId}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-700 hover:to-blue-700 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-sky-500/20 transition flex items-center justify-center gap-2"
                >
                  {llLoading ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      <span>Fetching Learning Licence PDF...</span>
                    </>
                  ) : (
                    <>
                      <Download size={16} />
                      <span>
                        Pay ₹{getDynamicService("SVC-LL-PDF", 25).price.toFixed(2)} & Download LL
                      </span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* MODAL 10: CHASSIS NUMBER TO RC DETAILS */}
      {chassisModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => {
                onCloseChassis();
                setChassisError("");
                setChassisResult(null);
                setChassisNo("");
              }}
              className="absolute top-5 right-5 p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition"
            >
              <X size={20} />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center text-2xl shadow-inner">
                🔍
              </div>
              <div>
                <h3 className="font-extrabold text-lg text-slate-900">Chassis to RC Details</h3>
                <p className="text-xs text-slate-500">
                  Fee: ₹{getDynamicService("SVC-CHASSIS-TO-RC", 60).price.toFixed(2)} · Instant Parivahan Vehicle Lookup
                </p>
              </div>
            </div>

            {chassisError && (
              <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0 text-rose-500" />
                <span>{chassisError}</span>
              </div>
            )}

            {chassisResult ? (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 space-y-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 size={20} className="text-amber-600" />
                      <h4 className="font-bold text-sm">Vehicle Record Found!</h4>
                    </div>
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-full bg-amber-200 text-amber-900">
                      Matched
                    </span>
                  </div>
                  <div className="text-xs text-amber-800 pt-1 flex items-center justify-between">
                    <span>Registration Plate:</span>
                    <span className="font-mono font-black text-base text-blue-700">{chassisResult.plate}</span>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs space-y-2">
                  <div className="flex justify-between py-1 border-b border-slate-200">
                    <span className="text-slate-500">Registered Owner:</span>
                    <span className="font-bold text-slate-900">{chassisResult.fullName || "N/A"}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200">
                    <span className="text-slate-500">Relative / Father Name:</span>
                    <span className="font-semibold text-slate-800">{chassisResult.relationName || "N/A"}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200">
                    <span className="text-slate-500">Chassis Number:</span>
                    <span className="font-mono font-semibold text-slate-800">{chassisNo}</span>
                  </div>
                  {chassisResult.queryResult?.reg_date && (
                    <div className="flex justify-between py-1 border-b border-slate-200">
                      <span className="text-slate-500">Registration Date:</span>
                      <span className="font-semibold text-slate-800">{chassisResult.queryResult.reg_date}</span>
                    </div>
                  )}
                  {chassisResult.queryResult?.expiry && (
                    <div className="flex justify-between py-1 border-b border-slate-200">
                      <span className="text-slate-500">Fitness / Expiry Date:</span>
                      <span className="font-semibold text-slate-800">{chassisResult.queryResult.expiry}</span>
                    </div>
                  )}
                  {chassisResult.queryResult?.rto_office && (
                    <div className="flex justify-between py-1 border-b border-slate-200">
                      <span className="text-slate-500">RTO Office:</span>
                      <span className="font-semibold text-slate-800">{chassisResult.queryResult.rto_office}</span>
                    </div>
                  )}
                  {chassisResult.location?.permanent?.full_address && (
                    <div className="flex justify-between py-1">
                      <span className="text-slate-500">Registered Address:</span>
                      <span className="font-semibold text-slate-800 text-right max-w-[65%]">{chassisResult.location.permanent.full_address}</span>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => printChassisSlip(chassisResult)}
                    className="py-3 px-4 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-amber-600/20 transition"
                  >
                    <Printer size={16} />
                    Print Vehicle Slip
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setChassisResult(null);
                      setChassisNo("");
                    }}
                    className="py-3 px-4 rounded-2xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center justify-center gap-2 transition"
                  >
                    Search Another
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleChassisSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Vehicle Chassis Number *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. MBLJFW240GH09017, MA3ER... (17 chars)"
                    value={chassisNo}
                    onChange={(e) => setChassisNo(e.target.value.toUpperCase().replace(/\s+/g, ""))}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 font-mono text-sm tracking-wider uppercase focus:bg-white focus:outline-none focus:ring-4 focus:ring-amber-100 focus:border-amber-500"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Enter the complete 17-digit chassis number stamped on the vehicle.
                  </p>
                </div>

                <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
                  <span className="font-semibold text-slate-600">Your Wallet Balance:</span>
                  <span className="font-mono font-bold text-slate-900">
                    ₹{walletBalance.toFixed(2)}
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={chassisLoading || !chassisNo}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-amber-500/20 transition flex items-center justify-center gap-2"
                >
                  {chassisLoading ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      <span>Searching Vehicle Registry...</span>
                    </>
                  ) : (
                    <>
                      <Search size={16} />
                      <span>
                        Pay ₹{getDynamicService("SVC-CHASSIS-TO-RC", 60).price.toFixed(2)} & Find RC
                      </span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* MODAL 11: RC TO MOBILE SEARCH */}
      {rcMobileModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => {
                onCloseRcMobile();
                setRcMobileError("");
                setRcMobileResult(null);
                setRcMobileVehicle("");
              }}
              className="absolute top-5 right-5 p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition"
            >
              <X size={20} />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center text-2xl shadow-inner">
                📞
              </div>
              <div>
                <h3 className="font-extrabold text-lg text-slate-900">RC to Mobile Number Search</h3>
                <p className="text-xs text-slate-500">
                  Fee: ₹{getDynamicService("SVC-RC-TO-MOBILE", 35).price.toFixed(2)} · Instant Registered Owner Mobile Lookup
                </p>
              </div>
            </div>

            {rcMobileError && (
              <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0 text-rose-500" />
                <span>{rcMobileError}</span>
              </div>
            )}

            {rcMobileResult ? (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 text-blue-900 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 size={20} className="text-blue-600" />
                      <h4 className="font-bold text-sm">Owner Contact Found!</h4>
                    </div>
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-full bg-blue-200 text-blue-900">
                      {rcMobileVehicle}
                    </span>
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-blue-200 text-center">
                    <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Registered Mobile Number</span>
                    <div className="font-mono font-black text-2xl text-blue-700 tracking-wider mt-0.5">
                      {rcMobileResult.contact || "Not Available"}
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs space-y-2">
                  <div className="flex justify-between py-1 border-b border-slate-200">
                    <span className="text-slate-500">Vehicle Owner:</span>
                    <span className="font-bold text-slate-900">{rcMobileResult.fullName || "N/A"}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200">
                    <span className="text-slate-500">Father / Relative:</span>
                    <span className="font-semibold text-slate-800">{rcMobileResult.relationName || "N/A"}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-500">Vehicle Registration:</span>
                    <span className="font-mono font-bold text-slate-800">{rcMobileVehicle}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => printRcMobileSlip(rcMobileResult)}
                    className="py-3 px-4 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20 transition"
                  >
                    <Printer size={16} />
                    Print Receipt
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRcMobileResult(null);
                      setRcMobileVehicle("");
                    }}
                    className="py-3 px-4 rounded-2xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center justify-center gap-2 transition"
                  >
                    Search Another
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleRcMobileSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Vehicle Registration Number *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. OD02AB1234, BR01AB2254"
                    value={rcMobileVehicle}
                    onChange={(e) => setRcMobileVehicle(e.target.value.toUpperCase().replace(/\s+/g, ""))}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 font-mono text-sm tracking-wider uppercase focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Enter the vehicle plate number without spaces or special symbols.
                  </p>
                </div>

                <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
                  <span className="font-semibold text-slate-600">Your Wallet Balance:</span>
                  <span className="font-mono font-bold text-slate-900">
                    ₹{walletBalance.toFixed(2)}
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={rcMobileLoading || !rcMobileVehicle}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-blue-500/20 transition flex items-center justify-center gap-2"
                >
                  {rcMobileLoading ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      <span>Searching Registered Contact...</span>
                    </>
                  ) : (
                    <>
                      <Smartphone size={16} />
                      <span>
                        Pay ₹{getDynamicService("SVC-RC-TO-MOBILE", 35).price.toFixed(2)} & Find Mobile
                      </span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

    </>
  );
}
