/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eef8ff',
          100: '#d9eeff',
          200: '#bce0ff',
          300: '#8ecdff',
          400: '#59b0ff',
          500: '#3894ff',
          600: '#2075f5',
          700: '#1a5fe3',
          800: '#1c4dba',
          900: '#1d4392',
          950: '#172a55',
        },
        secondary: {
          50: '#f3f7fc',
          100: '#e6eef8',
          200: '#c7dcf0',
          300: '#96bfe4',
          400: '#5f9ed5',
          500: '#3d7fc1',
          600: '#2c67a4',
          700: '#255086',
          800: '#234570',
          900: '#213b5e',
          950: '#16253d',
        },
        accent: {
          50: '#f4f6fa',
          100: '#e8edf3',
          200: '#cbd7e7',
          300: '#9db4d1',
          400: '#6990b9',
          500: '#4a75a3',
          600: '#3a5e88',
          700: '#314c6f',
          800: '#2c425d',
          900: '#283950',
          950: '#1a2435',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui'],
        heading: ['Poppins', 'ui-sans-serif', 'system-ui'],
      },
    },
  },
  plugins: [],
} 