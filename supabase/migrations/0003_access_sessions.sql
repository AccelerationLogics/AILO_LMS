-- Additive C2 data for account blocks, device sessions and playback view grants.
alter table public.profiles add column blocked_at timestamptz;
alter table public.devices add column active_session_hash text;
alter table public.devices add constraint devices_id_student_unique unique (id, student_id);

create table public.playback_grants (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles,
  lesson_id uuid not null references public.lessons,
  device_id uuid not null,
  idempotency_key text not null check (length(idempotency_key) between 1 and 128),
  issued_at timestamptz not null default now(),
  expires_at timestamptz not null,
  unique (student_id, lesson_id, idempotency_key),
  foreign key (device_id, student_id) references public.devices(id, student_id),
  check (expires_at > issued_at)
);
create index playback_grants_student_lesson_idx on public.playback_grants(student_id, lesson_id, issued_at desc);

alter table public.playback_grants enable row level security;
create policy admin_all on public.playback_grants for all to authenticated
  using (private.is_admin()) with check (private.is_admin());
create policy own_playback_grants on public.playback_grants for select to authenticated
  using (student_id = auth.uid());
grant select, insert, update, delete on public.playback_grants to authenticated;
