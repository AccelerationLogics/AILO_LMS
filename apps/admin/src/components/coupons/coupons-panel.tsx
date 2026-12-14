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
import { ConfirmActionModal } from '../confirm-modal';
import type { CouponsRow } from '../contracts';
import { PlusIcon, TrashIcon } from '../icons';
import { panelMessages } from '../messages';
import { usePanelStore } from '../panel-context';
import {
  createCoupon,
  deleteCoupon,
  formatPaiseToInr,
  formatUtcTimestamp,
  toggleCouponEnabled,
} from '../panel-store';

type CouponPending =
  | { readonly kind: 'toggle'; readonly coupon: CouponsRow }
  | { readonly kind: 'delete'; readonly coupon: CouponsRow };

export function CouponsPanel(): React.JSX.Element {
  const { state, scope, updateState } = usePanelStore();
  const [code, setCode] = React.useState('');
  const [discountType, setDiscountType] = React.useState<'percent' | 'fixed'>('percent');
  const [discountValue, setDiscountValue] = React.useState('15');
  const [usageLimit, setUsageLimit] = React.useState('100');
  const [expiresAt, setExpiresAt] = React.useState('2027-03-31T18:29:59.000Z');
  const [selectedCourses, setSelectedCourses] = React.useState<readonly string[]>([]);
  const [selectedBatches, setSelectedBatches] = React.useState<readonly string[]>([]);
  const [pending, setPending] = React.useState<CouponPending | null>(null);

  const toggleSelection = (
    id: string,
    setter: React.Dispatch<React.SetStateAction<readonly string[]>>,
  ): void => {
    setter((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const handleCreate = (event: React.FormEvent): void => {
    event.preventDefault();
    const rawVal = Number(discountValue) || 1;
    const storedVal =
      discountType === 'fixed' ? Math.round(rawVal * 100) : Math.min(100, Math.trunc(rawVal));
    updateState((prev) =>
      createCoupon(prev, scope.actorId, {
        code,
        discountType,
        discountValue: storedVal,
        usageLimit: usageLimit.trim() ? Number(usageLimit) || null : null,
        expiresAt: expiresAt.trim() || null,
        courseIds: selectedCourses,
        batchIds: selectedBatches,
      }),
    );
    setCode('');
    setSelectedCourses([]);
    setSelectedBatches([]);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-2xl font-bold tracking-tight">
          {panelMessages.coupons.title}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{panelMessages.coupons.subtitle}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{panelMessages.coupons.createTitle}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <label className="space-y-1 text-xs font-medium">
                <span>{panelMessages.coupons.codeLabel}</span>
                <input
                  type="text"
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  placeholder={panelMessages.coupons.codePlaceholder}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm uppercase font-mono"
                />
              </label>

              <label className="space-y-1 text-xs font-medium">
                <span>{panelMessages.coupons.discountTypeLabel}</span>
                <select
                  value={discountType}
                  onChange={(event) => setDiscountType(event.target.value as 'percent' | 'fixed')}
                  className="h-10 w-full rounded-md border border-input bg-background px-2.5 text-sm"
                >
                  <option value="percent">{panelMessages.coupons.percentType}</option>
                  <option value="fixed">{panelMessages.coupons.fixedType}</option>
                </select>
              </label>

              <label className="space-y-1 text-xs font-medium">
                <span>{panelMessages.coupons.discountValueLabel}</span>
                <input
                  type="number"
                  min={1}
                  value={discountValue}
                  onChange={(event) => setDiscountValue(event.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                />
              </label>

              <label className="space-y-1 text-xs font-medium">
                <span>{panelMessages.coupons.usageLimitLabel}</span>
                <input
                  type="number"
                  min={1}
                  value={usageLimit}
                  onChange={(event) => setUsageLimit(event.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                />
              </label>

              <label className="space-y-1 text-xs font-medium">
                <span>{panelMessages.coupons.expiresAtLabel}</span>
                <input
                  type="text"
                  value={expiresAt}
                  onChange={(event) => setExpiresAt(event.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-xs font-mono"
                />
              </label>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-medium text-muted-foreground">
                {panelMessages.coupons.targetItemsLabel}
              </div>
              <div className="flex flex-wrap gap-2">
                {state.courses.map((course) => {
                  const active = selectedCourses.includes(course.id);
                  return (
                    <button
                      key={course.id}
                      type="button"
                      onClick={() => toggleSelection(course.id, setSelectedCourses)}
                      className={`rounded-md border px-2.5 py-1 text-xs ${
                        active ? 'border-primary bg-primary/10 font-medium' : 'bg-background'
                      }`}
                    >
                      Course: {course.title}
                    </button>
                  );
                })}
                {state.batches.map((batch) => {
                  const active = selectedBatches.includes(batch.id);
                  return (
                    <button
                      key={batch.id}
                      type="button"
                      onClick={() => toggleSelection(batch.id, setSelectedBatches)}
                      className={`rounded-md border px-2.5 py-1 text-xs ${
                        active ? 'border-primary bg-primary/10 font-medium' : 'bg-background'
                      }`}
                    >
                      Batch: {batch.title}
                    </button>
                  );
                })}
              </div>
            </div>

            <Button type="submit">
              <PlusIcon className="h-4 w-4" />
              <span>{panelMessages.coupons.createButton}</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      {state.coupons.length === 0 ? (
        <EmptyState
          title={panelMessages.coupons.emptyTitle}
          description={panelMessages.coupons.emptyDescription}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {state.coupons.map((coupon) => {
            const targets = state.couponItems.filter((ci) => ci.coupon_id === coupon.id);
            const redemptions = state.couponRedemptions.filter(
              (cr) => cr.coupon_id === coupon.id,
            ).length;

            return (
              <Card key={coupon.id}>
                <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0">
                  <div>
                    <div className="flex items-center gap-2">
                      <CardTitle className="font-mono">{coupon.code}</CardTitle>
                      <Badge variant={coupon.enabled ? 'default' : 'secondary'}>
                        {coupon.enabled
                          ? panelMessages.common.enabled
                          : panelMessages.common.disabled}
                      </Badge>
                    </div>
                    <CardDescription className="mt-1">
                      {coupon.discount_type === 'percent'
                        ? `${coupon.discount_value}% off`
                        : `${formatPaiseToInr(coupon.discount_value)} off`}{' '}
                      · {panelMessages.coupons.redemptionsLabel}: {redemptions}
                      {coupon.usage_limit ? ` / ${coupon.usage_limit}` : ''}
                    </CardDescription>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setPending({ kind: 'toggle', coupon })}
                    >
                      {coupon.enabled
                        ? panelMessages.common.disabled
                        : panelMessages.common.enabled}
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={panelMessages.common.delete}
                      onClick={() => setPending({ kind: 'delete', coupon })}
                    >
                      <TrashIcon className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </CardHeader>

                <CardContent className="space-y-2 text-xs text-muted-foreground">
                  <div>Expires: {formatUtcTimestamp(coupon.expires_at)}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {targets.length === 0 ? (
                      <Badge variant="outline">All Courses &amp; Batches</Badge>
                    ) : (
                      targets.map((target) => {
                        const course = state.courses.find((c) => c.id === target.course_id);
                        const batch = state.batches.find((b) => b.id === target.batch_id);
                        return (
                          <Badge key={target.id} variant="outline">
                            {course?.title ?? batch?.title ?? 'Targeted item'}
                          </Badge>
                        );
                      })
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmActionModal
        open={pending !== null}
        title={
          pending?.kind === 'toggle'
            ? panelMessages.coupons.toggleEnableConfirmTitle
            : panelMessages.coupons.deleteConfirmTitle
        }
        description={
          pending?.kind === 'toggle'
            ? panelMessages.coupons.toggleEnableConfirmBody
            : panelMessages.coupons.deleteConfirmBody
        }
        targetSummary={pending?.coupon.code ?? ''}
        confirmLabel={
          pending?.kind === 'delete' ? panelMessages.common.delete : panelMessages.common.confirm
        }
        onConfirm={(reason) => {
          if (!pending) return;
          if (pending.kind === 'toggle') {
            updateState((prev) =>
              toggleCouponEnabled(prev, scope.actorId, pending.coupon.id, true, reason),
            );
          } else {
            updateState((prev) =>
              deleteCoupon(prev, scope.actorId, pending.coupon.id, true, reason),
            );
          }
          setPending(null);
        }}
        onCancel={() => setPending(null)}
      />
    </div>
  );
}
