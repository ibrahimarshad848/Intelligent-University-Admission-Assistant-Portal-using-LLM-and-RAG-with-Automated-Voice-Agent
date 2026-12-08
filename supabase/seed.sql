-- Starter catalogue for Indus University, Karachi.
-- Source: indus.edu.pk (criteria.php, fee.php, faq.php), checked 8 Dec 2026.
-- Fees: per credit hour x credit hours (Fall 2026 sheet). Deadlines are sample dates:
-- the university fills seats on a rolling basis, so admins should edit them.
-- Safe to run more than once (skips rows that already exist).

insert into public.programs (name, code, department, degree_level, duration_years, min_percentage, allowed_groups, required_subjects, description) values
 ('BS Computer Science', 'BSCS', 'Computing', 'undergraduate', 4, 50, '{pre_engineering,pre_medical,ics,dae}', '{Mathematics}', 'Intermediate/A-Level with at least 50%. HSSC Pre-Engineering, Pre-Medical with Additional Mathematics, or DAE.'),
 ('BS Software Engineering', 'BSSE', 'Computing', 'undergraduate', 4, 50, '{pre_engineering,pre_medical,ics,dae}', '{Mathematics}', 'Intermediate/A-Level with at least 50%. HSSC Pre-Engineering, Pre-Medical with Additional Mathematics, or DAE.'),
 ('B.E.Tech Civil', 'BET-CIVIL', 'Engineering Technology', 'undergraduate', 4, 50, '{pre_engineering,pre_medical}', '{}', 'Intermediate/A-Level with at least 50% in Science group. Aptitude test and interview.'),
 ('B.E.Tech Mechanical', 'BET-MECH', 'Engineering Technology', 'undergraduate', 4, 50, '{pre_engineering,pre_medical}', '{}', 'Intermediate/A-Level with at least 50% in Science group. Aptitude test and interview.'),
 ('B.E.Tech Electrical', 'BET-ELEC', 'Engineering Technology', 'undergraduate', 4, 50, '{pre_engineering,pre_medical}', '{}', 'Intermediate/A-Level with at least 50% in Science group. Aptitude test and interview.'),
 ('B.E.Tech Electronics', 'BET-ELTR', 'Engineering Technology', 'undergraduate', 4, 50, '{pre_engineering,pre_medical}', '{}', 'Intermediate/A-Level with at least 50% in Science group. Aptitude test and interview.'),
 ('BBA (4 Years)', 'BBA', 'Business', 'undergraduate', 4, 50, '{}', '{}', 'Intermediate/A-Level with at least 50% (minimum D grade). Aptitude test and interview.'),
 ('Doctor of Physical Therapy', 'DPT', 'Health Sciences', 'undergraduate', 5, 60, '{pre_medical}', '{}', 'At least 60% in Intermediate/A-Level Pre-Medical. Entry test and interview.'),
 ('BS Medical Technology', 'BSMT', 'Health Sciences', 'undergraduate', 4, 50, '{pre_medical}', '{}', 'At least 50% in Intermediate/A-Level Pre-Medical. Entry test and interview.'),
 ('BS Psychology', 'BSPSY', 'Social Sciences', 'undergraduate', 4, 45, '{}', '{}', 'At least 45% in Intermediate/A-Level. Entry test and interview.'),
 ('BS Media & Communication Studies', 'BSMCS', 'Media & Design', 'undergraduate', 4, 45, '{}', '{}', 'Intermediate/A-Level with at least 45%. Aptitude test and interview.'),
 ('Bachelor of Fashion Design', 'BFD', 'Media & Design', 'undergraduate', 4, 45, '{}', '{}', 'Intermediate/A-Level with at least 45%. Aptitude test and interview.'),
 ('Bachelor of Textile Design', 'BTD', 'Media & Design', 'undergraduate', 4, 45, '{}', '{}', 'Intermediate/A-Level with at least 45%. Aptitude test and interview.'),
 ('Bachelor of Interior Design', 'BID', 'Media & Design', 'undergraduate', 4, 45, '{}', '{}', 'Intermediate/A-Level with at least 45%. Aptitude test and interview.')
