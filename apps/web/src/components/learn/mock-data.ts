import {
  findEnrollmentsForCourse,
  getLessonViewCount,
  isEnrollmentActive,
  isEnrollmentExpired,
} from './access-gating';
import type {
  AiJobsRow,
  BatchCoursesRow,
  BatchesRow,
  ChaptersRow,
  CouponItemsRow,
  CouponsRow,
  CourseMetadata,
  CoursesRow,
  DeviceDisplayMeta,
  DevicesRow,
  EnrollmentsRow,
  InvoiceRecordView,
  InvoicesRow,
  LessonAssetsRow,
  LessonMetadata,
  LessonProgressRow,
  LessonsRow,
  LiveClassesRow,
  OrdersRow,
  PaymentsRow,
  ProfilesRow,
  WatchEventsRow,
} from './contracts';

export const MOCK_NOW_ISO = '2026-12-14T06:20:00Z';
export const CURRENT_DEVICE_FINGERPRINT = 'fp_laptop_chrome_01';

export const MOCK_STUDENT_PROFILE: ProfilesRow = {
  id: '00000000-0000-4000-8000-000000000003',
  name: 'Aarav Mehta',
  phone: '+91 98201 44510',
  email: 'student1@example.invalid',
  role: 'student',
  created_at: '2026-08-15T09:30:00Z',
};

export const MOCK_COURSES: readonly CoursesRow[] = [
  {
    id: '10000000-0000-4000-8000-000000000001',
    title: 'CA Foundation: Accounting Principles & Partnership',
    description:
      'Complete conceptual coverage of accounting standards, BRS, depreciation, partnership accounts, and company final accounts.',
    level: 'foundation',
    subject: 'Accounting',
    price_paise: 1499900,
    published: true,
    created_at: '2026-09-01T08:00:00Z',
  },
  {
    id: '10000000-0000-4000-8000-000000000002',
    title: 'CA Intermediate: Direct & Indirect Taxation (AY 2027-28)',
    description:
      'Exam-oriented coverage of Income Tax heads, deductions, TDS/TCS, and GST supply, ITC, and return compliance.',
    level: 'intermediate',
    subject: 'Taxation',
    price_paise: 2199900,
    published: true,
    created_at: '2026-09-10T08:00:00Z',
  },
  {
    id: '10000000-0000-4000-8000-000000000003',
    title: 'CA Final: Financial Reporting (Ind AS Mastery)',
    description:
      'Deep dive into Ind AS 115, Ind AS 116, financial instruments (Ind AS 109), and business combinations with RTP case studies.',
    level: 'final',
    subject: 'Financial Reporting',
    price_paise: 2999900,
    published: true,
    created_at: '2026-10-05T08:00:00Z',
  },
  {
    id: '10000000-0000-4000-8000-000000000004',
    title: 'CA Foundation: Business Laws & Contract Act Orientation',
    description:
      'Free foundational orientation covering Indian Contract Act essentials and case-writing structure for CA exams.',
    level: 'foundation',
    subject: 'Business Laws',
    price_paise: 0,
    published: true,
    created_at: '2026-10-20T08:00:00Z',
  },
];

export const MOCK_COURSE_META: Readonly<Record<string, CourseMetadata>> = {
  '10000000-0000-4000-8000-000000000001': {
    courseId: '10000000-0000-4000-8000-000000000001',
    durationLabel: '64 hrs HD DRM',
    facultyName: 'CA Siddharth Kulkarni',
    validityDays: 180,
    defaultViewLimit: 3,
  },
  '10000000-0000-4000-8000-000000000002': {
    courseId: '10000000-0000-4000-8000-000000000002',
    durationLabel: '88 hrs HD DRM',
    facultyName: 'CA Meera Deshmukh',
    validityDays: 180,
    defaultViewLimit: 3,
  },
  '10000000-0000-4000-8000-000000000003': {
    courseId: '10000000-0000-4000-8000-000000000003',
    durationLabel: '110 hrs HD DRM',
    facultyName: 'CA Raghav Iyer',
    validityDays: 270,
    defaultViewLimit: 2,
  },
  '10000000-0000-4000-8000-000000000004': {
    courseId: '10000000-0000-4000-8000-000000000004',
    durationLabel: '8 hrs Open Preview',
    facultyName: 'Adv. Priya Nair',
    validityDays: 365,
    defaultViewLimit: null,
  },
};

