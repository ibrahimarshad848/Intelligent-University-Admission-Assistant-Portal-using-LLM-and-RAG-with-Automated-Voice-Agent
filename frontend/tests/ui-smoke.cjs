// UI smoke + responsive tests with Playwright and a mocked API (no keys needed).
// Run: npx vite --port 5173 &  then  node tests/ui-smoke.cjs
// Checks every page on laptop, tablet and phone sizes: it renders, no JS errors,
// no sideways scrolling, login fits one laptop screen, and role guards redirect.
const { chromium } = require('playwright');
const P=[["BS Computer Science","BSCS","Computing",50,["pre_engineering","pre_medical","ics","dae"],8500,15,140],["BS Software Engineering","BSSE","Computing",50,["pre_engineering","pre_medical","ics","dae"],8500,15,140],["B.E.Tech Civil","BET-CIVIL","Engineering Technology",50,["pre_engineering","pre_medical"],4500,15,146],["B.E.Tech Electrical","BET-ELEC","Engineering Technology",50,["pre_engineering","pre_medical"],4500,15,146],["BBA (4 Years)","BBA","Business",50,[],7779,12,136],["Doctor of Physical Therapy","DPT","Health Sciences",60,["pre_medical"],7500,18,189],["BS Medical Technology","BSMT","Health Sciences",50,["pre_medical"],7500,17,131],["BS Psychology","BSPSY","Social Sciences",45,[],7500,19,136],["BS Media & Communication Studies","BSMCS","Media & Design",45,[],7408,19,132]];
const programs=P.map((p,i)=>({id:"p"+i,name:p[0],code:p[1],department:p[2],degree_level:"undergraduate",duration_years:p[1]=="DPT"?5:4,min_percentage:p[3],allowed_groups:p[4],required_subjects:p[1].startsWith("BS")&&p[2]=="Computing"?["Mathematics"]:[],seats:null,description:"Intermediate/A-Level with at least "+p[3]+"%. Aptitude test and interview."}));
const fees=P.map((p,i)=>({id:"f"+i,academic_year:"Fall 2026",admission_fee:9500,semester_fee:p[5]*p[6],total_fee:p[5]*p[7],currency:"PKR",notes:`PKR ${p[5]} per credit hour; ${p[6]} credit hours in 1st semester.`,program:{id:"p"+i,name:p[0],department:p[2]}}));
const scholarships=[["Merit Scholarship (Intermediate)","80% or more in Intermediate: up to 50%. 70% or more: up to 25%.",50,"Tuition waiver for the 1st semester."],["Batch Topper Scholarship","Highest GPA in the batch.",25,"Given for the next semester."],["Financial Assistance (Need-based)","Students with financial difficulty.",50,"Up to 50% tuition waiver."],["Hafiz-e-Quran Scholarship","Recognised Madaris certificate.",20,"20% fee waiver."],["Sports Scholarship","International athletes up to 75%.",75,"1st semester."],["Early Bird Discount","First 20 students who confirm admission.",25,"Up to 25% tuition waiver."]].map((s,i)=>({id:"s"+i,name:s[0],criteria:s[1],amount:null,coverage_percentage:s[2],description:s[3]}));
const deadlines=[["Spring 2027 admission forms (last date)","2027-01-15"],["Entry test","2027-01-22"],["Interviews","2027-01-29"],["Classes begin","2027-02-15"]].map((d,i)=>({id:"d"+i,title:d[0],event_date:d[1],description:"Sample date.",program:null}));
const reqDocs=[["Matric (SSC) certificate and mark sheet",true],["Intermediate (HSSC) certificate and mark sheet",true],["CNIC / B-Form or Passport",true],["Passport-size photographs",true],["IBCC equivalence certificate",false]].map((d,i)=>({id:"r"+i,name:d[0],description:"Attested copy.",is_mandatory:d[1],program_id:null}));
const now=Date.now(), ago=m=>new Date(now-m*60000).toISOString();
const studentApps=[{id:"a1",status:"under_review",admin_remarks:null,created_at:ago(2880),reviewed_at:null,program:{id:"p0",name:"BS Computer Science",department:"Computing"},documents:[{id:"x1",file_name:"matric.pdf",required_document_id:"r0",created_at:ago(2800)},{id:"x2",file_name:"inter.pdf",required_document_id:"r1",created_at:ago(2800)},{id:"x3",file_name:"cnic.jpg",required_document_id:"r2",created_at:ago(2800)}]}];
const names=[["Ayan Siddiqui","BS Computer Science","pre_engineering",78.4,"pending"],["Fatima Noor","Doctor of Physical Therapy","pre_medical",81.2,"under_review"],["Hassan Raza","BBA (4 Years)","commerce",66.5,"approved"],["Mahnoor Ali","BS Software Engineering","ics",72.9,"pending"],["Bilal Ahmed","B.E.Tech Electrical","pre_engineering",58.3,"under_review"],["Zainab Khan","BS Psychology","humanities",69.0,"approved"],["Usman Tariq","BS Computer Science","pre_engineering",47.5,"rejected"]];
const adminApps=names.map((n,i)=>({id:"aa"+i,status:n[4],admin_remarks:null,created_at:ago(300*i+40),student:{full_name:n[0],email:n[0].split(" ")[0].toLowerCase()+"@example.com",phone:"0300-12345"+(60+i),cnic:null,academics:{highest_education:"intermediate",inter_group:n[2],inter_percentage:n[3],matric_percentage:n[3]+4}},program:{name:n[1],department:"",min_percentage:50},documents:[{id:"d"+i,file_name:"inter.pdf"}],eligibility:{eligible:n[3]>=50,reasons:n[3]>=50?["Meets minimum 50%"]:["Needs 50% or more in Intermediate"]},required_documents:4}));
const calls=names.slice(0,6).map((n,i)=>({id:"c"+i,status:i==2?"in_progress":"completed",purpose:["Fee enquiry","Eligibility","Scholarships","Deadlines","Documents","Programs"][i],duration_seconds:[134,92,201,75,110,163][i],summary:["Asked about BSCS fee per semester.","Checked eligibility for DPT with 81%.","Merit scholarship for 80%+.","Spring 2027 form last date.","Which documents to bring.","Compared BSCS and BSSE."][i],transcript:null,recording_url:null,disconnection_reason:null,started_by_role:i%2?"admin":"student",agent_name:"Ayesha",language:i%2?"en":"ur",created_at:ago(60*i+12),started_at:ago(60*i+12),student:{full_name:n[0],email:null,phone:"0300-12345"+(60+i)}}));
const emails=names.slice(0,6).map((n,i)=>({id:"e"+i,to_email:n[0].split(" ")[0].toLowerCase()+"@example.com",subject:["Verify your email","We are here when you are ready","Your application was received","Verify your email","We are here when you are ready","Application approved"][i],kind:["verify","reminder","app_update","verify","reminder","app_update"][i],status:"sent",attempts:1,last_error:null,created_at:ago(45*i+5)}));
const topQ=[["What is the fee for BS Computer Science?",42],["Am I eligible for DPT with 62%?",31],["When is the last date for Spring 2027?",27],["Is there a merit scholarship?",24],["Which documents are required?",18]].map(q=>({question:q[0],count:q[1]}));
const rag=[["Fee structure (indus.edu.pk/fee.php)","url",8],["Admission criteria (indus.edu.pk/criteria.php)","url",6],["FAQ (indus.edu.pk/faq.php)","url",7],["Prospectus 2026.pdf","file",34],["Scholarship policy.pdf","file",9]].map((r,i)=>({id:"g"+i,title:r[0],source_type:r[1],file_path:r[1]=="file"?r[0]:null,url:r[1]=="url"?"https://"+r[0].match(/\((.*)\)/)?.[1]:null,status:"ready",error_message:null,chunk_count:r[2],updated_at:ago(600*i+30)}));
const elig={academics:{matric_percentage:82.5,inter_percentage:70.9},results:programs.map(p=>{const ok=!(p.code=="DPT"||p.code=="BSMT");return{program_id:p.id,program_name:p.name,department:p.department,min_percentage:p.min_percentage,eligible:ok,reasons:ok?[`Your ${70.9}% meets the ${p.min_percentage}% minimum`,"Your group (Pre-Engineering) is accepted"]:["Needs Pre-Medical group"]}})};
const data={
 "/programs":programs,"/fees":fees,"/scholarships":scholarships,"/deadlines":deadlines,"/required-documents":reqDocs,
 "/student/dashboard":{full_name:"Ibrahim Arshad",applications:[{id:"a1",status:"under_review",created_at:ago(2880),program:{name:"BS Computer Science"}}],upcoming_deadlines:deadlines.slice(0,3)},
 "/student/applications":studentApps,"/student/eligibility":elig,"/student/chat/history":[],
 "/auth/me":{profile:{full_name:"Ibrahim Arshad",email:"student@example.com",phone:"0300-1234567",cnic:null,role:"student"},academics:{highest_education:"intermediate",inter_group:"pre_engineering",inter_percentage:70.9,matric_percentage:82.5}},
 "/admin/dashboard":{students:248,applications:173,pending:41,under_review:37,approved:82,rejected:13,programs:14,rag_sources_ready:5,calls:316},
 "/admin/applications":adminApps,"/admin/call-logs":calls,"/admin/email-logs":emails,"/admin/top-questions":topQ,
 "/admin/system-status":[{label:"Database",ok:true,detail:"Connected"},{label:"AI model",ok:true,detail:"Gemini ready"},{label:"Voice agent",ok:true,detail:"Ayesha online"},{label:"Email",ok:true,detail:"Gmail SMTP"}],
 "/admin/rag/sources":rag,"/admin/students":names.map((n,i)=>({id:"st"+i,full_name:n[0],email:"ibrahim@example.com",phone:"0300-12345"+(60+i)})),
 "/admin/ai-settings":{},"/admin/admins":[],
};
const ANSWER="Assalam o Alaikum! BS Computer Science ki fee PKR 8,500 per credit hour hai. Pehle semester mein 15 credit hours hain, yani semester fee PKR 127,500 banti hai, plus PKR 9,500 registration fee. Admission form PKR 2,000 ka hai.\n\nAgar aapke Intermediate mein 80% ya us se zyada marks hain to Merit Scholarship se 50% tak tuition waiver mil sakta hai.";
const fs = require("fs");
const BASE = process.env.UI_BASE || "http://localhost:5173";
const OUT = process.env.UI_OUT || "ui-test-results";
const VIEWPORTS = [["laptop", 1366, 768], ["tablet", 768, 1024], ["phone", 390, 844]];
const STUDENT = ["/student/dashboard", "/student/chat", "/student/eligibility", "/student/programs", "/student/fees",
  "/student/deadlines", "/student/scholarships", "/student/documents", "/student/profile", "/student/applications"];
