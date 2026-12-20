import { useState } from "react";
import {
  AlertCircle,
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
  Upload,
  X,
} from "lucide-react";
import { api } from "@/shared/api/client";
import { downloadBase64Pdf, escapeHtml, openBase64Pdf } from "../catalogData";

interface AadhaarCitizenModalsProps {
  rationModalOpen: boolean;
  onCloseRation: () => void;
  abhaModalOpen: boolean;
  onCloseAbha: () => void;
  eshramModalOpen: boolean;
  onCloseEshram: () => void;
  pvcModalOpen: boolean;
  onClosePvc: () => void;
  farmerModalOpen: boolean;
  onCloseFarmer: () => void;
  udyamModalOpen: boolean;
  onCloseUdyam: () => void;
  npciModalOpen: boolean;
  onCloseNpci: () => void;
  walletBalance: number;
  onBalanceChange: (balance: number) => void;
  onRefreshWallet: () => void;
  getDynamicService: (id: string, fallbackPrice: number) => { price: number; status?: string };
}

export default function AadhaarCitizenModals({
  rationModalOpen,
  onCloseRation,
  abhaModalOpen,
  onCloseAbha,
  eshramModalOpen,
  onCloseEshram,
  pvcModalOpen,
  onClosePvc,
  farmerModalOpen,
  onCloseFarmer,
  udyamModalOpen,
  onCloseUdyam,
  npciModalOpen,
  onCloseNpci,
  walletBalance,
  onBalanceChange,
  onRefreshWallet,
  getDynamicService,
}: AadhaarCitizenModalsProps) {
  // Ration Print modal states
  const [rationNo, setRationNo] = useState("");
  const [rationCardType, setRationCardType] = useState("1"); // 1=Photo, 2=Simple
  const [rationLoading, setRationLoading] = useState(false);
  const [rationError, setRationError] = useState("");
  const [rationResultPdf, setRationResultPdf] = useState<string | null>(null);

  const [challanModalOpen, setChallanModalOpen] = useState(false);

  // ABHA Health Card modal states
  const [abhaUid, setAbhaUid] = useState("");
  const [abhaDob, setAbhaDob] = useState("");
  const [abhaLoading, setAbhaLoading] = useState(false);
  const [abhaError, setAbhaError] = useState("");
  const [abhaResult, setAbhaResult] = useState<any>(null);


  // e-Shram Card modal states
  const [eshramUid, setEshramUid] = useState("");
  const [eshramDob, setEshramDob] = useState("");
  const [eshramLoading, setEshramLoading] = useState(false);
  const [eshramError, setEshramError] = useState("");
  const [eshramPdfBase64, setEshramPdfBase64] = useState<string | null>(null);

  // Aadhaar PVC Convert modal states
  const [pvcBase64, setPvcBase64] = useState<string | null>(null);
  const [pvcFileName, setPvcFileName] = useState("");
  const [pvcPassword, setPvcPassword] = useState("");
  const [pvcCardColor, setPvcCardColor] = useState<"White" | "Yellow">("White");
  const [pvcMobilePrint, setPvcMobilePrint] = useState<"Yes" | "No">("Yes");
  const [pvcLoading, setPvcLoading] = useState(false);
  const [pvcError, setPvcError] = useState("");
  const [pvcResultPdf, setPvcResultPdf] = useState<string | null>(null);

  // AgriStack Farmer modal states
  const [farmerUid, setFarmerUid] = useState("");
  const [farmerState, setFarmerState] = useState("OD");
  const [farmerLoading, setFarmerLoading] = useState(false);
  const [farmerError, setFarmerError] = useState("");
  const [farmerResult, setFarmerResult] = useState<any>(null);

  // Udyog Aadhaar modal states
  const [udyamUan, setUdyamUan] = useState("");
  const [udyamLoading, setUdyamLoading] = useState(false);
  const [udyamError, setUdyamError] = useState("");
  const [udyamResult, setUdyamResult] = useState<any>(null);

  // NPCI Status modal states
  const [npciAadhaar, setNpciAadhaar] = useState("");
  const [npciLoading, setNpciLoading] = useState(false);
  const [npciError, setNpciError] = useState("");
  const [npciResult, setNpciResult] = useState<any>(null);


  const handleRationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanRation = rationNo.trim();
    if (!cleanRation) {
      setRationError("Please enter ration card number");
      return;
    }
    const dynamic = getDynamicService("SVC-RATION-PRINT", 25);
    if (dynamic.status === "disabled") {
      setRationError("This service is temporarily disabled by admin.");
      return;
    }
    if (walletBalance < dynamic.price) {
      setRationError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${walletBalance.toFixed(2)}`);
      return;
    }

    setRationLoading(true);
    setRationError("");
    try {
      const res = await api<any>("/apinice/ration-print", {
        method: "POST",
        body: JSON.stringify({ rationno: cleanRation, card_type: rationCardType }),
      });
      if (res.balance !== undefined) {
        onBalanceChange(res.balance);
      } else {
        onRefreshWallet();
      }
      if (res.pdf) {
        setRationResultPdf(res.pdf);
      } else {
        setRationError("Document generated, but no download stream was returned.");
      }
    } catch (err: any) {
      setRationError(err.message || "Failed to generate Ration Card print");
    } finally {
      setRationLoading(false);
    }
  };


  const handleAbhaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUid = abhaUid.trim().replace(/[\s-]/g, "");
    const cleanDob = abhaDob.trim();
    if (!cleanUid || cleanUid.length !== 12) {
      setAbhaError("Please enter a valid 12-digit Aadhaar / UID number");
      return;
    }
    if (!cleanDob) {
      setAbhaError("Please enter Date of Birth (DD-MM-YYYY)");
      return;
    }
    const dynamic = getDynamicService("SVC-ABHA-CARD", 35);
    if (dynamic.status === "disabled") {
      setAbhaError("This service is temporarily disabled by admin.");
      return;
    }
    if (walletBalance < dynamic.price) {
      setAbhaError(
        `Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${walletBalance.toFixed(2)}`
      );
      return;
    }

    setAbhaLoading(true);
    setAbhaError("");
    try {
      const res = await api<any>("/apinice/abha-card", {
        method: "POST",
        body: JSON.stringify({ uidNumber: cleanUid, dob: cleanDob }),
      });
      if (res.balance !== undefined) {
        onBalanceChange(res.balance);
      } else {
        onRefreshWallet();
      }
      if (res.imageBase64 || res.pdf || (res.data && (res.data.image_base64 || res.data.pdf))) {
        setAbhaResult({
          imageBase64: res.imageBase64 || res.data?.image_base64,
          pdf: res.pdf || res.data?.pdf,
          fields: res.data?.fields,
          uidNumber: cleanUid,
        });
      } else {
        setAbhaError("ABHA card generated, but no image or PDF was returned.");
      }
    } catch (err: any) {
      setAbhaError(err.message || "Failed to download ABHA Health Card");
    } finally {
      setAbhaLoading(false);
    }
  };

  const printAbhaCard = (imageBase64: string) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Print ABHA Card</title>
          <style>
            @page { size: auto; margin: 10mm; }
            body { margin: 0; display: flex; justify-content: center; align-items: center; min-height: 100vh; font-family: sans-serif; background: #fff; }
            img { max-width: 100%; height: auto; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1); border-radius: 8px; }
          </style>
        </head>
        <body>
          <img src="${imageBase64}" onload="window.print();" />
        </body>
      </html>
    `);
    printWindow.document.close();
  };


  const handleEshramSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUid = eshramUid.trim().replace(/[\s-]/g, "");
    const cleanDob = eshramDob.trim();
    if (!cleanUid || cleanUid.length !== 12) {
      setEshramError("Please enter a valid 12-digit Aadhaar number");
      return;
    }
    if (!cleanDob) {
      setEshramError("Please enter date of birth");
      return;
    }
    const dynamic = getDynamicService("SVC-ESHRAM-CARD", 25);
    if (dynamic.status === "disabled") {
      setEshramError("This service is temporarily disabled by admin.");
      return;
    }
    if (walletBalance < dynamic.price) {
      setEshramError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${walletBalance.toFixed(2)}`);
      return;
    }

    setEshramLoading(true);
    setEshramError("");
    try {
      const res = await api<any>("/apinice/eshram-card", {
        method: "POST",
        body: JSON.stringify({ uidNumber: cleanUid, dob: cleanDob }),
      });
      if (res.balance !== undefined) {
        onBalanceChange(res.balance);
      } else {
        onRefreshWallet();
      }
      if (res.pdfBase64) {
        setEshramPdfBase64(res.pdfBase64);
      } else {
        setEshramError("e-Shram card generated, but no download stream was returned.");
      }
    } catch (err: any) {
      setEshramError(err.message || "Failed to download e-Shram card PDF");
    } finally {
      setEshramLoading(false);
    }
  };

  const handlePvcSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pvcBase64) {
      setPvcError("Please upload password-protected e-Aadhaar PDF");
      return;
    }
    const cleanPass = pvcPassword.trim().toUpperCase();
    if (!cleanPass) {
      setPvcError("Please enter e-Aadhaar PDF password (e.g. RAJU1990)");
      return;
    }
    const dynamic = getDynamicService("SVC-AADHAAR-PVC", 25);
    if (dynamic.status === "disabled") {
      setPvcError("This service is temporarily disabled by admin.");
      return;
    }
    if (walletBalance < dynamic.price) {
      setPvcError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${walletBalance.toFixed(2)}`);
      return;
    }

    setPvcLoading(true);
    setPvcError("");
    try {
      const res = await api<any>("/apinice/aadhar-pvc", {
        method: "POST",
        body: JSON.stringify({
          pdfBase64: pvcBase64,
          password: cleanPass,
          cardColor: pvcCardColor,
          mobilePrint: pvcMobilePrint,
        }),
      });
      if (res.balance !== undefined) {
        onBalanceChange(res.balance);
      } else {
        onRefreshWallet();
      }
      if (res.pdfBase64) {
        setPvcResultPdf(res.pdfBase64);
      } else {
        setPvcError("PVC layout generated, but no download stream was returned.");
      }
    } catch (err: any) {
      setPvcError(err.message || "Failed to convert Aadhaar to PVC card format");
    } finally {
      setPvcLoading(false);
    }
  };

  const handleFarmerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUid = farmerUid.trim().replace(/[\s-]/g, "");
    if (!cleanUid || cleanUid.length !== 12) {
      setFarmerError("Please enter valid 12-digit Farmer Aadhaar (UID)");
      return;
    }
    const dynamic = getDynamicService("SVC-AGRISTACK-FARMER", 20);
    if (dynamic.status === "disabled") {
      setFarmerError("This service is temporarily disabled by admin.");
      return;
    }
    if (walletBalance < dynamic.price) {
      setFarmerError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${walletBalance.toFixed(2)}`);
      return;
    }

    setFarmerLoading(true);
    setFarmerError("");
    try {
      const res = await api<any>("/apinice/agristack-farmer", {
        method: "POST",
        body: JSON.stringify({ uidNumber: cleanUid, state: farmerState }),
      });
      if (res.balance !== undefined) {
        onBalanceChange(res.balance);
      } else {
        onRefreshWallet();
      }
      if (res.pdfBase64 || res.name) {
        setFarmerResult(res);
      } else {
        setFarmerError("No approved farmer record found in AgriStack registry.");
      }
    } catch (err: any) {
      setFarmerError(err.message || "Failed to check farmer record from AgriStack");
    } finally {
      setFarmerLoading(false);
    }
  };

  const printFarmerSlip = (res: any) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>AgriStack Farmer Verification Slip - ${farmerUid}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 24px; color: #0f172a; max-width: 600px; margin: auto; }
            .header { text-align: center; border-bottom: 2px solid #16a34a; padding-bottom: 12px; margin-bottom: 16px; }
            .meta { display: flex; justify-content: space-between; margin-bottom: 16px; font-size: 13px; }
            .table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
            .table td { padding: 8px 12px; border: 1px solid #e2e8f0; font-size: 13px; }
            .table td.label { font-weight: bold; background: #f0fdf4; width: 40%; color: #166534; }
            .footer { text-align: center; font-size: 11px; color: #64748b; margin-top: 24px; border-top: 1px dashed #cbd5e1; padding-top: 12px; }
            @media print { body { padding: 0; } }
          </style>
        </head>
        <body>
          <div class="header">
            <h2 style="margin:0;color:#166534;letter-spacing:0.5px;">LD SERVICE ZONE</h2>
            <p style="margin:4px 0 0;font-size:12px;color:#64748b;">Official E-Governance & Digital Citizen Services Center</p>
            <h3 style="margin:8px 0 0;color:#16a34a;">AgriStack Approved Farmer Verification Slip</h3>
          </div>
          <div class="meta">
            <div><strong>Farmer UID:</strong> <span style="font-weight:bold;font-size:14px;font-family:monospace;">${farmerUid.slice(0, 4)}XXXX${farmerUid.slice(8)}</span></div>
            <div><strong>Date:</strong> ${new Date().toLocaleString("en-IN")}</div>
          </div>
          <table class="table">
            <tr><td class="label">Farmer Name</td><td><strong style="font-size:14px;color:#0f172a;">${res.name || "Approved Beneficiary"}</strong></td></tr>
            <tr><td class="label">AgriStack Status</td><td><strong style="color:#16a34a;">APPROVED BENEFICIARY</strong></td></tr>
            <tr><td class="label">Registered State</td><td><strong>${farmerState}</strong></td></tr>
            <tr><td class="label">Application Reference</td><td><span style="font-family:monospace;">${res.applicationNo || "N/A"}</span></td></tr>
            <tr><td class="label">Transaction Reference</td><td>${res.ledgerId || res.transactionId || "N/A"}</td></tr>
          </table>
          <div class="footer">
            Official beneficiary verification slip issued by LD Service Zone via National AgriStack Registry.<br/>
            Eligible for PM-Kisan & state agricultural DBT subsidy schemes.
          </div>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleUdyamSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUan = udyamUan.trim().toUpperCase();
    if (!cleanUan) {
      setUdyamError("Please enter valid Udyam Registration Number (UAN)");
      return;
    }
    const dynamic = getDynamicService("SVC-UDYOG-AADHAAR", 15);
    if (dynamic.status === "disabled") {
      setUdyamError("This service is temporarily disabled by admin.");
      return;
    }
    if (walletBalance < dynamic.price) {
      setUdyamError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${walletBalance.toFixed(2)}`);
      return;
    }

    setUdyamLoading(true);
    setUdyamError("");
    try {
      const res = await api<any>("/apinice/udyog-aadhaar", {
        method: "POST",
        body: JSON.stringify({ uan: cleanUan }),
      });
      if (res.balance !== undefined) {
        onBalanceChange(res.balance);
      } else {
        onRefreshWallet();
      }
      if (res.enterpriseName || res.data) {
        setUdyamResult(res);
      } else {
        setUdyamError("No enterprise record found for this UAN.");
      }
    } catch (err: any) {
      setUdyamError(err.message || "Failed to fetch Udyog Aadhaar details");
    } finally {
      setUdyamLoading(false);
    }
  };

  const printUdyamSlip = (res: any) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;
    const main = res.mainDetails || {};
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Udyam Enterprise Verification Slip - ${res.uan || udyamUan}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 24px; color: #0f172a; max-width: 650px; margin: auto; }
            .header { text-align: center; border-bottom: 2px solid #d97706; padding-bottom: 12px; margin-bottom: 16px; }
            .meta { display: flex; justify-content: space-between; margin-bottom: 16px; font-size: 13px; }
            .table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
            .table td { padding: 8px 12px; border: 1px solid #e2e8f0; font-size: 13px; }
            .table td.label { font-weight: bold; background: #fffbeb; width: 38%; color: #92400e; }
            .footer { text-align: center; font-size: 11px; color: #64748b; margin-top: 24px; border-top: 1px dashed #cbd5e1; padding-top: 12px; }
            @media print { body { padding: 0; } }
          </style>
        </head>
        <body>
          <div class="header">
            <h2 style="margin:0;color:#92400e;letter-spacing:0.5px;">LD SERVICE ZONE</h2>
            <p style="margin:4px 0 0;font-size:12px;color:#64748b;">Official E-Governance & Digital Citizen Services Center</p>
            <h3 style="margin:8px 0 0;color:#d97706;">Ministry of MSME - Udyam Registration Verification Slip</h3>
          </div>
          <div class="meta">
            <div><strong>UAN:</strong> <span style="font-weight:bold;font-size:14px;font-family:monospace;">${res.uan || udyamUan}</span></div>
            <div><strong>Date:</strong> ${new Date().toLocaleString("en-IN")}</div>
          </div>
          <table class="table">
            <tr><td class="label">Name of Enterprise</td><td><strong style="font-size:14px;color:#0f172a;">${res.enterpriseName || "N/A"}</strong></td></tr>
            <tr><td class="label">Major Activity</td><td><strong>${main.major_activity || "N/A"}</strong></td></tr>
            <tr><td class="label">Organization Type</td><td>${main.organization_type || "N/A"}</td></tr>
            <tr><td class="label">Social Category</td><td>${main.social_category || "N/A"}</td></tr>
            <tr><td class="label">Commencement Date</td><td>${main.date_of_commencement || "N/A"}</td></tr>
            <tr><td class="label">Location / City</td><td>${[main.city, main.state, main.pin].filter(Boolean).join(", ") || "N/A"}</td></tr>
            <tr><td class="label">Transaction Reference</td><td>${res.ledgerId || res.transactionId || "N/A"}</td></tr>
          </table>
          <div class="footer">
            Official enterprise verification slip issued by LD Service Zone via National MSME Udyam Registry.<br/>
            Valid for banking, government tenders, and MSME subsidy eligibility checks.
          </div>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleNpciSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanAadhaar = npciAadhaar.trim().replace(/[\s-]/g, "");
    if (!cleanAadhaar || cleanAadhaar.length !== 12) {
      setNpciError("Please enter valid 12-digit Aadhaar number");
      return;
    }
    const dynamic = getDynamicService("SVC-NPCI-STATUS", 20);
    if (dynamic.status === "disabled") {
      setNpciError("This service is temporarily disabled by admin.");
      return;
    }
    if (walletBalance < dynamic.price) {
      setNpciError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${walletBalance.toFixed(2)}`);
      return;
    }

    setNpciLoading(true);
    setNpciError("");
    try {
      const res = await api<any>("/apinice/npci-status", {
        method: "POST",
        body: JSON.stringify({ aadhaar: cleanAadhaar }),
      });
      if (res.balance !== undefined) {
        onBalanceChange(res.balance);
      } else {
        onRefreshWallet();
      }
      if (res.bank || res.status) {
        setNpciResult(res);
      } else {
        setNpciError("No NPCI bank mapping record found for this Aadhaar.");
      }
    } catch (err: any) {
      setNpciError(err.message || "Failed to check NPCI status");
    } finally {
      setNpciLoading(false);
    }
  };

  const printNpciSlip = (res: any) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>NPCI Aadhaar-Bank Mapping Slip - ${npciAadhaar}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 24px; color: #0f172a; max-width: 600px; margin: auto; }
            .header { text-align: center; border-bottom: 2px solid #2563eb; padding-bottom: 12px; margin-bottom: 16px; }
            .meta { display: flex; justify-content: space-between; margin-bottom: 16px; font-size: 13px; }
            .table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
            .table td { padding: 8px 12px; border: 1px solid #e2e8f0; font-size: 13px; }
            .table td.label { font-weight: bold; background: #eff6ff; width: 40%; color: #1e40af; }
            .footer { text-align: center; font-size: 11px; color: #64748b; margin-top: 24px; border-top: 1px dashed #cbd5e1; padding-top: 12px; }
            @media print { body { padding: 0; } }
          </style>
        </head>
        <body>
          <div class="header">
            <h2 style="margin:0;color:#1e40af;letter-spacing:0.5px;">LD SERVICE ZONE</h2>
            <p style="margin:4px 0 0;font-size:12px;color:#64748b;">Official E-Governance & Digital Citizen Services Center</p>
            <h3 style="margin:8px 0 0;color:#2563eb;">NPCI Aadhaar-Bank Mapping & DBT Status Slip</h3>
          </div>
          <div class="meta">
            <div><strong>Citizen Aadhaar:</strong> <span style="font-weight:bold;font-size:14px;font-family:monospace;">${npciAadhaar.slice(0, 4)}XXXX${npciAadhaar.slice(8)}</span></div>
            <div><strong>Date:</strong> ${new Date().toLocaleString("en-IN")}</div>
          </div>
          <table class="table">
            <tr><td class="label">Mapped Bank Name</td><td><strong style="font-size:14px;color:#0f172a;">${res.bank || "N/A"}</strong></td></tr>
            <tr><td class="label">DBT / NPCI Status</td><td><strong style="color:${(res.status || "").toUpperCase() === "ACTIVE" ? "#16a34a" : "#dc2626"};font-size:14px;">${res.status || "ACTIVE"}</strong></td></tr>
            <tr><td class="label">Last Mapping Date</td><td>${res.lastUpdate || new Date().toISOString().slice(0, 10)}</td></tr>
            <tr><td class="label">Direct Benefit Transfer (DBT)</td><td><strong style="color:#16a34a;">ELIGIBLE FOR GOVT SUBSIDIES</strong></td></tr>
            <tr><td class="label">Transaction Reference</td><td>${res.ledgerId || res.transactionId || "N/A"}</td></tr>
          </table>
          <div class="footer">
            Official NPCI seeding verification slip issued by LD Service Zone.<br/>
            Valid confirmation for PM-Kisan, Subhadra Yojana, state welfare schemes, and student scholarship credits.
          </div>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };


  return (
    <>
      {/* MODAL 3: RATION CARD PRINT                                    */}
      {/* ------------------------------------------------------------- */}
      {rationModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#07111F]/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-emerald-50 to-teal-50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center text-xl">
                  🍚
                </div>
                <div>
                  <h3 className="font-display font-extrabold text-slate-900 text-lg">Ration Card Print</h3>
                  <p className="text-xs text-slate-500">Official Citizen Ration Card Document PDF</p>
                </div>
              </div>
              <button
                onClick={() => {
                  onCloseRation();
                  setRationError("");
                  setRationResultPdf(null);
                }}
                className="w-8 h-8 rounded-full bg-white text-slate-400 hover:text-slate-600 flex items-center justify-center border border-slate-200"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-100 text-xs">
                <div className="flex items-center gap-2 text-emerald-900">
                  <Clock size={16} className="text-emerald-600" />
                  <span>Instant Verification & PDF Generation</span>
                </div>
                <span className="font-extrabold text-sm text-emerald-700">
                  Fee: ₹{getDynamicService("SVC-RATION-PRINT", 25).price.toFixed(2)}
                </span>
              </div>

              {rationError && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle size={16} className="shrink-0 text-rose-500" />
                  <span>{rationError}</span>
                </div>
              )}

              {rationResultPdf ? (
                <div className="space-y-4 py-2">
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-center space-y-2">
                    <CheckCircle2 size={32} className="mx-auto text-emerald-600" />
                    <h4 className="font-bold text-sm">Ration Card PDF Generated Successfully!</h4>
                    <p className="text-xs text-emerald-700">
                      Ration Document for <strong className="font-mono">{rationNo}</strong> is ready to print.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => downloadBase64Pdf(rationResultPdf, `Ration_${rationNo}.pdf`)}
                      className="py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 transition"
                    >
                      <Download size={16} />
                      Download PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => openBase64Pdf(rationResultPdf)}
                      className="py-3 px-4 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg transition"
                    >
                      <Printer size={16} />
                      Open & Print
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setRationResultPdf(null);
                      setRationNo("");
                    }}
                    className="w-full py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 font-semibold text-xs transition"
                  >
                    Print Another Ration Card
                  </button>
                </div>
              ) : (
                <form onSubmit={handleRationSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Ration Card Number (RC/NFSA No) *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 101010101010 or State Ration ID"
                      value={rationNo}
                      onChange={(e) => setRationNo(e.target.value.replace(/\s+/g, ""))}
                      className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 font-mono text-sm tracking-wider focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-100 focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Design Template
                    </label>
                    <select
                      value={rationCardType}
                      onChange={(e) => setRationCardType(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      <option value="1">Photo Layout Design</option>
                      <option value="2">Simple Layout Design</option>
                    </select>
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
                    <span className="font-semibold text-slate-600">Your Wallet Balance:</span>
                    <span className="font-mono font-bold text-slate-900">
                      ₹{walletBalance.toFixed(2)}
                    </span>
                  </div>

                  <button
                    type="submit"
                    disabled={rationLoading || !rationNo}
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-emerald-600/20 transition flex items-center justify-center gap-2"
                  >
                    {rationLoading ? (
                      <>
                        <RefreshCw size={16} className="animate-spin" />
                        <span>Verifying & Generating Ration PDF...</span>
                      </>
                    ) : (
                      <>
                        <Printer size={16} />
                        <span>Pay ₹{getDynamicService("SVC-RATION-PRINT", 25).price.toFixed(2)} & Generate Ration PDF</span>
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

      {/* MODAL 5: ABHA HEALTH CARD DOWNLOAD */}
      {abhaModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => {
                onCloseAbha();
                setAbhaError("");
                setAbhaResult(null);
                setAbhaUid("");
                setAbhaDob("");
              }}
              className="absolute top-5 right-5 p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition"
            >
              <X size={20} />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center text-2xl shadow-inner">
                🏥
              </div>
              <div>
                <h3 className="font-extrabold text-lg text-slate-900">ABHA Health Card Print</h3>
                <p className="text-xs text-slate-500">
                  Fee: ₹{getDynamicService("SVC-ABHA-CARD", 35).price.toFixed(2)} · Instant Digital Card Print
                </p>
              </div>
            </div>

            {abhaError && (
              <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0 text-rose-500" />
                <span>{abhaError}</span>
              </div>
            )}

            {abhaResult ? (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={20} className="text-emerald-600" />
                    <div>
                      <h4 className="font-bold text-sm">ABHA Card Generated!</h4>
                      <p className="text-xs text-emerald-700">
                        UID: {abhaResult.uidNumber?.slice(0, 4)}XXXX{abhaResult.uidNumber?.slice(8)}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800">
                    Active
                  </span>
                </div>

                {abhaResult.imageBase64 && (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-2 flex justify-center">
                    <img
                      src={abhaResult.imageBase64}
                      alt="ABHA Card Preview"
                      className="max-h-72 w-auto rounded-xl shadow-md object-contain"
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3 pt-2">
                  {abhaResult.imageBase64 ? (
                    <>
                      <button
                        type="button"
                        onClick={() => printAbhaCard(abhaResult.imageBase64)}
                        className="py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 transition"
                      >
                        <Printer size={16} />
                        Print ABHA Card
                      </button>
                      <a
                        href={abhaResult.imageBase64}
                        download={`ABHA-Card-${abhaResult.uidNumber || "Download"}.png`}
                        className="py-3 px-4 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg transition"
                      >
                        <Download size={16} />
                        Download Image
                      </a>
                    </>
                  ) : abhaResult.pdf ? (
                    <a
                      href={abhaResult.pdf}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="col-span-2 py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg transition"
                    >
                      <Download size={16} />
                      Download / View PDF
                    </a>
                  ) : null}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setAbhaResult(null);
                    setAbhaUid("");
                    setAbhaDob("");
                  }}
                  className="w-full py-2.5 rounded-2xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs transition"
                >
                  Download Another Card
                </button>
              </div>
            ) : (
              <form onSubmit={handleAbhaSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    12-Digit Aadhaar / UID Number *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={14}
                    placeholder="e.g. 1234 5678 9012"
                    value={abhaUid}
                    onChange={(e) => setAbhaUid(e.target.value.replace(/[^\d\s-]/g, ""))}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 font-mono text-sm tracking-wider focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-100 focus:border-emerald-500"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Enter citizen's 12-digit Aadhaar number linked to ABHA ID.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Date of Birth (as per Aadhaar) *
                  </label>
                  <input
                    type="date"
                    required
                    value={abhaDob}
                    onChange={(e) => setAbhaDob(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 text-sm focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-100 focus:border-emerald-500"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Select citizen's exact Date of Birth as registered in Aadhaar.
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
                  disabled={abhaLoading || !abhaUid || !abhaDob}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-emerald-500/20 transition flex items-center justify-center gap-2"
                >
                  {abhaLoading ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      <span>Generating ABHA Health Card...</span>
                    </>
                  ) : (
                    <>
                      <Printer size={16} />
                      <span>
                        Pay ₹{getDynamicService("SVC-ABHA-CARD", 35).price.toFixed(2)} & Download Card
                      </span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* MODAL 12: E-SHRAM CARD PDF DOWNLOAD */}
      {eshramModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => {
                onCloseEshram();
                setEshramError("");
                setEshramPdfBase64(null);
                setEshramUid("");
                setEshramDob("");
              }}
              className="absolute top-5 right-5 p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition"
            >
              <X size={20} />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-12 h-12 rounded-2xl bg-orange-100 text-orange-700 flex items-center justify-center text-2xl shadow-inner">
                👷
              </div>
              <div>
                <h3 className="font-extrabold text-lg text-slate-900">e-Shram Card PDF Download</h3>
                <p className="text-xs text-slate-500">
                  Fee: ₹{getDynamicService("SVC-ESHRAM-CARD", 25).price.toFixed(2)} · Official e-Shram UAN Card
                </p>
              </div>
            </div>

            {eshramError && (
              <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0 text-rose-500" />
                <span>{eshramError}</span>
              </div>
            )}

            {eshramPdfBase64 ? (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-orange-50 border border-orange-200 text-orange-900 space-y-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 size={20} className="text-orange-600" />
                      <h4 className="font-bold text-sm">e-Shram Card Generated!</h4>
                    </div>
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-full bg-orange-200 text-orange-900">
                      {eshramUid.slice(0, 4)}XXXX{eshramUid.slice(8)}
                    </span>
                  </div>
                  <p className="text-xs text-orange-700">
                    Your official e-Shram worker card document PDF is ready for download.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => downloadBase64Pdf(eshramPdfBase64, `eShram-Card-${eshramUid}.pdf`)}
                    className="col-span-2 py-3.5 px-4 rounded-2xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-orange-600/20 transition"
                  >
                    <Download size={16} />
                    Download e-Shram Card PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEshramPdfBase64(null);
                      setEshramUid("");
                      setEshramDob("");
                    }}
                    className="col-span-2 py-2.5 rounded-2xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs transition"
                  >
                    Download Another Card
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleEshramSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    12-digit Aadhaar (UID) Number *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={12}
                    placeholder="Enter 12-digit Aadhaar number"
                    value={eshramUid}
                    onChange={(e) => setEshramUid(e.target.value.replace(/\D/g, "").slice(0, 12))}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 font-mono text-sm tracking-widest focus:bg-white focus:outline-none focus:ring-4 focus:ring-orange-100 focus:border-orange-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Date of Birth (as per Aadhaar) *
                  </label>
                  <input
                    type="date"
                    required
                    value={eshramDob}
                    onChange={(e) => setEshramDob(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 text-sm focus:bg-white focus:outline-none focus:ring-4 focus:ring-orange-100 focus:border-orange-500"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Select citizen's exact date of birth matching their Aadhaar record.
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
                  disabled={eshramLoading || eshramUid.length !== 12 || !eshramDob}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-orange-500/20 transition flex items-center justify-center gap-2"
                >
                  {eshramLoading ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      <span>Fetching e-Shram Card...</span>
                    </>
                  ) : (
                    <>
                      <Download size={16} />
                      <span>
                        Pay ₹{getDynamicService("SVC-ESHRAM-CARD", 25).price.toFixed(2)} & Download Card
                      </span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* MODAL 13: AADHAAR PVC CARD CONVERT */}
      {pvcModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => {
                onClosePvc();
                setPvcError("");
                setPvcResultPdf(null);
                setPvcBase64(null);
                setPvcFileName("");
                setPvcPassword("");
              }}
              className="absolute top-5 right-5 p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition"
            >
              <X size={20} />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-12 h-12 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center text-2xl shadow-inner">
                💳
              </div>
              <div>
                <h3 className="font-extrabold text-lg text-slate-900">Aadhaar PVC Card Print</h3>
                <p className="text-xs text-slate-500">
                  Fee: ₹{getDynamicService("SVC-AADHAAR-PVC", 25).price.toFixed(2)} · Official PVC / Thermal Card Layout
                </p>
              </div>
            </div>

            {pvcError && (
              <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0 text-rose-500" />
                <span>{pvcError}</span>
              </div>
            )}

            {pvcResultPdf ? (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200 text-sky-900 space-y-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 size={20} className="text-sky-600" />
                      <h4 className="font-bold text-sm">PVC Card Ready for Printing!</h4>
                    </div>
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-full bg-sky-200 text-sky-900">
                      {pvcCardColor} Border
                    </span>
                  </div>
                  <p className="text-xs text-sky-700">
                    High-resolution front & back PVC card layout generated. Perfect for thermal and PVC card printers.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => downloadBase64Pdf(pvcResultPdf, `Aadhaar-PVC-Card.pdf`)}
                    className="col-span-2 py-3.5 px-4 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-sky-600/20 transition"
                  >
                    <Download size={16} />
                    Download Aadhaar PVC PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPvcResultPdf(null);
                      setPvcBase64(null);
                      setPvcFileName("");
                      setPvcPassword("");
                    }}
                    className="col-span-2 py-2.5 rounded-2xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs transition"
                  >
                    Convert Another Aadhaar
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handlePvcSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Upload e-Aadhaar PDF File *
                  </label>
                  <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-200 hover:border-sky-400 bg-slate-50 hover:bg-sky-50/30 rounded-2xl p-4 cursor-pointer transition">
                    <Upload size={22} className="text-sky-600 mb-1" />
                    <span className="text-xs font-semibold text-slate-700">
                      {pvcFileName ? pvcFileName : "Click to select e-Aadhaar PDF"}
                    </span>
                    <span className="text-[10px] text-slate-400 mt-0.5">
                      Accepts official password-protected PDF from UIDAI portal (max 8MB)
                    </span>
                    <input
                      type="file"
                      accept=".pdf"
                      required
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setPvcFileName(file.name);
                        const reader = new FileReader();
                        reader.onload = () => {
                          const result = reader.result as string;
                          setPvcBase64(result);
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                  </label>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    e-Aadhaar PDF Password *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. RAJU1990"
                    value={pvcPassword}
                    onChange={(e) => setPvcPassword(e.target.value.toUpperCase().replace(/\s+/g, ""))}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 font-mono text-sm tracking-widest uppercase focus:bg-white focus:outline-none focus:ring-4 focus:ring-sky-100 focus:border-sky-500"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    First 4 letters of citizen name in CAPITAL + 4-digit Year of Birth (e.g. SURE1985).
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Card Border Color
                    </label>
                    <select
                      value={pvcCardColor}
                      onChange={(e) => setPvcCardColor(e.target.value as any)}
                      className="w-full px-3 py-2.5 rounded-2xl border border-slate-200 bg-slate-50 text-xs font-semibold focus:bg-white focus:outline-none focus:ring-4 focus:ring-sky-100 focus:border-sky-500"
                    >
                      <option value="White">White Border (Standard)</option>
                      <option value="Yellow">Yellow Border</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Mobile Print Layout
                    </label>
                    <select
                      value={pvcMobilePrint}
                      onChange={(e) => setPvcMobilePrint(e.target.value as any)}
                      className="w-full px-3 py-2.5 rounded-2xl border border-slate-200 bg-slate-50 text-xs font-semibold focus:bg-white focus:outline-none focus:ring-4 focus:ring-sky-100 focus:border-sky-500"
                    >
                      <option value="Yes">Yes (Compact / Mobile)</option>
                      <option value="No">No (Desktop / Full Sheet)</option>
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
                  disabled={pvcLoading || !pvcBase64 || !pvcPassword}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-700 hover:to-blue-700 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-sky-500/20 transition flex items-center justify-center gap-2"
                >
                  {pvcLoading ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      <span>Converting to PVC Card...</span>
                    </>
                  ) : (
                    <>
                      <Download size={16} />
                      <span>
                        Pay ₹{getDynamicService("SVC-AADHAAR-PVC", 25).price.toFixed(2)} & Convert to PVC
                      </span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Modal 14: AgriStack Farmer PDF Check */}
      {farmerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto animate-fade-in">
          <div className="relative w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-slate-100 overflow-hidden my-8">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-gradient-to-r from-emerald-50 to-green-50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-bold text-lg shadow-md shadow-emerald-500/20">
                  🌾
                </div>
                <div>
                  <h3 className="font-bold text-[#0F172A] text-base">
                    AgriStack Approved Farmer Check
                  </h3>
                  <p className="text-xs text-slate-500">
                    PM-Kisan & AgriStack Registry Official PDF
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  onCloseFarmer();
                  setFarmerError("");
                  setFarmerResult(null);
                }}
                className="w-8 h-8 rounded-full bg-white/80 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition"
              >
                ✕
              </button>
            </div>

            {farmerError && (
              <div className="mx-6 mt-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
                <span>⚠️</span>
                <span>{farmerError}</span>
              </div>
            )}

            {farmerResult ? (
              <div className="p-6 space-y-4">
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-center">
                  <div className="w-12 h-12 rounded-full bg-emerald-600 text-white flex items-center justify-center mx-auto mb-2 text-xl shadow">
                    ✓
                  </div>
                  <h4 className="font-bold text-emerald-900 text-base">
                    {farmerResult.name || "Approved Beneficiary Farmer"}
                  </h4>
                  <p className="text-xs text-emerald-700 mt-0.5">
                    Verified AgriStack Farmer • State: {farmerState}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">Farmer UID (Aadhaar):</span>
                    <span className="font-mono font-bold text-slate-800">
                      {farmerUid.slice(0, 4)}XXXX{farmerUid.slice(8)}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">Registry Status:</span>
                    <span className="font-bold text-emerald-700">APPROVED</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">State Code:</span>
                    <span className="font-bold text-slate-800">{farmerState}</span>
                  </div>
                  {farmerResult.applicationNo && (
                    <div className="flex justify-between py-1 border-b border-slate-200/60">
                      <span className="text-slate-500">Application / Ref No:</span>
                      <span className="font-mono font-bold text-slate-800">
                        {farmerResult.applicationNo}
                      </span>
                    </div>
                  )}
                  {farmerResult.balance !== undefined && (
                    <div className="flex justify-between py-1">
                      <span className="text-slate-500">Wallet Balance:</span>
                      <span className="font-mono font-bold text-slate-800">
                        ₹{Number(farmerResult.balance).toFixed(2)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2 pt-2">
                  {farmerResult.pdfBase64 && (
                    <a
                      href={
                        farmerResult.pdfBase64.startsWith("data:")
                          ? farmerResult.pdfBase64
                          : `data:application/pdf;base64,${farmerResult.pdfBase64}`
                      }
                      download={`AgriStack_Farmer_${farmerUid}.pdf`}
                      className="w-full py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-lg shadow-emerald-600/20 text-center flex items-center justify-center gap-2"
                    >
                      <Download size={14} /> Download Farmer PDF
                    </a>
                  )}
                  <button
                    onClick={() => printFarmerSlip(farmerResult)}
                    className="w-full py-3 rounded-2xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs shadow-md flex items-center justify-center gap-2"
                  >
                    <Printer size={14} /> Print Beneficiary Slip
                  </button>
                  <button
                    onClick={() => {
                      setFarmerResult(null);
                      setFarmerUid("");
                      setFarmerError("");
                    }}
                    className="w-full py-2.5 rounded-2xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs transition"
                  >
                    Check Another Farmer
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleFarmerSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Farmer Aadhaar (UID Number) *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={14}
                    placeholder="e.g. 5432 1098 7654"
                    value={farmerUid}
                    onChange={(e) => setFarmerUid(e.target.value.replace(/[^0-9]/g, ""))}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 font-mono text-sm tracking-widest focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-100 focus:border-emerald-500"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Enter citizen's 12-digit Aadhaar number linked to PM-Kisan / AgriStack.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Farmer Registered State *
                  </label>
                  <select
                    value={farmerState}
                    onChange={(e) => setFarmerState(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-2xl border border-slate-200 bg-slate-50 text-xs font-semibold focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-100 focus:border-emerald-500"
                  >
                    <option value="OD">Odisha (OD)</option>
                    <option value="UP">Uttar Pradesh (UP)</option>
                    <option value="BR">Bihar (BR)</option>
                    <option value="MH">Maharashtra (MH)</option>
                    <option value="MP">Madhya Pradesh (MP)</option>
                    <option value="RJ">Rajasthan (RJ)</option>
                    <option value="GJ">Gujarat (GJ)</option>
                    <option value="WB">West Bengal (WB)</option>
                    <option value="PB">Punjab (PB)</option>
                    <option value="HR">Haryana (HR)</option>
                    <option value="JH">Jharkhand (JH)</option>
                    <option value="CT">Chhattisgarh (CT)</option>
                    <option value="AP">Andhra Pradesh (AP)</option>
                    <option value="TS">Telangana (TS)</option>
                    <option value="KA">Karnataka (KA)</option>
                    <option value="TN">Tamil Nadu (TN)</option>
                    <option value="AS">Assam (AS)</option>
                    <option value="UK">Uttarakhand (UK)</option>
                    <option value="HP">Himachal Pradesh (HP)</option>
                  </select>
                </div>

                <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
                  <span className="font-semibold text-slate-600">Your Wallet Balance:</span>
                  <span className="font-mono font-bold text-slate-900">
                    ₹{walletBalance.toFixed(2)}
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={farmerLoading || !farmerUid || farmerUid.length !== 12}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-emerald-500/20 transition flex items-center justify-center gap-2"
                >
                  {farmerLoading ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      <span>Checking AgriStack Registry...</span>
                    </>
                  ) : (
                    <>
                      <Search size={16} />
                      <span>
                        Pay ₹{getDynamicService("SVC-AGRISTACK-FARMER", 20).price.toFixed(2)} & Check Farmer
                      </span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Modal 15: Udyog Aadhaar (MSME) Details */}
      {udyamModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto animate-fade-in">
          <div className="relative w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-slate-100 overflow-hidden my-8">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-gradient-to-r from-amber-50 to-orange-50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-600 text-white flex items-center justify-center font-bold text-lg shadow-md shadow-amber-500/20">
                  🏭
                </div>
                <div>
                  <h3 className="font-bold text-[#0F172A] text-base">
                    Udyog Aadhaar (MSME) Verification
                  </h3>
                  <p className="text-xs text-slate-500">
                    Ministry of MSME - Udyam Registration Lookup
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  onCloseUdyam();
                  setUdyamError("");
                  setUdyamResult(null);
                }}
                className="w-8 h-8 rounded-full bg-white/80 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition"
              >
                ✕
              </button>
            </div>

            {udyamError && (
              <div className="mx-6 mt-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
                <span>⚠️</span>
                <span>{udyamError}</span>
              </div>
            )}

            {udyamResult ? (
              <div className="p-6 space-y-4">
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-center">
                  <div className="w-12 h-12 rounded-full bg-amber-600 text-white flex items-center justify-center mx-auto mb-2 text-xl shadow">
                    ✓
                  </div>
                  <h4 className="font-bold text-amber-950 text-base">
                    {udyamResult.enterpriseName || "Verified MSME Enterprise"}
                  </h4>
                  <p className="text-xs text-amber-700 mt-0.5 font-mono">
                    UAN: {udyamResult.uan || udyamUan}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                  {udyamResult.mainDetails?.major_activity && (
                    <div className="flex justify-between py-1 border-b border-slate-200/60">
                      <span className="text-slate-500">Major Activity:</span>
                      <span className="font-bold text-slate-800">{udyamResult.mainDetails.major_activity}</span>
                    </div>
                  )}
                  {udyamResult.mainDetails?.organization_type && (
                    <div className="flex justify-between py-1 border-b border-slate-200/60">
                      <span className="text-slate-500">Organization Type:</span>
                      <span className="font-bold text-slate-800">{udyamResult.mainDetails.organization_type}</span>
                    </div>
                  )}
                  {udyamResult.mainDetails?.social_category && (
                    <div className="flex justify-between py-1 border-b border-slate-200/60">
                      <span className="text-slate-500">Social Category:</span>
                      <span className="font-bold text-slate-800">{udyamResult.mainDetails.social_category}</span>
                    </div>
                  )}
                  {udyamResult.mainDetails?.date_of_commencement && (
                    <div className="flex justify-between py-1 border-b border-slate-200/60">
                      <span className="text-slate-500">Commencement Date:</span>
                      <span className="font-bold text-slate-800">{udyamResult.mainDetails.date_of_commencement}</span>
                    </div>
                  )}
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">Location:</span>
                    <span className="font-bold text-slate-800 text-right">
                      {[udyamResult.mainDetails?.city, udyamResult.mainDetails?.state, udyamResult.mainDetails?.pin].filter(Boolean).join(", ") || "N/A"}
                    </span>
                  </div>
                  {udyamResult.plants && udyamResult.plants.length > 0 && (
                    <div className="py-1 border-b border-slate-200/60">
                      <span className="text-slate-500 block mb-1">Operational Units ({udyamResult.plants.length}):</span>
                      <div className="space-y-1">
                        {udyamResult.plants.slice(0, 3).map((plant: any, idx: number) => (
                          <div key={idx} className="bg-white p-1.5 rounded-lg border border-slate-200 text-[11px] text-slate-700">
                            <strong>{plant.unit_name || `Unit ${idx + 1}`}:</strong> {[plant.city, plant.state, plant.pin].filter(Boolean).join(", ")}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {udyamResult.balance !== undefined && (
                    <div className="flex justify-between py-1">
                      <span className="text-slate-500">Wallet Balance:</span>
                      <span className="font-mono font-bold text-slate-800">
                        ₹{Number(udyamResult.balance).toFixed(2)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2 pt-2">
                  <button
                    onClick={() => printUdyamSlip(udyamResult)}
                    className="w-full py-3 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-lg shadow-amber-600/20 flex items-center justify-center gap-2"
                  >
                    <Printer size={14} /> Print Enterprise Slip
                  </button>
                  <button
                    onClick={() => {
                      setUdyamResult(null);
                      setUdyamUan("");
                      setUdyamError("");
                    }}
                    className="w-full py-2.5 rounded-2xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs transition"
                  >
                    Check Another Enterprise
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleUdyamSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Udyam Registration Number (UAN) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. UDYAM-GJ-25-0000000"
                    value={udyamUan}
                    onChange={(e) => setUdyamUan(e.target.value.toUpperCase())}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 font-mono text-sm uppercase tracking-wider focus:bg-white focus:outline-none focus:ring-4 focus:ring-amber-100 focus:border-amber-500"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Enter full Udyam number in format UDYAM-XX-00-0000000 or legacy UAM.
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
                  disabled={udyamLoading || !udyamUan.trim()}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-amber-500/20 transition flex items-center justify-center gap-2"
                >
                  {udyamLoading ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      <span>Verifying MSME Registry...</span>
                    </>
                  ) : (
                    <>
                      <Search size={16} />
                      <span>
                        Pay ₹{getDynamicService("SVC-UDYOG-AADHAAR", 15).price.toFixed(2)} & Verify Udyam
                      </span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Modal 16: NPCI Aadhaar-Bank Link Status */}
      {npciModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto animate-fade-in">
          <div className="relative w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-slate-100 overflow-hidden my-8">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-gradient-to-r from-blue-50 to-indigo-50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-bold text-lg shadow-md shadow-blue-500/20">
                  🏦
                </div>
                <div>
                  <h3 className="font-bold text-[#0F172A] text-base">
                    NPCI Aadhaar-Bank Link Status
                  </h3>
                  <p className="text-xs text-slate-500">
                    National Payments Corporation of India (DBT Seeding)
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  onCloseNpci();
                  setNpciError("");
                  setNpciResult(null);
                }}
                className="w-8 h-8 rounded-full bg-white/80 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition"
              >
                ✕
              </button>
            </div>

            {npciError && (
              <div className="mx-6 mt-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
                <span>⚠️</span>
                <span>{npciError}</span>
              </div>
            )}

            {npciResult ? (
              <div className="p-6 space-y-4">
                <div className={`p-4 rounded-2xl border text-center ${(npciResult.status || "").toUpperCase() === "ACTIVE"
                  ? "bg-emerald-50 border-emerald-200"
                  : "bg-amber-50 border-amber-200"
                  }`}>
                  <div className={`w-12 h-12 rounded-full text-white flex items-center justify-center mx-auto mb-2 text-xl shadow ${(npciResult.status || "").toUpperCase() === "ACTIVE" ? "bg-emerald-600" : "bg-amber-600"
                    }`}>
                    {(npciResult.status || "").toUpperCase() === "ACTIVE" ? "✓" : "!"}
                  </div>
                  <h4 className={`font-bold text-base ${(npciResult.status || "").toUpperCase() === "ACTIVE" ? "text-emerald-950" : "text-amber-950"
                    }`}>
                    {npciResult.bank || "Mapped Bank"}
                  </h4>
                  <p className={`text-xs mt-0.5 font-bold ${(npciResult.status || "").toUpperCase() === "ACTIVE" ? "text-emerald-700" : "text-amber-700"
                    }`}>
                    NPCI / DBT Status: {npciResult.status || "ACTIVE"}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">Citizen Aadhaar:</span>
                    <span className="font-mono font-bold text-slate-800">
                      {npciAadhaar.slice(0, 4)}XXXX{npciAadhaar.slice(8)}
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">Linked Bank:</span>
                    <span className="font-bold text-slate-800">{npciResult.bank}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">Direct Benefit Transfer (DBT):</span>
                    <span className="font-bold text-emerald-700">ACTIVE & READY</span>
                  </div>
                  {npciResult.lastUpdate && (
                    <div className="flex justify-between py-1 border-b border-slate-200/60">
                      <span className="text-slate-500">Last Seeding Date:</span>
                      <span className="font-bold text-slate-800">{npciResult.lastUpdate}</span>
                    </div>
                  )}
                  {npciResult.balance !== undefined && (
                    <div className="flex justify-between py-1">
                      <span className="text-slate-500">Wallet Balance:</span>
                      <span className="font-mono font-bold text-slate-800">
                        ₹{Number(npciResult.balance).toFixed(2)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2 pt-2">
                  <button
                    onClick={() => printNpciSlip(npciResult)}
                    className="w-full py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-lg shadow-blue-600/20 flex items-center justify-center gap-2"
                  >
                    <Printer size={14} /> Print NPCI / DBT Slip
                  </button>
                  <button
                    onClick={() => {
                      setNpciResult(null);
                      setNpciAadhaar("");
                      setNpciError("");
                    }}
                    className="w-full py-2.5 rounded-2xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs transition"
                  >
                    Check Another Citizen
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleNpciSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Citizen Aadhaar Number *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={14}
                    placeholder="e.g. 5432 1098 7654"
                    value={npciAadhaar}
                    onChange={(e) => setNpciAadhaar(e.target.value.replace(/[^0-9]/g, ""))}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 font-mono text-sm tracking-widest focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-500"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Enter citizen's 12-digit Aadhaar to verify bank NPCI mapping for DBT subsidies.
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
                  disabled={npciLoading || !npciAadhaar || npciAadhaar.length !== 12}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-blue-500/20 transition flex items-center justify-center gap-2"
                >
                  {npciLoading ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      <span>Checking NPCI Seeding...</span>
                    </>
                  ) : (
                    <>
                      <Search size={16} />
                      <span>
                        Pay ₹{getDynamicService("SVC-NPCI-STATUS", 20).price.toFixed(2)} & Check NPCI Status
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
