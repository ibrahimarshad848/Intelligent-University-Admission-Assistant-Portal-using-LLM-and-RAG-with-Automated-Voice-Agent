# Intelligent University Admission Assistant Portal

**An AI-powered admission portal using LLM + RAG, with an automated voice calling agent.**
Final Year Project, BS Computer Science, Department of Computing (FEST), Indus University.

**Live demo:** https://indus-admission-portal.vercel.app

## What it does

Students and admins get separate accounts and dashboards.

**Students**
- AI admission chat that answers from the university's own data (RAG: fees, criteria, FAQ, programs, scholarships, deadlines, documents)
- Eligibility check against each program's rules from their Matric / Inter / DAE / A-Level marks
- Explore programs, fee structure, scholarships, required documents and deadlines
- Apply to programs and track application status
- Talk to the AI voice agent in Urdu or English from the browser
- Follow-up reminder emails after a chat or call (with opt-out)

**Admins**
- Dashboard with applications, students and activity
- Review applications with marks and eligibility
- Manage RAG data sources (web pages and files) and re-index them
- Automated calls through the voice agent, with call records and transcripts
- Communication logs (calls and emails) and a data editor for programs, fees, scholarships, deadlines and documents

## How it works

1. University pages and portal data are split into chunks and turned into embeddings (Gemini), stored in Postgres with pgvector (Supabase).
2. A student's question is embedded, the closest chunks are found, and the LLM answers only from them.
3. The voice agent (Retell AI) gets the same knowledge at call start and can look up more through a webhook to the backend.

## Tech stack

| Part | Tools |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Backend | Python, FastAPI |
| Database and auth | Supabase (PostgreSQL, pgvector, Row Level Security, Storage) |
| LLM and embeddings | Google Gemini |
| Voice agent | Retell AI (browser web calls) |
| Email | Gmail SMTP |
| Hosting | Vercel (frontend and backend) |

## Project structure

```
frontend/              React app (student and admin portals)
backend/               FastAPI server: APIs, RAG, eligibility rules, voice agent, emails
backend/tests/         Unit, integration and security tests (pytest)
supabase/migrations/   Database tables, roles and security rules
supabase/seed.sql      Programs, fees, scholarships, documents and sample deadlines
retell/                Voice agent setup notes
```

## Run it locally

Backend setup and environment variables: [backend/README.md](backend/README.md)
Frontend setup: [frontend/README.md](frontend/README.md)
Keys go in `.env` files (see `backend/.env.example` and `frontend/.env.example`). They are never committed.

## Testing

Unit, integration, security and responsive UI tests. See [TESTING.md](TESTING.md) for every command.

## Security

- Row Level Security on every table, role-based routes (student / admin)
- Rate limits on login, chat and calls
- SSRF guard on RAG URLs, upload size and file-type checks
- Secrets only in environment variables

## Team

- Muhammad Ibrahim Arshad
- Muhammad Onaibuddin Malik (24-2023) - GitHub: [@Muhammad-Onaibuddin-Malik](https://github.com/Muhammad-Onaibuddin-Malik)
- Hamza Qamar Uddin (298-2023) - GitHub: [@Hamza-Qamar12](https://github.com/Hamza-Qamar12)
- Syed Anas Ali (381-2023) - GitHub: [@anasali155cas-lang](https://github.com/anasali155cas-lang)

Supervisor: Ms. Rabia Altaf Kalhoro
