'use client';

import * as React from 'react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
} from '@ca/ui';
import type {
  AnnotationPin,
  AnnotationPoint,
  AnnotationStroke,
  EvaluationAnnotationPayload,
} from '../contracts';
import { PencilIcon, PinIcon, TrashIcon, UndoIcon } from '../icons';
import { panelMessages } from '../messages';
import { usePanelStore } from '../panel-context';
import {
  formatUtcTimestamp,
  getVisibleSubmissions,
  saveSubmissionEvaluation,
} from '../panel-store';
import {
  buildEvaluationRequest,
  createEmptyAnnotation,
  parseEvaluationAnnotation,
  serializeEvaluationAnnotation,
} from './annotation-utils';

const VIEW_WIDTH = 800;
const VIEW_HEIGHT = 1000;

const INK_COLORS = [
  { label: 'Red', value: '#dc2626' },
  { label: 'Blue', value: '#1d4ed8' },
  { label: 'Green', value: '#16a34a' },
] as const;

function buildStrokeSvgPath(points: readonly AnnotationPoint[]): string {
  if (points.length === 0) return '';
  const commands = points.map((pt, index) => {
    const x = (pt.x * VIEW_WIDTH).toFixed(1);
    const y = (pt.y * VIEW_HEIGHT).toFixed(1);
    return `${index === 0 ? 'M' : 'L'} ${x} ${y}`;
  });
  return commands.join(' ');
}

