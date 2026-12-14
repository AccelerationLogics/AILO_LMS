import { describe, expect, it } from 'vitest';
import {
  ConfirmationRequiredError,
  blockStudent,
  createInitialPanelState,
  createManualEnrollment,
  deleteCourse,
  extendStudentValidity,
  queryAuditLogPage,
  resetStudentDevices,
  unblockStudent,
} from '../panel-store';

describe('destructive actions confirmation and audit_log creation', () => {
  it('blocks unconfirmed destructive mutations and preserves audit_log', () => {
    const state = createInitialPanelState();
    const student = state.profiles.find((p) => p.role === 'student');
    const course = state.courses[0];
    if (!student || !course) throw new Error('Expected seed student and course');

    const initialAuditCount = state.auditLogs.length;

    expect(() => blockStudent(state, 'admin-1', student.id, false, 'Unconfirmed attempt')).toThrow(
      ConfirmationRequiredError,
    );

    expect(() =>
      resetStudentDevices(state, 'admin-1', student.id, false, 'Unconfirmed reset'),
    ).toThrow(ConfirmationRequiredError);

    expect(() => deleteCourse(state, 'admin-1', course.id, false, 'Unconfirmed delete')).toThrow(
      ConfirmationRequiredError,
    );

    expect(state.auditLogs).toHaveLength(initialAuditCount);
  });

  it('appends structured AuditLogRow records when confirmed', () => {
    const initial = createInitialPanelState();
    const admin = initial.profiles.find((p) => p.role === 'admin');
    const studentWithDevices = initial.profiles.find(
      (p) =>
        p.role === 'student' &&
        initial.devices.some((d) => d.student_id === p.id && d.revoked_at === null),
    );
    const course = initial.courses[0];
    if (!admin || !studentWithDevices || !course) {
      throw new Error('Expected admin, student with active devices, and course');
    }

    const afterBlock = blockStudent(
      initial,
      admin.id,
      studentWithDevices.id,
      true,
      'Account sharing flagged',
    );
    expect(afterBlock.auditLogs[0]?.action).toBe('student.block');
    expect(afterBlock.auditLogs[0]?.target_table).toBe('profiles');
    expect(afterBlock.auditLogs[0]?.target_id).toBe(studentWithDevices.id);
    expect(afterBlock.studentAccountStates[studentWithDevices.id]?.isBlocked).toBe(true);

    const afterUnblock = unblockStudent(
      afterBlock,
      admin.id,
      studentWithDevices.id,
      true,
      'Verified student ID',
    );
    expect(afterUnblock.auditLogs[0]?.action).toBe('student.unblock');
    expect(afterUnblock.studentAccountStates[studentWithDevices.id]?.isBlocked).toBe(false);

    const afterDeviceReset = resetStudentDevices(
      afterUnblock,
      admin.id,
      studentWithDevices.id,
      true,
      'Switched to new laptop',
    );
    const activeDevicesAfterReset = afterDeviceReset.devices.filter(
      (d) => d.student_id === studentWithDevices.id && d.revoked_at === null,
    );
    expect(activeDevicesAfterReset).toHaveLength(0);
    expect(afterDeviceReset.auditLogs[0]?.action).toBe('device.reset');
    expect(afterDeviceReset.auditLogs[0]?.target_table).toBe('devices');

    const afterManual = createManualEnrollment(
      afterDeviceReset,
      admin.id,
      {
        studentId: studentWithDevices.id,
        courseId: course.id,
        validityDays: 180,
        viewLimitPerLesson: 4,
      },
      true,
      'Cash fee receipt #CA-2027-042',
    );
    expect(afterManual.auditLogs[0]?.action).toBe('enrollment.manual_create');

    const afterExtend = extendStudentValidity(
      afterManual,
      admin.id,
      studentWithDevices.id,
      30,
      true,
      'Attempt postponement grace',
    );
    expect(afterExtend.auditLogs[0]?.action).toBe('enrollment.extend_validity');

    const auditPage = queryAuditLogPage(afterExtend, {
      page: 1,
      pageSize: 5,
      search: 'device.reset',
    });
    expect(auditPage.items.some((entry) => entry.action === 'device.reset')).toBe(true);
  });
});
