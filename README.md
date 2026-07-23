# Employee Biz Hub

A multi-tenant employee management system built with React, TypeScript, Vite, Tailwind CSS, shadcn/ui, and Supabase. It provides separate **Admin** and **Employee** portals for workforce management, attendance tracking, leave requests, payroll, documents, reports, and a built-in POS module.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Project Structure](#project-structure)
- [Authentication](#authentication)
- [Database & Migrations](#database--migrations)
- [Scripts](#scripts)
- [Testing](#testing)

---

## Features

### Admin Portal

- **Dashboard** — workforce snapshot (employees, attendance, leaves, payroll)
- **Employees** — CRUD management with role assignment
- **Attendance** — daily attendance tracking
- **Leave Requests** — review and approve/reject leave
- **Payroll** — salary management
- **Documents** — employee document management and expiry tracking
- **Announcements** — company-wide notifications
- **Reports** — business and workforce analytics
- **POS Module** — point-of-sale, stock management, sales tracker, stock count
- **Settings** — company, system, and subscription management

### Employee Portal

- **Dashboard** — personal attendance overview, leave balance, quick links
- **Attendance** — view and filter attendance history, export reports
- **Leave** — apply for leave, track status
- **Documents** — view and manage personal documents
- **Profile** — update phone, photo, and email
- **Notifications** — announcements and alerts

### Infrastructure

- **Multi-tenancy** — company-level data isolation
- **Role-based access** — Super Admin, Admin, Manager, Employee
- **Company registration** — self-service onboarding with plan selection

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18 + TypeScript |
| Build Tool | Vite |
| Styling | Tailwind CSS + shadcn/ui + Radix UI |
| Routing | React Router v6 |
| State / Data | React Query (TanStack) + Context API |
| Backend | Supabase (PostgreSQL + Auth + Edge Functions) |
| Utilities | Lucide React, date-fns, Recharts, xlsx, jsPDF |

---

## Prerequisites

- Node.js >= 18
- npm
- A Supabase project (local or cloud)

---

## Getting Started

1. Clone the repository:
   ```sh
   git clone <YOUR_GIT_URL>
   cd employee-biz-hub
   ```

2. Install dependencies:
   ```sh
   npm i
   ```

3. Configure environment variables (see below).

4. Start the development server:
   ```sh
   npm run dev
   ```

5. Open `http://localhost:5173` in your browser.

---

## Environment Variables

Create a `.env` file in the project root:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

> The app reads Supabase config from `src/integrations/supabase/client.ts`. Missing variables will throw at startup.

---

## Project Structure

```
src/
  App.tsx                      # Root component with routing
  integrations/supabase/
    client.ts                  # Supabase + anonSupabase clients
    types.ts                   # Database type definitions
  pages/
    Auth.tsx                   # Login (admin + employee)
    RegisterCompany.tsx        # Company onboarding
    Dashboard.tsx              # Admin dashboard
    Employees.tsx              # Employee management
    Attendance.tsx             # Admin attendance
    LeaveRequests.tsx          # Leave management
    Payroll.tsx                # Payroll
    Documents.tsx              # Document management
    Announcements.tsx          # Announcements
    Reports.tsx                # Reporting / analytics
    pos/
      POSLayout.tsx            # POS shell
      POS.tsx                  # Point of sale
      StockManagement.tsx      # Stock management
      SalesTracker.tsx         # Sales tracking
      StockCount.tsx           # Stock count
    employee/
      Dashboard.tsx            # Employee dashboard
      Attendance.tsx           # Employee attendance
      Leave.tsx                # Employee leave
      Documents.tsx            # Employee documents
      Profile.tsx              # Employee profile
      Notifications.tsx        # Notifications
  context/
    EmployeeContext.tsx         # Employee state
    CompanyContext.tsx          # Company state
    SystemSettingsContext.tsx   # Settings state
  hooks/
    useEmployeeSession.ts      # Employee session (sessionStorage)
  lib/
    employeeApi.ts             # Employee data functions (attendance, leave, docs)
  components/
    Layout.tsx                 # Admin layout shell
    EmployeeLayout.tsx         # Employee layout shell
    ProtectedRoute.tsx         # Auth guard
```

---

## Authentication

Two login flows are implemented:

1. **Admin / Super Admin** — uses Supabase Auth (`signInWithPassword`). Roles are checked via the `user_roles` table.
2. **Employee** — direct lookup against the `employees` table using employee ID or name + phone. No Supabase Auth account is required for employees.

Sessions are stored in `localStorage` (admins) and `sessionStorage` (employees).

---

## Database & Migrations

Supabase migrations are located in `supabase/migrations/`. Key areas:

- Multi-tenant company isolation (`company_id`)
- Employee redesign (`employees` table updates)
- Auth & owner bootstrap (`user_roles`, global owner)
- RLS fixes and bootstrap functions

Run migrations with the Supabase CLI:

```sh
supabase migration up
```

---

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Production build |
| `npm run build:dev` | Development build |
| `npm run lint` | Run ESLint |
| `npm run preview` | Preview production build |
| `npm run test` | Run tests once |
| `npm run test:watch` | Run tests in watch mode |

---

## Testing

Tests use Vitest with React Testing Library:

```sh
npm run test
```

---

## License

Private — All rights reserved.
