import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#8B1A4A',
          dark: '#6B1038',
          light: '#A93168',
        },
        accent: {
          DEFAULT: '#E91E7B',
          light: '#FFD6E8',
          pale: '#FFF0F5',
        },
        textDark: '#2D2D2D',
        textMuted: '#6B7280',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        heading: ['Poppins', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 2px 12px rgba(139, 26, 74, 0.06)',
        'card-hover': '0 8px 24px rgba(139, 26, 74, 0.12)',
      },
    },
  },
  plugins: [],
};

export default config;
