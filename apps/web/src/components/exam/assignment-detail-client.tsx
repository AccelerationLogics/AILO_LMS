'use client';

import Link from 'next/link';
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
  cn,
} from '@ca/ui';
import type { AssignmentView, SheetAnnotationItem } from './contracts';
import { CheckCircleIcon, ChevronLeftIcon, FileTextIcon, UploadIcon } from './icons';
import { examMessages } from './messages';
import { getAssignmentById, submitMockAssignmentUpload } from './mock-data';
import { ExamSectionTabs } from './section-tabs';
import { formatUtcDateTime, validateAssignmentFile } from './support-utils';

interface AssignmentDetailClientProps {
  readonly assignmentId: string;
}

type UploadStep = 'idle' | 'signing' | 'uploading' | 'confirming';

export function AssignmentDetailClient({
  assignmentId,
}: AssignmentDetailClientProps): React.JSX.Element {
  const [assignmentView, setAssignmentView] = React.useState<AssignmentView | null>(() =>
    getAssignmentById(assignmentId),
  );
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [uploadError, setUploadError] = React.useState<string | null>(null);
  const [uploadStep, setUploadStep] = React.useState<UploadStep>('idle');
  const [currentPage, setCurrentPage] = React.useState<number>(1);
  const [selectedAnnotationId, setSelectedAnnotationId] = React.useState<string | null>(null);

  React.useEffect(() => {
    const firstAnn = assignmentView?.evaluation?.annotation.items.find(
      (item) => item.page === currentPage,
    );
    setSelectedAnnotationId(firstAnn?.id ?? null);
  }, [assignmentView, currentPage]);

  if (!assignmentView) {
    return (
      <div className="space-y-6">
        <ExamSectionTabs currentPath={`/assignments/${assignmentId}`} />
        <EmptyState
          title={examMessages.assignments.detail.notFoundTitle}
          description={examMessages.assignments.detail.notFoundDescription}
          action={
            <Button asChild size="sm">
              <Link href="/assignments">{examMessages.common.backToAssignments}</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>): void => {
    setUploadError(null);
    const file = event.target.files?.[0] ?? null;
    if (!file) {
      setSelectedFile(null);
      return;
    }

    const validation = validateAssignmentFile({ type: file.type, size: file.size });
    if (!validation.valid) {
      setSelectedFile(null);
      setUploadError(
        validation.reason === 'invalid_type'
          ? examMessages.assignments.detail.invalidFileType
          : examMessages.assignments.detail.fileTooLarge,
      );
      return;
    }

    setSelectedFile(file);
  };

  const handleSignedUpload = async (): Promise<void> => {
    if (!selectedFile || uploadStep !== 'idle') return;
    const validation = validateAssignmentFile({
      type: selectedFile.type,
      size: selectedFile.size,
    });
    if (!validation.valid) return;

    setUploadError(null);
    setUploadStep('signing');
    await new Promise((r) => setTimeout(r, 150));
    setUploadStep('uploading');
    await new Promise((r) => setTimeout(r, 200));
    setUploadStep('confirming');
    await new Promise((r) => setTimeout(r, 120));

    const updated = submitMockAssignmentUpload({
      assignmentId,
      fileName: selectedFile.name,
      fileType: validation.fileKind,
    });
    if (updated) {
      setAssignmentView(updated);
      setSelectedFile(null);
    }
    setUploadStep('idle');
  };

  const isEvaluated = assignmentView.submission?.status === 'evaluated';
  const annotationDoc = assignmentView.evaluation?.annotation ?? null;
  const pagePreview = annotationDoc?.pagePreviews.find((p) => p.page === currentPage) ?? null;
  const pageAnnotations: readonly SheetAnnotationItem[] =
    annotationDoc?.items.filter((item) => item.page === currentPage) ?? [];

  const uploadButtonLabel =
    uploadStep === 'signing'
      ? examMessages.assignments.detail.uploadingStepSignedUrl
      : uploadStep === 'uploading'
        ? examMessages.assignments.detail.uploadingStepTransfer
        : uploadStep === 'confirming'
          ? examMessages.assignments.detail.uploadingStepConfirm
          : assignmentView.submission
            ? examMessages.assignments.detail.replaceFileButton
            : examMessages.assignments.detail.uploadButton;

  return (
    <div className="space-y-6">
      <ExamSectionTabs currentPath={`/assignments/${assignmentId}`} />

      <Button asChild variant="ghost" size="sm">
        <Link href="/assignments">
          <ChevronLeftIcon className="h-4 w-4" />
          <span>{examMessages.common.backToAssignments}</span>
        </Link>
      </Button>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        {/* Left Column: Instructions + Upload */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge variant="secondary">{assignmentView.courseTitle}</Badge>
                <Badge
                  variant={
                    isEvaluated ? 'default' : assignmentView.submission ? 'secondary' : 'outline'
                  }
                >
                  {isEvaluated
                    ? examMessages.assignments.statusEvaluated
                    : assignmentView.submission
                      ? examMessages.assignments.statusSubmitted
                      : examMessages.assignments.statusNotSubmitted}
                </Badge>
              </div>
              <CardTitle className="mt-2 text-lg sm:text-xl">
                {assignmentView.assignment.title}
              </CardTitle>
              <CardDescription>
                Max marks: {assignmentView.maxMarks}
                {assignmentView.assignment.ends_at
                  ? ` · Due ${formatUtcDateTime(assignmentView.assignment.ends_at)}`
                  : ''}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {examMessages.assignments.detail.instructionsTitle}
              </div>
              <p className="leading-relaxed text-foreground">
                {assignmentView.assignment.instructions}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                {examMessages.assignments.detail.uploadCardTitle}
              </CardTitle>
              <CardDescription>{examMessages.assignments.detail.acceptedFormats}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              {assignmentView.submission && assignmentView.submissionFileName ? (
                <div className="rounded-lg border bg-muted/40 p-3.5">
                  <div className="text-xs font-medium text-muted-foreground">
                    {examMessages.assignments.detail.submittedFileLabel}
                  </div>
                  <div className="mt-1 flex items-center gap-2 font-medium text-foreground">
                    <FileTextIcon className="h-4 w-4 shrink-0 text-primary" />
                    <span className="truncate">{assignmentView.submissionFileName}</span>
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    {formatUtcDateTime(assignmentView.submission.submitted_at)}
                  </div>
                </div>
              ) : null}

              {!isEvaluated ? (
                <div className="space-y-3">
                  {assignmentView.submission ? (
                    <p className="text-xs text-muted-foreground">
                      {examMessages.assignments.detail.awaitingEvaluationNote}
                    </p>
                  ) : null}

                  <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed bg-background p-5 text-center hover:bg-secondary/40">
                    <UploadIcon className="h-6 w-6 text-muted-foreground" />
                    <span className="mt-2 font-medium">
                      {selectedFile
                        ? selectedFile.name
                        : examMessages.assignments.detail.selectFileLabel}
                    </span>
                    <input
                      type="file"
                      accept=".pdf,application/pdf,image/jpeg,image/png,image/webp"
                      onChange={handleFileChange}
                      disabled={uploadStep !== 'idle'}
                      className="sr-only"
                    />
                  </label>

                  {uploadError ? (
                    <p role="alert" className="text-xs font-medium text-destructive">
                      {uploadError}
                    </p>
                  ) : null}

                  <Button
                    size="sm"
                    disabled={!selectedFile || uploadStep !== 'idle'}
                    onClick={() => void handleSignedUpload()}
                  >
                    {uploadButtonLabel}
                  </Button>
                </div>
              ) : null}
            </CardContent>
          </Card>

          {assignmentView.evaluation ? (
            <Card className="border-primary/40 bg-primary/5">
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-base">
                    {examMessages.assignments.detail.evaluationTitle}
                  </CardTitle>
                  <Badge variant="default">
                    {examMessages.assignments.detail.marksAwarded(
                      assignmentView.evaluation.marks,
                      assignmentView.maxMarks,
                    )}
                  </Badge>
                </div>
                <CardDescription>
                  {examMessages.assignments.detail.evaluatedBy(
                    assignmentView.evaluation.facultyName,
                  )}{' '}
                  · {formatUtcDateTime(assignmentView.evaluation.evaluatedAt)}
                </CardDescription>
              </CardHeader>
              {assignmentView.evaluation.comments ? (
                <CardContent className="text-sm leading-relaxed">
                  {assignmentView.evaluation.comments}
                </CardContent>
              ) : null}
            </Card>
          ) : null}
        </div>

        {/* Right Column: Read-Only JSON Annotation Feedback Viewer */}
        {assignmentView.evaluation && annotationDoc ? (
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b pb-4">
              <div>
                <CardTitle className="text-base">
                  {examMessages.assignments.detail.annotationViewerTitle}
                </CardTitle>
                <CardDescription>
                  {examMessages.assignments.detail.annotationViewerHint}
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                >
                  {examMessages.assignments.detail.previousPage}
                </Button>
                <span className="text-xs font-medium tabular-nums">
                  {examMessages.assignments.detail.pageLabel(currentPage, annotationDoc.totalPages)}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={currentPage >= annotationDoc.totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(annotationDoc.totalPages, p + 1))}
                >
                  {examMessages.assignments.detail.nextPage}
                </Button>
              </div>
            </CardHeader>

            <CardContent className="space-y-4 pt-5">
              {/* Sheet Canvas with Positioned JSON Annotation Overlays */}
              <div className="relative min-h-[340px] overflow-hidden rounded-lg border bg-background p-5 shadow-inner sm:min-h-[380px]">
                <div className="space-y-3 font-mono text-xs leading-relaxed text-foreground/85 sm:text-sm">
                  <div className="border-b pb-2 font-sans text-sm font-semibold text-foreground">
                    {pagePreview?.heading}
                  </div>
                  {pagePreview?.excerptLines.map((line, idx) => (
                    <p key={idx} className="rounded bg-muted/30 px-2 py-1">
                      {line}
                    </p>
                  ))}
                </div>

                {pageAnnotations.map((ann) => {
                  const isSelected = selectedAnnotationId === ann.id;
                  const toneClasses =
                    ann.type === 'cross'
                      ? 'border-destructive bg-destructive/15 text-destructive'
                      : ann.type === 'highlight'
                        ? 'border-amber-500 bg-amber-300/20 text-amber-950'
                        : 'border-emerald-600 bg-emerald-500/15 text-emerald-950';

                  return (
                    <button
                      key={ann.id}
                      type="button"
                      onClick={() => setSelectedAnnotationId(ann.id)}
                      aria-label={ann.label}
                      style={{
                        left: `${ann.xPercent}%`,
                        top: `${ann.yPercent}%`,
                        width: `${ann.widthPercent}%`,
                        height: `${ann.heightPercent}%`,
                      }}
                      className={cn(
                        'absolute flex items-start justify-end rounded border-2 p-1.5 text-left transition-all',
                        toneClasses,
                        isSelected && 'ring-2 ring-primary ring-offset-1',
                      )}
                    >
                      <span className="rounded bg-card/95 px-1.5 py-0.5 font-sans text-[11px] font-semibold shadow-sm">
                        {ann.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Margin Notes List */}
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {examMessages.assignments.detail.marginNotesTitle}
                </h3>
                {pageAnnotations.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    {examMessages.assignments.detail.noAnnotationsOnPage}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {pageAnnotations.map((ann) => (
                      <button
                        key={ann.id}
                        type="button"
                        onClick={() => setSelectedAnnotationId(ann.id)}
                        className={cn(
                          'flex w-full items-start gap-2.5 rounded-lg border p-3 text-left text-sm transition-colors',
                          selectedAnnotationId === ann.id
                            ? 'border-primary bg-primary/5'
                            : 'hover:bg-secondary/40',
                        )}
                      >
                        <CheckCircleIcon
                          className={cn(
                            'mt-0.5 h-4 w-4 shrink-0',
                            ann.type === 'cross' ? 'text-destructive' : 'text-emerald-700',
                          )}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold">{ann.label}</div>
                          <p className="mt-0.5 text-xs text-muted-foreground">{ann.comment}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
