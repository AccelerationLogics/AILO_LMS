'use client';

import * as React from 'react';
import Link from 'next/link';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@ca/ui';
import type { AdminRoutePath } from './contracts';
import { ShieldAlertIcon } from './icons';
import { panelMessages } from './messages';
import { usePanelStore } from './panel-context';
import { isRouteAllowedForRole } from './panel-store';

export interface RoleGuardProps {
  readonly route: AdminRoutePath;
  readonly children: React.ReactNode;
}

export function AccessDeniedView({ route }: { readonly route: AdminRoutePath }): React.JSX.Element {
  return (
    <Card className="border-destructive/40">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Badge variant="destructive">{panelMessages.accessDenied.badge}</Badge>
          <span className="text-xs text-muted-foreground">
            {panelMessages.accessDenied.requestedRouteLabel} <code>{route}</code>
          </span>
        </div>
        <CardTitle className="flex items-center gap-2 pt-2 text-xl">
          <ShieldAlertIcon className="h-5 w-5 text-destructive" />
          <span>{panelMessages.accessDenied.title}</span>
        </CardTitle>
        <CardDescription>{panelMessages.accessDenied.description}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-3">
        <Button asChild>
          <Link href="/">{panelMessages.accessDenied.returnHome}</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/evaluations">{panelMessages.accessDenied.goToEvaluations}</Link>
        </Button>
      </CardContent>
    </Card>
  );
}

export function RoleGuard({ route, children }: RoleGuardProps): React.JSX.Element {
  const { scope } = usePanelStore();
  if (!isRouteAllowedForRole(route, scope.role)) {
    return <AccessDeniedView route={route} />;
  }
  return <>{children}</>;
}
