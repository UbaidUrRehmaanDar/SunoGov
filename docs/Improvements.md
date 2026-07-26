# SunoGov — Improvement Roadmap

## ✅ Completed

### 1. Drop GSAP, keep Motion only
- Removed GSAP dependency from package.json
- Replaced all GSAP animations with Motion variants
- Build passes, bundle size reduced

### 2. Clean JSON data
- Replaced 204 instances of `"Not officially available"` with `null` in departments.json
- Replaced 87 instances of `"Not officially published"` with `null` in issues.json
- Removed `_clean()` helper from classify.py

### 3. Move backend into Next.js API routes
- Rewrote all Python services in TypeScript
- Created 5 API routes: `/api/health`, `/api/cities`, `/api/issues/[city]`, `/api/classify`, `/api/generate-application`
- Frontend now calls local API routes (no CORS, single deployment)
- Updated start.bat to only start frontend
- Updated README with new architecture

### 4. Knowledge base (JSON is sufficient)
- JSON files are already externalized data
- No hardcoded values remain
- For production with frequent updates, consider Turso (cloud SQLite)

### 5. Switched to Zen API (OpenCode)
- Replaced ModelScope (Qwen) with Zen API
- Using `deepseek-v4-flash-free` — unlimited, no rate limits
- Updated `lib/qwen.ts` and `lib/formal-letter.ts`
- Updated `.env.local` with API key
- Updated README and .env.local.example

---

## � Deployment Ready

### Vercel (Recommended)
- All-in-one deployment (frontend + API)
- Always on, no sleep issues
- Free tier sufficient for buildathon

**Steps:**
1. Push to GitHub
2. Import repo at vercel.com
3. Add `MODELSCOPE_API_KEY` environment variable
4. Deploy

---

## 🆕 Future Enhancements (Optional)

| What | Why |
|---|---|
| **Zod** (validation) | Type-safe request/response validation |
| **TanStack Query** | Cache API calls, handle loading/error states |
| **Turso/SQLite** | Dynamic knowledge base updates without redeploy |
| **Admin panel** | Update departments/issues via UI |