export const MOCK_BATCHES: readonly BatchesRow[] = [
  {
    id: '20000000-0000-4000-8000-000000000001',
    title: 'Jan 2027 CA Foundation Evening Batch',
    starts_at: '2026-10-01T00:00:00Z',
    ends_at: '2027-06-15T23:59:59Z',
    published: true,
    price_paise: 1899900,
  },
];

export const MOCK_BATCH_COURSES: readonly BatchCoursesRow[] = [
  {
    batch_id: '20000000-0000-4000-8000-000000000001',
    course_id: '10000000-0000-4000-8000-000000000001',
  },
];

export const MOCK_CHAPTERS: readonly ChaptersRow[] = [
  {
    id: 'ch-acc-1',
    course_id: '10000000-0000-4000-8000-000000000001',
    title: 'Chapter 1: Theoretical Framework & Accounting Process',
    position: 0,
  },
  {
    id: 'ch-acc-2',
    course_id: '10000000-0000-4000-8000-000000000001',
    title: 'Chapter 2: Bank Reconciliation & Depreciation',
    position: 1,
  },
  {
    id: 'ch-tax-1',
    course_id: '10000000-0000-4000-8000-000000000002',
    title: 'Chapter 1: Residential Status & Scope of Total Income',
    position: 0,
  },
  {
    id: 'ch-tax-2',
    course_id: '10000000-0000-4000-8000-000000000002',
    title: 'Chapter 2: Input Tax Credit (GST Sec 16-18)',
    position: 1,
  },
  {
    id: 'ch-fr-1',
    course_id: '10000000-0000-4000-8000-000000000003',
    title: 'Chapter 1: Ind AS 115 Revenue from Contracts with Customers',
    position: 0,
  },
  {
    id: 'ch-law-1',
    course_id: '10000000-0000-4000-8000-000000000004',
    title: 'Chapter 1: Essentials of a Valid Contract',
    position: 0,
  },
];

export const MOCK_LESSONS: readonly LessonsRow[] = [
  {
    id: 'l-acc-1',
    chapter_id: 'ch-acc-1',
    title: 'Accounting Concepts, Conventions & GAAP (Free Preview)',
    position: 0,
    is_preview: true,
    published: true,
  },
  {
    id: 'l-acc-2',
    chapter_id: 'ch-acc-1',
    title: 'Double-Entry Ledger Posting & Trial Balance',
    position: 1,
    is_preview: false,
    published: true,
  },
  {
    id: 'l-acc-3',
    chapter_id: 'ch-acc-2',
    title: 'Bank Reconciliation Statement — Adjusted Cash Book',
    position: 0,
    is_preview: false,
    published: true,
  },
  {
    id: 'l-acc-4',
    chapter_id: 'ch-acc-2',
    title: 'Depreciation SLM vs WDV & Retrospective Change',
    position: 1,
    is_preview: false,
    published: true,
  },
  {
    id: 'l-tax-1',
    chapter_id: 'ch-tax-1',
    title: 'Section 6 Residential Status Matrix (Free Preview)',
    position: 0,
    is_preview: true,
    published: true,
  },
  {
    id: 'l-tax-2',
    chapter_id: 'ch-tax-2',
    title: 'Blocked Credits under Section 17(5) CGST Act',
    position: 0,
    is_preview: false,
    published: true,
  },
  {
    id: 'l-fr-1',
    chapter_id: 'ch-fr-1',
    title: 'Five-Step Revenue Model Overview (Free Preview)',
    position: 0,
    is_preview: true,
    published: true,
  },
  {
    id: 'l-fr-2',
    chapter_id: 'ch-fr-1',
    title: 'Contract Modifications & Variable Consideration',
    position: 1,
    is_preview: false,
    published: true,
  },
  {
    id: 'l-law-1',
    chapter_id: 'ch-law-1',
    title: 'Offer, Acceptance & Revocation Rules (Free Preview)',
    position: 0,
    is_preview: true,
    published: true,
  },
];

