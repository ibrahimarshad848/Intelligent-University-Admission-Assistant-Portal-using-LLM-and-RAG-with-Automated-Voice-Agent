# Frontend (React + Vite)

Figma Make se nikala gaya design, ab backend ke saath juda hua.

## Chalane ka tareeqa

```bash
npm install
cp .env.example .env      # VITE_API_URL = backend ka address
npm run dev               # http://localhost:5173
```

Backend (`../backend`) pehle se chal raha hona chahiye.

## Kya kahan juda hai

| Screen | Backend API |
|---|---|
| Login / Signup | `/auth/login`, `/auth/signup/student`, `/auth/forgot-password`, `/auth/me` |
| Admin login (email sign-in link, opens `/admin/magic`; 6-digit code bhi chalega agar SMTP lagaya) | `/auth/admin/otp/send`, `/auth/me`, `/auth/admin/otp/verify` |
| Student Dashboard | `/student/dashboard` |
| Check Eligibility (+ Apply) | `/student/eligibility`, `/student/applications` |
| Explore Programs, Fees, Deadlines, Scholarships, Documents | `/programs`, `/fees`, `/deadlines`, `/scholarships`, `/required-documents` |
| AI Chat | `/student/chat`, `/student/chat/history` |
| Admin Dashboard | `/admin/dashboard`, `/admin/call-logs`, `/admin/top-questions` |
| Applications (review, accept / reject, documents) | `/admin/applications`, `/admin/documents/{id}/link` |
| RAG Data Sources (upload, link, sync, delete) | `/admin/rag/sources...` |
| AI Management | `/admin/ai-settings`, `/admin/ai-settings/test` |
| Automated Calls (demo web call) | `/admin/students`, `/admin/calls/web-call`, `/admin/call-logs` |
| Communication Logs | `/admin/call-logs` |
| Settings (admin invite) | `/admin/admins`, `/admin/invite` |

Logo abhi saada SVG hai (`src/assets/logo.svg`); asli logo baad mein yahan replace karein.