export function EvaluationWorkbench(): React.JSX.Element {
  const { state, scope, updateState } = usePanelStore();
  const visibleSubmissions = React.useMemo(
    () => getVisibleSubmissions(state, scope),
    [state, scope],
  );

  const [statusFilter, setStatusFilter] = React.useState<'all' | 'submitted' | 'evaluated'>('all');
  const filteredSubmissions = React.useMemo(
    () =>
      visibleSubmissions.filter((sub) =>
        statusFilter === 'all' ? true : sub.status === statusFilter,
      ),
    [visibleSubmissions, statusFilter],
  );

  const [selectedSubId, setSelectedSubId] = React.useState<string>(
    () => visibleSubmissions[0]?.id ?? '',
  );
  const activeSubmission =
    filteredSubmissions.find((s) => s.id === selectedSubId) ?? filteredSubmissions[0] ?? null;

  const activeEvaluation = React.useMemo(
    () =>
      activeSubmission
        ? (state.evaluations.find((e) => e.submission_id === activeSubmission.id) ?? null)
        : null,
    [state.evaluations, activeSubmission],
  );

  const [page, setPage] = React.useState(1);
  const [tool, setTool] = React.useState<'pen' | 'pin'>('pen');
  const [inkColor, setInkColor] = React.useState<string>('#dc2626');
  const [pinDraftText, setPinDraftText] = React.useState('');
  const [marks, setMarks] = React.useState('20');
  const [comments, setComments] = React.useState('');
  const [savedNotice, setSavedNotice] = React.useState(false);
  const [showJson, setShowJson] = React.useState(false);

  const [annotation, setAnnotation] = React.useState<EvaluationAnnotationPayload>(() =>
    createEmptyAnnotation(activeSubmission?.storage_path ?? '', 3),
  );
  const [activeStroke, setActiveStroke] = React.useState<AnnotationStroke | null>(null);
  const svgRef = React.useRef<SVGSVGElement | null>(null);

  React.useEffect(() => {
    if (!activeSubmission) return;
    const restored = activeEvaluation
      ? parseEvaluationAnnotation(activeEvaluation.annotation, activeSubmission.storage_path, 3)
      : createEmptyAnnotation(activeSubmission.storage_path, 3);
    setAnnotation(restored);
    setMarks(activeEvaluation ? String(activeEvaluation.marks) : '0');
    setComments(activeEvaluation?.comments ?? '');
    setPage(1);
    setSavedNotice(false);
  }, [activeSubmission, activeEvaluation]);

  const readNormalizedPoint = (
    event: React.PointerEvent<SVGSVGElement>,
  ): AnnotationPoint | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const y = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
    return { x: Number(x.toFixed(4)), y: Number(y.toFixed(4)) };
  };

  const handlePointerDown = (event: React.PointerEvent<SVGSVGElement>): void => {
    if (!activeSubmission) return;
    const point = readNormalizedPoint(event);
    if (!point) return;
    setSavedNotice(false);

    if (tool === 'pin') {
      const note = pinDraftText.trim() || `Review note (Page ${page})`;
      const newPin: AnnotationPin = {
        id: `pin-${Date.now()}-${annotation.pins.length + 1}`,
        page,
        x: point.x,
        y: point.y,
        text: note,
        authorId: scope.actorId,
        createdAt: new Date().toISOString(),
      };
      setAnnotation((prev) => ({ ...prev, pins: [...prev.pins, newPin] }));
      setPinDraftText('');
      return;
    }

    event.currentTarget.setPointerCapture(event.pointerId);
    setActiveStroke({
      id: `stroke-${Date.now()}-${annotation.strokes.length + 1}`,
      page,
      color: inkColor,
      width: 0.005,
      points: [point],
    });
  };

  const handlePointerMove = (event: React.PointerEvent<SVGSVGElement>): void => {
    if (!activeStroke || tool !== 'pen') return;
    const point = readNormalizedPoint(event);
    if (!point) return;
    setActiveStroke((prev) => (prev ? { ...prev, points: [...prev.points, point] } : null));
  };

  const commitActiveStroke = (): void => {
    if (!activeStroke) return;
    const completed = activeStroke;
    setActiveStroke(null);
    if (completed.points.length === 0) return;
    setAnnotation((prev) => ({
      ...prev,
      strokes: [...prev.strokes, completed],
    }));
  };

  const handleUndoPageStroke = (): void => {
    const idx = [...annotation.strokes].reverse().findIndex((s) => s.page === page);
    if (idx < 0) return;
    const removeAt = annotation.strokes.length - 1 - idx;
    setAnnotation((prev) => ({
      ...prev,
      strokes: prev.strokes.filter((_, i) => i !== removeAt),
    }));
  };

  const handleClearPage = (): void => {
    setAnnotation((prev) => ({
      ...prev,
      strokes: prev.strokes.filter((s) => s.page !== page),
      pins: prev.pins.filter((p) => p.page !== page),
    }));
  };

  const handleSaveEvaluation = (): void => {
    if (!activeSubmission) return;
    const req = buildEvaluationRequest({
      submissionId: activeSubmission.id,
      marks: Number(marks) || 0,
      comments,
      annotation,
    });
    updateState((prev) => saveSubmissionEvaluation(prev, scope, req));
    setSavedNotice(true);
  };

  const pageStrokes = annotation.strokes.filter((s) => s.page === page);
  const pagePins = annotation.pins.filter((p) => p.page === page);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-2xl font-bold tracking-tight">
          {panelMessages.evaluations.title}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {scope.role === 'admin'
            ? panelMessages.evaluations.subtitleAdmin
            : panelMessages.evaluations.subtitleFaculty}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-4">
          <CardHeader className="space-y-3">
            <CardTitle className="text-base">{panelMessages.evaluations.queueTitle}</CardTitle>
            <div className="flex flex-wrap gap-1.5">
              {(['all', 'submitted', 'evaluated'] as const).map((statusKey) => (
                <Button
                  key={statusKey}
                  size="sm"
                  variant={statusFilter === statusKey ? 'default' : 'outline'}
                  onClick={() => setStatusFilter(statusKey)}
                >
                  {statusKey === 'all'
                    ? panelMessages.evaluations.filterAll
                    : statusKey === 'submitted'
                      ? panelMessages.evaluations.filterPending
                      : panelMessages.evaluations.filterEvaluated}
                </Button>
              ))}
            </div>
          </CardHeader>

          <CardContent className="space-y-2">
            {filteredSubmissions.length === 0 ? (
              <EmptyState
                compact
                title={panelMessages.evaluations.emptyTitle}
                description={panelMessages.evaluations.emptyDescription}
              />
            ) : (
              filteredSubmissions.map((sub) => {
                const student = state.profiles.find((p) => p.id === sub.student_id);
                const assignment = state.assignments.find((a) => a.id === sub.assignment_id);
                const evalRow = state.evaluations.find((e) => e.submission_id === sub.id);
                const isSelected = activeSubmission?.id === sub.id;

                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setSelectedSubId(sub.id)}
                    className={`w-full rounded-md border p-3 text-left transition-colors ${
                      isSelected ? 'border-primary bg-primary/5' : 'hover:bg-secondary/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-semibold text-foreground">
                        {student?.name ?? sub.student_id}
                      </span>
                      <Badge variant={sub.status === 'evaluated' ? 'default' : 'accent'}>
                        {sub.status}
                      </Badge>
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground">
                      {assignment?.title ?? sub.assignment_id}
                    </div>
                    <div className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
                      <span>{formatUtcTimestamp(sub.submitted_at)}</span>
                      {evalRow ? (
                        <strong className="text-foreground">{evalRow.marks} marks</strong>
                      ) : null}
                    </div>
                  </button>
                );
              })
            )}
          </CardContent>
        </Card>

        <div className="space-y-4 lg:col-span-8">
          {activeSubmission ? (
            <>
              <Card>
                <CardHeader className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle className="text-base">
                      {state.profiles.find((p) => p.id === activeSubmission.student_id)?.name}
                    </CardTitle>
                    <Badge variant="outline">
                      {panelMessages.evaluations.pageLabel} {page} / {annotation.pageCount}
                    </Badge>
                  </div>
                  <CardDescription>
                    {panelMessages.evaluations.originalDocumentNotice}
                  </CardDescription>
                  <div className="rounded bg-secondary/40 px-2.5 py-1 text-xs font-mono text-foreground">
                    {panelMessages.evaluations.documentPathLabel} {activeSubmission.storage_path}
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  {/* Annotator Toolbar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-secondary/20 p-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        size="sm"
                        variant={tool === 'pen' ? 'default' : 'outline'}
                        onClick={() => setTool('pen')}
                      >
                        <PencilIcon className="h-3.5 w-3.5" />
                        <span>{panelMessages.evaluations.toolPen}</span>
                      </Button>
                      <Button
                        size="sm"
                        variant={tool === 'pin' ? 'default' : 'outline'}
                        onClick={() => setTool('pin')}
                      >
                        <PinIcon className="h-3.5 w-3.5" />
                        <span>{panelMessages.evaluations.toolPin}</span>
                      </Button>

                      <div className="ml-2 flex items-center gap-1">
                        <span className="sr-only">{panelMessages.evaluations.colorLabel}</span>
                        {INK_COLORS.map((color) => (
                          <button
                            key={color.value}
                            type="button"
                            aria-label={`${panelMessages.evaluations.colorLabel}: ${color.label}`}
                            onClick={() => setInkColor(color.value)}
                            className={`h-6 w-6 rounded-full border-2 ${
                              inkColor === color.value
                                ? 'border-foreground scale-110'
                                : 'border-transparent'
                            }`}
                            style={{ backgroundColor: color.value }}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button size="sm" variant="outline" onClick={handleUndoPageStroke}>
                        <UndoIcon className="h-3.5 w-3.5" />
                        <span>{panelMessages.evaluations.undoStroke}</span>
                      </Button>
                      <Button size="sm" variant="outline" onClick={handleClearPage}>
                        <TrashIcon className="h-3.5 w-3.5" />
                        <span>{panelMessages.evaluations.clearPage}</span>
                      </Button>
                    </div>
                  </div>

                  {tool === 'pin' ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={pinDraftText}
                        onChange={(event) => setPinDraftText(event.target.value)}
                        placeholder={panelMessages.evaluations.pinInputPlaceholder}
                        className="h-9 flex-1 rounded-md border border-input bg-background px-3 text-sm"
                      />
                      <span className="text-xs text-muted-foreground">
                        {panelMessages.evaluations.addPinHere}
                      </span>
                    </div>
                  ) : null}

                  {/* Page Switcher */}
                  <div className="flex items-center gap-2">
                    {Array.from({ length: annotation.pageCount }, (_, idx) => idx + 1).map(
                      (pageNum) => (
                        <Button
                          key={pageNum}
                          size="sm"
                          variant={page === pageNum ? 'default' : 'outline'}
                          onClick={() => setPage(pageNum)}
                        >
                          {panelMessages.evaluations.pageLabel} {pageNum}
                        </Button>
                      ),
                    )}
                  </div>

                  {/* Mock Answer Sheet Backdrop + Vector SVG Annotation Overlay */}
                  <div className="overflow-hidden rounded-md border bg-white shadow-inner">
                    <svg
                      ref={svgRef}
                      viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
                      onPointerDown={handlePointerDown}
                      onPointerMove={handlePointerMove}
                      onPointerUp={commitActiveStroke}
                      onPointerLeave={commitActiveStroke}
                      className="block h-auto w-full cursor-crosshair select-none touch-none"
                      role="img"
                      aria-label={`Answer sheet page ${page} annotation canvas`}
                    >
                      {/* Immutable student PDF sheet simulation layer */}
                      <rect x="0" y="0" width={VIEW_WIDTH} height={VIEW_HEIGHT} fill="#ffffff" />
                      <rect
                        x="36"
                        y="36"
                        width={VIEW_WIDTH - 72}
                        height={VIEW_HEIGHT - 72}
                        fill="none"
                        stroke="#e2e8f0"
                        strokeWidth="2"
                      />
                      <text x="56" y="76" fill="#0f172a" fontSize="18" fontWeight="700">
                        CA Answer Sheet Preview — Page {page} of {annotation.pageCount}
                      </text>
                      <text x="56" y="102" fill="#475569" fontSize="13">
                        Source: {activeSubmission.storage_path} (Immutable Original)
                      </text>
                      <line x1="56" y1="120" x2="744" y2="120" stroke="#cbd5e1" strokeWidth="1.5" />

                      {/* Ruled answer lines */}
                      {Array.from({ length: 18 }, (_, lineIdx) => {
                        const y = 165 + lineIdx * 42;
                        return (
                          <line
                            key={lineIdx}
                            x1="56"
                            y1={y}
                            x2="744"
                            y2={y}
                            stroke="#f1f5f9"
                            strokeWidth="1.5"
                          />
                        );
                      })}

                      <text x="64" y="198" fill="#1e293b" fontSize="14" fontFamily="monospace">
                        Working Note {page}.1: Computation of Carrying Amount &amp; Depreciation
                      </text>
                      <text x="64" y="240" fill="#334155" fontSize="13" fontFamily="monospace">
                        Gross Block (01.04.2026) ................. INR 45,00,000
                      </text>
                      <text x="64" y="282" fill="#334155" fontSize="13" fontFamily="monospace">
                        Less: Accumulated Depreciation ........... INR 11,25,000
                      </text>
                      <text x="64" y="324" fill="#334155" fontSize="13" fontFamily="monospace">
                        Revalued Carrying Value (Ind AS 16) ...... INR 38,50,000
                      </text>
                      <text x="64" y="408" fill="#334155" fontSize="13" fontFamily="monospace">
                        Journal Entry: PPE A/c Dr. 4,75,000 / To Revaluation Surplus 4,75,000
                      </text>

                      {/* Saved & active strokes */}
                      {pageStrokes.map((stroke) => (
                        <path
                          key={stroke.id}
                          d={buildStrokeSvgPath(stroke.points)}
                          fill="none"
                          stroke={stroke.color}
                          strokeWidth={stroke.width * VIEW_WIDTH}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      ))}
                      {activeStroke && activeStroke.page === page ? (
                        <path
                          d={buildStrokeSvgPath(activeStroke.points)}
                          fill="none"
                          stroke={activeStroke.color}
                          strokeWidth={activeStroke.width * VIEW_WIDTH}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      ) : null}

                      {/* Typed comment pins */}
                      {pagePins.map((pin, idx) => {
                        const cx = pin.x * VIEW_WIDTH;
                        const cy = pin.y * VIEW_HEIGHT;
                        return (
                          <g key={pin.id} transform={`translate(${cx}, ${cy})`}>
                            <circle r="14" fill="#f59e0b" stroke="#0f172a" strokeWidth="2" />
                            <text
                              x="0"
                              y="5"
                              textAnchor="middle"
                              fill="#0f172a"
                              fontSize="12"
                              fontWeight="700"
                            >
                              {idx + 1}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>

                  {/* Typed Comment Pins List */}
                  <div className="space-y-2">
                    <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {panelMessages.evaluations.pinsListTitle} ({annotation.pins.length})
                    </div>
                    {annotation.pins.map((pin, index) => (
                      <div
                        key={pin.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-2 text-xs"
                      >
                        <button
                          type="button"
                          onClick={() => setPage(pin.page)}
                          className="flex flex-1 items-center gap-2 text-left"
                        >
                          <Badge variant="accent">
                            P{pin.page} #{index + 1}
                          </Badge>
                          <span className="text-foreground">{pin.text}</span>
                        </button>
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label={panelMessages.common.delete}
                          onClick={() =>
                            setAnnotation((prev) => ({
                              ...prev,
                              pins: prev.pins.filter((p) => p.id !== pin.id),
                            }))
                          }
                        >
                          <TrashIcon className="h-3.5 w-3.5 text-destructive" />
                        </Button>
                      </div>
                    ))}
                  </div>

                  {/* Marks & Comments */}
                  <div className="grid grid-cols-1 gap-3 border-t pt-4 sm:grid-cols-4">
                    <label className="space-y-1 text-xs font-medium">
                      <span>{panelMessages.evaluations.marksLabel}</span>
                      <input
                        type="number"
                        min={0}
                        value={marks}
                        onChange={(event) => {
                          setMarks(event.target.value);
                          setSavedNotice(false);
                        }}
                        className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                      />
                    </label>
                    <label className="space-y-1 text-xs font-medium sm:col-span-3">
                      <span>{panelMessages.evaluations.commentsLabel}</span>
                      <input
                        type="text"
                        value={comments}
                        onChange={(event) => {
                          setComments(event.target.value);
                          setSavedNotice(false);
                        }}
                        placeholder={panelMessages.evaluations.commentsPlaceholder}
                        className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                      />
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Button onClick={handleSaveEvaluation}>
                        {panelMessages.evaluations.saveEvaluation}
                      </Button>
                      {savedNotice ? (
                        <Badge variant="default">{panelMessages.evaluations.savedSuccess}</Badge>
                      ) : null}
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setShowJson((prev) => !prev)}
                    >
                      {panelMessages.evaluations.jsonPreviewToggle}
                    </Button>
                  </div>

                  {showJson ? (
                    <pre className="max-h-56 overflow-auto rounded-md border bg-secondary/40 p-3 text-xs font-mono">
                      {JSON.stringify(serializeEvaluationAnnotation(annotation), null, 2)}
                    </pre>
                  ) : null}
                </CardContent>
              </Card>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
