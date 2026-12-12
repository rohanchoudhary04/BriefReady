# BriefReady — AI-Powered Project Requirement Clarification Platform

BriefReady converts vague, unstructured client ideas into crystal-clear, engineering-ready project briefs, clarification questionnaires, and trackable deliverables checklists.

---

## Key Features

* **Guest Demo Experience (No Signup Required):** Hackathon judges and visitors can click **Continue as Guest** on the Landing, Login, or Signup pages to explore sample projects and run full workflows immediately without registration or API keys.
* **Create New Brief (`/app/new`):** Structured project intake with Zod validation, live description character counter (`30` char minimum), dynamic Expected Features builder, and `localStorage` draft save/restore.
* **AI Requirement Analysis (`/app/analysis`):** Detects confirmed requirements, missing information with priority levels, vague statements with suggested clarifications, project risks, implicit assumptions, and dynamic completeness score.
* **Smart Clarification Questions (`/app/questions`):** Dynamically generated questions grouped by category supporting Multiple Choice, Single Select, Multiple Select, Yes/No, and Text answers with custom inputs, optional skipping, and required validation.
* **Generated Project Brief (`/app/brief`):** Compiles original inputs, analysis, and clarification answers into a 10-section specification with inline editing, browser print layout, interactive Deliverables Checklist, and real multi-page vector PDF export (`jspdf`).
* **Dual-Mode AI Architecture (`Gemini AI` + `Demo Rule-Based Engine`):** Powered by Google Gemini (`@google/genai`) on the Express backend with automatic deterministic fallback if the API key is missing, times out, or fails—always transparently displaying the active mode.

---

## Technology Stack

* **Frontend (`client/`):** React 19, TypeScript, Vite 7, Tailwind CSS v4, Radix UI / shadcn-compatible primitives, Lucide React, React Router v7, Recharts, Zod, jsPDF + jsPDF-AutoTable
* **Backend (`server/`):** Node.js, Express 5, TypeScript, `@google/genai`, Zod, Helmet, CORS, Express Rate Limit
* **Testing:** Vitest + Supertest

---

## Project Structure

```text
├── client/                  # React + Vite frontend (deploy to Vercel)
│   ├── src/
│   │   ├── components/      # Reusable UI, auth, landing, dashboard, analysis, questions, brief
│   │   ├── context/         # AuthContext, WorkspaceSearchContext, ProjectBriefContext
│   │   ├── data/            # Clearly labeled Guest Demo sample projects
│   │   ├── pages/           # Landing, Login, Signup, Dashboard, Projects, New, Analysis, Questions, Brief, Deliverables, Settings, Help
│   │   ├── services/        # aiService (backend + fallback), rule-based engines, briefPdfExport
│   │   └── types/           # TypeScript interfaces & Zod schemas
│   └── vercel.json          # SPA routing rewrite for nested routes
├── server/                  # Express + Gemini backend (deploy to Render)
│   └── src/
│       ├── config/          # Zod-validated env config
│       ├── routes/          # /api/health, /api/ai/*
│       ├── schemas/         # Request & Gemini JSON output schemas
│       └── services/        # geminiClient, aiPrompts, aiService
├── render.yaml              # Render deployment blueprint for server/
├── .env.example             # Full environment variable reference
└── package.json             # npm workspaces & scripts
```

---

## Local Setup Instructions

1. **Install dependencies** from the repository root:
   ```bash
   npm install
   ```
2. **Configure environment variables:**
   * Copy `server/.env.example` to `server/.env` and optionally add your Google Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey):
     ```env
     PORT=5000
     CLIENT_ORIGIN=http://localhost:5173
     GEMINI_API_KEY=your_api_key_here
     GEMINI_MODEL=gemini-2.5-flash
     AI_TIMEOUT_MS=25000
     ```
   * Leave `client/.env` unset locally so Vite proxies `/api/*` directly to `http://localhost:5000`.
3. **Run frontend and backend together:**
   ```bash
   npm run dev
   ```
   * Frontend: `http://localhost:5173`
   * Backend health check: `http://localhost:5000/api/health`
4. **Run checks & tests:**
   ```bash
   npm run test:server
   npm run typecheck
   npm run lint
   npm run build
   ```

