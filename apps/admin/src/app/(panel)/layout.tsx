import { AdminShellFrame } from '../admin-shell-frame';

export default function AdminPanelLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>): React.JSX.Element {
  return <AdminShellFrame role="admin">{children}</AdminShellFrame>;
}
