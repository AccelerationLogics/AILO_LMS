-- Initial CA LMS contract. Prices and marks use integers; timestamps use UTC.
create extension if not exists pgcrypto;
create schema if not exists private;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  phone text unique,
  email text,
  role text not null default 'student' check (role in ('student','faculty','admin')),
  created_at timestamptz not null default now()
);
create table public.courses (
  id uuid primary key default gen_random_uuid(),
  title text not null, description text, level text not null check (level in ('foundation','intermediate','final')),
  subject text, price_paise integer not null default 0 check (price_paise >= 0),
  published boolean not null default false, created_at timestamptz not null default now()
);
create table public.chapters (
  id uuid primary key default gen_random_uuid(), course_id uuid not null references public.courses on delete cascade,
  title text not null, position integer not null check (position >= 0), unique(course_id, position)
);
create table public.lessons (
  id uuid primary key default gen_random_uuid(), chapter_id uuid not null references public.chapters on delete cascade,
  title text not null, position integer not null check (position >= 0), is_preview boolean not null default false,
  published boolean not null default false, unique(chapter_id, position)
);
create table public.lesson_assets (
  id uuid primary key default gen_random_uuid(), lesson_id uuid not null references public.lessons on delete cascade,
  kind text not null check (kind in ('video','pdf','recording','transcript')),
  provider_ref text not null, title text, position integer not null default 0
);
create table public.batches (
  id uuid primary key default gen_random_uuid(), title text not null,
  starts_at timestamptz, ends_at timestamptz, published boolean not null default false,
  price_paise integer not null default 0 check (price_paise >= 0),
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);
create table public.batch_courses (
  batch_id uuid not null references public.batches on delete cascade,
  course_id uuid not null references public.courses on delete cascade,
  primary key (batch_id, course_id)
);
create table public.faculty_batch_assignments (
  faculty_id uuid not null references public.profiles on delete cascade,
  batch_id uuid not null references public.batches on delete cascade,
  primary key (faculty_id, batch_id)
);
create table public.enrollments (
  id uuid primary key default gen_random_uuid(), student_id uuid not null references public.profiles,
  course_id uuid references public.courses, batch_id uuid references public.batches,
  source text not null check (source in ('payment','manual','batch')),
  valid_until timestamptz, view_limit_per_lesson integer check (view_limit_per_lesson is null or view_limit_per_lesson > 0),
  revoked_at timestamptz, created_at timestamptz not null default now(),
  check ((course_id is null) <> (batch_id is null))
);
create index enrollments_active_student_idx on public.enrollments(student_id, valid_until) where revoked_at is null;
create index enrollments_course_idx on public.enrollments(course_id, student_id) where revoked_at is null;
create index enrollments_batch_idx on public.enrollments(batch_id, student_id) where revoked_at is null;
create table public.lesson_progress (
  student_id uuid not null references public.profiles, lesson_id uuid not null references public.lessons,
  completed_at timestamptz, last_position_seconds integer not null default 0 check (last_position_seconds >= 0),
  updated_at timestamptz not null default now(), primary key(student_id, lesson_id)
);
create table public.watch_events (
  id uuid primary key default gen_random_uuid(), student_id uuid not null references public.profiles,
  lesson_id uuid not null references public.lessons, event_type text not null check (event_type in ('play','pause','progress','end')),
  position_seconds integer not null check (position_seconds >= 0), occurred_at timestamptz not null default now()
);
create index watch_events_student_lesson_idx on public.watch_events(student_id, lesson_id, occurred_at desc);

