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
import { api, downloadAuthenticatedFile } from "@/shared/api/client";
import { useWallet } from "@/features/session/AppContext";

function downloadBase64Pdf(base64Data: string, filename: string) {
  try {
    const cleanBase64 = base64Data.replace(/^data:application\/pdf;base64,/, "").trim();
    const byteCharacters = atob(cleanBase64);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([byteArray], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (e: any) {
    alert("Could not download PDF: " + (e.message || "Unknown error"));
  }
}

function openBase64Pdf(base64Data: string) {
  try {
    const cleanBase64 = base64Data.replace(/^data:application\/pdf;base64,/, "").trim();
    const byteCharacters = atob(cleanBase64);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([byteArray], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank");
  } catch (e: any) {
    alert("Could not open PDF: " + (e.message || "Unknown error"));
  }
}

function escapeHtml(val: any): string {
  if (val === null || val === undefined) return "";
  return String(val)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

const BASE_CATEGORIES = [
  "All Services",
  "Vehicle Services",
  "Aadhaar Services",
  "Voter Services",
  "PAN Card Services",
  "Citizen Documents",
  "Certificates",
  "Utilities & Banking",
];


const PARAM_CONFIG: Record<string, { label: string; placeholder: string; type?: string; options?: { value: string; label: string }[] }> = {
  dlNo: { label: "Driving Licence Number", placeholder: "e.g. DL-0420110012345" },
  dlNumber: { label: "Driving Licence Number", placeholder: "e.g. DL-0420110012345" },
  dl: { label: "Driving Licence Number", placeholder: "e.g. DL-0420110012345" },
  dob: { label: "Date of Birth", placeholder: "YYYY-MM-DD", type: "date" },
  date_of_birth: { label: "Date of Birth", placeholder: "YYYY-MM-DD", type: "date" },
  mobile: { label: "10-Digit Mobile Number", placeholder: "9876543210", type: "tel" },
  newMobile: { label: "New Mobile Number to Update", placeholder: "9876543210", type: "tel" },
  vehicleNumber: { label: "Vehicle Registration Number", placeholder: "e.g. MH01AB1234" },
  vehicalNo: { label: "Vehicle Registration Number", placeholder: "e.g. MH01AB1234" },
  vehicle_number: { label: "Vehicle Registration Number", placeholder: "e.g. MH01AB1234" },
  fatherName: { label: "Father's Full Name", placeholder: "Enter father's name" },
  type: {
    label: "Card Format Type",
    placeholder: "Select format",
    options: [
      { value: "1", label: "Format 1 (Standard White)" },
      { value: "2", label: "Format 2 (Color High-Res)" },
    ],
  },
  pdfType: {
    label: "PDF Layout Template",
    placeholder: "Select template",
    options: [
      { value: "1", label: "Standard Layout" },
      { value: "2", label: "Alternative Layout" },
    ],
  },
  rc_type: {
    label: "RC Type / Format",
    placeholder: "Select RC format",
    options: [
      { value: "NEW", label: "New Digital Format (Parivahan V2)" },
      { value: "OLD", label: "Legacy Classic Format" },
    ],
  },
  name: { label: "Full Name", placeholder: "Enter full legal name" },
  email: { label: "Email Address", placeholder: "name@example.com", type: "email" },
  address: { label: "Residential / Office Address", placeholder: "Complete street address" },
  state_name: { label: "State Name", placeholder: "e.g. Maharashtra, Odisha, Delhi" },
  city_name: { label: "City / District Name", placeholder: "Enter city or district" },
  pincode: { label: "Postal PIN Code", placeholder: "6-digit PIN code", type: "tel" },
  pancard: { label: "PAN Card Number", placeholder: "ABCDE1234F" },
  pan: { label: "PAN Card Number", placeholder: "ABCDE1234F" },
  panNumber: { label: "PAN Card Number", placeholder: "ABCDE1234F" },
  account_type: {
    label: "Account Type",
    placeholder: "Select account type",
    options: [
      { value: "SAVINGS", label: "Savings Account" },
      { value: "CURRENT", label: "Current Business Account" },
    ],
  },
  cin: { label: "Corporate CIN Number (21-char)", placeholder: "e.g. U72200MH2010PTC204567" },
  din: { label: "Director DIN Number (8-digit)", placeholder: "e.g. 01234567" },
  tin: { label: "TIN Number", placeholder: "Enter TIN number" },
  aadhaar: { label: "Citizen Aadhaar Number (12-digit)", placeholder: "123456789012", type: "tel" },
  aadhaarNumber: { label: "Citizen Aadhaar Number (12-digit)", placeholder: "123456789012", type: "tel" },
  uidNumber: { label: "Citizen Aadhaar / UID (12-digit)", placeholder: "123456789012", type: "tel" },
  account: { label: "Bank Account Number", placeholder: "Enter bank account number" },
  ifsc: { label: "Bank IFSC Code (11-char)", placeholder: "e.g. SBIN0001234" },
  front_image: { label: "Aadhaar Front Image / Photo", placeholder: "Upload Aadhaar card image", type: "file" },
  ration_no: { label: "UP Ration Card Number", placeholder: "Enter ration card number" },
  rationNumber: { label: "Ration Card Number", placeholder: "Enter citizen ration card number" },
  stateCode: { label: "State Code (2-Letter)", placeholder: "e.g. UP, BR, OD, MH, DL" },
  state: { label: "State Name / Code", placeholder: "e.g. OD, UP, BR, MH" },
  language: {
    label: "Regional Language",
    placeholder: "Select language",
    options: [
      { value: "HI", label: "Hindi (हिंदी)" },
      { value: "EN", label: "English" },
      { value: "OD", label: "Odia (ଓଡ଼ିଆ)" },
      { value: "BN", label: "Bengali (বাংলা)" },
      { value: "MR", label: "Marathi (मराठी)" },
      { value: "GU", label: "Gujarati (ગુજરાતી)" },
      { value: "TE", label: "Telugu (తెలుగు)" },
      { value: "TA", label: "Tamil (தமிழ்)" },
      { value: "KN", label: "Kannada (ಕನ್ನಡ)" },
    ],
  },
  applicationNumber: { label: "Application / Reference Number", placeholder: "e.g. RTPS/2024/123456" },
  epic_number: { label: "Voter ID / EPIC Number", placeholder: "e.g. ABC1234567" },
};

const PRINT_SERVICES = [
  {
    id: "SVC-RC-PRINT",
    name: "RC Smart Card Print",
    category: "Vehicle Services",
    badge: "VEHICLE PRINT",
    icon: "🚗",
    processingTime: "Instant",
    defaultPrice: 30,
    documents: ["Vehicle Registration Number"],
    color: "#06B6D4",
    description: "Official Printable Vehicle RC Smart Card PDF (Parivahan Digital Format)",
  },
  {
    id: "SVC-DL-PRINT",
    name: "Driving Licence Print",
    category: "Vehicle Services",
    badge: "DL PRINT",
    icon: "🛵",
    processingTime: "Instant",
    defaultPrice: 25,
    documents: ["DL Number", "Date of Birth"],
    color: "#1D56D8",
    description: "Official Printable Driving Licence Smart Card PDF (Sarathi Digital Format)",
  },
  {
    id: "SVC-RATION-PRINT",
    name: "Ration Card Print",
    category: "Citizen Documents",
    badge: "CITIZEN PRINT",
    icon: "🍚",
    processingTime: "Instant",
    defaultPrice: 25,
    documents: ["Ration Card Number"],
    color: "#10B981",
    description: "Official Printable Citizen Ration Card Document PDF (NFSA Format)",
  },
  {
    id: "SVC-VEHICLE-CHALLAN",
    name: "Vehicle e-Challan Check",
    category: "Vehicle Services",
    badge: "TRAFFIC CHALLAN",
    icon: "🚨",
    processingTime: "Instant",
    defaultPrice: 15,
    documents: ["Vehicle Registration Number"],
    color: "#F59E0B",
    description: "Instant Traffic Violation & Pending Fine Lookup with Full Offence Details",
  },
  {
    id: "SVC-ABHA-CARD",
    name: "ABHA Health Card Print",
    category: "Aadhaar Services",
    badge: "HEALTH CARD",
    icon: "🏥",
    processingTime: "Instant",
    defaultPrice: 35,
    documents: ["Aadhaar Number", "Date of Birth"],
    color: "#059669",
    description: "Ayushman Bharat Digital Mission (ABDM) Health ID Card Instant Print",
  },
  {
    id: "SVC-VOTER-VERIFY",
    name: "Voter ID Verification",
    category: "Voter Services",
    badge: "VOTER VERIFY",
    icon: "🗳️",
    processingTime: "Instant",
    defaultPrice: 10,
    documents: ["EPIC / Voter ID Number"],
    color: "#6366F1",
    description: "Instant Voter Record & Polling Station verification with printable customer slip",
  },
  {
    id: "SVC-VOTER-PDF",
    name: "Voter Card PDF Download",
    category: "Voter Services",
    badge: "VOTER PDF",
    icon: "🪪",
    processingTime: "Instant / 1-2 hrs",
    defaultPrice: 55,
    documents: ["EPIC / Voter ID Number", "State"],
    color: "#8B5CF6",
    description: "Official Printable Digital Voter Card (e-EPIC) PDF Download",
  },
  {
    id: "SVC-VOTER-MOBILE-LINK",
    name: "Voter Mobile Link Without OTP",
    category: "Voter Services",
    badge: "VOTER LINK",
    icon: "📲",
    processingTime: "Instant (5 mins)",
    defaultPrice: 25,
    documents: ["EPIC / Voter ID Number", "10-digit Mobile Number"],
    color: "#EC4899",
    description: "Direct instant mobile number linking with Voter ID without citizen OTP",
  },
  {
    id: "SVC-VOTER-MANUAL-PDF",
    name: "Voter Manual PDF Instant (v2)",
    category: "Voter Services",
    badge: "VOTER V2",
    icon: "🪪",
    processingTime: "Instant",
    defaultPrice: 25,
    documents: ["EPIC Number", "Full Name", "Father Name", "Tahshil", "Address", "Language", "Applicant Photo"],
    color: "#7C3AED",
    description: "Generate high-resolution Voter Card PDF with photo upload and regional language support",
  },
  {
    id: "SVC-LL-PDF",
    name: "Learning Licence (LL) PDF",
    category: "Vehicle Services",
    badge: "LL PDF",
    icon: "📜",
    processingTime: "Instant",
    defaultPrice: 25,
    documents: ["Learning Licence Number / Application ID"],
    color: "#0284C7",
    description: "Official Printable Learning Licence (LL) document PDF (Sarathi Format)",
  },
  {
    id: "SVC-LL-PASS-MANUAL",
    name: "LL Pass Application (Manual)",
    category: "Vehicle Services",
    badge: "MANUAL",
    icon: "🪪",
    processingTime: "Manual (Admin)",
    defaultPrice: 100,
    documents: ["Applicant Name", "Application Number", "Date of Birth", "Sarathi Password", "State"],
    color: "#EC4899",
    description: "Direct manual LL Pass Application & Forgot Password — processed by Admin & Super Admin with auto-refund on rejection",
  },
  {
    id: "SVC-LL-PASS-BOT",
    name: "LL Pass Exam Bot",
    category: "Vehicle Services",
    badge: "LL BOT",
    icon: "🤖",
    processingTime: "2-5 mins (Auto Bot)",
    defaultPrice: 100,
    documents: ["LL Application Number", "Date of Birth", "Sarathi Password"],
    color: "#0EA5E9",
    description: "Automated Learning Licence (LL) Exam Bot with live status tracking, screenshot & auto-refund on failure",
  },
  {
    id: "SVC-CHASSIS-TO-RC",
    name: "Chassis to RC Details",
    category: "Vehicle Services",
    badge: "CHASSIS SEARCH",
    icon: "🔍",
    processingTime: "Instant",
    defaultPrice: 60,
    documents: ["Vehicle Chassis Number"],
    color: "#D97706",
    description: "Find vehicle plate number, owner, RTO office & registration dates using chassis number",
  },
  {
    id: "SVC-RC-TO-MOBILE",
    name: "RC to Mobile Number Search",
    category: "Vehicle Services",
    badge: "RC MOBILE",
    icon: "📞",
    processingTime: "Instant",
    defaultPrice: 35,
    documents: ["Vehicle Registration Number"],
    color: "#2563EB",
    description: "Instant lookup for registered vehicle owner contact mobile number",
  },
  {
    id: "SVC-ESHRAM-CARD",
    name: "e-Shram Card Print",
    category: "Aadhaar Services",
    badge: "ESHRAM CARD",
    icon: "👷",
    processingTime: "Instant",
    defaultPrice: 25,
    documents: ["Aadhaar Number", "Date of Birth"],
    color: "#EA580C",
    description: "Official Printable e-Shram Unorganised Worker Card PDF Instant Download",
  },
  {
    id: "SVC-AADHAAR-PVC",
    name: "Aadhaar PVC Card Print",
    category: "Aadhaar Services",
    badge: "AADHAAR PVC",
    icon: "💳",
    processingTime: "Instant",
    defaultPrice: 25,
    documents: ["e-Aadhaar PDF", "PDF Password"],
    color: "#0284C7",
    description: "Convert password-protected e-Aadhaar PDF into thermal/PVC card printable layout",
  },
  {
    id: "SVC-AADHAAR-MANUAL",
    name: "Aadhaar Manual Print (v2)",
    category: "Aadhaar Services",
    badge: "AADHAAR V2",
    icon: "🪪",
    processingTime: "Instant",
    defaultPrice: 25,
    documents: ["Aadhaar Number", "Full Name", "Father Name", "DOB", "Address", "Language", "Photo"],
    color: "#059669",
    description: "Custom Aadhaar card PDF generation with applicant photo upload and regional language support",
  },
  {
    id: "SVC-AGRISTACK-FARMER",
    name: "AgriStack Farmer PDF Check",
    category: "Citizen Documents",
    badge: "FARMER PDF",
    icon: "🌾",
    processingTime: "Instant",
    defaultPrice: 20,
    documents: ["Farmer Aadhaar Number", "State"],
    color: "#16A34A",
    description: "PM-Kisan / AgriStack approved farmer beneficiary verification & official PDF download",
  },
  {
    id: "SVC-UDYOG-AADHAAR",
    name: "Udyog Aadhaar (MSME) Details",
    category: "Citizen Documents",
    badge: "MSME / UDYAM",
    icon: "🏭",
    processingTime: "Instant",
    defaultPrice: 15,
    documents: ["Udyam Registration Number (UAN)"],
    color: "#D97706",
    description: "Verify MSME / Udyam registration, enterprise name, activity, and unit plants",
  },
  {
    id: "SVC-NPCI-STATUS",
    name: "NPCI Aadhaar-Bank Link Status",
    category: "Aadhaar Services",
    badge: "NPCI / DBT",
    icon: "🏦",
    processingTime: "Instant",
    defaultPrice: 20,
    documents: ["Citizen Aadhaar Number (12-digit)"],
    color: "#2563EB",
    description: "Check NPCI mapping & DBT active bank for government subsidies, PM-Kisan & pensions",
  },
  {
    id: "SVC-GST-DETAILS",
    name: "GST Number Details Verification",
    category: "Utilities & Banking",
    badge: "GST VERIFY",
    icon: "💼",
    processingTime: "Instant",
    defaultPrice: 10,
    documents: ["GSTIN Number (15-character)"],
    color: "#4F46E5",
    description: "Verify GSTIN status, trade name, legal business name, constitution & address",
  },
  {
    id: "SVC-PASSPORT-VERIFY",
    name: "Passport Details Verification",
    category: "Citizen Documents",
    badge: "PASSPORT VERIFY",
    icon: "🛂",
    processingTime: "Instant",
    defaultPrice: 20,
    documents: ["Passport File Number", "Date of Birth"],
    color: "#0D9488",
    description: "Verify passport holder name, number, DOB, and file application status",
  },
  {
    id: "SVC-IFSC-DETAILS",
    name: "Bank IFSC Code Details",
    category: "Utilities & Banking",
    badge: "IFSC LOOKUP",
    icon: "🏦",
    processingTime: "Instant",
    defaultPrice: 5,
    documents: ["11-character Bank IFSC Code"],
    color: "#2563EB",
    description: "Instant lookup for Bank Name, Branch, MICR, Address, and NEFT/RTGS/IMPS/UPI support",
  },
  {
    id: "SVC-ELECTRIC-BILL",
    name: "Electricity Bill PDF Download",
    category: "Utilities & Banking",
    badge: "ELECTRIC BILL",
    icon: "💡",
    processingTime: "Instant",
    defaultPrice: 15,
    documents: ["Consumer / CA Number"],
    color: "#EAB308",
    description: "Download original electricity utility bill PDF instantly by Consumer / CA number",
  },
  {
    id: "SVC-PAN-DETAILS",
    name: "PAN Details Verification",
    category: "PAN Card Services",
    badge: "PAN VERIFY",
    icon: "🪪",
    processingTime: "Instant",
    defaultPrice: 15,
    documents: ["10-character PAN Card Number"],
    color: "#6366F1",
    description: "Verify PAN cardholder full name, father's name, DOB, and active status instantly",
  },
  {
    id: "SVC-GST-TO-PAN",
    name: "GST to PAN Verification",
    category: "PAN Card Services",
    badge: "GST TO PAN",
    icon: "🪪",
    processingTime: "Instant",
    defaultPrice: 15,
    documents: ["GSTIN Number (15-character)"],
    color: "#2563EB",
    description: "Extract linked PAN card number and legal status from GSTIN instantly",
  },
  {
    id: "SVC-PAN-TO-GST",
    name: "PAN to GST Verification",
    category: "PAN Card Services",
    badge: "PAN TO GST",
    icon: "💼",
    processingTime: "Instant",
    defaultPrice: 10,
    documents: ["PAN Card Number (10-character)"],
    color: "#0D9488",
    description: "Find all active and registered GSTIN numbers linked to a PAN card across all states",
  },
  {
    id: "SVC-PAN-TO-AADHAAR",
    name: "PAN to Aadhaar Find",
    category: "PAN Card Services",
    badge: "PAN TO AADHAAR",
    icon: "🆔",
    processingTime: "Instant",
    defaultPrice: 20,
    documents: ["PAN Card Number (10-character)"],
    color: "#7C3AED",
    description: "Find and verify linked 12-digit Aadhaar number from PAN card record",
  },
  {
    id: "SVC-PAN-PRINT-V2",
    name: "PAN Card High-Res Print (v2)",
    category: "PAN Card Services",
    badge: "PAN PRINT",
    icon: "🪪",
    processingTime: "Instant",
    defaultPrice: 25,
    documents: ["PAN Number", "Full Name", "Father Name", "DOB", "Card Type", "Photo", "Signature"],
    color: "#4338CA",
    description: "Generate high-resolution UTI / NSDL printable PAN card PDF with photo & signature",
  },
  {
    id: "SVC-MOBILE-TO-RC",
    name: "Mobile to RC Find",
    category: "Vehicle Services",
    badge: "NICE EASY",
    icon: "📱",
    processingTime: "Instant",
    defaultPrice: 20,
    documents: ["10-digit Registered Mobile Number"],
    color: "#2563EB",
    description: "Search all registered vehicle plate/RC numbers linked to a mobile number",
  },
  {
    id: "SVC-PAN-ADDRESS-DETAILS",
    name: "PAN Card Address Details",
    category: "PAN Card Services",
    badge: "NICE EASY",
    icon: "🏠",
    processingTime: "Instant",
    defaultPrice: 15,
    documents: ["PAN Card Number (10-character)"],
    color: "#4F46E5",
    description: "Lookup verified registered communication address, email & phone linked to PAN",
  },
  {
    id: "SVC-PAN-OCR",
    name: "PAN Card Details by PAN Image",
    category: "PAN Card Services",
    badge: "NICE EASY",
    icon: "🖼️",
    processingTime: "Instant",
    defaultPrice: 15,
    documents: ["PAN Card Photo (JPG/PNG)"],
    color: "#0891B2",
    description: "Instant OCR extraction of PAN number, full name, father name, and date of birth from photo",
  },
  {
    id: "SVC-DL-TO-MOBILE",
    name: "DL to Mobile Lookup",
    category: "Vehicle Services",
    badge: "P4P",
    icon: "🛵",
    processingTime: "Instant",
    defaultPrice: 25,
    documents: ["Driving Licence Number", "Date of Birth (YYYY-MM-DD)"],
    color: "#2563EB",
    description: "Lookup vehicle driving licence holder mobile number and RTO record",
    routePath: "/api/apinice/dl-to-mobile",
    params: ["dlNo", "dob"],
    isPdf: false,
    isDynamicApinice: true,
  },
  {
    id: "SVC-DL-TO-MOBILE-AKFAST",
    name: "DL to Mobile Find (AKFast)",
    category: "Vehicle Services",
    badge: "AKFAST",
    icon: "📞",
    processingTime: "Instant",
    defaultPrice: 30,
    documents: ["Driving Licence Number", "Date of Birth"],
    color: "#0284C7",
    description: "High-speed driving licence owner contact mobile number discovery",
    routePath: "/api/apinice/dl-to-mobile-akfast",
    params: ["dlNumber", "dob"],
    isPdf: false,
    isDynamicApinice: true,
  },
  {
    id: "SVC-CHALLAN-MOBILE",
    name: "Challan by Mobile Number",
    category: "Vehicle Services",
    badge: "NICE EASY",
    icon: "🚨",
    processingTime: "Instant",
    defaultPrice: 15,
    documents: ["10-digit Registered Mobile Number"],
    color: "#D97706",
    description: "Search all pending traffic e-challans registered across all vehicles for a mobile number",
    routePath: "/api/apinice/challan-by-mobile",
    params: ["mobile"],
    isPdf: false,
    isDynamicApinice: true,
  },
  {
    id: "SVC-CHALLAN-DETAILS",
    name: "Challan Details Check (AKFast)",
    category: "Vehicle Services",
    badge: "AKFAST",
    icon: "🚦",
    processingTime: "Instant",
    defaultPrice: 30,
    documents: ["Vehicle Registration Number"],
    color: "#EA580C",
    description: "Complete offence breakdown, court challan status and payment links by vehicle number",
    routePath: "/api/apinice/challan-details-akfast",
    params: ["vehicleNumber"],
    isPdf: false,
    isDynamicApinice: true,
  },
  {
    id: "SVC-DL-ADVANCE",
    name: "Driving Licence Advance Details",
    category: "Vehicle Services",
    badge: "NICE EASY",
    icon: "🪪",
    processingTime: "Instant",
    defaultPrice: 15,
    documents: ["Driving Licence Number", "Date of Birth"],
    color: "#4F46E5",
    description: "Comprehensive Sarathi driver profile, vehicle class authorization, validity and endorsement details",
    routePath: "/api/apinice/dl-advance-details",
    params: ["dl", "dob"],
    isPdf: false,
    isDynamicApinice: true,
  },
  {
    id: "SVC-DL-PDF-BLUE",
    name: "DL PDF (Blue Type Format)",
    category: "Vehicle Services",
    badge: "AKFAST",
    icon: "📜",
    processingTime: "Instant",
    defaultPrice: 25,
    documents: ["Driving Licence Number", "Date of Birth"],
    color: "#1D56D8",
    description: "Official printable Driving Licence document in high-resolution Blue Card Layout",
    routePath: "/api/apinice/dl-pdf-blue",
    params: ["dlNumber", "dob"],
    isPdf: true,
    isDynamicApinice: true,
  },
  {
    id: "SVC-DL-PDF-WHITE",
    name: "DL PDF (White Type Format)",
    category: "Vehicle Services",
    badge: "AKFAST",
    icon: "📑",
    processingTime: "Instant",
    defaultPrice: 25,
    documents: ["Driving Licence Number", "Date of Birth"],
    color: "#0891B2",
    description: "Official printable Driving Licence document in Classic White Smart Layout",
    routePath: "/api/apinice/dl-pdf-white",
    params: ["dlNumber", "dob", "type"],
    isPdf: true,
    isDynamicApinice: true,
  },
  {
    id: "SVC-RC-DETAILS-VERIFY",
    name: "RC Details Verify",
    category: "Vehicle Services",
    badge: "AKFAST",
    icon: "🔍",
    processingTime: "Instant",
    defaultPrice: 30,
    documents: ["Vehicle Registration Number"],
    color: "#059669",
    description: "Live Vahan registry vehicle verification: owner name, insurance validity, PUCC, hypothecation & fitness",
    routePath: "/api/apinice/rc-details-verify",
    params: ["vehicleNumber"],
    isPdf: false,
    isDynamicApinice: true,
  },
  {
    id: "SVC-RC-PDF-DOWNLOAD",
    name: "RC PDF Download (AKFast)",
    category: "Vehicle Services",
    badge: "AKFAST",
    icon: "🚗",
    processingTime: "Instant",
    defaultPrice: 35,
    documents: ["Vehicle Registration Number"],
    color: "#06B6D4",
    description: "Instant printable official Vehicle Registration Certificate (RC) PDF via AKFast engine",
    routePath: "/api/apinice/rc-pdf-akfast",
    params: ["vehicleNumber", "fatherName"],
    isPdf: true,
    isDynamicApinice: true,
  },
  {
    id: "SVC-RC-PRINT-OTHER",
    name: "RC Print (Other Format)",
    category: "Vehicle Services",
    badge: "OTHER",
    icon: "🚘",
    processingTime: "Instant",
    defaultPrice: 35,
    documents: ["Vehicle Registration Number"],
    color: "#2563EB",
    description: "Alternate high-resolution Parivahan RC smart card printable PDF format",
    routePath: "/api/apinice/rc-print-other",
    params: ["vehicalNo", "pdfType", "fatherName"],
    isPdf: true,
    isDynamicApinice: true,
  },
  {
    id: "SVC-VEHICLE-RC-PDF-V2",
    name: "Vehicle RC PDF (Next)",
    category: "Vehicle Services",
    badge: "NEXT",
    icon: "🚙",
    processingTime: "Instant",
    defaultPrice: 25,
    documents: ["Vehicle Registration Number"],
    color: "#7C3AED",
    description: "Next-gen direct printable Vehicle RC document layout with QR code and bar code",
    routePath: "/api/apinice/vehicle-rc-pdf-v2",
    params: ["vehicle_number", "rc_type"],
    isPdf: true,
    isDynamicApinice: true,
  },
  {
    id: "SVC-NSDL-ACCOUNT-OPENING",
    name: "NSDL Payment Bank Account Opening",
    category: "Utilities & Banking",
    badge: "NSDL",
    icon: "🏦",
    processingTime: "Instant",
    defaultPrice: 250,
    documents: ["Applicant Name", "Mobile Number", "Email", "PAN Card", "Aadhaar", "Address"],
    color: "#1D56D8",
    description: "Paperless digital savings bank account opening with instant debit card and UPI activation",
    routePath: "/api/apinice/nsdl-account-opening",
    params: ["name", "mobile", "email", "date_of_birth", "address", "state_name", "city_name", "pincode", "pancard", "account_type"],
    isPdf: false,
    isDynamicApinice: true,
  },
  {
    id: "SVC-MCA-CIN-SEARCH",
    name: "MCA Company CIN Search",
    category: "Utilities & Banking",
    badge: "NICE EASY",
    icon: "🏢",
    processingTime: "Instant",
    defaultPrice: 15,
    documents: ["21-character Corporate CIN Number"],
    color: "#4338CA",
    description: "Official Ministry of Corporate Affairs (MCA) registry check: directors, ROC code, authorized capital, status",
    routePath: "/api/apinice/mca-cin-search",
    params: ["cin"],
    isPdf: false,
    isDynamicApinice: true,
  },
  {
    id: "SVC-DIN-VERIFICATION",
    name: "Company Director DIN Verification",
    category: "Utilities & Banking",
    badge: "NICE EASY",
    icon: "👔",
    processingTime: "Instant",
    defaultPrice: 15,
    documents: ["8-digit Director Identification Number (DIN)", "Date of Birth"],
    color: "#6366F1",
    description: "Verify corporate director credentials, associated companies, LLP appointments and DIN status",
    routePath: "/api/apinice/din-verification",
    params: ["din", "dob"],
    isPdf: false,
    isDynamicApinice: true,
  },
  {
    id: "SVC-TIN-VERIFICATION",
    name: "TIN Number Verification",
    category: "Utilities & Banking",
    badge: "NICE EASY",
    icon: "💼",
    processingTime: "Instant",
    defaultPrice: 15,
    documents: ["11-digit Taxpayer Identification Number (TIN)"],
    color: "#0D9488",
    description: "Commercial tax department TIN & CST number validity, dealer registration status and trade name",
    routePath: "/api/apinice/tin-verification",
    params: ["tin"],
    isPdf: false,
    isDynamicApinice: true,
  },
  {
    id: "SVC-MOBILE-TO-MULTI-ACCOUNT",
    name: "Mobile to Multiple Bank Accounts",
    category: "Utilities & Banking",
    badge: "NICE EASY",
    icon: "💳",
    processingTime: "Instant",
    defaultPrice: 30,
    documents: ["10-digit Mobile Number"],
    color: "#2563EB",
    description: "Find all active bank savings and current accounts linked to a registered customer mobile number",
    routePath: "/api/apinice/mobile-to-multi-account",
    params: ["mobile"],
    isPdf: false,
    isDynamicApinice: true,
  },
  {
    id: "SVC-MOBILE-TO-MULTI-BANK-AKFAST",
    name: "Mobile to Multiple Bank Account (AKFast)",
    category: "Utilities & Banking",
    badge: "AKFAST",
    icon: "🏦",
    processingTime: "Instant",
    defaultPrice: 35,
    documents: ["10-digit Mobile Number"],
    color: "#0284C7",
    description: "High-speed multi-bank account discovery linked across all major Indian banks",
    routePath: "/api/apinice/mobile-to-multi-bank-akfast",
    params: ["mobile"],
    isPdf: false,
    isDynamicApinice: true,
  },
  {
    id: "SVC-MOBILE-TO-IFSC-ACCOUNT",
    name: "Mobile to IFSC Account Details",
    category: "Utilities & Banking",
    badge: "NICE EASY",
    icon: "🏦",
    processingTime: "Instant",
    defaultPrice: 20,
    documents: ["10-digit Mobile Number"],
    color: "#0891B2",
    description: "Resolve primary bank account, branch IFSC code, and beneficiary account name from mobile number",
    routePath: "/api/apinice/mobile-to-ifsc-account",
    params: ["mobile"],
    isPdf: false,
    isDynamicApinice: true,
  },
  {
    id: "SVC-AADHAAR-PAN-LINK-CHECK",
    name: "Aadhaar-PAN Link Check",
    category: "PAN Card Services",
    badge: "NICE EASY",
    icon: "🔗",
    processingTime: "Instant",
    defaultPrice: 10,
    documents: ["12-digit Aadhaar Number"],
    color: "#10B981",
    description: "Check official Income Tax department Aadhaar-PAN linkage status and compliance notice",
    routePath: "/api/apinice/aadhaar-pan-link-check",
    params: ["aadhaar", "pan"],
    isPdf: false,
    isDynamicApinice: true,
  },
  {
    id: "SVC-MOBILE-TO-PAN-LINK",
    name: "Mobile Number to PAN Link Check",
    category: "PAN Card Services",
    badge: "NICE EASY",
    icon: "📱",
    processingTime: "Instant",
    defaultPrice: 15,
    documents: ["10-digit Mobile Number"],
    color: "#3B82F6",
    description: "Find active PAN card numbers registered under a citizen's mobile number",
    routePath: "/api/apinice/mobile-to-pan-link",
    params: ["mobile"],
    isPdf: false,
    isDynamicApinice: true,
  },
  {
    id: "SVC-PAN-TO-BANK-LINK",
    name: "PAN to Bank Account Details",
    category: "PAN Card Services",
    badge: "NICE EASY",
    icon: "🏦",
    processingTime: "Instant",
    defaultPrice: 15,
    documents: ["10-digit PAN Number", "Bank Account Number", "Bank IFSC Code"],
    color: "#8B5CF6",
    description: "Verify if a bank account is officially seeded and linked with a PAN card for income tax refunds",
    routePath: "/api/apinice/pan-to-bank-link",
    params: ["pan", "account", "ifsc"],
    isPdf: false,
    isDynamicApinice: true,
  },
  {
    id: "SVC-AADHAAR-TO-PAN-V2",
    name: "Aadhaar to PAN Find (V2)",
    category: "PAN Card Services",
    badge: "NICE EASY",
    icon: "🔍",
    processingTime: "Instant",
    defaultPrice: 30,
    documents: ["12-digit Aadhaar Number"],
    color: "#6366F1",
    description: "Secondary high-accuracy lookup to find lost PAN card number by 12-digit Aadhaar",
    routePath: "/api/apinice/aadhar-to-pan-v2",
    params: ["uidNumber"],
    isPdf: false,
    isDynamicApinice: true,
  },
  {
    id: "SVC-MASK-PAN-VERIFICATION",
    name: "Masked PAN Verification",
    category: "PAN Card Services",
    badge: "AKFAST",
    icon: "🛡️",
    processingTime: "Instant",
    defaultPrice: 30,
    documents: ["12-digit Aadhaar Number"],
    color: "#D97706",
    description: "Verify masked PAN number (e.g. ABCXX1234X) registered with an Aadhaar card",
    routePath: "/api/apinice/mask-pan-verification",
    params: ["aadhaarNumber"],
    isPdf: false,
    isDynamicApinice: true,
  },
  {
    id: "SVC-PAN-TO-DETAILS",
    name: "PAN to Full Details",
    category: "PAN Card Services",
    badge: "NICE EASY",
    icon: "🪪",
    processingTime: "Instant",
    defaultPrice: 20,
    documents: ["10-digit PAN Number"],
    color: "#4F46E5",
    description: "Comprehensive PAN card record: full name, father's name, DOB, gender, category and active status",
    routePath: "/api/apinice/pan-to-details",
    params: ["panNumber"],
    isPdf: false,
    isDynamicApinice: true,
  },
  {
    id: "SVC-AADHAAR-MASKING",
    name: "Aadhaar Masking Service",
    category: "Aadhaar Services",
    badge: "NICE EASY",
    icon: "🎭",
    processingTime: "Instant",
    defaultPrice: 15,
    documents: ["Aadhaar Card Front Photo (JPEG/PNG)"],
    color: "#0D9488",
    description: "Automated UIDAI-compliant masking of first 8 digits on Aadhaar card photos for secure submission",
    routePath: "/api/apinice/aadhaar-masking",
    params: ["front_image"],
    isPdf: false,
    isDynamicApinice: true,
  },
  {
    id: "SVC-MASK-AADHAAR-VERIFICATION",
    name: "Masked Aadhaar Verification",
    category: "Aadhaar Services",
    badge: "AKFAST",
    icon: "🆔",
    processingTime: "Instant",
    defaultPrice: 30,
    documents: ["10-digit PAN Number"],
    color: "#0891B2",
    description: "Verify masked 12-digit Aadhaar number (XXXXXXXX1234) linked with a PAN card",
    routePath: "/api/apinice/mask-aadhar-verification",
    params: ["panNumber"],
    isPdf: false,
    isDynamicApinice: true,
  },
  {
    id: "SVC-UP-RATION-TO-AADHAAR",
    name: "UP Ration to Aadhaar Link Check",
    category: "Citizen Documents",
    badge: "P4P",
    icon: "🌾",
    processingTime: "Instant",
    defaultPrice: 30,
    documents: ["UP Ration Card Number"],
    color: "#16A34A",
    description: "Uttar Pradesh FCS portal lookup: find linked Aadhaar numbers of all family members from Ration Card",
    routePath: "/api/apinice/up-ration-to-aadhaar",
    params: ["ration_no"],
    isPdf: false,
    isDynamicApinice: true,
  },
  {
    id: "SVC-NPCI-STATUS-AKFAST",
    name: "NPCI Status Check (AKFast Engine)",
    category: "Aadhaar Services",
    badge: "AKFAST",
    icon: "🏦",
    processingTime: "Instant",
    defaultPrice: 30,
    documents: ["12-digit Aadhaar Number"],
    color: "#2563EB",
    description: "Alternative fast lookup for Direct Benefit Transfer (DBT) active bank account mapping",
    routePath: "/api/apinice/npci-status-akfast",
    params: ["aadhaarNumber"],
    isPdf: false,
    isDynamicApinice: true,
  },
  {
    id: "SVC-ESHRAM-MOBILE-UPDATE",
    name: "e-Shram Mobile Number Update",
    category: "Aadhaar Services",
    badge: "AKFAST",
    icon: "👷",
    processingTime: "Instant",
    defaultPrice: 130,
    documents: ["12-digit Aadhaar Number", "Date of Birth", "New 10-digit Mobile"],
    color: "#EA580C",
    description: "Direct mobile number update for unorganised worker e-Shram card portal registration",
    routePath: "/api/apinice/eshram-mobile-update",
    params: ["uidNumber", "dob", "newMobile"],
    isPdf: false,
    isDynamicApinice: true,
  },
  {
    id: "SVC-UID-TO-FULL-DETAILS",
    name: "UID to Full Demographic Details",
    category: "Aadhaar Services",
    badge: "AKFAST",
    icon: "👤",
    processingTime: "Instant",
    defaultPrice: 180,
    documents: ["12-digit Aadhaar Number"],
    color: "#7C3AED",
    description: "Retrieve complete verified citizen demographic profile, address and biometric validity status",
    routePath: "/api/apinice/uid-to-full-details",
    params: ["uidNumber"],
    isPdf: false,
    isDynamicApinice: true,
  },
  {
    id: "SVC-RATION-PDF-BY-AADHAAR",
    name: "Ration PDF by Aadhaar Number",
    category: "Citizen Documents",
    badge: "AKFAST",
    icon: "🍚",
    processingTime: "Instant",
    defaultPrice: 90,
    documents: ["12-digit Aadhaar Number"],
    color: "#10B981",
    description: "Download official printable Citizen NFSA Ration Card PDF directly using citizen Aadhaar number",
    routePath: "/api/apinice/ration-pdf-by-aadhaar",
    params: ["uidNumber"],
    isPdf: true,
    isDynamicApinice: true,
  },
  {
    id: "SVC-RATION-PDF-BY-RATION",
    name: "Ration PDF by Ration Card Number",
    category: "Citizen Documents",
    badge: "AKFAST",
    icon: "📄",
    processingTime: "Instant",
    defaultPrice: 90,
    documents: ["Ration Card Number"],
    color: "#059669",
    description: "Official printable Citizen NFSA Ration Card document PDF download by Ration card number",
    routePath: "/api/apinice/ration-pdf-by-ration",
    params: ["rationNumber"],
    isPdf: true,
    isDynamicApinice: true,
  },
  {
    id: "SVC-RATION-TO-AADHAAR-ALL",
    name: "Ration to Aadhaar (All State Search)",
    category: "Citizen Documents",
    badge: "AKFAST",
    icon: "🔍",
    processingTime: "Instant",
    defaultPrice: 30,
    documents: ["Ration Card Number"],
    color: "#D97706",
    description: "Search and discover linked Aadhaar numbers across all Indian state food and civil supply portals",
    routePath: "/api/apinice/ration-to-aadhar-all",
    params: ["rationNumber"],
    isPdf: false,
    isDynamicApinice: true,
  },
  {
    id: "SVC-RATION-TO-UID-ALL-V2",
    name: "Ration to UID (All State V2)",
    category: "Citizen Documents",
    badge: "AKFAST",
    icon: "🌾",
    processingTime: "Instant",
    defaultPrice: 180,
    documents: ["State Code (e.g. OD, UP, BR, MH)", "Ration Card Number"],
    color: "#9333EA",
    description: "Advanced nationwide lookup resolving full Aadhaar UID numbers of all ration card beneficiaries",
    routePath: "/api/apinice/ration-to-uid-all-v2",
    params: ["stateCode", "rationNumber"],
    isPdf: false,
    isDynamicApinice: true,
  },
  {
    id: "SVC-AGRISTACK-FARMER-STATUS",
    name: "AgriStack Farmer Status Check",
    category: "Citizen Documents",
    badge: "WEBAPI",
    icon: "🚜",
    processingTime: "Instant",
    defaultPrice: 15,
    documents: ["Farmer Aadhaar Number", "State (e.g. UP, OD, BR)"],
    color: "#16A34A",
    description: "Check farmer registration, eKYC status, land parcel records and PM-Kisan installment eligibility",
    routePath: "/api/apinice/agristack-farmer-status",
    params: ["uidNumber", "state"],
    isPdf: false,
    isDynamicApinice: true,
  },
  {
    id: "SVC-FARMER-PDF-AKFAST",
    name: "Farmer Beneficiary PDF (AKFast)",
    category: "Citizen Documents",
    badge: "AKFAST",
    icon: "🌾",
    processingTime: "Instant",
    defaultPrice: 25,
    documents: ["Farmer Aadhaar Number", "Language (Hindi/English)"],
    color: "#65A30D",
    description: "Instant printable PM-Kisan / AgriStack approved farmer beneficiary certificate PDF download",
    routePath: "/api/apinice/farmer-pdf-akfast",
    params: ["aadhaarNumber", "language"],
    isPdf: true,
    isDynamicApinice: true,
  },
  {
    id: "SVC-RTPS-CERTIFICATE-BR",
    name: "RTPS Citizen Certificate Download (Bihar)",
    category: "Citizen Documents",
    badge: "P4P",
    icon: "📜",
    processingTime: "Instant",
    defaultPrice: 15,
    documents: ["RTPS Application Reference Number", "Applicant Full Name"],
    color: "#EA580C",
    description: "Instant download of verified Bihar RTPS Caste, Income, Residence and EWS certificates PDF",
    routePath: "/api/apinice/rtps-certificate-br",
    params: ["applicationNumber", "name"],
    isPdf: true,
    isDynamicApinice: true,
  },
  {
    id: "SVC-VOTER-LINK-REQUEST-NEXT",
    name: "Voter Mobile Link Request (Next Engine)",
    category: "Voter Services",
    badge: "NEXT",
    icon: "📲",
    processingTime: "Instant (5 mins)",
    defaultPrice: 40,
    documents: ["EPIC / Voter Card Number", "Citizen Full Name", "10-digit Mobile Number", "State"],
    color: "#EC4899",
    description: "Next-gen queue for linking mobile number with Election Commission of India voter identity record",
    routePath: "/api/apinice/voter-link-request-next",
    params: ["epic_number", "name", "mobile", "state"],
    isPdf: false,
    isDynamicApinice: true,
  },
  {
    id: "SVC-MOBILE-DETAILS-FIND",
    name: "Mobile Details Lookup (Owner & Circle Info)",
    category: "Utilities & Banking",
    badge: "WEBAPI",
    icon: "📞",
    processingTime: "Instant",
    defaultPrice: 30,
    documents: ["10-digit Mobile Number"],
    color: "#2563EB",
    description: "Comprehensive mobile intelligence: subscriber name, telecom circle, network operator & KYC address",
    routePath: "/api/apinice/mobile-details-lookup",
    params: ["mobile"],
    isPdf: false,
    isDynamicApinice: true,
  },
  {
    id: "SVC-MOBILE-NUMBER-INFO",
    name: "Mobile Number Intelligence",
    category: "Utilities & Banking",
    badge: "AKFAST",
    icon: "📱",
    processingTime: "Instant",
    defaultPrice: 30,
    documents: ["10-digit Mobile Number"],
    color: "#0284C7",
    description: "Telecom carrier verification, active circle location and mobile validity check via AKFast engine",
    routePath: "/api/apinice/mobile-number-info",
    params: ["mobile"],
    isPdf: false,
    isDynamicApinice: true,
  },
];

const PAN_SERVICES = [
  { id: "PAN-NEW", name: "New PAN Card", icon: "🆕", processingTime: "7-15 days", customerPrice: 107, documents: ["Aadhaar", "DOB Proof", "Photograph"], color: "#F87171", description: "Direct citizen Form 49A application with physical PAN card dispatch" },
  { id: "PAN-CORRECTION", name: "PAN Correction", icon: "✏️", processingTime: "7-15 days", customerPrice: 107, documents: ["PAN Card", "Aadhaar", "Supporting Proof"], color: "#F59E0B", description: "Update name, photo, father name, or DOB on existing PAN card" },
  { id: "PAN-REPRINT", name: "PAN Reprint", icon: "🔄", processingTime: "7-15 days", customerPrice: 50, documents: ["PAN Copy", "Aadhaar"], color: "#06B6D4", description: "Reprint damaged or lost physical PAN card with existing details" },
  { id: "PAN-UTI", name: "UTI PAN", icon: "🏢", processingTime: "Instant / 3-5 days", customerPrice: 107, documents: ["Aadhaar", "Biometric / OTP"], color: "#7C3AED", description: "Official UTI PSA Paperless PAN (ID issued via LD Service Zone)" },
  { id: "PAN-FIND", name: "PAN Find", icon: "🔍", processingTime: "Instant", customerPrice: 20, documents: ["Aadhaar Number", "Mobile Number"], color: "#4F46E5", description: "Find lost PAN number by Aadhaar card" },
  { id: "PAN-NSDL", name: "NSDL PAN", icon: "📑", processingTime: "Instant / 2 hours", customerPrice: 107, documents: ["Aadhaar", "Biometric / OTP"], color: "#1D56D8", description: "Instant paperless eKYC PAN card application" },
  { id: "PAN-UTI-STATUS", name: "UTI PAN Status", icon: "⏱️", processingTime: "Instant", customerPrice: 0, documents: ["Application / Coupon No"], color: "#10B981", description: "Track UTIITSL PAN application status online" },
  { id: "PAN-NSDL-STATUS", name: "NSDL PAN Status", icon: "🔎", processingTime: "Instant", customerPrice: 0, documents: ["15-Digit Ack No"], color: "#06B6D4", description: "Track NSDL TIN application status online" },
  { id: "PAN-UTI-COUPON", name: "UTI Coupon Add", icon: "🎟️", processingTime: "Instant", customerPrice: 107, documents: ["UTI VLE ID"], color: "#F59E0B", description: "Add Physical & Electronic coupons to your UTI ID" },
];

/*
// Non-implemented services temporarily commented out until live API integrations are active:
const SERVICE_SUBSERVICES: Record<string, any[]> = {
  "Voter ID Card": [
    { id: "VOTER-NEW", name: "New Voter ID", icon: "🆕", processingTime: "7-15 days", customerPrice: 100, documents: ["Aadhaar", "DOB Proof", "Photograph"], color: "#4F46E5" },
    { id: "VOTER-CORRECTION", name: "Voter ID Correction", icon: "✏️", processingTime: "7-15 days", customerPrice: 100, documents: ["Voter ID", "Aadhaar", "Supporting Proof"], color: "#F59E0B" },
    { id: "VOTER-ADDRESS", name: "Voter ID Address Change", icon: "🏠", processingTime: "7-15 days", customerPrice: 100, documents: ["Voter ID", "Address Proof"], color: "#06B6D4" },
    { id: "VOTER-DOWNLOAD", name: "Voter ID Download", icon: "⬇️", processingTime: "Instant", customerPrice: 30, documents: ["EPIC Number", "Mobile Number"], color: "#10B981" },
  ],
  "Driving Licence": [
    { id: "DL-NEW", name: "New Driving Licence", icon: "🆕", processingTime: "15-30 days", customerPrice: 500, documents: ["Aadhaar", "Medical Cert", "Age Proof"], color: "#1D56D8" },
    { id: "DL-LEARNER", name: "Learner Licence", icon: "📘", processingTime: "7-15 days", customerPrice: 300, documents: ["Aadhaar", "Age Proof"], color: "#4F46E5" },
    { id: "LL-PASS-MANUAL-2", name: "LL Pass Manual 2", icon: "🪪", processingTime: "Same day / 2-6 hrs", customerPrice: 100, documents: ["LL Application Slip", "Aadhaar Card", "Applicant Photo"], color: "#0EA5E9" },
    { id: "DL-RENEWAL", name: "Driving Licence Renewal", icon: "🔄", processingTime: "7-15 days", customerPrice: 400, documents: ["Driving Licence", "Aadhaar"], color: "#10B981" },
    { id: "DL-CORRECTION", name: "Driving Licence Correction", icon: "✏️", processingTime: "7-15 days", customerPrice: 400, documents: ["Driving Licence", "Supporting Proof"], color: "#F59E0B" },
    { id: "DL-DUPLICATE", name: "Duplicate Driving Licence", icon: "📄", processingTime: "7-15 days", customerPrice: 450, documents: ["Driving Licence", "Aadhaar"], color: "#7C3AED" },
  ],
  "RC Smart Card": [
    { id: "RC-NEW", name: "New RC Smart Card", icon: "🆕", processingTime: "10-20 days", customerPrice: 400, documents: ["RC Book", "Insurance", "PUC"], color: "#06B6D4" },
    { id: "RC-TRANSFER", name: "RC Transfer", icon: "🔄", processingTime: "10-20 days", customerPrice: 500, documents: ["RC Book", "Sale Agreement", "Insurance"], color: "#4F46E5" },
    { id: "RC-CORRECTION", name: "RC Correction", icon: "✏️", processingTime: "10-20 days", customerPrice: 350, documents: ["RC Book", "Supporting Proof"], color: "#F59E0B" },
    { id: "RC-DUPLICATE", name: "Duplicate RC", icon: "📄", processingTime: "10-20 days", customerPrice: 400, documents: ["Vehicle Details", "Insurance", "PUC"], color: "#7C3AED" },
  ],
  "ITR-1 Filing": [
    { id: "ITR-1", name: "ITR-1 Filing", icon: "📊", processingTime: "Same day", customerPrice: 299, documents: ["PAN", "Form 16", "Bank Statement"], color: "#10B981" },
    { id: "ITR-1-REVISED", name: "Revised ITR-1", icon: "✏️", processingTime: "Same day", customerPrice: 399, documents: ["PAN", "Form 16", "Original ITR"], color: "#F59E0B" },
  ],
  "GST Registration": [
    { id: "GST-REG", name: "New GST Registration", icon: "🆕", processingTime: "3-7 days", customerPrice: 999, documents: ["PAN", "Aadhaar", "Business Proof"], color: "#F59E0B" },
    { id: "GST-CORRECTION", name: "GST Amendment", icon: "✏️", processingTime: "3-7 days", customerPrice: 699, documents: ["GSTIN", "Supporting Proof"], color: "#4F46E5" },
  ],
  "Income Certificate": [
    { id: "INCOME-NEW", name: "New Income Certificate", icon: "🆕", processingTime: "7-10 days", customerPrice: 150, documents: ["Aadhaar", "Ration Card"], color: "#7C3AED" },
    { id: "INCOME-RENEW", name: "Income Certificate Renewal", icon: "🔄", processingTime: "7-10 days", customerPrice: 150, documents: ["Old Certificate", "Aadhaar"], color: "#10B981" },
  ],
  "Caste Certificate": [
    { id: "CASTE-NEW", name: "New Caste Certificate", icon: "🆕", processingTime: "10-15 days", customerPrice: 100, documents: ["Aadhaar", "Old Caste Cert"], color: "#06B6D4" },
    { id: "CASTE-CORRECTION", name: "Caste Certificate Correction", icon: "✏️", processingTime: "10-15 days", customerPrice: 100, documents: ["Certificate", "Supporting Proof"], color: "#F59E0B" },
  ],
};
*/

const iconFor = (category: string) =>
  category === "Government" ? "🏛️" : category === "Tax" ? "📊" : category === "Certificate" ? "📜" : "🪪";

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

  // RC Print modal states
  const [rcModalOpen, setRcModalOpen] = useState(false);
  const [rcNo, setRcNo] = useState("");
  const [rcCardType, setRcCardType] = useState("2"); // 1=Old, 2=New
  const [rcChipType, setRcChipType] = useState("1"); // 1=Chip, 2=Non-chip
  const [rcLoading, setRcLoading] = useState(false);
  const [rcError, setRcError] = useState("");
  const [rcResultPdf, setRcResultPdf] = useState<string | null>(null);

  // DL Print modal states
  const [dlModalOpen, setDlModalOpen] = useState(false);
  const [dlNo, setDlNo] = useState("");
  const [dlDob, setDlDob] = useState("");
  const [dlCardType, setDlCardType] = useState("1"); // 1=White, 2=Light Blue
  const [dlLoading, setDlLoading] = useState(false);
  const [dlError, setDlError] = useState("");
  const [dlResultPdf, setDlResultPdf] = useState<string | null>(null);

  // Ration Print modal states
  const [rationModalOpen, setRationModalOpen] = useState(false);
  const [rationNo, setRationNo] = useState("");
  const [rationCardType, setRationCardType] = useState("1"); // 1=Photo, 2=Simple
  const [rationLoading, setRationLoading] = useState(false);
  const [rationError, setRationError] = useState("");
  const [rationResultPdf, setRationResultPdf] = useState<string | null>(null);

  // Vehicle Challan modal states
  const [challanModalOpen, setChallanModalOpen] = useState(false);
  const [challanVehicleNo, setChallanVehicleNo] = useState("");
  const [challanLoading, setChallanLoading] = useState(false);
  const [challanError, setChallanError] = useState("");
  const [challanResult, setChallanResult] = useState<any>(null);

  // ABHA Health Card modal states
  const [abhaModalOpen, setAbhaModalOpen] = useState(false);
  const [abhaUid, setAbhaUid] = useState("");
  const [abhaDob, setAbhaDob] = useState("");
  const [abhaLoading, setAbhaLoading] = useState(false);
  const [abhaError, setAbhaError] = useState("");
  const [abhaResult, setAbhaResult] = useState<any>(null);

  // Voter ID Verification modal states
  const [voterVerifyModalOpen, setVoterVerifyModalOpen] = useState(false);
  const [voterVerifyEpic, setVoterVerifyEpic] = useState("");
  const [voterVerifyState, setVoterVerifyState] = useState("");
  const [voterVerifyLoading, setVoterVerifyLoading] = useState(false);
  const [voterVerifyError, setVoterVerifyError] = useState("");
  const [voterVerifyResult, setVoterVerifyResult] = useState<any>(null);

  // Voter Card PDF modal states
  const [voterPdfModalOpen, setVoterPdfModalOpen] = useState(false);
  const [voterPdfEpic, setVoterPdfEpic] = useState("");
  const [voterPdfState, setVoterPdfState] = useState("OD");
  const [voterPdfName, setVoterPdfName] = useState("");
  const [voterPdfLoading, setVoterPdfLoading] = useState(false);
  const [voterPdfError, setVoterPdfError] = useState("");
  const [voterPdfResult, setVoterPdfResult] = useState<any>(null);

  // Voter Mobile Link modal states
  const [voterLinkModalOpen, setVoterLinkModalOpen] = useState(false);
  const [voterLinkEpic, setVoterLinkEpic] = useState("");
  const [voterLinkMobile, setVoterLinkMobile] = useState("");
  const [voterLinkName, setVoterLinkName] = useState("");
  const [voterLinkState, setVoterLinkState] = useState("Odisha");
  const [voterLinkLoading, setVoterLinkLoading] = useState(false);
  const [voterLinkError, setVoterLinkError] = useState("");
  const [voterLinkResult, setVoterLinkResult] = useState<any>(null);

  // Learning Licence (LL) PDF modal states
  const [llModalOpen, setLlModalOpen] = useState(false);
  const [llId, setLlId] = useState("");
  const [llLoading, setLlLoading] = useState(false);
  const [llError, setLlError] = useState("");
  const [llPdfBase64, setLlPdfBase64] = useState<string | null>(null);

  // LL Pass Exam Bot modal states
  const [llPassModalOpen, setLlPassModalOpen] = useState(false);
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

  // LL Pass Application (Manual) modal states
  const [llManualModalOpen, setLlManualModalOpen] = useState(false);
  const [llManualTab, setLlManualTab] = useState<"new_apply" | "forgot_password">("new_apply");
  const [llManualReapplyId, setLlManualReapplyId] = useState("");
  const [llManualReapplyReason, setLlManualReapplyReason] = useState("");
  const [llManualName, setLlManualName] = useState("");
  const [llManualAppNo, setLlManualAppNo] = useState("");
  const [llManualDob, setLlManualDob] = useState("");
  const [llManualPassword, setLlManualPassword] = useState("");
  const [llManualState, setLlManualState] = useState("");
  const [llManualPhotoDataUrl, setLlManualPhotoDataUrl] = useState<string>("");
  const [llManualPhotoName, setLlManualPhotoName] = useState<string>("");
  const [llManualLoading, setLlManualLoading] = useState(false);
  const [llManualError, setLlManualError] = useState("");
  const [llManualSuccessMsg, setLlManualSuccessMsg] = useState("");
  const [llManualRequests, setLlManualRequests] = useState<any[]>([]);
  const [llManualRequestsLoading, setLlManualRequestsLoading] = useState(false);

  // Chassis to RC modal states
  const [chassisModalOpen, setChassisModalOpen] = useState(false);
  const [chassisNo, setChassisNo] = useState("");
  const [chassisLoading, setChassisLoading] = useState(false);
  const [chassisError, setChassisError] = useState("");
  const [chassisResult, setChassisResult] = useState<any>(null);

  // RC to Mobile modal states
  const [rcMobileModalOpen, setRcMobileModalOpen] = useState(false);
  const [rcMobileVehicle, setRcMobileVehicle] = useState("");
  const [rcMobileLoading, setRcMobileLoading] = useState(false);
  const [rcMobileError, setRcMobileError] = useState("");
  const [rcMobileResult, setRcMobileResult] = useState<any>(null);

  // e-Shram Card modal states
  const [eshramModalOpen, setEshramModalOpen] = useState(false);
  const [eshramUid, setEshramUid] = useState("");
  const [eshramDob, setEshramDob] = useState("");
  const [eshramLoading, setEshramLoading] = useState(false);
  const [eshramError, setEshramError] = useState("");
  const [eshramPdfBase64, setEshramPdfBase64] = useState<string | null>(null);

  // Aadhaar PVC Convert modal states
  const [pvcModalOpen, setPvcModalOpen] = useState(false);
  const [pvcBase64, setPvcBase64] = useState<string | null>(null);
  const [pvcFileName, setPvcFileName] = useState("");
  const [pvcPassword, setPvcPassword] = useState("");
  const [pvcCardColor, setPvcCardColor] = useState<"White" | "Yellow">("White");
  const [pvcMobilePrint, setPvcMobilePrint] = useState<"Yes" | "No">("Yes");
  const [pvcLoading, setPvcLoading] = useState(false);
  const [pvcError, setPvcError] = useState("");
  const [pvcResultPdf, setPvcResultPdf] = useState<string | null>(null);

  // AgriStack Farmer modal states
  const [farmerModalOpen, setFarmerModalOpen] = useState(false);
  const [farmerUid, setFarmerUid] = useState("");
  const [farmerState, setFarmerState] = useState("OD");
  const [farmerLoading, setFarmerLoading] = useState(false);
  const [farmerError, setFarmerError] = useState("");
  const [farmerResult, setFarmerResult] = useState<any>(null);

  // Udyog Aadhaar modal states
  const [udyamModalOpen, setUdyamModalOpen] = useState(false);
  const [udyamUan, setUdyamUan] = useState("");
  const [udyamLoading, setUdyamLoading] = useState(false);
  const [udyamError, setUdyamError] = useState("");
  const [udyamResult, setUdyamResult] = useState<any>(null);

  // NPCI Status modal states
  const [npciModalOpen, setNpciModalOpen] = useState(false);
  const [npciAadhaar, setNpciAadhaar] = useState("");
  const [npciLoading, setNpciLoading] = useState(false);
  const [npciError, setNpciError] = useState("");
  const [npciResult, setNpciResult] = useState<any>(null);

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

  // Voter Manual PDF Instant modal states
  const [voterManualModalOpen, setVoterManualModalOpen] = useState(false);
  const [voterManualEpic, setVoterManualEpic] = useState("");
  const [voterManualName, setVoterManualName] = useState("");
  const [voterManualGender, setVoterManualGender] = useState("MALE");
  const [voterManualFatherName, setVoterManualFatherName] = useState("");
  const [voterManualFatherType, setVoterManualFatherType] = useState("Father");
  const [voterManualAge, setVoterManualAge] = useState("");
  const [voterManualDistrict, setVoterManualDistrict] = useState("");
  const [voterManualTahshil, setVoterManualTahshil] = useState("");
  const [voterManualAssembly, setVoterManualAssembly] = useState("");
  const [voterManualPartNo, setVoterManualPartNo] = useState("");
  const [voterManualPartName, setVoterManualPartName] = useState("");
  const [voterManualAddress, setVoterManualAddress] = useState("");
  const [voterManualLanguage, setVoterManualLanguage] = useState("HI");
  const [voterManualNameLocal, setVoterManualNameLocal] = useState("");
  const [voterManualAddressLocal, setVoterManualAddressLocal] = useState("");
  const [voterManualPhotoBase64, setVoterManualPhotoBase64] = useState("");
  const [voterManualLoading, setVoterManualLoading] = useState(false);
  const [voterManualError, setVoterManualError] = useState("");
  const [voterManualResult, setVoterManualResult] = useState<any>(null);

  // Aadhaar Manual Print (v2) modal states
  const [aadhaarManualModalOpen, setAadhaarManualModalOpen] = useState(false);
  const [aadhaarManualNo, setAadhaarManualNo] = useState("");
  const [aadhaarManualName, setAadhaarManualName] = useState("");
  const [aadhaarManualFatherName, setAadhaarManualFatherName] = useState("");
  const [aadhaarManualDob, setAadhaarManualDob] = useState("");
  const [aadhaarManualGender, setAadhaarManualGender] = useState("Male");
  const [aadhaarManualHouseno, setAadhaarManualHouseno] = useState("");
  const [aadhaarManualStreet, setAadhaarManualStreet] = useState("");
  const [aadhaarManualVtc, setAadhaarManualVtc] = useState("");
  const [aadhaarManualCity, setAadhaarManualCity] = useState("");
  const [aadhaarManualState, setAadhaarManualState] = useState("");
  const [aadhaarManualPincode, setAadhaarManualPincode] = useState("");
  const [aadhaarManualLanguage, setAadhaarManualLanguage] = useState("HI");
  const [aadhaarManualNameLocal, setAadhaarManualNameLocal] = useState("");
  const [aadhaarManualAddressLocal, setAadhaarManualAddressLocal] = useState("");
  const [aadhaarManualPhotoBase64, setAadhaarManualPhotoBase64] = useState("");
  const [aadhaarManualLoading, setAadhaarManualLoading] = useState(false);
  const [aadhaarManualError, setAadhaarManualError] = useState("");
  const [aadhaarManualResult, setAadhaarManualResult] = useState<any>(null);

  // PAN Card Manual Print (v2) modal states
  const [panPrintModalOpen, setPanPrintModalOpen] = useState(false);
  const [panPrintPanNo, setPanPrintPanNo] = useState("");
  const [panPrintName, setPanPrintName] = useState("");
  const [panPrintFatherName, setPanPrintFatherName] = useState("");
  const [panPrintDob, setPanPrintDob] = useState("");
  const [panPrintGender, setPanPrintGender] = useState("Male");
  const [panPrintType, setPanPrintType] = useState("UTI-NONMINOR");
  const [panPrintPhotoBase64, setPanPrintPhotoBase64] = useState("");
  const [panPrintSigBase64, setPanPrintSigBase64] = useState("");
  const [panPrintLoading, setPanPrintLoading] = useState(false);
  const [panPrintError, setPanPrintError] = useState("");
  const [panPrintResult, setPanPrintResult] = useState<any>(null);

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
    if (Number(wallet?.balance || 0) < dynamic.price) {
      setRcError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${Number(wallet?.balance || 0).toFixed(2)}`);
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
        updateBalance(res.balance);
      } else {
        refreshWallet();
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
    if (Number(wallet?.balance || 0) < dynamic.price) {
      setDlError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${Number(wallet?.balance || 0).toFixed(2)}`);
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
        updateBalance(res.balance);
      } else {
        refreshWallet();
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
    if (Number(wallet?.balance || 0) < dynamic.price) {
      setRationError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${Number(wallet?.balance || 0).toFixed(2)}`);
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
        updateBalance(res.balance);
      } else {
        refreshWallet();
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
    if (Number(wallet?.balance || 0) < dynamic.price) {
      setChallanError(
        `Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${Number(wallet?.balance || 0).toFixed(2)}`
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
        updateBalance(res.balance);
      } else {
        refreshWallet();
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
    if (Number(wallet?.balance || 0) < dynamic.price) {
      setAbhaError(
        `Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${Number(wallet?.balance || 0).toFixed(2)}`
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
        updateBalance(res.balance);
      } else {
        refreshWallet();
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

  const handleVoterVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEpic = voterVerifyEpic.trim().toUpperCase().replace(/\s+/g, "");
    if (!cleanEpic) {
      setVoterVerifyError("Please enter Voter ID / EPIC number");
      return;
    }
    const dynamic = getDynamicService("SVC-VOTER-VERIFY", 10);
    if (dynamic.status === "disabled") {
      setVoterVerifyError("This service is temporarily disabled by admin.");
      return;
    }
    if (Number(wallet?.balance || 0) < dynamic.price) {
      setVoterVerifyError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${Number(wallet?.balance || 0).toFixed(2)}`);
      return;
    }

    setVoterVerifyLoading(true);
    setVoterVerifyError("");
    try {
      const res = await api<any>("/apinice/voter-verify", {
        method: "POST",
        body: JSON.stringify({ epic: cleanEpic, stateId: voterVerifyState }),
      });
      if (res.balance !== undefined) {
        updateBalance(res.balance);
      } else {
        refreshWallet();
      }
      if (res.data) {
        setVoterVerifyResult(res.data);
      } else {
        setVoterVerifyError("No voter record returned for this EPIC number.");
      }
    } catch (err: any) {
      setVoterVerifyError(err.message || "Failed to verify Voter ID");
    } finally {
      setVoterVerifyLoading(false);
    }
  };

  const printVoterSlip = (voter: any) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Voter Verification Slip - ${voter.epic_number || "EPIC"}</title>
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
            <h3 style="margin:8px 0 0;color:#4f46e5;">Voter Electoral Search & Verification Slip</h3>
          </div>
          <div class="meta">
            <div><strong>EPIC No:</strong> ${escapeHtml(voter.epic_number || "N/A")}</div>
            <div><strong>Verified On:</strong> ${escapeHtml(new Date().toLocaleString("en-IN"))}</div>
          </div>
          <table class="table">
            <tr><td class="label">Citizen Full Name</td><td><strong>${escapeHtml(voter.full_name || "N/A")}</strong> ${voter.full_name_l1 ? "(" + escapeHtml(voter.full_name_l1) + ")" : ""}</td></tr>
            <tr><td class="label">Relative Name & Type</td><td>${escapeHtml(voter.relation_name || "N/A")} (${escapeHtml(voter.relation_type || "Father / Spouse")})</td></tr>
            <tr><td class="label">Age & Gender</td><td>${escapeHtml(voter.age || "N/A")} Years · ${escapeHtml(voter.gender || "N/A")}</td></tr>
            <tr><td class="label">Assembly Constituency</td><td>${escapeHtml(voter.assembly || "N/A")}</td></tr>
            <tr><td class="label">Parliamentary Constituency</td><td>${escapeHtml(voter.parliament || "N/A")}</td></tr>
            <tr><td class="label">District & State</td><td>${escapeHtml(voter.district || "N/A")}, ${escapeHtml(voter.state || "N/A")}</td></tr>
            <tr><td class="label">Polling Station / Booth</td><td>${escapeHtml(voter.polling_station || "N/A")}</td></tr>
            <tr><td class="label">Part No & Serial No</td><td>Part ${escapeHtml(voter.part_number || "N/A")} · Serial ${escapeHtml(voter.serial_number || "N/A")}</td></tr>
          </table>
          <div class="footer">
            This is a computerized electronic voter verification enquiry receipt issued by LD Service Zone.<br/>
            Data verified from National Election Commission electoral registry.
          </div>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleVoterPdfSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEpic = voterPdfEpic.trim().toUpperCase().replace(/\s+/g, "");
    if (!cleanEpic) {
      setVoterPdfError("Please enter Voter ID / EPIC number");
      return;
    }
    if (!voterPdfState) {
      setVoterPdfError("Please select state");
      return;
    }
    const dynamic = getDynamicService("SVC-VOTER-PDF", 55);
    if (dynamic.status === "disabled") {
      setVoterPdfError("This service is temporarily disabled by admin.");
      return;
    }
    if (Number(wallet?.balance || 0) < dynamic.price) {
      setVoterPdfError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${Number(wallet?.balance || 0).toFixed(2)}`);
      return;
    }

    setVoterPdfLoading(true);
    setVoterPdfError("");
    try {
      const res = await api<any>("/apinice/voter-pdf", {
        method: "POST",
        body: JSON.stringify({ epicNumber: cleanEpic, state: voterPdfState, name: voterPdfName }),
      });
      if (res.balance !== undefined) {
        updateBalance(res.balance);
      } else {
        refreshWallet();
      }
      setVoterPdfResult(res);
    } catch (err: any) {
      setVoterPdfError(err.message || "Failed to download Voter Card PDF");
    } finally {
      setVoterPdfLoading(false);
    }
  };

  const handleVoterLinkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEpic = voterLinkEpic.trim().toUpperCase().replace(/\s+/g, "");
    const cleanMobile = voterLinkMobile.trim().replace(/\D/g, "");
    const cleanName = voterLinkName.trim();
    const cleanState = voterLinkState.trim() || "Odisha";
    if (!cleanEpic) {
      setVoterLinkError("Please enter Voter ID / EPIC number");
      return;
    }
    if (!cleanMobile || cleanMobile.length !== 10) {
      setVoterLinkError("Please enter a valid 10-digit mobile number");
      return;
    }
    const dynamic = getDynamicService("SVC-VOTER-MOBILE-LINK", 25);
    if (dynamic.status === "disabled") {
      setVoterLinkError("This service is temporarily disabled by admin.");
      return;
    }
    if (Number(wallet?.balance || 0) < dynamic.price) {
      setVoterLinkError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${Number(wallet?.balance || 0).toFixed(2)}`);
      return;
    }

    setVoterLinkLoading(true);
    setVoterLinkError("");
    try {
      const res = await api<any>("/apinice/voter-mobile-link", {
        method: "POST",
        body: JSON.stringify({
          epic: cleanEpic,
          mobile: cleanMobile,
          name: cleanName || "Citizen Applicant",
          state: cleanState,
        }),
      });
      if (res.balance !== undefined) {
        updateBalance(res.balance);
      } else {
        refreshWallet();
      }
      setVoterLinkResult(res);
    } catch (err: any) {
      setVoterLinkError(err.message || "Failed to link Voter Mobile number");
    } finally {
      setVoterLinkLoading(false);
    }
  };

  const printVoterLinkSlip = (result: any) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Voter Mobile Link Acknowledgment - ${result.refId || result.transactionId}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 24px; color: #0f172a; max-width: 600px; margin: auto; }
            .header { text-align: center; border-bottom: 2px solid #1e293b; padding-bottom: 12px; margin-bottom: 16px; }
            .meta { display: flex; justify-content: space-between; margin-bottom: 16px; font-size: 13px; }
            .box { background: #fdf2f8; border: 1px solid #fbcfe8; padding: 16px; border-radius: 8px; margin-bottom: 16px; color: #831843; }
            .table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
            .table td { padding: 8px 12px; border: 1px solid #e2e8f0; font-size: 13px; }
            .table td.label { font-weight: bold; background: #f8fafc; width: 40%; color: #475569; }
            .footer { text-align: center; font-size: 11px; color: #64748b; margin-top: 24px; border-top: 1px dashed #cbd5e1; padding-top: 12px; }
            @media print { body { padding: 0; } }
          </style>
        </head>
        <body>
          <div class="header">
            <h2 style="margin:0;color:#1e293b;letter-spacing:0.5px;">LD SERVICE ZONE</h2>
            <p style="margin:4px 0 0;font-size:12px;color:#64748b;">Official E-Governance & Digital Citizen Services Center</p>
            <h3 style="margin:8px 0 0;color:#db2777;">Voter Mobile Link Submission Receipt</h3>
          </div>
          <div class="box">
            <strong>Status: Processing / Successfully Submitted</strong><br/>
            Your mobile number linking request is submitted and will reflect in electoral record within 5-15 minutes.
          </div>
          <table class="table">
            <tr><td class="label">Reference ID</td><td><strong>${result.refId || result.transactionId || "N/A"}</strong></td></tr>
            <tr><td class="label">Application / Request ID</td><td>${result.requestId || result.applicationNo || "N/A"}</td></tr>
            <tr><td class="label">Citizen Name</td><td>${voterLinkName || "Citizen Applicant"}</td></tr>
            <tr><td class="label">State</td><td>${voterLinkState || "Odisha"}</td></tr>
            <tr><td class="label">EPIC / Voter ID Number</td><td><strong>${voterLinkEpic}</strong></td></tr>
            <tr><td class="label">Linked Mobile Number</td><td>${voterLinkMobile}</td></tr>
            <tr><td class="label">Date & Time</td><td>${new Date().toLocaleString("en-IN")}</td></tr>
          </table>
          <div class="footer">
            Computerized acknowledgment issued by LD Service Zone. Please keep this receipt for future reference.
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
    if (Number(wallet?.balance || 0) < dynamic.price) {
      setLlError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${Number(wallet?.balance || 0).toFixed(2)}`);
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
        updateBalance(res.balance);
      } else {
        refreshWallet();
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
    const effectivePrice = llPassType === "resend" ? getDynamicService("SVC-LL-PASS-BOT-RESEND", 5).price : dynamic.price;
    if (Number(wallet?.balance || 0) < effectivePrice) {
      setLlPassError(`Insufficient wallet balance. Required: ₹${effectivePrice.toFixed(2)}, Current: ₹${Number(wallet?.balance || 0).toFixed(2)}`);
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
        updateBalance(res.balance);
      } else {
        refreshWallet();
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
        updateBalance(res.balance);
      }
      if (res.refunded && res.refundedAmount > 0) {
        setLlPassSuccessMsg(`Task #${requestId} failed — ₹${Number(res.refundedAmount).toFixed(2)} auto-refunded to your wallet.`);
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

  const INDIAN_STATES_UT = [
    "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat",
    "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh",
    "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab",
    "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh",
    "Uttarakhand", "West Bengal", "Andaman and Nicobar Islands", "Chandigarh", "Delhi",
    "Jammu and Kashmir", "Ladakh", "Puducherry",
  ];

  const loadLlManualRequests = async () => {
    setLlManualRequestsLoading(true);
    try {
      const res = await api<any>("/ll-manual/requests");
      if (Array.isArray(res?.requests)) {
        setLlManualRequests(res.requests);
      }
    } catch {
      // Ignore silent fetch error
    } finally {
      setLlManualRequestsLoading(false);
    }
  };

  const handleLlManualPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setLlManualPhotoDataUrl("");
      setLlManualPhotoName("");
      return;
    }
    if (file.size > 2 * 1024 * 1024 || !/^image\/(jpeg|png)$/.test(file.type)) {
      setLlManualError("Photo must be a JPG or PNG image under 2 MB.");
      e.target.value = "";
      setLlManualPhotoDataUrl("");
      setLlManualPhotoName("");
      return;
    }
    setLlManualError("");
    setLlManualPhotoName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      setLlManualPhotoDataUrl(String(reader.result || ""));
    };
    reader.readAsDataURL(file);
  };

  const handleLlManualReapplyStart = (reqItem: any) => {
    setLlManualTab("new_apply");
    setLlManualReapplyId(reqItem.id);
    setLlManualReapplyReason(reqItem.remarks || "Please verify and re-submit details.");
    setLlManualName(reqItem.name || "");
    setLlManualAppNo(reqItem.applicationNumber || "");
    setLlManualDob(reqItem.dob || "");
    setLlManualPassword(reqItem.password || "");
    setLlManualState(reqItem.state || "");
    setLlManualPhotoDataUrl("");
    setLlManualPhotoName("");
    setLlManualError("");
    setLlManualSuccessMsg("");
  };

  const resetLlManualForm = () => {
    setLlManualReapplyId("");
    setLlManualReapplyReason("");
    setLlManualName("");
    setLlManualAppNo("");
    setLlManualDob("");
    setLlManualPassword("");
    setLlManualState("");
    setLlManualPhotoDataUrl("");
    setLlManualPhotoName("");
  };

  const handleLlManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanAppNo = llManualAppNo.trim().toUpperCase().replace(/\s+/g, "");
    if (!cleanAppNo) {
      setLlManualError("Please enter Application Number.");
      return;
    }
    if (!llManualDob.trim()) {
      setLlManualError("Please enter Date of Birth.");
      return;
    }
    if (llManualTab === "new_apply") {
      if (!llManualName.trim()) {
        setLlManualError("Please enter Applicant Name.");
        return;
      }
      if (!llManualPassword.trim()) {
        setLlManualError("Please enter Sarathi / Portal Password.");
        return;
      }
      if (!llManualState.trim()) {
        setLlManualError("Please select State.");
        return;
      }
    }

    const dynamic = getDynamicService("SVC-LL-PASS-MANUAL", 100);
    if (dynamic.status === "disabled") {
      setLlManualError("LL Pass Application (Manual) is temporarily disabled by admin.");
      return;
    }
    const effectivePrice = llManualReapplyId
      ? 0
      : llManualTab === "forgot_password"
        ? getDynamicService("SVC-LL-PASS-FORGOT", 10).price
        : dynamic.price;

    if (effectivePrice > 0 && Number(wallet?.balance || 0) < effectivePrice) {
      setLlManualError(`Insufficient wallet balance. Required: ₹${effectivePrice.toFixed(2)}, Current: ₹${Number(wallet?.balance || 0).toFixed(2)}`);
      return;
    }

    setLlManualLoading(true);
    setLlManualError("");
    setLlManualSuccessMsg("");
    try {
      const res = await api<any>("/ll-manual/requests", {
        method: "POST",
        body: JSON.stringify({
          requestType: llManualTab,
          reapplyId: llManualReapplyId || undefined,
          name: llManualName.trim(),
          applicationNumber: cleanAppNo,
          dob: llManualDob.trim(),
          password: llManualPassword.trim(),
          state: llManualState.trim(),
          photoDataUrl: llManualPhotoDataUrl || undefined,
          photoName: llManualPhotoName || undefined,
        }),
      });
      if (res.balance !== undefined) {
        updateBalance(res.balance);
      } else if (!llManualReapplyId) {
        refreshWallet();
      }
      setLlManualSuccessMsg(res.message || "Request submitted successfully.");
      if (res.request) {
        setLlManualRequests((prev) => [res.request, ...prev.filter((r) => r.id !== res.request.id)]);
      } else {
        loadLlManualRequests();
      }
      resetLlManualForm();
    } catch (err: any) {
      setLlManualError(err.message || "Failed to submit LL Pass Application");
    } finally {
      setLlManualLoading(false);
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
    if (Number(wallet?.balance || 0) < dynamic.price) {
      setChassisError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${Number(wallet?.balance || 0).toFixed(2)}`);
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
        updateBalance(res.balance);
      } else {
        refreshWallet();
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
    if (Number(wallet?.balance || 0) < dynamic.price) {
      setRcMobileError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${Number(wallet?.balance || 0).toFixed(2)}`);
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
        updateBalance(res.balance);
      } else {
        refreshWallet();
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
    if (Number(wallet?.balance || 0) < dynamic.price) {
      setEshramError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${Number(wallet?.balance || 0).toFixed(2)}`);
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
        updateBalance(res.balance);
      } else {
        refreshWallet();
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
    if (Number(wallet?.balance || 0) < dynamic.price) {
      setPvcError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${Number(wallet?.balance || 0).toFixed(2)}`);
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
        updateBalance(res.balance);
      } else {
        refreshWallet();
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
    if (Number(wallet?.balance || 0) < dynamic.price) {
      setFarmerError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${Number(wallet?.balance || 0).toFixed(2)}`);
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
        updateBalance(res.balance);
      } else {
        refreshWallet();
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
    if (Number(wallet?.balance || 0) < dynamic.price) {
      setUdyamError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${Number(wallet?.balance || 0).toFixed(2)}`);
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
        updateBalance(res.balance);
      } else {
        refreshWallet();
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
    if (Number(wallet?.balance || 0) < dynamic.price) {
      setNpciError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${Number(wallet?.balance || 0).toFixed(2)}`);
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
        updateBalance(res.balance);
      } else {
        refreshWallet();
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


  const handleVoterManualPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setVoterManualError("Photo size must be less than 2MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setVoterManualPhotoBase64(reader.result as string);
      setVoterManualError("");
    };
    reader.readAsDataURL(file);
  };

  const handleVoterManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEpic = voterManualEpic.trim().toUpperCase().replace(/\s+/g, "");
    if (!cleanEpic) {
      setVoterManualError("Please enter valid Voter EPIC number (e.g. ABC1234567)");
      return;
    }
    if (!voterManualName.trim()) {
      setVoterManualError("Please enter full name in English");
      return;
    }
    if (!voterManualFatherName.trim()) {
      setVoterManualError("Please enter father/husband name in English");
      return;
    }
    if (!voterManualTahshil.trim()) {
      setVoterManualError("Please enter Tahshil / Block name");
      return;
    }
    if (!voterManualAddress.trim()) {
      setVoterManualError("Please enter full address in English");
      return;
    }
    if (!voterManualPhotoBase64) {
      setVoterManualError("Please upload applicant photo (JPEG/PNG)");
      return;
    }

    const dynamic = getDynamicService("SVC-VOTER-MANUAL-PDF", 25);
    if (dynamic.status === "disabled") {
      setVoterManualError("This service is temporarily disabled by admin.");
      return;
    }
    if (Number(wallet?.balance || 0) < dynamic.price) {
      setVoterManualError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${Number(wallet?.balance || 0).toFixed(2)}`);
      return;
    }

    setVoterManualLoading(true);
    setVoterManualError("");
    try {
      const res = await api<any>("/apinice/voter-manual-pdf", {
        method: "POST",
        body: JSON.stringify({
          epic_no: cleanEpic,
          name: voterManualName.trim().toUpperCase(),
          gender: voterManualGender,
          father_name: voterManualFatherName.trim(),
          father_type: voterManualFatherType,
          age: voterManualAge.trim(),
          district: voterManualDistrict.trim(),
          tahshil: voterManualTahshil.trim(),
          assembly_no_name: voterManualAssembly.trim(),
          part_no: voterManualPartNo.trim(),
          part_name: voterManualPartName.trim(),
          address: voterManualAddress.trim(),
          language: voterManualLanguage,
          name_local: voterManualNameLocal.trim(),
          address_local: voterManualAddressLocal.trim(),
          photoBase64: voterManualPhotoBase64,
        }),
      });
      if (res.balance !== undefined) {
        updateBalance(res.balance);
      } else {
        refreshWallet();
      }
      if (res.pdfUrl || res.pdfBase64 || res.data) {
        setVoterManualResult(res);
      } else {
        setVoterManualError("No PDF generated for this request. Please try again.");
      }
    } catch (err: any) {
      setVoterManualError(err.message || "Failed to generate Voter ID manual card PDF");
    } finally {
      setVoterManualLoading(false);
    }
  };

  const printVoterManualSlip = (res: any) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      alert("Please allow popups to print receipt slip");
      return;
    }
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Voter Card Manual Print Receipt - ${res.epicNo || voterManualEpic}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 24px; color: #1e293b; }
            .header { text-align: center; border-bottom: 2px solid #7c3aed; padding-bottom: 12px; margin-bottom: 16px; }
            .meta { display: flex; justify-content: space-between; font-size: 12px; color: #64748b; margin-bottom: 16px; }
            .table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
            .table td { padding: 8px 12px; border: 1px solid #e2e8f0; font-size: 13px; }
            .table td.label { font-weight: bold; background: #f5f3ff; width: 40%; color: #6d28d9; }
            .footer { text-align: center; font-size: 11px; color: #64748b; margin-top: 24px; border-top: 1px dashed #cbd5e1; padding-top: 12px; }
            @media print { body { padding: 0; } }
          </style>
        </head>
        <body>
          <div class="header">
            <h2 style="margin:0;color:#6d28d9;letter-spacing:0.5px;">LD SERVICE ZONE</h2>
            <p style="margin:4px 0 0;font-size:12px;color:#64748b;">Official E-Governance & Digital Citizen Services Center</p>
            <h3 style="margin:8px 0 0;color:#7c3aed;">Digital Voter ID Card Manual PDF Receipt</h3>
          </div>
          <div class="meta">
            <div><strong>EPIC Number:</strong> <span style="font-weight:bold;font-size:14px;font-family:monospace;color:#7c3aed;">${res.epicNo || voterManualEpic}</span></div>
            <div><strong>Date:</strong> ${new Date().toLocaleString("en-IN")}</div>
          </div>
          <table class="table">
            <tr><td class="label">EPIC / Voter ID Number</td><td><strong style="font-size:15px;color:#7c3aed;font-family:monospace;">${res.epicNo || voterManualEpic}</strong></td></tr>
            <tr><td class="label">Voter Full Name</td><td><strong style="font-size:14px;color:#0f172a;">${res.name || voterManualName}</strong></td></tr>
            <tr><td class="label">Father / Husband Name</td><td><strong>${voterManualFatherName} (${voterManualFatherType})</strong></td></tr>
            <tr><td class="label">Gender / Language</td><td>${voterManualGender} | ${voterManualLanguage}</td></tr>
            <tr><td class="label">Tahshil / District</td><td>${voterManualTahshil}${voterManualDistrict ? ", " + voterManualDistrict : ""}</td></tr>
            <tr><td class="label">Full Address</td><td>${voterManualAddress}</td></tr>
            <tr><td class="label">Print Generation Status</td><td><strong style="color:#16a34a;">INSTANT PDF GENERATED ✓</strong></td></tr>
            <tr><td class="label">Transaction Reference</td><td>${res.ledgerId || res.transactionId || "N/A"}</td></tr>
          </table>
          <div class="footer">
            Official Voter ID Card custom PDF generation receipt issued by LD Service Zone via Election Commission formatted templates.<br/>
            Valid for citizen identity verification, address documentation, and proof of submission.
          </div>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleAadhaarManualPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setAadhaarManualError("Photo size must be less than 2MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setAadhaarManualPhotoBase64(reader.result as string);
      setAadhaarManualError("");
    };
    reader.readAsDataURL(file);
  };

  const handleAadhaarManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanAadhaar = aadhaarManualNo.trim().replace(/\D/g, "");
    if (!cleanAadhaar || cleanAadhaar.length !== 12) {
      setAadhaarManualError("Please enter valid 12-digit Aadhaar number");
      return;
    }
    if (!aadhaarManualName.trim()) {
      setAadhaarManualError("Please enter citizen full name in English");
      return;
    }
    if (!aadhaarManualFatherName.trim()) {
      setAadhaarManualError("Please enter father/guardian name in English");
      return;
    }
    if (!aadhaarManualDob.trim()) {
      setAadhaarManualError("Please select date of birth");
      return;
    }
    if (!aadhaarManualHouseno.trim()) {
      setAadhaarManualError("Please enter house/building number");
      return;
    }
    if (!aadhaarManualStreet.trim()) {
      setAadhaarManualError("Please enter street/locality");
      return;
    }
    if (!aadhaarManualVtc.trim()) {
      setAadhaarManualError("Please enter Village/Town & Post Office");
      return;
    }
    if (!aadhaarManualCity.trim()) {
      setAadhaarManualError("Please enter city/district");
      return;
    }
    if (!aadhaarManualState.trim()) {
      setAadhaarManualError("Please enter state name");
      return;
    }
    if (!aadhaarManualPincode.trim() || aadhaarManualPincode.trim().length !== 6) {
      setAadhaarManualError("Please enter valid 6-digit PIN code");
      return;
    }
    if (!aadhaarManualNameLocal.trim()) {
      setAadhaarManualError("Please enter name in local regional script");
      return;
    }
    if (!aadhaarManualAddressLocal.trim()) {
      setAadhaarManualError("Please enter full address in local regional script");
      return;
    }
    if (!aadhaarManualPhotoBase64) {
      setAadhaarManualError("Please upload applicant photo (JPEG/PNG)");
      return;
    }

    const dynamic = getDynamicService("SVC-AADHAAR-MANUAL", 25);
    if (dynamic.status === "disabled") {
      setAadhaarManualError("This service is temporarily disabled by admin.");
      return;
    }
    if (Number(wallet?.balance || 0) < dynamic.price) {
      setAadhaarManualError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${Number(wallet?.balance || 0).toFixed(2)}`);
      return;
    }

    setAadhaarManualLoading(true);
    setAadhaarManualError("");
    try {
      const res = await api<any>("/apinice/aadhar-manual", {
        method: "POST",
        body: JSON.stringify({
          aadharno: cleanAadhaar,
          name: aadhaarManualName.trim(),
          fathername: aadhaarManualFatherName.trim(),
          dobadhar: aadhaarManualDob.trim(),
          gender: aadhaarManualGender,
          houseno: aadhaarManualHouseno.trim(),
          streetlocality: aadhaarManualStreet.trim(),
          vtcandpost: aadhaarManualVtc.trim(),
          city: aadhaarManualCity.trim(),
          state: aadhaarManualState.trim(),
          pincode: aadhaarManualPincode.trim(),
          language: aadhaarManualLanguage,
          namelocal: aadhaarManualNameLocal.trim(),
          addresslocal: aadhaarManualAddressLocal.trim(),
          photoBase64: aadhaarManualPhotoBase64,
        }),
      });
      if (res.balance !== undefined) {
        updateBalance(res.balance);
      } else {
        refreshWallet();
      }
      if (res.pdfUrl || res.pdfBase64 || res.data) {
        setAadhaarManualResult(res);
      } else {
        setAadhaarManualError("No PDF generated for this request. Please try again.");
      }
    } catch (err: any) {
      setAadhaarManualError(err.message || "Failed to generate Aadhaar card manual print PDF");
    } finally {
      setAadhaarManualLoading(false);
    }
  };

  const printAadhaarManualSlip = (res: any) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      alert("Please allow popups to print receipt slip");
      return;
    }
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Aadhaar Manual Print Receipt - ${aadhaarManualNo}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 24px; color: #1e293b; }
            .header { text-align: center; border-bottom: 2px solid #059669; padding-bottom: 12px; margin-bottom: 16px; }
            .meta { display: flex; justify-content: space-between; font-size: 12px; color: #64748b; margin-bottom: 16px; }
            .table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
            .table td { padding: 8px 12px; border: 1px solid #e2e8f0; font-size: 13px; }
            .table td.label { font-weight: bold; background: #ecfdf5; width: 40%; color: #065f46; }
            .footer { text-align: center; font-size: 11px; color: #64748b; margin-top: 24px; border-top: 1px dashed #cbd5e1; padding-top: 12px; }
            @media print { body { padding: 0; } }
          </style>
        </head>
        <body>
          <div class="header">
            <h2 style="margin:0;color:#065f46;letter-spacing:0.5px;">LD SERVICE ZONE</h2>
            <p style="margin:4px 0 0;font-size:12px;color:#64748b;">Official E-Governance & Digital Citizen Services Center</p>
            <h3 style="margin:8px 0 0;color:#059669;">Digital Aadhaar Card Manual Print PDF Receipt</h3>
          </div>
          <div class="meta">
            <div><strong>Aadhaar Number:</strong> <span style="font-weight:bold;font-size:14px;font-family:monospace;color:#059669;">XXXX-XXXX-${aadhaarManualNo.slice(-4)}</span></div>
            <div><strong>Date:</strong> ${new Date().toLocaleString("en-IN")}</div>
          </div>
          <table class="table">
            <tr><td class="label">Aadhaar Card Number</td><td><strong style="font-size:15px;color:#059669;font-family:monospace;">XXXX-XXXX-${aadhaarManualNo.slice(-4)}</strong></td></tr>
            <tr><td class="label">Resident Full Name</td><td><strong style="font-size:14px;color:#0f172a;">${aadhaarManualName} (${aadhaarManualNameLocal})</strong></td></tr>
            <tr><td class="label">Father / Guardian Name</td><td><strong>${aadhaarManualFatherName}</strong></td></tr>
            <tr><td class="label">DOB / Gender</td><td>${aadhaarManualDob} | ${aadhaarManualGender}</td></tr>
            <tr><td class="label">Regional Script / Language</td><td>${aadhaarManualLanguage}</td></tr>
            <tr><td class="label">Registered Address</td><td>${aadhaarManualHouseno}, ${aadhaarManualStreet}, ${aadhaarManualVtc}, ${aadhaarManualCity}, ${aadhaarManualState} - ${aadhaarManualPincode}</td></tr>
            <tr><td class="label">Print Generation Status</td><td><strong style="color:#16a34a;">OFFICIAL PRINT PDF READY ✓</strong></td></tr>
            <tr><td class="label">Transaction Reference</td><td>${res.ledgerId || res.transactionId || "N/A"}</td></tr>
          </table>
          <div class="footer">
            Official Aadhaar Card custom layout generation receipt issued by LD Service Zone.<br/>
            Valid for citizen identity verification, address documentation, and proof of submission.
          </div>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handlePanPrintPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setPanPrintError("Photo size must be less than 2MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setPanPrintPhotoBase64(reader.result as string);
      setPanPrintError("");
    };
    reader.readAsDataURL(file);
  };

  const handlePanPrintSigUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setPanPrintError("Signature size must be less than 2MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setPanPrintSigBase64(reader.result as string);
      setPanPrintError("");
    };
    reader.readAsDataURL(file);
  };

  const handlePanPrintSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPan = panPrintPanNo.trim().toUpperCase().replace(/\s+/g, "");
    if (!cleanPan || !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(cleanPan)) {
      setPanPrintError("Please enter valid 10-character PAN number (e.g. ABCDE1234F)");
      return;
    }
    if (!panPrintName.trim()) {
      setPanPrintError("Please enter full name as printed on PAN");
      return;
    }
    if (!panPrintFatherName.trim()) {
      setPanPrintError("Please enter father's name as printed on PAN");
      return;
    }
    if (!panPrintDob.trim()) {
      setPanPrintError("Please select date of birth");
      return;
    }
    if (!panPrintPhotoBase64) {
      setPanPrintError("Please upload applicant photo");
      return;
    }
    const isMinor = panPrintType.includes("MINOR") && !panPrintType.includes("NONMINOR");
    if (!isMinor && !panPrintSigBase64) {
      setPanPrintError("Please upload applicant signature for adult / NONMINOR card");
      return;
    }

    const dynamic = getDynamicService("SVC-PAN-PRINT-V2", 25);
    if (dynamic.status === "disabled") {
      setPanPrintError("This service is temporarily disabled by admin.");
      return;
    }
    if (Number(wallet?.balance || 0) < dynamic.price) {
      setPanPrintError(`Insufficient wallet balance. Required: ₹${dynamic.price.toFixed(2)}, Current: ₹${Number(wallet?.balance || 0).toFixed(2)}`);
      return;
    }

    setPanPrintLoading(true);
    setPanPrintError("");
    try {
      const res = await api<any>("/apinice/pan-print-v2", {
        method: "POST",
        body: JSON.stringify({
          pan: cleanPan,
          name: panPrintName.trim().toUpperCase(),
          father_name: panPrintFatherName.trim().toUpperCase(),
          dob: panPrintDob.trim(),
          gender: panPrintGender,
          pan_type: panPrintType,
          photoBase64: panPrintPhotoBase64,
          signatureBase64: panPrintSigBase64,
        }),
      });
      if (res.balance !== undefined) {
        updateBalance(res.balance);
      } else {
        refreshWallet();
      }
      if (res.pdfUrl || res.pdfBase64 || res.data) {
        setPanPrintResult(res);
      } else {
        setPanPrintError("No PDF generated for this request. Please try again.");
      }
    } catch (err: any) {
      setPanPrintError(err.message || "Failed to generate PAN card high-res print");
    } finally {
      setPanPrintLoading(false);
    }
  };

  const printPanPrintSlip = (res: any) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      alert("Please allow popups to print receipt slip");
      return;
    }
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>PAN Card Print Receipt - ${panPrintPanNo}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 24px; color: #1e293b; }
            .header { text-align: center; border-bottom: 2px solid #4338ca; padding-bottom: 12px; margin-bottom: 16px; }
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
            <h3 style="margin:8px 0 0;color:#4338ca;">High-Resolution PAN Card Manual Print Receipt</h3>
          </div>
          <div class="meta">
            <div><strong>PAN Number:</strong> <span style="font-weight:bold;font-size:14px;font-family:monospace;color:#4338ca;">${res.panNumber || panPrintPanNo}</span></div>
            <div><strong>Date:</strong> ${new Date().toLocaleString("en-IN")}</div>
          </div>
          <table class="table">
            <tr><td class="label">Permanent Account Number (PAN)</td><td><strong style="font-size:15px;color:#4338ca;font-family:monospace;">${res.panNumber || panPrintPanNo}</strong></td></tr>
            <tr><td class="label">Cardholder Full Name</td><td><strong style="font-size:14px;color:#0f172a;">${panPrintName}</strong></td></tr>
            <tr><td class="label">Father's Name</td><td><strong>${panPrintFatherName}</strong></td></tr>
            <tr><td class="label">DOB / Gender</td><td>${panPrintDob} | ${panPrintGender}</td></tr>
            <tr><td class="label">Print Template / Type</td><td>${panPrintType}</td></tr>
            <tr><td class="label">Print Status</td><td><strong style="color:#16a34a;">HIGH-RES PDF GENERATED ✓</strong></td></tr>
            <tr><td class="label">Transaction Reference</td><td>${res.ledgerId || res.transactionId || "N/A"}</td></tr>
          </table>
          <div class="footer">
            Official UTI/NSDL formatted PAN card custom print receipt issued by LD Service Zone.<br/>
            Valid for citizen identity verification, banking KYC, and physical card printing.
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
                    loadLlPassTasks();
                    return;
                  }
                  if (item.id === "SVC-LL-PASS-MANUAL") {
                    setLlManualModalOpen(true);
                    loadLlManualRequests();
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
                  setRcModalOpen(false);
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
                      ₹{Number(wallet?.balance || 0).toFixed(2)}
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
                  setDlModalOpen(false);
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
                      ₹{Number(wallet?.balance || 0).toFixed(2)}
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
                  setRationModalOpen(false);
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
                      ₹{Number(wallet?.balance || 0).toFixed(2)}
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
                  setChallanModalOpen(false);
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
                      ₹{Number(wallet?.balance || 0).toFixed(2)}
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

      {/* MODAL 5: ABHA HEALTH CARD DOWNLOAD */}
      {abhaModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => {
                setAbhaModalOpen(false);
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
                    ₹{Number(wallet?.balance || 0).toFixed(2)}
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

      {/* MODAL 6: VOTER ID VERIFICATION */}
      {voterVerifyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => {
                setVoterVerifyModalOpen(false);
                setVoterVerifyError("");
                setVoterVerifyResult(null);
                setVoterVerifyEpic("");
              }}
              className="absolute top-5 right-5 p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition"
            >
              <X size={20} />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center text-2xl shadow-inner">
                🗳️
              </div>
              <div>
                <h3 className="font-extrabold text-lg text-slate-900">Voter ID Verification</h3>
                <p className="text-xs text-slate-500">
                  Fee: ₹{getDynamicService("SVC-VOTER-VERIFY", 10).price.toFixed(2)} · Instant Electoral Roll Verification
                </p>
              </div>
            </div>

            {voterVerifyError && (
              <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0 text-rose-500" />
                <span>{voterVerifyError}</span>
              </div>
            )}

            {voterVerifyResult ? (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-900 space-y-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 size={20} className="text-indigo-600" />
                      <h4 className="font-bold text-sm">Voter Record Verified!</h4>
                    </div>
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-full bg-indigo-200 text-indigo-900">
                      {voterVerifyResult.epic_number || voterVerifyEpic}
                    </span>
                  </div>
                  <p className="text-xs text-indigo-700">
                    Official electoral record matched in national voter database.
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs space-y-2">
                  <div className="flex justify-between py-1 border-b border-slate-200">
                    <span className="text-slate-500">Citizen Name:</span>
                    <span className="font-bold text-slate-900">{voterVerifyResult.full_name || "N/A"} {voterVerifyResult.full_name_l1 ? `(${voterVerifyResult.full_name_l1})` : ""}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200">
                    <span className="text-slate-500">Relative Name:</span>
                    <span className="font-semibold text-slate-800">{voterVerifyResult.relation_name || "N/A"} ({voterVerifyResult.relation_type || "Father/Spouse"})</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200">
                    <span className="text-slate-500">Age & Gender:</span>
                    <span className="font-semibold text-slate-800">{voterVerifyResult.age || "N/A"} Years · {voterVerifyResult.gender || "N/A"}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200">
                    <span className="text-slate-500">Assembly:</span>
                    <span className="font-semibold text-slate-800">{voterVerifyResult.assembly || "N/A"}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200">
                    <span className="text-slate-500">Parliament:</span>
                    <span className="font-semibold text-slate-800">{voterVerifyResult.parliament || "N/A"}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200">
                    <span className="text-slate-500">District & State:</span>
                    <span className="font-semibold text-slate-800">{voterVerifyResult.district || "N/A"}, {voterVerifyResult.state || "N/A"}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200">
                    <span className="text-slate-500">Polling Booth:</span>
                    <span className="font-semibold text-slate-800 text-right max-w-[60%]">{voterVerifyResult.polling_station || "N/A"}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-500">Part & Serial:</span>
                    <span className="font-mono font-bold text-indigo-700">Part: {voterVerifyResult.part_number || "N/A"} · Serial: {voterVerifyResult.serial_number || "N/A"}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => printVoterSlip(voterVerifyResult)}
                    className="py-3 px-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/20 transition"
                  >
                    <Printer size={16} />
                    Print Customer Slip
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setVoterVerifyResult(null);
                      setVoterVerifyEpic("");
                    }}
                    className="py-3 px-4 rounded-2xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center justify-center gap-2 transition"
                  >
                    Verify Another
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleVoterVerifySubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    EPIC / Voter ID Number *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. ABC1234567, OD02123456"
                    value={voterVerifyEpic}
                    onChange={(e) => setVoterVerifyEpic(e.target.value.toUpperCase().replace(/\s+/g, ""))}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 font-mono text-sm tracking-wider uppercase focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Enter the citizen's 10-character Voter ID (EPIC) number.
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
                  disabled={voterVerifyLoading || !voterVerifyEpic}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-indigo-500/20 transition flex items-center justify-center gap-2"
                >
                  {voterVerifyLoading ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      <span>Verifying Electoral Record...</span>
                    </>
                  ) : (
                    <>
                      <Search size={16} />
                      <span>
                        Pay ₹{getDynamicService("SVC-VOTER-VERIFY", 10).price.toFixed(2)} & Verify Voter ID
                      </span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* MODAL 7: VOTER CARD PDF DOWNLOAD */}
      {voterPdfModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => {
                setVoterPdfModalOpen(false);
                setVoterPdfError("");
                setVoterPdfResult(null);
                setVoterPdfEpic("");
                setVoterPdfName("");
              }}
              className="absolute top-5 right-5 p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition"
            >
              <X size={20} />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-12 h-12 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center text-2xl shadow-inner">
                🪪
              </div>
              <div>
                <h3 className="font-extrabold text-lg text-slate-900">Voter Card PDF Download</h3>
                <p className="text-xs text-slate-500">
                  Fee: ₹{getDynamicService("SVC-VOTER-PDF", 55).price.toFixed(2)} · Official e-EPIC PDF Card
                </p>
              </div>
            </div>

            {voterPdfError && (
              <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0 text-rose-500" />
                <span>{voterPdfError}</span>
              </div>
            )}

            {voterPdfResult ? (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-purple-50 border border-purple-200 text-purple-900 space-y-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 size={20} className="text-purple-600" />
                      <h4 className="font-bold text-sm">Voter PDF Generated!</h4>
                    </div>
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-full bg-purple-200 text-purple-900">
                      {voterPdfResult.orderId || voterPdfResult.transactionId}
                    </span>
                  </div>
                  <p className="text-xs text-purple-700">
                    EPIC: <strong className="font-mono">{voterPdfEpic}</strong> (State: {voterPdfState})
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  {voterPdfResult.pdfUrl ? (
                    <a
                      href={voterPdfResult.pdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="col-span-2 py-3 px-4 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-purple-600/20 transition"
                    >
                      <Download size={16} />
                      Download Voter Card PDF
                    </a>
                  ) : (
                    <div className="col-span-2 p-3 text-center text-xs text-slate-600 bg-slate-50 rounded-2xl border border-slate-200">
                      Order ID <strong>{voterPdfResult.orderId}</strong> created. Card will be available for download shortly.
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setVoterPdfResult(null);
                      setVoterPdfEpic("");
                      setVoterPdfName("");
                    }}
                    className="col-span-2 py-2.5 rounded-2xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs transition"
                  >
                    Download Another Card
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleVoterPdfSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Select State *
                  </label>
                  <select
                    value={voterPdfState}
                    onChange={(e) => setVoterPdfState(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 text-sm focus:bg-white focus:outline-none focus:ring-4 focus:ring-purple-100 focus:border-purple-500"
                  >
                    <option value="OD">Odisha (OD)</option>
                    <option value="BR">Bihar (BR)</option>
                    <option value="UP">Uttar Pradesh (UP)</option>
                    <option value="WB">West Bengal (WB)</option>
                    <option value="JH">Jharkhand (JH)</option>
                    <option value="MP">Madhya Pradesh (MP)</option>
                    <option value="MH">Maharashtra (MH)</option>
                    <option value="RJ">Rajasthan (RJ)</option>
                    <option value="DL">Delhi (DL)</option>
                    <option value="GJ">Gujarat (GJ)</option>
                    <option value="AP">Andhra Pradesh (AP)</option>
                    <option value="TS">Telangana (TS)</option>
                    <option value="TN">Tamil Nadu (TN)</option>
                    <option value="KA">Karnataka (KA)</option>
                    <option value="KL">Kerala (KL)</option>
                    <option value="PB">Punjab (PB)</option>
                    <option value="HR">Haryana (HR)</option>
                    <option value="CT">Chhattisgarh (CT)</option>
                    <option value="AS">Assam (AS)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    EPIC / Voter ID Number *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. ABC1234567, OD02123456"
                    value={voterPdfEpic}
                    onChange={(e) => setVoterPdfEpic(e.target.value.toUpperCase().replace(/\s+/g, ""))}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 font-mono text-sm tracking-wider uppercase focus:bg-white focus:outline-none focus:ring-4 focus:ring-purple-100 focus:border-purple-500"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Enter the citizen's 10-character Voter ID (EPIC) number.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Citizen Name (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="Full name as printed on Voter Card"
                    value={voterPdfName}
                    onChange={(e) => setVoterPdfName(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 text-sm focus:bg-white focus:outline-none focus:ring-4 focus:ring-purple-100 focus:border-purple-500"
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
                  disabled={voterPdfLoading || !voterPdfEpic || !voterPdfState}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-purple-500/20 transition flex items-center justify-center gap-2"
                >
                  {voterPdfLoading ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      <span>Generating Voter Card PDF...</span>
                    </>
                  ) : (
                    <>
                      <Download size={16} />
                      <span>
                        Pay ₹{getDynamicService("SVC-VOTER-PDF", 55).price.toFixed(2)} & Download Voter PDF
                      </span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* MODAL 8: VOTER MOBILE LINK WITHOUT OTP */}
      {voterLinkModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => {
                setVoterLinkModalOpen(false);
                setVoterLinkError("");
                setVoterLinkResult(null);
                setVoterLinkEpic("");
                setVoterLinkMobile("");
                setVoterLinkName("");
                setVoterLinkState("Odisha");
              }}
              className="absolute top-5 right-5 p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition"
            >
              <X size={20} />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-12 h-12 rounded-2xl bg-pink-100 text-pink-700 flex items-center justify-center text-2xl shadow-inner">
                📲
              </div>
              <div>
                <h3 className="font-extrabold text-lg text-slate-900">Voter Mobile Link Without OTP</h3>
                <p className="text-xs text-slate-500">
                  Fee: ₹{getDynamicService("SVC-VOTER-MOBILE-LINK", 25).price.toFixed(2)} · Direct Instant Electoral Mobile Link
                </p>
              </div>
            </div>

            {voterLinkError && (
              <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0 text-rose-500" />
                <span>{voterLinkError}</span>
              </div>
            )}

            {voterLinkResult ? (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-pink-50 border border-pink-200 text-pink-900 space-y-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 size={20} className="text-pink-600" />
                      <h4 className="font-bold text-sm">Request Submitted Successfully!</h4>
                    </div>
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-full bg-pink-200 text-pink-900">
                      Processing
                    </span>
                  </div>
                  <p className="text-xs text-pink-700">
                    {voterLinkResult.message || "Number linked pending. Complete within 5 minutes."}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs space-y-2">
                  <div className="flex justify-between py-1 border-b border-slate-200">
                    <span className="text-slate-500">Reference ID:</span>
                    <span className="font-mono font-bold text-slate-900">{voterLinkResult.refId || voterLinkResult.transactionId || "N/A"}</span>
                  </div>
                  {(voterLinkResult.requestId || voterLinkResult.applicationNo) && (
                    <div className="flex justify-between py-1 border-b border-slate-200">
                      <span className="text-slate-500">Request / App ID:</span>
                      <span className="font-mono font-semibold text-slate-800">{voterLinkResult.requestId || voterLinkResult.applicationNo}</span>
                    </div>
                  )}
                  {voterLinkName && (
                    <div className="flex justify-between py-1 border-b border-slate-200">
                      <span className="text-slate-500">Citizen Name:</span>
                      <span className="font-semibold text-slate-800">{voterLinkName}</span>
                    </div>
                  )}
                  <div className="flex justify-between py-1 border-b border-slate-200">
                    <span className="text-slate-500">State:</span>
                    <span className="font-semibold text-slate-800">{voterLinkState || "Odisha"}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200">
                    <span className="text-slate-500">EPIC Number:</span>
                    <span className="font-mono font-bold text-slate-800">{voterLinkEpic}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-500">Mobile Number:</span>
                    <span className="font-mono font-bold text-pink-700">{voterLinkMobile}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => printVoterLinkSlip(voterLinkResult)}
                    className="py-3 px-4 rounded-2xl bg-pink-600 hover:bg-pink-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-pink-600/20 transition"
                  >
                    <Printer size={16} />
                    Print Receipt
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setVoterLinkResult(null);
                      setVoterLinkEpic("");
                      setVoterLinkMobile("");
                      setVoterLinkName("");
                      setVoterLinkState("Odisha");
                    }}
                    className="py-3 px-4 rounded-2xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center justify-center gap-2 transition"
                  >
                    Link Another
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleVoterLinkSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    EPIC / Voter ID Number *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. ABC1234567, OD02123456"
                    value={voterLinkEpic}
                    onChange={(e) => setVoterLinkEpic(e.target.value.toUpperCase().replace(/\s+/g, ""))}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 font-mono text-sm tracking-wider uppercase focus:bg-white focus:outline-none focus:ring-4 focus:ring-pink-100 focus:border-pink-500"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Enter the citizen's 10-character Voter ID (EPIC) number.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Citizen Name <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Ramesh Sahoo"
                      value={voterLinkName}
                      onChange={(e) => setVoterLinkName(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 text-sm focus:bg-white focus:outline-none focus:ring-4 focus:ring-pink-100 focus:border-pink-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      State *
                    </label>
                    <select
                      value={voterLinkState}
                      onChange={(e) => setVoterLinkState(e.target.value)}
                      className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 text-sm font-medium focus:bg-white focus:outline-none focus:ring-4 focus:ring-pink-100 focus:border-pink-500"
                    >
                      <option value="Odisha">Odisha</option>
                      <option value="Bihar">Bihar</option>
                      <option value="West Bengal">West Bengal</option>
                      <option value="Jharkhand">Jharkhand</option>
                      <option value="Uttar Pradesh">Uttar Pradesh</option>
                      <option value="Madhya Pradesh">Madhya Pradesh</option>
                      <option value="Andhra Pradesh">Andhra Pradesh</option>
                      <option value="Telangana">Telangana</option>
                      <option value="Maharashtra">Maharashtra</option>
                      <option value="Delhi">Delhi</option>
                      <option value="Assam">Assam</option>
                      <option value="Chhattisgarh">Chhattisgarh</option>
                      <option value="Gujarat">Gujarat</option>
                      <option value="Rajasthan">Rajasthan</option>
                      <option value="Punjab">Punjab</option>
                      <option value="Haryana">Haryana</option>
                      <option value="Tamil Nadu">Tamil Nadu</option>
                      <option value="Karnataka">Karnataka</option>
                      <option value="Kerala">Kerala</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    New 10-Digit Mobile Number to Link *
                  </label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    placeholder="e.g. 9876543210"
                    value={voterLinkMobile}
                    onChange={(e) => setVoterLinkMobile(e.target.value.replace(/\D/g, ""))}
                    className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 font-mono text-sm tracking-wider focus:bg-white focus:outline-none focus:ring-4 focus:ring-pink-100 focus:border-pink-500"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    ⚡ No citizen OTP required. Linking is processed automatically.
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
                  disabled={voterLinkLoading || !voterLinkEpic || voterLinkMobile.length !== 10}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-700 hover:to-rose-700 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-pink-500/20 transition flex items-center justify-center gap-2"
                >
                  {voterLinkLoading ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      <span>Submitting Mobile Link Request...</span>
                    </>
                  ) : (
                    <>
                      <Smartphone size={16} />
                      <span>
                        Pay ₹{getDynamicService("SVC-VOTER-MOBILE-LINK", 25).price.toFixed(2)} & Link Mobile
                      </span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* MODAL 9: LEARNING LICENCE (LL) PDF */}
      {llModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => {
                setLlModalOpen(false);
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
                    ₹{Number(wallet?.balance || 0).toFixed(2)}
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

      {/* MODAL 9B: LL PASS EXAM BOT */}
      {llPassModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => {
                setLlPassModalOpen(false);
                setLlPassError("");
                setLlPassSuccessMsg("");
                setLlPassScreenshot(null);
              }}
              className="absolute right-5 top-5 rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
            >
              <X size={20} />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-100 text-sky-600 text-2xl">
                🤖
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  LL Pass Exam Bot
                </h3>
                <p className="text-xs text-slate-500">
                  Exam Fee: ₹{getDynamicService("SVC-LL-PASS-BOT", 100).price.toFixed(2)} · Resend OTP: ₹{getDynamicService("SVC-LL-PASS-BOT-RESEND", 5).price.toFixed(2)} · Auto-refund if failed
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
                  className={`py-2 rounded-xl text-xs font-bold transition ${llPassType === "exam" ? "bg-white text-sky-700 shadow-sm" : "text-slate-600 hover:text-slate-900"
                    }`}
                >
                  Full LL Exam (₹{getDynamicService("SVC-LL-PASS-BOT", 100).price.toFixed(2)})
                </button>
                <button
                  type="button"
                  onClick={() => setLlPassType("resend")}
                  className={`py-2 rounded-xl text-xs font-bold transition ${llPassType === "resend" ? "bg-white text-sky-700 shadow-sm" : "text-slate-600 hover:text-slate-900"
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
                <span className="font-mono font-bold text-slate-900">
                  ₹{Number(wallet?.balance || 0).toFixed(2)}
                </span>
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
                    Pay ₹{(llPassType === "resend" ? getDynamicService("SVC-LL-PASS-BOT-RESEND", 5).price : getDynamicService("SVC-LL-PASS-BOT", 100).price).toFixed(2)} & Submit {llPassType === "resend" ? "Resend" : "Exam"} Task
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
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Recent LL Pass Bot Tasks
                </h4>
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
                <p className="text-xs text-slate-400 text-center py-4">
                  No LL Pass Bot tasks submitted yet.
                </p>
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
                            {t.applicationNumber} <span className="text-slate-400 font-normal">· Req #{t.requestId}</span>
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
                              <RefreshCw size={12} className={llPassCheckingId === String(t.requestId) ? "animate-spin" : ""} />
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
      )}

      {/* MODAL 9B: LL PASS APPLICATION (MANUAL - DIRECT TO ADMIN / SUPER ADMIN) */}
      {llManualModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => {
                setLlManualModalOpen(false);
                setLlManualError("");
                setLlManualSuccessMsg("");
              }}
              className="absolute top-5 right-5 p-2 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition z-10"
            >
              <X size={20} />
            </button>

            <div className="rounded-2xl bg-gradient-to-r from-pink-600 to-rose-500 p-4 text-white mb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/20 text-2xl">
                  🪪
                </div>
                <div>
                  <h3 className="text-lg font-bold">LL Pass Application</h3>
                  <p className="text-xs text-pink-100">
                    Apply for your LL PASS online — our Admin & Super Admin team processes every request manually.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 mb-4 text-center">
              <div className="p-2.5 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="text-[11px] text-slate-500 font-semibold">Per Request</div>
                <div className="text-sm font-mono font-bold text-rose-600">
                  ₹{(llManualTab === "forgot_password"
                    ? getDynamicService("SVC-LL-PASS-FORGOT", 10).price
                    : getDynamicService("SVC-LL-PASS-MANUAL", 100).price).toFixed(2)}
                </div>
              </div>
              <div className="p-2.5 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="text-[11px] text-slate-500 font-semibold">Your Balance</div>
                <div className="text-sm font-mono font-bold text-slate-900">
                  ₹{Number(wallet?.balance || 0).toFixed(2)}
                </div>
              </div>
              <div className="p-2.5 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="text-[11px] text-slate-500 font-semibold">Fulfilled By</div>
                <div className="text-sm font-bold text-emerald-600">Admin / Super Admin</div>
              </div>
            </div>

            {llManualError && (
              <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0 text-rose-500" />
                <span>{llManualError}</span>
              </div>
            )}

            {llManualSuccessMsg && (
              <div className="mb-4 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
                <CheckCircle2 size={16} className="shrink-0 text-emerald-600" />
                <span>{llManualSuccessMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-100 mb-4">
              <button
                type="button"
                onClick={() => {
                  setLlManualTab("new_apply");
                  setLlManualError("");
                }}
                className={`py-2 rounded-xl text-xs font-bold transition ${
                  llManualTab === "new_apply" ? "bg-gradient-to-r from-pink-600 to-rose-500 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                New Apply (₹{getDynamicService("SVC-LL-PASS-MANUAL", 100).price.toFixed(2)})
              </button>
              <button
                type="button"
                onClick={() => {
                  setLlManualTab("forgot_password");
                  resetLlManualForm();
                  setLlManualError("");
                }}
                className={`py-2 rounded-xl text-xs font-bold transition ${
                  llManualTab === "forgot_password" ? "bg-gradient-to-r from-pink-600 to-rose-500 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Forgot Password (₹{getDynamicService("SVC-LL-PASS-FORGOT", 10).price.toFixed(2)})
              </button>
            </div>

            {llManualReapplyId && llManualTab === "new_apply" && (
              <div className="mb-4 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold">Re-apply Mode (No new charge)</span>
                  <button
                    type="button"
                    onClick={resetLlManualForm}
                    className="text-amber-700 underline font-semibold"
                  >
                    Cancel Re-apply
                  </button>
                </div>
                <div>Admin Reason: {llManualReapplyReason}</div>
              </div>
            )}

            <p className="text-xs text-slate-500 mb-4">
              {llManualTab === "new_apply"
                ? `Fill the learner-licence details below. The admin team will process the request and upload the result. ₹${getDynamicService("SVC-LL-PASS-MANUAL", 100).price.toFixed(2)} is deducted when you apply. If rejected, the amount is refunded to your wallet automatically.`
                : `Enter Application Number and Date of Birth — admin team will manually retrieve and send your Sarathi/portal password. ₹${getDynamicService("SVC-LL-PASS-FORGOT", 10).price.toFixed(2)} is deducted when you apply. If rejected, the amount is refunded automatically.`}
            </p>

            <form onSubmit={handleLlManualSubmit} className="space-y-3.5">
              {llManualTab === "new_apply" && (
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Applicant Name *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    placeholder="Full name of applicant"
                    value={llManualName}
                    onChange={(e) => setLlManualName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-pink-500"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Application Number *
                </label>
                <input
                  type="text"
                  required
                  maxLength={60}
                  readOnly={Boolean(llManualReapplyId)}
                  placeholder="e.g. App****6545"
                  value={llManualAppNo}
                  onChange={(e) => setLlManualAppNo(e.target.value.toUpperCase().replace(/\s+/g, ""))}
                  className={`w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-pink-500 ${
                    llManualReapplyId ? "bg-slate-100 text-slate-500 cursor-not-allowed" : ""
                  }`}
                />
              </div>

              <div className={llManualTab === "new_apply" ? "grid grid-cols-1 sm:grid-cols-2 gap-3" : ""}>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Date Of Birth *
                  </label>
                  <input
                    type="date"
                    required
                    value={llManualDob}
                    onChange={(e) => setLlManualDob(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-pink-500"
                  />
                </div>

                {llManualTab === "new_apply" && (
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Password *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      placeholder="Sarathi / portal password"
                      value={llManualPassword}
                      onChange={(e) => setLlManualPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-pink-500"
                    />
                  </div>
                )}
              </div>

              {llManualTab === "new_apply" && (
                <>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                      State *
                    </label>
                    <select
                      required
                      value={llManualState}
                      onChange={(e) => setLlManualState(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-pink-500"
                    >
                      <option value="">Select state...</option>
                      {INDIAN_STATES_UT.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Passport Size Photo (Optional)
                    </label>
                    <input
                      type="file"
                      accept="image/jpeg,image/png"
                      onChange={handleLlManualPhotoChange}
                      className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-pink-50 file:text-pink-700 hover:file:bg-pink-100"
                    />
                    <p className="text-[11px] text-slate-400 mt-1">
                      {llManualReapplyId
                        ? "Old photo will be kept unless you choose a new one (JPG or PNG, max 2 MB)."
                        : "JPG or PNG, max 2 MB"}
                    </p>
                  </div>
                </>
              )}

              <button
                type="submit"
                disabled={llManualLoading || !llManualAppNo}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-pink-600 to-rose-500 hover:from-pink-700 hover:to-rose-600 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-pink-500/20 transition flex items-center justify-center gap-2"
              >
                {llManualLoading ? (
                  <>
                    <RefreshCw size={16} className="animate-spin" />
                    <span>Submitting...</span>
                  </>
                ) : llManualReapplyId ? (
                  <span>Re-submit (No New Charge)</span>
                ) : llManualTab === "forgot_password" ? (
                  <span>Submit Forgot Password — ₹{getDynamicService("SVC-LL-PASS-FORGOT", 10).price.toFixed(2)}</span>
                ) : (
                  <span>Submit Application (₹{getDynamicService("SVC-LL-PASS-MANUAL", 100).price.toFixed(2)})</span>
                )}
              </button>
            </form>

            {/* My Requests Section */}
            <div className="mt-6 border-t border-slate-100 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  My Requests ({llManualRequests.length})
                </h4>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
                    Pending {llManualRequests.filter((r) => r.status === "pending").length}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                    Processing {llManualRequests.filter((r) => r.status === "processing").length}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                    Success {llManualRequests.filter((r) => r.status === "success").length}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
                    Rejected {llManualRequests.filter((r) => r.status === "rejected").length}
                  </span>
                  <button
                    type="button"
                    onClick={loadLlManualRequests}
                    disabled={llManualRequestsLoading}
                    className="ml-1 text-xs font-semibold text-pink-600 hover:text-pink-700 flex items-center gap-1"
                  >
                    <RefreshCw size={12} className={llManualRequestsLoading ? "animate-spin" : ""} />
                  </button>
                </div>
              </div>

              {llManualRequests.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-4">
                  No manual LL Pass requests submitted yet.
                </p>
              ) : (
                <div className="space-y-3 max-h-72 overflow-y-auto">
                  {llManualRequests.map((r) => {
                    const st = String(r.status || "pending").toLowerCase();
                    const badgeCls =
                      st === "success"
                        ? "bg-emerald-100 text-emerald-700"
                        : st === "rejected"
                          ? "bg-rose-100 text-rose-700"
                          : st === "reapply_needed"
                            ? "bg-orange-100 text-orange-700"
                            : st === "processing"
                              ? "bg-blue-100 text-blue-700"
                              : "bg-amber-100 text-amber-700";
                    const step2Done = st !== "pending";
                    const step3Done = st === "success" || st === "rejected" || st === "reapply_needed";
                    const dotCls =
                      st === "rejected"
                        ? "bg-rose-600"
                        : st === "reapply_needed"
                          ? "bg-orange-500"
                          : "bg-emerald-600";

                    return (
                      <div key={r.id} className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50 text-xs space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-bold text-slate-900 flex items-center gap-1.5 flex-wrap">
                              <span>{r.name}</span>
                              {r.state && (
                                <span className="px-2 py-0.5 rounded-full bg-pink-600 text-white text-[10px]">
                                  {r.state}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                              #{r.id} · {r.applicationNumber} · DOB {r.dob}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              {new Date(r.createdAt).toLocaleString()}
                            </div>
                          </div>
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${badgeCls}`}>
                            {st.replace("_", " ")}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-[10px] font-semibold text-slate-500">
                          <div className="flex items-center gap-1">
                            <span className={`h-2 w-2 rounded-full ${dotCls}`} />
                            <span>Submitted</span>
                          </div>
                          <div className={`flex-1 h-0.5 ${step2Done ? dotCls : "bg-slate-200"}`} />
                          <div className="flex items-center gap-1">
                            <span className={`h-2 w-2 rounded-full ${step2Done ? dotCls : "bg-slate-300"}`} />
                            <span>Processing</span>
                          </div>
                          <div className={`flex-1 h-0.5 ${step3Done ? dotCls : "bg-slate-200"}`} />
                          <div className="flex items-center gap-1">
                            <span className={`h-2 w-2 rounded-full ${step3Done ? dotCls : "bg-slate-300"}`} />
                            <span className="capitalize">{st === "rejected" ? "Rejected" : st === "reapply_needed" ? "Re-apply" : "Success"}</span>
                          </div>
                        </div>

                        {st === "success" && r.resultFile?.fileName && (
                          <button
                            type="button"
                            onClick={() =>
                              downloadAuthenticatedFile(
                                `/ll-manual/requests/${encodeURIComponent(r.id)}/result`,
                                r.resultFile.fileName,
                              )
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition"
                          >
                            <Download size={13} />
                            Result Download
                          </button>
                        )}

                        {st === "reapply_needed" && (
                          <button
                            type="button"
                            onClick={() => handleLlManualReapplyStart(r)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold transition"
                          >
                            <RefreshCw size={13} />
                            Re-apply (No New Charge)
                          </button>
                        )}

                        {r.remarks && (
                          <div className={`text-[11px] p-2 rounded-xl border ${
                            st === "rejected"
                              ? "bg-rose-50 border-rose-200 text-rose-700"
                              : st === "reapply_needed"
                                ? "bg-amber-50 border-amber-200 text-amber-800"
                                : "bg-white border-slate-200 text-slate-600"
                          }`}>
                            <span className="font-bold">
                              {st === "rejected" ? "Remarks / Rejection Reason: " : "Remarks: "}
                            </span>
                            {r.remarks}
                          </div>
                        )}

                        {st === "rejected" && r.refunded && (
                          <div className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
                            <RefreshCw size={11} />
                            ₹{Number(r.amountDebited || 0).toFixed(2)} refunded to wallet
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 10: CHASSIS NUMBER TO RC DETAILS */}
      {chassisModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => {
                setChassisModalOpen(false);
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
                    ₹{Number(wallet?.balance || 0).toFixed(2)}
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
                setRcMobileModalOpen(false);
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
                    ₹{Number(wallet?.balance || 0).toFixed(2)}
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

      {/* MODAL 12: E-SHRAM CARD PDF DOWNLOAD */}
      {eshramModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => {
                setEshramModalOpen(false);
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
                    ₹{Number(wallet?.balance || 0).toFixed(2)}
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
                setPvcModalOpen(false);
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
                    ₹{Number(wallet?.balance || 0).toFixed(2)}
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
                  setFarmerModalOpen(false);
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
                    ₹{Number(wallet?.balance || 0).toFixed(2)}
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
                  setUdyamModalOpen(false);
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
                    ₹{Number(wallet?.balance || 0).toFixed(2)}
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
                  setNpciModalOpen(false);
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
                    ₹{Number(wallet?.balance || 0).toFixed(2)}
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

      {/* Modal 23: Voter Manual PDF Instant (v2) */}
      {voterManualModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200/80 w-full max-w-2xl overflow-hidden flex flex-col max-h-[92vh]">
            <div className="px-6 py-5 bg-gradient-to-r from-purple-50 via-indigo-50/40 to-slate-50 border-b border-slate-200/80 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-purple-600 text-white flex items-center justify-center text-lg shadow-md shadow-purple-500/20">
                  🪪
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">
                    Voter Manual PDF Instant (v2)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Custom Photo Upload & Multilingual Regional Card Generation
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setVoterManualModalOpen(false);
                  setVoterManualError("");
                  setVoterManualResult(null);
                }}
                className="w-8 h-8 rounded-full bg-white/80 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition"
              >
                ✕
              </button>
            </div>

            {voterManualError && (
              <div className="mx-6 mt-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
                <span>⚠️</span>
                <span>{voterManualError}</span>
              </div>
            )}

            {voterManualResult ? (
              <div className="p-6 space-y-4 overflow-y-auto">
                <div className="p-4 rounded-2xl bg-purple-50 border border-purple-200 text-center">
                  <div className="w-12 h-12 rounded-full bg-purple-600 text-white flex items-center justify-center mx-auto mb-2 text-xl shadow">
                    ✓
                  </div>
                  <h4 className="font-bold text-purple-950 text-base">
                    {voterManualResult.name || voterManualName}
                  </h4>
                  <p className="text-xs text-purple-700 font-mono mt-0.5 font-bold">
                    EPIC: {voterManualResult.epicNo || voterManualEpic}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">EPIC Number:</span>
                    <span className="font-mono font-extrabold text-purple-700">{voterManualResult.epicNo || voterManualEpic}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">Voter Full Name:</span>
                    <span className="font-bold text-slate-800">{voterManualResult.name || voterManualName}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">Father / Husband Name:</span>
                    <span className="font-bold text-slate-800">{voterManualFatherName} ({voterManualFatherType})</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">Language:</span>
                    <span className="font-bold text-slate-800">{voterManualLanguage}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-200/60">
                    <span className="text-slate-500">Card Status:</span>
                    <span className="font-bold text-emerald-600">PDF GENERATED & READY ✓</span>
                  </div>
                  {voterManualResult.balance !== undefined && (
                    <div className="flex justify-between py-1">
                      <span className="text-slate-500">Wallet Balance:</span>
                      <span className="font-mono font-bold text-slate-800">
                        ₹{Number(voterManualResult.balance).toFixed(2)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2 pt-2">
                  {(voterManualResult.pdfUrl || voterManualResult.pdfBase64) && (
                    <a
                      href={voterManualResult.pdfUrl || voterManualResult.pdfBase64}
                      target="_blank"
                      rel="noopener noreferrer"
                      download={`Voter_${voterManualResult.epicNo || voterManualEpic}.pdf`}
                      className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-xs shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2"
                    >
                      <Download size={14} /> Download Voter Card PDF
                    </a>
                  )}
                  <button
                    onClick={() => printVoterManualSlip(voterManualResult)}
                    className="w-full py-3 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-lg shadow-purple-600/20 flex items-center justify-center gap-2"
                  >
                    <Printer size={14} /> Print Receipt Slip
                  </button>
                  <button
                    onClick={() => {
                      setVoterManualResult(null);
                      setVoterManualEpic("");
                      setVoterManualName("");
                      setVoterManualFatherName("");
                      setVoterManualPhotoBase64("");
                      setVoterManualError("");
                    }}
                    className="w-full py-2.5 rounded-2xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs transition"
                  >
                    Generate Another Voter Card
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleVoterManualSubmit} className="p-6 space-y-4 overflow-y-auto">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      EPIC / Voter ID Number *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. ABC1234567"
                      value={voterManualEpic}
                      onChange={(e) => setVoterManualEpic(e.target.value.toUpperCase().replace(/\s+/g, ""))}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono text-xs uppercase focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Full Name (English) *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. RAHUL KUMAR"
                      value={voterManualName}
                      onChange={(e) => setVoterManualName(e.target.value.toUpperCase())}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs uppercase focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Father / Husband Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. SURESH KUMAR"
                      value={voterManualFatherName}
                      onChange={(e) => setVoterManualFatherName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-500"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Relation Type
                      </label>
                      <select
                        value={voterManualFatherType}
                        onChange={(e) => setVoterManualFatherType(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-500"
                      >
                        <option value="Father">Father</option>
                        <option value="Husband">Husband</option>
                        <option value="Mother">Mother</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Gender *
                      </label>
                      <select
                        value={voterManualGender}
                        onChange={(e) => setVoterManualGender(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-500"
                      >
                        <option value="MALE">MALE</option>
                        <option value="FEMALE">FEMALE</option>
                        <option value="OTHER">OTHER</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Age or Date of Birth
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 32 or 15/08/1992"
                      value={voterManualAge}
                      onChange={(e) => setVoterManualAge(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Regional Language *
                    </label>
                    <select
                      value={voterManualLanguage}
                      onChange={(e) => setVoterManualLanguage(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-purple-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-500"
                    >
                      <option value="HI">HI — Hindi</option>
                      <option value="OR">OR — Odia</option>
                      <option value="BN">BN — Bengali</option>
                      <option value="TE">TE — Telugu</option>
                      <option value="TA">TA — Tamil</option>
                      <option value="MR">MR — Marathi</option>
                      <option value="GU">GU — Gujarati</option>
                      <option value="PA">PA — Punjabi</option>
                      <option value="KN">KN — Kannada</option>
                      <option value="SD">SD — Sindhi</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Tahshil / Block *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Bhubaneswar"
                      value={voterManualTahshil}
                      onChange={(e) => setVoterManualTahshil(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      District (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Khordha"
                      value={voterManualDistrict}
                      onChange={(e) => setVoterManualDistrict(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Assembly Constituency (No. & Name)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 112 - Bhubaneswar Central"
                      value={voterManualAssembly}
                      onChange={(e) => setVoterManualAssembly(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-500"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Part No.
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 45"
                        value={voterManualPartNo}
                        onChange={(e) => setVoterManualPartNo(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Part Name
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Govt High School"
                        value={voterManualPartName}
                        onChange={(e) => setVoterManualPartName(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-500"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Full Address (English) *
                  </label>
                  <textarea
                    required
                    rows={2}
                    placeholder="Enter full residential address..."
                    value={voterManualAddress}
                    onChange={(e) => setVoterManualAddress(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-500"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Name in Local Language (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. ରାହୁଲ କୁମାର / राहुल कुमार"
                      value={voterManualNameLocal}
                      onChange={(e) => setVoterManualNameLocal(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Address in Local Language (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. ଘର ନଂ ୧୨, ଭୁବନେଶ୍ୱର"
                      value={voterManualAddressLocal}
                      onChange={(e) => setVoterManualAddressLocal(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-500"
                    />
                  </div>
                </div>

                {/* Photo Upload */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Applicant Passport Photo * (JPEG/PNG, Max 2MB)
                  </label>
                  <div className="flex items-center gap-4 p-3.5 rounded-2xl border-2 border-dashed border-purple-200 bg-purple-50/50 hover:bg-purple-50 transition">
                    {voterManualPhotoBase64 ? (
                      <div className="relative">
                        <img
                          src={voterManualPhotoBase64}
                          alt="Applicant Preview"
                          className="w-16 h-20 object-cover rounded-xl border-2 border-purple-400 shadow-sm"
                        />
                        <button
                          type="button"
                          onClick={() => setVoterManualPhotoBase64("")}
                          className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-500 text-white text-[10px] flex items-center justify-center font-bold"
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <div className="w-16 h-20 rounded-xl bg-purple-100 border border-purple-300 flex flex-col items-center justify-center text-purple-600 text-xs font-semibold">
                        <span>📷</span>
                        <span className="text-[10px] mt-1">Photo</span>
                      </div>
                    )}
                    <div className="flex-1">
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/jpg"
                        onChange={handleVoterManualPhotoUpload}
                        className="text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-purple-600 file:text-white hover:file:bg-purple-700 cursor-pointer"
                      />
                      <p className="text-[11px] text-slate-400 mt-1">
                        Clear passport style photo against white or light background.
                      </p>
                    </div>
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
                  disabled={voterManualLoading || !voterManualEpic || !voterManualName || !voterManualPhotoBase64}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-purple-500/20 transition flex items-center justify-center gap-2"
                >
                  {voterManualLoading ? (
                    <>
                      <RefreshCw size={16} className="animate-spin" />
                      <span>Generating High-Res Voter Card PDF...</span>
                    </>
                  ) : (
                    <>
                      <FileCheck size={16} />
                      <span>
                        Pay ₹{getDynamicService("SVC-VOTER-MANUAL-PDF", 25).price.toFixed(2)} & Generate Card
                      </span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* MODAL 24: AADHAAR MANUAL PRINT (V2)                           */}
      {/* ------------------------------------------------------------- */}
      {aadhaarManualModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#07111F]/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 max-h-[92vh] flex flex-col">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-emerald-50 to-teal-50 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center text-xl">
                  🪪
                </div>
                <div>
                  <h3 className="font-display font-extrabold text-slate-900 text-lg">Aadhaar Card Manual Print (v2)</h3>
                  <p className="text-xs text-slate-500">Custom High-Res Aadhaar PDF with Photo & Regional Script</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setAadhaarManualModalOpen(false);
                  setAadhaarManualError("");
                  setAadhaarManualResult(null);
                }}
                className="w-8 h-8 rounded-full bg-white text-slate-400 hover:text-slate-600 flex items-center justify-center border border-slate-200"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto">
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-100 text-xs">
                <div className="flex items-center gap-2 text-emerald-900">
                  <Clock size={16} className="text-emerald-600" />
                  <span>Instant Multi-Language Aadhaar PDF Generation</span>
                </div>
                <span className="font-extrabold text-sm text-emerald-700">
                  Fee: ₹{getDynamicService("SVC-AADHAAR-MANUAL", 25).price.toFixed(2)}
                </span>
              </div>

              {aadhaarManualError && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle size={16} className="shrink-0 text-rose-500" />
                  <span>{aadhaarManualError}</span>
                </div>
              )}

              {aadhaarManualResult ? (
                <div className="space-y-4 py-2">
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-center space-y-2">
                    <CheckCircle2 size={32} className="mx-auto text-emerald-600" />
                    <h4 className="font-bold text-sm">Aadhaar Card Print PDF Generated Successfully!</h4>
                    <p className="text-xs text-emerald-700">
                      Card generated for <strong>{aadhaarManualResult.name || aadhaarManualName}</strong> (Aadhaar: <span className="font-mono">XXXX-XXXX-{aadhaarManualNo.slice(-4)}</span>).
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        const pdfTarget = aadhaarManualResult.pdfUrl || aadhaarManualResult.pdfBase64 || aadhaarManualResult.pdf || aadhaarManualResult.data?.pdf_url;
                        if (pdfTarget) {
                          if (pdfTarget.startsWith("http")) {
                            window.open(pdfTarget, "_blank");
                          } else {
                            downloadBase64Pdf(pdfTarget, `Aadhaar_${aadhaarManualNo}.pdf`);
                          }
                        }
                      }}
                      className="py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 transition"
                    >
                      <Download size={16} />
                      Download PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => printAadhaarManualSlip(aadhaarManualResult)}
                      className="py-3 px-4 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg transition"
                    >
                      <Printer size={16} />
                      Print Slip
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setAadhaarManualResult(null);
                      setAadhaarManualNo("");
                      setAadhaarManualName("");
                      setAadhaarManualFatherName("");
                      setAadhaarManualPhotoBase64("");
                    }}
                    className="w-full py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 font-semibold text-xs transition"
                  >
                    Print Another Aadhaar Card
                  </button>
                </div>
              ) : (
                <form onSubmit={handleAadhaarManualSubmit} className="space-y-4">
                  {/* Aadhaar Number */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      12-Digit Aadhaar Card Number *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={14}
                      placeholder="e.g. 1234 5678 9012"
                      value={aadhaarManualNo}
                      onChange={(e) => setAadhaarManualNo(e.target.value.replace(/[^\d\s]/g, ""))}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono text-xs tracking-wider focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-500"
                    />
                  </div>

                  {/* English Names */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Resident Full Name (English) *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Rahul Kumar Nayak"
                        value={aadhaarManualName}
                        onChange={(e) => setAadhaarManualName(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Father / Guardian Name (English) *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Bijay Kumar Nayak"
                        value={aadhaarManualFatherName}
                        onChange={(e) => setAadhaarManualFatherName(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  {/* DOB & Gender */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Date of Birth (DOB) *
                      </label>
                      <input
                        type="date"
                        required
                        value={aadhaarManualDob}
                        onChange={(e) => setAadhaarManualDob(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Gender *
                      </label>
                      <select
                        value={aadhaarManualGender}
                        onChange={(e) => setAadhaarManualGender(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Transgender">Transgender</option>
                      </select>
                    </div>
                  </div>

                  {/* Address Fields */}
                  <div className="space-y-3 pt-1 border-t border-slate-100">
                    <p className="text-xs font-bold text-slate-800">Residential Address Details</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          House / Building No. *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Flat 104, Sai Residency"
                          value={aadhaarManualHouseno}
                          onChange={(e) => setAadhaarManualHouseno(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Street / Locality / Sector *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Master Canteen Road"
                          value={aadhaarManualStreet}
                          onChange={(e) => setAadhaarManualStreet(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Village / Town & Post Office (VTC) *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Sahid Nagar SO"
                          value={aadhaarManualVtc}
                          onChange={(e) => setAadhaarManualVtc(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          City / District *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Khordha"
                          value={aadhaarManualCity}
                          onChange={(e) => setAadhaarManualCity(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          State *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Odisha"
                          value={aadhaarManualState}
                          onChange={(e) => setAadhaarManualState(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          6-Digit PIN Code *
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={6}
                          placeholder="e.g. 751007"
                          value={aadhaarManualPincode}
                          onChange={(e) => setAadhaarManualPincode(e.target.value.replace(/\D/g, ""))}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono text-xs tracking-wider focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-500"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Regional Language Section */}
                  <div className="space-y-3 pt-1 border-t border-slate-100">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-slate-800">Regional Language Script</p>
                      <span className="text-[11px] text-slate-400">Required on Official Aadhaar Front</span>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Select Regional Language *
                      </label>
                      <select
                        value={aadhaarManualLanguage}
                        onChange={(e) => setAadhaarManualLanguage(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      >
                        <option value="HI">Hindi (हिंदी)</option>
                        <option value="OR">Odia (ଓଡ଼ିଆ)</option>
                        <option value="BN">Bengali (বাংলা)</option>
                        <option value="TE">Telugu (తెలుగు)</option>
                        <option value="TA">Tamil (தமிழ்)</option>
                        <option value="MR">Marathi (मराठी)</option>
                        <option value="GU">Gujarati (ગુજરાતી)</option>
                        <option value="PA">Punjabi (ਪੰਜਾਬੀ)</option>
                        <option value="KN">Kannada (ಕನ್ನಡ)</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Name in Local Script *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. ରାହୁଲ କୁମାର ନାୟକ / राहुल कुमार नायक"
                          value={aadhaarManualNameLocal}
                          onChange={(e) => setAadhaarManualNameLocal(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Address in Local Script *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. ଫ୍ଲାଟ ୧୦୪, ସାଇ ରେସିଡେନ୍ସି, ଭୁବନେଶ୍ୱର"
                          value={aadhaarManualAddressLocal}
                          onChange={(e) => setAadhaarManualAddressLocal(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-200 focus:border-emerald-500"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Photo Upload */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Applicant Passport Photo * (JPEG/PNG, Max 2MB)
                    </label>
                    <div className="flex items-center gap-4 p-3.5 rounded-2xl border-2 border-dashed border-emerald-200 bg-emerald-50/50 hover:bg-emerald-50 transition">
                      {aadhaarManualPhotoBase64 ? (
                        <div className="relative">
                          <img
                            src={aadhaarManualPhotoBase64}
                            alt="Applicant Preview"
                            className="w-16 h-20 object-cover rounded-xl border-2 border-emerald-400 shadow-sm"
                          />
                          <button
                            type="button"
                            onClick={() => setAadhaarManualPhotoBase64("")}
                            className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-500 text-white text-[10px] flex items-center justify-center font-bold"
                          >
                            ✕
                          </button>
                        </div>
                      ) : (
                        <div className="w-16 h-20 rounded-xl bg-emerald-100 border border-emerald-300 flex flex-col items-center justify-center text-emerald-600 text-xs font-semibold">
                          <span>📷</span>
                          <span className="text-[10px] mt-1">Photo</span>
                        </div>
                      )}
                      <div className="flex-1">
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/jpg"
                          onChange={handleAadhaarManualPhotoUpload}
                          className="text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-emerald-600 file:text-white hover:file:bg-emerald-700 cursor-pointer"
                        />
                        <p className="text-[11px] text-slate-400 mt-1">
                          Clear passport photo with light/white background for crisp Aadhaar printing.
                        </p>
                      </div>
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
                    disabled={aadhaarManualLoading || !aadhaarManualNo || !aadhaarManualName || !aadhaarManualPhotoBase64}
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-emerald-500/20 transition flex items-center justify-center gap-2"
                  >
                    {aadhaarManualLoading ? (
                      <>
                        <RefreshCw size={16} className="animate-spin" />
                        <span>Generating Custom Aadhaar PDF...</span>
                      </>
                    ) : (
                      <>
                        <Printer size={16} />
                        <span>
                          Pay ₹{getDynamicService("SVC-AADHAAR-MANUAL", 25).price.toFixed(2)} & Generate Card
                        </span>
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
      {/* MODAL 25: PAN CARD HIGH-RES MANUAL PRINT (V2)                 */}
      {/* ------------------------------------------------------------- */}
      {panPrintModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#07111F]/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 max-h-[92vh] flex flex-col">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-indigo-50 to-blue-50 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center text-xl">
                  💳
                </div>
                <div>
                  <h3 className="font-display font-extrabold text-slate-900 text-lg">PAN Card High-Res Manual Print</h3>
                  <p className="text-xs text-slate-500">UTI / NSDL High-Resolution Reprint Layout with Signature</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setPanPrintModalOpen(false);
                  setPanPrintError("");
                  setPanPrintResult(null);
                }}
                className="w-8 h-8 rounded-full bg-white text-slate-400 hover:text-slate-600 flex items-center justify-center border border-slate-200"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto">
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-100 text-xs">
                <div className="flex items-center gap-2 text-indigo-900">
                  <Clock size={16} className="text-indigo-600" />
                  <span>Instant High-Resolution Print Ready PDF</span>
                </div>
                <span className="font-extrabold text-sm text-indigo-700">
                  Fee: ₹{getDynamicService("SVC-PAN-PRINT-V2", 25).price.toFixed(2)}
                </span>
              </div>

              {panPrintError && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                  <AlertCircle size={16} className="shrink-0 text-rose-500" />
                  <span>{panPrintError}</span>
                </div>
              )}

              {panPrintResult ? (
                <div className="space-y-4 py-2">
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-center space-y-2">
                    <CheckCircle2 size={32} className="mx-auto text-emerald-600" />
                    <h4 className="font-bold text-sm">PAN Card PDF Generated Successfully!</h4>
                    <p className="text-xs text-emerald-700">
                      High-resolution reprint layout for PAN <strong className="font-mono">{panPrintPanNo.toUpperCase()}</strong> is ready.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        const pdfTarget = panPrintResult.pdfUrl || panPrintResult.pdfBase64 || panPrintResult.pdf || panPrintResult.data?.pdf_url;
                        if (pdfTarget) {
                          if (pdfTarget.startsWith("http")) {
                            window.open(pdfTarget, "_blank");
                          } else {
                            downloadBase64Pdf(pdfTarget, `PAN_${panPrintPanNo.toUpperCase()}.pdf`);
                          }
                        }
                      }}
                      className="py-3 px-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/20 transition"
                    >
                      <Download size={16} />
                      Download PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => printPanPrintSlip(panPrintResult)}
                      className="py-3 px-4 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg transition"
                    >
                      <Printer size={16} />
                      Print Slip
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setPanPrintResult(null);
                      setPanPrintPanNo("");
                      setPanPrintName("");
                      setPanPrintFatherName("");
                      setPanPrintPhotoBase64("");
                      setPanPrintSigBase64("");
                    }}
                    className="w-full py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 font-semibold text-xs transition"
                  >
                    Print Another PAN Card
                  </button>
                </div>
              ) : (
                <form onSubmit={handlePanPrintSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Permanent Account Number (PAN) *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={10}
                      placeholder="e.g. ABCDE1234F"
                      value={panPrintPanNo}
                      onChange={(e) => setPanPrintPanNo(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono text-xs tracking-wider uppercase focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Cardholder Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. RAHUL KUMAR NAYAK"
                        value={panPrintName}
                        onChange={(e) => setPanPrintName(e.target.value.toUpperCase())}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Father's Name *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. BIJAY KUMAR NAYAK"
                        value={panPrintFatherName}
                        onChange={(e) => setPanPrintFatherName(e.target.value.toUpperCase())}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Date of Birth (DOB) *
                      </label>
                      <input
                        type="date"
                        required
                        value={panPrintDob}
                        onChange={(e) => setPanPrintDob(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Gender *
                      </label>
                      <select
                        value={panPrintGender}
                        onChange={(e) => setPanPrintGender(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      PAN Card Layout Template *
                    </label>
                    <select
                      value={panPrintType}
                      onChange={(e) => setPanPrintType(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="UTI-NONMINOR">UTI Layout (Adult - Photo & Signature)</option>
                      <option value="NSDL-NONMINOR">NSDL Layout (Adult - Photo & Signature)</option>
                      <option value="UTI-MINOR">UTI Layout (Minor - Photo Only)</option>
                      <option value="NSDL-MINOR">NSDL Layout (Minor - Photo Only)</option>
                    </select>
                  </div>

                  {/* Photo & Signature Upload */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Applicant Photo * (Max 2MB)
                      </label>
                      <div className="flex items-center gap-3 p-3 rounded-2xl border-2 border-dashed border-indigo-200 bg-indigo-50/50">
                        {panPrintPhotoBase64 ? (
                          <div className="relative">
                            <img
                              src={panPrintPhotoBase64}
                              alt="Photo"
                              className="w-12 h-14 object-cover rounded-lg border border-indigo-400"
                            />
                            <button
                              type="button"
                              onClick={() => setPanPrintPhotoBase64("")}
                              className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] flex items-center justify-center font-bold"
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          <div className="w-12 h-14 rounded-lg bg-indigo-100 flex items-center justify-center text-xs">
                            📷
                          </div>
                        )}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/jpg"
                          onChange={handlePanPrintPhotoUpload}
                          className="text-[11px] text-slate-600 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[11px] file:bg-indigo-600 file:text-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Signature {panPrintType.includes("MINOR") && !panPrintType.includes("NONMINOR") ? "(Optional)" : "* (Adult)"}
                      </label>
                      <div className="flex items-center gap-3 p-3 rounded-2xl border-2 border-dashed border-indigo-200 bg-indigo-50/50">
                        {panPrintSigBase64 ? (
                          <div className="relative">
                            <img
                              src={panPrintSigBase64}
                              alt="Signature"
                              className="w-14 h-10 object-contain rounded-lg border border-indigo-400 bg-white"
                            />
                            <button
                              type="button"
                              onClick={() => setPanPrintSigBase64("")}
                              className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] flex items-center justify-center font-bold"
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          <div className="w-14 h-10 rounded-lg bg-indigo-100 flex items-center justify-center text-xs">
                            ✍️
                          </div>
                        )}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/jpg"
                          onChange={handlePanPrintSigUpload}
                          className="text-[11px] text-slate-600 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[11px] file:bg-indigo-600 file:text-white"
                        />
                      </div>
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
                    disabled={panPrintLoading || !panPrintPanNo || !panPrintName || !panPrintPhotoBase64}
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-indigo-500/20 transition flex items-center justify-center gap-2"
                  >
                    {panPrintLoading ? (
                      <>
                        <RefreshCw size={16} className="animate-spin" />
                        <span>Generating High-Resolution PAN PDF...</span>
                      </>
                    ) : (
                      <>
                        <Printer size={16} />
                        <span>
                          Pay ₹{getDynamicService("SVC-PAN-PRINT-V2", 25).price.toFixed(2)} & Generate Print
                        </span>
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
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

