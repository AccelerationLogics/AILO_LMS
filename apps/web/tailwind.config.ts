import type { Config } from 'tailwindcss';
import { brandTailwindPreset } from '@ca/ui/tailwind-preset';

const config: Config = {
  presets: [brandTailwindPreset as Config],
  content: ['./src/**/*.{ts,tsx}', '../../packages/ui/src/**/*.{ts,tsx}'],
};

export default config;
