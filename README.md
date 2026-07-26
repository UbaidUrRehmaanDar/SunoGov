# SunoGov 🇵🇰
### AI-Powered Civic Navigator for Pakistan

> **"Apni Baat, Sahi Jagah"** — Your Voice, Right Place

SunoGov helps Pakistani citizens cut through government bureaucracy. Describe your civic issue through voice, text, or an image — SunoGov identifies the responsible department, generates a professional complaint in Urdu and English, and gives you every official channel to submit it. In under a minute.

Built for the **Qwen Pakistan AI Buildathon 2026**.

---

## The Problem

Every day, thousands of Pakistanis deal with sewer overflows, electricity outages, broken roads, and garbage that never gets collected. Most complaints are never filed — not because people don't care, but because the process is confusing:

- Which department is responsible?
- Is there an online portal? A helpline?
- How do I write a proper complaint?
- What if I only speak Urdu?

SunoGov answers all of that instantly.

---

## Demo

> 🎤 *User speaks:* "Teen din se hamari gali mein gutter ka pani khara hai, Johar Town Lahore"

> ✅ *SunoGov:* Issue detected: **Sewer Leakage** | Department: **WASA Lahore** | Helpline: **15** | Complaint ready in Urdu + English

---

## Features

- **Multi-modal input** — text, voice (Urdu + English), or photo of the issue
- **Intelligent classification** — Qwen AI understands natural language including Roman Urdu
- **Deterministic routing** — department selection is always from a verified knowledge base, never hallucinated
- **Submission Hub** — official portal, app, helpline, email, office address, working hours
- **Bilingual complaints** — professional Urdu and English complaint letters, ready to copy or download
- **Reasoning Card** — shows exactly why a department was chosen, with confidence score
- **PDF export** — download complaint as a formatted, print-ready PDF

---

## Coverage

| | |
|---|---|
| 🏙️ Cities | 15 major Pakistani cities |
| 📋 Issue types | 42 civic issue categories |
| 🗣️ Languages | Urdu, English, Roman Urdu |
| ✅ Verified departments | All major civic authorities |

**Cities:** Lahore, Karachi, Islamabad, Rawalpindi, Faisalabad, Multan, Gujranwala, Sialkot, Bahawalpur, Peshawar, Quetta, Hyderabad, Sukkur, Abbottabad, Gilgit

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend + API | Next.js 14 (API Routes), Tailwind CSS, Motion |
| AI | Zen API (DeepSeek V4 Flash Free — unlimited, no rate limits) |
| Vision | Qwen Vision (image-based complaint input) |
| Voice | Web Speech API (browser-native, Urdu supported) |
| Knowledge Base | Verified JSON (departments, issues, aliases) |
| Deployment | Vercel (all-in-one, always on) |

---

## How It Works

```
User Input (text / voice / image)
          ↓
    Qwen AI — classifies issue_id + city
          ↓
  Backend — deterministic routing via JSON KB
          ↓
  Department + Submission Hub + Complaint
          ↓
      User submits to government
```

Qwen handles language understanding. The knowledge base handles all routing decisions. No hallucinated department names, no wrong helplines.

---

## Getting Started

### Prerequisites
- Node.js 18+
- Zen API key (free unlimited models from OpenCode)

### 1. Clone the repo

```bash
git clone https://github.com/UbaidUrRehmaanDar/SunoGov.git
cd sunogov
```

### 2. Setup

```bash
cd frontend
npm install

cp .env.local.example .env.local
# Add your ZEN_API_KEY to .env.local
# Get it from: https://opencode.ai/zen

npm run dev
# Running at http://localhost:3000
# API at http://localhost:3000/api
```

Or use the start script from the root:
```bash
start.bat    # Windows
```

---

## API

All API routes are under `/api`.

### `GET /api/health`
```json
{ "status": "ok" }
```

### `GET /api/cities`
Returns all supported cities with issue counts.

### `GET /api/issues/[city]`
Returns all issue types for a specific city.

### `POST /api/classify`

**Request:**
```json
{
  "text": "gutter ka pani khara hai johar town mein",
  "image_base64": null,
  "city_hint": null
}
```

**Response:**
```json
{
  "issue_id": "sewer_leakage",
  "issue_display": "Sewer Leakage",
  "city": "Lahore",
  "language": "urdu",
  "confidence": 0.97,
  "department": {
    "name": "WASA Lahore",
    "reason": "WASA handles sewerage maintenance in Lahore",
    "portal": "https://crm.punjab.gov.pk/",
    "helpline": "15",
    "app": "Pakistan Citizen Portal (PCP)",
    "office": "WASA Head Office, 7-KM Multan Road, Lahore",
    "hours": "8:00 AM – 4:00 PM (Mon–Fri)"
  },
  "requirements": ["Address", "CNIC", "Photos", "Landmark"],
  "complaint": {
    "urdu": "...",
    "english": "..."
  }
}
```

### `POST /api/generate-application`

Generates a formal complaint letter using Qwen AI.

---

## Deployment

### Deploy to Vercel (Recommended)

1. Push your code to GitHub
2. Go to [vercel.com](https://vercel.com) and import your repository
3. Add environment variable: `ZEN_API_KEY` (get it from https://opencode.ai/zen)
4. Click Deploy

The app is always on — no sleep issues, no separate backend to manage.

### Alternative: Self-host

```bash
cd frontend
npm run build
npm start
```

---

## Project Structure

```
sunogov/
├── /docs              # Documentation
├── /frontend          # Next.js app (frontend + API routes)
│   ├── /app           # Pages and API routes
│   ├── /lib           # Services (Qwen, KB, complaints)
│   └── /data          # Knowledge base (JSON)
└── /backend           # Legacy Python backend (deprecated)
```

See [`docs/Architecture.md`](docs/Architecture.md) for the full technical breakdown.

---

## Team

Built at Qwen Pakistan AI Buildathon 2026.

| Name | Role |
|------|------|
| [Team Member 1] | Backend + AI |
| [Team Member 2] | Frontend |

---

## License

MIT