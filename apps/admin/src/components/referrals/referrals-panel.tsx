'use client';

import * as React from 'react';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@ca/ui';
import { ConfirmActionModal } from '../confirm-modal';
import type { AiJobsRow, ReferralsRow } from '../contracts';
import { SparklesIcon } from '../icons';
import { panelMessages } from '../messages';
import { usePanelStore } from '../panel-context';
import {
  decideAiJob,
  formatPaiseToInr,
  formatUtcTimestamp,
  updateReferralSettings,
  updateReferralStatus,
} from '../panel-store';

type PendingReferralOrAi =
  | {
      readonly kind: 'referral';
      readonly referral: ReferralsRow;
      readonly nextStatus: 'qualified' | 'rewarded' | 'rejected';
    }
  | {
      readonly kind: 'ai_job';
      readonly job: AiJobsRow;
      readonly decision: 'approved' | 'failed';
    };

export function ReferralsPanel(): React.JSX.Element {
  const { state, scope, updateState } = usePanelStore();
  const [rewardInr, setRewardInr] = React.useState(() =>
    String(Math.round(state.referralSettings.rewardCreditPaise / 100)),
  );
  const [minOrderInr, setMinOrderInr] = React.useState(() =>
    String(Math.round(state.referralSettings.minOrderPaise / 100)),
  );
  const [autoApprove, setAutoApprove] = React.useState(state.referralSettings.autoApproveQualified);
  const [aiEnabled, setAiEnabled] = React.useState(state.referralSettings.aiDraftReviewEnabled);
  const [pending, setPending] = React.useState<PendingReferralOrAi | null>(null);

  const handleSaveSettings = (event: React.FormEvent): void => {
    event.preventDefault();
    updateState((prev) =>
      updateReferralSettings(prev, scope.actorId, {
        rewardCreditPaise: Math.max(0, Math.round((Number(rewardInr) || 0) * 100)),
        minOrderPaise: Math.max(0, Math.round((Number(minOrderInr) || 0) * 100)),
        autoApproveQualified: autoApprove,
        aiDraftReviewEnabled: aiEnabled,
      }),
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-2xl font-bold tracking-tight">
          {panelMessages.referrals.title}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{panelMessages.referrals.subtitle}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{panelMessages.referrals.settingsTitle}</CardTitle>
          <CardDescription>
            Current credit: {formatPaiseToInr(state.referralSettings.rewardCreditPaise)} · Min
            order: {formatPaiseToInr(state.referralSettings.minOrderPaise)}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveSettings} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs font-medium">
                <span>{panelMessages.referrals.rewardCreditLabel}</span>
                <input
                  type="number"
                  min={0}
                  value={rewardInr}
                  onChange={(event) => setRewardInr(event.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-medium">
                <span>{panelMessages.referrals.minOrderLabel}</span>
                <input
                  type="number"
                  min={0}
                  value={minOrderInr}
                  onChange={(event) => setMinOrderInr(event.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-6 text-xs">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={autoApprove}
                  onChange={(event) => setAutoApprove(event.target.checked)}
                />
                <span>{panelMessages.referrals.autoApproveLabel}</span>
              </label>

              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={aiEnabled}
                  onChange={(event) => setAiEnabled(event.target.checked)}
                />
                <span>{panelMessages.referrals.aiFeatureFlagLabel}</span>
              </label>

              <Button type="submit" size="sm" className="ml-auto">
                {panelMessages.referrals.saveSettingsButton}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{panelMessages.referrals.ledgerTitle}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {state.referrals.map((refRow) => {
            const referrer = state.profiles.find((p) => p.id === refRow.referrer_id);
            const referred = state.profiles.find((p) => p.id === refRow.referred_id);
            return (
              <div
                key={refRow.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3 text-sm"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold">{refRow.code}</span>
                    <Badge variant={refRow.status === 'rewarded' ? 'default' : 'outline'}>
                      {refRow.status}
                    </Badge>
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    Referrer: {referrer?.name ?? refRow.referrer_id} → Referred:{' '}
                    {referred?.name ?? refRow.referred_id} · {formatUtcTimestamp(refRow.created_at)}
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setPending({
                        kind: 'referral',
                        referral: refRow,
                        nextStatus: 'qualified',
                      })
                    }
                  >
                    {panelMessages.referrals.markQualified}
                  </Button>
                  <Button
                    size="sm"
                    onClick={() =>
                      setPending({
                        kind: 'referral',
                        referral: refRow,
                        nextStatus: 'rewarded',
                      })
                    }
                  >
                    {panelMessages.referrals.markRewarded}
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() =>
                      setPending({
                        kind: 'referral',
                        referral: refRow,
                        nextStatus: 'rejected',
                      })
                    }
                  >
                    {panelMessages.referrals.rejectReferral}
                  </Button>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <SparklesIcon className="h-4 w-4 text-accent-foreground" />
            <span>{panelMessages.referrals.aiQueueTitle}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {!state.referralSettings.aiDraftReviewEnabled ? (
            <p className="text-sm text-muted-foreground">
              {panelMessages.referrals.aiQueueDisabledNotice}
            </p>
          ) : (
            state.aiJobs.map((job) => {
              const lesson = state.lessons.find((l) => l.id === job.lesson_id);
              return (
                <div
                  key={job.id}
                  className="flex flex-col gap-3 rounded-md border p-3 text-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="accent">{job.kind}</Badge>
                      <Badge variant="outline">{job.status}</Badge>
                      <span className="font-medium">{lesson?.title ?? job.lesson_id}</span>
                    </div>
                    <pre className="max-w-xl overflow-x-auto rounded bg-secondary/40 p-2 text-xs font-mono">
                      {JSON.stringify(job.result, null, 2)}
                    </pre>
                  </div>

                  {job.status === 'review' ? (
                    <div className="flex shrink-0 gap-2">
                      <Button
                        size="sm"
                        onClick={() => setPending({ kind: 'ai_job', job, decision: 'approved' })}
                      >
                        {panelMessages.referrals.aiApprove}
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => setPending({ kind: 'ai_job', job, decision: 'failed' })}
                      >
                        {panelMessages.referrals.aiReject}
                      </Button>
                    </div>
                  ) : null}
                </div>
              );
            })
          )}
        </CardContent>
      </Card>

      <ConfirmActionModal
        open={pending !== null}
        title={
          pending?.kind === 'referral'
            ? panelMessages.referrals.confirmStatusTitle
            : panelMessages.referrals.confirmAiTitle
        }
        description={
          pending?.kind === 'referral'
            ? panelMessages.referrals.confirmStatusBody
            : panelMessages.referrals.confirmAiBody
        }
        targetSummary={
          pending?.kind === 'referral'
            ? `${pending.referral.code} → ${pending.nextStatus}`
            : pending
              ? `${pending.job.kind} (${pending.job.id}) → ${pending.decision}`
              : ''
        }
        variant={
          pending?.kind === 'referral'
            ? pending.nextStatus === 'rejected'
              ? 'destructive'
              : 'default'
            : pending?.decision === 'failed'
              ? 'destructive'
              : 'default'
        }
        onConfirm={(reason) => {
          if (!pending) return;
          if (pending.kind === 'referral') {
            updateState((prev) =>
              updateReferralStatus(
                prev,
                scope.actorId,
                pending.referral.id,
                pending.nextStatus,
                true,
                reason,
              ),
            );
          } else {
            updateState((prev) =>
              decideAiJob(prev, scope.actorId, pending.job.id, pending.decision, true, reason),
            );
          }
          setPending(null);
        }}
        onCancel={() => setPending(null)}
      />
    </div>
  );
}