---

## Environment Variables

| Scope | Variable | Required | Description |
| :--- | :--- | :--- | :--- |
| Backend (`server`) | `GEMINI_API_KEY` | Optional (Recommended) | Server-side Google Gemini API key. If omitted, frontend automatically uses Demo Rule-Based Engine. |
| Backend (`server`) | `CLIENT_ORIGIN` | Yes (Production) | Deployed Vercel frontend origin (e.g. `https://briefready.vercel.app`). |
| Backend (`server`) | `PORT` | Auto on Render | Server port (`5000` locally; provided automatically by Render). |
| Backend (`server`) | `GEMINI_MODEL` | Optional | Defaults to `gemini-2.5-flash`. |
| Backend (`server`) | `AI_TIMEOUT_MS` | Optional | Defaults to `25000`. |
| Frontend (`client`) | `VITE_API_URL` | Yes (Production) | Deployed Render backend URL (e.g. `https://briefready-api.onrender.com`). Leave empty locally. |

---

## Guest Demo Instructions (For Hackathon Judges)

1. Open the app and click **Continue as Guest** (on the Landing, Login, or Signup page) to enter `/app/dashboard` immediately without creating an account.
2. Explore pre-loaded sample projects (**E-commerce Website**, **College Management System**, **Food Delivery Application**, **Portfolio Website**) marked clearly as **Sample Demo Content**.
3. Click **+ Create New Brief** (or **Load Sample Idea**) -> **Analyze Requirements** -> **Generate Clarification Questions** -> **Generate Project Brief**.
4. Test **Edit Brief**, **Deliverables Checklist**, **Print Brief**, and **Download PDF**.
5. Check **Settings** (`/app/settings`) at any time to verify live backend health and whether `Gemini AI` or `Demo Rule-Based Engine` is active.

---

## Deployment Guide

### 1. Deploy Backend on Render

1. Push this repository to GitHub (verify `.env` files are ignored and never committed).
2. In **Render**, click **New + -> Web Service** (or **Blueprint** using `render.yaml`) and connect your GitHub repo.
3. Configure service settings:
   * **Root Directory:** `server`
   * **Build Command:** `npm install && npm run build`
   * **Start Command:** `npm start`
   * **Health Check Path:** `/api/health`
4. Add Environment Variables on Render:
   * `GEMINI_API_KEY` = *(your Google AI Studio key)*
   * `GEMINI_MODEL` = `gemini-2.5-flash`
   * `AI_TIMEOUT_MS` = `25000`
   * `CLIENT_ORIGIN` = *(add your Vercel URL after Step 2, e.g. `https://briefready.vercel.app`)*
5. Deploy and verify `https://<your-render-service>.onrender.com/api/health` returns `{ "ok": true, "status": "healthy" }`.

### 2. Deploy Frontend on Vercel

1. In **Vercel**, click **Add New -> Project** and import the same GitHub repository.
2. Configure Project Settings:
   * **Framework Preset:** `Vite`
   * **Root Directory:** `client`
   * **Build Command:** `npm run build`
   * **Output Directory:** `dist`
3. Add Environment Variable on Vercel:
   * `VITE_API_URL` = `https://<your-render-service>.onrender.com`
4. Deploy. `client/vercel.json` automatically handles SPA rewrites so refreshing nested routes like `/app/dashboard` or `/app/brief` will never 404.
5. Copy your live Vercel URL and set it as `CLIENT_ORIGIN` on Render, then redeploy/restart the Render service so CORS permits requests from your Vercel domain.

---

## Screenshots

* _Landing Page (`/`): Hero, Feature Cards, and Interactive Product Preview_
* _Dashboard (`/app/dashboard`): Guest Demo Metrics, Recent Projects Table, and Requirement Clarity Chart_
* _AI Requirement Analysis (`/app/analysis`): Confirmed, Missing, Unclear Requirements & Completeness Score_
* _Clarification Questions (`/app/questions`): Categorized Multi-Type Q&A & Progress Tracker_
* _Generated Project Brief (`/app/brief`): 10-Section Specification, Deliverables Checklist & PDF Export_
