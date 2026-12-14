export interface BrandColorPalette {
  readonly background: string;
  readonly foreground: string;
  readonly card: string;
  readonly cardForeground: string;
  readonly popover: string;
  readonly popoverForeground: string;
  readonly primary: string;
  readonly primaryForeground: string;
  readonly secondary: string;
  readonly secondaryForeground: string;
  readonly muted: string;
  readonly mutedForeground: string;
  readonly accent: string;
  readonly accentForeground: string;
  readonly destructive: string;
  readonly destructiveForeground: string;
  readonly border: string;
  readonly input: string;
  readonly ring: string;
}

export interface BrandConfig {
  readonly name: string;
  readonly shortName: string;
  readonly tagline: string;
  readonly supportEmail: string;
  readonly logo: {
    readonly markText: string;
    readonly lightSrc?: string;
    readonly darkSrc?: string;
    readonly alt: string;
  };
  readonly fonts: {
    readonly sans: string;
    readonly heading: string;
    readonly mono: string;
  };
  readonly radius: string;
  readonly colors: {
    readonly light: BrandColorPalette;
    readonly dark: BrandColorPalette;
  };
}

/**
 * Single source of truth for institute branding (logo, colors, typography).
 * Changing values here updates both student (apps/web) and admin (apps/admin) themes.
 */
export const brandConfig: BrandConfig = {
  name: process.env.NEXT_PUBLIC_INSTITUTE_NAME ?? 'Apex CA Academy',
  shortName: process.env.NEXT_PUBLIC_INSTITUTE_SHORT_NAME ?? 'Apex CA',
  tagline: 'CA Foundation • Intermediate • Final',
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? 'support@example.edu.in',
  logo: {
    markText: 'CA',
    alt: process.env.NEXT_PUBLIC_INSTITUTE_NAME ?? 'Apex CA Academy',
  },
  fonts: {
    sans: 'var(--font-sans), ui-sans-serif, system-ui, sans-serif',
    heading: 'var(--font-heading), var(--font-sans), ui-sans-serif, system-ui, sans-serif',
    mono: 'var(--font-mono), ui-monospace, SFMono-Regular, monospace',
  },
  radius: '0.625rem',
  colors: {
    light: {
      background: '210 33% 99%',
      foreground: '222 47% 11%',
      card: '0 0% 100%',
      cardForeground: '222 47% 11%',
      popover: '0 0% 100%',
      popoverForeground: '222 47% 11%',
      primary: '221 72% 28%',
      primaryForeground: '210 40% 98%',
      secondary: '214 32% 94%',
      secondaryForeground: '222 47% 14%',
      muted: '214 28% 95%',
      mutedForeground: '215 16% 45%',
      accent: '38 92% 50%',
      accentForeground: '222 47% 11%',
      destructive: '0 72% 51%',
      destructiveForeground: '210 40% 98%',
      border: '214 25% 88%',
      input: '214 25% 88%',
      ring: '221 72% 28%',
    },
    dark: {
      background: '222 47% 7%',
      foreground: '210 40% 96%',
      card: '222 42% 10%',
      cardForeground: '210 40% 96%',
      popover: '222 42% 10%',
      popoverForeground: '210 40% 96%',
      primary: '217 91% 60%',
      primaryForeground: '222 47% 11%',
      secondary: '217 33% 17%',
      secondaryForeground: '210 40% 96%',
      muted: '217 33% 17%',
      mutedForeground: '215 20% 65%',
      accent: '38 92% 50%',
      accentForeground: '222 47% 11%',
      destructive: '0 63% 45%',
      destructiveForeground: '210 40% 98%',
      border: '217 28% 20%',
      input: '217 28% 20%',
      ring: '217 91% 60%',
    },
  },
};

const PALETTE_TO_CSS_VAR: Record<keyof BrandColorPalette, string> = {
  background: '--background',
  foreground: '--foreground',
  card: '--card',
  cardForeground: '--card-foreground',
  popover: '--popover',
  popoverForeground: '--popover-foreground',
  primary: '--primary',
  primaryForeground: '--primary-foreground',
  secondary: '--secondary',
  secondaryForeground: '--secondary-foreground',
  muted: '--muted',
  mutedForeground: '--muted-foreground',
  accent: '--accent',
  accentForeground: '--accent-foreground',
  destructive: '--destructive',
  destructiveForeground: '--destructive-foreground',
  border: '--border',
  input: '--input',
  ring: '--ring',
};

/**
 * Generates CSS custom properties for the configured brand theme.
 */
export function getBrandCssVariables(
  config: BrandConfig = brandConfig,
  mode: 'light' | 'dark' = 'light',
): Record<string, string> {
  const palette = config.colors[mode];
  const entries = (Object.keys(PALETTE_TO_CSS_VAR) as Array<keyof BrandColorPalette>).map((key) => [
    PALETTE_TO_CSS_VAR[key],
    palette[key],
  ]);

  return {
    ...Object.fromEntries(entries),
    '--radius': config.radius,
  };
}
