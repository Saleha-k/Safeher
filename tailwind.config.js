export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: { extend: {
    colors: { cream: '#F8F4E9', plum: '#502D55', mauve: '#935073', peach: '#F6DBC0', sage: '#8FA98B' },
    fontFamily: { display: ['"Playfair Display"', 'Georgia', 'serif'], sans: ['Nunito', 'system-ui', 'sans-serif'], ui: ['Poppins', 'system-ui', 'sans-serif'] },
    borderRadius: { card: '18px', pill: '26px' },
    boxShadow: { card: '0 5px 8px rgba(80,45,85,.07)', btn: '0 5px 5px rgba(80,45,85,.12)', sos: '0 10px 30px rgba(80,45,85,.35)' },
  } },
  future: { hoverOnlyWhenSupported: true },
  plugins: [],
}
