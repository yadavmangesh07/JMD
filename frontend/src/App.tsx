import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { Toaster } from "sonner";
import { Loader2 } from "lucide-react";
import { authApi } from "@/services/apiServices";
import { AppShell } from "@/components/layout/AppShell";
import LoginPage from "@/pages/auth/LoginPage";

const DashboardPage = lazy(() => import("@/pages/dashboard/DashboardPage"));
const ClientsPage = lazy(() => import("@/pages/clients/ClientsPage"));
const ClientProfilePage = lazy(() => import("@/pages/clients/ClientProfilePage"));
const EstimateListPage = lazy(() => import("@/pages/estimates/EstimateListPage"));
const EstimateFormPage = lazy(() => import("@/pages/estimates/EstimateFormPage"));
const ChallanListPage = lazy(() => import("@/pages/challans/ChallanListPage"));
const ChallanFormPage = lazy(() => import("@/pages/challans/ChallanFormPage"));
const InvoiceListPage = lazy(() => import("@/pages/invoices/InvoiceListPage"));
const InvoiceFormPage = lazy(() => import("@/pages/invoices/InvoiceFormPage"));
const CreditNoteListPage = lazy(() => import("@/pages/creditNotes/CreditNoteListPage"));
const CreditNoteFormPage = lazy(() => import("@/pages/creditNotes/CreditNoteFormPage"));
const WccListPage = lazy(() => import("@/pages/wcc/WccListPage"));
const WccFormPage = lazy(() => import("@/pages/wcc/WccFormPage"));
const PurchasesPage = lazy(() => import("@/pages/purchases/PurchasesPage"));
const FilesPage = lazy(() => import("@/pages/files/FilesPage"));
const ClientProjectsPage = lazy(() => import("@/pages/projects/ClientProjectsPage"));
const SettingsPage = lazy(() => import("@/pages/settings/SettingsPage"));

function ProtectedRoute() {
  const location = useLocation();
  if (!authApi.isAuthenticated()) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return <Outlet />;
}

function PageFallback() {
  return (
    <div className="flex min-h-[45vh] items-center justify-center">
      <Loader2 className="h-6 w-6 animate-spin text-[var(--accent)]" />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: "var(--plate)",
            border: "1px solid var(--accent)",
            color: "var(--plate-fg)",
            fontFamily: "var(--f-mono)",
            fontSize: "12px",
            borderRadius: "4px",
          },
        }}
      />
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<ProtectedRoute />}>
            <Route element={<AppShell />}>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<DashboardPage />} />

              <Route path="/clients" element={<ClientsPage />} />
              <Route path="/clients/:id" element={<ClientProfilePage />} />

              <Route path="/estimates" element={<EstimateListPage />} />
              <Route path="/estimates/new" element={<EstimateFormPage />} />
              <Route path="/estimates/:id/edit" element={<EstimateFormPage />} />

              <Route path="/challans" element={<ChallanListPage />} />
              <Route path="/challans/new" element={<ChallanFormPage />} />
              <Route path="/challans/:id/edit" element={<ChallanFormPage />} />

              <Route path="/invoices" element={<InvoiceListPage />} />
              <Route path="/invoices/new" element={<InvoiceFormPage />} />
              <Route path="/invoices/:id/edit" element={<InvoiceFormPage />} />

              <Route path="/credit-notes" element={<CreditNoteListPage />} />
              <Route path="/credit-notes/new" element={<CreditNoteFormPage />} />
              <Route path="/credit-notes/:id/edit" element={<CreditNoteFormPage />} />

              <Route path="/wcc" element={<WccListPage />} />
              <Route path="/wcc/new" element={<WccFormPage />} />
              <Route path="/wcc/:id/edit" element={<WccFormPage />} />

              <Route path="/purchases" element={<PurchasesPage />} />
              <Route path="/files" element={<FilesPage />} />
              <Route path="/files/:clientId" element={<ClientProjectsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
