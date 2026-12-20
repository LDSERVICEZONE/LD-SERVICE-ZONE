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

interface PanGstUtilityModalsProps {
  gstModalOpen: boolean;
  onCloseGst: () => void;
  passportModalOpen: boolean;
  onClosePassport: () => void;
  ifscModalOpen: boolean;
  onCloseIfsc: () => void;
  billModalOpen: boolean;
  onCloseBill: () => void;
  panFindModalOpen: boolean;
  onClosePanFind: () => void;
  panDetailsModalOpen: boolean;
  onClosePanDetails: () => void;
  gstToPanModalOpen: boolean;
  onCloseGstToPan: () => void;
  panToGstModalOpen: boolean;
  onClosePanToGst: () => void;
  panToAadhaarModalOpen: boolean;
  onClosePanToAadhaar: () => void;
  mobileToRcModalOpen: boolean;
  onCloseMobileToRc: () => void;
  panAddressModalOpen: boolean;
  onClosePanAddress: () => void;
  panOcrModalOpen: boolean;
  onClosePanOcr: () => void;
  walletBalance: number;
  onBalanceChange: (balance: number) => void;
  onRefreshWallet: () => void;
  getDynamicService: (id: string, fallbackPrice: number) => { price: number; status?: string };
}

export default function PanGstUtilityModals({
  gstModalOpen,
  onCloseGst,
  passportModalOpen,
  onClosePassport,
  ifscModalOpen,
  onCloseIfsc,
  billModalOpen,
  onCloseBill,
  panFindModalOpen,
  onClosePanFind,
  panDetailsModalOpen,
  onClosePanDetails,
  gstToPanModalOpen,
  onCloseGstToPan,
  panToGstModalOpen,
  onClosePanToGst,
  panToAadhaarModalOpen,
  onClosePanToAadhaar,
  mobileToRcModalOpen,
  onCloseMobileToRc,
  panAddressModalOpen,
  onClosePanAddress,
  panOcrModalOpen,
  onClosePanOcr,
  walletBalance,
  onBalanceChange,
  onRefreshWallet,
  getDynamicService,
}: PanGstUtilityModalsProps) {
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

  // Instant PAN Find modal states
  const [panFindAadhaar, setPanFindAadhaar] = useState("");
  const [panFindLoading, setPanFindLoading] = useState(false);
  const [panFindError, setPanFindError] = useState("");
  const [panFindResult, setPanFindResult] = useState<any>(null);

  // PAN Details Verification modal states
  const [panDetailsNo, setPanDetailsNo] = useState("");
  const [panDetailsLoading, setPanDetailsLoading] = useState(false);
  const [panDetailsError, setPanDetailsError] = useState("");
  const [panDetailsResult, setPanDetailsResult] = useState<any>(null);

  // GST to PAN Verification modal states
  const [gstToPanInput, setGstToPanInput] = useState("");
  const [gstToPanLoading, setGstToPanLoading] = useState(false);
  const [gstToPanError, setGstToPanError] = useState("");
  const [gstToPanResult, setGstToPanResult] = useState<any>(null);

  // PAN to GST Verification modal states
  const [panToGstInput, setPanToGstInput] = useState("");
  const [panToGstLoading, setPanToGstLoading] = useState(false);
  const [panToGstError, setPanToGstError] = useState("");
  const [panToGstResult, setPanToGstResult] = useState<any>(null);

  // PAN to Aadhaar Find modal states
  const [panToAadhaarInput, setPanToAadhaarInput] = useState("");
  const [panToAadhaarLoading, setPanToAadhaarLoading] = useState(false);
  const [panToAadhaarError, setPanToAadhaarError] = useState("");
  const [panToAadhaarResult, setPanToAadhaarResult] = useState<any>(null);

  // Mobile to RC Find modal states
  const [mobileToRcInput, setMobileToRcInput] = useState("");
  const [mobileToRcLoading, setMobileToRcLoading] = useState(false);
  const [mobileToRcError, setMobileToRcError] = useState("");
  const [mobileToRcResult, setMobileToRcResult] = useState<any>(null);

  // PAN Card Address Details modal states
  const [panAddressInput, setPanAddressInput] = useState("");
  const [panAddressLoading, setPanAddressLoading] = useState(false);
  const [panAddressError, setPanAddressError] = useState("");
  const [panAddressResult, setPanAddressResult] = useState<any>(null);

  // PAN Card Details by PAN Image (OCR) modal states
  const [panOcrPhotoBase64, setPanOcrPhotoBase64] = useState("");
  const [panOcrPhotoFileName, setPanOcrPhotoFileName] = useState("");
  const [panOcrLoading, setPanOcrLoading] = useState(false);
  const [panOcrError, setPanOcrError] = useState("");
  const [panOcrResult, setPanOcrResult] = useState<any>(null);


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

  const handlePanFindSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanAadhaar = panFindAadhaar.trim().replace(/\s+/g, "");
    if (!cleanAadhaar || cleanAadhaar.length !== 12 || !/^\d{12}$/.test(cleanAadhaar)) {
      setPanFindError("Please enter valid 12-digit Aadhaar number");
      return;
    }
    const dynamic = getDynamicService("SVC-PAN-FIND", 20);
    if (dynamic.status === "disabled") {
      setPanFindError("This service is temporarily disabled by admin.");
      return;
    }
    if (walletBalance < dynamic.price) {
      setPanFindError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${walletBalance.toFixed(2)}`);
      return;
    }

    setPanFindLoading(true);
    setPanFindError("");
    try {
      const res = await api<any>("/apinice/find-pan", {
        method: "POST",
        body: JSON.stringify({ aadhaarNo: cleanAadhaar }),
      });
      if (res.balance !== undefined) {
        onBalanceChange(res.balance);
      } else {
        onRefreshWallet();
      }
      if (res.panNumber || res.data?.pan_number) {
        setPanFindResult(res);
      } else {
        setPanFindError("No PAN card record found for this Aadhaar number.");
      }
    } catch (err: any) {
      setPanFindError(err.message || "Failed to find PAN number");
    } finally {
      setPanFindLoading(false);
    }
  };

  const printPanFindSlip = (res: any) => {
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
          <title>PAN Find Verification - ${res.panNumber || d.pan_number}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 24px; color: #1e293b; }
            .header { text-align: center; border-bottom: 2px solid #4f46e5; padding-bottom: 12px; margin-bottom: 16px; }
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
            <h3 style="margin:8px 0 0;color:#4f46e5;">PAN Number Find & Verification Slip</h3>
          </div>
          <div class="meta">
            <div><strong>Aadhaar Number:</strong> <span style="font-weight:bold;font-size:14px;font-family:monospace;">${res.maskedAadhaar || ("XXXX-XXXX-" + panFindAadhaar.slice(-4))}</span></div>
            <div><strong>Date:</strong> ${new Date().toLocaleString("en-IN")}</div>
          </div>
          <table class="table">
            <tr><td class="label">Permanent Account Number (PAN)</td><td><strong style="font-size:18px;color:#16a34a;font-family:monospace;letter-spacing:1px;">${res.panNumber || d.pan_number || "N/A"}</strong></td></tr>
            <tr><td class="label">Cardholder Full Name</td><td><strong style="font-size:14px;color:#0f172a;">${res.fullName || d.full_name || "Verified Citizen"}</strong></td></tr>
            <tr><td class="label">Linked Aadhaar</td><td><span style="font-family:monospace;font-weight:bold;">${res.maskedAadhaar || ("XXXX-XXXX-" + panFindAadhaar.slice(-4))}</span></td></tr>
            <tr><td class="label">Verification Status</td><td><strong style="color:#16a34a;">OFFICIALLY LINKED & VERIFIED</strong></td></tr>
            <tr><td class="label">Transaction Reference</td><td>${res.ledgerId || res.transactionId || "N/A"}</td></tr>
          </table>
          <div class="footer">
            Official PAN Find receipt slip issued by LD Service Zone via Income Tax Department database records.<br/>
            Valid for banking, KYC update, PAN reprint submission, and official record verification.
          </div>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handlePanDetailsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPan = panDetailsNo.trim().toUpperCase().replace(/\s+/g, "");
    if (!cleanPan || !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(cleanPan)) {
      setPanDetailsError("Please enter valid 10-character PAN number (e.g. ABCDE1234F)");
      return;
    }
    const dynamic = getDynamicService("SVC-PAN-DETAILS", 15);
    if (dynamic.status === "disabled") {
      setPanDetailsError("This service is temporarily disabled by admin.");
      return;
    }
    if (walletBalance < dynamic.price) {
      setPanDetailsError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${walletBalance.toFixed(2)}`);
      return;
    }

    setPanDetailsLoading(true);
    setPanDetailsError("");
    try {
      const res = await api<any>("/apinice/pan-details", {
        method: "POST",
        body: JSON.stringify({ panNo: cleanPan }),
      });
      if (res.balance !== undefined) {
        onBalanceChange(res.balance);
      } else {
        onRefreshWallet();
      }
      if (res.name || res.data?.name) {
        setPanDetailsResult(res);
      } else {
        setPanDetailsError("No PAN card record found for this PAN number.");
      }
    } catch (err: any) {
      setPanDetailsError(err.message || "Failed to verify PAN details");
    } finally {
      setPanDetailsLoading(false);
    }
  };

  const printPanDetailsSlip = (res: any) => {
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
          <title>PAN Details Verification - ${res.panNumber || panDetailsNo}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 24px; color: #1e293b; }
            .header { text-align: center; border-bottom: 2px solid #6366f1; padding-bottom: 12px; margin-bottom: 16px; }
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
            <h3 style="margin:8px 0 0;color:#6366f1;">Income Tax PAN Details Verification Slip</h3>
          </div>
          <div class="meta">
            <div><strong>PAN Number:</strong> <span style="font-weight:bold;font-size:14px;font-family:monospace;color:#6366f1;">${res.panNumber || panDetailsNo}</span></div>
            <div><strong>Date:</strong> ${new Date().toLocaleString("en-IN")}</div>
          </div>
          <table class="table">
            <tr><td class="label">Permanent Account Number (PAN)</td><td><strong style="font-size:16px;color:#6366f1;font-family:monospace;letter-spacing:1px;">${res.panNumber || panDetailsNo}</strong></td></tr>
            <tr><td class="label">Cardholder Full Name</td><td><strong style="font-size:14px;color:#0f172a;">${d.name || res.name || "N/A"}</strong></td></tr>
            <tr><td class="label">Father's Name</td><td><strong>${d.fatherName || d.father || res.fatherName || "N/A"}</strong></td></tr>
            <tr><td class="label">Date of Birth</td><td>${d.dob || res.dob || "N/A"}</td></tr>
            <tr><td class="label">Gender</td><td>${d.gender || res.gender || "N/A"}</td></tr>
            <tr><td class="label">PAN Status</td><td><strong style="color:#16a34a;">OFFICIALLY VERIFIED & ACTIVE ✓</strong></td></tr>
            <tr><td class="label">Transaction Reference</td><td>${res.ledgerId || res.transactionId || "N/A"}</td></tr>
          </table>
          <div class="footer">
            Official PAN Card verification slip issued by LD Service Zone via Income Tax Department records.<br/>
            Valid for banking KYC, vendor onboarding, high-value transactions, and identity authentication.
          </div>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleGstToPanSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanGst = gstToPanInput.trim().toUpperCase().replace(/\s+/g, "");
    if (!cleanGst || cleanGst.length !== 15) {
      setGstToPanError("Please enter valid 15-character GSTIN number (e.g. 24AAACC1206D1ZM)");
      return;
    }
    const dynamic = getDynamicService("SVC-GST-TO-PAN", 15);
    if (dynamic.status === "disabled") {
      setGstToPanError("This service is temporarily disabled by admin.");
      return;
    }
    if (walletBalance < dynamic.price) {
      setGstToPanError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${walletBalance.toFixed(2)}`);
      return;
    }

    setGstToPanLoading(true);
    setGstToPanError("");
    try {
      const res = await api<any>("/apinice/gst-to-pan", {
        method: "POST",
        body: JSON.stringify({ gst: cleanGst }),
      });
      if (res.balance !== undefined) {
        onBalanceChange(res.balance);
      } else {
        onRefreshWallet();
      }
      if (res.pan || res.data?.pan) {
        setGstToPanResult(res);
      } else {
        setGstToPanError("No linked PAN found for this GSTIN number.");
      }
    } catch (err: any) {
      setGstToPanError(err.message || "Failed to verify GST to PAN");
    } finally {
      setGstToPanLoading(false);
    }
  };

  const printGstToPanSlip = (res: any) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      alert("Please allow popups to print verification slip");
      return;
    }
    const panNum = res.pan || res.data?.pan || "N/A";
    const gstNum = res.gst || gstToPanInput;
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>GST to PAN Verification - ${gstNum}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 24px; color: #1e293b; }
            .header { text-align: center; border-bottom: 2px solid #2563eb; padding-bottom: 12px; margin-bottom: 16px; }
            .meta { display: flex; justify-content: space-between; font-size: 12px; color: #64748b; margin-bottom: 16px; }
            .table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
            .table td { padding: 9px 12px; border: 1px solid #e2e8f0; font-size: 13px; }
            .table td.label { font-weight: bold; background: #eff6ff; width: 40%; color: #1e40af; }
            .footer { text-align: center; font-size: 11px; color: #64748b; margin-top: 24px; border-top: 1px dashed #cbd5e1; padding-top: 12px; }
            @media print { body { padding: 0; } }
          </style>
        </head>
        <body>
          <div class="header">
            <h2 style="margin:0;color:#1e40af;letter-spacing:0.5px;">LD SERVICE ZONE</h2>
            <p style="margin:4px 0 0;font-size:12px;color:#64748b;">Official E-Governance & Digital Citizen Services Center</p>
            <h3 style="margin:8px 0 0;color:#2563eb;">GST to PAN Verification Receipt</h3>
          </div>
          <div class="meta">
            <div><strong>GSTIN:</strong> <span style="font-weight:bold;font-size:14px;font-family:monospace;color:#2563eb;">${gstNum}</span></div>
            <div><strong>Date:</strong> ${new Date().toLocaleString("en-IN")}</div>
          </div>
          <table class="table">
            <tr><td class="label">GSTIN Number</td><td><strong style="font-size:15px;color:#1e40af;font-family:monospace;letter-spacing:1px;">${gstNum}</strong></td></tr>
            <tr><td class="label">Linked PAN Number</td><td><strong style="font-size:16px;color:#16a34a;font-family:monospace;letter-spacing:1px;">${panNum}</strong></td></tr>
            <tr><td class="label">State Code</td><td><strong>${gstNum.substring(0, 2)}</strong></td></tr>
            <tr><td class="label">Verification Status</td><td><strong style="color:#16a34a;">OFFICIALLY VERIFIED ✓</strong></td></tr>
            <tr><td class="label">Transaction Reference</td><td>${res.ledgerId || res.transactionId || "N/A"}</td></tr>
          </table>
          <div class="footer">
            Official GSTIN to PAN Verification record authenticated by LD Service Zone via GST System.<br/>
            Valid for corporate compliance, vendor verification, tax audits, and banking KYC.
          </div>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handlePanToGstSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPan = panToGstInput.trim().toUpperCase().replace(/\s+/g, "");
    if (!cleanPan || !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(cleanPan)) {
      setPanToGstError("Please enter valid 10-character PAN number (e.g. ABCDE1234F)");
      return;
    }
    const dynamic = getDynamicService("SVC-PAN-TO-GST", 10);
    if (dynamic.status === "disabled") {
      setPanToGstError("This service is temporarily disabled by admin.");
      return;
    }
    if (walletBalance < dynamic.price) {
      setPanToGstError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${walletBalance.toFixed(2)}`);
      return;
    }

    setPanToGstLoading(true);
    setPanToGstError("");
    try {
      const res = await api<any>("/apinice/pan-to-gst", {
        method: "POST",
        body: JSON.stringify({ pan: cleanPan }),
      });
      if (res.balance !== undefined) {
        onBalanceChange(res.balance);
      } else {
        onRefreshWallet();
      }
      if (res.items || res.data?.items) {
        setPanToGstResult(res);
      } else {
        setPanToGstError("No registered GSTIN found for this PAN number.");
      }
    } catch (err: any) {
      setPanToGstError(err.message || "Failed to search PAN to GST records");
    } finally {
      setPanToGstLoading(false);
    }
  };

  const printPanToGstSlip = (res: any) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      alert("Please allow popups to print verification slip");
      return;
    }
    const panNum = res.pan || panToGstInput;
    const items = res.items || res.data?.items || [];
    const rows = items.map((it: any, idx: number) => `
      <tr>
        <td style="text-align:center;">${idx + 1}</td>
        <td><strong style="font-family:monospace;color:#0f766e;font-size:13px;">${it.gstin || "N/A"}</strong></td>
        <td>${it.state || "N/A"}</td>
        <td><span style="font-weight:bold;color:${(it.auth_status === 'Active' || it.authStatus === 'Active') ? '#16a34a' : '#d97706'};">${it.auth_status || it.authStatus || 'Active'}</span></td>
      </tr>
    `).join("");

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>PAN to GST Verification - ${panNum}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 24px; color: #1e293b; }
            .header { text-align: center; border-bottom: 2px solid #0d9488; padding-bottom: 12px; margin-bottom: 16px; }
            .meta { display: flex; justify-content: space-between; font-size: 12px; color: #64748b; margin-bottom: 16px; }
            .table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
            .table th { padding: 8px 10px; background: #ccfbf1; border: 1px solid #99f6e4; font-size: 12px; text-align: left; color: #115e59; }
            .table td { padding: 7px 10px; border: 1px solid #e2e8f0; font-size: 12px; }
            .footer { text-align: center; font-size: 11px; color: #64748b; margin-top: 24px; border-top: 1px dashed #cbd5e1; padding-top: 12px; }
            @media print { body { padding: 0; } }
          </style>
        </head>
        <body>
          <div class="header">
            <h2 style="margin:0;color:#115e59;letter-spacing:0.5px;">LD SERVICE ZONE</h2>
            <p style="margin:4px 0 0;font-size:12px;color:#64748b;">Official E-Governance & Digital Citizen Services Center</p>
            <h3 style="margin:8px 0 0;color:#0d9488;">PAN to All-India GST Registrations Report</h3>
          </div>
          <div class="meta">
            <div><strong>PAN Number:</strong> <span style="font-weight:bold;font-size:14px;font-family:monospace;color:#0d9488;">${panNum}</span></div>
            <div><strong>Total Linked GSTINs:</strong> <strong>${items.length}</strong></div>
            <div><strong>Date:</strong> ${new Date().toLocaleString("en-IN")}</div>
          </div>
          <table class="table">
            <thead>
              <tr>
                <th style="width:40px;text-align:center;">#</th>
                <th>GSTIN Number</th>
                <th>State / Jurisdiction</th>
                <th>Registration Status</th>
              </tr>
            </thead>
            <tbody>
              ${rows || '<tr><td colspan="4" style="text-align:center;">No GSTIN records found</td></tr>'}
            </tbody>
          </table>
          <div class="footer">
            Official All-India PAN to GST Registry report issued by LD Service Zone via GST Common Portal.<br/>
            Valid for corporate due diligence, tax compliance, vendor onboarding, and credit appraisal.
          </div>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handlePanToAadhaarSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPan = panToAadhaarInput.trim().toUpperCase().replace(/\s+/g, "");
    if (!cleanPan || !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(cleanPan)) {
      setPanToAadhaarError("Please enter valid 10-character PAN number (e.g. ABCDE1234F)");
      return;
    }
    const dynamic = getDynamicService("SVC-PAN-TO-AADHAAR", 20);
    if (dynamic.status === "disabled") {
      setPanToAadhaarError("This service is temporarily disabled by admin.");
      return;
    }
    if (walletBalance < dynamic.price) {
      setPanToAadhaarError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${walletBalance.toFixed(2)}`);
      return;
    }

    setPanToAadhaarLoading(true);
    setPanToAadhaarError("");
    try {
      const res = await api<any>("/apinice/pan-to-aadhaar", {
        method: "POST",
        body: JSON.stringify({ pan: cleanPan }),
      });
      if (res.balance !== undefined) {
        onBalanceChange(res.balance);
      } else {
        onRefreshWallet();
      }
      if (res.aadhaar || res.maskedAadhaar || res.data?.aadhaar) {
        setPanToAadhaarResult(res);
      } else {
        setPanToAadhaarError("No linked Aadhaar record found for this PAN number.");
      }
    } catch (err: any) {
      setPanToAadhaarError(err.message || "Failed to find PAN to Aadhaar details");
    } finally {
      setPanToAadhaarLoading(false);
    }
  };

  const printPanToAadhaarSlip = (res: any) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      alert("Please allow popups to print verification slip");
      return;
    }
    const panNum = res.pan || panToAadhaarInput;
    const aadhaarNum = res.aadhaar || res.maskedAadhaar || res.data?.aadhaar || "N/A";
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>PAN to Aadhaar Lookup - ${panNum}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 24px; color: #1e293b; }
            .header { text-align: center; border-bottom: 2px solid #7c3aed; padding-bottom: 12px; margin-bottom: 16px; }
            .meta { display: flex; justify-content: space-between; font-size: 12px; color: #64748b; margin-bottom: 16px; }
            .table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
            .table td { padding: 9px 12px; border: 1px solid #e2e8f0; font-size: 13px; }
            .table td.label { font-weight: bold; background: #f5f3ff; width: 40%; color: #5b21b6; }
            .footer { text-align: center; font-size: 11px; color: #64748b; margin-top: 24px; border-top: 1px dashed #cbd5e1; padding-top: 12px; }
            @media print { body { padding: 0; } }
          </style>
        </head>
        <body>
          <div class="header">
            <h2 style="margin:0;color:#5b21b6;letter-spacing:0.5px;">LD SERVICE ZONE</h2>
            <p style="margin:4px 0 0;font-size:12px;color:#64748b;">Official E-Governance & Digital Citizen Services Center</p>
            <h3 style="margin:8px 0 0;color:#7c3aed;">PAN to Aadhaar Link Verification Slip</h3>
          </div>
          <div class="meta">
            <div><strong>PAN Number:</strong> <span style="font-weight:bold;font-size:14px;font-family:monospace;color:#7c3aed;">${panNum}</span></div>
            <div><strong>Date:</strong> ${new Date().toLocaleString("en-IN")}</div>
          </div>
          <table class="table">
            <tr><td class="label">Permanent Account Number (PAN)</td><td><strong style="font-size:15px;color:#5b21b6;font-family:monospace;letter-spacing:1px;">${panNum}</strong></td></tr>
            <tr><td class="label">Linked Aadhaar Number</td><td><strong style="font-size:16px;color:#16a34a;font-family:monospace;letter-spacing:1px;">${aadhaarNum}</strong></td></tr>
            ${res.fullName ? `<tr><td class="label">Cardholder Name</td><td><strong>${res.fullName}</strong></td></tr>` : ''}
            <tr><td class="label">Linkage Status</td><td><strong style="color:#16a34a;">OFFICIALLY LINKED & VERIFIED ✓</strong></td></tr>
            <tr><td class="label">Transaction Reference</td><td>${res.ledgerId || res.transactionId || "N/A"}</td></tr>
          </table>
          <div class="footer">
            Official PAN-Aadhaar linkage record authenticated by LD Service Zone via Income Tax e-Filing & UIDAI registry.<br/>
            Valid for banking, demat accounts, ITR filing, and government subsidy verification.
          </div>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `);
    printWindow.document.close();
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

  const handlePanAddressSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPan = panAddressInput.trim().toUpperCase().replace(/[\s-]/g, "");
    if (!cleanPan || !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(cleanPan)) {
      setPanAddressError("Please enter valid 10-character PAN number (e.g. ABCDE1234F)");
      return;
    }
    const dynamic = getDynamicService("SVC-PAN-ADDRESS-DETAILS", 15);
    if (dynamic.status === "disabled") {
      setPanAddressError("This service is temporarily disabled by admin.");
      return;
    }
    if (walletBalance < dynamic.price) {
      setPanAddressError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${walletBalance.toFixed(2)}`);
      return;
    }

    setPanAddressLoading(true);
    setPanAddressError("");
    try {
      const res = await api<any>("/apinice/pan-address-details", {
        method: "POST",
        body: JSON.stringify({ pan: cleanPan }),
      });
      if (res.balance !== undefined) {
        onBalanceChange(res.balance);
      } else {
        onRefreshWallet();
      }
      if (res.address || res.fullName || res.data?.address) {
        setPanAddressResult(res);
      } else {
        setPanAddressError("No address record found for this PAN card.");
      }
    } catch (err: any) {
      setPanAddressError(err.message || "Failed to retrieve PAN address details");
    } finally {
      setPanAddressLoading(false);
    }
  };

  const printPanAddressSlip = (res: any) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      alert("Please allow popups to print verification slip");
      return;
    }
    const panNum = res.pan || panAddressInput;
    const addr = res.address || res.data?.address || {};
    const fullAddr = addr.full || [addr.line1, addr.line2, addr.street, addr.city, addr.state, addr.zip].filter(Boolean).join(", ") || "N/A";
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>PAN Card Address Verification - ${escapeHtml(panNum)}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 24px; color: #1e293b; }
            .header { text-align: center; border-bottom: 2px solid #4f46e5; padding-bottom: 12px; margin-bottom: 16px; }
            .meta { display: flex; justify-content: space-between; font-size: 12px; color: #64748b; margin-bottom: 16px; }
            .table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
            .table td { padding: 9px 12px; border: 1px solid #e2e8f0; font-size: 13px; }
            .table td.label { font-weight: bold; background: #eef2ff; width: 38%; color: #3730a3; }
            .footer { text-align: center; font-size: 11px; color: #64748b; margin-top: 24px; border-top: 1px dashed #cbd5e1; padding-top: 12px; }
            @media print { body { padding: 0; } }
          </style>
        </head>
        <body>
          <div class="header">
            <h2 style="margin:0;color:#3730a3;letter-spacing:0.5px;">LD SERVICE ZONE</h2>
            <p style="margin:4px 0 0;font-size:12px;color:#64748b;">Official E-Governance & Digital Citizen Services Center</p>
            <h3 style="margin:8px 0 0;color:#4f46e5;">PAN Card Official Registered Address Slip</h3>
          </div>
          <div class="meta">
            <div><strong>PAN Number:</strong> <span style="font-weight:bold;font-size:14px;font-family:monospace;color:#4f46e5;">${escapeHtml(panNum)}</span></div>
            <div><strong>Date:</strong> ${new Date().toLocaleString("en-IN")}</div>
          </div>
          <table class="table">
            <tr><td class="label">Permanent Account Number (PAN)</td><td><strong style="font-size:15px;color:#3730a3;font-family:monospace;letter-spacing:1px;">${escapeHtml(panNum)}</strong></td></tr>
            <tr><td class="label">Cardholder Full Name</td><td><strong>${escapeHtml(res.fullName || res.data?.full_name || "N/A")}</strong></td></tr>
            ${res.dob ? `<tr><td class="label">Date of Birth</td><td>${escapeHtml(res.dob)}</td></tr>` : ''}
            ${res.category ? `<tr><td class="label">PAN Category</td><td><span style="text-transform:capitalize;">${escapeHtml(res.category)}</span></td></tr>` : ''}
            <tr><td class="label">Full Registered Address</td><td><strong style="color:#0f172a;line-height:1.5;">${escapeHtml(fullAddr)}</strong></td></tr>
            ${addr.city ? `<tr><td class="label">City / District</td><td>${escapeHtml(addr.city)}</td></tr>` : ''}
            ${addr.state ? `<tr><td class="label">State</td><td>${escapeHtml(addr.state)}</td></tr>` : ''}
            ${addr.zip ? `<tr><td class="label">Postal PIN Code</td><td><strong>${escapeHtml(addr.zip)}</strong></td></tr>` : ''}
            ${res.maskedAadhaar ? `<tr><td class="label">Linked Aadhaar</td><td><strong>${escapeHtml(res.maskedAadhaar)}</strong></td></tr>` : ''}
            <tr><td class="label">Aadhaar Linkage Status</td><td><strong style="color:${res.aadhaarLinked ? "#16a34a" : "#64748b"};">${res.aadhaarLinked ? "LINKED ✓" : "NOT LINKED / UNCONFIRMED"}</strong></td></tr>
            <tr><td class="label">Transaction Reference</td><td>${escapeHtml(res.ledgerId || res.transactionId || "N/A")}</td></tr>
          </table>
          <div class="footer">
            Authenticated official PAN address record provided by LD Service Zone via Income Tax Department records.<br/>
            Valid as address verification for banking, KYC, telecom, and utility applications.
          </div>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handlePanOcrPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setPanOcrError("Photo size must be less than 5MB");
      return;
    }
    setPanOcrPhotoFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setPanOcrPhotoBase64(reader.result as string);
      setPanOcrError("");
    };
    reader.readAsDataURL(file);
  };


  // Dynamic APINice Unified Services state

  const handlePanOcrSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!panOcrPhotoBase64) {
      setPanOcrError("Please upload or drag a PAN card photo");
      return;
    }
    const dynamic = getDynamicService("SVC-PAN-OCR", 15);
    if (dynamic.status === "disabled") {
      setPanOcrError("This service is temporarily disabled by admin.");
      return;
    }
    if (walletBalance < dynamic.price) {
      setPanOcrError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${walletBalance.toFixed(2)}`);
      return;
    }

    setPanOcrLoading(true);
    setPanOcrError("");
    try {
      const res = await api<any>("/apinice/pan-ocr", {
        method: "POST",
        body: JSON.stringify({ photoBase64: panOcrPhotoBase64 }),
      });
      if (res.balance !== undefined) {
        onBalanceChange(res.balance);
      } else {
        onRefreshWallet();
      }
      if (res.panNumber || res.name || res.data?.pan_number) {
        setPanOcrResult(res);
      } else {
        setPanOcrError("Failed to extract legible details from uploaded PAN image.");
      }
    } catch (err: any) {
      setPanOcrError(err.message || "Failed to extract PAN card details from image");
    } finally {
      setPanOcrLoading(false);
    }
  };

  const printPanOcrSlip = (res: any) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      alert("Please allow popups to print verification slip");
      return;
    }
    const panNum = res.panNumber || res.data?.pan_number || "N/A";
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>PAN Card Image OCR Extraction - ${escapeHtml(panNum)}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 24px; color: #1e293b; }
            .header { text-align: center; border-bottom: 2px solid #0891b2; padding-bottom: 12px; margin-bottom: 16px; }
            .meta { display: flex; justify-content: space-between; font-size: 12px; color: #64748b; margin-bottom: 16px; }
            .table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
            .table td { padding: 9px 12px; border: 1px solid #e2e8f0; font-size: 13px; }
            .table td.label { font-weight: bold; background: #ecfeff; width: 38%; color: #0e7490; }
            .footer { text-align: center; font-size: 11px; color: #64748b; margin-top: 24px; border-top: 1px dashed #cbd5e1; padding-top: 12px; }
            @media print { body { padding: 0; } }
          </style>
        </head>
        <body>
          <div class="header">
            <h2 style="margin:0;color:#0e7490;letter-spacing:0.5px;">LD SERVICE ZONE</h2>
            <p style="margin:4px 0 0;font-size:12px;color:#64748b;">Official E-Governance & Digital Citizen Services Center</p>
            <h3 style="margin:8px 0 0;color:#0891b2;">PAN Image OCR Extraction Verification Slip</h3>
          </div>
          <div class="meta">
            <div><strong>Extracted PAN:</strong> <span style="font-weight:bold;font-size:14px;font-family:monospace;color:#0891b2;">${escapeHtml(panNum)}</span></div>
            <div><strong>Date:</strong> ${new Date().toLocaleString("en-IN")}</div>
          </div>
          <table class="table">
            <tr><td class="label">Permanent Account Number (PAN)</td><td><strong style="font-size:16px;color:#0e7490;font-family:monospace;letter-spacing:1px;">${escapeHtml(panNum)}</strong></td></tr>
            <tr><td class="label">Cardholder Name</td><td><strong style="font-size:14px;">${escapeHtml(res.name || res.data?.name || "N/A")}</strong></td></tr>
            <tr><td class="label">Father's Name</td><td><strong>${escapeHtml(res.fatherName || res.data?.father_name || "N/A")}</strong></td></tr>
            <tr><td class="label">Date of Birth</td><td><strong>${escapeHtml(res.dob || res.data?.dob || "N/A")}</strong></td></tr>
            <tr><td class="label">OCR Confidence</td><td><strong style="color:#16a34a;">${escapeHtml(res.confidence || "High (Verified)")} ✓</strong></td></tr>
            <tr><td class="label">Transaction Reference</td><td>${escapeHtml(res.ledgerId || res.transactionId || "N/A")}</td></tr>
          </table>
          <div class="footer">
            Automated computer vision & OCR extraction validated by LD Service Zone platform.<br/>
            Extracted directly from high-resolution PAN card image upload.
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

      {/* Modal 21: Instant PAN Find by Aadhaar */}
      {panFindModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200/80 w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-5 bg-gradient-to-r from-indigo-50 via-blue-50/40 to-slate-50 border-b border-slate-200/80 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center text-lg shadow-md shadow-indigo-500/20">
                  🔍
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">
                    Instant PAN Find by Aadhaar
                  </h3>
                  <p className="text-xs text-slate-500">
                    Income Tax Department (ITD) Official Database Lookup
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  onClosePanFind();
                  setPanFindError("");
                  setPanFindResult(null);
                }}
                className="w-8 h-8 rounded-full bg-white/80 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition"
              >
                ✕
              </button>
            </div>

            {panFindError && (
              <div className="mx-6 mt-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
                <span>⚠️</span>
                <span>{panFindError}</span>
              </div>
            )}

            {panFindResult ? (
              <div className="p-6 space-y-4">
                <div className="p-5 rounded-2xl bg-indigo-50 border border-indigo-200 text-center">
                  <div className="w-12 h-12 rounded-full bg-indigo-600 text-white flex items-center justify-center mx-auto mb-2 text-xl shadow">
                    ✓
                  </div>
                  <p className="text-xs text-indigo-600 font-semibold uppercase tracking-wider">
                    PAN Found Successfully
                  </p>
                  <h4 className="font-mono font-extrabold text-indigo-950 text-2xl tracking-widest mt-1">
                    {panFindResult.panNumber}
                  </h4>
                  {panFindResult.fullName && (
                    <p className="text-sm font-bold text-slate-800 mt-1">
                      {panFindResult.fullName}
                    </p>
                  )}
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">Permanent Account Number (PAN):</span>
                    <span className="font-mono font-extrabold text-indigo-700 text-sm">{panFindResult.panNumber}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">Cardholder Name:</span>
                    <span className="font-bold text-slate-800">{panFindResult.fullName || "Verified Citizen"}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">Aadhaar Number:</span>
                    <span className="font-mono font-bold text-slate-800">{panFindResult.maskedAadhaar || ("XXXX-XXXX-" + panFindAadhaar.slice(-4))}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">Linking Status:</span>
                    <span className="font-bold text-emerald-600">ACTIVE & LINKED ✓</span>
                  </div>
                  {panFindResult.balance !== undefined && (
                    <div className="flex justify-between py-1">
                      <span className="text-slate-500">Wallet Balance:</span>
                      <span className="font-mono font-bold text-slate-800">
                        ₹{Number(panFindResult.balance).toFixed(2)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2 pt-2">
                  <button
                    onClick={() => printPanFindSlip(panFindResult)}
                    className="w-full py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-lg shadow-indigo-600/20 flex items-center justify-center gap-2"
                  >
                    <Printer size={14} /> Print PAN Find Slip
                  </button>
                  <button
                    onClick={() => {
                      setPanFindResult(null);
                      setPanFindAadhaar("");
                      setPanFindError("");
                    }}
                    className="w-full py-2.5 rounded-2xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs transition"
                  >
                    Find Another PAN
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handlePanFindSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Citizen Aadhaar Number *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={12}
                    placeholder="Enter 12-digit Aadhaar (e.g. 123456789012)"
                    value={panFindAadhaar}
                    onChange={(e) => setPanFindAadhaar(e.target.value.replace(/\D/g, ""))}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 font-mono text-sm tracking-widest focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Instant lookup retrieves the PAN linked to this Aadhaar from the Income Tax department.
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
                  disabled={panFindLoading || panFindAadhaar.length !== 12}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-indigo-500/20 transition flex items-center justify-center gap-2"
                >
                  {panFindLoading ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      <span>Searching Income Tax Records...</span>
                    </>
                  ) : (
                    <>
                      <Search size={16} />
                      <span>
                        Pay ₹{getDynamicService("SVC-PAN-FIND", 20).price.toFixed(2)} & Find PAN
                      </span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Modal 22: PAN Details Verification */}
      {panDetailsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200/80 w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-5 bg-gradient-to-r from-indigo-50 via-purple-50/40 to-slate-50 border-b border-slate-200/80 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center text-lg shadow-md shadow-indigo-500/20">
                  🪪
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">
                    PAN Details Verification
                  </h3>
                  <p className="text-xs text-slate-500">
                    Income Tax Department Direct Record Verification
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  onClosePanDetails();
                  setPanDetailsError("");
                  setPanDetailsResult(null);
                }}
                className="w-8 h-8 rounded-full bg-white/80 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition"
              >
                ✕
              </button>
            </div>

            {panDetailsError && (
              <div className="mx-6 mt-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
                <span>⚠️</span>
                <span>{panDetailsError}</span>
              </div>
            )}

            {panDetailsResult ? (
              <div className="p-6 space-y-4">
                <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 text-center">
                  <div className="w-12 h-12 rounded-full bg-indigo-600 text-white flex items-center justify-center mx-auto mb-2 text-xl shadow">
                    ✓
                  </div>
                  <h4 className="font-bold text-indigo-950 text-base">
                    {panDetailsResult.name || "Verified PAN Cardholder"}
                  </h4>
                  <p className="text-xs text-indigo-700 font-mono mt-0.5 font-bold">
                    PAN: {panDetailsResult.panNumber || panDetailsNo}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">PAN Number:</span>
                    <span className="font-mono font-extrabold text-indigo-700">{panDetailsResult.panNumber || panDetailsNo}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">Full Name:</span>
                    <span className="font-bold text-slate-800">{panDetailsResult.name}</span>
                  </div>
                  {panDetailsResult.fatherName && (
                    <div className="flex justify-between py-1 border-b border-slate-200/60">
                      <span className="text-slate-500">Father's Name:</span>
                      <span className="font-bold text-slate-800">{panDetailsResult.fatherName}</span>
                    </div>
                  )}
                  {panDetailsResult.dob && (
                    <div className="flex justify-between py-1 border-b border-slate-200/60">
                      <span className="text-slate-500">Date of Birth:</span>
                      <span className="font-bold text-slate-800">{panDetailsResult.dob}</span>
                    </div>
                  )}
                  {panDetailsResult.gender && (
                    <div className="flex justify-between py-1 border-b border-slate-200/60">
                      <span className="text-slate-500">Gender:</span>
                      <span className="font-bold text-slate-800">{panDetailsResult.gender}</span>
                    </div>
                  )}
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">Status:</span>
                    <span className="font-bold text-emerald-600">OFFICIALLY ACTIVE ✓</span>
                  </div>
                  {panDetailsResult.balance !== undefined && (
                    <div className="flex justify-between py-1">
                      <span className="text-slate-500">Wallet Balance:</span>
                      <span className="font-mono font-bold text-slate-800">
                        ₹{Number(panDetailsResult.balance).toFixed(2)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2 pt-2">
                  <button
                    onClick={() => printPanDetailsSlip(panDetailsResult)}
                    className="w-full py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-lg shadow-indigo-600/20 flex items-center justify-center gap-2"
                  >
                    <Printer size={14} /> Print Verification Slip
                  </button>
                  <button
                    onClick={() => {
                      setPanDetailsResult(null);
                      setPanDetailsNo("");
                      setPanDetailsError("");
                    }}
                    className="w-full py-2.5 rounded-2xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs transition"
                  >
                    Verify Another PAN
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handlePanDetailsSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    10-Character PAN Number *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={10}
                    placeholder="e.g. ABCDE1234F"
                    value={panDetailsNo}
                    onChange={(e) => setPanDetailsNo(e.target.value.toUpperCase().replace(/\s+/g, ""))}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 font-mono text-sm uppercase tracking-wider focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Enter valid 10-character PAN number to verify identity, father name & DOB.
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
                  disabled={panDetailsLoading || panDetailsNo.length !== 10}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-indigo-500/20 transition flex items-center justify-center gap-2"
                >
                  {panDetailsLoading ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      <span>Verifying PAN Record...</span>
                    </>
                  ) : (
                    <>
                      <Search size={16} />
                      <span>
                        Pay ₹{getDynamicService("SVC-PAN-DETAILS", 15).price.toFixed(2)} & Verify PAN
                      </span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      )}


      {/* Modal 24: GST to PAN Verification */}
      {gstToPanModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200/80 w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-5 bg-gradient-to-r from-blue-50 via-indigo-50/40 to-slate-50 border-b border-slate-200/80 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-600 text-white flex items-center justify-center text-lg shadow-md shadow-blue-500/20">
                  🪪
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">
                    GST to PAN Verification
                  </h3>
                  <p className="text-xs text-slate-500">
                    Extract linked PAN number and legal status from GSTIN
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  onCloseGstToPan();
                  setGstToPanError("");
                  setGstToPanResult(null);
                }}
                className="w-8 h-8 rounded-full bg-white/80 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition"
              >
                ✕
              </button>
            </div>

            {gstToPanError && (
              <div className="mx-6 mt-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
                <span>⚠️</span>
                <span>{gstToPanError}</span>
              </div>
            )}

            {gstToPanResult ? (
              <div className="p-6 space-y-4">
                <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 text-center">
                  <div className="w-12 h-12 rounded-full bg-blue-600 text-white flex items-center justify-center mx-auto mb-2 text-xl shadow">
                    ✓
                  </div>
                  <h4 className="font-bold text-blue-950 text-base">
                    PAN Found & Verified
                  </h4>
                  <p className="text-lg font-mono font-black text-blue-700 mt-1 tracking-wider">
                    {gstToPanResult.pan}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs">
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">GSTIN Number:</span>
                    <span className="font-mono font-bold text-slate-800">{gstToPanResult.gst || gstToPanInput}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">Extracted PAN:</span>
                    <span className="font-mono font-extrabold text-blue-700">{gstToPanResult.pan}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">State Code:</span>
                    <span className="font-bold text-slate-800">
                      {gstToPanResult.stateCode || (gstToPanResult.gst ? gstToPanResult.gst.substring(0, 2) : "N/A")}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">Status:</span>
                    <span className="font-bold text-emerald-600">OFFICIALLY VERIFIED ✓</span>
                  </div>
                  {gstToPanResult.balance !== undefined && (
                    <div className="flex justify-between py-1 border-b border-slate-200/60">
                      <span className="text-slate-500">New Wallet Balance:</span>
                      <span className="font-mono font-bold text-slate-900">
                        ₹{Number(gstToPanResult.balance).toFixed(2)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => printGstToPanSlip(gstToPanResult)}
                    className="flex-1 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-lg shadow-blue-600/20 flex items-center justify-center gap-2"
                  >
                    <Printer size={14} /> Print Verification Slip
                  </button>
                  <button
                    onClick={() => {
                      setGstToPanResult(null);
                      setGstToPanInput("");
                      setGstToPanError("");
                    }}
                    className="flex-1 py-3 rounded-2xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs transition"
                  >
                    Verify Another GSTIN
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleGstToPanSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    GSTIN Number (15 Characters) *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={15}
                    placeholder="e.g. 24AAACC1206D1ZM"
                    value={gstToPanInput}
                    onChange={(e) => setGstToPanInput(e.target.value.toUpperCase().replace(/\s+/g, ""))}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 font-mono text-sm tracking-widest focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500 uppercase"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Enter the 15-character Goods and Services Tax Identification Number.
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
                  disabled={gstToPanLoading || gstToPanInput.trim().length !== 15}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-blue-500/20 transition flex items-center justify-center gap-2"
                >
                  {gstToPanLoading ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      <span>Verifying with GST Registry...</span>
                    </>
                  ) : (
                    <>
                      <Search size={16} />
                      <span>
                        Pay ₹{getDynamicService("SVC-GST-TO-PAN", 15).price.toFixed(2)} & Verify PAN
                      </span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Modal 25: PAN to GST Verification */}
      {panToGstModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200/80 w-full max-w-xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-5 bg-gradient-to-r from-teal-50 via-emerald-50/40 to-slate-50 border-b border-slate-200/80 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-teal-600 text-white flex items-center justify-center text-lg shadow-md shadow-teal-500/20">
                  💼
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">
                    PAN to GST Verification
                  </h3>
                  <p className="text-xs text-slate-500">
                    Find all active & registered GSTINs linked to PAN across India
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  onClosePanToGst();
                  setPanToGstError("");
                  setPanToGstResult(null);
                }}
                className="w-8 h-8 rounded-full bg-white/80 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition"
              >
                ✕
              </button>
            </div>

            {panToGstError && (
              <div className="mx-6 mt-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
                <span>⚠️</span>
                <span>{panToGstError}</span>
              </div>
            )}

            {panToGstResult ? (
              <div className="p-6 space-y-4 overflow-y-auto">
                <div className="p-4 rounded-2xl bg-teal-50 border border-teal-200 flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-teal-950 text-sm">
                      PAN: <span className="font-mono text-teal-700">{panToGstResult.pan}</span>
                    </h4>
                    <p className="text-xs text-teal-700 mt-0.5">
                      Found {panToGstResult.items?.length || panToGstResult.count || 0} registered GSTINs across India
                    </p>
                  </div>
                  <div className="px-3 py-1 bg-teal-600 text-white rounded-full text-xs font-bold shadow">
                    {panToGstResult.items?.length || panToGstResult.count || 0} Records
                  </div>
                </div>

                <div className="max-h-60 overflow-y-auto rounded-2xl border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 text-slate-600 font-semibold sticky top-0">
                      <tr>
                        <th className="p-2.5 pl-3">GSTIN</th>
                        <th className="p-2.5">State</th>
                        <th className="p-2.5 pr-3 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {(panToGstResult.items || []).map((it: any, idx: number) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          <td className="p-2.5 pl-3 font-mono font-bold text-teal-700">
                            {it.gstin}
                          </td>
                          <td className="p-2.5 text-slate-700">{it.state || "N/A"}</td>
                          <td className="p-2.5 pr-3 text-right">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${(it.auth_status === "Active" || it.authStatus === "Active")
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-amber-100 text-amber-700"
                              }`}>
                              {it.auth_status || it.authStatus || "Active"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => printPanToGstSlip(panToGstResult)}
                    className="flex-1 py-3 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-lg shadow-teal-600/20 flex items-center justify-center gap-2"
                  >
                    <Printer size={14} /> Print Full GST Report
                  </button>
                  <button
                    onClick={() => {
                      setPanToGstResult(null);
                      setPanToGstInput("");
                      setPanToGstError("");
                    }}
                    className="flex-1 py-3 rounded-2xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs transition"
                  >
                    Search Another PAN
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handlePanToGstSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    PAN Card Number (10 Characters) *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={10}
                    placeholder="e.g. ABCDE1234F"
                    value={panToGstInput}
                    onChange={(e) => setPanToGstInput(e.target.value.toUpperCase().replace(/\s+/g, ""))}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 font-mono text-sm tracking-widest focus:bg-white focus:outline-none focus:ring-4 focus:ring-teal-100 focus:border-teal-500 uppercase"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Searches across all state tax databases for business entities registered under this PAN.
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
                  disabled={panToGstLoading || panToGstInput.trim().length !== 10}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-teal-500/20 transition flex items-center justify-center gap-2"
                >
                  {panToGstLoading ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      <span>Searching All-India GST Registrations...</span>
                    </>
                  ) : (
                    <>
                      <Search size={16} />
                      <span>
                        Pay ₹{getDynamicService("SVC-PAN-TO-GST", 10).price.toFixed(2)} & Find GSTINs
                      </span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Modal 26: PAN to Aadhaar Find */}
      {panToAadhaarModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200/80 w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-5 bg-gradient-to-r from-purple-50 via-indigo-50/40 to-slate-50 border-b border-slate-200/80 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-purple-600 text-white flex items-center justify-center text-lg shadow-md shadow-purple-500/20">
                  🆔
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">
                    PAN to Aadhaar Find
                  </h3>
                  <p className="text-xs text-slate-500">
                    Lookup linked Aadhaar number from PAN card record
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  onClosePanToAadhaar();
                  setPanToAadhaarError("");
                  setPanToAadhaarResult(null);
                }}
                className="w-8 h-8 rounded-full bg-white/80 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition"
              >
                ✕
              </button>
            </div>

            {panToAadhaarError && (
              <div className="mx-6 mt-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
                <span>⚠️</span>
                <span>{panToAadhaarError}</span>
              </div>
            )}

            {panToAadhaarResult ? (
              <div className="p-6 space-y-4">
                <div className="p-4 rounded-2xl bg-purple-50 border border-purple-200 text-center">
                  <div className="w-12 h-12 rounded-full bg-purple-600 text-white flex items-center justify-center mx-auto mb-2 text-xl shadow">
                    ✓
                  </div>
                  <h4 className="font-bold text-purple-950 text-base">
                    Linked Aadhaar Retrieved
                  </h4>
                  <p className="text-lg font-mono font-black text-purple-700 mt-1 tracking-wider">
                    {panToAadhaarResult.aadhaar || panToAadhaarResult.maskedAadhaar || "Linked & Verified"}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs">
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">PAN Number:</span>
                    <span className="font-mono font-bold text-slate-800">{panToAadhaarResult.pan || panToAadhaarInput}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">Linked Aadhaar:</span>
                    <span className="font-mono font-extrabold text-purple-700">
                      {panToAadhaarResult.aadhaar || panToAadhaarResult.maskedAadhaar}
                    </span>
                  </div>
                  {panToAadhaarResult.fullName && (
                    <div className="flex justify-between py-1 border-b border-slate-200/60">
                      <span className="text-slate-500">Full Name:</span>
                      <span className="font-bold text-slate-800">{panToAadhaarResult.fullName}</span>
                    </div>
                  )}
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">Linkage Status:</span>
                    <span className="font-bold text-emerald-600">OFFICIALLY LINKED & VERIFIED ✓</span>
                  </div>
                  {panToAadhaarResult.balance !== undefined && (
                    <div className="flex justify-between py-1 border-b border-slate-200/60">
                      <span className="text-slate-500">New Wallet Balance:</span>
                      <span className="font-mono font-bold text-slate-900">
                        ₹{Number(panToAadhaarResult.balance).toFixed(2)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => printPanToAadhaarSlip(panToAadhaarResult)}
                    className="flex-1 py-3 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-lg shadow-purple-600/20 flex items-center justify-center gap-2"
                  >
                    <Printer size={14} /> Print Linkage Slip
                  </button>
                  <button
                    onClick={() => {
                      setPanToAadhaarResult(null);
                      setPanToAadhaarInput("");
                      setPanToAadhaarError("");
                    }}
                    className="flex-1 py-3 rounded-2xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs transition"
                  >
                    Find Another Aadhaar
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handlePanToAadhaarSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    PAN Card Number (10 Characters) *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={10}
                    placeholder="e.g. ABCDE1234F"
                    value={panToAadhaarInput}
                    onChange={(e) => setPanToAadhaarInput(e.target.value.toUpperCase().replace(/\s+/g, ""))}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 font-mono text-sm tracking-widest focus:bg-white focus:outline-none focus:ring-4 focus:ring-purple-100 focus:border-purple-500 uppercase"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Retrieves the official UIDAI Aadhaar number linked to this Income Tax PAN.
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
                  disabled={panToAadhaarLoading || panToAadhaarInput.trim().length !== 10}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-purple-500/20 transition flex items-center justify-center gap-2"
                >
                  {panToAadhaarLoading ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      <span>Retrieving Linked Aadhaar Record...</span>
                    </>
                  ) : (
                    <>
                      <Search size={16} />
                      <span>
                        Pay ₹{getDynamicService("SVC-PAN-TO-AADHAAR", 20).price.toFixed(2)} & Find Aadhaar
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

      {/* Modal 29: PAN Card Address Details */}
      {panAddressModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-700 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-white/10 rounded-2xl backdrop-blur-md">
                  <FileText className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-lg leading-tight">PAN Card Address Details</h3>
                  <p className="text-xs text-indigo-100">Official registered address lookup for PAN card</p>
                </div>
              </div>
              <button
                onClick={() => {
                  onClosePanAddress();
                  setPanAddressResult(null);
                  setPanAddressError("");
                }}
                className="p-2 rounded-full hover:bg-white/10 text-white/80 hover:text-white transition"
              >
                <X size={20} />
              </button>
            </div>

            {panAddressError && (
              <div className="mx-6 mt-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{panAddressError}</span>
              </div>
            )}

            {panAddressResult ? (
              <div className="p-6 space-y-4 overflow-y-auto">
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div>
                    <h4 className="font-bold text-sm text-emerald-900">Address Record Located</h4>
                    <p className="text-xs text-emerald-700">PAN: {panAddressResult.pan}</p>
                  </div>
                </div>

                <div className="space-y-3 p-4 bg-slate-50 border border-slate-200 rounded-2xl text-xs">
                  <div>
                    <span className="text-slate-400 block mb-0.5">Cardholder Name:</span>
                    <span className="font-bold text-sm text-slate-800">{panAddressResult.fullName || "N/A"}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block mb-0.5">Registered Address:</span>
                    <span className="font-medium text-slate-800 leading-relaxed block">
                      {panAddressResult.address?.full ||
                        [
                          panAddressResult.address?.line1,
                          panAddressResult.address?.line2,
                          panAddressResult.address?.street,
                          panAddressResult.address?.city,
                          panAddressResult.address?.state,
                          panAddressResult.address?.zip,
                        ].filter(Boolean).join(", ") ||
                        "N/A"}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200">
                    <div>
                      <span className="text-slate-400 block mb-0.5">City / District:</span>
                      <span className="font-semibold text-slate-700">{panAddressResult.address?.city || "N/A"}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block mb-0.5">PIN Code:</span>
                      <span className="font-mono font-bold text-slate-800">{panAddressResult.address?.zip || "N/A"}</span>
                    </div>
                  </div>
                  {panAddressResult.maskedAadhaar && (
                    <div className="pt-2 border-t border-slate-200">
                      <span className="text-slate-400 block mb-0.5">Linked Aadhaar:</span>
                      <span className="font-mono font-bold text-slate-800">{panAddressResult.maskedAadhaar}</span>
                    </div>
                  )}
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => printPanAddressSlip(panAddressResult)}
                    className="flex-1 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-lg shadow-indigo-500/20 transition flex items-center justify-center gap-2"
                  >
                    <Printer size={16} />
                    <span>Print Address Slip</span>
                  </button>
                  <button
                    onClick={() => {
                      setPanAddressResult(null);
                      setPanAddressInput("");
                    }}
                    className="px-5 py-3 rounded-2xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs transition"
                  >
                    New Search
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handlePanAddressSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    PAN Card Number (10 Characters) *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={10}
                    placeholder="e.g. ABCDE1234F"
                    value={panAddressInput}
                    onChange={(e) => setPanAddressInput(e.target.value.toUpperCase().replace(/\s+/g, ""))}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 font-mono text-sm tracking-widest focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 uppercase"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Retrieves official Income Tax registered residential / office address.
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
                  disabled={panAddressLoading || panAddressInput.trim().length !== 10}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-indigo-500/20 transition flex items-center justify-center gap-2"
                >
                  {panAddressLoading ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      <span>Fetching Address Details...</span>
                    </>
                  ) : (
                    <>
                      <Search size={16} />
                      <span>
                        Pay ₹{getDynamicService("SVC-PAN-ADDRESS-DETAILS", 15).price.toFixed(2)} & Get Address
                      </span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Modal 30: PAN Card Details by PAN Image (OCR) */}
      {panOcrModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 bg-gradient-to-r from-cyan-600 via-teal-600 to-cyan-700 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-white/10 rounded-2xl backdrop-blur-md">
                  <Upload className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-lg leading-tight">PAN Card Details by Image</h3>
                  <p className="text-xs text-cyan-100">Upload photo to extract PAN details automatically</p>
                </div>
              </div>
              <button
                onClick={() => {
                  onClosePanOcr();
                  setPanOcrResult(null);
                  setPanOcrError("");
                  setPanOcrPhotoBase64("");
                  setPanOcrPhotoFileName("");
                }}
                className="p-2 rounded-full hover:bg-white/10 text-white/80 hover:text-white transition"
              >
                <X size={20} />
              </button>
            </div>

            {panOcrError && (
              <div className="mx-6 mt-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{panOcrError}</span>
              </div>
            )}

            {panOcrResult ? (
              <div className="p-6 space-y-4 overflow-y-auto">
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div>
                    <h4 className="font-bold text-sm text-emerald-900">OCR Extraction Successful</h4>
                    <p className="text-xs text-emerald-700">PAN details extracted with high accuracy</p>
                  </div>
                </div>

                <div className="space-y-3 p-4 bg-slate-50 border border-slate-200 rounded-2xl text-xs">
                  <div>
                    <span className="text-slate-400 block mb-0.5">Extracted PAN Number:</span>
                    <span className="font-mono font-bold text-lg text-cyan-700 tracking-wider">
                      {panOcrResult.panNumber || "N/A"}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block mb-0.5">Cardholder Full Name:</span>
                    <span className="font-bold text-sm text-slate-800">{panOcrResult.name || "N/A"}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block mb-0.5">Father's Name:</span>
                    <span className="font-semibold text-slate-700">{panOcrResult.fatherName || "N/A"}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200">
                    <div>
                      <span className="text-slate-400 block mb-0.5">Date of Birth:</span>
                      <span className="font-semibold text-slate-700">{panOcrResult.dob || "N/A"}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block mb-0.5">OCR Confidence:</span>
                      <span className="font-semibold text-emerald-600">{panOcrResult.confidence || "High"} ✓</span>
                    </div>
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => printPanOcrSlip(panOcrResult)}
                    className="flex-1 py-3 rounded-2xl bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-xs shadow-lg shadow-cyan-500/20 transition flex items-center justify-center gap-2"
                  >
                    <Printer size={16} />
                    <span>Print Extracted Slip</span>
                  </button>
                  <button
                    onClick={() => {
                      setPanOcrResult(null);
                      setPanOcrPhotoBase64("");
                      setPanOcrPhotoFileName("");
                    }}
                    className="px-5 py-3 rounded-2xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs transition"
                  >
                    Scan Another
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handlePanOcrSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Upload PAN Card Photo (JPG / PNG, max 5MB) *
                  </label>
                  <div className="border-2 border-dashed border-slate-200 rounded-2xl p-6 text-center hover:bg-slate-50 transition cursor-pointer relative">
                    <input
                      type="file"
                      accept="image/*"
                      required
                      onChange={handlePanOcrPhotoUpload}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                    {panOcrPhotoBase64 ? (
                      <div className="flex flex-col items-center gap-2">
                        <img
                          src={panOcrPhotoBase64}
                          alt="PAN preview"
                          className="h-28 object-contain rounded-xl border border-slate-200 shadow-sm"
                        />
                        <span className="text-xs font-medium text-slate-600">{panOcrPhotoFileName || "Photo selected"}</span>
                        <span className="text-[11px] text-cyan-600 font-bold">Click to replace photo</span>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-slate-500">
                        <Upload size={28} className="text-cyan-500" />
                        <span className="text-xs font-semibold text-slate-700">Click or Drag & Drop PAN Card Photo</span>
                        <span className="text-[11px] text-slate-400">Clear frontal photo of PAN card</span>
                      </div>
                    )}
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
                  disabled={panOcrLoading || !panOcrPhotoBase64}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-700 hover:to-teal-700 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-cyan-500/20 transition flex items-center justify-center gap-2"
                >
                  {panOcrLoading ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      <span>Extracting PAN Data with OCR...</span>
                    </>
                  ) : (
                    <>
                      <Search size={16} />
                      <span>
                        Pay ₹{getDynamicService("SVC-PAN-OCR", 15).price.toFixed(2)} & Extract Details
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
