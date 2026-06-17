/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        purple: { DEFAULT: '#8b5cf6', dark: '#6d28d9', light: '#a78bfa' },
        electric: '#06b6d4',
        bg: { main: '#0a0a0f', card: '#13131a', card2: '#1a1a26' },
      },
      fontFamily: { sans: ['Inter', 'sans-serif'] },
      animation: {
        'float': 'float 6s ease-in-out infinite',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'scan': 'scan 2s linear infinite',
        'vbar': 'vbar 1s ease-in-out infinite alternate',
      },
      keyframes: {
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-20px)' } },
        scan: { 'from': { top: '0%' }, 'to': { top: '100%' } },
        vbar: { 'from': { height: '8px' }, 'to': { height: '40px' } },
      }
    }
  },
  plugins: []
}
