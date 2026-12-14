import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { asUser, startTestDatabase, type TestDatabase } from './db';

const adminId = '00000000-0000-4000-8000-000000000001';
const facultyId = '00000000-0000-4000-8000-000000000002';
const studentId = '00000000-0000-4000-8000-000000000003';
const otherId = '00000000-0000-4000-8000-000000000004';
const courseId = '10000000-0000-4000-8000-000000000001';
const otherCourseId = '10000000-0000-4000-8000-000000000002';
const ownBatchId = '20000000-0000-4000-8000-000000000001';
const otherBatchId = '20000000-0000-4000-8000-000000000002';
const lessonId = '40000000-0000-4000-8000-000000000001';
const previewId = '40000000-0000-4000-8000-000000000002';
const otherLessonId = '40000000-0000-4000-8000-000000000003';
const quizId = '30000000-0000-4000-8000-000000000001';
const questionId = '60000000-0000-4000-8000-000000000001';
const attemptId = '70000000-0000-4000-8000-000000000001';
const assignmentId = '80000000-0000-4000-8000-000000000001';
const submissionId = '90000000-0000-4000-8000-000000000001';
const orderId = 'a0000000-0000-4000-8000-000000000001';
let db: TestDatabase;

beforeAll(async () => {
  db = await startTestDatabase();
  await db.admin.query(`
    insert into auth.users(id) values ('${adminId}'), ('${facultyId}'), ('${studentId}'), ('${otherId}');
    insert into public.profiles(id,name,role) values
      ('${adminId}','Admin','admin'),
      ('${facultyId}','Faculty','faculty'),
      ('${studentId}','Student','student'),
      ('${otherId}','Other','student');
    insert into public.courses(id,title,level,published) values
      ('${courseId}','Accounting','foundation',true),
      ('${otherCourseId}','Secret Final Audit','final',false);
    insert into public.chapters(id,course_id,title,position) values
      ('50000000-0000-4000-8000-000000000001','${courseId}','Chapter',0),
      ('50000000-0000-4000-8000-000000000002','${otherCourseId}','Private Chapter',0);
    insert into public.lessons(id,chapter_id,title,position,published) values
      ('${lessonId}','50000000-0000-4000-8000-000000000001','Private lesson',0,true),
      ('${otherLessonId}','50000000-0000-4000-8000-000000000002','Unassigned batch lesson',0,false);
    insert into public.lessons(id,chapter_id,title,position,published,is_preview) values
      ('${previewId}','50000000-0000-4000-8000-000000000001','Free preview',1,true,true);
    insert into public.enrollments(student_id,course_id,source,valid_until) values
      ('${studentId}','${courseId}','manual',now() + interval '1 day');
    insert into public.batches(id,title,published) values
      ('${ownBatchId}','Own batch',false),
      ('${otherBatchId}','Other batch',false);
    insert into public.batch_courses(batch_id,course_id) values
      ('${ownBatchId}','${courseId}'),
      ('${otherBatchId}','${otherCourseId}');
    insert into public.faculty_batch_assignments(faculty_id,batch_id) values
      ('${facultyId}','${ownBatchId}');
    insert into public.enrollments(student_id,batch_id,source,valid_until) values
      ('${studentId}','${ownBatchId}','manual',now() + interval '1 day'),
      ('${otherId}','${otherBatchId}','manual',now() + interval '1 day');
    insert into public.announcements(batch_id,title,body,published_at) values
      ('${otherBatchId}','Other batch notice','Private',now());
    insert into public.live_classes(batch_id,title,starts_at,ends_at,meet_url) values
      ('${otherBatchId}','Other batch class',now(),now() + interval '1 hour','https://example.invalid/other-meet');
    insert into public.quizzes(id,course_id,title,published) values
      ('${quizId}','${courseId}','Quiz 1',true);
    insert into public.questions(id,body) values
      ('${questionId}','Which option is correct?');
    insert into public.attempts(id,quiz_id,student_id,attempt_number) values
      ('${attemptId}','${quizId}','${studentId}',1);
    insert into public.assignments(id,course_id,title,published) values
      ('${assignmentId}','${courseId}','Descriptive 1',true);
    insert into public.submissions(id,assignment_id,student_id,storage_path) values
      ('${submissionId}','${assignmentId}','${studentId}','submissions/demo.pdf');
    insert into public.orders(id,student_id,course_id,amount_paise,gst_paise,status) values
      ('${orderId}','${studentId}','${courseId}',100000,18000,'created');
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
    expect(rows.rows).toHaveLength(41);
    expect(rows.rows.every((row) => row.rowsecurity)).toBe(true);
  });
  it('scopes playback grants to their student and rejects a different student device', async () => {
    const ownDevice = 'b0000000-0000-4000-8000-000000000001';
    const otherDevice = 'b0000000-0000-4000-8000-000000000002';
    await db.admin.query(`insert into public.devices(id,student_id,fingerprint_hash) values
      ('${ownDevice}','${studentId}','own-device'),
      ('${otherDevice}','${otherId}','other-device')`);
    await db.admin
      .query(`insert into public.playback_grants(student_id,lesson_id,device_id,idempotency_key,expires_at) values
      ('${studentId}','${lessonId}','${ownDevice}','first-grant',now() + interval '5 minutes')`);
    expect(
      await asUser(db.admin, 'authenticated', studentId, 'select id from public.playback_grants'),
    ).toHaveLength(1);
    expect(
      await asUser(db.admin, 'authenticated', otherId, 'select id from public.playback_grants'),
    ).toHaveLength(0);
    await expect(
      db.admin
        .query(`insert into public.playback_grants(student_id,lesson_id,device_id,idempotency_key,expires_at) values
      ('${studentId}','${lessonId}','${otherDevice}','wrong-device',now() + interval '5 minutes')`),
    ).rejects.toThrow();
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
    ).toHaveLength(4);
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

  it('enforces faculty isolation to assigned batches only', async () => {
    await db.admin.query(`
      insert into public.announcements(batch_id,title,body,published_at) values
        ('${ownBatchId}','Own batch notice','Private',now());
      insert into public.live_classes(batch_id,title,starts_at,ends_at,meet_url) values
        ('${ownBatchId}','Own batch live',now(),now() + interval '1 hour','https://example.invalid/own-meet');
    `);

    const facultyCourses = await asUser<{ id: string }>(
      db.admin,
      'authenticated',
      facultyId,
      'select id from public.courses order by id',
    );
    expect(facultyCourses).toEqual([{ id: courseId }]);

    const facultyBatches = await asUser<{ id: string }>(
      db.admin,
      'authenticated',
      facultyId,
      'select id from public.batches order by id',
    );
    expect(facultyBatches).toEqual([{ id: ownBatchId }]);

    const facultyEnrollments = await asUser<{ student_id: string; batch_id: string }>(
      db.admin,
      'authenticated',
      facultyId,
      'select student_id, batch_id from public.enrollments',
    );
    expect(facultyEnrollments).toEqual([{ student_id: studentId, batch_id: ownBatchId }]);

    const facultyAnnouncements = await asUser<{ title: string }>(
      db.admin,
      'authenticated',
      facultyId,
      'select title from public.announcements',
    );
    expect(facultyAnnouncements).toEqual([{ title: 'Own batch notice' }]);

    const facultyMeets = await asUser<{ meet_url: string }>(
      db.admin,
      'authenticated',
      facultyId,
      'select meet_url from public.live_classes',
    );
    expect(facultyMeets).toEqual([{ meet_url: 'https://example.invalid/own-meet' }]);

    const facultyLessons = await asUser<{ id: string }>(
      db.admin,
      'authenticated',
      facultyId,
      'select id from public.lessons order by id',
    );
    expect(facultyLessons.map((r) => r.id)).toEqual([lessonId, previewId]);

    // Faculty cannot directly read assessment answers/submissions or student orders via RLS in v0.
    expect(
      await asUser(db.admin, 'authenticated', facultyId, 'select id from public.questions'),
    ).toHaveLength(0);
    expect(
      await asUser(db.admin, 'authenticated', facultyId, 'select id from public.submissions'),
    ).toHaveLength(0);
    expect(
      await asUser(db.admin, 'authenticated', facultyId, 'select id from public.orders'),
    ).toHaveLength(0);
  });

  it('gates live_classes.meet_url to the [starts_at - 15m, ends_at] window for enrolled students', async () => {
    await db.admin.query(`
      insert into public.live_classes(batch_id,title,starts_at,ends_at,meet_url) values
        ('${ownBatchId}','Future class',now() + interval '2 hours',now() + interval '3 hours','https://example.invalid/future-meet'),
        ('${ownBatchId}','Ended class',now() - interval '3 hours',now() - interval '2 hours','https://example.invalid/past-meet');
    `);

    const studentMeets = await asUser<{ meet_url: string }>(
      db.admin,
      'authenticated',
      studentId,
      'select meet_url from public.live_classes',
    );
    expect(studentMeets).toEqual([{ meet_url: 'https://example.invalid/own-meet' }]);
  });

  it('denies all non-admin direct writes across RLS policies and live queries', async () => {
    const writePolicies = await db.admin.query<{
      tablename: string;
      policyname: string;
      cmd: string;
    }>(
      `select tablename, policyname, cmd
       from pg_policies
       where schemaname = 'public' and cmd in ('INSERT', 'UPDATE', 'DELETE', 'ALL')
       order by tablename, policyname`,
    );
    expect(writePolicies.rows).toHaveLength(41);
    expect(writePolicies.rows.every((row) => row.policyname === 'admin_all')).toBe(true);

    const insertStatements = [
      `insert into public.courses(title,level) values ('Hacked','foundation')`,
      `insert into public.enrollments(student_id,course_id,source) values ('${otherId}','${courseId}','manual')`,
      `insert into public.orders(student_id,course_id,amount_paise,gst_paise) values ('${studentId}','${courseId}',1,0)`,
      `insert into public.payments(order_id,provider_payment_id,amount_paise,status) values ('${orderId}','pay_tamper',1,'captured')`,
      `insert into public.results(attempt_id,score,max_score,passed) values ('${attemptId}',100,100,true)`,
      `insert into public.evaluations(submission_id,faculty_id,marks) values ('${submissionId}','${facultyId}',99)`,
      `insert into public.audit_log(action,target_table) values ('tamper','courses')`,
      `insert into public.devices(student_id,fingerprint_hash) values ('${studentId}','fp_hacked')`,
      `insert into public.announcements(batch_id,title,body,published_at) values ('${ownBatchId}','Fake','Fake',now())`,
    ];

    for (const roleCase of [
      { role: 'anon' as const, userId: null },
      { role: 'authenticated' as const, userId: studentId },
      { role: 'authenticated' as const, userId: facultyId },
    ]) {
      for (const sql of insertStatements) {
        await expect(asUser(db.admin, roleCase.role, roleCase.userId, sql)).rejects.toThrow(
          /row-level security|permission denied/i,
        );
      }
      if (roleCase.role === 'anon') {
        await expect(
          asUser(
            db.admin,
            roleCase.role,
            roleCase.userId,
            `update public.enrollments set valid_until = now() + interval '999 days' returning id`,
          ),
        ).rejects.toThrow(/permission denied/i);
        await expect(
          asUser(
            db.admin,
            roleCase.role,
            roleCase.userId,
            `delete from public.orders returning id`,
          ),
        ).rejects.toThrow(/permission denied/i);
      } else {
        expect(
          await asUser(
            db.admin,
            roleCase.role,
            roleCase.userId,
            `update public.enrollments set valid_until = now() + interval '999 days' returning id`,
          ),
        ).toHaveLength(0);
        expect(
          await asUser(
            db.admin,
            roleCase.role,
            roleCase.userId,
            `delete from public.orders returning id`,
          ),
        ).toHaveLength(0);
        expect(
          await asUser(
            db.admin,
            roleCase.role,
            roleCase.userId,
            `update public.profiles set role = 'admin' where id = '${studentId}' returning id`,
          ),
        ).toHaveLength(0);
      }
    }
  });

  it('revokes batch announcements when enrolment expires', async () => {
    expect(
      await asUser(db.admin, 'authenticated', studentId, 'select title from public.announcements'),
    ).toEqual([{ title: 'Own batch notice' }]);
    await db.admin.query(`update public.enrollments set valid_until = now() - interval '1 day'
      where student_id = '${studentId}' and batch_id = '${ownBatchId}'`);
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

  it('revokes lesson, announcement, and live-class reads immediately when revoked_at is set', async () => {
    await db.admin.query(
      `update public.enrollments set valid_until = now() + interval '1 day', revoked_at = null where student_id = '${studentId}'`,
    );
    expect(
      await asUser(db.admin, 'authenticated', studentId, 'select id from public.lessons'),
    ).toHaveLength(2);
    expect(
      await asUser(db.admin, 'authenticated', studentId, 'select title from public.announcements'),
    ).toEqual([{ title: 'Own batch notice' }]);

    await db.admin.query(
      `update public.enrollments set revoked_at = now() where student_id = '${studentId}'`,
    );
    expect(
      await asUser(db.admin, 'authenticated', studentId, 'select id from public.lessons'),
    ).toEqual([{ id: previewId }]);
    expect(
      await asUser(db.admin, 'authenticated', studentId, 'select title from public.announcements'),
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
});