create table public.quizzes (
  id uuid primary key default gen_random_uuid(), course_id uuid not null references public.courses,
  title text not null, kind text not null default 'quiz' check (kind in ('quiz','mock')),
  duration_seconds integer check (duration_seconds is null or duration_seconds > 0),
  max_attempts integer not null default 1 check (max_attempts > 0),
  passing_percent numeric(5,2) not null default 0 check (passing_percent between 0 and 100),
  negative_marks integer not null default 0 check (negative_marks >= 0),
  shuffle_questions boolean not null default false, show_answers_after_close boolean not null default true,
  enforce_fullscreen boolean not null default false, max_violations integer check (max_violations is null or max_violations >= 0),
  starts_at timestamptz, ends_at timestamptz, published boolean not null default false,
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);
create table public.questions (
  id uuid primary key default gen_random_uuid(), body text not null,
  kind text not null default 'single' check (kind in ('single','multiple')),
  explanation text, default_marks integer not null default 1 check (default_marks >= 0)
);
create table public.options (
  id uuid primary key default gen_random_uuid(), question_id uuid not null references public.questions on delete cascade,
  body text not null, is_correct boolean not null default false, position integer not null,
  unique(question_id, position)
);
create table public.quiz_questions (
  quiz_id uuid not null references public.quizzes on delete cascade,
  question_id uuid not null references public.questions,
  position integer not null, marks integer not null check (marks >= 0),
  primary key(quiz_id, question_id), unique(quiz_id, position)
);
create table public.attempts (
  id uuid primary key default gen_random_uuid(), quiz_id uuid not null references public.quizzes,
  student_id uuid not null references public.profiles, started_at timestamptz not null default now(),
  submitted_at timestamptz, status text not null default 'in_progress' check (status in ('in_progress','submitted','graded')),
  attempt_number integer not null check (attempt_number > 0), unique(quiz_id, student_id, attempt_number)
);
create index attempts_student_quiz_idx on public.attempts(student_id, quiz_id, started_at desc);
create table public.answers (
  attempt_id uuid not null references public.attempts on delete cascade,
  question_id uuid not null references public.questions,
  selected_option_ids uuid[] not null default '{}', saved_at timestamptz not null default now(),
  primary key(attempt_id, question_id)
);
create table public.results (
  attempt_id uuid primary key references public.attempts on delete cascade,
  score integer not null, max_score integer not null check (max_score >= 0),
  passed boolean not null, graded_at timestamptz not null default now()
);
create table public.violations (
  id uuid primary key default gen_random_uuid(), attempt_id uuid not null references public.attempts on delete cascade,
  event_type text not null, occurred_at timestamptz not null default now()
);
create table public.assignments (
  id uuid primary key default gen_random_uuid(), course_id uuid not null references public.courses,
  title text not null, instructions text, starts_at timestamptz, ends_at timestamptz, published boolean not null default false
);
create table public.submissions (
  id uuid primary key default gen_random_uuid(), assignment_id uuid not null references public.assignments,
  student_id uuid not null references public.profiles, storage_path text not null,
  status text not null default 'submitted' check (status in ('submitted','evaluated')),
  submitted_at timestamptz not null default now(), unique(assignment_id, student_id)
);
create table public.evaluations (
  submission_id uuid primary key references public.submissions on delete cascade,
  faculty_id uuid not null references public.profiles, marks integer not null check (marks >= 0),
  comments text, annotation jsonb not null default '{}'::jsonb, evaluated_at timestamptz not null default now()
);
create table public.discussion_topics (
  id uuid primary key default gen_random_uuid(), lesson_id uuid not null references public.lessons,
  author_id uuid not null references public.profiles, title text not null,
  body text not null, created_at timestamptz not null default now()
);
create table public.discussion_replies (
  id uuid primary key default gen_random_uuid(), topic_id uuid not null references public.discussion_topics on delete cascade,
  author_id uuid not null references public.profiles, body text not null,
  created_at timestamptz not null default now()
);
create table public.announcements (
  id uuid primary key default gen_random_uuid(), batch_id uuid references public.batches,
  title text not null, body text not null, published_at timestamptz, created_at timestamptz not null default now()
);

