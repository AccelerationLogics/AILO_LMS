-- Fictional local development data only. Never apply to a real tenant.
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at)
values
('00000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'admin@example.invalid', '', now(), now(), now()),
('00000000-0000-4000-8000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'faculty@example.invalid', '', now(), now(), now()),
('00000000-0000-4000-8000-000000000003', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'student1@example.invalid', '', now(), now(), now()),
('00000000-0000-4000-8000-000000000004', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'student2@example.invalid', '', now(), now(), now()),
('00000000-0000-4000-8000-000000000005', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'student3@example.invalid', '', now(), now(), now())
on conflict (id) do nothing;
insert into public.profiles (id, name, role) values
('00000000-0000-4000-8000-000000000001', 'Demo Admin', 'admin'),
('00000000-0000-4000-8000-000000000002', 'Demo Faculty', 'faculty'),
('00000000-0000-4000-8000-000000000003', 'Demo Student One', 'student'),
('00000000-0000-4000-8000-000000000004', 'Demo Student Two', 'student'),
('00000000-0000-4000-8000-000000000005', 'Demo Student Three', 'student')
on conflict (id) do nothing;
insert into public.courses (id, title, level, subject, published) values
('10000000-0000-4000-8000-000000000001', 'CA Foundation Accounting', 'foundation', 'Accounting', true),
('10000000-0000-4000-8000-000000000002', 'CA Intermediate Taxation', 'intermediate', 'Taxation', true)
on conflict (id) do nothing;
insert into public.batches (id, title, published) values
('20000000-0000-4000-8000-000000000001', 'Demo Foundation Batch', true)
on conflict (id) do nothing;
insert into public.batch_courses (batch_id, course_id) values
('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001')
on conflict do nothing;
insert into public.faculty_batch_assignments (faculty_id, batch_id) values
('00000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000001')
on conflict do nothing;
insert into public.enrollments (student_id, batch_id, source, valid_until) values
('00000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000001', 'manual', now() + interval '90 days');
insert into public.quizzes (id, course_id, title, published) values
('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Accounting Basics', true)
on conflict (id) do nothing;
