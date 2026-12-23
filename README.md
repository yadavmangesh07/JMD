# JMD Decor Studio — Billing & Document Lifecycle Platform (v2)

Clean monorepo rebuild of the JMD Decor billing system featuring:

- **Hardened Backend** (`backend/`): Spring Boot 3.2.5 (Java 21), MongoDB, JJWT 0.12.5, RBAC (`ADMIN`/`USER`), exact `BigDecimal` GST engine (auto CGST+SGST vs. IGST + fractional quantities), atomic FY numbering (`JMD/2026-27/001`), unified OpenPDF engine, fixed E-Way Bill JSON generator, responsive Thymeleaf invoice emailer, and 1-click document lifecycle conversion APIs (`/api/convert/**`).
- **Obsidian Architectural Studio Frontend** (`frontend/`): React 19, TypeScript, Vite 7, Tailwind CSS, Framer Motion, Recharts, unified line-item studio, `⌘K` Command Palette, and live split-screen PDF preview.

## Quick Start

### 1. Environment
Copy `.env.example` and configure `MONGODB_URI`, `JWT_SECRET`, SMTP credentials, and frontend `VITE_*` variables.

### 2. Backend
```bash
cd backend
mvn spring-boot:run
```
Swagger UI: `http://localhost:8080/swagger-ui.html`

### 3. Frontend
```bash
cd frontend
npm install
npm run dev
```

## Document Lifecycle Conversion APIs
- `POST /api/convert/estimates/{id}/to-challan`
- `POST /api/convert/estimates/{id}/to-invoice`
- `POST /api/convert/challans/{id}/to-invoice`
- `POST /api/convert/challans/{id}/to-wcc`
- `POST /api/convert/invoices/{id}/to-credit-note`
- `POST /api/convert/invoices/{id}/to-wcc`

## Branch Workflow
1. `main` — verified baseline
2. `feat/01-backend-core` — backend API, security, GST engine, conversion engine, PDF/Email/E-Way
3. `feat/02-design-system` — obsidian design tokens, ambient canvas, UI primitives, shell
4. `feat/03-dashboard-clients` — login, dashboard, clients & 360° profile
5. `feat/04-document-lifecycle` — estimates, challans, invoices, credit notes, WCC
6. `feat/05-purchases-files-settings` — purchases, project vault, settings & RBAC
7. `feat/06-polish-qa` — live PDF preview drawer, responsive polish, deployment verification
