import { api } from "@/lib/api";
import type {
  AuthUser,
  Challan,
  Client,
  ClientProfileResponse,
  CompanyProfile,
  CreditNote,
  DashboardStats,
  Estimate,
  Invoice,
  LoginResponse,
  PageResponse,
  Project,
  Purchase,
  PurchaseStats,
  WorkCompletionCertificate,
} from "@/types";

export const authApi = {
  login: async (username: string, password: string): Promise<LoginResponse> => {
    const { data } = await api.post<LoginResponse>("/auth/login", { username, password });
    localStorage.setItem("jmd_token", data.token);
    localStorage.setItem("jmd_user", JSON.stringify({ id: data.id, username: data.username, role: data.role }));
    return data;
  },
  logout: () => {
    localStorage.removeItem("jmd_token");
    localStorage.removeItem("jmd_user");
    window.location.replace("/login");
  },
  currentUser: (): AuthUser | null => {
    try {
      const raw = localStorage.getItem("jmd_user");
      return raw ? (JSON.parse(raw) as AuthUser) : null;
    } catch {
      return null;
    }
  },
  isAuthenticated: (): boolean => {
    const token = localStorage.getItem("jmd_token");
    if (!token) return false;
    try {
      const payload = JSON.parse(atob(token.split(".")[1]));
      return !payload.exp || payload.exp > Math.floor(Date.now() / 1000);
    } catch {
      return false;
    }
  },
  listUsers: async () => (await api.get<AuthUser[]>("/auth/users")).data,
  register: async (payload: { username: string; password: string; role: string }) =>
    (await api.post<AuthUser>("/auth/register", payload)).data,
  deleteUser: async (id: string) => api.delete(`/auth/users/${id}`),
  verifyPassword: async (password: string) =>
    (await api.post<{ success: boolean }>("/auth/verify-password", { password })).data,
  updateMe: async (payload: { username?: string; currentPassword: string; newPassword?: string }) => {
    const { data } = await api.put<{ token: string; username: string; role: string; message: string }>("/auth/me", payload);
    if (data.token) {
      localStorage.setItem("jmd_token", data.token);
      localStorage.setItem("jmd_user", JSON.stringify({ username: data.username, role: data.role }));
    }
    return data;
  },
};

export const companyApi = {
  get: async () => (await api.get<CompanyProfile>("/company")).data,
  save: async (payload: CompanyProfile) => (await api.post<CompanyProfile>("/company", payload)).data,
};

export const dashboardApi = {
  stats: async (force = false) =>
    (await api.get<DashboardStats>("/dashboard/stats", { params: force ? { force: true } : undefined })).data,
};

export const clientApi = {
  list: async () => (await api.get<Client[]>("/clients")).data,
  get: async (id: string) => (await api.get<Client>(`/clients/${id}`)).data,
  profile: async (id: string) => (await api.get<ClientProfileResponse>(`/clients/${id}/profile`)).data,
  create: async (payload: Partial<Client>) => (await api.post<Client>("/clients", payload)).data,
  update: async (id: string, payload: Partial<Client>) => (await api.put<Client>(`/clients/${id}`, payload)).data,
  delete: async (id: string) => api.delete(`/clients/${id}`),
};

export const estimateApi = {
  list: async () => (await api.get<Estimate[]>("/estimates")).data,
  nextNumber: async () => (await api.get<{ nextNumber: string }>("/estimates/next-number")).data.nextNumber,
  get: async (id: string) => (await api.get<Estimate>(`/estimates/${id}`)).data,
  create: async (payload: Partial<Estimate>) => (await api.post<Estimate>("/estimates", payload)).data,
  update: async (id: string, payload: Partial<Estimate>) => (await api.put<Estimate>(`/estimates/${id}`, payload)).data,
  delete: async (id: string) => api.delete(`/estimates/${id}`),
  pdf: async (id: string) => (await api.get(`/estimates/${id}/pdf`, { responseType: "blob" })).data as Blob,
};

export const challanApi = {
  list: async () => (await api.get<Challan[]>("/challans")).data,
  nextNumber: async () => (await api.get<{ nextNumber: string }>("/challans/next-number")).data.nextNumber,
  get: async (id: string) => (await api.get<Challan>(`/challans/${id}`)).data,
  create: async (payload: Partial<Challan>) => (await api.post<Challan>("/challans", payload)).data,
  update: async (id: string, payload: Partial<Challan>) => (await api.put<Challan>(`/challans/${id}`, payload)).data,
  delete: async (id: string) => api.delete(`/challans/${id}`),
  pdf: async (id: string) => (await api.get(`/challans/${id}/pdf`, { responseType: "blob" })).data as Blob,
};

