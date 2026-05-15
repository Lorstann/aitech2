/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        primary: {
          50:  '#eef2ff',
          100: '#e0e7ff',
          200: '#c7d2fe',
          300: '#a5b4fc',
          400: '#818cf8',
          500: '#6366f1',
          600: '#4f46e5',
          700: '#4338ca',
          800: '#3730a3',
          900: '#312e81',
        },
        accent: {
          50:  '#fdf4ff',
          100: '#fae8ff',
          200: '#f5d0fe',
          400: '#e879f9',
          500: '#d946ef',
          600: '#c026d3',
          700: '#a21caf',
        },
        success: {
          50:  '#ecfdf5',
          100: '#d1fae5',
          500: '#10b981',
          600: '#059669',
          700: '#047857',
        },
        warning: {
          50:  '#fffbeb',
          100: '#fef3c7',
          500: '#f59e0b',
          600: '#d97706',
        },
        danger: {
          50:  '#fff1f2',
          100: '#ffe4e6',
          500: '#f43f5e',
          600: '#e11d48',
          700: '#be123c',
        },
      },
      backgroundImage: {
        'gradient-brand': 'linear-gradient(135deg, #4338ca 0%, #7c3aed 50%, #c026d3 100%)',
        'gradient-brand-subtle': 'linear-gradient(135deg, #eef2ff 0%, #fae8ff 100%)',
        'gradient-card': 'linear-gradient(135deg, #ffffff 0%, #f8f7ff 100%)',
        'mesh-bg': `radial-gradient(at 20% 10%, hsla(252,100%,95%,0.6) 0px, transparent 60%),
                    radial-gradient(at 80% 0%,  hsla(289,100%,95%,0.5) 0px, transparent 50%),
                    radial-gradient(at 0%  80%,  hsla(220,100%,96%,0.5) 0px, transparent 50%)`,
      },
      boxShadow: {
        card:    '0 1px 3px 0 rgb(0 0 0 / 0.06), 0 1px 2px -1px rgb(0 0 0 / 0.06)',
        'card-md': '0 4px 6px -1px rgb(0 0 0 / 0.07), 0 2px 4px -2px rgb(0 0 0 / 0.07)',
        'card-colored': '0 4px 14px 0 rgb(79 70 229 / 0.12)',
        glow: '0 0 20px rgb(99 102 241 / 0.25)',
      },
    },
  },
  plugins: [],
}
