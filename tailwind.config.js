import colors from 'tailwindcss/colors'
import plugin from 'tailwindcss/plugin'

// Dark mode swaps the values behind these shades, so components keep one set of classes.
// Backgrounds, text and borders are mapped separately: `bg-red-600 text-white` buttons stay as they are.
// Each entry is [shade used in the class]: shade or RGB shown in the dark theme.
const TINTS = ['red', 'green', 'blue', 'yellow', 'orange', 'purple', 'indigo']
const TINT_DARK = {
  bg: { 50: 950, 100: 900, 200: 800 },
  text: { 500: 400, 600: 400, 700: 300, 800: 200, 900: 100 },
  border: { 200: 800, 300: 700 },
}
const GRAY_DARK = {
  bg: { 50: '33 37 44', 100: '42 47 56', 200: '55 61 72', 300: '70 77 90' },
  text: { 400: '146 153 166', 500: '163 170 183', 600: '182 188 199', 700: '205 210 218', 800: '224 227 232', 900: '240 242 245' },
  border: { 200: '50 56 66', 300: '75 82 95' },
}

const rgb = (hex) => hex.match(/[0-9a-f]{2}/gi).map((h) => parseInt(h, 16)).join(' ')

const light = { '--page-top': rgb(colors.gray[50]), '--page': '255 255 255', '--surface': '255 255 255' }
const dark = { '--page-top': '15 17 21', '--page': '15 17 21', '--surface': '26 29 35' }
const theme = { bg: {}, text: {}, border: {} }

for (const use of Object.keys(theme)) {
  for (const hue of ['gray', ...TINTS]) {
    theme[use][hue] = {}
    for (const [shade, to] of Object.entries(hue === 'gray' ? GRAY_DARK[use] : TINT_DARK[use])) {
      const name = `--${use}-${hue}-${shade}`
      light[name] = rgb(colors[hue][shade])
      dark[name] = hue === 'gray' ? to : rgb(colors[hue][to])
      theme[use][hue][shade] = `rgb(var(${name}) / <alpha-value>)`
    }
  }
}

/** @type {import('tailwindcss').Config} */
export default {
  // Hover styles only where there is a real pointer, so nothing stays lit after a tap.
  future: { hoverOnlyWhenSupported: true },
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        surface: 'rgb(var(--surface) / <alpha-value>)',
        page: { DEFAULT: 'rgb(var(--page) / <alpha-value>)', top: 'rgb(var(--page-top) / <alpha-value>)' },
      },
      backgroundColor: theme.bg,
      textColor: theme.text,
      borderColor: { ...theme.border, DEFAULT: 'rgb(var(--border-gray-200))' },
    },
  },
  plugins: [plugin(({ addBase }) => addBase({ ':root': light, ":root[data-theme='dark']": dark }))],
}
