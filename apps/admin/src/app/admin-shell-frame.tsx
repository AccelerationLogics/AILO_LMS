'use client';

import * as React from 'react';
import { usePathname } from 'next/navigation';
import { Badge, SidebarShell } from '@ca/ui';
import { getPanelNavItems, type PanelRole } from '../lib/navigation';
import { adminMessages } from '../messages/en';

export interface AdminShellFrameProps {
  readonly role?: PanelRole;
  readonly children: React.ReactNode;
}

export function AdminShellFrame({
  role = 'admin',
  children,
}: AdminShellFrameProps): React.JSX.Element {
  const pathname = usePathname() || '/';
  const navItems = React.useMemo(() => getPanelNavItems(role), [role]);

  return (
    <SidebarShell
      title={adminMessages.panel.title}
      navItems={navItems}
      currentPath={pathname}
      menuLabel={adminMessages.nav.openMenu}
      closeMenuLabel={adminMessages.nav.closeMenu}
      navAriaLabel={adminMessages.nav.ariaLabel}
      headerActions={
        <Badge variant="secondary">
          {role === 'admin' ? adminMessages.roles.admin : adminMessages.roles.faculty}
        </Badge>
      }
      sidebarFooter={
        <p className="text-xs text-muted-foreground">{adminMessages.roles.footerNote}</p>
      }
    >
      {children}
    </SidebarShell>
  );
}
