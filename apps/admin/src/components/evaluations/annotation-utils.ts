import type {
  AnnotationPin,
  AnnotationPoint,
  AnnotationStroke,
  EvaluationAnnotationPayload,
  EvaluationRequest,
} from '../contracts';

function clampUnit(value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (value < 0) return 0;
  if (value > 1) return 1;
  return Number(value.toFixed(4));
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readString(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value : fallback;
}

function readPositiveInt(value: unknown, fallback: number): number {
  if (typeof value === 'number' && Number.isInteger(value) && value > 0) {
    return value;
  }
  return fallback;
}

function parsePoints(rawPoints: unknown): readonly AnnotationPoint[] {
  if (!Array.isArray(rawPoints)) return [];
  const points: AnnotationPoint[] = [];
  for (const entry of rawPoints) {
    if (!isPlainRecord(entry)) continue;
    const x = entry['x'];
    const y = entry['y'];
    if (typeof x === 'number' && typeof y === 'number') {
      points.push({ x: clampUnit(x), y: clampUnit(y) });
    }
  }
  return points;
}

function parseStrokes(rawStrokes: unknown): readonly AnnotationStroke[] {
  if (!Array.isArray(rawStrokes)) return [];
  const strokes: AnnotationStroke[] = [];
  for (const entry of rawStrokes) {
    if (!isPlainRecord(entry)) continue;
    const id = readString(entry['id'], '');
    const page = readPositiveInt(entry['page'], 1);
    const color = readString(entry['color'], '#dc2626');
    const rawWidth = entry['width'];
    const width =
      typeof rawWidth === 'number' && Number.isFinite(rawWidth) && rawWidth > 0
        ? Math.min(0.05, Math.max(0.001, rawWidth))
        : 0.004;
    const points = parsePoints(entry['points']);
    if (id && points.length > 0) {
      strokes.push({ id, page, color, width, points });
    }
  }
  return strokes;
}

function parsePins(rawPins: unknown): readonly AnnotationPin[] {
  if (!Array.isArray(rawPins)) return [];
  const pins: AnnotationPin[] = [];
  for (const entry of rawPins) {
    if (!isPlainRecord(entry)) continue;
    const id = readString(entry['id'], '');
    const text = readString(entry['text'], '').trim();
    const x = entry['x'];
    const y = entry['y'];
    if (!id || !text || typeof x !== 'number' || typeof y !== 'number') {
      continue;
    }
    pins.push({
      id,
      page: readPositiveInt(entry['page'], 1),
      x: clampUnit(x),
      y: clampUnit(y),
      text,
      authorId: readString(entry['authorId'], 'faculty'),
      createdAt: readString(entry['createdAt'], new Date(0).toISOString()),
    });
  }
  return pins;
}

/**
 * Builds an empty annotation structure bound to an immutable document path.
 */
export function createEmptyAnnotation(
  documentPath: string,
  pageCount = 3,
): EvaluationAnnotationPayload {
  return {
    version: 1,
    documentPath,
    pageCount: Math.max(1, Math.trunc(pageCount)),
    strokes: [],
    pins: [],
  };
}

/**
 * Serializes typed strokes and comment pins into the plain JSON record
 * expected by `EvaluationRequest.annotation`.
 */
export function serializeEvaluationAnnotation(
  payload: EvaluationAnnotationPayload,
): Record<string, unknown> {
  return {
    version: 1,
    documentPath: payload.documentPath,
    pageCount: Math.max(1, Math.trunc(payload.pageCount)),
    strokes: payload.strokes.map((stroke) => ({
      id: stroke.id,
      page: stroke.page,
      color: stroke.color,
      width: stroke.width,
      points: stroke.points.map((pt) => ({
        x: clampUnit(pt.x),
        y: clampUnit(pt.y),
      })),
    })),
    pins: payload.pins.map((pin) => ({
      id: pin.id,
      page: pin.page,
      x: clampUnit(pin.x),
      y: clampUnit(pin.y),
      text: pin.text,
      authorId: pin.authorId,
      createdAt: pin.createdAt,
    })),
  };
}

/**
 * Safely restores a structured `EvaluationAnnotationPayload` from unknown JSON.
 */
export function parseEvaluationAnnotation(
  raw: unknown,
  fallbackDocumentPath = '',
  fallbackPageCount = 3,
): EvaluationAnnotationPayload {
  if (!isPlainRecord(raw)) {
    return createEmptyAnnotation(fallbackDocumentPath, fallbackPageCount);
  }
  const documentPath =
    readString(raw['documentPath'], fallbackDocumentPath) || fallbackDocumentPath;
  const pageCount = readPositiveInt(raw['pageCount'], fallbackPageCount);
  return {
    version: 1,
    documentPath,
    pageCount,
    strokes: parseStrokes(raw['strokes']),
    pins: parsePins(raw['pins']),
  };
}

/**
 * Constructs a contract-compliant `EvaluationRequest` keeping integer marks
 * and structured JSON annotations separate from the original submission file.
 */
export function buildEvaluationRequest(input: {
  readonly submissionId: string;
  readonly marks: number;
  readonly comments?: string;
  readonly annotation: EvaluationAnnotationPayload;
}): EvaluationRequest {
  const safeMarks = Math.max(0, Math.trunc(input.marks));
  const trimmedComments = input.comments?.trim();
  return {
    submissionId: input.submissionId,
    marks: safeMarks,
    ...(trimmedComments ? { comments: trimmedComments } : {}),
    annotation: serializeEvaluationAnnotation(input.annotation),
  };
}
