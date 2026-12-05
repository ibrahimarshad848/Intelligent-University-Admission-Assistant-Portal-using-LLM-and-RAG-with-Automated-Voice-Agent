-- Indus Admission Assistant: initial schema
-- Tables, roles (student / admin), row level security, vector search and storage buckets.

create extension if not exists vector with schema extensions;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.user_role as enum ('student', 'admin');
create type public.education_level as enum ('matric', 'intermediate', 'a_levels');
create type public.inter_group as enum ('pre_engineering', 'pre_medical', 'ics', 'commerce', 'humanities', 'other');
create type public.application_status as enum ('pending', 'under_review', 'approved', 'rejected');
create type public.rag_source_type as enum ('file', 'url');
create type public.rag_source_status as enum ('pending', 'processing', 'ready', 'failed');
create type public.call_status as enum ('queued', 'in_progress', 'completed', 'failed');

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles: one row per auth user. Role is never taken from signup data.
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  email text not null unique,
  phone text check (phone is null or phone ~ '^03[0-9]{9}$'),
  cnic text unique check (cnic is null or cnic ~ '^[0-9]{13}$'),
  role public.user_role not null default 'student',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  );
$$;

-- New auth user -> profile row (always role 'student').
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name, phone, cnic)
  values (
    new.id,
    new.email,
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(new.raw_user_meta_data ->> 'phone', ''),
    nullif(new.raw_user_meta_data ->> 'cnic', '')
  );
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Student academics
-- ---------------------------------------------------------------------------
create table public.student_academics (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null unique references public.profiles (id) on delete cascade,
  highest_education public.education_level not null,
  inter_group public.inter_group,
  matric_marks_obtained numeric(6,2) check (matric_marks_obtained >= 0),
  matric_total_marks numeric(6,2) check (matric_total_marks > 0),
  inter_marks_obtained numeric(6,2) check (inter_marks_obtained >= 0),
  inter_total_marks numeric(6,2) check (inter_total_marks > 0),
  matric_percentage numeric(5,2) generated always as
    (round(matric_marks_obtained / nullif(matric_total_marks, 0) * 100, 2)) stored,
  inter_percentage numeric(5,2) generated always as
    (round(inter_marks_obtained / nullif(inter_total_marks, 0) * 100, 2)) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (matric_marks_obtained is null or matric_marks_obtained <= matric_total_marks),
  check (inter_marks_obtained is null or inter_marks_obtained <= inter_total_marks)
);
create trigger student_academics_updated_at before update on public.student_academics
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Catalogue tables (public read, admin write)
-- ---------------------------------------------------------------------------
create table public.programs (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text unique,
  department text not null,
  degree_level text not null default 'undergraduate',
  duration_years numeric(3,1),
  min_percentage numeric(5,2) not null default 0 check (min_percentage between 0 and 100),
  allowed_groups public.inter_group[] not null default '{}',
  required_subjects text[] not null default '{}',
  seats integer check (seats >= 0),
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger programs_updated_at before update on public.programs
  for each row execute function public.set_updated_at();

create table public.fee_structure (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs (id) on delete cascade,
  academic_year text not null,
  admission_fee numeric(12,2) not null default 0,
  semester_fee numeric(12,2) not null default 0,
  total_fee numeric(12,2),
  currency text not null default 'PKR',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (program_id, academic_year)
);
create index fee_structure_program_idx on public.fee_structure (program_id);
create trigger fee_structure_updated_at before update on public.fee_structure
  for each row execute function public.set_updated_at();

create table public.scholarships (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  criteria text not null,
  amount numeric(12,2),
  coverage_percentage numeric(5,2) check (coverage_percentage between 0 and 100),
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger scholarships_updated_at before update on public.scholarships
  for each row execute function public.set_updated_at();

create table public.deadlines (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  program_id uuid references public.programs (id) on delete cascade,
  event_date date not null,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index deadlines_program_idx on public.deadlines (program_id);
create trigger deadlines_updated_at before update on public.deadlines
  for each row execute function public.set_updated_at();

create table public.required_documents (
  id uuid primary key default gen_random_uuid(),
  program_id uuid references public.programs (id) on delete cascade, -- null = all programs
  name text not null,
  description text,
  is_mandatory boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index required_documents_program_idx on public.required_documents (program_id);
create trigger required_documents_updated_at before update on public.required_documents
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Applications and documents
-- ---------------------------------------------------------------------------
create table public.applications (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  program_id uuid not null references public.programs (id) on delete restrict,
  status public.application_status not null default 'pending',
  admin_remarks text,
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, program_id)
);
create index applications_program_idx on public.applications (program_id);
create index applications_reviewed_by_idx on public.applications (reviewed_by);
create index applications_status_idx on public.applications (status);
create trigger applications_updated_at before update on public.applications
  for each row execute function public.set_updated_at();

create table public.uploaded_documents (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  application_id uuid references public.applications (id) on delete cascade,
  required_document_id uuid references public.required_documents (id) on delete set null,
  file_path text not null, -- path inside the 'student-documents' storage bucket
  file_name text not null,
  created_at timestamptz not null default now()
);
create index uploaded_documents_student_idx on public.uploaded_documents (student_id);
create index uploaded_documents_application_idx on public.uploaded_documents (application_id);
create index uploaded_documents_required_idx on public.uploaded_documents (required_document_id);

-- ---------------------------------------------------------------------------
-- RAG
-- ---------------------------------------------------------------------------
create table public.rag_sources (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  source_type public.rag_source_type not null,
  file_path text, -- path inside the 'rag-files' storage bucket
  url text,
  status public.rag_source_status not null default 'pending',
  error_message text,
  chunk_count integer not null default 0,
  uploaded_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((source_type = 'file' and file_path is not null) or (source_type = 'url' and url is not null))
);
create index rag_sources_uploaded_by_idx on public.rag_sources (uploaded_by);
create trigger rag_sources_updated_at before update on public.rag_sources
  for each row execute function public.set_updated_at();

-- 768 dimensions = Gemini embedding (free tier) with output_dimensionality=768
create table public.rag_chunks (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.rag_sources (id) on delete cascade,
  chunk_index integer not null,
  content text not null,
  metadata jsonb not null default '{}',
  embedding extensions.vector(768),
  created_at timestamptz not null default now()
);
create index rag_chunks_source_idx on public.rag_chunks (source_id);
create index rag_chunks_embedding_idx on public.rag_chunks
  using hnsw (embedding extensions.vector_cosine_ops);

create or replace function public.match_rag_chunks(
  query_embedding extensions.vector(768),
  match_count integer default 5
)
returns table (id uuid, source_id uuid, source_title text, content text, metadata jsonb, similarity double precision)
language sql stable set search_path = '' as $$
  select c.id, c.source_id, s.title, c.content, c.metadata,
         1 - (c.embedding operator(extensions.<=>) query_embedding) as similarity
  from public.rag_chunks c
  join public.rag_sources s on s.id = c.source_id
  where s.status = 'ready' and c.embedding is not null
  order by c.embedding operator(extensions.<=>) query_embedding
  limit match_count;
$$;

-- ---------------------------------------------------------------------------
-- Chat, calls, AI settings
-- ---------------------------------------------------------------------------
create table public.chat_history (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  conversation_id uuid not null default gen_random_uuid(),
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  sources jsonb not null default '[]',
  created_at timestamptz not null default now()
);
create index chat_history_student_idx on public.chat_history (student_id, conversation_id, created_at);

create table public.call_logs (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references public.profiles (id) on delete set null,
  application_id uuid references public.applications (id) on delete set null,
  initiated_by uuid references public.profiles (id) on delete set null,
  provider text not null default 'retell',
  external_call_id text unique,
  purpose text,
  status public.call_status not null default 'queued',
  duration_seconds integer,
  transcript text,
  summary text,
  started_at timestamptz,
  ended_at timestamptz,
  created_at timestamptz not null default now()
);
create index call_logs_student_idx on public.call_logs (student_id);
create index call_logs_application_idx on public.call_logs (application_id);
create index call_logs_initiated_by_idx on public.call_logs (initiated_by);

create table public.ai_settings (
  id integer primary key default 1 check (id = 1), -- single row
  system_prompt text not null,
  temperature numeric(3,2) not null default 0.2 check (temperature between 0 and 2),
  top_k integer not null default 5 check (top_k between 1 and 20),
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);
create index ai_settings_updated_by_idx on public.ai_settings (updated_by);
create trigger ai_settings_updated_at before update on public.ai_settings
  for each row execute function public.set_updated_at();

insert into public.ai_settings (system_prompt) values (
  'You are the Indus University admission assistant. Answer only from the provided Indus University context. '
  || 'If the answer is not in the context, say you do not know and suggest contacting the admissions office. '
  || 'Keep answers short and simple. Reply in the language the student uses (English, Urdu or Roman Urdu).'
);

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.student_academics enable row level security;
alter table public.programs enable row level security;
alter table public.fee_structure enable row level security;
alter table public.scholarships enable row level security;
alter table public.deadlines enable row level security;
alter table public.required_documents enable row level security;
alter table public.applications enable row level security;
alter table public.uploaded_documents enable row level security;
alter table public.rag_sources enable row level security;
alter table public.rag_chunks enable row level security;
alter table public.chat_history enable row level security;
alter table public.call_logs enable row level security;
alter table public.ai_settings enable row level security;

-- profiles: own row or admin. Students may only change name/phone (column grants below).
create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()))
  with check (id = (select auth.uid()) or (select public.is_admin()));
revoke update on public.profiles from authenticated, anon;
grant update (full_name, phone) on public.profiles to authenticated;

-- student_academics: own row or admin
create policy academics_select on public.student_academics for select to authenticated
  using (student_id = (select auth.uid()) or (select public.is_admin()));
create policy academics_insert on public.student_academics for insert to authenticated
  with check (student_id = (select auth.uid()));
create policy academics_update on public.student_academics for update to authenticated
  using (student_id = (select auth.uid()) or (select public.is_admin()))
  with check (student_id = (select auth.uid()) or (select public.is_admin()));

-- catalogue: everyone reads, admin writes
do $$
declare t text;
begin
  foreach t in array array['programs','fee_structure','scholarships','deadlines','required_documents'] loop
    execute format('create policy %I on public.%I for select to anon, authenticated using (true)', t || '_read', t);
    execute format('create policy %I on public.%I for insert to authenticated with check ((select public.is_admin()))', t || '_admin_insert', t);
    execute format('create policy %I on public.%I for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t || '_admin_update', t);
    execute format('create policy %I on public.%I for delete to authenticated using ((select public.is_admin()))', t || '_admin_delete', t);
  end loop;
end $$;

-- applications: student reads/creates own (always pending); only admin updates/deletes
create policy applications_select on public.applications for select to authenticated
  using (student_id = (select auth.uid()) or (select public.is_admin()));
create policy applications_insert on public.applications for insert to authenticated
  with check (student_id = (select auth.uid()) and status = 'pending' and reviewed_by is null);
create policy applications_admin_update on public.applications for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy applications_admin_delete on public.applications for delete to authenticated
  using ((select public.is_admin()));

-- uploaded_documents: own or admin
create policy uploaded_docs_select on public.uploaded_documents for select to authenticated
  using (student_id = (select auth.uid()) or (select public.is_admin()));
create policy uploaded_docs_insert on public.uploaded_documents for insert to authenticated
  with check (student_id = (select auth.uid()));
create policy uploaded_docs_delete on public.uploaded_documents for delete to authenticated
  using (student_id = (select auth.uid()) or (select public.is_admin()));

-- RAG: admin only (the backend's service key bypasses RLS for chat search)
create policy rag_sources_admin on public.rag_sources for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy rag_chunks_admin on public.rag_chunks for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- chat_history: own or admin
create policy chat_select on public.chat_history for select to authenticated
  using (student_id = (select auth.uid()) or (select public.is_admin()));
create policy chat_insert on public.chat_history for insert to authenticated
  with check (student_id = (select auth.uid()));

-- call_logs: student reads own, admin everything
create policy call_logs_select on public.call_logs for select to authenticated
  using (student_id = (select auth.uid()) or (select public.is_admin()));
create policy call_logs_admin_write on public.call_logs for insert to authenticated
  with check ((select public.is_admin()));
create policy call_logs_admin_update on public.call_logs for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- ai_settings: admin only
create policy ai_settings_admin_select on public.ai_settings for select to authenticated
  using ((select public.is_admin()));
create policy ai_settings_admin_update on public.ai_settings for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Functions: lock down execution
revoke execute on function public.match_rag_chunks(extensions.vector, integer) from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Storage buckets (private) + policies. Files go under '<user_id>/...'.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('student-documents', 'student-documents', false, 5242880,
   array['application/pdf', 'image/jpeg', 'image/png']),
  ('rag-files', 'rag-files', false, 20971520,
   array['application/pdf', 'text/plain', 'text/markdown',
         'application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict (id) do nothing;

create policy student_docs_select on storage.objects for select to authenticated
  using (bucket_id = 'student-documents'
         and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin())));
create policy student_docs_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'student-documents'
              and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy student_docs_delete on storage.objects for delete to authenticated
  using (bucket_id = 'student-documents'
         and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin())));

create policy rag_files_admin on storage.objects for all to authenticated
  using (bucket_id = 'rag-files' and (select public.is_admin()))
  with check (bucket_id = 'rag-files' and (select public.is_admin()));
