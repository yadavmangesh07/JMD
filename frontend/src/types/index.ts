export type UserRole = "ADMIN" | "USER";

export interface AuthUser {
  id?: string;
  username: string;
  role: UserRole;
  createdBy?: string;
  createdAt?: string;
}

export interface LoginResponse {
  token: string;
  username: string;
  role: UserRole;
  id: string;
}

export interface CompanyProfile {
  id?: string;
  companyName: string;
  address: string;
  pincode?: string;
  state?: string;
  stateCode?: string;
  phone?: string;
  secondaryPhone?: string;
  email?: string;
  secondaryEmail?: string;
  website?: string;
  gstin?: string;
  udyamRegNo?: string;
  bankName?: string;
  accountName?: string;
  accountNumber?: string;
  ifscCode?: string;
  branch?: string;
  logoUrl?: string;
  signatureUrl?: string;
}

export interface Client {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  shippingAddress?: string;
  notes?: string;
  pincode?: string;
  gstin?: string;
  state?: string;
  stateCode?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type DocType = "ESTIMATE" | "CHALLAN" | "INVOICE" | "CREDIT_NOTE" | "WCC";

export interface DocumentRef {
  type: DocType;
  id: string;
  docNo: string;
  linkedAt?: string;
}

export interface LineItem {
  description: string;
  hsnCode?: string;
  uom?: string;
  size?: string;
  qty: number;
  rate: number;
  taxRate: number;
  amount?: number;
}

export interface Attachment {
  filename: string;
  originalName: string;
  url: string;
  contentType: string;
  size: number;
  uploadedAt: string;
}

export interface Estimate {
  id?: string;
  estimateNo: string;
  estimateDate: string;
  validUntil?: string;
  clientId: string;
  clientName: string;
  billingAddress?: string;
  shippingAddress?: string;
  clientGst?: string;
  clientState?: string;
  clientStateCode?: string;
  attention?: string;
  subject?: string;
  notes?: string;
  items: LineItem[];
  interState?: boolean;
  subtotal?: number;
  cgstAmount?: number;
  sgstAmount?: number;
  igstAmount?: number;
  taxAmount?: number;
  roundOff?: number;
  total?: number;
  status: "DRAFT" | "SENT" | "APPROVED" | "REJECTED" | "CONVERTED";
  convertedTo?: DocumentRef[];
  createdAt?: string;
  updatedAt?: string;
}

export interface Challan {
  id?: string;
  challanNo: string;
  challanDate: string;
  orderNo?: string;
  orderDate?: string;
  vehicleNo?: string;
  transportMode?: string;
  clientId: string;
  clientName: string;
  clientAddress?: string;
  clientGst?: string;
  clientState?: string;
  clientStateCode?: string;
  contactPerson?: string;
  notes?: string;
  status: "DISPATCHED" | "DELIVERED" | "INVOICED";
  items: LineItem[];
  sourceRef?: DocumentRef;
  convertedTo?: DocumentRef[];
  createdAt?: string;
  updatedAt?: string;
}

export interface Invoice {
  id?: string;
  invoiceNo: string;
  issuedAt: string;
  dueDate?: string;
  status: "DRAFT" | "PENDING" | "UNPAID" | "PARTIAL" | "PAID";
  clientId: string;
  clientName: string;
  clientEmail?: string;
  billingAddress?: string;
  shippingAddress?: string;
  clientGst?: string;
  clientState?: string;
  clientStateCode?: string;
  clientPincode?: string;
  ewayBillNo?: string;
  transportMode?: string;
  challanNo?: string;
  challanDate?: string;
  poNumber?: string;
  poDate?: string;
  notes?: string;
  items: LineItem[];
  interState?: boolean;
  subtotal?: number;
  cgstAmount?: number;
  sgstAmount?: number;
  igstAmount?: number;
  tax?: number;
  roundOff?: number;
  total?: number;
  amountPaid?: number;
  attachments?: Attachment[];
  sourceRef?: DocumentRef;
  convertedTo?: DocumentRef[];
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreditNote {
  id?: string;
  creditNoteNo: string;
  creditNoteDate: string;
  status: "DRAFT" | "ISSUED" | "ADJUSTED";
  reason?: string;
  billReferenceNo: string;
  billReferenceDate?: string;
  poNumber?: string;
  poDate?: string;
  transportMode?: string;
  ewayBillNo?: string;
  scnNo?: string;
  clientId: string;
  clientName: string;
  billingAddress?: string;
  shippingAddress?: string;
  clientGst?: string;
  clientState?: string;
  clientStateCode?: string;
  items: LineItem[];
  interState?: boolean;
  subtotal?: number;
  cgstAmount?: number;
  sgstAmount?: number;
  igstAmount?: number;
  taxAmount?: number;
  roundOff?: number;
  totalAmount?: number;
  rupeesInWords?: string;
  sourceRef?: DocumentRef;
  createdAt?: string;
  updatedAt?: string;
}

export interface WccItem {
  srNo: string;
  activity: string;
  qty: string;
}

export interface WorkCompletionCertificate {
  id?: string;
  refNo: string;
  certificateDate: string;
  storeName: string;
  projectLocation?: string;
  poNo?: string;
  poDate?: string;
  gstin?: string;
  remarks?: string;
  clientId?: string;
  clientName: string;
  companyName?: string;
  items: WccItem[];
  sourceRef?: DocumentRef;
  createdAt?: string;
  updatedAt?: string;
}

export interface Purchase {
  id?: string;
  storeName: string;
  invoiceNo?: string;
  invoiceDate: string;
  totalAmount: number;
  amountPaid: number;
  paymentMode?: string;
  paymentDate?: string;
  status?: "PAID" | "PARTIAL" | "UNPAID";
  notes?: string;
  remarks?: string;
  createdBy?: string;
}

export interface PurchaseStats {
  monthly: { totalExpense: number; totalPaid: number; totalUnpaid: number };
  yearly: { totalExpense: number; totalPaid: number; totalUnpaid: number; financialYear: string };
}

export interface ProjectDocument {
  fileId: string;
  name: string;
  url: string;
  type: string;
  uploadedAt?: string;
}

export interface Project {
  id: string;
  clientId: string;
  title: string;
  description?: string;
  status: "ONGOING" | "COMPLETED" | "ARCHIVED";
  documents: ProjectDocument[];
  createdAt?: string;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
}

export interface DashboardStats {
  totalRevenue: number;
  netRevenue: number;
  collectedAmount: number;
  pendingAmount: number;
  totalPurchases: number;
  totalCredits: number;
  totalClients: number;
  totalInvoices: number;
  totalEstimates: number;
  totalChallans: number;
  totalCreditNotes: number;
  totalWcc: number;
  monthlyStats: { month: string; revenue: number; expense: number }[];
  recentInvoices: Invoice[];
  pipeline: { stage: string; count: number }[];
}

export interface ClientProfileResponse {
  client: Client;
  stats: {
    totalBilled: number;
    totalCredits: number;
    netBilled: number;
    pendingAmount: number;
    invoiceCount: number;
    estimateCount: number;
    challanCount: number;
    creditNoteCount: number;
    wccCount: number;
    projectCount: number;
  };
  invoices: Invoice[];
  estimates: Estimate[];
  challans: Challan[];
  creditNotes: CreditNote[];
  certificates: WorkCompletionCertificate[];
  projects: Project[];
}
