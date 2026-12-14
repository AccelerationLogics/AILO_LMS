'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  EmptyState,
} from '@ca/ui';
import type { CouponsRow, CreateOrderRequest } from './contracts';
import { AlertTriangleIcon, CheckCircleIcon, ShieldIcon } from './icons';
import { learnMessages } from './messages';
import {
  MOCK_BATCHES,
  MOCK_COUPON_ITEMS,
  MOCK_COUPONS,
  MOCK_COURSES,
  MOCK_NOW_ISO,
  MOCK_STUDENT_PROFILE,
} from './mock-data';
import {
  INDIAN_STATES,
  INSTITUTE_HOME_STATE,
  calculateCheckoutBreakdown,
  formatInrFromPaise,
  validateGstin,
} from './pricing';
import {
  LearnErrorState,
  LearnLoadingSkeleton,
  ScreenStateToolbar,
  type PreviewableStateKey,
} from './state-controls';

type CheckoutScreenState = Extract<PreviewableStateKey, 'ready' | 'loading' | 'empty' | 'error'>;
type PaymentPhase = 'form' | 'razorpay_modal' | 'payment_success' | 'payment_failed';

const CHECKOUT_STATES: readonly CheckoutScreenState[] = ['ready', 'loading', 'empty', 'error'];

export interface CheckoutViewProps {
  readonly initialCourseId?: string;
  readonly initialBatchId?: string;
  readonly isRenew?: boolean;
}

/**
 * Student checkout screen with server-style integer-paise GST breakdown, coupon codes, optional GSTIN, and Razorpay simulation.
 */
