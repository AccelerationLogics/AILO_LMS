import type { Metadata } from 'next';
import '@ca/ui/styles/globals.css';
import { brandConfig, getBrandCssVariables } from '@ca/ui';
import { webMessages } from '../messages/en';

export const metadata: Metadata = {
  title: `${brandConfig.name} — ${webMessages.meta.titleSuffix}`,
  description: webMessages.meta.description,
};

export default function RootLayout({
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
