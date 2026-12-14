import type { Metadata } from 'next';
import '@ca/ui/styles/globals.css';
import { brandConfig, getBrandCssVariables } from '@ca/ui';
import { adminMessages } from '../messages/en';

export const metadata: Metadata = {
  title: `${brandConfig.name} — ${adminMessages.meta.titleSuffix}`,
  description: adminMessages.meta.description,
};

export default function AdminRootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>): React.JSX.Element {
  const themeVars = getBrandCssVariables(brandConfig, 'light') as React.CSSProperties;

  return (
    <html lang="en" style={themeVars}>
      <body className="min-h-screen bg-background text-foreground">{children}</body>
    </html>
  );
}