export const invoiceApi = {
  list: async () => (await api.get<Invoice[]>("/invoices")).data,
  search: async (params: Record<string, string | number | undefined>) =>
    (await api.get<PageResponse<Invoice>>("/invoices/search", { params })).data,
  nextNumber: async () => (await api.get<{ nextNumber: string }>("/invoices/next-number")).data.nextNumber,
  get: async (id: string) => (await api.get<Invoice>(`/invoices/${id}`)).data,
  create: async (payload: Partial<Invoice>) => (await api.post<Invoice>("/invoices", payload)).data,
  update: async (id: string, payload: Partial<Invoice>) => (await api.put<Invoice>(`/invoices/${id}`, payload)).data,
  delete: async (id: string) => api.delete(`/invoices/${id}`),
  pdf: async (id: string) => (await api.get(`/invoices/${id}/pdf`, { responseType: "blob" })).data as Blob,
  ewayJson: async (id: string) => (await api.get(`/invoices/${id}/eway-json`, { responseType: "blob" })).data as Blob,
  updateEwayBill: async (id: string, ewayBillNo: string) =>
    (await api.patch<Invoice>(`/invoices/${id}/eway-bill`, { ewayBillNo })).data,
  recordPayment: async (id: string, amountPaid: number, status?: string) =>
    (await api.patch<Invoice>(`/invoices/${id}/payment`, { amountPaid, status })).data,
  sendEmail: async (id: string, formData: FormData) =>
    (await api.post(`/invoices/${id}/email`, formData, { headers: { "Content-Type": "multipart/form-data" } })).data,
  uploadAttachments: async (id: string, files: File[]) => {
    const fd = new FormData();
    files.forEach((f) => fd.append("files", f));
    return (await api.post(`/invoices/${id}/attachments`, fd, { headers: { "Content-Type": "multipart/form-data" } })).data;
  },
};

export const creditNoteApi = {
  list: async () => (await api.get<CreditNote[]>("/credit-notes")).data,
  nextNumber: async () => (await api.get<{ nextNumber: string }>("/credit-notes/next-number")).data.nextNumber,
  get: async (id: string) => (await api.get<CreditNote>(`/credit-notes/${id}`)).data,
  create: async (payload: Partial<CreditNote>) => (await api.post<CreditNote>("/credit-notes", payload)).data,
  update: async (id: string, payload: Partial<CreditNote>) => (await api.put<CreditNote>(`/credit-notes/${id}`, payload)).data,
  delete: async (id: string) => api.delete(`/credit-notes/${id}`),
  pdf: async (id: string) => (await api.get(`/credit-notes/${id}/pdf`, { responseType: "blob" })).data as Blob,
};

export const wccApi = {
  list: async () => (await api.get<WorkCompletionCertificate[]>("/wcc")).data,
  nextNumber: async () => (await api.get<{ nextNumber: string }>("/wcc/next-number")).data.nextNumber,
  get: async (id: string) => (await api.get<WorkCompletionCertificate>(`/wcc/${id}`)).data,
  create: async (payload: Partial<WorkCompletionCertificate>) =>
    (await api.post<WorkCompletionCertificate>("/wcc", payload)).data,
  update: async (id: string, payload: Partial<WorkCompletionCertificate>) =>
    (await api.put<WorkCompletionCertificate>(`/wcc/${id}`, payload)).data,
  delete: async (id: string) => api.delete(`/wcc/${id}`),
  pdf: async (id: string) => (await api.get(`/wcc/${id}/pdf`, { responseType: "blob" })).data as Blob,
};

export const convertApi = {
  estimateToChallan: async (id: string) => (await api.post<Challan>(`/convert/estimates/${id}/to-challan`)).data,
  estimateToInvoice: async (id: string) => (await api.post<Invoice>(`/convert/estimates/${id}/to-invoice`)).data,
  challanToInvoice: async (id: string) => (await api.post<Invoice>(`/convert/challans/${id}/to-invoice`)).data,
  challanToWcc: async (id: string) => (await api.post<WorkCompletionCertificate>(`/convert/challans/${id}/to-wcc`)).data,
  invoiceToCreditNote: async (id: string) => (await api.post<CreditNote>(`/convert/invoices/${id}/to-credit-note`)).data,
  invoiceToWcc: async (id: string) => (await api.post<WorkCompletionCertificate>(`/convert/invoices/${id}/to-wcc`)).data,
};

export const purchaseApi = {
  list: async () => (await api.get<Purchase[]>("/purchases")).data,
  stats: async (month?: number, year?: number) =>
    (await api.get<PurchaseStats>("/purchases/stats", { params: { month, year } })).data,
  create: async (payload: Partial<Purchase>) => (await api.post<Purchase>("/purchases", payload)).data,
  update: async (id: string, payload: Partial<Purchase>) => (await api.put<Purchase>(`/purchases/${id}`, payload)).data,
  delete: async (id: string) => api.delete(`/purchases/${id}`),
};

export const projectApi = {
  byClient: async (clientId: string) => (await api.get<Project[]>(`/projects/client/${clientId}`)).data,
  create: async (payload: Partial<Project>) => (await api.post<Project>("/projects", payload)).data,
  addDocument: async (projectId: string, doc: { name: string; url: string; type: string }) =>
    (await api.post<Project>(`/projects/${projectId}/documents`, doc)).data,
  removeDocument: async (projectId: string, fileId: string) =>
    (await api.delete<Project>(`/projects/${projectId}/documents/${fileId}`)).data,
  delete: async (id: string) => api.delete(`/projects/${id}`),
};
