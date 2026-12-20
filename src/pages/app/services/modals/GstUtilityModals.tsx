import { useState } from "react";
import {
  AlertCircle,
  Car,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileCheck,
  FileText,
  Printer,
  RefreshCw,
  Search,
  Shield,
  Smartphone,
  Upload,
  X,
} from "lucide-react";
import { api } from "@/shared/api/client";
import { downloadBase64Pdf, escapeHtml, openBase64Pdf } from "../catalogData";

interface GstUtilityModalsProps {
  gstModalOpen: boolean;
  onCloseGst: () => void;
  passportModalOpen: boolean;
  onClosePassport: () => void;
  ifscModalOpen: boolean;
  onCloseIfsc: () => void;
  billModalOpen: boolean;
  onCloseBill: () => void;
  mobileToRcModalOpen: boolean;
  onCloseMobileToRc: () => void;
  walletBalance: number;
  onBalanceChange: (balance: number) => void;
  onRefreshWallet: () => void;
  getDynamicService: (id: string, fallbackPrice: number) => { price: number; status?: string };
}

export default function GstUtilityModals({
  gstModalOpen,
  onCloseGst,
  passportModalOpen,
  onClosePassport,
  ifscModalOpen,
  onCloseIfsc,
  billModalOpen,
  onCloseBill,
  mobileToRcModalOpen,
  onCloseMobileToRc,
  walletBalance,
  onBalanceChange,
  onRefreshWallet,
  getDynamicService,
}: GstUtilityModalsProps) {
  // GST Details modal states
  const [gstNumber, setGstNumber] = useState("");
  const [gstLoading, setGstLoading] = useState(false);
  const [gstError, setGstError] = useState("");
  const [gstResult, setGstResult] = useState<any>(null);

  // Passport Verification modal states
  const [passportFileNo, setPassportFileNo] = useState("");
  const [passportDob, setPassportDob] = useState("");
  const [passportLoading, setPassportLoading] = useState(false);
  const [passportError, setPassportError] = useState("");
  const [passportResult, setPassportResult] = useState<any>(null);

  // Bank IFSC Details modal states
  const [ifscCode, setIfscCode] = useState("");
  const [ifscLoading, setIfscLoading] = useState(false);
  const [ifscError, setIfscError] = useState("");
  const [ifscResult, setIfscResult] = useState<any>(null);

  // Electricity Bill modal states
  const [billCaNumber, setBillCaNumber] = useState("");
  const [billLoading, setBillLoading] = useState(false);
  const [billError, setBillError] = useState("");
  const [billResultPdf, setBillResultPdf] = useState("");


  // Mobile to RC Find modal states
  const [mobileToRcInput, setMobileToRcInput] = useState("");
  const [mobileToRcLoading, setMobileToRcLoading] = useState(false);
  const [mobileToRcError, setMobileToRcError] = useState("");
  const [mobileToRcResult, setMobileToRcResult] = useState<any>(null);


  const handleGstSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanGst = gstNumber.trim().toUpperCase();
    if (!cleanGst || cleanGst.length !== 15) {
      setGstError("Please enter valid 15-character GSTIN number");
      return;
    }
    const dynamic = getDynamicService("SVC-GST-DETAILS", 10);
    if (dynamic.status === "disabled") {
      setGstError("This service is temporarily disabled by admin.");
      return;
    }
    if (walletBalance < dynamic.price) {
      setGstError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${walletBalance.toFixed(2)}`);
      return;
    }

    setGstLoading(true);
    setGstError("");
    try {
      const res = await api<any>("/apinice/gst-details", {
        method: "POST",
        body: JSON.stringify({ gst: cleanGst }),
      });
      if (res.balance !== undefined) {
        onBalanceChange(res.balance);
      } else {
        onRefreshWallet();
      }
      if (res.details || res.legalName) {
        setGstResult(res);
      } else {
        setGstError("No GSTIN record found for this number.");
      }
    } catch (err: any) {
      setGstError(err.message || "Failed to fetch GST details");
    } finally {
      setGstLoading(false);
    }
  };

  const printGstSlip = (res: any) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;
    const d = res.details || {};
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>GST Registration Details Slip - ${res.gst || gstNumber}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 24px; color: #0f172a; max-width: 650px; margin: auto; }
            .header { text-align: center; border-bottom: 2px solid #4f46e5; padding-bottom: 12px; margin-bottom: 16px; }
            .meta { display: flex; justify-content: space-between; margin-bottom: 16px; font-size: 13px; }
            .table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
            .table td { padding: 8px 12px; border: 1px solid #e2e8f0; font-size: 13px; }
            .table td.label { font-weight: bold; background: #eef2ff; width: 38%; color: #3730a3; }
            .footer { text-align: center; font-size: 11px; color: #64748b; margin-top: 24px; border-top: 1px dashed #cbd5e1; padding-top: 12px; }
            @media print { body { padding: 0; } }
          </style>
        </head>
        <body>
          <div class="header">
            <h2 style="margin:0;color:#3730a3;letter-spacing:0.5px;">LD SERVICE ZONE</h2>
            <p style="margin:4px 0 0;font-size:12px;color:#64748b;">Official E-Governance & Digital Citizen Services Center</p>
            <h3 style="margin:8px 0 0;color:#4f46e5;">Goods and Services Tax (GSTIN) Verification Slip</h3>
          </div>
          <div class="meta">
            <div><strong>GSTIN:</strong> <span style="font-weight:bold;font-size:14px;font-family:monospace;">${res.gst || gstNumber}</span></div>
            <div><strong>Date:</strong> ${new Date().toLocaleString("en-IN")}</div>
          </div>
          <table class="table">
            <tr><td class="label">Legal Name of Business</td><td><strong style="font-size:14px;color:#0f172a;">${d.legalName || res.legalName || "N/A"}</strong></td></tr>
            <tr><td class="label">Trade Name</td><td><strong>${d.tradeName || res.tradeName || "N/A"}</strong></td></tr>
            <tr><td class="label">GST Status</td><td><strong style="color:${(d.status || res.status || "").toLowerCase().includes("active") ? "#16a34a" : "#dc2626"};font-size:14px;">${d.status || res.status || "Active"}</strong></td></tr>
            <tr><td class="label">Constitution of Business</td><td>${d.constitution || "N/A"}</td></tr>
            <tr><td class="label">Taxpayer Type</td><td>${d.taxPayerType || "Regular"}</td></tr>
            <tr><td class="label">Registration Date</td><td>${d.registrationDate || "N/A"}</td></tr>
            <tr><td class="label">Principal Place of Business</td><td>${d.address || "N/A"}</td></tr>
            <tr><td class="label">Transaction Reference</td><td>${res.ledgerId || res.transactionId || "N/A"}</td></tr>
          </table>
          <div class="footer">
            Official GST registration certificate verification slip issued by LD Service Zone via GST Common Portal.<br/>
            Valid for vendor onboarding, e-invoicing, bank KYC, and tax compliance checks.
          </div>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handlePassportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanFileNo = passportFileNo.trim().toUpperCase();
    const cleanDob = passportDob.trim();
    if (!cleanFileNo) {
      setPassportError("Please enter valid Passport File Number (e.g. CA1073849182390)");
      return;
    }
    if (!cleanDob) {
      setPassportError("Please enter Date of Birth (DD-MM-YYYY)");
      return;
    }
    const dynamic = getDynamicService("SVC-PASSPORT-VERIFY", 20);
    if (dynamic.status === "disabled") {
      setPassportError("This service is temporarily disabled by admin.");
      return;
    }
    if (walletBalance < dynamic.price) {
      setPassportError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${walletBalance.toFixed(2)}`);
      return;
    }

    setPassportLoading(true);
    setPassportError("");
    try {
      const res = await api<any>("/apinice/passport-verify", {
        method: "POST",
        body: JSON.stringify({ fileNo: cleanFileNo, dob: cleanDob }),
      });
      if (res.balance !== undefined) {
        onBalanceChange(res.balance);
      } else {
        onRefreshWallet();
      }
      if (res.holderName || res.data) {
        setPassportResult(res);
      } else {
        setPassportError("No passport record found for this file number and DOB.");
      }
    } catch (err: any) {
      setPassportError(err.message || "Failed to verify passport details");
    } finally {
      setPassportLoading(false);
    }
  };

  const printPassportSlip = (res: any) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Passport Verification Slip - ${res.fileNo || passportFileNo}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 24px; color: #0f172a; max-width: 600px; margin: auto; }
            .header { text-align: center; border-bottom: 2px solid #0d9488; padding-bottom: 12px; margin-bottom: 16px; }
            .meta { display: flex; justify-content: space-between; margin-bottom: 16px; font-size: 13px; }
            .table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
            .table td { padding: 8px 12px; border: 1px solid #e2e8f0; font-size: 13px; }
            .table td.label { font-weight: bold; background: #f0fdfa; width: 40%; color: #115e59; }
            .footer { text-align: center; font-size: 11px; color: #64748b; margin-top: 24px; border-top: 1px dashed #cbd5e1; padding-top: 12px; }
            @media print { body { padding: 0; } }
          </style>
        </head>
        <body>
          <div class="header">
            <h2 style="margin:0;color:#115e59;letter-spacing:0.5px;">LD SERVICE ZONE</h2>
            <p style="margin:4px 0 0;font-size:12px;color:#64748b;">Official E-Governance & Digital Citizen Services Center</p>
            <h3 style="margin:8px 0 0;color:#0d9488;">Passport Seva Kendra Verification Slip</h3>
          </div>
          <div class="meta">
            <div><strong>File Number:</strong> <span style="font-weight:bold;font-size:14px;font-family:monospace;">${res.fileNo || passportFileNo}</span></div>
            <div><strong>Date:</strong> ${new Date().toLocaleString("en-IN")}</div>
          </div>
          <table class="table">
            <tr><td class="label">Passport Holder Name</td><td><strong style="font-size:14px;color:#0f172a;">${res.holderName || "N/A"}</strong></td></tr>
            <tr><td class="label">Passport Number</td><td><span style="font-weight:bold;font-family:monospace;font-size:14px;color:#0d9488;">${res.passportNumber || "Dispatched / Active"}</span></td></tr>
            <tr><td class="label">Date of Birth</td><td><strong>${res.dob || passportDob}</strong></td></tr>
            <tr><td class="label">Application / File Date</td><td>${res.applicationDate || "Verified"}</td></tr>
            <tr><td class="label">Verification Status</td><td><strong style="color:#0d9488;">OFFICIALLY VERIFIED</strong></td></tr>
            <tr><td class="label">Transaction Reference</td><td>${res.ledgerId || res.transactionId || "N/A"}</td></tr>
          </table>
          <div class="footer">
            Official Passport Seva verification slip issued by LD Service Zone via Ministry of External Affairs records.<br/>
            Valid for visa submissions, travel verification, and overseas employment KYC.
          </div>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleIfscSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanIfsc = ifscCode.trim().toUpperCase();
    if (!cleanIfsc || cleanIfsc.length !== 11) {
      setIfscError("Please enter valid 11-character Bank IFSC Code (e.g. SBIN0001234)");
      return;
    }
    const dynamic = getDynamicService("SVC-IFSC-DETAILS", 5);
    if (dynamic.status === "disabled") {
      setIfscError("This service is temporarily disabled by admin.");
      return;
    }
    if (walletBalance < dynamic.price) {
      setIfscError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${walletBalance.toFixed(2)}`);
      return;
    }

    setIfscLoading(true);
    setIfscError("");
    try {
      const res = await api<any>("/apinice/ifsc-details", {
        method: "POST",
        body: JSON.stringify({ ifsc: cleanIfsc }),
      });
      if (res.balance !== undefined) {
        onBalanceChange(res.balance);
      } else {
        onRefreshWallet();
      }
      if (res.bank || res.data) {
        setIfscResult(res);
      } else {
        setIfscError("No bank branch record found for this IFSC code.");
      }
    } catch (err: any) {
      setIfscError(err.message || "Failed to lookup bank IFSC details");
    } finally {
      setIfscLoading(false);
    }
  };

  const printIfscSlip = (res: any) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      alert("Please allow popups to print verification slip");
      return;
    }
    const d = res.data || res;
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Bank IFSC Details - ${res.ifsc || ifscCode}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 24px; color: #1e293b; }
            .header { text-align: center; border-bottom: 2px solid #2563eb; padding-bottom: 12px; margin-bottom: 16px; }
            .meta { display: flex; justify-content: space-between; font-size: 12px; color: #64748b; margin-bottom: 16px; }
            .table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
            .table td { padding: 8px 12px; border: 1px solid #e2e8f0; font-size: 13px; }
            .table td.label { font-weight: bold; background: #eff6ff; width: 40%; color: #1e40af; }
            .badge { display: inline-block; padding: 2px 8px; border-radius: 9999px; font-size: 11px; font-weight: bold; background: #dbeafe; color: #1e40af; margin-right: 4px; }
            .footer { text-align: center; font-size: 11px; color: #64748b; margin-top: 24px; border-top: 1px dashed #cbd5e1; padding-top: 12px; }
            @media print { body { padding: 0; } }
          </style>
        </head>
        <body>
          <div class="header">
            <h2 style="margin:0;color:#1e40af;letter-spacing:0.5px;">LD SERVICE ZONE</h2>
            <p style="margin:4px 0 0;font-size:12px;color:#64748b;">Official E-Governance & Digital Financial Services Center</p>
            <h3 style="margin:8px 0 0;color:#2563eb;">Bank Branch & IFSC Verification Slip</h3>
          </div>
          <div class="meta">
            <div><strong>IFSC Code:</strong> <span style="font-weight:bold;font-size:14px;font-family:monospace;color:#2563eb;">${res.ifsc || ifscCode}</span></div>
            <div><strong>Date:</strong> ${new Date().toLocaleString("en-IN")}</div>
          </div>
          <table class="table">
            <tr><td class="label">Bank Name</td><td><strong style="font-size:14px;color:#0f172a;">${d.bank || res.bank || "N/A"}</strong></td></tr>
            <tr><td class="label">Branch Name</td><td><strong>${d.branch || res.branch || "N/A"}</strong></td></tr>
            <tr><td class="label">IFSC Code</td><td><span style="font-family:monospace;font-weight:bold;color:#2563eb;font-size:14px;">${res.ifsc || ifscCode}</span></td></tr>
            <tr><td class="label">MICR Code</td><td><span style="font-family:monospace;font-weight:bold;">${d.micr || res.micr || "N/A"}</span></td></tr>
            <tr><td class="label">Branch Address</td><td>${d.address || res.address || "N/A"}</td></tr>
            <tr><td class="label">City / District</td><td>${d.city || res.city || ""}${d.district || res.district ? `, ${d.district || res.district}` : ""}</td></tr>
            <tr><td class="label">State</td><td>${d.state || res.state || "N/A"}</td></tr>
            <tr><td class="label">Branch Contact</td><td>${d.contact || res.contact || "N/A"}</td></tr>
            <tr><td class="label">Supported Payment Modes</td><td>
              ${(d.imps ?? res.imps) ? '<span class="badge">IMPS ✓</span>' : ''}
              ${(d.neft ?? res.neft) ? '<span class="badge">NEFT ✓</span>' : ''}
              ${(d.rtgs ?? res.rtgs) ? '<span class="badge">RTGS ✓</span>' : ''}
              ${(d.upi ?? res.upi) ? '<span class="badge">UPI ✓</span>' : ''}
            </td></tr>
            <tr><td class="label">Transaction Reference</td><td>${res.ledgerId || res.transactionId || "N/A"}</td></tr>
          </table>
          <div class="footer">
            Official Reserve Bank of India (RBI) Bank Branch & IFSC lookup slip issued by LD Service Zone.<br/>
            Valid for RTGS/NEFT transfers, bank account verification, customer cheque clearing, and DBT mandate setups.
          </div>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleBillSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCa = billCaNumber.trim().toUpperCase();
    if (!cleanCa) {
      setBillError("Please enter valid Consumer / CA Number");
      return;
    }
    const dynamic = getDynamicService("SVC-ELECTRIC-BILL", 15);
    if (dynamic.status === "disabled") {
      setBillError("This service is temporarily disabled by admin.");
      return;
    }
    if (walletBalance < dynamic.price) {
      setBillError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${walletBalance.toFixed(2)}`);
      return;
    }

    setBillLoading(true);
    setBillError("");
    try {
      const res = await api<any>("/apinice/electric-bill-pdf", {
        method: "POST",
        body: JSON.stringify({ caNumber: cleanCa }),
      });
      if (res.balance !== undefined) {
        onBalanceChange(res.balance);
      } else {
        onRefreshWallet();
      }
      if (res.pdf) {
        setBillResultPdf(res.pdf);
      } else {
        setBillError("Bill generated, but no download stream was returned.");
      }
    } catch (err: any) {
      setBillError(err.message || "Failed to download electricity bill PDF");
    } finally {
      setBillLoading(false);
    }
  };


  const handleMobileToRcSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanMobile = mobileToRcInput.trim().replace(/\D/g, "");
    if (!cleanMobile || cleanMobile.length !== 10) {
      setMobileToRcError("Please enter valid 10-digit mobile number");
      return;
    }
    const dynamic = getDynamicService("SVC-MOBILE-TO-RC", 20);
    if (dynamic.status === "disabled") {
      setMobileToRcError("This service is temporarily disabled by admin.");
      return;
    }
    if (walletBalance < dynamic.price) {
      setMobileToRcError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${walletBalance.toFixed(2)}`);
      return;
    }

    setMobileToRcLoading(true);
    setMobileToRcError("");
    try {
      const res = await api<any>("/apinice/mobile-to-rc", {
        method: "POST",
        body: JSON.stringify({ mobile: cleanMobile }),
      });
      if (res.balance !== undefined) {
        onBalanceChange(res.balance);
      } else {
        onRefreshWallet();
      }
      if (res.rcNumbers || res.data?.rc_numbers || res.count !== undefined) {
        setMobileToRcResult(res);
      } else {
        setMobileToRcError("No vehicle RC records found for this mobile number.");
      }
    } catch (err: any) {
      setMobileToRcError(err.message || "Failed to find vehicles from mobile number");
    } finally {
      setMobileToRcLoading(false);
    }
  };

  const printMobileToRcSlip = (res: any) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      alert("Please allow popups to print verification slip");
      return;
    }
    const mob = res.mobile || mobileToRcInput;
    const rcList = res.rcNumbers || res.data?.rc_numbers || [];
    const count = res.count ?? rcList.length;
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Mobile to RC Search - ${escapeHtml(mob)}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 24px; color: #1e293b; }
            .header { text-align: center; border-bottom: 2px solid #2563eb; padding-bottom: 12px; margin-bottom: 16px; }
            .meta { display: flex; justify-content: space-between; font-size: 12px; color: #64748b; margin-bottom: 16px; }
            .badges { display: flex; flex-wrap: wrap; gap: 8px; margin: 16px 0; }
            .badge { background: #eff6ff; border: 1px solid #bfdbfe; color: #1d4ed8; padding: 6px 12px; border-radius: 6px; font-family: monospace; font-weight: bold; font-size: 14px; }
            .table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
            .table td { padding: 9px 12px; border: 1px solid #e2e8f0; font-size: 13px; }
            .table td.label { font-weight: bold; background: #f8fafc; width: 40%; color: #1e40af; }
            .footer { text-align: center; font-size: 11px; color: #64748b; margin-top: 24px; border-top: 1px dashed #cbd5e1; padding-top: 12px; }
            @media print { body { padding: 0; } }
          </style>
        </head>
        <body>
          <div class="header">
            <h2 style="margin:0;color:#1e40af;letter-spacing:0.5px;">LD SERVICE ZONE</h2>
            <p style="margin:4px 0 0;font-size:12px;color:#64748b;">Official E-Governance & Digital Citizen Services Center</p>
            <h3 style="margin:8px 0 0;color:#2563eb;">Mobile Number to Vehicle RC Search Report</h3>
          </div>
          <div class="meta">
            <div><strong>Registered Mobile:</strong> <span style="font-weight:bold;font-size:14px;font-family:monospace;color:#2563eb;">+91 ${escapeHtml(mob)}</span></div>
            <div><strong>Date:</strong> ${new Date().toLocaleString("en-IN")}</div>
          </div>
          <table class="table">
            <tr><td class="label">Total Vehicles Found</td><td><strong style="font-size:15px;color:#2563eb;">${escapeHtml(count)} Registered Vehicle(s)</strong></td></tr>
            <tr><td class="label">Query Mobile Number</td><td><strong>+91 ${escapeHtml(mob)}</strong></td></tr>
            <tr><td class="label">Status</td><td><strong style="color:#16a34a;">RECORD LOCATED & VERIFIED ✓</strong></td></tr>
            <tr><td class="label">Transaction Reference</td><td>${escapeHtml(res.ledgerId || res.transactionId || "N/A")}</td></tr>
          </table>
          <h4 style="margin:16px 0 8px;color:#1e40af;">Registered Vehicle Registration Numbers:</h4>
          <div class="badges">
            ${rcList.map((rc: string) => `<span class="badge">${escapeHtml(rc)}</span>`).join("")}
          </div>
          <div class="footer">
            Official vehicle ownership linkage report issued via Parivahan & Vahan registry by LD Service Zone.<br/>
            Valid for customer documentation and vehicle record tracking.
          </div>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };


  return (
    <>
      {/* Modal 17: GST Number Details Verification */}
      {gstModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto animate-fade-in">
          <div className="relative w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-slate-100 overflow-hidden my-8">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-gradient-to-r from-indigo-50 to-blue-50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-bold text-lg shadow-md shadow-indigo-500/20">
                  💼
                </div>
                <div>
                  <h3 className="font-bold text-[#0F172A] text-base">
                    GST Number Details Verification
                  </h3>
                  <p className="text-xs text-slate-500">
                    Goods and Services Tax Network (GSTN) Lookup
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  onCloseGst();
                  setGstError("");
                  setGstResult(null);
                }}
                className="w-8 h-8 rounded-full bg-white/80 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition"
              >
                ✕
              </button>
            </div>

            {gstError && (
              <div className="mx-6 mt-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
                <span>⚠️</span>
                <span>{gstError}</span>
              </div>
            )}

            {gstResult ? (
              <div className="p-6 space-y-4">
                <div className={`p-4 rounded-2xl border text-center ${(gstResult.status || gstResult.details?.status || "").toLowerCase().includes("active")
                  ? "bg-emerald-50 border-emerald-200"
                  : "bg-amber-50 border-amber-200"
                  }`}>
                  <div className={`w-12 h-12 rounded-full text-white flex items-center justify-center mx-auto mb-2 text-xl shadow ${(gstResult.status || gstResult.details?.status || "").toLowerCase().includes("active")
                    ? "bg-emerald-600"
                    : "bg-amber-600"
                    }`}>
                    {(gstResult.status || gstResult.details?.status || "").toLowerCase().includes("active") ? "✓" : "!"}
                  </div>
                  <h4 className="font-bold text-slate-900 text-base">
                    {gstResult.details?.tradeName || gstResult.tradeName || gstResult.details?.legalName || "Registered Taxpayer"}
                  </h4>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Legal Name: <strong>{gstResult.details?.legalName || gstResult.legalName || "N/A"}</strong>
                  </p>
                  <span className={`inline-block mt-2 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${(gstResult.status || gstResult.details?.status || "").toLowerCase().includes("active")
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-100 text-amber-800"
                    }`}>
                    Status: {gstResult.details?.status || gstResult.status || "Active"}
                  </span>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">GSTIN:</span>
                    <span className="font-mono font-bold text-slate-800">{gstResult.gst || gstNumber}</span>
                  </div>
                  {gstResult.details?.constitution && (
                    <div className="flex justify-between py-1 border-b border-slate-200/60">
                      <span className="text-slate-500">Constitution of Business:</span>
                      <span className="font-bold text-slate-800">{gstResult.details.constitution}</span>
                    </div>
                  )}
                  {gstResult.details?.taxPayerType && (
                    <div className="flex justify-between py-1 border-b border-slate-200/60">
                      <span className="text-slate-500">Taxpayer Type:</span>
                      <span className="font-bold text-slate-800">{gstResult.details.taxPayerType}</span>
                    </div>
                  )}
                  {gstResult.details?.registrationDate && (
                    <div className="flex justify-between py-1 border-b border-slate-200/60">
                      <span className="text-slate-500">Registration Date:</span>
                      <span className="font-bold text-slate-800">{gstResult.details.registrationDate}</span>
                    </div>
                  )}
                  {gstResult.details?.address && (
                    <div className="py-1 border-b border-slate-200/60">
                      <span className="text-slate-500 block mb-0.5">Principal Address:</span>
                      <span className="font-semibold text-slate-800">{gstResult.details.address}</span>
                    </div>
                  )}
                  {gstResult.balance !== undefined && (
                    <div className="flex justify-between py-1">
                      <span className="text-slate-500">Wallet Balance:</span>
                      <span className="font-mono font-bold text-slate-800">
                        ₹{Number(gstResult.balance).toFixed(2)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2 pt-2">
                  <button
                    onClick={() => printGstSlip(gstResult)}
                    className="w-full py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-lg shadow-indigo-600/20 flex items-center justify-center gap-2"
                  >
                    <Printer size={14} /> Print GST Verification Slip
                  </button>
                  <button
                    onClick={() => {
                      setGstResult(null);
                      setGstNumber("");
                      setGstError("");
                    }}
                    className="w-full py-2.5 rounded-2xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs transition"
                  >
                    Check Another GSTIN
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleGstSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    GSTIN Number (15 Characters) *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={15}
                    placeholder="e.g. 24AAACC1206D1ZM"
                    value={gstNumber}
                    onChange={(e) => setGstNumber(e.target.value.toUpperCase().replace(/\s+/g, ""))}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 font-mono text-sm uppercase tracking-wider focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Enter valid 15-character Goods & Services Tax Identification Number.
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
                  disabled={gstLoading || !gstNumber || gstNumber.length !== 15}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-indigo-500/20 transition flex items-center justify-center gap-2"
                >
                  {gstLoading ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      <span>Verifying GSTIN Details...</span>
                    </>
                  ) : (
                    <>
                      <Search size={16} />
                      <span>
                        Pay ₹{getDynamicService("SVC-GST-DETAILS", 10).price.toFixed(2)} & Verify GSTIN
                      </span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Modal 18: Passport Verification */}
      {passportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto animate-fade-in">
          <div className="relative w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-slate-100 overflow-hidden my-8">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-gradient-to-r from-teal-50 to-emerald-50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-teal-600 text-white flex items-center justify-center font-bold text-lg shadow-md shadow-teal-500/20">
                  🛂
                </div>
                <div>
                  <h3 className="font-bold text-[#0F172A] text-base">
                    Passport Details Verification
                  </h3>
                  <p className="text-xs text-slate-500">
                    Ministry of External Affairs (Passport Seva)
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  onClosePassport();
                  setPassportError("");
                  setPassportResult(null);
                }}
                className="w-8 h-8 rounded-full bg-white/80 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition"
              >
                ✕
              </button>
            </div>

            {passportError && (
              <div className="mx-6 mt-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
                <span>⚠️</span>
                <span>{passportError}</span>
              </div>
            )}

            {passportResult ? (
              <div className="p-6 space-y-4">
                <div className="p-4 rounded-2xl bg-teal-50 border border-teal-200 text-center">
                  <div className="w-12 h-12 rounded-full bg-teal-600 text-white flex items-center justify-center mx-auto mb-2 text-xl shadow">
                    ✓
                  </div>
                  <h4 className="font-bold text-teal-950 text-base">
                    {passportResult.holderName || "Verified Passport Holder"}
                  </h4>
                  <p className="text-xs text-teal-700 mt-0.5 font-mono">
                    Passport No: <strong>{passportResult.passportNumber || "Active"}</strong>
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">Passport Holder Name:</span>
                    <span className="font-bold text-slate-800">{passportResult.holderName}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">Passport Number:</span>
                    <span className="font-mono font-bold text-teal-700">{passportResult.passportNumber}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">Passport File Number:</span>
                    <span className="font-mono font-bold text-slate-800">{passportResult.fileNo || passportFileNo}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">Date of Birth:</span>
                    <span className="font-bold text-slate-800">{passportResult.dob || passportDob}</span>
                  </div>
                  {passportResult.applicationDate && (
                    <div className="flex justify-between py-1 border-b border-slate-200/60">
                      <span className="text-slate-500">Application Date:</span>
                      <span className="font-bold text-slate-800">{passportResult.applicationDate}</span>
                    </div>
                  )}
                  {passportResult.balance !== undefined && (
                    <div className="flex justify-between py-1">
                      <span className="text-slate-500">Wallet Balance:</span>
                      <span className="font-mono font-bold text-slate-800">
                        ₹{Number(passportResult.balance).toFixed(2)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2 pt-2">
                  <button
                    onClick={() => printPassportSlip(passportResult)}
                    className="w-full py-3 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-lg shadow-teal-600/20 flex items-center justify-center gap-2"
                  >
                    <Printer size={14} /> Print Passport Slip
                  </button>
                  <button
                    onClick={() => {
                      setPassportResult(null);
                      setPassportFileNo("");
                      setPassportDob("");
                      setPassportError("");
                    }}
                    className="w-full py-2.5 rounded-2xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs transition"
                  >
                    Check Another Passport
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handlePassportSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Passport File Number *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. CA1073849182390"
                    value={passportFileNo}
                    onChange={(e) => setPassportFileNo(e.target.value.toUpperCase().replace(/\s+/g, ""))}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 font-mono text-sm uppercase tracking-wider focus:bg-white focus:outline-none focus:ring-4 focus:ring-teal-100 focus:border-teal-500"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Enter official 15-character Passport Seva Kendra File Number.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Citizen Date of Birth (DD-MM-YYYY) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="DD-MM-YYYY (e.g. 15-08-1990)"
                    value={passportDob}
                    onChange={(e) => setPassportDob(e.target.value.trim())}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 font-mono text-sm focus:bg-white focus:outline-none focus:ring-4 focus:ring-teal-100 focus:border-teal-500"
                  />
                </div>

                <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
                  <span className="font-semibold text-slate-600">Your Wallet Balance:</span>
                  <span className="font-mono font-bold text-slate-900">
                    ₹{walletBalance.toFixed(2)}
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={passportLoading || !passportFileNo || !passportDob}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-teal-500/20 transition flex items-center justify-center gap-2"
                >
                  {passportLoading ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      <span>Verifying Passport Record...</span>
                    </>
                  ) : (
                    <>
                      <Search size={16} />
                      <span>
                        Pay ₹{getDynamicService("SVC-PASSPORT-VERIFY", 20).price.toFixed(2)} & Verify Passport
                      </span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Modal 19: Bank IFSC Code Details */}
      {ifscModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200/80 w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-5 bg-gradient-to-r from-blue-50 via-indigo-50/40 to-slate-50 border-b border-slate-200/80 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-600 text-white flex items-center justify-center text-lg shadow-md shadow-blue-500/20">
                  🏦
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">
                    Bank IFSC Code Lookup
                  </h3>
                  <p className="text-xs text-slate-500">
                    Reserve Bank of India (RBI) Financial Directory
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  onCloseIfsc();
                  setIfscError("");
                  setIfscResult(null);
                }}
                className="w-8 h-8 rounded-full bg-white/80 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition"
              >
                ✕
              </button>
            </div>

            {ifscError && (
              <div className="mx-6 mt-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
                <span>⚠️</span>
                <span>{ifscError}</span>
              </div>
            )}

            {ifscResult ? (
              <div className="p-6 space-y-4 overflow-y-auto">
                <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 text-center">
                  <div className="w-12 h-12 rounded-full bg-blue-600 text-white flex items-center justify-center mx-auto mb-2 text-xl shadow">
                    ✓
                  </div>
                  <h4 className="font-bold text-blue-950 text-base">
                    {ifscResult.bank || "Verified Bank"}
                  </h4>
                  <p className="text-xs text-blue-700 mt-0.5 font-semibold">
                    Branch: {ifscResult.branch || "Main"}
                  </p>
                  <p className="text-xs text-blue-600 font-mono mt-1 font-bold">
                    IFSC: {ifscResult.ifsc || ifscCode}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">Bank Name:</span>
                    <span className="font-bold text-slate-800">{ifscResult.bank}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">Branch Name:</span>
                    <span className="font-bold text-slate-800">{ifscResult.branch}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">IFSC Code:</span>
                    <span className="font-mono font-bold text-blue-700">{ifscResult.ifsc || ifscCode}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">MICR Code:</span>
                    <span className="font-mono font-bold text-slate-800">{ifscResult.micr || "N/A"}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">Branch Address:</span>
                    <span className="font-medium text-slate-800 text-right max-w-[260px]">{ifscResult.address || "N/A"}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">City / District:</span>
                    <span className="font-medium text-slate-800">{ifscResult.city || ""}{ifscResult.district ? `, ${ifscResult.district}` : ""}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">State:</span>
                    <span className="font-medium text-slate-800">{ifscResult.state || "N/A"}</span>
                  </div>
                  {ifscResult.contact && (
                    <div className="flex justify-between py-1 border-b border-slate-200/60">
                      <span className="text-slate-500">Branch Contact:</span>
                      <span className="font-mono text-slate-800">{ifscResult.contact}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">Payment Modes:</span>
                    <div className="flex gap-1">
                      {ifscResult.imps && <span className="px-1.5 py-0.5 text-[10px] bg-emerald-100 text-emerald-800 rounded font-bold">IMPS</span>}
                      {ifscResult.neft && <span className="px-1.5 py-0.5 text-[10px] bg-blue-100 text-blue-800 rounded font-bold">NEFT</span>}
                      {ifscResult.rtgs && <span className="px-1.5 py-0.5 text-[10px] bg-indigo-100 text-indigo-800 rounded font-bold">RTGS</span>}
                      {ifscResult.upi && <span className="px-1.5 py-0.5 text-[10px] bg-teal-100 text-teal-800 rounded font-bold">UPI</span>}
                    </div>
                  </div>
                  {ifscResult.balance !== undefined && (
                    <div className="flex justify-between py-1">
                      <span className="text-slate-500">Wallet Balance:</span>
                      <span className="font-mono font-bold text-slate-800">
                        ₹{Number(ifscResult.balance).toFixed(2)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2 pt-2">
                  <button
                    onClick={() => printIfscSlip(ifscResult)}
                    className="w-full py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-lg shadow-blue-600/20 flex items-center justify-center gap-2"
                  >
                    <Printer size={14} /> Print Bank Slip
                  </button>
                  <button
                    onClick={() => {
                      setIfscResult(null);
                      setIfscCode("");
                      setIfscError("");
                    }}
                    className="w-full py-2.5 rounded-2xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs transition"
                  >
                    Lookup Another IFSC
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleIfscSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    11-Character Bank IFSC Code *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={11}
                    placeholder="e.g. SBIN0001234 or HDFC0000001"
                    value={ifscCode}
                    onChange={(e) => setIfscCode(e.target.value.toUpperCase().replace(/\s+/g, ""))}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 font-mono text-sm uppercase tracking-wider focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Enter any Indian bank IFSC code (e.g. SBI, HDFC, ICICI, PNB, Canara).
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
                  disabled={ifscLoading || !ifscCode || ifscCode.length !== 11}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-blue-500/20 transition flex items-center justify-center gap-2"
                >
                  {ifscLoading ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      <span>Fetching Bank Details...</span>
                    </>
                  ) : (
                    <>
                      <Search size={16} />
                      <span>
                        Pay ₹{getDynamicService("SVC-IFSC-DETAILS", 5).price.toFixed(2)} & Lookup IFSC
                      </span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Modal 20: Electricity Bill PDF Download */}
      {billModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200/80 w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-5 bg-gradient-to-r from-amber-50 via-yellow-50/40 to-slate-50 border-b border-slate-200/80 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-500 text-white flex items-center justify-center text-lg shadow-md shadow-amber-500/20">
                  💡
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">
                    Electricity Bill PDF Download
                  </h3>
                  <p className="text-xs text-slate-500">
                    State Electricity Distribution Utility Services
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  onCloseBill();
                  setBillError("");
                  setBillResultPdf("");
                }}
                className="w-8 h-8 rounded-full bg-white/80 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition"
              >
                ✕
              </button>
            </div>

            {billError && (
              <div className="mx-6 mt-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
                <span>⚠️</span>
                <span>{billError}</span>
              </div>
            )}

            {billResultPdf ? (
              <div className="p-6 space-y-4">
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-center">
                  <div className="w-12 h-12 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto mb-2 text-xl shadow">
                    ✓
                  </div>
                  <h4 className="font-bold text-emerald-950 text-base">
                    Bill PDF Generated Successfully
                  </h4>
                  <p className="text-xs text-emerald-700 mt-0.5 font-mono">
                    Consumer / CA Number: <strong>{billCaNumber}</strong>
                  </p>
                </div>

                <div className="flex flex-col gap-2 pt-2">
                  <a
                    href={billResultPdf}
                    download={`Electricity_Bill_${billCaNumber}.pdf`}
                    className="w-full py-3 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2"
                  >
                    <Download size={14} /> Download Bill PDF
                  </a>
                  <a
                    href={billResultPdf}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-2.5 rounded-2xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center justify-center gap-2 transition"
                  >
                    <ExternalLink size={14} /> View in Browser
                  </a>
                  <button
                    onClick={() => {
                      setBillResultPdf("");
                      setBillCaNumber("");
                      setBillError("");
                    }}
                    className="w-full py-2.5 rounded-2xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs transition"
                  >
                    Download Another Bill
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleBillSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Consumer / CA Number *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 102938475 or 0123456789"
                    value={billCaNumber}
                    onChange={(e) => setBillCaNumber(e.target.value.toUpperCase().replace(/\s+/g, ""))}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 font-mono text-sm uppercase tracking-wider focus:bg-white focus:outline-none focus:ring-4 focus:ring-amber-100 focus:border-amber-500"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Enter the Consumer Number / CA Number printed on the customer electricity bill.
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
                  disabled={billLoading || !billCaNumber}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-amber-500/20 transition flex items-center justify-center gap-2"
                >
                  {billLoading ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      <span>Generating Electricity Bill PDF...</span>
                    </>
                  ) : (
                    <>
                      <Download size={16} />
                      <span>
                        Pay ₹{getDynamicService("SVC-ELECTRIC-BILL", 15).price.toFixed(2)} & Download PDF
                      </span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      )}


      {/* Modal 28: Mobile to RC Find */}
      {mobileToRcModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-white/10 rounded-2xl backdrop-blur-md">
                  <Smartphone className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-lg leading-tight">Mobile to RC Find</h3>
                  <p className="text-xs text-blue-100">Locate vehicle registrations from mobile number</p>
                </div>
              </div>
              <button
                onClick={() => {
                  onCloseMobileToRc();
                  setMobileToRcResult(null);
                  setMobileToRcError("");
                }}
                className="p-2 rounded-full hover:bg-white/10 text-white/80 hover:text-white transition"
              >
                <X size={20} />
              </button>
            </div>

            {mobileToRcError && (
              <div className="mx-6 mt-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{mobileToRcError}</span>
              </div>
            )}

            {mobileToRcResult ? (
              <div className="p-6 space-y-5 overflow-y-auto">
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div>
                    <h4 className="font-bold text-sm text-emerald-900">
                      {mobileToRcResult.count ?? mobileToRcResult.rcNumbers?.length ?? 0} Vehicle(s) Found
                    </h4>
                    <p className="text-xs text-emerald-700">
                      Linked to mobile +91 {mobileToRcResult.mobile || mobileToRcInput}
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block">
                    Registered Vehicle Plates:
                  </label>
                  <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto p-1">
                    {(mobileToRcResult.rcNumbers || mobileToRcResult.data?.rc_numbers || []).map((rc: string, idx: number) => (
                      <div
                        key={idx}
                        className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between font-mono font-bold text-sm text-blue-700"
                      >
                        <span>{rc}</span>
                        <Car size={16} className="text-slate-400" />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => printMobileToRcSlip(mobileToRcResult)}
                    className="flex-1 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-lg shadow-blue-500/20 transition flex items-center justify-center gap-2"
                  >
                    <Printer size={16} />
                    <span>Print Customer Slip</span>
                  </button>
                  <button
                    onClick={() => {
                      setMobileToRcResult(null);
                      setMobileToRcInput("");
                    }}
                    className="px-5 py-3 rounded-2xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs transition"
                  >
                    New Search
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleMobileToRcSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    10-digit Registered Mobile Number *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-3.5 text-slate-400 font-mono text-sm">+91</span>
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      placeholder="9876543210"
                      value={mobileToRcInput}
                      onChange={(e) => setMobileToRcInput(e.target.value.replace(/\D/g, ""))}
                      className="w-full pl-12 pr-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 font-mono text-sm tracking-widest focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500"
                    />
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Searches nationwide Vahan & Parivahan database for all vehicles registered to this mobile.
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
                  disabled={mobileToRcLoading || mobileToRcInput.trim().length !== 10}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-blue-500/20 transition flex items-center justify-center gap-2"
                >
                  {mobileToRcLoading ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      <span>Searching Vahan Registry...</span>
                    </>
                  ) : (
                    <>
                      <Search size={16} />
                      <span>
                        Pay ₹{getDynamicService("SVC-MOBILE-TO-RC", 20).price.toFixed(2)} & Find RC Details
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
