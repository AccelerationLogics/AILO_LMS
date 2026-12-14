import { describe, expect, it } from 'vitest';
import {
  buildEvaluationRequest,
  createEmptyAnnotation,
  parseEvaluationAnnotation,
  serializeEvaluationAnnotation,
} from '../evaluations/annotation-utils';
import type { EvaluationAnnotationPayload } from '../contracts';

describe('evaluation PDF annotation JSON serialization round-trip', () => {
  it('round-trips pen strokes and typed comment pins without altering original storage_path', () => {
    const originalPath = 'submissions/asgn-ca-int-1/student-104/costing-sheet.pdf';
    const payload: EvaluationAnnotationPayload = {
      version: 1,
      documentPath: originalPath,
      pageCount: 3,
      strokes: [
        {
          id: 'stroke-1',
          page: 1,
          color: '#dc2626',
          width: 0.005,
          points: [
            { x: 0.12, y: 0.24 },
            { x: 0.35, y: 0.28 },
            { x: 0.5, y: 0.31 },
          ],
        },
        {
          id: 'stroke-2',
          page: 2,
          color: '#1d4ed8',
          width: 0.004,
          points: [
            { x: 0.2, y: 0.65 },
            { x: 0.72, y: 0.66 },
          ],
        },
      ],
      pins: [
        {
          id: 'pin-1',
          page: 1,
          x: 0.62,
          y: 0.44,
          text: 'Working note 2 missing depreciation adjustment (-2 marks)',
          authorId: 'faculty-arjun',
          createdAt: '2026-12-14T06:30:00.000Z',
        },
      ],
    };

    const request = buildEvaluationRequest({
      submissionId: '550e8400-e29b-41d4-a716-446655440000',
      marks: 16,
      comments: 'Good presentation; adjust Ind AS 16 working note.',
      annotation: payload,
    });

    expect(request.marks).toBe(16);
    const jsonRoundTrip: unknown = JSON.parse(
      JSON.stringify(serializeEvaluationAnnotation(payload)),
    );
    const restored = parseEvaluationAnnotation(jsonRoundTrip, originalPath);

    expect(restored).toEqual(payload);
    expect(restored.documentPath).toBe(originalPath);
    expect(restored.strokes).toHaveLength(2);
    expect(restored.pins[0]?.text).toContain('Working note 2');
  });

  it('falls back gracefully on malformed annotation JSON and clamps out-of-bound coordinates', () => {
    const empty = createEmptyAnnotation('submissions/fallback.pdf', 2);
    expect(parseEvaluationAnnotation(null, 'submissions/fallback.pdf', 2)).toEqual(empty);

    const parsed = parseEvaluationAnnotation(
      {
        version: 1,
        documentPath: 'submissions/doc.pdf',
        pageCount: 2,
        strokes: [
          {
            id: 's1',
            page: 1,
            color: '#dc2626',
            width: 0.006,
            points: [
              { x: -0.5, y: 1.4 },
              { x: 0.4, y: 0.5 },
            ],
          },
        ],
        pins: [
          {
            id: 'p1',
            page: 1,
            x: 1.2,
            y: -0.1,
            text: 'Check totals',
            authorId: 'fac-1',
            createdAt: '2026-12-14T00:00:00.000Z',
          },
        ],
      },
      'submissions/fallback.pdf',
    );

    expect(parsed.strokes[0]?.points[0]).toEqual({ x: 0, y: 1 });
    expect(parsed.pins[0]?.x).toBe(1);
    expect(parsed.pins[0]?.y).toBe(0);
  });
});
