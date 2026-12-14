import { LearnShellFrame } from '../../components/learn/learn-shell-frame';

export default function LearnLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>): React.JSX.Element {
  return <LearnShellFrame>{children}</LearnShellFrame>;
}