const ADMIN = ["/admin/dashboard", "/admin/applications", "/admin/communication", "/admin/calls", "/admin/rag",
  "/admin/ai", "/admin/data", "/admin/settings"];
const results = [];
let n = 0;
const rec = (area, test, expected, ok, actual) => {
  n += 1; results.push({ id: `UI-${String(n).padStart(2, "0")}`, area, test, expected, actual, result: ok ? "Pass" : "Fail" });
};

async function context(b, role, w, h) {
  const ctx = await b.newContext({ viewport: { width: w, height: h } });
  if (role) await ctx.addInitScript(r => { localStorage.setItem("indus_session", JSON.stringify({ token: "t", role: r, name: "Test", email: "t@example.com" })); }, role);
  await ctx.route("http://localhost:8000/**", async route => {
    const p = new URL(route.request().url()).pathname;
    let body = data[p];
    if (p === "/student/chat") body = { conversation_id: "cv1", answer: ANSWER, sources: [{ title: "Fee structure" }] };
    route.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }, body: JSON.stringify(body ?? []) });
  });
  return ctx;
}

async function visit(ctx, path) {
  const pg = await ctx.newPage();
  const errors = [];
  pg.on("pageerror", e => errors.push(e.message));
  await pg.goto(BASE + path, { waitUntil: "networkidle" });
  await pg.waitForTimeout(400);
  const m = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, sh: document.documentElement.scrollHeight, ih: innerHeight, text: document.body.innerText.length, path: location.pathname }));
  return { pg, errors, m };
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  const t0 = Date.now();
  for (const [vp, w, h] of VIEWPORTS) {
    for (const [role, pages] of [["student", STUDENT], ["admin", ADMIN]]) {
      const ctx = await context(b, role, w, h);
      let bad = [];
      for (const p of pages) {
        const { pg, errors, m } = await visit(ctx, p);
        if (errors.length || m.text < 40 || m.sw > m.iw + 1 || m.path !== p) bad.push(`${p} (${errors[0] || (m.sw > m.iw + 1 ? `overflow ${m.sw}px` : m.path !== p ? "redirect" : "empty")})`);
        if (vp !== "tablet" && ["/student/dashboard", "/student/eligibility", "/admin/dashboard"].includes(p))
          await pg.screenshot({ path: `${OUT}/${vp}_${p.replace(/\//g, "_").slice(1)}.png` });
        await pg.close();
      }
      rec("Responsive", `All ${pages.length} ${role} pages on ${vp} (${w}x${h})`, "Render, no JS error, no sideways scroll",
        bad.length === 0, bad.length ? bad.join("; ") : `${pages.length}/${pages.length} pages OK`);
      await ctx.close();
    }
    // login page fits one screen
    const ctx = await context(b, null, w, h);
    const { pg, errors, m } = await visit(ctx, "/");
    await pg.screenshot({ path: `${OUT}/${vp}_login.png` });
    rec("Login", `Login page on ${vp} (${w}x${h})`, vp === "laptop" ? "Fits one screen, no scroll" : "Renders, no sideways scroll",
      !errors.length && m.sw <= m.iw + 1 && (vp !== "laptop" || m.sh <= m.ih + 1), `page height ${m.sh}px of ${m.ih}px, width ${m.sw}px of ${m.iw}px`);
    await ctx.close();
  }
  // role guards
  for (const [role, path] of [[null, "/student/dashboard"], [null, "/admin/dashboard"], ["student", "/admin/dashboard"], ["admin", "/student/chat"]]) {
    const ctx = await context(b, role, 1366, 768);
    const { m } = await visit(ctx, path);
    rec("Access", `${role || "Logged-out user"} opens ${path}`, "Sent away from the page", m.path !== path, `ended on ${m.path}`);
    await ctx.close();
  }
  // chat flow
  {
    const ctx = await context(b, "student", 1366, 768);
    const { pg } = await visit(ctx, "/student/chat");
    const t = pg.getByRole("textbox").first();
    await t.fill("BSCS ki fee kitni hai?"); await t.press("Enter"); await pg.waitForTimeout(1200);
    const txt = await pg.evaluate(() => document.body.innerText);
    rec("AI chat", "Student sends a question in chat", "Answer and source shown", txt.includes("8,500") && txt.includes("Fee structure"), txt.includes("8,500") ? "answer with source shown" : "answer missing");
    await pg.screenshot({ path: `${OUT}/laptop_chat_answer.png` });
    await ctx.close();
  }
  // eligibility shows a result per program
  {
    const ctx = await context(b, "student", 1366, 768);
    const { pg } = await visit(ctx, "/student/eligibility");
    const txt = await pg.evaluate(() => document.body.innerText);
    const shown = programs.filter(p => txt.includes(p.name)).length;
    rec("Eligibility", "Eligibility page lists every program with a result", `${programs.length} programs shown`, shown === programs.length, `${shown} programs shown`);
    await ctx.close();
  }
  await b.close();
  fs.writeFileSync(`${OUT}/results.json`, JSON.stringify({ seconds: Math.round((Date.now() - t0) / 1000), results }, null, 2));
  for (const r of results) console.log(`${r.id} ${r.result.padEnd(4)} ${r.test} -> ${r.actual}`);
  const failed = results.filter(r => r.result !== "Pass").length;
  console.log(`${results.length - failed}/${results.length} UI checks passed`);
  process.exit(failed ? 1 : 0);
})();
