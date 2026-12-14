'use client';

import * as React from 'react';
import Link from 'next/link';
import { Badge, Button, Card, CardContent, EmptyState } from '@ca/ui';
import { DownloadIcon, RefreshIcon } from './icons';
import { learnMessages } from './messages';
import { formatUtcDate, getInvoiceRecords } from './mock-data';
import { formatInrFromPaise, formatInvoiceNumber } from './pricing';
import {
  LearnErrorState,
  LearnLoadingSkeleton,
  ScreenStateToolbar,
  type PreviewableStateKey,
} from './state-controls';

type InvoicesState = Extract<PreviewableStateKey, 'ready' | 'loading' | 'empty' | 'error'>;

const INVOICE_STATES: readonly InvoicesState[] = ['ready', 'loading', 'empty', 'error'];

interface SignedUrlState {
  readonly expiresInSeconds: number;
  readonly token: string;
}

/**
 * Sequential financial-year GST invoice list with short-lived signed URL generation and expiry handling.
 */
export function InvoicesView(): React.JSX.Element {
  const [screenState, setScreenState] = React.useState<InvoicesState>('ready');
  const [signedLinks, setSignedLinks] = React.useState<Readonly<Record<string, SignedUrlState>>>(
    {},
  );
  const [downloadedBanner, setDownloadedBanner] = React.useState<string | null>(null);

  const records = React.useMemo(
    () => (screenState === 'empty' ? [] : getInvoiceRecords()),
    [screenState],
  );

  // Tick down short-lived signed invoice URLs once generated.
  React.useEffect(() => {
    const hasActive = Object.values(signedLinks).some((entry) => entry.expiresInSeconds > 0);
    if (!hasActive) {
      return;
    }
    const timer = window.setInterval(() => {
      setSignedLinks((prev) => {
        const next: Record<string, SignedUrlState> = {};
        for (const [invoiceId, entry] of Object.entries(prev)) {
          next[invoiceId] = {
            ...entry,
            expiresInSeconds: Math.max(0, entry.expiresInSeconds - 1),
          };
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [signedLinks]);

  const generateLink = (invoiceId: string): void => {
    setSignedLinks((prev) => ({
      ...prev,
      [invoiceId]: {
        expiresInSeconds: 120,
        token: `sig_${invoiceId.slice(-4)}_${Date.now().toString(36)}`,
      },
    }));
  };

  const triggerDownload = (invoiceNo: string, storagePath: string): void => {
    setDownloadedBanner(`${invoiceNo} (${storagePath})`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <h2 className="font-heading text-2xl font-bold tracking-tight">
            {learnMessages.invoices.heading}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{learnMessages.invoices.subheading}</p>
        </div>
        <ScreenStateToolbar
          currentState={screenState}
          options={INVOICE_STATES}
          onChange={setScreenState}
        />
      </div>

      {downloadedBanner ? (
        <div
          className="rounded-lg border border-primary/30 bg-primary/5 px-4 py-3 text-xs font-medium"
          role="status"
        >
          {learnMessages.invoices.downloadedBannerPrefix} {downloadedBanner}
        </div>
      ) : null}

      {screenState === 'loading' ? <LearnLoadingSkeleton variant="table" /> : null}

      {screenState === 'error' ? <LearnErrorState onRetry={() => setScreenState('ready')} /> : null}

      {screenState !== 'loading' && screenState !== 'error' && records.length === 0 ? (
        <EmptyState
          title={learnMessages.invoices.emptyTitle}
          description={learnMessages.invoices.emptyDescription}
          action={
            <Button asChild>
              <Link href="/courses">{learnMessages.common.browseCourses}</Link>
            </Button>
          }
        />
      ) : null}

      {screenState !== 'loading' && screenState !== 'error' && records.length > 0 ? (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                <thead className="border-b bg-muted/40 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">{learnMessages.invoices.columns.invoiceNo}</th>
                    <th className="px-4 py-3">{learnMessages.invoices.columns.issuedAt}</th>
                    <th className="px-4 py-3">{learnMessages.invoices.columns.item}</th>
                    <th className="px-4 py-3">{learnMessages.invoices.columns.taxable}</th>
                    <th className="px-4 py-3">{learnMessages.invoices.columns.gst}</th>
                    <th className="px-4 py-3">{learnMessages.invoices.columns.total}</th>
                    <th className="px-4 py-3">{learnMessages.invoices.columns.gstin}</th>
                    <th className="px-4 py-3">{learnMessages.invoices.columns.download}</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {records.map(({ invoice, order, itemTitle, taxablePaise }) => {
                    const invoiceNo = formatInvoiceNumber(invoice.financial_year, invoice.number);
                    const signed = signedLinks[invoice.id];

                    return (
                      <tr key={invoice.id} className="hover:bg-muted/20">
                        <td className="px-4 py-3.5 font-mono text-xs font-semibold">{invoiceNo}</td>
                        <td className="px-4 py-3.5 text-xs text-muted-foreground">
                          {formatUtcDate(invoice.issued_at)}
                        </td>
                        <td className="px-4 py-3.5 font-medium">{itemTitle}</td>
                        <td className="px-4 py-3.5 tabular-nums">
                          {formatInrFromPaise(taxablePaise, { showDecimals: true })}
                        </td>
                        <td className="px-4 py-3.5 tabular-nums">
                          {formatInrFromPaise(order.gst_paise, { showDecimals: true })}
                        </td>
                        <td className="px-4 py-3.5 font-semibold tabular-nums">
                          {formatInrFromPaise(order.amount_paise, { showDecimals: true })}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs">
                          {invoice.buyer_gstin ?? (
                            <span className="font-sans text-muted-foreground">
                              {learnMessages.invoices.unregisteredGstin}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          {!signed ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => generateLink(invoice.id)}
                            >
                              {learnMessages.invoices.generateLink}
                            </Button>
                          ) : signed.expiresInSeconds === 0 ? (
                            <div className="flex items-center gap-2">
                              <Badge variant="destructive">
                                {learnMessages.invoices.linkExpired}
                              </Badge>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => generateLink(invoice.id)}
                              >
                                <RefreshIcon className="h-3.5 w-3.5" />
                                {learnMessages.invoices.refreshLink}
                              </Button>
                            </div>
                          ) : (
                            <div className="flex flex-wrap items-center gap-2">
                              <Button
                                type="button"
                                size="sm"
                                onClick={() => triggerDownload(invoiceNo, invoice.storage_path)}
                              >
                                <DownloadIcon className="h-3.5 w-3.5" />
                                {learnMessages.invoices.downloadPdf}
                              </Button>
                              <Badge variant="secondary" className="tabular-nums">
                                {learnMessages.invoices.expiresInPrefix} {signed.expiresInSeconds}s
                              </Badge>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
