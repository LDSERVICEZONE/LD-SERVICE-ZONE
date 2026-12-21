import { Award, Briefcase, Car, CreditCard, Fingerprint, Landmark, Layers, ShieldCheck, ShoppingBag, Zap } from "lucide-react";

export type Service = {
  id: string;
  name: string;
  category: string;
  subCategory?: string;
  customerPrice: number;
  commission: number;
  processingTime: string;
  documents: string[];
  color?: string;
  status?: "active" | "disabled";
  provider?: string;
};

export type VleItem = {
  id: string;
  vleId: string;
  name: string;
  email: string;
  mobile: string;
  businessName: string;
  kycStatus: string;
};

export const EMPTY_SERVICE = {
  name: "",
  category: "Government",
  subCategory: "",
  customerPrice: 0,
  commission: 0,
  processingTime: "Instant",
  documents: "",
  color: "#4F46E5",
  provider: "manual",
  status: "active",
};

export const CATEGORIES = [
  "Vehicle Services",
  "Aadhaar Services",
  "Voter Services",
  "PAN Card Services",
  "Citizen Documents",
  "Utilities & Banking",
  "Government",
  "PAN",
  "Tax",
  "Certificate",
  "Other",
];

export const DEFAULT_SUBCATEGORIES: Record<string, string> = {
  // Manual Voter
  "S001": "Voter ID Services",
  "VOTER-NEW": "Voter ID Services",
  "VOTER-CORRECTION": "Voter ID Services",
  "VOTER-ADDRESS": "Voter ID Services",
  "VOTER-DOWNLOAD": "Voter ID Services",
  // Manual Driving Licence
  "S002": "Driving Licence (DL)",
  "DL-NEW": "Driving Licence (DL)",
  "DL-LEARNER": "Driving Licence (DL)",
  "DL-RENEWAL": "Driving Licence (DL)",
  "DL-CORRECTION": "Driving Licence (DL)",
  "DL-DUPLICATE": "Driving Licence (DL)",
  // Manual RC
  "S003": "RC Smart Card",
  "RC-NEW": "RC Smart Card",
  "RC-TRANSFER": "RC Smart Card",
  "RC-CORRECTION": "RC Smart Card",
  "RC-DUPLICATE": "RC Smart Card",
  // Manual Tax & GST
  "S004": "Income Tax (ITR)",
  "ITR-1-REVISED": "Income Tax (ITR)",
  "S005": "GST Services",
  "GST-REG": "GST Services",
  "GST-CORRECTION": "GST Services",
  // Certificates
  "INCOME-NEW": "Income Certificate",
  "INCOME-RENEW": "Income Certificate",
  "CASTE-NEW": "Caste Certificate",
  "CASTE-CORRECTION": "Caste Certificate",
  // Live PAN
  "PAN-NEW": "PAN Card (Form 49A)",
  "PAN-CORRECTION": "PAN Correction & Reprint",
  "PAN-REPRINT": "PAN Correction & Reprint",
  "PAN-UTI": "UTI Paperless PAN",
  "PAN-FIND": "PAN Search by Aadhaar",
  "PAN-NSDL": "NSDL Paperless PAN",
  "PAN-UTI-STATUS": "PAN Status Tracking",
  "PAN-NSDL-STATUS": "PAN Status Tracking",
  "PAN-UTI-COUPON": "UTI Coupons & VLE",
  "PAN-STATUS": "PAN Status Tracking",

  // APINICE Vehicle
  "SVC-RC-PRINT": "RC Services",
  "SVC-DL-PRINT": "Driving Licence",
  "SVC-LL-PDF": "Driving Licence",
  "SVC-LL-PASS-MANUAL": "Driving Licence",
  "SVC-LL-PASS-BOT": "Driving Licence",
  "SVC-VEHICLE-CHALLAN": "Vehicle Verification",
  "SVC-CHASSIS-TO-RC": "Vehicle Verification",
  "SVC-RC-TO-MOBILE": "Vehicle Verification",
  "SVC-MOBILE-TO-RC": "Vehicle Verification",

  // APINICE Citizen & Identity
  "SVC-RATION-PRINT": "Civil Supplies & Ration",
  "SVC-ABHA-CARD": "Health & Social Cards",
  "SVC-ESHRAM-CARD": "Health & Social Cards",
  "SVC-AGRISTACK-FARMER": "Farmer & Social Cards",
  "SVC-AADHAAR-PVC": "Aadhaar Services",
  "SVC-AADHAAR-MANUAL": "Aadhaar Services",
  "SVC-VOTER-VERIFY": "Voter Services",
  "SVC-VOTER-PDF": "Voter Services",
  "SVC-VOTER-MOBILE-LINK": "Voter Services",
  "SVC-VOTER-MANUAL-PDF": "Voter Services",
  "SVC-PASSPORT-VERIFY": "Citizen Verification",

  // APINICE Tax & Business
  "SVC-PAN-FIND": "PAN Search & Extraction",
  "SVC-PAN-DETAILS": "PAN Search & Extraction",
  "SVC-PAN-PRINT-V2": "PAN Search & Extraction",
  "SVC-PAN-TO-AADHAAR": "PAN Search & Extraction",
  "SVC-PAN-ADDRESS-DETAILS": "PAN Search & Extraction",
  "SVC-PAN-OCR": "PAN Search & Extraction",
  "SVC-PAN-TO-GST": "GST & Business",
  "SVC-GST-TO-PAN": "GST & Business",
  "SVC-GST-DETAILS": "GST & Business",
  "SVC-UDYOG-AADHAAR": "MSME & Enterprise",

  // APINICE Banking & Utilities
  "SVC-IFSC-DETAILS": "Banking Verification",
  "SVC-NPCI-STATUS": "Banking Verification",
  "SVC-ELECTRIC-BILL": "Utility Bills",

  // APINICE Additional 40 Services
  "SVC-DL-TO-MOBILE": "Driving Licence",
  "SVC-DL-TO-MOBILE-AKFAST": "Driving Licence",
  "SVC-CHALLAN-MOBILE": "Vehicle Verification",
  "SVC-CHALLAN-DETAILS": "Vehicle Verification",
  "SVC-DL-ADVANCE": "Driving Licence",
  "SVC-DL-PDF-BLUE": "Driving Licence",
  "SVC-DL-PDF-WHITE": "Driving Licence",
  "SVC-RC-DETAILS-VERIFY": "RC Services",
  "SVC-RC-PDF-DOWNLOAD": "RC Services",
  "SVC-RC-PRINT-OTHER": "RC Services",
  "SVC-VEHICLE-RC-PDF-V2": "RC Services",
  "SVC-NSDL-ACCOUNT-OPENING": "Banking Verification",
  "SVC-MCA-CIN-SEARCH": "Corporate & Business",
  "SVC-DIN-VERIFICATION": "Corporate & Business",
  "SVC-TIN-VERIFICATION": "GST & Business",
  "SVC-MOBILE-TO-MULTI-ACCOUNT": "Banking Verification",
  "SVC-MOBILE-TO-MULTI-BANK-AKFAST": "Banking Verification",
  "SVC-MOBILE-TO-IFSC-ACCOUNT": "Banking Verification",
  "SVC-AADHAAR-PAN-LINK-CHECK": "PAN Search & Extraction",
  "SVC-MOBILE-TO-PAN-LINK": "PAN Search & Extraction",
  "SVC-PAN-TO-BANK-LINK": "PAN Search & Extraction",
  "SVC-AADHAAR-TO-PAN-V2": "PAN Search & Extraction",
  "SVC-MASK-PAN-VERIFICATION": "PAN Search & Extraction",
  "SVC-PAN-TO-DETAILS": "PAN Search & Extraction",
  "SVC-AADHAAR-MASKING": "Aadhaar Services",
  "SVC-MASK-AADHAAR-VERIFICATION": "Aadhaar Services",
  "SVC-UP-RATION-TO-AADHAAR": "Civil Supplies & Ration",
  "SVC-NPCI-STATUS-AKFAST": "Banking Verification",
  "SVC-ESHRAM-MOBILE-UPDATE": "Health & Social Cards",
  "SVC-UID-TO-FULL-DETAILS": "Aadhaar Services",
  "SVC-RATION-PDF-BY-AADHAAR": "Civil Supplies & Ration",
  "SVC-RATION-PDF-BY-RATION": "Civil Supplies & Ration",
  "SVC-RATION-TO-AADHAAR-ALL": "Civil Supplies & Ration",
  "SVC-RATION-TO-UID-ALL-V2": "Civil Supplies & Ration",
  "SVC-AGRISTACK-FARMER-STATUS": "Farmer & Social Cards",
  "SVC-FARMER-PDF-AKFAST": "Farmer & Social Cards",
  "SVC-RTPS-CERTIFICATE-BR": "Certificates",
  "SVC-VOTER-LINK-REQUEST-NEXT": "Voter Services",
  "SVC-MOBILE-DETAILS-FIND": "Telecom & Mobile",
  "SVC-MOBILE-NUMBER-INFO": "Telecom & Mobile",
};