create table public.coupons (
  id uuid primary key default gen_random_uuid(), code text not null unique,
  discount_type text not null check (discount_type in ('percent','fixed')),
  discount_value integer not null check (discount_value > 0),
  expires_at timestamptz, usage_limit integer check (usage_limit is null or usage_limit > 0),
  enabled boolean not null default true
);
create table public.coupon_items (
  id uuid primary key default gen_random_uuid(),
  coupon_id uuid not null references public.coupons on delete cascade,
  course_id uuid references public.courses, batch_id uuid references public.batches,
  check ((course_id is null) <> (batch_id is null))
);
create unique index coupon_course_item_idx on public.coupon_items(coupon_id, course_id) where course_id is not null;
create unique index coupon_batch_item_idx on public.coupon_items(coupon_id, batch_id) where batch_id is not null;
create table public.coupon_redemptions (
  id uuid primary key default gen_random_uuid(), coupon_id uuid not null references public.coupons,
  student_id uuid not null references public.profiles, redeemed_at timestamptz not null default now()
);
create table public.orders (
  id uuid primary key default gen_random_uuid(), student_id uuid not null references public.profiles,
  course_id uuid references public.courses, batch_id uuid references public.batches,
  coupon_id uuid references public.coupons, amount_paise integer not null check (amount_paise >= 0),
  gst_paise integer not null default 0 check (gst_paise >= 0), currency text not null default 'INR',
  provider_order_id text unique, status text not null default 'created' check (status in ('created','paid','failed','refunded')),
  created_at timestamptz not null default now(), check ((course_id is null) <> (batch_id is null))
);
create table public.payments (
  id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders,
  provider_payment_id text not null unique, amount_paise integer not null check (amount_paise >= 0),
  status text not null check (status in ('captured','failed','refunded')),
  created_at timestamptz not null default now()
);
create table public.webhook_events (
  id uuid primary key default gen_random_uuid(), provider text not null,
  provider_event_id text not null, event_type text not null, received_at timestamptz not null default now(),
  processed_at timestamptz, unique(provider, provider_event_id)
);
create table public.invoices (
  id uuid primary key default gen_random_uuid(), order_id uuid not null unique references public.orders,
  financial_year text not null, number integer not null check (number > 0),
  storage_path text not null, buyer_gstin text, issued_at timestamptz not null default now(),
  unique(financial_year, number)
);
create table public.devices (
  id uuid primary key default gen_random_uuid(), student_id uuid not null references public.profiles,
  fingerprint_hash text not null, last_seen_at timestamptz not null default now(), revoked_at timestamptz,
  unique(student_id, fingerprint_hash)
);
create table public.live_classes (
  id uuid primary key default gen_random_uuid(), batch_id uuid not null references public.batches,
  title text not null, starts_at timestamptz not null, ends_at timestamptz not null,
  meet_url text not null, recording_lesson_id uuid references public.lessons,
  check (ends_at > starts_at)
);
create table public.notifications (
  id uuid primary key default gen_random_uuid(), student_id uuid not null references public.profiles,
  kind text not null, title text not null, body text not null,
  read_at timestamptz, created_at timestamptz not null default now()
);
create table public.notification_preferences (
  student_id uuid primary key references public.profiles,
  email boolean not null default true, whatsapp boolean not null default false,
  web_push boolean not null default false
);
create table public.ai_jobs (
  id uuid primary key default gen_random_uuid(), lesson_id uuid not null references public.lessons,
  kind text not null check (kind in ('summary','notes','quiz')),
  status text not null default 'pending' check (status in ('pending','running','review','approved','failed')),
  result jsonb, token_cost integer not null default 0 check (token_cost >= 0),
  created_at timestamptz not null default now(), unique(lesson_id, kind)
);
create table public.referrals (
  id uuid primary key default gen_random_uuid(), referrer_id uuid not null references public.profiles,
  referred_id uuid not null unique references public.profiles,
  code text not null, status text not null default 'pending' check (status in ('pending','qualified','rewarded','rejected')),
  created_at timestamptz not null default now(), check (referrer_id <> referred_id)
);
create table public.leaderboard_entries (
  quiz_id uuid not null references public.quizzes, student_id uuid not null references public.profiles,
  rank integer not null check (rank > 0), score integer not null,
  primary key(quiz_id, student_id)
);
create table public.audit_log (
  id uuid primary key default gen_random_uuid(), actor_id uuid references public.profiles,
  action text not null, target_table text not null, target_id uuid,
  details jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);

-- Functions used by policies are security definer to avoid recursive profile reads.
create function private.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
$$;
create function private.teaches_batch(p_batch uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.faculty_batch_assignments f join public.profiles p on p.id = f.faculty_id
    where f.faculty_id = auth.uid() and f.batch_id = p_batch and p.role = 'faculty')
$$;
create function private.can_study_course(p_course uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.enrollments e where e.student_id = auth.uid()
    and e.revoked_at is null and (e.valid_until is null or e.valid_until > now())
    and (e.course_id = p_course or exists
      (select 1 from public.batch_courses bc where bc.batch_id = e.batch_id and bc.course_id = p_course)))
$$;
create function private.teaches_course(p_course uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.batch_courses bc join public.faculty_batch_assignments f on f.batch_id = bc.batch_id
    join public.profiles p on p.id = f.faculty_id
    where bc.course_id = p_course and f.faculty_id = auth.uid() and p.role = 'faculty')
$$;
create function private.lesson_course(p_lesson uuid) returns uuid language sql stable security definer set search_path = '' as $$
  select c.id from public.lessons l join public.chapters ch on ch.id = l.chapter_id
    join public.courses c on c.id = ch.course_id where l.id = p_lesson
$$;
grant usage on schema private to anon, authenticated;
grant execute on all functions in schema private to anon, authenticated;
grant select on all tables in schema public to anon, authenticated;
grant insert, update, delete on all tables in schema public to authenticated;

-- Every table is closed by default; only administrators can mutate directly.
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy admin_all on public.%I for all to authenticated using (private.is_admin()) with check (private.is_admin())', t);
  end loop;
