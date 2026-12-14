import { describe, expect, it } from 'vitest';
import { brandConfig, buttonVariants, cn, getBrandCssVariables } from '../index';

describe('@ca/ui theme and utilities', () => {
  it('merges conflicting tailwind classes predictably', () => {
    expect(cn('px-2 py-1', 'px-4')).toBe('py-1 px-4');
  });

  it('exposes complete brand CSS variables for light and dark themes', () => {
    const lightVars = getBrandCssVariables(brandConfig, 'light');
    const darkVars = getBrandCssVariables(brandConfig, 'dark');

    expect(lightVars['--primary']).toBe(brandConfig.colors.light.primary);
    expect(lightVars['--radius']).toBe(brandConfig.radius);
    expect(darkVars['--background']).toBe(brandConfig.colors.dark.background);
  });

  it('generates button variants without throwing', () => {
    expect(buttonVariants({ variant: 'default', size: 'lg' })).toContain('bg-primary');
  });
});