on conflict (code) do nothing;

-- per credit hour, first-semester credit hours, required credit hours
with f(code, per_cr, sem_cr, req_cr) as (values
 ('BSCS',8500,15,140),('BSSE',8500,15,140),
 ('BET-CIVIL',4500,15,146),('BET-MECH',4500,15,146),('BET-ELEC',4500,15,146),('BET-ELTR',4500,15,146),
 ('BBA',7779,12,136),('DPT',7500,18,189),('BSMT',7500,17,131),('BSPSY',7500,19,136),
 ('BSMCS',7408,19,132),('BFD',7000,17,134),('BTD',7000,17,134),('BID',7000,18,142))
insert into public.fee_structure (program_id, academic_year, admission_fee, semester_fee, total_fee, notes)
select p.id, 'Fall 2026', 9500, f.per_cr * f.sem_cr, f.per_cr * f.req_cr,
       format('PKR %s per credit hour; %s credit hours in 1st semester, %s in total. Registration fee PKR 9,500 every semester. Admission form PKR 2,000.', f.per_cr, f.sem_cr, f.req_cr)
from f join public.programs p on p.code = f.code
on conflict (program_id, academic_year) do nothing;

insert into public.scholarships (name, criteria, coverage_percentage, description)
select * from (values
 ('Merit Scholarship (Intermediate)', '80% or more in Intermediate: up to 50%. 70% or more: up to 25%. Top-3 board position holders: up to 100%.', 50.0, 'Tuition waiver for the 1st semester. Keep it with GPA 3.75 or above.'),
 ('Batch Topper Scholarship', 'Highest GPA in the batch (4.0 gets 25%, else 3.75 gets 20%, else 3.50 gets 15%).', 25.0, 'Given for the next semester. Regular attendance and no failed course needed.'),
 ('Financial Assistance (Need-based)', 'Students with financial difficulty; continuing students need CGPA 3.50 or above.', 50.0, 'Up to 50% tuition waiver with registrar approval.'),
 ('Hafiz-e-Quran Scholarship', 'Recognised Madaris (Wafaq ul Madaris) certificate.', 20.0, '20% fee waiver.'),
 ('Sports Scholarship', 'International athletes up to 75%; national-level prize winners up to 25%.', 75.0, '1st semester; keep it with CGPA 3.75 or above.'),
 ('Early Bird Discount', 'First 20 students who confirm admission and pay full fee.', 25.0, 'Up to 25% tuition waiver for the 1st semester.'),
 ('Sibling Discount', 'Each sibling enrolled at Indus University.', 20.0, 'Up to 20% tuition waiver for the 1st semester.')
) v(name, criteria, pct, descr)
where not exists (select 1 from public.scholarships s where s.name = v.name);

insert into public.required_documents (program_id, name, description, is_mandatory)
select null, v.name, v.descr, v.req from (values
 ('Matric (SSC) certificate and mark sheet', 'Attested copy; bring the original for verification.', true),
 ('Intermediate (HSSC) certificate and mark sheet', 'Attested copy; bring the original. A/O-Level students need IBCC equivalence.', true),
 ('CNIC / B-Form or Passport', 'Copy of student CNIC or B-Form (passport for foreign students).', true),
 ('Passport-size photographs', 'Six photos with white background.', true),
 ('IBCC equivalence certificate', 'Only for O/A-Level or foreign qualifications.', false)
) v(name, descr, req)
where not exists (select 1 from public.required_documents d where d.name = v.name);

insert into public.deadlines (title, event_date, description)
select * from (values
 ('Spring 2027 admission forms (last date)', date '2027-01-15', 'Sample date. Forms close earlier if seats fill up.'),
 ('Spring 2027 entry test', date '2027-01-20', 'Sample date. Students get the exact date by SMS after submitting the form.'),
 ('Scholarship form submission', date '2027-01-25', 'Sample date. Submit at the Information Desk with documents.'),
 ('Spring 2027 classes start', date '2027-02-08', 'Sample date.')
) v(title, d, descr)
where not exists (select 1 from public.deadlines x where x.title = v.title);
