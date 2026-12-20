import { useEffect, useMemo, useRef, useState } from "react";
import {
  Download,
  Printer,
  AlertCircle,
  CheckCircle2,
  X, 
  FileText,
  Car,
  FileCheck,
  Shield,
  Clock,
  RefreshCw,
  Search,
  Smartphone,
  Upload,
  ExternalLink,
  Copy,
  Check,
} from "lucide-react";
import { api } from "@/shared/api/client";
import LlPassBotModal from "./services/modals/LlPassBotModal";
import LlManualModal from "./services/modals/LlManualModal";
import VoterManualModal from "./services/modals/VoterManualModal";
import AadhaarManualModal from "./services/modals/AadhaarManualModal";
import PanPrintManualModal from "./services/modals/PanPrintManualModal";
import VehicleModals from "./services/modals/VehicleModals";
import VoterModals from "./services/modals/VoterModals";
import AadhaarCitizenModals from "./services/modals/AadhaarCitizenModals";
import { useWallet } from "@/features/session/AppContext";

import {
  downloadBase64Pdf,
  openBase64Pdf,
  escapeHtml,
  BASE_CATEGORIES,
  PARAM_CONFIG,
  PRINT_SERVICES,
  PAN_SERVICES,
  iconFor,
} from "./services/catalogData";