export const MOCK_LESSON_META: Readonly<Record<string, LessonMetadata>> = {
  'l-acc-1': {
    lessonId: 'l-acc-1',
    durationSeconds: 1840,
    summaryText:
      'Covers Going Concern, Accrual, Consistency, Materiality, and Conservatism with ICAI exam illustrations.',
  },
  'l-acc-2': {
    lessonId: 'l-acc-2',
    durationSeconds: 2460,
    summaryText:
      'Walks through compound journal entries, ledger balancing, and suspense account rectification.',
  },
  'l-acc-3': {
    lessonId: 'l-acc-3',
    durationSeconds: 2100,
    summaryText:
      'Demonstrates timing differences, uncredited cheques, and adjusted cash book reconciliation.',
  },
  'l-acc-4': {
    lessonId: 'l-acc-4',
    durationSeconds: 2700,
    summaryText: 'Compares Straight Line and Written Down Value depreciation methods under AS 10.',
  },
  'l-tax-1': {
    lessonId: 'l-tax-1',
    durationSeconds: 1920,
    summaryText:
      'Explains Basic and Additional Conditions for Resident & Ordinarily Resident (ROR) status.',
  },
  'l-tax-2': {
    lessonId: 'l-tax-2',
    durationSeconds: 2580,
    summaryText:
      'Detailed breakdown of Section 17(5) blocked ITC items including motor vehicles and works contracts.',
  },
  'l-fr-1': {
    lessonId: 'l-fr-1',
    durationSeconds: 2160,
    summaryText:
      'Introduces the 5-step Ind AS 115 framework and performance obligation identification.',
  },
  'l-fr-2': {
    lessonId: 'l-fr-2',
    durationSeconds: 2880,
    summaryText:
      'Applies expected value vs most likely amount methods to variable consideration constraints.',
  },
  'l-law-1': {
    lessonId: 'l-law-1',
    durationSeconds: 1500,
    summaryText:
      'Reviews Section 2(a)–2(h) of the Indian Contract Act, 1872 with landmark precedents.',
  },
};

export const MOCK_LESSON_ASSETS: readonly LessonAssetsRow[] = [
  {
    id: 'asset-acc-1-v',
    lesson_id: 'l-acc-1',
    kind: 'video',
    provider_ref: 'vdo_acc_01_concepts',
    title: 'HD DRM Lecture Video',
    position: 0,
  },
  {
    id: 'asset-acc-1-p',
    lesson_id: 'l-acc-1',
    kind: 'pdf',
    provider_ref: 'notes/ca-foundation/ch1-concepts.pdf',
    title: 'Chapter 1 Summary & Illustrations PDF',
    position: 1,
  },
  {
    id: 'asset-acc-2-v',
    lesson_id: 'l-acc-2',
    kind: 'video',
    provider_ref: 'vdo_acc_02_ledger',
    title: 'HD DRM Lecture Video',
    position: 0,
  },
  {
    id: 'asset-acc-2-p',
    lesson_id: 'l-acc-2',
    kind: 'pdf',
    provider_ref: 'notes/ca-foundation/ch1-ledger-workbook.pdf',
    title: 'Ledger & Trial Balance Workbook PDF',
    position: 1,
  },
  {
    id: 'asset-acc-3-v',
    lesson_id: 'l-acc-3',
    kind: 'video',
    provider_ref: 'vdo_acc_03_brs',
    title: 'HD DRM Lecture Video',
    position: 0,
  },
  {
    id: 'asset-acc-4-v',
    lesson_id: 'l-acc-4',
    kind: 'video',
    provider_ref: 'vdo_acc_04_depreciation',
    title: 'HD DRM Lecture Video',
    position: 0,
  },
  {
    id: 'asset-tax-1-v',
    lesson_id: 'l-tax-1',
    kind: 'video',
    provider_ref: 'vdo_tax_01_res_status',
    title: 'HD DRM Lecture Video',
    position: 0,
  },
  {
    id: 'asset-tax-2-v',
    lesson_id: 'l-tax-2',
    kind: 'video',
    provider_ref: 'vdo_tax_02_itc',
    title: 'HD DRM Lecture Video',
    position: 0,
  },
  {
    id: 'asset-fr-1-v',
    lesson_id: 'l-fr-1',
    kind: 'video',
    provider_ref: 'vdo_fr_01_indas115',
    title: 'HD DRM Lecture Video',
    position: 0,
  },
  {
    id: 'asset-fr-2-v',
    lesson_id: 'l-fr-2',
    kind: 'video',
    provider_ref: 'vdo_fr_02_var_cons',
    title: 'HD DRM Lecture Video',
    position: 0,
  },
  {
    id: 'asset-law-1-v',
    lesson_id: 'l-law-1',
    kind: 'video',
    provider_ref: 'vdo_law_01_contract',
    title: 'HD DRM Lecture Video',
    position: 0,
  },
];

