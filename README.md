# WebTern Billing Management System

Full-stack Billing, POS, Inventory, Customer, and WhatsApp Invoicing platform built with **React + TypeScript + Vite + Tailwind CSS**, **FastAPI + SQLAlchemy + PostgreSQL (Supabase)**, and **whatsapp-web.js**.

## Features

- **Overview Dashboard**: Live revenue, payment success rate, average bill, pending/void rate, monthly revenue bar chart, payment method donut chart, customer locations, and stock health monitor.
- **Billing / POS**: Fast cart & checkout, percentage-based discount (capped at 12%), multiple payment methods, and automatic invoice generation.
- **Invoices**: Invoice list, search, detailed view popup, PDF generation, WhatsApp invoice delivery, and one-click **Mark as Paid** for pending/partial invoices.
- **Inventory / Products**: Product CRUD, low-stock alerts (`< 20` qty) in the navbar notification bell, **CSV Template** download, and **Bulk CSV** import.
- **Customers**: Customer CRUD with Date of Birth (`dob`), phone, email, and address.
- **Reports & Settings**: Revenue breakdown, business settings, and Admin staff management (RBAC via Supabase Auth + FastAPI JWT).
- **Dark & Light Mode**: Persistent theme toggle across all pages.

## Project Structure

```text
Billing/
├── backend/           # FastAPI + SQLAlchemy + Alembic
├── frontend/          # React + TypeScript + Vite + Tailwind CSS
├── whatsapp-service/  # Node.js WhatsApp Web service
└── start_all.bat      # Windows one-click launcher for all 3 services
```

## Setup

### 1. Environment Variables
Copy the example files and fill in your credentials (never commit `.env` files):

- `backend/.env` (see `backend/.env.example`)
- `frontend/.env` (see `frontend/.env.example`)

### 2. Backend
```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### 3. Frontend
```bash
cd frontend
pnpm install
pnpm run dev
```

### 4. WhatsApp Service
```bash
cd whatsapp-service
npm install
npm start
```

### Quick Start (Windows)
Run `start_all.bat` from the root directory to launch Backend, Frontend, and WhatsApp Service together.
