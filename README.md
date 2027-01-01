# WebTern Billing Management System

Full-stack Billing, POS, Inventory, Customer, and WhatsApp Invoicing platform built with **React + TypeScript + Vite + Tailwind CSS**, **FastAPI + SQLAlchemy + PostgreSQL (Supabase)**, and **whatsapp-web.js**.

Screenshots:

<img width="917" height="637" alt="image" src="https://github.com/user-attachments/assets/995179c6-c7a2-43de-a86f-6cd6a5fe5ec3" />
<img width="898" height="698" alt="image" src="https://github.com/user-attachments/assets/ac041f10-829e-4fbf-9c2d-33dc7e59b795" />
<img width="902" height="467" alt="image" src="https://github.com/user-attachments/assets/5e14d515-a78f-4b2d-9f33-ed82683fbd67" />
<img width="902" height="437" alt="image" src="https://github.com/user-attachments/assets/0a903bb8-a5f8-49b9-a898-b78f27830a3a" />
<img width="901" height="490" alt="image" src="https://github.com/user-attachments/assets/5954f985-21c3-4636-9816-98963efcd9a8" />
<img width="903" height="500" alt="image" src="https://github.com/user-attachments/assets/5d4821a8-7bc9-46f2-a094-a8d078b233d1" />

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