export const MOCK_ENROLLMENTS: readonly EnrollmentsRow[] = [
  {
    id: 'enr-foundation-batch',
    student_id: MOCK_STUDENT_PROFILE.id,
    course_id: null,
    batch_id: '20000000-0000-4000-8000-000000000001',
    source: 'batch',
    valid_until: '2027-06-15T23:59:59Z',
    view_limit_per_lesson: 3,
    revoked_at: null,
    created_at: '2026-10-01T10:00:00Z',
  },
  {
    id: 'enr-tax-expired',
    student_id: MOCK_STUDENT_PROFILE.id,
    course_id: '10000000-0000-4000-8000-000000000002',
    batch_id: null,
    source: 'payment',
    valid_until: '2026-11-30T23:59:59Z',
    view_limit_per_lesson: 3,
    revoked_at: null,
    created_at: '2026-06-01T10:00:00Z',
  },
];

export const MOCK_LESSON_PROGRESS: readonly LessonProgressRow[] = [
  {
    student_id: MOCK_STUDENT_PROFILE.id,
    lesson_id: 'l-acc-1',
    completed_at: '2026-12-10T14:20:00Z',
    last_position_seconds: 1840,
    updated_at: '2026-12-10T14:20:00Z',
  },
  {
    student_id: MOCK_STUDENT_PROFILE.id,
    lesson_id: 'l-acc-2',
    completed_at: null,
    last_position_seconds: 840,
    updated_at: '2026-12-13T18:10:00Z',
  },
];

export const MOCK_WATCH_EVENTS: readonly WatchEventsRow[] = [
  {
    id: 'we-seed-1',
    student_id: MOCK_STUDENT_PROFILE.id,
    lesson_id: 'l-acc-1',
    event_type: 'play',
    position_seconds: 0,
    occurred_at: '2026-12-10T13:45:00Z',
  },
  {
    id: 'we-seed-2',
    student_id: MOCK_STUDENT_PROFILE.id,
    lesson_id: 'l-acc-2',
    event_type: 'play',
    position_seconds: 0,
    occurred_at: '2026-12-12T17:00:00Z',
  },
  {
    id: 'we-seed-3',
    student_id: MOCK_STUDENT_PROFILE.id,
    lesson_id: 'l-acc-2',
    event_type: 'play',
    position_seconds: 420,
    occurred_at: '2026-12-13T18:00:00Z',
  },
  // l-acc-3 intentionally has 3 play events so view_limit_per_lesson (3) is demonstrated as reached.
  {
    id: 'we-seed-4',
    student_id: MOCK_STUDENT_PROFILE.id,
    lesson_id: 'l-acc-3',
    event_type: 'play',
    position_seconds: 0,
    occurred_at: '2026-12-08T10:00:00Z',
  },
  {
    id: 'we-seed-5',
    student_id: MOCK_STUDENT_PROFILE.id,
    lesson_id: 'l-acc-3',
    event_type: 'play',
    position_seconds: 300,
    occurred_at: '2026-12-09T10:00:00Z',
  },
  {
    id: 'we-seed-6',
    student_id: MOCK_STUDENT_PROFILE.id,
    lesson_id: 'l-acc-3',
    event_type: 'play',
    position_seconds: 900,
    occurred_at: '2026-12-11T10:00:00Z',
  },
];

