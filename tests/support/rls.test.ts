import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { asUser, startTestDatabase, type TestDatabase } from './db';

const adminId = '00000000-0000-4000-8000-000000000001';
const studentId = '00000000-0000-4000-8000-000000000003';
const otherId = '00000000-0000-4000-8000-000000000004';
const courseId = '10000000-0000-4000-8000-000000000001';
const lessonId = '40000000-0000-4000-8000-000000000001';
const previewId = '40000000-0000-4000-8000-000000000002';
let db: TestDatabase;

beforeAll(async () => {
  db = await startTestDatabase();
  await db.admin.query(`
    insert into auth.users(id) values ('${adminId}'), ('${studentId}'), ('${otherId}');
    insert into public.profiles(id,name,role) values
      ('${adminId}','Admin','admin'), ('${studentId}','Student','student'), ('${otherId}','Other','student');
    insert into public.courses(id,title,level,published) values ('${courseId}','Accounting','foundation',true);
    insert into public.chapters(id,course_id,title,position) values
      ('50000000-0000-4000-8000-000000000001','${courseId}','Chapter',0);
    insert into public.lessons(id,chapter_id,title,position,published) values
      ('${lessonId}','50000000-0000-4000-8000-000000000001','Private lesson',0,true);
    insert into public.lessons(id,chapter_id,title,position,published,is_preview) values
      ('${previewId}','50000000-0000-4000-8000-000000000001','Free preview',1,true,true);
    insert into public.enrollments(student_id,course_id,source,valid_until) values
      ('${studentId}','${courseId}','manual',now() + interval '1 day');
    insert into public.batches(id,title) values
      ('20000000-0000-4000-8000-000000000001','Own batch'),
      ('20000000-0000-4000-8000-000000000002','Other batch');
    insert into public.enrollments(student_id,batch_id,source,valid_until) values
      ('${studentId}','20000000-0000-4000-8000-000000000001','manual',now() + interval '1 day');
    insert into public.announcements(batch_id,title,body,published_at) values
      ('20000000-0000-4000-8000-000000000002','Other batch notice','Private',now());
    insert into public.live_classes(batch_id,title,starts_at,ends_at,meet_url) values
      ('20000000-0000-4000-8000-000000000002','Other batch class',now(),now() + interval '1 hour','https://example.invalid/meet');
    insert into public.questions(body) values ('Which option is correct?');
  `);
}, 120_000);
afterAll(async () => {
  if (db) await db.close();
});

describe('initial RLS', () => {
  it('enables RLS on every public table', async () => {
    const rows = await db.admin.query<{ tablename: string; rowsecurity: boolean }>(
      `select tablename, rowsecurity from pg_tables where schemaname = 'public'`,
    );
    expect(rows.rows).toHaveLength(40);
    expect(rows.rows.every((row) => row.rowsecurity)).toBe(true);
  });
  it('allows published catalogue reads but keeps lesson content behind enrolment', async () => {
    expect(await asUser(db.admin, 'anon', null, 'select id from public.courses')).toHaveLength(1);
    expect(
      await asUser(db.admin, 'authenticated', studentId, 'select id from public.lessons'),
    ).toHaveLength(2);
    expect(
      await asUser(db.admin, 'authenticated', otherId, 'select id from public.lessons'),
    ).toEqual([{ id: previewId }]);
    expect(await asUser(db.admin, 'anon', null, 'select id from public.lessons')).toEqual([
      { id: previewId },
    ]);
  });
  it('hides other students and rejects direct student writes', async () => {
    const rows = await asUser(
      db.admin,
      'authenticated',
      studentId,
      'select id from public.profiles',
    );
    expect(rows).toEqual([{ id: studentId }]);
    await expect(
      asUser(
        db.admin,
        'authenticated',
        studentId,
        `update public.courses set title = 'Tampered' where id = '${courseId}' returning id`,
      ),
    ).resolves.toHaveLength(0);
    expect(
      await asUser(db.admin, 'authenticated', adminId, 'select id from public.profiles'),
    ).toHaveLength(3);
  });
  it('does not expose correct-answer source rows to students', async () => {
    expect(
      await asUser(db.admin, 'authenticated', studentId, 'select id from public.questions'),
    ).toHaveLength(0);
    expect(
      await asUser(db.admin, 'authenticated', adminId, 'select id from public.questions'),
    ).toHaveLength(1);
  });
  it('does not leak other batches announcements or Meet links', async () => {
    expect(
      await asUser(db.admin, 'authenticated', studentId, 'select id from public.announcements'),
    ).toHaveLength(0);
    expect(
      await asUser(
        db.admin,
        'authenticated',
        studentId,
        'select meet_url from public.live_classes',
      ),
    ).toHaveLength(0);
  });
  it('revokes batch announcements when enrolment expires', async () => {
    await db.admin.query(`insert into public.announcements(batch_id,title,body,published_at) values
      ('20000000-0000-4000-8000-000000000001','Own batch notice','Private',now())`);
    expect(
      await asUser(db.admin, 'authenticated', studentId, 'select title from public.announcements'),
    ).toEqual([{ title: 'Own batch notice' }]);
    await db.admin.query(`update public.enrollments set valid_until = now() - interval '1 day'
      where student_id = '${studentId}' and batch_id = '20000000-0000-4000-8000-000000000001'`);
    expect(
      await asUser(db.admin, 'authenticated', studentId, 'select title from public.announcements'),
    ).toHaveLength(0);
  });
  it('revokes private lesson reads when enrolment expires', async () => {
    await db.admin.query(
      `update public.enrollments set valid_until = now() - interval '1 day' where student_id = '${studentId}'`,
    );
    expect(
      await asUser(db.admin, 'authenticated', studentId, 'select id from public.lessons'),
    ).toEqual([{ id: previewId }]);
  });
});