end $$;
create policy own_profile on public.profiles for select to authenticated using (id = auth.uid());
create policy published_courses on public.courses for select to anon, authenticated using (published or private.can_study_course(id) or private.teaches_course(id));
create policy visible_chapters on public.chapters for select to anon, authenticated using (
  exists (select 1 from public.courses c where c.id = course_id and c.published)
  or private.can_study_course(course_id) or private.teaches_course(course_id)
);
create policy visible_lessons on public.lessons for select to anon, authenticated using (
  published and ((is_preview and exists (select 1 from public.courses c where c.id = private.lesson_course(lessons.id) and c.published))
    or private.can_study_course((select course_id from public.chapters where id = chapter_id)))
  or private.teaches_course((select course_id from public.chapters where id = chapter_id))
);
create policy visible_assets on public.lesson_assets for select to anon, authenticated using (
  private.can_study_course(private.lesson_course(lesson_id)) or private.teaches_course(private.lesson_course(lesson_id))
  or exists (select 1 from public.lessons l join public.courses c on c.id = private.lesson_course(l.id)
    where l.id = lesson_id and l.published and l.is_preview and c.published)
);
create policy visible_batches on public.batches for select to authenticated using (
  published or private.teaches_batch(id) or exists (select 1 from public.enrollments e where e.batch_id = batches.id and e.student_id = auth.uid())
);
create policy visible_batch_courses on public.batch_courses for select to authenticated using (
  private.can_study_course(course_id) or private.teaches_batch(batch_id)
);
create policy own_faculty_assignments on public.faculty_batch_assignments for select to authenticated using (faculty_id = auth.uid());
create policy own_enrollments on public.enrollments for select to authenticated using (student_id = auth.uid() or private.teaches_batch(batch_id));
create policy own_progress on public.lesson_progress for select to authenticated using (student_id = auth.uid());
create policy own_watch_events on public.watch_events for select to authenticated using (student_id = auth.uid());
create policy visible_quizzes on public.quizzes for select to authenticated using (
  published and private.can_study_course(course_id) or private.teaches_course(course_id)
);
create policy own_attempts on public.attempts for select to authenticated using (student_id = auth.uid());
create policy own_answers on public.answers for select to authenticated using (
  exists (select 1 from public.attempts a where a.id = attempt_id and a.student_id = auth.uid())
);
create policy own_results on public.results for select to authenticated using (
  exists (select 1 from public.attempts a where a.id = attempt_id and a.student_id = auth.uid())
);
create policy own_violations on public.violations for select to authenticated using (
  exists (select 1 from public.attempts a where a.id = attempt_id and a.student_id = auth.uid())
);
create policy visible_assignments on public.assignments for select to authenticated using (
  published and private.can_study_course(course_id) or private.teaches_course(course_id)
);
create policy own_submissions on public.submissions for select to authenticated using (student_id = auth.uid());
create policy own_evaluations on public.evaluations for select to authenticated using (
  exists (select 1 from public.submissions s where s.id = submission_id and s.student_id = auth.uid())
);
create policy visible_topics on public.discussion_topics for select to authenticated using (
  private.can_study_course(private.lesson_course(lesson_id)) or private.teaches_course(private.lesson_course(lesson_id))
);
create policy visible_replies on public.discussion_replies for select to authenticated using (
  exists (select 1 from public.discussion_topics t where t.id = topic_id)
);
create policy visible_announcements on public.announcements for select to authenticated using (
  published_at <= now() and (batch_id is null or exists (select 1 from public.enrollments e where e.batch_id = announcements.batch_id and e.student_id = auth.uid() and e.revoked_at is null))
  or private.teaches_batch(batch_id)
);
create policy own_orders on public.orders for select to authenticated using (student_id = auth.uid());
create policy own_payments on public.payments for select to authenticated using (
  exists (select 1 from public.orders o where o.id = order_id and o.student_id = auth.uid())
);
create policy own_invoices on public.invoices for select to authenticated using (
  exists (select 1 from public.orders o where o.id = order_id and o.student_id = auth.uid())
);
create policy own_devices on public.devices for select to authenticated using (student_id = auth.uid());
create policy visible_live_classes on public.live_classes for select to authenticated using (
  private.teaches_batch(batch_id) or (now() between starts_at - interval '15 minutes' and ends_at and
  exists (select 1 from public.enrollments e where e.batch_id = live_classes.batch_id and e.student_id = auth.uid() and e.revoked_at is null and (e.valid_until is null or e.valid_until > now())))
);
create policy own_notifications on public.notifications for select to authenticated using (student_id = auth.uid());
create policy own_preferences on public.notification_preferences for select to authenticated using (student_id = auth.uid());
create policy own_referrals on public.referrals for select to authenticated using (referrer_id = auth.uid() or referred_id = auth.uid());
create policy visible_leaderboard on public.leaderboard_entries for select to authenticated using (
  exists (select 1 from public.quizzes q where q.id = quiz_id and q.ends_at <= now() and private.can_study_course(q.course_id))
);