export function getServiceSubCategory(s: Service): string {
  if (s.subCategory && s.subCategory.trim()) return s.subCategory.trim();
  if (DEFAULT_SUBCATEGORIES[s.id]) return DEFAULT_SUBCATEGORIES[s.id];
  if (/voter/i.test(s.name) || /voter/i.test(s.id)) return "Voter Services";
  if (/driving|dl\b|licence/i.test(s.name) || /^dl/i.test(s.id)) return "Driving Licence";
  if (/rc\b|vehicle|chassis/i.test(s.name) || /^rc/i.test(s.id)) return "RC Services";
  if (/pan/i.test(s.name) || /^pan/i.test(s.id)) return "PAN Services";
  if (/gst|itr|tax/i.test(s.name)) return "Tax & GST";
  if (/aadhaar/i.test(s.name)) return "Aadhaar Services";
  if (/caste|income|certificate/i.test(s.name)) return "Certificates";
  return "General Services";
}

export function getSubCategoryIcon(name: string) {
  const n = name.toLowerCase();
  if (n.includes("rc")) return <Car size={15} className="text-cyan-600" />;
  if (n.includes("driving") || n.includes("licence") || n.includes("dl")) return <ShieldCheck size={15} className="text-blue-600" />;
  if (n.includes("voter")) return <Award size={15} className="text-amber-600" />;
  if (n.includes("pan")) return <CreditCard size={15} className="text-violet-600" />;
  if (n.includes("gst") || n.includes("tax") || n.includes("itr") || n.includes("msme") || n.includes("corporate")) return <Briefcase size={15} className="text-emerald-600" />;
  if (n.includes("aadhaar")) return <Fingerprint size={15} className="text-indigo-600" />;
  if (n.includes("ration") || n.includes("civil")) return <ShoppingBag size={15} className="text-rose-600" />;
  if (n.includes("bank") || n.includes("ifsc") || n.includes("npci")) return <Landmark size={15} className="text-teal-600" />;
  if (n.includes("bill") || n.includes("electric") || n.includes("utilit")) return <Zap size={15} className="text-amber-500" />;
  if (n.includes("telecom") || n.includes("mobile")) return <Zap size={15} className="text-blue-500" />;
  if (n.includes("certificate") || n.includes("caste") || n.includes("income")) return <Award size={15} className="text-purple-600" />;
  return <Layers size={15} className="text-slate-600" />;
}