export default function ServicesPage() {
  const [services, setServices] = useState<any[]>([]);
  const [activeCategory, setActiveCategory] = useState("All Services");
  const [search, setSearch] = useState("");
  const [selectedService, setSelectedService] = useState<any>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [files, setFiles] = useState<Record<string, string>>({});
  const [selectedFiles, setSelectedFiles] = useState<Record<string, File>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState("");
  const fileRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const { wallet, refreshWallet, updateBalance } = useWallet();

  // PanMitra VLE agency state
  const [vleProfile, setVleProfile] = useState<any>(null);
  const [buyCouponOpen, setBuyCouponOpen] = useState(false);
  const [buyQty, setBuyQty] = useState(5);
  const [buyType, setBuyType] = useState("1"); // 1: Physical, 2: Electronic
  const [buyingCoupon, setBuyingCoupon] = useState(false);
  const [couponFeedback, setCouponFeedback] = useState("");
  // Client 6-item PAN workflow states
  const [utiModalOpen, setUtiModalOpen] = useState(false);
  const [requestingVle, setRequestingVle] = useState(false);
  const [requestVleMsg, setRequestVleMsg] = useState("");
  const [utiStatusOpen, setUtiStatusOpen] = useState(false);
  const [utiAppNo, setUtiAppNo] = useState("");
  const [utiDob, setUtiDob] = useState("");
  const [nsdlStatusOpen, setNsdlStatusOpen] = useState(false);
  const [nsdlAckNo, setNsdlAckNo] = useState("");
  const [nsdlModalOpen, setNsdlModalOpen] = useState(false);

  // Dynamic service price & status helper
  const getDynamicService = (serviceId: string, defaultPrice: number) => {
    const match = services.find((s) => s.id === serviceId);
    const price = match && Number.isFinite(Number(match.customerPrice)) ? Number(match.customerPrice) : defaultPrice;
    const status = match?.status || "active";
    const name = match?.name;
    return { price, status, name };
  };

  const [rcModalOpen, setRcModalOpen] = useState(false);
  const [dlModalOpen, setDlModalOpen] = useState(false);
  const [challanModalOpen, setChallanModalOpen] = useState(false);

  const [rationModalOpen, setRationModalOpen] = useState(false);
  const [abhaModalOpen, setAbhaModalOpen] = useState(false);

  const [voterVerifyModalOpen, setVoterVerifyModalOpen] = useState(false);
  const [voterPdfModalOpen, setVoterPdfModalOpen] = useState(false);
  const [voterLinkModalOpen, setVoterLinkModalOpen] = useState(false);

  const [llModalOpen, setLlModalOpen] = useState(false);


  const [llPassModalOpen, setLlPassModalOpen] = useState(false);
  const [llManualModalOpen, setLlManualModalOpen] = useState(false);

  const [chassisModalOpen, setChassisModalOpen] = useState(false);
  const [rcMobileModalOpen, setRcMobileModalOpen] = useState(false);

  const [eshramModalOpen, setEshramModalOpen] = useState(false);
  const [pvcModalOpen, setPvcModalOpen] = useState(false);
  const [farmerModalOpen, setFarmerModalOpen] = useState(false);
  const [udyamModalOpen, setUdyamModalOpen] = useState(false);
  const [npciModalOpen, setNpciModalOpen] = useState(false);

  // GST Details modal states
  const [gstModalOpen, setGstModalOpen] = useState(false);
  const [gstNumber, setGstNumber] = useState("");
  const [gstLoading, setGstLoading] = useState(false);
  const [gstError, setGstError] = useState("");
  const [gstResult, setGstResult] = useState<any>(null);

  // Passport Verification modal states
  const [passportModalOpen, setPassportModalOpen] = useState(false);
  const [passportFileNo, setPassportFileNo] = useState("");
  const [passportDob, setPassportDob] = useState("");
  const [passportLoading, setPassportLoading] = useState(false);
  const [passportError, setPassportError] = useState("");
  const [passportResult, setPassportResult] = useState<any>(null);

  // Bank IFSC Details modal states
  const [ifscModalOpen, setIfscModalOpen] = useState(false);
  const [ifscCode, setIfscCode] = useState("");
  const [ifscLoading, setIfscLoading] = useState(false);
  const [ifscError, setIfscError] = useState("");
  const [ifscResult, setIfscResult] = useState<any>(null);

  // Electricity Bill modal states
  const [billModalOpen, setBillModalOpen] = useState(false);
  const [billCaNumber, setBillCaNumber] = useState("");
  const [billLoading, setBillLoading] = useState(false);
  const [billError, setBillError] = useState("");
  const [billResultPdf, setBillResultPdf] = useState("");

  // Instant PAN Find modal states
  const [panFindModalOpen, setPanFindModalOpen] = useState(false);
  const [panFindAadhaar, setPanFindAadhaar] = useState("");
  const [panFindLoading, setPanFindLoading] = useState(false);
  const [panFindError, setPanFindError] = useState("");
  const [panFindResult, setPanFindResult] = useState<any>(null);

  // PAN Details Verification modal states
  const [panDetailsModalOpen, setPanDetailsModalOpen] = useState(false);
  const [panDetailsNo, setPanDetailsNo] = useState("");
  const [panDetailsLoading, setPanDetailsLoading] = useState(false);
  const [panDetailsError, setPanDetailsError] = useState("");
  const [panDetailsResult, setPanDetailsResult] = useState<any>(null);

  // GST to PAN Verification modal states
  const [gstToPanModalOpen, setGstToPanModalOpen] = useState(false);
  const [gstToPanInput, setGstToPanInput] = useState("");
  const [gstToPanLoading, setGstToPanLoading] = useState(false);
  const [gstToPanError, setGstToPanError] = useState("");
  const [gstToPanResult, setGstToPanResult] = useState<any>(null);

  // PAN to GST Verification modal states
  const [panToGstModalOpen, setPanToGstModalOpen] = useState(false);
  const [panToGstInput, setPanToGstInput] = useState("");
  const [panToGstLoading, setPanToGstLoading] = useState(false);
  const [panToGstError, setPanToGstError] = useState("");
  const [panToGstResult, setPanToGstResult] = useState<any>(null);

  // PAN to Aadhaar Find modal states
  const [panToAadhaarModalOpen, setPanToAadhaarModalOpen] = useState(false);
  const [panToAadhaarInput, setPanToAadhaarInput] = useState("");
  const [panToAadhaarLoading, setPanToAadhaarLoading] = useState(false);
  const [panToAadhaarError, setPanToAadhaarError] = useState("");
  const [panToAadhaarResult, setPanToAadhaarResult] = useState<any>(null);

  // Mobile to RC Find modal states
  const [mobileToRcModalOpen, setMobileToRcModalOpen] = useState(false);
  const [mobileToRcInput, setMobileToRcInput] = useState("");
  const [mobileToRcLoading, setMobileToRcLoading] = useState(false);
  const [mobileToRcError, setMobileToRcError] = useState("");
  const [mobileToRcResult, setMobileToRcResult] = useState<any>(null);

  // PAN Card Address Details modal states
  const [panAddressModalOpen, setPanAddressModalOpen] = useState(false);
  const [panAddressInput, setPanAddressInput] = useState("");
  const [panAddressLoading, setPanAddressLoading] = useState(false);
  const [panAddressError, setPanAddressError] = useState("");
  const [panAddressResult, setPanAddressResult] = useState<any>(null);

  // PAN Card Details by PAN Image (OCR) modal states
  const [panOcrModalOpen, setPanOcrModalOpen] = useState(false);
  const [panOcrPhotoBase64, setPanOcrPhotoBase64] = useState("");
  const [panOcrPhotoFileName, setPanOcrPhotoFileName] = useState("");
  const [panOcrLoading, setPanOcrLoading] = useState(false);
  const [panOcrError, setPanOcrError] = useState("");
  const [panOcrResult, setPanOcrResult] = useState<any>(null);

  const [voterManualModalOpen, setVoterManualModalOpen] = useState(false);
  const [aadhaarManualModalOpen, setAadhaarManualModalOpen] = useState(false);
  const [panPrintModalOpen, setPanPrintModalOpen] = useState(false);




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
    if (Number(wallet?.balance || 0) < dynamic.price) {
      setGstError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${Number(wallet?.balance || 0).toFixed(2)}`);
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
        updateBalance(res.balance);
      } else {
        refreshWallet();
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
    if (Number(wallet?.balance || 0) < dynamic.price) {
      setPassportError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${Number(wallet?.balance || 0).toFixed(2)}`);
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
        updateBalance(res.balance);
      } else {
        refreshWallet();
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
    if (Number(wallet?.balance || 0) < dynamic.price) {
      setIfscError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${Number(wallet?.balance || 0).toFixed(2)}`);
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
        updateBalance(res.balance);
      } else {
        refreshWallet();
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
    if (Number(wallet?.balance || 0) < dynamic.price) {
      setBillError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${Number(wallet?.balance || 0).toFixed(2)}`);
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
        updateBalance(res.balance);
      } else {
        refreshWallet();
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
    if (Number(wallet?.balance || 0) < dynamic.price) {
      setPanFindError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${Number(wallet?.balance || 0).toFixed(2)}`);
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
        updateBalance(res.balance);
      } else {
        refreshWallet();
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
    if (Number(wallet?.balance || 0) < dynamic.price) {
      setPanDetailsError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${Number(wallet?.balance || 0).toFixed(2)}`);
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
        updateBalance(res.balance);
      } else {
        refreshWallet();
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
    if (Number(wallet?.balance || 0) < dynamic.price) {
      setGstToPanError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${Number(wallet?.balance || 0).toFixed(2)}`);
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
        updateBalance(res.balance);
      } else {
        refreshWallet();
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
    if (Number(wallet?.balance || 0) < dynamic.price) {
      setPanToGstError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${Number(wallet?.balance || 0).toFixed(2)}`);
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
        updateBalance(res.balance);
      } else {
        refreshWallet();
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
    if (Number(wallet?.balance || 0) < dynamic.price) {
      setPanToAadhaarError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${Number(wallet?.balance || 0).toFixed(2)}`);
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
        updateBalance(res.balance);
      } else {
        refreshWallet();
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
    if (Number(wallet?.balance || 0) < dynamic.price) {
      setMobileToRcError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${Number(wallet?.balance || 0).toFixed(2)}`);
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
        updateBalance(res.balance);
      } else {
        refreshWallet();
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
    if (Number(wallet?.balance || 0) < dynamic.price) {
      setPanAddressError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${Number(wallet?.balance || 0).toFixed(2)}`);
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
        updateBalance(res.balance);
      } else {
        refreshWallet();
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
  const [dynamicModalOpen, setDynamicModalOpen] = useState(false);
  const [selectedDynamicService, setSelectedDynamicService] = useState<any>(null);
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
    if (!selectedDynamicService) return;
    const dyn = getDynamicService(selectedDynamicService.id, selectedDynamicService.defaultPrice);
    if (dyn.status === "disabled") {
      setDynamicError("This service is temporarily disabled by admin.");
      return;
    }
    if (Number(wallet?.balance || 0) < dyn.price) {
      setDynamicError(
        `Insufficient wallet balance. Required: ₹${dyn.price.toFixed(2)}, Current: ₹${Number(wallet?.balance || 0).toFixed(2)}. Please recharge your wallet.`
      );
      return;
    }

    const missing = selectedDynamicService.params?.find(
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
      const res = await api<any>(selectedDynamicService.routePath, {
        method: "POST",
        body: JSON.stringify(dynamicForm),
      });
      if (res.balance !== undefined) {
        updateBalance(res.balance);
      } else {
        refreshWallet();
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
    if (Number(wallet?.balance || 0) < dynamic.price) {
      setPanOcrError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${Number(wallet?.balance || 0).toFixed(2)}`);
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
        updateBalance(res.balance);
      } else {
        refreshWallet();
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



  useEffect(() => {
    api<any>("/services").then(d => setServices(d.services || [])).catch(() => setServices([]));
    api<any>("/panmitra/vle-profile").then(setVleProfile).catch(() => { });
  }, []);

  const catalogExtraServices = useMemo(() => {
    const printIds = new Set(PRINT_SERVICES.map((s) => s.id));
    const panIds = new Set(PAN_SERVICES.map((p) => p.id));
    const ignoredIds = new Set(["S001", "S002", "S003", "S004", "S005", "S007"]);

    return services
      .filter((s) => !printIds.has(s.id) && !panIds.has(s.id) && !ignoredIds.has(s.id))
      .map((s) => {
        let badge = "OFFICIAL SERVICE";
        let icon = "📄";
        let defaultDesc = `${s.name} - official application processing and document verification`;
        let cat = s.category || "General";

        if (s.id.startsWith("CASTE-")) {
          badge = "CASTE CERTIFICATE";
          icon = "📜";
          cat = "Certificates";
          defaultDesc = "Official State Government Caste / Community Certificate application & verification";
        } else if (s.id.startsWith("INCOME-")) {
          badge = "INCOME CERTIFICATE";
          icon = "💰";
          cat = "Certificates";
          defaultDesc = "Official Revenue Department Income & Asset Certificate application & issuance";
        } else if (s.id.startsWith("VOTER-")) {
          badge = "VOTER ID CARD";
          icon = "🗳️";
          cat = "Voter Services";
          defaultDesc = "Election Commission of India (ECI) Voter ID application, correction & download";
        } else if (s.id.startsWith("DL-")) {
          badge = "DRIVING LICENCE";
          icon = "🪪";
          cat = "Vehicle Services";
          defaultDesc = "State Transport Department Driving Licence learner, new, renewal & duplicate issue";
        } else if (s.id.startsWith("RC-")) {
          badge = "RC SMART CARD";
          icon = "🚗";
          cat = "Vehicle Services";
          defaultDesc = "Parivahan RTO Vehicle Registration Certificate smart card, transfer & renewal";
        } else if (s.id.startsWith("ITR-")) {
          badge = "INCOME TAX (ITR)";
          icon = "📊";
          cat = "Utilities & Banking";
          defaultDesc = "Income Tax Department ITR e-filing, verification & revised computation";
        } else if (s.id.startsWith("GST-")) {
          badge = "GST SERVICES";
          icon = "💼";
          cat = "Utilities & Banking";
          defaultDesc = "Goods & Services Tax (GSTIN) new business registration & amendment filing";
        } else if (s.category === "Certificate") {
          badge = "CERTIFICATE";
          icon = "📜";
          cat = "Certificates";
        }

        return {
          id: s.id,
          name: s.name,
          category: cat,
          badge: (s as any).badge || badge,
          icon: (s as any).icon || icon,
          processingTime: s.processingTime || "1-3 days",
          customerPrice: Number(s.customerPrice || 0),
          status: s.status || "active",
          documents: Array.isArray(s.documents) ? s.documents : [],
          color: s.color || "#4F46E5",
          description: (s as any).description || defaultDesc,
          isPrintService: false,
          isCatalogService: true,
        };
      });
  }, [services]);

  const allAvailableServices = useMemo(() => {
    return [
      ...PRINT_SERVICES.map((s) => {
        const dyn = getDynamicService(s.id, s.defaultPrice);
        return {
          ...s,
          customerPrice: dyn.price,
          status: dyn.status,
          name: dyn.name || s.name,
          isPrintService: true,
        };
      }),
      ...PAN_SERVICES.map((p) => {
        const matched = services.find((s) => s.id === p.id);
        return {
          ...p,
          category: "PAN Card Services",
          customerPrice: matched && Number.isFinite(matched.customerPrice) ? matched.customerPrice : p.customerPrice,
          status: matched?.status || "active",
          name: matched?.name || p.name,
          badge: "PAN SERVICE",
          isPrintService: false,
        };
      }),
      ...catalogExtraServices,
    ];
  }, [services, catalogExtraServices]);

  const categories = useMemo(() => {
    const dynamicCategories = new Set(BASE_CATEGORIES);
    for (const s of allAvailableServices) {
      if (s.status !== "disabled" && s.category && !BASE_CATEGORIES.includes(s.category)) {
        if (s.category !== "Government" && s.category !== "General") {
          dynamicCategories.add(s.category);
        }
      }
    }
    return Array.from(dynamicCategories);
  }, [allAvailableServices]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { "All Services": 0 };
    for (const c of categories) {
      if (c !== "All Services") counts[c] = 0;
    }
    const activeList = allAvailableServices.filter((s: any) => s.status !== "disabled");
    counts["All Services"] = activeList.length;

    for (const s of activeList) {
      if (
        s.category === "Vehicle Services" ||
        s.category === "Vehicle" ||
        ((s.category === "Government" || s.category === "Transport") && (s.id.startsWith("DL-") || s.id.startsWith("RC-"))) ||
        s.id.startsWith("SVC-DL") ||
        s.id.startsWith("SVC-RC") ||
        s.id.startsWith("SVC-CHALLAN") ||
        s.id.startsWith("SVC-VEHICLE")
      ) {
        counts["Vehicle Services"] = (counts["Vehicle Services"] || 0) + 1;
      } else if (
        s.category === "Aadhaar Services" ||
        s.category === "Aadhaar" ||
        s.id.includes("AADHAAR") ||
        s.id === "SVC-ABHA-CARD" ||
        s.id === "SVC-ESHRAM-CARD" ||
        s.id === "SVC-NPCI-STATUS" ||
        s.id.startsWith("SVC-ESHRAM") ||
        s.id.startsWith("SVC-UID")
      ) {
        counts["Aadhaar Services"] = (counts["Aadhaar Services"] || 0) + 1;
      } else if (s.category === "Voter Services" || s.category === "Voter" || s.id.includes("VOTER")) {
        counts["Voter Services"] = (counts["Voter Services"] || 0) + 1;
      } else if (s.category === "PAN Card Services" || s.category === "PAN" || s.id.includes("PAN")) {
        counts["PAN Card Services"] = (counts["PAN Card Services"] || 0) + 1;
      } else if (
        s.category === "Certificates" ||
        s.category === "Certificate" ||
        s.id.startsWith("CASTE-") ||
        s.id.startsWith("INCOME-") ||
        s.id === "SVC-RTPS-CERTIFICATE-BR" ||
        /caste|income|certificate/i.test(s.name)
      ) {
        counts["Certificates"] = (counts["Certificates"] || 0) + 1;
      } else if (
        s.category === "Citizen Documents" ||
        s.category === "Citizen" ||
        s.id === "SVC-RATION-PRINT" ||
        s.id === "SVC-AGRISTACK-FARMER" ||
        s.id === "SVC-UDYOG-AADHAAR" ||
        s.id === "SVC-PASSPORT-VERIFY" ||
        s.id.startsWith("SVC-RATION") ||
        s.id.startsWith("SVC-FARMER")
      ) {
        counts["Citizen Documents"] = (counts["Citizen Documents"] || 0) + 1;
      } else if (
        s.category === "Utilities & Banking" ||
        s.category === "Tax" ||
        s.category === "Financial Documents" ||
        s.category === "Utilities Documents" ||
        s.id.startsWith("ITR-") ||
        s.id.startsWith("GST-") ||
        s.id.startsWith("SVC-MOBILE-TO-") ||
        s.id.startsWith("SVC-MCA") ||
        s.id.startsWith("SVC-DIN") ||
        s.id.startsWith("SVC-TIN") ||
        s.id === "SVC-ELECTRIC-BILL" ||
        s.id === "SVC-GST-DETAILS" ||
        s.id === "SVC-IFSC-DETAILS"
      ) {
        counts["Utilities & Banking"] = (counts["Utilities & Banking"] || 0) + 1;
      } else if (counts[s.category] !== undefined) {
        counts[s.category] = (counts[s.category] || 0) + 1;
      }
    }
    return counts;
  }, [allAvailableServices, categories]);

  const filteredServices = useMemo(() => {
    return allAvailableServices.filter((s) => {
      if ((s as any).status === "disabled") return false;

      const matchesSearch =
        s.name.toLowerCase().includes(search.toLowerCase()) ||
        s.description.toLowerCase().includes(search.toLowerCase()) ||
        s.id.toLowerCase().includes(search.toLowerCase());
      if (!matchesSearch) return false;

      if (activeCategory === "All Services" || activeCategory === "All") return true;
      if (activeCategory === "Vehicle Services") {
        return (
          s.category === "Vehicle Services" ||
          s.category === "Vehicle" ||
          ((s.category === "Government" || s.category === "Transport") && (s.id.startsWith("DL-") || s.id.startsWith("RC-"))) ||
          s.id.startsWith("SVC-DL") ||
          s.id.startsWith("SVC-RC") ||
          s.id.startsWith("SVC-CHALLAN") ||
          s.id.startsWith("SVC-VEHICLE")
        );
      }
      if (activeCategory === "Aadhaar Services") {
        return (
          s.category === "Aadhaar Services" ||
          s.category === "Aadhaar" ||
          s.id.includes("AADHAAR") ||
          s.id === "SVC-ABHA-CARD" ||
          s.id === "SVC-ESHRAM-CARD" ||
          s.id === "SVC-NPCI-STATUS" ||
          s.id.startsWith("SVC-ESHRAM") ||
          s.id.startsWith("SVC-UID")
        );
      }
      if (activeCategory === "Voter Services") return s.category === "Voter Services" || s.category === "Voter" || s.id.includes("VOTER");
      if (activeCategory === "PAN Card Services" || activeCategory === "PAN Services") {
        return s.category === "PAN Card Services" || s.category === "PAN" || s.id.includes("PAN");
      }
      if (activeCategory === "Certificates") {
        return (
          s.category === "Certificates" ||
          s.category === "Certificate" ||
          s.id.startsWith("CASTE-") ||
          s.id.startsWith("INCOME-") ||
          s.id === "SVC-RTPS-CERTIFICATE-BR" ||
          /caste|income|certificate/i.test(s.name)
        );
      }
      if (activeCategory === "Citizen Documents") {
        return (
          s.category === "Citizen Documents" ||
          s.category === "Citizen" ||
          s.id === "SVC-RATION-PRINT" ||
          s.id === "SVC-AGRISTACK-FARMER" ||
          s.id === "SVC-UDYOG-AADHAAR" ||
          s.id === "SVC-PASSPORT-VERIFY" ||
          s.id.startsWith("SVC-RATION") ||
          s.id.startsWith("SVC-FARMER")
        );
      }
      if (activeCategory === "Utilities & Banking") {
        return (
          s.category === "Utilities & Banking" ||
          s.category === "Tax" ||
          s.category === "Financial Documents" ||
          s.category === "Utilities Documents" ||
          s.id.startsWith("ITR-") ||
          s.id.startsWith("GST-") ||
          s.id.startsWith("SVC-MOBILE-TO-") ||
          s.id.startsWith("SVC-MCA") ||
          s.id.startsWith("SVC-DIN") ||
          s.id.startsWith("SVC-TIN") ||
          s.id === "SVC-ELECTRIC-BILL" ||
          s.id === "SVC-GST-DETAILS" ||
          s.id === "SVC-IFSC-DETAILS"
        );
      }
      return s.category === activeCategory;
    });
  }, [search, activeCategory, allAvailableServices]);

  const openApplication = (service: any) => {
    if (service.status === "disabled") {
      alert("This service is currently disabled by administrator.");
      return;
    }
    setForm({});
    setFiles({});
    setSelectedFiles({});
    setSubmitMessage("");
    const current = services.find(s => s.id === service.id);
    if (!current) {
      setSelectedService({
        ...service,
        customerPrice: service.customerPrice ?? 107,
        documents: service.documents || [],
      });
      return;
    }
    setSelectedService({ ...service, ...current });
  };

  const fieldDefs = useMemo(() => {
    if (!selectedService) return [];
    const names = ["Full Name", "Date of Birth", "Mobile Number", "Email Address", "Father's Name"];
    if (selectedService.id?.startsWith("PAN-")) {
      if (selectedService.id === "PAN-FIND") return ["Aadhaar Number", "Mobile Number"];
      if (selectedService.id === "PAN-STATUS" || selectedService.id === "PAN-UTI-STATUS") return ["Application / Coupon No", "Date of Birth"];
      if (selectedService.id === "PAN-NSDL-STATUS") return ["15-Digit Acknowledgement No"];
      if (selectedService.id === "PAN-REPRINT") return ["Full Name", "PAN Number", "Aadhaar Number", "Mobile Number"];
      if (selectedService.id === "PAN-CORRECTION") return ["Full Name", "PAN Number", "Date of Birth", "Mobile Number", "Father's Name", "Aadhaar Number"];
      if (selectedService.id === "PAN-NSDL") return ["Full Name", "Date of Birth", "Mobile Number", "Email Address", "Aadhaar Number"];
      return ["Full Name", "Date of Birth", "Mobile Number", "Email Address", "Father's Name", "Aadhaar Number"];
    }
    if (selectedService.id?.startsWith("VOTER-")) return [...names, "Aadhaar Number", "Address"];
    if (selectedService.id?.startsWith("DL-")) return [...names, "Aadhaar Number", "Address", "Licence Number"];
    if (selectedService.id?.startsWith("RC-")) return [...names, "Aadhaar Number", "Vehicle Registration Number"];
    if (selectedService.id?.startsWith("ITR-")) return [...names, "PAN Number", "Assessment Year"];
    if (selectedService.id?.startsWith("GST-")) return [...names, "PAN Number", "Business Name", "Business Address"];
    if (selectedService.id?.startsWith("CASTE-")) return [...names, "Aadhaar Number", "Caste / Category", "Address"];
    if (selectedService.id?.startsWith("INCOME-")) return [...names, "Aadhaar Number", "Annual Family Income (INR)", "Address"];
    return [...names, "Aadhaar Number", "Address"];
  }, [selectedService]);

  const submitApplication = async () => {
    if (!selectedService) return;
    const required = fieldDefs.filter(f => f !== "Email Address");
    const missing = required.find(f => !(form[f] || "").trim());
    if (missing) { setSubmitMessage(`Please enter ${missing}.`); return; }
    const missingDocument = selectedService.documents.find((name: string) => !selectedFiles[name]);
    if (missingDocument) { setSubmitMessage(`Please upload ${missingDocument}.`); return; }
    setSubmitting(true); setSubmitMessage("");
    try {
      const created = await api<any>("/applications", {
        method: "POST",
        body: JSON.stringify({
          serviceId: selectedService.id, serviceName: selectedService.name,
          category: selectedService.category || "Government", customerPrice: selectedService.customerPrice,
          commission: 0, applicant: form,
          documents: selectedService.documents.map((name: string) => ({ name, fileName: files[name] || null })),
        }),
      });
      const application = created.application;
      for (const doc of selectedService.documents) {
        const file = selectedFiles[doc];
        if (!file) continue;
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(new Error(`Could not read ${doc}`)); reader.readAsDataURL(file);
        });
        await api(`/applications/${application.applicationId}/documents`, { method: "POST", body: JSON.stringify({ documentName: doc, fileName: file.name, mimeType: file.type, data: dataUrl }) });
      }
      const price = Number(selectedService.customerPrice || 0);
      if (price <= 0) {
        setSubmitMessage(`Application ${application.applicationId} submitted successfully.`);
        setForm({}); setFiles({}); setSelectedFiles({});
        return;
      }

      const currentBalance = Number(wallet?.balance || 0);
      if (currentBalance < price) {
        setSubmitMessage(
          `Application ${application.applicationId} saved! Insufficient LD Wallet balance (Available: ₹${currentBalance.toFixed(2)}, Required: ₹${price.toFixed(2)}). Under platform policy, all services are paid from your wallet. Please top up your wallet in the Wallet page or Applications tab to complete payment.`
        );
        setForm({}); setFiles({}); setSelectedFiles({});
        return;
      }

      const res = await api<any>("/payments/pay-wallet", {
        method: "POST",
        body: JSON.stringify({ applicationId: application.applicationId }),
      });
      if (res.wallet?.balance !== undefined) {
        updateBalance(res.wallet.balance);
      } else {
        await refreshWallet();
      }
      setSubmitMessage(
        `Application ${application.applicationId} submitted successfully! ₹${price} paid from your LD Wallet. Remaining balance: ₹${Number(res.wallet?.balance || 0).toFixed(2)}.`
      );
      setForm({}); setFiles({}); setSelectedFiles({});
    } catch (e: any) { setSubmitMessage(e.message || "Unable to submit application"); }
    finally { setSubmitting(false); }
  };

  const handleBuyCoupons = async () => {
    setBuyingCoupon(true);
    setCouponFeedback("");
    try {
      const res = await api<any>("/panmitra/buy-coupons", {
        method: "POST",
        body: JSON.stringify({ quantity: buyQty, type: buyType }),
      });
      if (res.walletBalance !== undefined) {
        updateBalance(res.walletBalance);
      } else {
        await refreshWallet();
      }
      setCouponFeedback(res.message || "Coupons allocated successfully!");
      setBuyCouponOpen(false);
      api<any>("/panmitra/vle-profile").then(setVleProfile).catch(() => { });
    } catch (err: any) {
      setCouponFeedback(err.message || "Failed to purchase coupons");
    } finally {
      setBuyingCoupon(false);
    }
  };

  const handleRequestVle = async () => {
    setRequestingVle(true);
    setRequestVleMsg("");
    try {
      const res = await api<any>("/panmitra/request-vle", { method: "POST" });
      setRequestVleMsg(res.message || "Request submitted successfully to LD Service Zone!");
      api<any>("/panmitra/vle-profile").then(setVleProfile).catch(() => { });
    } catch (e: any) {
      setRequestVleMsg(e.message || "Failed to submit request.");
    } finally {
      setRequestingVle(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-[1180px]">
      <section className="relative overflow-hidden rounded-3xl border border-[#E2E8F0] bg-gradient-to-br from-white via-[#F7F9FF] to-[#EEF4FF] p-6 sm:p-7 shadow-sm">
        <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-[#6D5DFB]/10 blur-2xl" />
        <div className="relative flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-[#E2E8F0] text-xs font-semibold text-[#4F46E5] shadow-sm">
              ✨ Official Citizen & Digital Services Hub
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0F172A] mt-3">All Services</h1>
            <p className="text-[#64748B] text-sm mt-1 max-w-xl">Official paperless PAN card issuance, instant vehicle prints, citizen document downloads, and live tracking.</p>
          </div>
          <div className="grid grid-cols-3 gap-2 min-w-[290px]">
            {[
              ["24/7", "Digital Access", "bg-blue-50 text-blue-700"],
              ["UTIITSL", "PSA Channel", "bg-emerald-50 text-emerald-700"],
              ["Fast", "e-KYC & Status", "bg-violet-50 text-violet-700"],
            ].map(([v, l, c]) => (
              <div key={l} className={`rounded-2xl p-3 ${c}`}>
                <p className="font-bold text-sm">{v}</p><p className="text-[10px] mt-0.5 opacity-80">{l}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* VLE Agency Banner */}
      {vleProfile?.hasVle ? (
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-violet-950 via-indigo-950 to-slate-900 p-6 text-white shadow-xl border border-violet-700/50">
          <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                  Official UTI PSA Agency Active
                </span>
                <span className="text-[10px] text-violet-300 bg-white/10 px-2.5 py-0.5 rounded-full">
                  via LD Service Zone
                </span>
              </div>
              <div className="flex flex-wrap items-baseline gap-3">
                <h4 className="font-display text-xl font-extrabold text-white">UTIITSL Paperless Agent Portal</h4>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-violet-800/40 border border-violet-500/40">
                  <span className="text-xs text-violet-300">PSA Login ID:</span>
                  <span className="font-mono text-sm font-black text-amber-300 tracking-wide select-all">{vleProfile.vleId}</span>
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(vleProfile.vleId);
                      alert("PSA Login ID copied: " + vleProfile.vleId);
                    }}
                    title="Copy PSA ID"
                    className="ml-1 text-[11px] px-1.5 py-0.5 rounded bg-violet-700/60 hover:bg-violet-600 text-white font-medium"
                  >
                    Copy
                  </button>
                </div>
                {vleProfile.registrationCode && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-900/40 border border-emerald-500/40">
                    <span className="text-xs text-emerald-300">Reg Code:</span>
                    <span className="font-mono text-sm font-black text-emerald-200 tracking-wide select-all">{vleProfile.registrationCode}</span>
                  </div>
                )}
              </div>
              <p className="text-xs text-slate-300 leading-relaxed max-w-2xl">
                🔐 <strong>First Login Instructions:</strong> Log in at UTI PSA portal using your ID <span className="font-mono text-amber-300 font-semibold">{vleProfile.vleId}</span>. Check your email ({vleProfile.user?.email || "registered email"}) for your initial login password sent by UTIITSL.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={() => setBuyCouponOpen(true)}
                className="px-4 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 active:scale-95 text-white text-xs font-bold transition shadow-lg shadow-violet-600/30 flex items-center gap-2"
              >
                <span>🎟️</span> Buy PAN Coupons
              </button>
              <a
                href={vleProfile.psaLoginUrl || "https://www.psaonline.utiitsl.com/psapanservices/forms/login.html/loginHome"}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 active:scale-95 text-white text-xs font-bold transition shadow-lg shadow-emerald-700/30 flex items-center gap-1.5"
              >
                <span>↗</span> Launch PSA Login Portal
              </a>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-3xl bg-gradient-to-r from-blue-50 via-indigo-50 to-violet-50 border border-blue-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-violet-100 text-violet-700 flex items-center justify-center text-2xl">🏢</div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-widest text-violet-700 bg-violet-100 px-2 py-0.5 rounded-md">Direct Agent ID</span>
                <span className="text-[11px] font-semibold text-slate-500">Issued by LD Service Zone</span>
              </div>
              <p className="font-bold text-sm text-[#0F172A] mt-0.5">Official UTI PSA Partner ID</p>
              <p className="text-[11px] text-[#64748B]">
                Get your official UTI PSA VLE credentials through LD Service Zone to process paperless PAN cards directly.
              </p>
              {requestVleMsg && (
                <p className="text-xs font-semibold text-emerald-700 mt-1">{requestVleMsg}</p>
              )}
            </div>
          </div>
          <button
            onClick={handleRequestVle}
            disabled={requestingVle || vleProfile?.vleRequested}
            className="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:bg-emerald-600 text-white text-xs font-bold transition shadow-md shadow-violet-500/20 whitespace-nowrap"
          >
            {requestingVle ? "Submitting..." : vleProfile?.vleRequested ? "✓ ID Requested (Pending Admin Approval)" : "Request UTI ID Activation →"}
          </button>
        </div>
      )}

      {couponFeedback && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex justify-between items-center">
          <span>{couponFeedback}</span>
          <button onClick={() => setCouponFeedback("")} className="text-emerald-700 font-bold text-sm">×</button>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="flex flex-col lg:flex-row gap-3">
        <div className="flex-1 relative">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg">🔍</span>
          <input
            aria-label="Search services"
            placeholder="Search services across Vehicle, Aadhaar, Voter, PAN, Citizen documents..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-11 pr-4 py-3.5 rounded-2xl border border-[#E2E8F0] bg-white text-[#0F172A] text-sm shadow-sm focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-[#1D56D8] placeholder-[#A0AEC0]"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {categories.map(c => {
            const count = categoryCounts[c];
            return (
              <button
                key={c}
                onClick={() => setActiveCategory(c)}
                className={`whitespace-nowrap px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold border transition-all flex items-center gap-2 ${activeCategory === c
                  ? "bg-[#1D56D8] text-white border-[#1D56D8] shadow-md shadow-blue-200"
                  : "bg-white border-[#E2E8F0] text-[#475569] hover:border-blue-300 hover:bg-blue-50/50"
                  }`}
              >
                <span>{c}</span>
                {typeof count === "number" && (
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${activeCategory === c
                      ? "bg-white/20 text-white"
                      : "bg-slate-100 text-slate-500"
                      }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Direct Grid of PAN Services */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="font-display font-bold text-[#0F172A]">Available Services</h2>
            <p className="text-xs text-[#94A3B8]">Select an option to apply, buy coupons, or track status.</p>
          </div>
          <span className="text-xs font-semibold text-[#64748B] bg-[#F8FAFC] px-3 py-1.5 rounded-full border border-[#E2E8F0]">
            {filteredServices.length} Services Available
          </span>
        </div>

        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredServices.map((item: any) => {
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === "SVC-RC-PRINT") {
                    setRcModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-DL-PRINT") {
                    setDlModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-RATION-PRINT") {
                    setRationModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-VEHICLE-CHALLAN") {
                    setChallanModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-ABHA-CARD") {
                    setAbhaModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-VOTER-VERIFY") {
                    setVoterVerifyModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-VOTER-PDF") {
                    setVoterPdfModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-VOTER-MOBILE-LINK") {
                    setVoterLinkModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-VOTER-MANUAL-PDF") {
                    setVoterManualModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-LL-PDF") {
                    setLlModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-LL-PASS-BOT") {
                    setLlPassModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-LL-PASS-MANUAL") {
                    setLlManualModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-CHASSIS-TO-RC") {
                    setChassisModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-RC-TO-MOBILE") {
                    setRcMobileModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-ESHRAM-CARD") {
                    setEshramModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-AADHAAR-PVC") {
                    setPvcModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-AADHAAR-MANUAL") {
                    setAadhaarManualModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-AGRISTACK-FARMER") {
                    setFarmerModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-UDYOG-AADHAAR") {
                    setUdyamModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-NPCI-STATUS") {
                    setNpciModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-GST-DETAILS") {
                    setGstModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-PASSPORT-VERIFY") {
                    setPassportModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-IFSC-DETAILS") {
                    setIfscModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-ELECTRIC-BILL") {
                    setBillModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-PAN-DETAILS") {
                    setPanDetailsModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-GST-TO-PAN") {
                    setGstToPanModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-PAN-TO-GST") {
                    setPanToGstModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-PAN-TO-AADHAAR") {
                    setPanToAadhaarModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-MOBILE-TO-RC") {
                    setMobileToRcModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-PAN-ADDRESS-DETAILS") {
                    setPanAddressModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-PAN-OCR") {
                    setPanOcrModalOpen(true);
                    return;
                  }
                  if (item.id === "SVC-PAN-PRINT-V2") {
                    setPanPrintModalOpen(true);
                    return;
                  }
                  if (item.id === "PAN-FIND") {
                    setPanFindModalOpen(true);
                    return;
                  }
                  if (item.id === "PAN-UTI") {
                    setUtiModalOpen(true);
                    return;
                  }
                  if (item.id === "PAN-UTI-COUPON") {
                    setBuyCouponOpen(true);
                    return;
                  }
                  if (item.id === "PAN-UTI-STATUS") {
                    setUtiStatusOpen(true);
                    return;
                  }
                  if (item.id === "PAN-NSDL-STATUS") {
                    setNsdlStatusOpen(true);
                    return;
                  }
                  if (item.id === "PAN-NSDL") {
                    setNsdlModalOpen(true);
                    return;
                  }
                  if (item.isDynamicApinice || item.routePath) {
                    setSelectedDynamicService(item);
                    setDynamicForm({});
                    setDynamicFile(null);
                    setDynamicFileBase64("");
                    setDynamicError("");
                    setDynamicResult(null);
                    setDynamicModalOpen(true);
                    return;
                  }
                  openApplication({ ...item, category: item.category || "PAN" });
                }}
                className="group rounded-3xl border border-[#E2E8F0] bg-white p-5 text-left hover:border-violet-300 hover:shadow-xl hover:-translate-y-1 transition-all"
              >
                <div className="flex items-start justify-between">
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shadow-inner" style={{ backgroundColor: (item.color || "#4F46E5") + "20" }}>
                    {item.icon}
                  </div>
                  <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${item.badge === "VEHICLE PRINT"
                    ? "bg-cyan-50 text-cyan-700 border border-cyan-200"
                    : item.badge === "TRAFFIC CHALLAN"
                      ? "bg-amber-50 text-amber-700 border border-amber-200"
                      : item.badge === "CITIZEN PRINT"
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : item.badge === "HEALTH CARD"
                          ? "bg-teal-50 text-teal-700 border border-teal-200"
                          : item.badge === "VOTER VERIFY"
                            ? "bg-indigo-50 text-indigo-700 border border-indigo-200"
                            : item.badge === "VOTER PDF"
                              ? "bg-purple-50 text-purple-700 border border-purple-200"
                              : item.badge === "VOTER LINK"
                                ? "bg-pink-50 text-pink-700 border border-pink-200"
                                : item.badge === "LL PDF"
                                  ? "bg-sky-50 text-sky-700 border border-sky-200"
                                  : item.badge === "CHASSIS SEARCH"
                                    ? "bg-orange-50 text-orange-700 border border-orange-200"
                                    : item.badge === "RC MOBILE"
                                      ? "bg-blue-50 text-blue-700 border border-blue-200"
                                      : item.badge === "ESHRAM CARD"
                                        ? "bg-orange-50 text-orange-700 border border-orange-200"
                                        : item.badge === "AADHAAR PVC"
                                          ? "bg-sky-50 text-sky-700 border border-sky-200"
                                          : item.badge === "FARMER PDF"
                                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                            : item.badge === "MSME / UDYAM"
                                              ? "bg-amber-50 text-amber-700 border border-amber-200"
                                              : item.badge === "NPCI / DBT"
                                                ? "bg-blue-50 text-blue-700 border border-blue-200"
                                                : item.badge === "GST VERIFY"
                                                  ? "bg-indigo-50 text-indigo-700 border border-indigo-200"
                                                  : item.badge === "PASSPORT VERIFY"
                                                    ? "bg-teal-50 text-teal-700 border border-teal-200"
                                                    : item.badge === "IFSC LOOKUP"
                                                      ? "bg-blue-50 text-blue-700 border border-blue-200"
                                                      : item.badge === "ELECTRIC BILL"
                                                        ? "bg-amber-50 text-amber-700 border border-amber-200"
                                                        : item.badge === "PAN VERIFY"
                                                          ? "bg-indigo-50 text-indigo-700 border border-indigo-200"
                                                          : "bg-violet-50 text-violet-700"
                    }`}>
                    {item.badge || "PAN SERVICE"}
                  </span>
                </div>
                <h4 className="font-bold text-[#0F172A] mt-4">{item.name}</h4>
                <p className="text-xs text-[#64748B] mt-1">⏱ {item.processingTime}</p>
                <p className="text-[11px] text-slate-500 mt-1 line-clamp-1">{item.description}</p>
                <div className="mt-4 rounded-xl bg-[#F8FAFC] border border-[#EEF2F7] p-3 flex justify-between items-center">
                  <span className="text-[11px] text-[#64748B]">Service Fee</span>
                  <span className="font-bold text-sm text-[#0F172A]">
                    {item.customerPrice === 0 ? "Free" : `₹${Number(item.customerPrice).toFixed(2)}`}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5 mt-4">
                  {item.documents?.map((d: string) => (
                    <span key={d} className="text-[9px] px-2 py-1 rounded-full bg-[#F1F4F9] text-[#475569]">{d}</span>
                  ))}
                </div>
                <div className="mt-4 text-sm font-bold text-[#4F46E5] group-hover:translate-x-1 transition-transform flex items-center gap-1">
                  <span>Open {item.name}</span>
                  <span>→</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          ["🏛️", "Authorized Channel", "Direct UTIITSL & NSDL paperless portal access", "bg-emerald-50"],
          ["⚡", "Fast Processing", "Instant biometric & OTP verification", "bg-amber-50"],
          ["🛡️", "Secure & Safe", "Protected government application workflow", "bg-blue-50"],
          ["🎧", "24/7 Support", "Help your customers with confidence", "bg-violet-50"],
        ].map(([i, t, d, bg]) => (
          <div key={t} className={`rounded-2xl border border-[#E2E8F0] ${bg} p-4`}>
            <div className="text-2xl">{i}</div>
            <p className="font-bold text-sm text-[#0F172A] mt-2">{t}</p>
            <p className="text-[11px] text-[#64748B] mt-1">{d}</p>
          </div>
        ))}
      </section>

      {/* Buy Coupons Modal */}
      {buyCouponOpen && (
        <div className="fixed inset-0 z-50 bg-[#07111F]/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-base text-[#0F172A]">Buy UTI/NSDL PAN Coupons</h3>
                <p className="text-[11px] text-slate-400">Deducted directly from your LD Wallet balance</p>
              </div>
              <button onClick={() => setBuyCouponOpen(false)} className="text-slate-400 hover:text-slate-600 text-xl font-bold">×</button>
            </div>

            <div className="space-y-3 text-xs">
              <label className="block">
                <span className="font-semibold text-slate-700 mb-1 block">Coupon Type</span>
                <select
                  value={buyType}
                  onChange={(e) => setBuyType(e.target.value)}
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
                  value={buyQty}
                  onChange={(e) => setBuyQty(Math.max(1, parseInt(e.target.value, 10) || 1))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:border-violet-500"
                />
              </label>

              <div className="rounded-2xl bg-violet-50 border border-violet-100 p-3 space-y-1">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-violet-700 font-medium">Total Cost:</span>
                  <span className="font-mono font-bold text-violet-900 text-sm">
                    ₹{(buyQty * (buyType === "2" ? 72 : 107)).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between items-center text-[11px] text-violet-600 pt-1 border-t border-violet-200/50">
                  <span>Available Wallet Balance:</span>
                  <span className="font-mono font-bold">₹{Number(wallet?.balance || 0).toFixed(2)}</span>
                </div>
              </div>
            </div>

            <button
              onClick={handleBuyCoupons}
              disabled={buyingCoupon || (Number(wallet?.balance || 0) < (buyQty * (buyType === "2" ? 72 : 107)))}
              className="w-full py-3 bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs rounded-xl transition shadow-md shadow-violet-500/20 disabled:opacity-50"
            >
              {buyingCoupon ? "Processing Allocation..." : Number(wallet?.balance || 0) < (buyQty * (buyType === "2" ? 72 : 107)) ? "Insufficient Wallet Balance" : "Confirm & Pay from Wallet"}
            </button>
          </div>
        </div>
      )}

      {/* UTI PAN Hub Modal */}
      {utiModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#07111F]/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setUtiModalOpen(false)}>
          <div className="bg-white rounded-3xl w-full max-w-lg p-6 shadow-2xl space-y-5" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-violet-100 text-violet-700 flex items-center justify-center text-xl">🏢</div>
                <div>
                  <h3 className="font-bold text-base text-[#0F172A]">UTI PSA Paperless PAN Hub</h3>
                  <p className="text-[11px] text-slate-400">Official Government Channel via LD Service Zone</p>
                </div>
              </div>
              <button onClick={() => setUtiModalOpen(false)} className="text-slate-400 hover:text-slate-600 text-xl font-bold">×</button>
            </div>

            {vleProfile?.hasVle ? (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-gradient-to-br from-violet-900 to-indigo-950 text-white space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-400">Official Agent Active</span>
                    <span className="font-mono text-xs px-2.5 py-0.5 rounded-full bg-white/10 font-bold text-violet-200">
                      ID: {vleProfile.vleId}
                    </span>
                  </div>
                  <p className="text-sm font-extrabold">UTIITSL PSA Authorized VLE</p>
                  <p className="text-xs text-slate-300">
                    Available Coupons: <span className="font-mono font-bold text-emerald-300">{vleProfile.vleStatus?.couponsAvailable ?? "Active"}</span>
                  </p>
                  <p className="text-[10px] text-violet-300">Credential issued & backed by LD Service Zone</p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => {
                      setUtiModalOpen(false);
                      setBuyCouponOpen(true);
                    }}
                    className="p-3.5 rounded-2xl bg-violet-50 hover:bg-violet-100 border border-violet-200 text-left space-y-1 transition"
                  >
                    <span className="text-lg">🎟️</span>
                    <p className="font-bold text-xs text-violet-900">Buy UTI Coupons</p>
                    <p className="text-[10px] text-violet-700">Add coupons to your UTI ID</p>
                  </button>

                  <a
                    href="https://www.psaonline.utiitsl.com/psaonline/"
                    target="_blank"
                    rel="noreferrer"
                    className="p-3.5 rounded-2xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-left space-y-1 transition"
                  >
                    <span className="text-lg">↗</span>
                    <p className="font-bold text-xs text-indigo-900">Launch UTI Portal</p>
                    <p className="text-[10px] text-indigo-700">Login to PSAonline</p>
                  </a>
                </div>

                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
                  <p className="font-bold text-slate-800">Need a password reset for your UTI PSA portal?</p>
                  <p className="text-[11px]">Contact your LD Service Zone distributor support or ask admin to reset your credentials instantly.</p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-gradient-to-br from-violet-50 via-indigo-50 to-blue-50 border border-violet-200 space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-violet-700 bg-white px-2 py-0.5 rounded-md border border-violet-200">
                    ID Via LD Service Zone
                  </span>
                  <h4 className="font-bold text-sm text-[#0F172A]">Get Your Official UTI PSA ID Through Us</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    LD Service Zone is an authorized distributor providing direct government UTIITSL VLE Agent IDs.
                    With your ID, you can issue paperless biometric thumbprint & Aadhaar OTP PAN cards in minutes!
                  </p>
                </div>

                {requestVleMsg && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
                    {requestVleMsg}
                  </div>
                )}

                <button
                  onClick={handleRequestVle}
                  disabled={requestingVle || vleProfile?.vleRequested}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 disabled:from-emerald-600 disabled:to-emerald-700 text-white font-bold text-xs transition shadow-lg shadow-violet-500/20"
                >
                  {requestingVle
                    ? "Submitting to LD Service Zone..."
                    : vleProfile?.vleRequested
                      ? "✓ UTI ID Requested — Admin is Activating"
                      : "Request Official UTI PSA ID Now →"}
                </button>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs text-slate-500">Need to apply for a customer right now?</span>
                  <button
                    onClick={() => {
                      setUtiModalOpen(false);
                      const s = services.find(x => x.id === "PAN-NEW") || { id: "PAN-NEW", name: "New PAN Card", customerPrice: 107, commission: 0, documents: ["Aadhaar", "DOB Proof", "Photograph"] };
                      openApplication({ ...s, category: "PAN" });
                    }}
                    className="text-xs font-bold text-violet-700 hover:underline"
                  >
                    Use Assisted Form 49A →
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* UTI PAN Status Modal */}
      {utiStatusOpen && (
        <div className="fixed inset-0 z-50 bg-[#07111F]/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setUtiStatusOpen(false)}>
          <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">⏱️</span>
                <div>
                  <h3 className="font-bold text-base text-[#0F172A]">UTI PAN Application Status</h3>
                  <p className="text-[11px] text-slate-400">Track UTIITSL Application / Coupon</p>
                </div>
              </div>
              <button onClick={() => setUtiStatusOpen(false)} className="text-slate-400 hover:text-slate-600 text-xl font-bold">×</button>
            </div>

            <div className="space-y-3 text-xs">
              <label className="block">
                <span className="font-semibold text-slate-700 mb-1 block">Application / Coupon Number *</span>
                <input
                  type="text"
                  value={utiAppNo}
                  onChange={e => setUtiAppNo(e.target.value)}
                  placeholder="e.g. U-A123456789 or Coupon No"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 outline-none focus:border-violet-500 font-mono uppercase"
                />
              </label>

              <label className="block">
                <span className="font-semibold text-slate-700 mb-1 block">Applicant Date of Birth (Optional)</span>
                <input
                  type="date"
                  value={utiDob}
                  onChange={e => setUtiDob(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 outline-none focus:border-violet-500"
                />
              </label>
            </div>

            <div className="p-3 rounded-2xl bg-violet-50 border border-violet-100 text-[11px] text-violet-800">
              ℹ️ Opens the official Government UTIITSL Live PAN Tracking portal in real-time.
            </div>

            <a
              href="https://www.trackpan.utiitsl.com/PANONLINE/trackApp"
              target="_blank"
              rel="noreferrer"
              className="w-full py-3 bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs rounded-xl transition shadow-md shadow-violet-500/20 flex items-center justify-center gap-2 text-center"
            >
              <span>Track Live on Official UTI Portal ↗</span>
            </a>
          </div>
        </div>
      )}

      {/* NSDL PAN Status Modal */}
      {nsdlStatusOpen && (
        <div className="fixed inset-0 z-50 bg-[#07111F]/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setNsdlStatusOpen(false)}>
          <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl space-y-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">🔎</span>
                <div>
                  <h3 className="font-bold text-base text-[#0F172A]">NSDL PAN Application Status</h3>
                  <p className="text-[11px] text-slate-400">Track NSDL TIN 15-Digit Acknowledgement</p>
                </div>
              </div>
              <button onClick={() => setNsdlStatusOpen(false)} className="text-slate-400 hover:text-slate-600 text-xl font-bold">×</button>
            </div>

            <div className="space-y-3 text-xs">
              <label className="block">
                <span className="font-semibold text-slate-700 mb-1 block">15-Digit Acknowledgement Number *</span>
                <input
                  type="text"
                  value={nsdlAckNo}
                  onChange={e => setNsdlAckNo(e.target.value.replace(/\D/g, "").slice(0, 15))}
                  placeholder="e.g. 881010101010101"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 outline-none focus:border-blue-500 font-mono text-sm"
                />
              </label>
            </div>

            <div className="p-3 rounded-2xl bg-blue-50 border border-blue-100 text-[11px] text-blue-800">
              ℹ️ Opens the official Protean / NSDL TIN e-Gov Tracking system.
            </div>

            <a
              href="https://tin.tin.nsdl.com/pantan/StatusTrack.html"
              target="_blank"
              rel="noreferrer"
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl transition shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 text-center"
            >
              <span>Track Live on Official NSDL TIN Portal ↗</span>
            </a>
          </div>
        </div>
      )}

      {/* NSDL (Protean) PAN Portal Modal */}
      {nsdlModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#07111F]/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setNsdlModalOpen(false)}>
          <div className="bg-white rounded-3xl w-full max-w-lg p-6 shadow-2xl space-y-5" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center text-xl">📑</div>
                <div>
                  <h3 className="font-bold text-base text-[#0F172A]">NSDL (Protean) eKYC PAN Portal</h3>
                  <p className="text-[11px] text-slate-400">Fast Paperless Biometric & OTP PAN Application</p>
                </div>
              </div>
              <button onClick={() => setNsdlModalOpen(false)} className="text-slate-400 hover:text-slate-600 text-xl font-bold">×</button>
            </div>

            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-900 via-indigo-900 to-slate-900 text-white space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-blue-300">Protean Official Portal</span>
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-white/10 font-bold text-emerald-300">Fast 2-Hour e-PAN</span>
                </div>
                <h4 className="text-sm font-extrabold">Instant Paperless Biometric PAN Application</h4>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Retailers submit applications directly on the official Protean / NSDL portal using customer Aadhaar biometric thumbprint or mobile OTP. No physical paper sending required!
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-2">
                <p className="font-bold text-slate-900">How to process on NSDL portal:</p>
                <ol className="list-decimal pl-4 space-y-1 text-[11px] text-slate-600">
                  <li>Launch the official Protean / NSDL Online Services portal.</li>
                  <li>Select Application Type: <strong>New PAN - Indian Citizen (Form 49A)</strong>.</li>
                  <li>Select <strong>Paperless e-KYC & e-Sign</strong> (Scan thumbprint on biometric device).</li>
                  <li>e-PAN is generated and emailed within 2 hours; physical card is mailed to customer address.</li>
                </ol>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <a
                  href="https://onlineservices.nsdl.com/paam/endUserRegisterContact.html"
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl transition shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 text-center"
                >
                  <span>Launch Official NSDL Portal ↗</span>
                </a>
                <button
                  onClick={() => {
                    setNsdlModalOpen(false);
                    setNsdlStatusOpen(true);
                  }}
                  className="px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition"
                >
                  Track Application Status →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedService && (
        <div className="fixed inset-0 bg-[#07111F]/70 backdrop-blur-sm z-50 flex items-center justify-end" onClick={() => setSelectedService(null)}>
          <div className="bg-[#F8FAFC] w-full max-w-xl h-full overflow-y-auto shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-[#E2E8F0] p-5 sm:p-6 flex items-start justify-between">
              <div><div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 text-[10px] font-bold uppercase">{selectedService.category || "SERVICE"}</div><h3 className="font-display font-extrabold text-[#0F172A] text-xl mt-2">{selectedService.name}</h3><div className="flex gap-2 mt-2"><span className="text-xs px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-semibold">Government Processing Fee: ₹{selectedService.customerPrice}</span></div></div>
              <button onClick={() => setSelectedService(null)} className="w-10 h-10 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[#64748B] hover:text-[#0F172A] text-xl">×</button>
            </div>

            <div className="p-5 sm:p-6 space-y-5">
              <div className="grid grid-cols-5 gap-1.5">
                {["Details", "Documents", "Review", "Payment", "Submit"].map((st, i) => <div key={st} className="text-center"><div className={`mx-auto w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${i === 0 ? "bg-gradient-to-br from-[#1D56D8] to-[#6D5DFB] text-white shadow-md" : "bg-white border border-[#E2E8F0] text-[#94A3B8]"}`}>{i + 1}</div><p className={`text-[9px] mt-1.5 ${i === 0 ? "font-bold text-[#1D56D8]" : "text-[#94A3B8]"}`}>{st}</p></div>)}
              </div>

              <div className="rounded-3xl bg-gradient-to-r from-violet-50 to-blue-50 border border-violet-100 p-4 flex gap-3">
                <div className="w-11 h-11 shrink-0 rounded-2xl bg-white flex items-center justify-center text-2xl shadow-sm">{selectedService.id?.startsWith("PAN-") ? "🪪" : iconFor(selectedService.category)}</div>
                <div><p className="font-bold text-[#0F172A]">Start your {selectedService.name}</p><p className="text-xs text-[#64748B] mt-1">Enter applicant details below. Your application will be saved to the project backend.</p></div>
              </div>

              <section className="rounded-3xl bg-white border border-[#E2E8F0] p-5 shadow-sm">
                <div className="flex items-center gap-2 mb-4"><span className="w-8 h-8 rounded-xl bg-blue-50 flex items-center justify-center">👤</span><div><h4 className="font-bold text-[#0F172A]">Applicant Details</h4><p className="text-[10px] text-[#94A3B8]">Customer information</p></div></div>
                <div className="grid sm:grid-cols-2 gap-3">
                  {fieldDefs.map(f => {
                    const key = f;
                    const type = f === "Email Address" ? "email" : f === "Date of Birth" ? "date" : f.includes("Number") || f === "Mobile Number" ? "tel" : "text";
                    return <label key={f} className="block"><span className="block text-[11px] font-semibold text-[#64748B] mb-1.5">{f}</span><input type={type} value={form[key] || ""} onChange={e => setForm(prev => ({ ...prev, [key]: e.target.value }))} placeholder={`Enter ${f.toLowerCase()}`} className="w-full px-3.5 py-3 rounded-2xl border border-[#E2E8F0] bg-[#FCFDFE] text-sm text-[#0F172A] outline-none focus:border-[#1D56D8] focus:ring-4 focus:ring-blue-50 transition-all" /></label>;
                  })}
                </div>
              </section>

              <section className="rounded-3xl bg-white border border-[#E2E8F0] p-5 shadow-sm">
                <div className="flex items-center gap-2 mb-4"><span className="w-8 h-8 rounded-xl bg-violet-50 flex items-center justify-center">📎</span><div><h4 className="font-bold text-[#0F172A]">Required Documents</h4><p className="text-[10px] text-[#94A3B8]">Attach files for the application</p></div></div>
                <div className="space-y-2.5">
                  {selectedService.documents.map((d: string) => (
                    <button key={d} type="button" onClick={() => fileRefs.current[d]?.click()} className="w-full flex items-center justify-between gap-3 p-3 rounded-2xl border border-dashed border-[#D8E0EA] bg-[#FCFDFE] hover:bg-blue-50/40 hover:border-blue-300 transition-all text-left">
                      <div className="flex items-center gap-3"><span className={`w-10 h-10 rounded-xl flex items-center justify-center ${files[d] ? "bg-emerald-50" : "bg-slate-100"}`}>{files[d] ? "✓" : "📄"}</span><div><p className="text-sm font-semibold text-[#0F172A]">{d}</p><p className="text-[10px] text-[#94A3B8]">{files[d] || "Click to choose a file"}</p></div></div><span className="text-xs font-bold text-[#1D56D8]">{files[d] ? "Change" : "Upload"}</span><input ref={el => { fileRefs.current[d] = el; }} type="file" className="hidden" accept=".jpg,.jpeg,.png,.pdf" onChange={e => { const file = e.target.files?.[0]; if (file) { setFiles(prev => ({ ...prev, [d]: file.name })); setSelectedFiles(prev => ({ ...prev, [d]: file })); } }} />
                    </button>
                  ))}
                </div>
              </section>

              <div className="rounded-2xl border border-blue-100 bg-blue-50/70 p-4 flex gap-3"><span className="text-lg">🛡️</span><div><p className="text-xs font-bold text-blue-900">Important</p><p className="text-[10px] text-blue-700 mt-1">Use valid customer details and clear documents. Your application is stored by the backend and visible to authorized admin users.</p></div></div>

              {selectedService.customerPrice > 0 && (
                <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
                  <span className="font-semibold text-slate-700">LD Wallet Balance:</span>
                  <span className="font-mono font-bold text-slate-900">
                    ₹{Number(wallet?.balance || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </span>
                </div>
              )}

              {submitMessage && <div className={`rounded-2xl p-4 text-sm font-semibold ${submitMessage.includes("successfully") ? "bg-emerald-50 text-emerald-700 border border-emerald-100" : "bg-rose-50 text-rose-700 border border-rose-100"}`}>{submitMessage}</div>}

              <button type="button" disabled={submitting} onClick={submitApplication} className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#1D56D8] to-[#6D5DFB] hover:from-[#1849C0] hover:to-[#5B4CE0] disabled:opacity-60 text-white font-bold shadow-lg shadow-blue-200 transition-all">
                {submitting ? "Processing…" : selectedService.customerPrice > 0 ? `Pay ₹${selectedService.customerPrice} from Wallet & Submit →` : "Submit Application →"}
              </button>
              <p className="text-center text-[10px] text-[#94A3B8]">🔒 Form data is sent to your local /api/applications backend.</p>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      <VehicleModals
        rcModalOpen={rcModalOpen}
        onCloseRc={() => setRcModalOpen(false)}
        dlModalOpen={dlModalOpen}
        onCloseDl={() => setDlModalOpen(false)}
        challanModalOpen={challanModalOpen}
        onCloseChallan={() => setChallanModalOpen(false)}
        llModalOpen={llModalOpen}
        onCloseLl={() => setLlModalOpen(false)}
        chassisModalOpen={chassisModalOpen}
        onCloseChassis={() => setChassisModalOpen(false)}
        rcMobileModalOpen={rcMobileModalOpen}
        onCloseRcMobile={() => setRcMobileModalOpen(false)}
        walletBalance={Number(wallet?.balance || 0)}
        onBalanceChange={updateBalance}
        onRefreshWallet={refreshWallet}
        getDynamicService={getDynamicService}
      />

      <LlPassBotModal
        open={llPassModalOpen}
        onClose={() => setLlPassModalOpen(false)}
        walletBalance={Number(wallet?.balance || 0)}
        onBalanceChange={updateBalance}
        onRefreshWallet={refreshWallet}
        getDynamicService={getDynamicService}
      />

      <LlManualModal
        open={llManualModalOpen}
        onClose={() => setLlManualModalOpen(false)}
        walletBalance={Number(wallet?.balance || 0)}
        onBalanceChange={updateBalance}
        onRefreshWallet={refreshWallet}
        getDynamicService={getDynamicService}
      />

      <LlPassBotModal
        open={llPassModalOpen}
        onClose={() => setLlPassModalOpen(false)}
        walletBalance={Number(wallet?.balance || 0)}
        onBalanceChange={updateBalance}
        onRefreshWallet={refreshWallet}
        getDynamicService={getDynamicService}
      />

      <LlManualModal
        open={llManualModalOpen}
        onClose={() => setLlManualModalOpen(false)}
        walletBalance={Number(wallet?.balance || 0)}
        onBalanceChange={updateBalance}
        onRefreshWallet={refreshWallet}
        getDynamicService={getDynamicService}
      />

      <AadhaarCitizenModals
        rationModalOpen={rationModalOpen}
        onCloseRation={() => setRationModalOpen(false)}
        abhaModalOpen={abhaModalOpen}
        onCloseAbha={() => setAbhaModalOpen(false)}
        eshramModalOpen={eshramModalOpen}
        onCloseEshram={() => setEshramModalOpen(false)}
        pvcModalOpen={pvcModalOpen}
        onClosePvc={() => setPvcModalOpen(false)}
        farmerModalOpen={farmerModalOpen}
        onCloseFarmer={() => setFarmerModalOpen(false)}
        udyamModalOpen={udyamModalOpen}
        onCloseUdyam={() => setUdyamModalOpen(false)}
        npciModalOpen={npciModalOpen}
        onCloseNpci={() => setNpciModalOpen(false)}
        walletBalance={Number(wallet?.balance || 0)}
        onBalanceChange={updateBalance}
        onRefreshWallet={refreshWallet}
        getDynamicService={getDynamicService}
      />

      <VoterModals
        voterVerifyModalOpen={voterVerifyModalOpen}
        onCloseVoterVerify={() => setVoterVerifyModalOpen(false)}
        voterPdfModalOpen={voterPdfModalOpen}
        onCloseVoterPdf={() => setVoterPdfModalOpen(false)}
        voterLinkModalOpen={voterLinkModalOpen}
        onCloseVoterLink={() => setVoterLinkModalOpen(false)}
        walletBalance={Number(wallet?.balance || 0)}
        onBalanceChange={updateBalance}
        onRefreshWallet={refreshWallet}
        getDynamicService={getDynamicService}
      />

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
                  setGstModalOpen(false);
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
                    ₹{Number(wallet?.balance || 0).toFixed(2)}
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
                  setPassportModalOpen(false);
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
                    ₹{Number(wallet?.balance || 0).toFixed(2)}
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
                  setIfscModalOpen(false);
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
                    ₹{Number(wallet?.balance || 0).toFixed(2)}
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
                  setBillModalOpen(false);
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
                    ₹{Number(wallet?.balance || 0).toFixed(2)}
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
                  setPanFindModalOpen(false);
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
                    ₹{Number(wallet?.balance || 0).toFixed(2)}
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
                  setPanDetailsModalOpen(false);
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
                    ₹{Number(wallet?.balance || 0).toFixed(2)}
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

      <VoterManualModal
        open={voterManualModalOpen}
        onClose={() => setVoterManualModalOpen(false)}
        walletBalance={Number(wallet?.balance || 0)}
        onBalanceChange={updateBalance}
        onRefreshWallet={refreshWallet}
        getDynamicService={getDynamicService}
      />

      <LlPassBotModal
        open={llPassModalOpen}
        onClose={() => setLlPassModalOpen(false)}
        walletBalance={Number(wallet?.balance || 0)}
        onBalanceChange={updateBalance}
        onRefreshWallet={refreshWallet}
        getDynamicService={getDynamicService}
      />

      <LlManualModal
        open={llManualModalOpen}
        onClose={() => setLlManualModalOpen(false)}
        walletBalance={Number(wallet?.balance || 0)}
        onBalanceChange={updateBalance}
        onRefreshWallet={refreshWallet}
        getDynamicService={getDynamicService}
      />

      <AadhaarManualModal
        open={aadhaarManualModalOpen}
        onClose={() => setAadhaarManualModalOpen(false)}
        walletBalance={Number(wallet?.balance || 0)}
        onBalanceChange={updateBalance}
        onRefreshWallet={refreshWallet}
        getDynamicService={getDynamicService}
      />

      <LlPassBotModal
        open={llPassModalOpen}
        onClose={() => setLlPassModalOpen(false)}
        walletBalance={Number(wallet?.balance || 0)}
        onBalanceChange={updateBalance}
        onRefreshWallet={refreshWallet}
        getDynamicService={getDynamicService}
      />

      <LlManualModal
        open={llManualModalOpen}
        onClose={() => setLlManualModalOpen(false)}
        walletBalance={Number(wallet?.balance || 0)}
        onBalanceChange={updateBalance}
        onRefreshWallet={refreshWallet}
        getDynamicService={getDynamicService}
      />

      <PanPrintManualModal
        open={panPrintModalOpen}
        onClose={() => setPanPrintModalOpen(false)}
        walletBalance={Number(wallet?.balance || 0)}
        onBalanceChange={updateBalance}
        onRefreshWallet={refreshWallet}
        getDynamicService={getDynamicService}
      />

      <LlPassBotModal
        open={llPassModalOpen}
        onClose={() => setLlPassModalOpen(false)}
        walletBalance={Number(wallet?.balance || 0)}
        onBalanceChange={updateBalance}
        onRefreshWallet={refreshWallet}
        getDynamicService={getDynamicService}
      />

      <LlManualModal
        open={llManualModalOpen}
        onClose={() => setLlManualModalOpen(false)}
        walletBalance={Number(wallet?.balance || 0)}
        onBalanceChange={updateBalance}
        onRefreshWallet={refreshWallet}
        getDynamicService={getDynamicService}
      />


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
                  setGstToPanModalOpen(false);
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
                    ₹{Number(wallet?.balance || 0).toFixed(2)}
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
                  setPanToGstModalOpen(false);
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
                    ₹{Number(wallet?.balance || 0).toFixed(2)}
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
                  setPanToAadhaarModalOpen(false);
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
                    ₹{Number(wallet?.balance || 0).toFixed(2)}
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
                  setMobileToRcModalOpen(false);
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
                    ₹{Number(wallet?.balance || 0).toFixed(2)}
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
                  setPanAddressModalOpen(false);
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
                    ₹{Number(wallet?.balance || 0).toFixed(2)}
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
                  setPanOcrModalOpen(false);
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
                    ₹{Number(wallet?.balance || 0).toFixed(2)}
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

      {/* Universal Dynamic APINice Service Modal */}
      {dynamicModalOpen && selectedDynamicService && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-100 overflow-hidden my-auto max-h-[92vh] flex flex-col">
            {/* Header */}
            <div className="p-5 sm:p-6 border-b border-slate-100 flex items-start justify-between bg-gradient-to-r from-slate-50 via-white to-blue-50/40">
              <div className="flex items-center gap-3.5">
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shadow-sm"
                  style={{ backgroundColor: (selectedDynamicService.color || "#4F46E5") + "20" }}
                >
                  {selectedDynamicService.icon || "📄"}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 uppercase tracking-wide">
                      {selectedDynamicService.badge || "LIVE API"}
                    </span>
                    <span className="text-xs text-slate-400 font-medium">
                      {selectedDynamicService.category}
                    </span>
                  </div>
                  <h3 className="font-display font-extrabold text-lg text-slate-900 mt-0.5">
                    {selectedDynamicService.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {selectedDynamicService.description}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setDynamicModalOpen(false)}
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
                    ₹{getDynamicService(selectedDynamicService.id, selectedDynamicService.defaultPrice).price.toFixed(2)}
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
                    Number(wallet?.balance || 0) <
                      getDynamicService(selectedDynamicService.id, selectedDynamicService.defaultPrice).price
                      ? "text-rose-600 font-bold"
                      : "text-slate-900 font-semibold"
                  }
                >
                  ₹{Number(wallet?.balance || 0).toFixed(2)}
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
                        Transaction Ref: <span className="font-mono font-bold">{dynamicResult.ledgerId || dynamicResult.transactionId || "N/A"}</span> · Debited: ₹{(dynamicResult.debited || getDynamicService(selectedDynamicService.id, selectedDynamicService.defaultPrice).price).toFixed(2)}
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
                            {selectedDynamicService.name} Document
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
                                `${selectedDynamicService.name.replace(/\s+/g, "_")}.pdf`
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
                          onClick={() => printCustomerReceiptSlip(selectedDynamicService, dynamicForm, dynamicResult)}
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
                          onClick={() => printCustomerReceiptSlip(selectedDynamicService, dynamicForm, dynamicResult)}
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
                      onClick={() => setDynamicModalOpen(false)}
                      className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
                    >
                      Done / Close
                    </button>
                  </div>
                </div>
              ) : (
                /* INPUT FORM VIEW */
                <form onSubmit={handleDynamicSubmit} className="space-y-4">
                  {selectedDynamicService.params?.map((paramName: string) => {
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
                        Number(wallet?.balance || 0) <
                        getDynamicService(selectedDynamicService.id, selectedDynamicService.defaultPrice).price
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
                              selectedDynamicService.id,
                              selectedDynamicService.defaultPrice
                            ).price.toFixed(2)}{" "}
                            & Execute {selectedDynamicService.name}
                          </span>
                        </>
                      )}
                    </button>
                    {Number(wallet?.balance || 0) <
                      getDynamicService(selectedDynamicService.id, selectedDynamicService.defaultPrice).price && (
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

    </div>
  );
}