export const MOCK_DEVICES: readonly DevicesRow[] = [
  {
    id: 'dev-laptop-01',
    student_id: MOCK_STUDENT_PROFILE.id,
    fingerprint_hash: CURRENT_DEVICE_FINGERPRINT,
    last_seen_at: '2026-12-14T05:50:00Z',
    revoked_at: null,
  },
  {
    id: 'dev-phone-02',
    student_id: MOCK_STUDENT_PROFILE.id,
    fingerprint_hash: 'fp_phone_safari_02',
    last_seen_at: '2026-12-13T19:15:00Z',
    revoked_at: null,
  },
  {
    id: 'dev-old-00',
    student_id: MOCK_STUDENT_PROFILE.id,
    fingerprint_hash: 'fp_old_lab_pc_00',
    last_seen_at: '2026-10-02T11:20:00Z',
    revoked_at: '2026-10-15T09:00:00Z',
  },
];

export const MOCK_DEVICE_META: Readonly<Record<string, DeviceDisplayMeta>> = {
  'dev-laptop-01': {
    deviceId: 'dev-laptop-01',
    label: 'Primary Study Laptop (Current Browser)',
    platform: 'Windows 11 • Chrome 131',
    locationHint: 'Mumbai, MH',
  },
  'dev-phone-02': {
    deviceId: 'dev-phone-02',
    label: 'Mobile Browser Session',
    platform: 'Android • Chrome Mobile',
    locationHint: 'Pune, MH',
  },
  'dev-old-00': {
    deviceId: 'dev-old-00',
    label: 'Library Desktop (Admin Reset)',
    platform: 'Windows 10 • Edge 128',
    locationHint: 'Mumbai, MH',
  },
};

export const MOCK_LIVE_CLASSES: readonly LiveClassesRow[] = [
  {
    id: 'live-1',
    batch_id: '20000000-0000-4000-8000-000000000001',
    title: 'Doubt Solving: Bank Reconciliation & Rectification of Errors',
    starts_at: '2026-12-15T13:30:00Z',
    ends_at: '2026-12-15T15:00:00Z',
    meet_url: 'https://meet.example.invalid/ca-foundation-brs',
    recording_lesson_id: null,
  },
];

export const MOCK_COUPONS: readonly CouponsRow[] = [
  {
    id: 'cpn-ca10',
    code: 'CA10',
    discount_type: 'percent',
    discount_value: 10,
    expires_at: '2027-01-31T23:59:59Z',
    usage_limit: 500,
    enabled: true,
  },
  {
    id: 'cpn-flat1000',
    code: 'CAFLAT1000',
    discount_type: 'fixed',
    discount_value: 100000,
    expires_at: '2027-01-31T23:59:59Z',
    usage_limit: 200,
    enabled: true,
  },
  {
    id: 'cpn-expired',
    code: 'EXPIRED20',
    discount_type: 'percent',
    discount_value: 20,
    expires_at: '2026-01-31T23:59:59Z',
    usage_limit: 100,
    enabled: true,
  },
];

export const MOCK_COUPON_ITEMS: readonly CouponItemsRow[] = [];

