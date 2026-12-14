-- Keep batch announcements private after enrolment expiry.
drop policy if exists visible_announcements on public.announcements;
create policy visible_announcements on public.announcements for select to authenticated using (
  (published_at <= now() and (
    batch_id is null or exists (
      select 1 from public.enrollments e
      where e.batch_id = announcements.batch_id
        and e.student_id = auth.uid()
        and e.revoked_at is null
        and (e.valid_until is null or e.valid_until > now())
    )
  )) or private.teaches_batch(batch_id)
);
