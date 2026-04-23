/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter"', "ui-sans-serif", "system-ui", "-apple-system", "sans-serif"],
        display: ['"Inter"', "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        // Deep teal-ink scale — built around #003135 / #024950 / #AFDDE5
        ink: {
          50: "#eaf6f8",
          100: "#d4edf1",
          200: "#afdde5", // palette highlight
          300: "#89bcc5",
          400: "#5e929b",
          500: "#3f7078",
          600: "#1d4b52",
          700: "#0e3a40",
          800: "#08323a",
          900: "#024950", // palette: mid-deep
          950: "#003135", // palette: deepest
        },
        // Primary accent — rust / copper (#964734)
        sun: {
          50: "#fbeeea",
          100: "#f5d9d0",
          200: "#ebb2a1",
          300: "#dc8b73",
          400: "#c26648",
          500: "#964734", // palette: rust
          600: "#7c3a2b",
          700: "#632f24",
          800: "#4b251d",
          900: "#351b16",
        },
        // Secondary accent — bright teal (#0FA4AF)
        tea: {
          300: "#7fd0d7",
          400: "#3fb5c0",
          500: "#0fa4af", // palette: bright teal
          600: "#0b8690",
          700: "#0a6970",
        },
        // "Ice" — pale highlight (#AFDDE5) — for subtle accents & chip borders
        ice: {
          300: "#d8edf1",
          400: "#c4e4ea",
          500: "#afdde5",
          600: "#8ec3cc",
        },
        // Alert / over-budget — reuses the rust tone with a touch more saturation
        clay: {
          300: "#dc8b73",
          400: "#c26648",
          500: "#964734",
          600: "#7c3a2b",
        },
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(175, 221, 229, 0.05), 0 24px 48px -24px rgba(0,0,0,0.6)",
        "glow-sun": "0 10px 40px -12px rgba(150, 71, 52, 0.45)",
        "glow-tea": "0 10px 40px -12px rgba(15, 164, 175, 0.4)",
        "inner-hair": "inset 0 0 0 1px rgba(175, 221, 229, 0.06)",
      },
      backgroundImage: {
        "grid-faint":
          "linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)",
        "noise":
          "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='140' height='140'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.06 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")",
      },
      animation: {
        "spin-slow": "spin 14s linear infinite",
        shimmer: "shimmer 2.6s linear infinite",
        float: "float 6s ease-in-out infinite",
        "pulse-soft": "pulseSoft 3.2s ease-in-out infinite",
        "slide-up": "slideUp 0.4s ease-out",
        "fade-in": "fadeIn 0.5s ease-out",
      },
      keyframes: {
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        float: {
          "0%,100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-6px)" },
        },
        pulseSoft: {
          "0%,100%": { opacity: "0.65", transform: "scale(1)" },
          "50%": { opacity: "1", transform: "scale(1.06)" },
        },
        slideUp: {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
      },
    },
  },
  plugins: [],
};