export const MOCK_ORDERS: readonly OrdersRow[] = [
  {
    id: 'ord-1041',
    student_id: MOCK_STUDENT_PROFILE.id,
    course_id: '10000000-0000-4000-8000-000000000002',
    batch_id: null,
    coupon_id: 'cpn-ca10',
    amount_paise: 2336294,
    gst_paise: 356384,
    currency: 'INR',
    provider_order_id: 'order_RzpMock1041',
    status: 'paid',
    created_at: '2026-06-01T09:58:00Z',
  },
  {
    id: 'ord-1042',
    student_id: MOCK_STUDENT_PROFILE.id,
    course_id: null,
    batch_id: '20000000-0000-4000-8000-000000000001',
    coupon_id: null,
    amount_paise: 2241882,
    gst_paise: 341982,
    currency: 'INR',
    provider_order_id: 'order_RzpMock1042',
    status: 'paid',
    created_at: '2026-10-01T09:59:00Z',
  },
];

export const MOCK_PAYMENTS: readonly PaymentsRow[] = [
  {
    id: 'pay-1041',
    order_id: 'ord-1041',
    provider_payment_id: 'pay_RzpMock1041',
    amount_paise: 2336294,
    status: 'captured',
    created_at: '2026-06-01T09:59:00Z',
  },
  {
    id: 'pay-1042',
    order_id: 'ord-1042',
    provider_payment_id: 'pay_RzpMock1042',
    amount_paise: 2241882,
    status: 'captured',
    created_at: '2026-10-01T10:00:00Z',
  },
];

export const MOCK_INVOICES: readonly InvoicesRow[] = [
  {
    id: 'inv-1041',
    order_id: 'ord-1041',
    financial_year: '2026-27',
    number: 1041,
    storage_path: 'invoices/2026-27/INV-2026-27-1041.pdf',
    buyer_gstin: null,
    issued_at: '2026-06-01T10:00:00Z',
  },
  {
    id: 'inv-1042',
    order_id: 'ord-1042',
    financial_year: '2026-27',
    number: 1042,
    storage_path: 'invoices/2026-27/INV-2026-27-1042.pdf',
    buyer_gstin: '27AADCA1234F1Z5',
    issued_at: '2026-10-01T10:01:00Z',
  },
];

export const MOCK_AI_JOBS: readonly AiJobsRow[] = [
  {
    id: 'ai-acc-2-sum',
    lesson_id: 'l-acc-2',
    kind: 'summary',
    status: 'approved',
    result: {
      bullets: [
        'Every debit entry has an equal and corresponding credit entry across real, personal, and nominal accounts.',
        'Trial Balance verifies arithmetical accuracy of ledger postings before preparing Trading and P&L statements.',
        'Errors of principle and compensating errors are NOT disclosed by a tallied Trial Balance.',
      ],
    },
    token_cost: 420,
    created_at: '2026-12-11T08:00:00Z',
  },
  {
    id: 'ai-acc-2-notes',
    lesson_id: 'l-acc-2',
    kind: 'notes',
    status: 'approved',
    result: {
      sections: [
        {
          heading: 'Golden Rules Quick Check',
          body: 'Personal: Debit the receiver, Credit the giver. Real: Debit what comes in, Credit what goes out. Nominal: Debit expenses & losses, Credit incomes & gains.',
        },
        {
          heading: 'Exam Watch-Out',
          body: 'Check whether closing stock appears inside the Trial Balance (adjusted purchases) or outside as an adjustment.',
        },
      ],
    },
    token_cost: 680,
    created_at: '2026-12-11T08:02:00Z',
  },
];

// ---------------------------------------------------------------------------
// Query / View Projection Helpers over Mock Data
// ---------------------------------------------------------------------------

export function getCourseChaptersAndLessons(courseId: string): Array<{
  readonly chapter: ChaptersRow;
  readonly lessons: readonly LessonsRow[];
}> {
  const chapters = MOCK_CHAPTERS.filter((ch) => ch.course_id === courseId).sort(
    (a, b) => a.position - b.position,
  );
  return chapters.map((chapter) => ({
    chapter,
    lessons: MOCK_LESSONS.filter(
      (lesson) => lesson.chapter_id === chapter.id && lesson.published,
    ).sort((a, b) => a.position - b.position),
  }));
}

