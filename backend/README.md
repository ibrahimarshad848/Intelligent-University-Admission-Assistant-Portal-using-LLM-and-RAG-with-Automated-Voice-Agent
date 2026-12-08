# Backend (Python FastAPI)

Indus University Admission Assistant ka server. Saara kaam free hai: Supabase free plan + Gemini free tier.

## Chalane ka tareeqa (pehli dafa)

1. Python 3.11 ya naya install karein.
2. Is folder mein terminal kholein:
   ```bash
   python -m venv venv
   venv\Scripts\activate          # Windows
   # source venv/bin/activate     # Mac / Linux
   pip install -r requirements.txt
   ```
3. `.env.example` ki copy banayein aur naam `.env` rakhein. Usmein ye bharein:
   - `SUPABASE_ANON_KEY` aur `SUPABASE_SERVICE_ROLE_KEY`: Supabase dashboard > Project Settings > API Keys.
   - `GEMINI_API_KEY`: https://aistudio.google.com/apikey se free key.
   - `.env` kabhi GitHub par upload na karein (ye `.gitignore` mein hai).
4. Server chalayein:
   ```bash
   uvicorn app.main:app --reload
   ```
5. Browser mein http://localhost:8000/docs kholein. Yahan har API ko button daba kar test kar sakte hain.

## Admin login (email link)

Admin password ke baghair login karta hai: email daalta hai, Supabase "Sign in" link bhejta hai, link `<frontend>/admin/magic` par khulta hai aur dashboard aa jata hai.
Supabase > Authentication > URL Configuration mein frontend ka address (Site URL aur Redirect URLs, jaise `http://localhost:5173/**`) hona zaroori hai.
Agar baad mein custom SMTP lagayein aur Magic Link template mein `{{ .Token }}` likhein, to 6-digit code wala raasta bhi chalega.

## Pehla admin banana

Admin public signup nahi kar sakta. Pehli dafa:
1. `/auth/signup/student` se apna account banayein aur email verify karein.
2. Supabase dashboard > SQL Editor mein ye chalayein (apna email daal kar):
   ```sql
   update public.profiles set role = 'admin' where email = 'aap@example.com';
   ```
3. Uske baad naye admins `/admin/invite` se invite honge.

## Database

Tables aur security rules `../supabase/migrations/` mein hain aur Supabase project `indus-admission` par lag chuke hain.

| Table | Kaam |
|---|---|
| profiles | Naam, email, phone, CNIC, role (student / admin) |
| student_academics | Matric / Inter marks, group, percentage (khud calculate hota hai) |
| programs, fee_structure, scholarships, deadlines, required_documents | University ki maloomat |
| applications, uploaded_documents | Student ki applications aur files |
| rag_sources, rag_chunks | AI ke liye Indus ka data aur uske vectors |
| chat_history | AI chat |
| call_logs | Calling agent ki calls, transcript aur summary |
| ai_settings | AI ki hidayat (instructions) |

Row Level Security har table par on hai: student sirf apna data dekh sakta hai, admin sab.

## APIs (khulasa)

- **Login & Signup:** `POST /auth/signup/student`, `POST /auth/login`, `POST /auth/forgot-password`, `GET/PATCH /auth/me`
- **Maloomat (sab ke liye):** `/programs`, `/programs/{id}`, `/fees`, `/scholarships`, `/deadlines`, `/required-documents`
- **Student:** `/student/dashboard`, `/student/eligibility`, `/student/applications`, documents upload, `/student/chat`, `/student/chat/history`
- **Automated Calls:** `POST /admin/calls/web-call` (demo web call), `/webhooks/retell` (call ka result). Setup: [../retell/README.md](../retell/README.md)
- **Admin:** `/admin/dashboard`, students, applications (approve / reject), programs / fees / scholarships / deadlines / documents add-edit-delete, RAG files aur links, AI settings aur test, admin invite, call logs

Login ke baad har request mein header bhejein: `Authorization: Bearer <access_token>`.

## Student signup ke qaide

- Poora naam, email, mobile `03XX-XXXXXXX`, password (8+ characters, letters aur numbers)
- CNIC / B-Form 13 digits; ek CNIC aur ek email se sirf ek account
- Matric marks zaroori; Inter / A-Levels ho to group aur marks zaroori
- Email verify kiye baghair login nahi hoga

## Eligibility ke qaide

AI se nahi, seedhe rules se: program open ho, Inter / A-Levels ka result ho, percentage program ke minimum se zyada ho, aur group allowed ho.

## Tests

```bash
pytest
```
Tests ko Supabase ya Gemini key ki zaroorat nahi.

## Free limits ka khayal

- Supabase free email: ghante mein sirf kuch emails. Zyada signups ke liye baad mein free SMTP (jaise Brevo free) lagaya ja sakta hai.
- Gemini free tier: har minute mein limited requests. Backend khud thoda ruk kar dobara koshish karta hai.

## Free hosting (Vercel)

Render ab free plan par bhi card maangta hai, is liye backend bhi Vercel (Hobby, free, card nahi) par chalta hai:
Vercel project ka Root Directory `backend` rakhein; Vercel `app/main.py` ka `app` khud pehchan leta hai.
Environment variables wahi hain jo `.env.example` mein hain. Vercel par ek request mein 4.5 MB se badi file upload nahi hoti.
