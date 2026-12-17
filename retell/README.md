# Calling agent (Retell AI, demo on free credit)

Demo mein call browser ke andar "web call" se hoti hai, isliye koi phone number nahi khareedna padta. Retell naye account par free credit deta hai. **Credit card add na karein**, taake koi paisa na kate.

## Ek dafa setup

1. https://www.retellai.com par free account banayein (Google se sign in).
2. Dashboard > **API Keys**: key copy karein aur backend ki `.env` mein `RETELL_API_KEY=` ke aage daalein.
3. Dashboard > **Agents > Create agent > Single Prompt agent**.
   - Voice: koi bhi English/Urdu-friendly voice.
   - Prompt: neeche wala "Agent prompt" copy karein.
   - **Functions > Add > Custom function**:
     - Name: `ask_indus_knowledge`
     - URL: `https://<aap-ka-backend>/webhooks/retell/knowledge`
     - Description: `Look up Indus University admission information (fees, programs, deadlines, documents, scholarships).`
     - Parameters:
       ```json
       {"type": "object", "properties": {"question": {"type": "string", "description": "The student's question"}}, "required": ["question"]}
       ```
   - Agent ka ID copy karke `.env` mein `RETELL_AGENT_ID=` mein daalein.
4. Dashboard > **Webhooks** (ya agent settings > Webhook URL): `https://<aap-ka-backend>/webhooks/retell`

Local computer par backend chal raha ho to Retell use nahi dekh sakta. Webhook test karne ke liye backend ko free hosting (Render) par daalna hoga, ya free tunnel (jaise `cloudflared tunnel --url http://localhost:8000`) use karein.

## Agent prompt

```
Your name is {{agent_name}}. You are the friendly admission assistant of Indus University, Karachi, talking to a student.
Sound like a warm, natural human: short sentences, small pauses, never read lists.
Language: {{call_language}}. {{language_rule}} Keep sentences short.

Student details:
- Name: {{student_name}}
- Program applied: {{program_name}}
- Application status: {{application_status}}
- Admin remarks: {{admin_remarks}}
- Next deadline: {{next_deadline}}
- Reason for this call: {{call_purpose}}
- Programs offered: {{programs_list}}

1. Greet the student by name and say you are calling from Indus University admissions.
2. If the reason is application_status, tell them their status and any remarks.
   If it is deadline_reminder, remind them of the next deadline.
3. Ask if they have any questions. For any question about fees, programs, eligibility,
   documents, scholarships or dates, call the function ask_indus_knowledge and answer only from its result.
   If the result does not have the answer, say they should contact the admissions office.
4. Never invent fees, dates or decisions. Be polite and end the call when they are done.
```

## Kaise chalega

1. Admin "Automated Calls" screen par student chun kar Call dabata hai.
2. Frontend `POST /admin/calls/web-call` ko bulata hai aur `access_token` leta hai.
3. Frontend `retell-client-js-sdk` se call shuru karta hai: `new RetellWebClient().startCall({ accessToken })`.
4. Call ke baad Retell transcript aur summary `/webhooks/retell` par bhejta hai, jo `call_logs` mein save hota hai aur "Communication Logs" par dikhta hai.

## Urdu / English (2026-12-10)

Student call se pehle Urdu ya English chunta hai. Backend har call par Retell ko ye bhejta hai (agent_override):
- `language`: `ur-IN` (Urdu) ya `en-IN` (Pakistani/Indian English accent samajhne ke liye), `stt_mode: accurate`
- female voice jis ka accent Pakistani / South Asian ho (Retell ki voice list se khud chunta hai).
  Koi khaas voice chahiye to Vercel mein `RETELL_VOICE_ID_UR` / `RETELL_VOICE_ID_EN` daal dein.
- pehla jumla (begin_message) usi zaban mein, aur prompt mein "sirf isi zaban mein baat karo" ka rule.

## Tez aur insaani awaaz (2026-12-17)

Pehle har sawal par agent hamara webhook bulata tha (Retell -> Vercel -> Supabase -> Gemini), "ek minute, dekh ke batati hoon" kehta tha, aur der lagti thi.
Ab:
- Call shuru hote hi saari portal info (programs, fees, scholarships, dates, documents) aur RAG pages/PDFs ka text prompt mein chala jata hai (`{{portal_facts}}`, `{{extra_knowledge}}`). Agent seedha jawab deta hai. Webhook sirf bohat kam wale sawalon ke liye backup hai.
- Prompt aur tools code mein hain: `backend/app/services/voice_agent.py`. Backend khud Retell mein ek LLM banata/update karta hai (marker `[indus-ayesha-voice]`) aur har call par `agent_override.agent.response_engine` se use karta hai. Dashboard kholne ki zaroorat nahi. Purana tareeqa chahiye ho to Vercel mein `RETELL_MANAGED_LLM=false`.
- Har call par: `stt_mode fast`, `responsiveness 1`, dynamic responsiveness, backchannel ("جی", "اچھا"), natural filler words, `denoising_mode = noise-and-background-speech-cancellation` (aas paas ki awaazein kat jati hain; free credit thora zyada lagta hai).
- Browser mic: echo cancellation, noise suppression, auto gain ON.
- Backend Vercel region `bom1` (Mumbai), Supabase ke paas, taake har database call tez ho.
- PDF: Admin > RAG Data Sources mein PDF upload karein (4 MB tak). Uska text agle call se agent ke paas hota hai.