export function getCourseFlatLessons(courseId: string): readonly LessonsRow[] {
  return getCourseChaptersAndLessons(courseId).flatMap((group) => group.lessons);
}

export function courseHasPreviewLesson(courseId: string): boolean {
  return getCourseFlatLessons(courseId).some((lesson) => lesson.is_preview);
}

export function getCourseProgressStats(courseId: string): {
  readonly completedCount: number;
  readonly totalCount: number;
  readonly percent: number;
  readonly resumeLessonId: string | null;
} {
  const lessons = getCourseFlatLessons(courseId);
  if (lessons.length === 0) {
    return { completedCount: 0, totalCount: 0, percent: 0, resumeLessonId: null };
  }

  const progressByLesson = new Map(MOCK_LESSON_PROGRESS.map((row) => [row.lesson_id, row]));

  let completedCount = 0;
  let inProgressLessonId: string | null = null;
  let firstIncompleteLessonId: string | null = null;

  for (const lesson of lessons) {
    const progress = progressByLesson.get(lesson.id);
    if (progress?.completed_at) {
      completedCount += 1;
    } else {
      if (firstIncompleteLessonId === null) {
        firstIncompleteLessonId = lesson.id;
      }
      if (inProgressLessonId === null && (progress?.last_position_seconds ?? 0) > 0) {
        inProgressLessonId = lesson.id;
      }
    }
  }

  const percent = Math.round((completedCount / lessons.length) * 100);
  const resumeLessonId = inProgressLessonId ?? firstIncompleteLessonId ?? lessons[0]?.id ?? null;

  return {
    completedCount,
    totalCount: lessons.length,
    percent,
    resumeLessonId,
  };
}

export function getCourseEnrollmentStatus(courseId: string): {
  readonly status: 'active' | 'expired' | 'none';
  readonly enrollment: EnrollmentsRow | null;
} {
  const matching = findEnrollmentsForCourse(courseId, MOCK_ENROLLMENTS, MOCK_BATCH_COURSES);
  const active = matching.find((row) => isEnrollmentActive(row, MOCK_NOW_ISO)) ?? null;
  if (active) {
    return { status: 'active', enrollment: active };
  }
  const expired = matching.find((row) => isEnrollmentExpired(row, MOCK_NOW_ISO)) ?? null;
  if (expired) {
    return { status: 'expired', enrollment: expired };
  }
  return { status: 'none', enrollment: null };
}

export function getInvoiceRecords(): readonly InvoiceRecordView[] {
  const orderById = new Map(MOCK_ORDERS.map((order) => [order.id, order]));
  const courseById = new Map(MOCK_COURSES.map((course) => [course.id, course]));
  const batchById = new Map(MOCK_BATCHES.map((batch) => [batch.id, batch]));

  return MOCK_INVOICES.flatMap((invoice) => {
    const order = orderById.get(invoice.order_id);
    if (!order) {
      return [];
    }
    const courseTitle = order.course_id ? courseById.get(order.course_id)?.title : undefined;
    const batchTitle = order.batch_id ? batchById.get(order.batch_id)?.title : undefined;
    const itemTitle = courseTitle ?? batchTitle ?? 'CA Course Enrolment';
    const taxablePaise = Math.max(0, order.amount_paise - order.gst_paise);

    return [
      {
        invoice,
        order,
        itemTitle,
        taxablePaise,
      },
    ];
  });
}

export function getMockLessonViewsUsed(lessonId: string): number {
  return getLessonViewCount(MOCK_WATCH_EVENTS, lessonId, MOCK_STUDENT_PROFILE.id);
}

export function formatUtcDate(isoString: string | null): string {
  if (!isoString) {
    return 'Lifetime';
  }
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    return isoString;
  }
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(parsed);
}

export function formatDurationSeconds(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
