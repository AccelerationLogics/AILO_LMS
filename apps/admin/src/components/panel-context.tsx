'use client';

import * as React from 'react';
import { Badge, Button } from '@ca/ui';
import type { RoleScopeContext } from './contracts';
import { panelMessages } from './messages';
import { createInitialPanelState, getRoleScope, type PanelStoreState } from './panel-store';

export interface PanelContextValue {
  readonly state: PanelStoreState;
  readonly role: 'admin' | 'faculty';
  readonly setRole: (role: 'admin' | 'faculty') => void;
  readonly selectedFacultyId: string;
  readonly setSelectedFacultyId: (facultyId: string) => void;
  readonly scope: RoleScopeContext;
  readonly updateState: (updater: (prev: PanelStoreState) => PanelStoreState) => void;
  readonly resetStore: () => void;
}

const PanelContext = React.createContext<PanelContextValue | null>(null);

export function PanelProvider({
  children,
}: {
  readonly children: React.ReactNode;
}): React.JSX.Element {
  const [state, setState] = React.useState<PanelStoreState>(() => createInitialPanelState());
  const facultyProfiles = React.useMemo(
    () => state.profiles.filter((p) => p.role === 'faculty'),
    [state.profiles],
  );
  const [role, setRole] = React.useState<'admin' | 'faculty'>('admin');
  const [selectedFacultyId, setSelectedFacultyId] = React.useState<string>(
    () => facultyProfiles[0]?.id ?? '',
  );

  const scope = React.useMemo(
    () => getRoleScope(state, role, selectedFacultyId),
    [state, role, selectedFacultyId],
  );

  const assignedBatchTitles = React.useMemo(() => {
    const allowed = new Set(scope.assignedBatchIds);
    return state.batches.filter((b) => allowed.has(b.id)).map((b) => b.title);
  }, [state.batches, scope.assignedBatchIds]);

  const updateState = React.useCallback((updater: (prev: PanelStoreState) => PanelStoreState) => {
    setState((prev) => updater(prev));
  }, []);

  const resetStore = React.useCallback(() => {
    setState(createInitialPanelState());
  }, []);

  const value = React.useMemo<PanelContextValue>(
    () => ({
      state,
      role,
      setRole,
      selectedFacultyId,
      setSelectedFacultyId,
      scope,
      updateState,
      resetStore,
    }),
    [state, role, selectedFacultyId, scope, updateState, resetStore],
  );

  return (
    <PanelContext.Provider value={value}>
      <div className="space-y-6">
        <section
          aria-label={panelMessages.common.activeContextLabel}
          className="rounded-lg border bg-card p-3 shadow-sm sm:p-4"
        >
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={role === 'admin' ? 'default' : 'accent'}>
                {role === 'admin'
                  ? panelMessages.common.adminRole
                  : panelMessages.common.facultyRole}
              </Badge>
              <Badge variant="outline">{panelMessages.common.waveOneMockBadge}</Badge>
              <span className="text-sm font-medium text-foreground">{scope.actorName}</span>
              <span className="text-xs text-muted-foreground">
                {role === 'admin'
                  ? panelMessages.common.allBatchesScope
                  : `${panelMessages.common.assignedBatchesPrefix} ${
                      assignedBatchTitles.length > 0
                        ? assignedBatchTitles.join(', ')
                        : panelMessages.common.noAssignedBatches
                    }`}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                className="inline-flex rounded-md border bg-background p-0.5"
                role="group"
                aria-label={panelMessages.common.activeContextLabel}
              >
                <Button
                  size="sm"
                  variant={role === 'admin' ? 'default' : 'ghost'}
                  onClick={() => setRole('admin')}
                >
                  {panelMessages.common.adminRole}
                </Button>
                <Button
                  size="sm"
                  variant={role === 'faculty' ? 'default' : 'ghost'}
                  onClick={() => setRole('faculty')}
                >
                  {panelMessages.common.facultyRole}
                </Button>
              </div>

              {role === 'faculty' && facultyProfiles.length > 0 ? (
                <label className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="sr-only">{panelMessages.common.facultyProfileLabel}</span>
                  <select
                    aria-label={panelMessages.common.facultyProfileLabel}
                    value={scope.actorId}
                    onChange={(event) => setSelectedFacultyId(event.target.value)}
                    className="h-9 rounded-md border border-input bg-background px-2.5 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {facultyProfiles.map((fac) => (
                      <option key={fac.id} value={fac.id}>
                        {fac.name}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}

              <Button size="sm" variant="outline" onClick={resetStore}>
                {panelMessages.common.resetDemoStore}
              </Button>
            </div>
          </div>

          {role === 'faculty' ? (
            <p className="mt-2 border-t pt-2 text-xs text-muted-foreground">
              {panelMessages.common.facultyScopeNotice}
            </p>
          ) : null}
        </section>

        {children}
      </div>
    </PanelContext.Provider>
  );
}

export function usePanelStore(): PanelContextValue {
  const ctx = React.useContext(PanelContext);
  if (!ctx) {
    throw new Error('usePanelStore must be used inside PanelProvider.');
  }
  return ctx;
}