export const APINICE_SERVICE_IDS = new Set([
  "SVC-RC-PRINT",
  "SVC-DL-PRINT",
  "SVC-RATION-PRINT",
  "SVC-VEHICLE-CHALLAN",
  "SVC-ABHA-CARD",
  "SVC-VOTER-VERIFY",
  "SVC-VOTER-PDF",
  "SVC-VOTER-MOBILE-LINK",
  "SVC-LL-PDF",
  "SVC-LL-PASS-BOT",
  "SVC-CHASSIS-TO-RC",
  "SVC-RC-TO-MOBILE",
  "SVC-ESHRAM-CARD",
  "SVC-AADHAAR-PVC",
  "SVC-AGRISTACK-FARMER",
  "SVC-UDYOG-AADHAAR",
  "SVC-NPCI-STATUS",
  "SVC-GST-DETAILS",
  "SVC-PASSPORT-VERIFY",
  "SVC-IFSC-DETAILS",
  "SVC-ELECTRIC-BILL",
  "SVC-PAN-FIND",
  "SVC-PAN-DETAILS",
  "SVC-VOTER-MANUAL-PDF",
  "SVC-AADHAAR-MANUAL",
  "SVC-PAN-PRINT-V2",
  "SVC-GST-TO-PAN",
  "SVC-PAN-TO-GST",
  "SVC-PAN-TO-AADHAAR",
  "SVC-MOBILE-TO-RC",
  "SVC-PAN-ADDRESS-DETAILS",
  "SVC-PAN-OCR",
  // 40 new services
  "SVC-DL-TO-MOBILE",
  "SVC-DL-TO-MOBILE-AKFAST",
  "SVC-CHALLAN-MOBILE",
  "SVC-CHALLAN-DETAILS",
  "SVC-DL-ADVANCE",
  "SVC-DL-PDF-BLUE",
  "SVC-DL-PDF-WHITE",
  "SVC-RC-DETAILS-VERIFY",
  "SVC-RC-PDF-DOWNLOAD",
  "SVC-RC-PRINT-OTHER",
  "SVC-VEHICLE-RC-PDF-V2",
  "SVC-NSDL-ACCOUNT-OPENING",
  "SVC-MCA-CIN-SEARCH",
  "SVC-DIN-VERIFICATION",
  "SVC-TIN-VERIFICATION",
  "SVC-MOBILE-TO-MULTI-ACCOUNT",
  "SVC-MOBILE-TO-MULTI-BANK-AKFAST",
  "SVC-MOBILE-TO-IFSC-ACCOUNT",
  "SVC-AADHAAR-PAN-LINK-CHECK",
  "SVC-MOBILE-TO-PAN-LINK",
  "SVC-PAN-TO-BANK-LINK",
  "SVC-AADHAAR-TO-PAN-V2",
  "SVC-MASK-PAN-VERIFICATION",
  "SVC-PAN-TO-DETAILS",
  "SVC-AADHAAR-MASKING",
  "SVC-MASK-AADHAAR-VERIFICATION",
  "SVC-UP-RATION-TO-AADHAAR",
  "SVC-NPCI-STATUS-AKFAST",
  "SVC-ESHRAM-MOBILE-UPDATE",
  "SVC-UID-TO-FULL-DETAILS",
  "SVC-RATION-PDF-BY-AADHAAR",
  "SVC-RATION-PDF-BY-RATION",
  "SVC-RATION-TO-AADHAAR-ALL",
  "SVC-RATION-TO-UID-ALL-V2",
  "SVC-AGRISTACK-FARMER-STATUS",
  "SVC-FARMER-PDF-AKFAST",
  "SVC-RTPS-CERTIFICATE-BR",
  "SVC-VOTER-LINK-REQUEST-NEXT",
  "SVC-MOBILE-DETAILS-FIND",
  "SVC-MOBILE-NUMBER-INFO",
]);

export const isApiniceService = (s: Service) =>
  (s as any).provider !== "manual" &&
  (APINICE_SERVICE_IDS.has(s.id) || (s as any).provider === "apinice" || s.id.startsWith("SVC-"));

