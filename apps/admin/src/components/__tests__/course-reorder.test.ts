import { describe, expect, it } from 'vitest';
import {
  createInitialPanelState,
  moveChapter,
  moveLesson,
  reorderChapters,
  reorderLessons,
} from '../panel-store';

describe('course builder chapter and lecture reorder persistence', () => {
  it('reorders chapters deterministically and normalizes sequential positions', () => {
    const state = createInitialPanelState();
    const course = state.courses[0];
    if (!course) throw new Error('Expected seeded course');

    const initialChapters = state.chapters
      .filter((c) => c.course_id === course.id)
      .sort((a, b) => a.position - b.position);
    expect(initialChapters.length).toBeGreaterThanOrEqual(2);

    const reversedIds = [...initialChapters].reverse().map((c) => c.id);
    const reorderedState = reorderChapters(state, course.id, reversedIds);

    const updatedChapters = reorderedState.chapters
      .filter((c) => c.course_id === course.id)
      .sort((a, b) => a.position - b.position);

    expect(updatedChapters.map((c) => c.id)).toEqual(reversedIds);
    expect(updatedChapters.map((c) => c.position)).toEqual(reversedIds.map((_, index) => index));

    const movedBack = moveChapter(reorderedState, course.id, reversedIds[1]!, 'up');
    const afterMove = movedBack.chapters
      .filter((c) => c.course_id === course.id)
      .sort((a, b) => a.position - b.position);
    expect(afterMove[0]?.id).toBe(reversedIds[1]);
  });

  it('reorders lessons inside a chapter and persists sequential positions', () => {
    const state = createInitialPanelState();
    const targetChapter = state.chapters.find(
      (c) => state.lessons.filter((l) => l.chapter_id === c.id).length >= 3,
    );
    expect(targetChapter).toBeDefined();
    if (!targetChapter) return;

    const lessons = state.lessons
      .filter((l) => l.chapter_id === targetChapter.id)
      .sort((a, b) => a.position - b.position);

    const first = lessons[0]!;
    const second = lessons[1]!;
    const third = lessons[2]!;

    const movedDown = moveLesson(state, targetChapter.id, first.id, 'down');
    const afterMove = movedDown.lessons
      .filter((l) => l.chapter_id === targetChapter.id)
      .sort((a, b) => a.position - b.position);

    expect(afterMove[0]?.id).toBe(second.id);
    expect(afterMove[1]?.id).toBe(first.id);
    expect(afterMove.map((l) => l.position)).toEqual(afterMove.map((_, idx) => idx));

    const customOrder = [third.id, first.id, second.id, ...lessons.slice(3).map((l) => l.id)];
    const reordered = reorderLessons(movedDown, targetChapter.id, customOrder);
    const finalOrder = reordered.lessons
      .filter((l) => l.chapter_id === targetChapter.id)
      .sort((a, b) => a.position - b.position);
    expect(finalOrder.map((l) => l.id)).toEqual(customOrder);
    expect(finalOrder.map((l) => l.position)).toEqual(customOrder.map((_, idx) => idx));
  });
});
