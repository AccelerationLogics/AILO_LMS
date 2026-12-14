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
import { evaluateDeviceStatus } from './access-gating';
import { SmartphoneIcon } from './icons';
import { learnMessages } from './messages';
import {
  CURRENT_DEVICE_FINGERPRINT,
  MOCK_DEVICES,
  MOCK_STUDENT_PROFILE,
  formatUtcDate,
} from './mock-data';
import {
  LearnErrorState,
  LearnLoadingSkeleton,
  ScreenStateToolbar,
  type PreviewableStateKey,
} from './state-controls';

type ProfileState = Extract<PreviewableStateKey, 'ready' | 'loading' | 'empty' | 'error'>;

const PROFILE_STATES: readonly ProfileState[] = ['ready', 'loading', 'empty', 'error'];

/**
 * Student profile editor holding minimal PII (name, verified phone, email) and device/billing shortcuts.
 */
export function ProfileView(): React.JSX.Element {
  const [screenState, setScreenState] = React.useState<ProfileState>('ready');
  const [name, setName] = React.useState(MOCK_STUDENT_PROFILE.name);
  const [email, setEmail] = React.useState(MOCK_STUDENT_PROFILE.email ?? '');
  const [savedNotice, setSavedNotice] = React.useState<string | null>(null);
  const [validationError, setValidationError] = React.useState<string | null>(null);

  const deviceStatus = evaluateDeviceStatus(MOCK_DEVICES, CURRENT_DEVICE_FINGERPRINT);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    setSavedNotice(null);
    setValidationError(null);
    if (!name.trim()) {
      setValidationError(learnMessages.profile.validationNameRequired);
      return;
    }
    setSavedNotice(learnMessages.profile.savedSuccess);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <h2 className="font-heading text-2xl font-bold tracking-tight">
            {learnMessages.profile.heading}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{learnMessages.profile.subheading}</p>
        </div>
        <ScreenStateToolbar
          currentState={screenState}
          options={PROFILE_STATES}
          onChange={setScreenState}
        />
      </div>

      {screenState === 'loading' ? <LearnLoadingSkeleton variant="detail" /> : null}

      {screenState === 'error' ? <LearnErrorState onRetry={() => setScreenState('ready')} /> : null}

      {screenState === 'empty' ? (
        <EmptyState
          title={learnMessages.profile.emptyTitle}
          description={learnMessages.profile.emptyDescription}
          action={
            <Button asChild>
              <Link href="/login">{learnMessages.shell.signIn}</Link>
            </Button>
          }
        />
      ) : null}

      {screenState === 'ready' ? (
        <div className="grid gap-6 lg:grid-cols-3">
          <form onSubmit={handleSubmit} className="lg:col-span-2">
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="text-base">{name || MOCK_STUDENT_PROFILE.name}</CardTitle>
                  <Badge variant="secondary" className="uppercase">
                    {MOCK_STUDENT_PROFILE.role}
                  </Badge>
                </div>
                <CardDescription>
                  {learnMessages.profile.memberSinceLabel}:{' '}
                  {formatUtcDate(MOCK_STUDENT_PROFILE.created_at)}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="profile-full-name" className="text-xs font-medium">
                    {learnMessages.profile.nameLabel}
                  </label>
                  <input
                    id="profile-full-name"
                    type="text"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="profile-phone" className="text-xs font-medium">
                    {learnMessages.profile.phoneLabel}
                  </label>
                  <input
                    id="profile-phone"
                    type="tel"
                    readOnly
                    value={MOCK_STUDENT_PROFILE.phone ?? ''}
                    className="h-10 w-full cursor-not-allowed rounded-md border border-input bg-muted px-3 text-sm text-muted-foreground"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="profile-email" className="text-xs font-medium">
                    {learnMessages.profile.emailLabel}
                  </label>
                  <input
                    id="profile-email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                </div>

                {validationError ? (
                  <p className="text-xs font-medium text-destructive" role="alert">
                    {validationError}
                  </p>
                ) : null}

                {savedNotice ? (
                  <p className="text-xs font-medium text-primary" role="status">
                    {savedNotice}
                  </p>
                ) : null}
              </CardContent>
              <CardFooter>
                <Button type="submit">{learnMessages.profile.saveProfile}</Button>
              </CardFooter>
            </Card>
          </form>

          <aside className="space-y-3">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{learnMessages.profile.quickLinksTitle}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                <Button asChild variant="outline" className="w-full justify-between">
                  <Link href="/devices">
                    <span className="flex items-center gap-2">
                      <SmartphoneIcon className="h-4 w-4" />
                      {learnMessages.common.manageDevices}
                    </span>
                    <Badge variant="secondary">
                      {deviceStatus.activeCount}/{deviceStatus.maxDevices}
                    </Badge>
                  </Link>
                </Button>
                <Button asChild variant="outline" className="w-full justify-start">
                  <Link href="/my-courses">{learnMessages.shell.navItems.myCourses}</Link>
                </Button>
                <Button asChild variant="outline" className="w-full justify-start">
                  <Link href="/invoices">{learnMessages.common.viewInvoices}</Link>
                </Button>
              </CardContent>
            </Card>
          </aside>
        </div>
      ) : null}
    </div>
  );
}
