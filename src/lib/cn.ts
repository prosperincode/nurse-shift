import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// Teach tailwind-merge our custom font families (see global.css @theme) so they dedupe as font-family.
const twMerge = extendTailwindMerge({
  extend: {
    theme: { font: ['sans', 'sans-medium', 'sans-bold', 'display', 'display-bold'] },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
