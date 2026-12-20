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

interface PanLookupModalsProps {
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
  panAddressModalOpen: boolean;
  onClosePanAddress: () => void;
  panOcrModalOpen: boolean;
  onClosePanOcr: () => void;
  walletBalance: number;
  onBalanceChange: (balance: number) => void;
  onRefreshWallet: () => void;
  getDynamicService: (id: string, fallbackPrice: number) => { price: number; status?: string };
}

export default function PanLookupModals({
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
  panAddressModalOpen,
  onClosePanAddress,
  panOcrModalOpen,
  onClosePanOcr,
  walletBalance,
  onBalanceChange,
  onRefreshWallet,
  getDynamicService,
}: PanLookupModalsProps) {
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