export function CheckoutView({
  initialCourseId,
  initialBatchId,
  isRenew = false,
}: CheckoutViewProps): React.JSX.Element {
  const [screenState, setScreenState] = React.useState<CheckoutScreenState>('ready');
  const [paymentPhase, setPaymentPhase] = React.useState<PaymentPhase>('form');
  const [selectedKey, setSelectedKey] = React.useState<string>(() => {
    if (initialCourseId && MOCK_COURSES.some((c) => c.id === initialCourseId)) {
      return `course:${initialCourseId}`;
    }
    if (initialBatchId && MOCK_BATCHES.some((b) => b.id === initialBatchId)) {
      return `batch:${initialBatchId}`;
    }
    return `course:${MOCK_COURSES[1]?.id ?? MOCK_COURSES[0]?.id ?? ''}`;
  });

  const [billingName, setBillingName] = React.useState(MOCK_STUDENT_PROFILE.name);
  const [billingEmail, setBillingEmail] = React.useState(MOCK_STUDENT_PROFILE.email ?? '');
  const [billingPhone, setBillingPhone] = React.useState(MOCK_STUDENT_PROFILE.phone ?? '');
  const [billingState, setBillingState] = React.useState<string>(INSTITUTE_HOME_STATE);
  const [buyerGstin, setBuyerGstin] = React.useState('');
  const [consentChecked, setConsentChecked] = React.useState(true);
  const [formError, setFormError] = React.useState<string | null>(null);

  const [couponInput, setCouponInput] = React.useState('');
  const [appliedCoupon, setAppliedCoupon] = React.useState<CouponsRow | null>(null);
  const [couponFeedback, setCouponFeedback] = React.useState<string | null>(null);

  const [selectedMethod, setSelectedMethod] = React.useState<string>(
    learnMessages.checkout.razorpayModal.methods[0],
  );
  const [simulatedOrderId] = React.useState('order_RzpMock20261214');
  const [simulatedPaymentId] = React.useState('pay_RzpMock984210');

  const selectableItems = React.useMemo(() => {
    const courses = MOCK_COURSES.filter((c) => c.published).map((course) => ({
      key: `course:${course.id}`,
      kind: 'course' as const,
      id: course.id,
      title: course.title,
      pricePaise: course.price_paise,
    }));
    const batches = MOCK_BATCHES.filter((b) => b.published).map((batch) => ({
      key: `batch:${batch.id}`,
      kind: 'batch' as const,
      id: batch.id,
      title: batch.title,
      pricePaise: batch.price_paise,
    }));
    return [...courses, ...batches];
  }, []);

  const selectedItem =
    screenState === 'empty'
      ? null
      : (selectableItems.find((item) => item.key === selectedKey) ?? null);

  const target = React.useMemo(() => {
    if (!selectedItem) {
      return undefined;
    }
    return selectedItem.kind === 'course'
      ? { courseId: selectedItem.id }
      : { batchId: selectedItem.id };
  }, [selectedItem]);

  const breakdown = calculateCheckoutBreakdown({
    basePaise: selectedItem?.pricePaise ?? 0,
    coupon: appliedCoupon,
    couponItems: MOCK_COUPON_ITEMS,
    target,
    billingState,
    instituteState: INSTITUTE_HOME_STATE,
    nowIso: MOCK_NOW_ISO,
  });

  const handleApplyCoupon = (): void => {
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setCouponFeedback('Enter a coupon code such as CA10 or CAFLAT1000.');
      return;
    }
    const found = MOCK_COUPONS.find((row) => row.code.toUpperCase() === code) ?? null;
    if (!found) {
      setAppliedCoupon(null);
      setCouponFeedback('Coupon code not found. Try CA10 or CAFLAT1000.');
      return;
    }

    const preview = calculateCheckoutBreakdown({
      basePaise: selectedItem?.pricePaise ?? 0,
      coupon: found,
      couponItems: MOCK_COUPON_ITEMS,
      target,
      billingState,
      instituteState: INSTITUTE_HOME_STATE,
      nowIso: MOCK_NOW_ISO,
    });

    if (!preview.couponApplied) {
      setAppliedCoupon(null);
      setCouponFeedback(preview.couponReason ?? 'Coupon is not valid for this item.');
      return;
    }

    setAppliedCoupon(found);
    setCouponFeedback(null);
  };

  const handleRemoveCoupon = (): void => {
    setAppliedCoupon(null);
    setCouponInput('');
    setCouponFeedback(null);
  };

  const handleProceed = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    setFormError(null);

    if (!billingName.trim()) {
      setFormError('Please enter your billing name.');
      return;
    }
    if (!validateGstin(buyerGstin)) {
      setFormError(learnMessages.checkout.gstinInvalidError);
      return;
    }
    if (!consentChecked) {
      setFormError(learnMessages.checkout.consentRequiredError);
      return;
    }

    // Constructed request matching @ca/contracts CreateOrderRequest for Wave 2 C3 swap.
    const _orderPayload: CreateOrderRequest =
      selectedItem?.kind === 'batch'
        ? {
            batchId: selectedItem.id,
            couponCode: appliedCoupon?.code,
          }
        : {
            courseId: selectedItem?.id,
            couponCode: appliedCoupon?.code,
          };
    void _orderPayload;

    if (breakdown.totalPaise === 0) {
      setPaymentPhase('payment_success');
      return;
    }

    setPaymentPhase('razorpay_modal');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <h2 className="font-heading text-2xl font-bold tracking-tight">
            {learnMessages.checkout.heading}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{learnMessages.checkout.subheading}</p>
        </div>
        <ScreenStateToolbar
          currentState={screenState}
          options={CHECKOUT_STATES}
          onChange={(next) => {
            setScreenState(next);
            setPaymentPhase('form');
          }}
        />
      </div>

      {screenState === 'loading' ? <LearnLoadingSkeleton variant="detail" /> : null}

      {screenState === 'error' ? <LearnErrorState onRetry={() => setScreenState('ready')} /> : null}

      {screenState !== 'loading' && screenState !== 'error' && !selectedItem ? (
        <EmptyState
          title={learnMessages.checkout.emptyTitle}
          description={learnMessages.checkout.emptyDescription}
          action={
            <Button asChild>
              <Link href="/courses">{learnMessages.common.browseCourses}</Link>
            </Button>
          }
        />
      ) : null}

      {screenState !== 'loading' && screenState !== 'error' && selectedItem ? (
        <div className="space-y-5">
          {isRenew ? (
            <Card className="border-amber-500/40 bg-amber-50/70">
              <CardContent className="flex items-start gap-3 p-4">
                <AlertTriangleIcon className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                <div>
                  <p className="text-sm font-semibold">{learnMessages.checkout.renewBannerTitle}</p>
                  <p className="text-xs text-muted-foreground">
                    {learnMessages.checkout.renewBannerBody}
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : null}

          {paymentPhase === 'payment_success' ? (
            <Card className="border-primary/40 bg-primary/5" role="status">
              <CardHeader>
                <div className="flex items-center gap-2 text-primary">
                  <CheckCircleIcon className="h-6 w-6" />
                  <CardTitle>{learnMessages.checkout.success.title}</CardTitle>
                </div>
                <CardDescription>{learnMessages.checkout.success.body}</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-3 text-sm sm:grid-cols-3">
                <div className="rounded-md border bg-card p-3">
                  <p className="text-xs text-muted-foreground">
                    {learnMessages.checkout.success.orderIdLabel}
                  </p>
                  <p className="font-mono font-medium">{simulatedOrderId}</p>
                </div>
                <div className="rounded-md border bg-card p-3">
                  <p className="text-xs text-muted-foreground">
                    {learnMessages.checkout.success.paymentIdLabel}
                  </p>
                  <p className="font-mono font-medium">{simulatedPaymentId}</p>
                </div>
                <div className="rounded-md border bg-card p-3">
                  <p className="text-xs text-muted-foreground">
                    {learnMessages.checkout.totalPayableLabel}
                  </p>
                  <p className="font-semibold">
                    {formatInrFromPaise(breakdown.totalPaise, {
                      zeroLabel: learnMessages.common.free,
                    })}
                  </p>
                </div>
              </CardContent>
              <CardFooter className="flex flex-wrap gap-3">
                <Button asChild>
                  <Link href="/my-courses">{learnMessages.checkout.success.startCta}</Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href="/invoices">{learnMessages.checkout.success.invoiceCta}</Link>
                </Button>
              </CardFooter>
            </Card>
          ) : null}

          {paymentPhase === 'payment_failed' ? (
            <Card className="border-destructive/40 bg-destructive/5" role="alert">
              <CardHeader>
                <div className="flex items-center gap-2 text-destructive">
                  <AlertTriangleIcon className="h-6 w-6" />
                  <CardTitle>{learnMessages.checkout.failure.title}</CardTitle>
                </div>
                <CardDescription className="text-foreground/80">
                  {learnMessages.checkout.failure.body}
                </CardDescription>
              </CardHeader>
              <CardFooter className="flex flex-wrap gap-3">
                <Button type="button" onClick={() => setPaymentPhase('razorpay_modal')}>
                  {learnMessages.checkout.failure.retryCta}
                </Button>
                <Button type="button" variant="outline" onClick={() => setPaymentPhase('form')}>
                  Edit Billing Details
                </Button>
              </CardFooter>
            </Card>
          ) : null}

          {paymentPhase === 'form' || paymentPhase === 'razorpay_modal' ? (
            <div className="grid gap-6 lg:grid-cols-3">
              {/* Billing Form */}
              <form onSubmit={handleProceed} className="space-y-5 lg:col-span-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">
                      {learnMessages.checkout.selectItemLabel}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <select
                      aria-label={learnMessages.checkout.selectItemLabel}
                      value={selectedKey}
                      onChange={(event) => setSelectedKey(event.target.value)}
                      className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {selectableItems.map((item) => (
                        <option key={item.key} value={item.key}>
                          {item.title} (
                          {formatInrFromPaise(item.pricePaise, {
                            zeroLabel: learnMessages.common.free,
                          })}
                          )
                        </option>
                      ))}
                    </select>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">
                      {learnMessages.checkout.billingHeading}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label htmlFor="checkout-billing-name" className="text-xs font-medium">
                        {learnMessages.checkout.billingNameLabel}
                      </label>
                      <input
                        id="checkout-billing-name"
                        type="text"
                        required
                        value={billingName}
                        onChange={(event) => setBillingName(event.target.value)}
                        className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="checkout-billing-email" className="text-xs font-medium">
                        {learnMessages.checkout.emailLabel}
                      </label>
                      <input
                        id="checkout-billing-email"
                        type="email"
                        value={billingEmail}
                        onChange={(event) => setBillingEmail(event.target.value)}
                        className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="checkout-billing-phone" className="text-xs font-medium">
                        {learnMessages.checkout.phoneLabel}
                      </label>
                      <input
                        id="checkout-billing-phone"
                        type="tel"
                        value={billingPhone}
                        onChange={(event) => setBillingPhone(event.target.value)}
                        className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="checkout-billing-state" className="text-xs font-medium">
                        {learnMessages.checkout.stateLabel}
                      </label>
                      <select
                        id="checkout-billing-state"
                        value={billingState}
                        onChange={(event) => setBillingState(event.target.value)}
                        className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {INDIAN_STATES.map((stateName) => (
                          <option key={stateName} value={stateName}>
                            {stateName}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5 sm:col-span-2">
                      <label htmlFor="checkout-buyer-gstin" className="text-xs font-medium">
                        {learnMessages.checkout.gstinLabel}
                      </label>
                      <input
                        id="checkout-buyer-gstin"
                        type="text"
                        maxLength={15}
                        placeholder="27AADCA1234F1Z5"
                        value={buyerGstin}
                        onChange={(event) => setBuyerGstin(event.target.value.toUpperCase())}
                        className="h-10 w-full rounded-md border border-input bg-background px-3 font-mono text-sm uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                      <p className="text-xs text-muted-foreground">
                        {learnMessages.checkout.gstinHint}
                      </p>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="flex items-start gap-2.5 text-xs leading-relaxed">
                        <input
                          type="checkbox"
                          checked={consentChecked}
                          onChange={(event) => setConsentChecked(event.target.checked)}
                          className="mt-0.5 h-4 w-4 rounded border-input accent-primary"
                        />
                        <span>{learnMessages.checkout.consentLabel}</span>
                      </label>
                    </div>

                    {formError ? (
                      <div
                        className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-xs font-medium text-destructive sm:col-span-2"
                        role="alert"
                      >
                        {formError}
                      </div>
                    ) : null}
                  </CardContent>
                  <CardFooter>
                    <Button type="submit" className="w-full sm:w-auto">
                      {breakdown.totalPaise === 0
                        ? learnMessages.checkout.enrollFree
                        : learnMessages.checkout.proceedToPay}
                    </Button>
                  </CardFooter>
                </Card>
              </form>

              {/* Server-style Paise Summary + Coupon */}
              <aside className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">
                      {learnMessages.checkout.summaryHeading}
                    </CardTitle>
                    <CardDescription>{selectedItem.title}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">
                        {learnMessages.checkout.basePriceLabel}
                      </span>
                      <span className="font-medium tabular-nums">
                        {formatInrFromPaise(breakdown.basePaise, { showDecimals: true })}
                      </span>
                    </div>

                    {breakdown.discountPaise > 0 ? (
                      <div className="flex justify-between text-primary">
                        <span>{learnMessages.checkout.discountLabel}</span>
                        <span className="font-medium tabular-nums">
                          - {formatInrFromPaise(breakdown.discountPaise, { showDecimals: true })}
                        </span>
                      </div>
                    ) : null}

                    <div className="flex justify-between border-t pt-2">
                      <span className="text-muted-foreground">
                        {learnMessages.checkout.taxableLabel}
                      </span>
                      <span className="font-medium tabular-nums">
                        {formatInrFromPaise(breakdown.taxablePaise, { showDecimals: true })}
                      </span>
                    </div>

                    {breakdown.taxMode === 'cgst_sgst' ? (
                      <>
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>{learnMessages.checkout.cgstLabel}</span>
                          <span className="tabular-nums">
                            {formatInrFromPaise(breakdown.cgstPaise, { showDecimals: true })}
                          </span>
                        </div>
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>{learnMessages.checkout.sgstLabel}</span>
                          <span className="tabular-nums">
                            {formatInrFromPaise(breakdown.sgstPaise, { showDecimals: true })}
                          </span>
                        </div>
                      </>
                    ) : (
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>{learnMessages.checkout.igstLabel}</span>
                        <span className="tabular-nums">
                          {formatInrFromPaise(breakdown.igstPaise, { showDecimals: true })}
                        </span>
                      </div>
                    )}

                    <p className="rounded bg-muted/60 p-2 text-xs text-muted-foreground">
                      {breakdown.taxMode === 'cgst_sgst'
                        ? learnMessages.checkout.taxJurisdictionIntra
                        : learnMessages.checkout.taxJurisdictionInter}
                    </p>

                    <div className="flex items-baseline justify-between border-t pt-3">
                      <span className="font-semibold">
                        {learnMessages.checkout.totalPayableLabel}
                      </span>
                      <span className="font-heading text-xl font-bold tabular-nums">
                        {formatInrFromPaise(breakdown.totalPaise, {
                          showDecimals: true,
                          zeroLabel: learnMessages.common.free,
                        })}
                      </span>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">{learnMessages.checkout.couponLabel}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2.5">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        disabled={Boolean(appliedCoupon)}
                        placeholder={learnMessages.checkout.couponPlaceholder}
                        aria-label={learnMessages.checkout.couponLabel}
                        onChange={(event) => setCouponInput(event.target.value.toUpperCase())}
                        className="h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-3 font-mono text-xs uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                      {appliedCoupon ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={handleRemoveCoupon}
                        >
                          {learnMessages.checkout.removeCoupon}
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          onClick={handleApplyCoupon}
                        >
                          {learnMessages.checkout.applyCoupon}
                        </Button>
                      )}
                    </div>

                    {appliedCoupon ? (
                      <p className="text-xs font-medium text-primary">
                        {learnMessages.checkout.couponAppliedPrefix} {appliedCoupon.code}
                      </p>
                    ) : null}
                    {couponFeedback ? (
                      <p className="text-xs text-destructive" role="alert">
                        {couponFeedback}
                      </p>
                    ) : null}
                  </CardContent>
                </Card>
              </aside>
            </div>
          ) : null}

          {/* Simulated Razorpay Test Checkout Modal */}
          {paymentPhase === 'razorpay_modal' ? (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
              role="dialog"
              aria-modal="true"
              aria-labelledby="razorpay-sim-title"
            >
              <Card className="w-full max-w-md shadow-xl">
                <CardHeader>
                  <Badge variant="accent" className="w-fit gap-1">
                    <ShieldIcon className="h-3 w-3" />
                    {learnMessages.checkout.razorpayModal.badge}
                  </Badge>
                  <CardTitle id="razorpay-sim-title" className="pt-2">
                    {learnMessages.checkout.razorpayModal.title}
                  </CardTitle>
                  <CardDescription>{learnMessages.checkout.razorpayModal.subtitle}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-1.5 rounded-lg border bg-muted/40 p-3 text-xs">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">
                        {learnMessages.checkout.razorpayModal.orderIdLabel}
                      </span>
                      <span className="font-mono font-medium">{simulatedOrderId}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">
                        {learnMessages.checkout.razorpayModal.amountLabel}
                      </span>
                      <span className="font-semibold">
                        {formatInrFromPaise(breakdown.totalPaise, { showDecimals: true })}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-medium">
                      {learnMessages.checkout.razorpayModal.methodLabel}
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {learnMessages.checkout.razorpayModal.methods.map((method) => (
                        <button
                          key={method}
                          type="button"
                          onClick={() => setSelectedMethod(method)}
                          aria-pressed={selectedMethod === method}
                          className={
                            selectedMethod === method
                              ? 'rounded-md border border-primary bg-primary/10 px-2 py-2 text-xs font-semibold text-primary'
                              : 'rounded-md border px-2 py-2 text-xs text-muted-foreground hover:bg-secondary'
                          }
                        >
                          {method}
                        </button>
                      ))}
                    </div>
                  </div>
                </CardContent>
                <CardFooter className="flex flex-col gap-2">
                  <Button
                    type="button"
                    className="w-full"
                    onClick={() => setPaymentPhase('payment_success')}
                  >
                    {learnMessages.checkout.razorpayModal.simulateSuccess}
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    className="w-full"
                    onClick={() => setPaymentPhase('payment_failed')}
                  >
                    {learnMessages.checkout.razorpayModal.simulateFailure}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className="w-full"
                    onClick={() => setPaymentPhase('form')}
                  >
                    {learnMessages.checkout.razorpayModal.cancel}
                  </Button>
                </CardFooter>
              </Card>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
