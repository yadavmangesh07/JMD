/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        void: "#060608",
        obsidian: "#0B0C10",
        surface: "#11131A",
        elevated: "#181B25",
        ivory: "#F5F2EB",
        stone: "#9CA0AD",
        muted: "#656A78",
        gold: {
          DEFAULT: "#E2B96F",
          soft: "#EDD19A",
          deep: "#C8943E",
          dim: "rgba(226, 185, 111, 0.14)",
        },
        line: {
          DEFAULT: "rgba(255, 255, 255, 0.075)",
          strong: "rgba(255, 255, 255, 0.14)",
          gold: "rgba(226, 185, 111, 0.35)",
        },
      },
      fontFamily: {
        display: ['"Syne"', "sans-serif"],
        serif: ['"Instrument Serif"', "Georgia", "serif"],
        sans: ['"Plus Jakarta Sans"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "monospace"],
      },
      boxShadow: {
        studio: "0 20px 60px -20px rgba(0,0,0,0.75), inset 0 1px 0 rgba(255,255,255,0.05)",
        gold: "0 0 0 1px rgba(226,185,111,0.3), 0 12px 36px -12px rgba(226,185,111,0.28)",
      },
      backgroundImage: {
        "gold-gradient": "linear-gradient(135deg, #F0D59C 0%, #E2B96F 45%, #B8832E 100%)",
      },
      animation: {
        "drift-slow": "drift 18s ease-in-out infinite alternate",
        "drift-rev": "driftRev 22s ease-in-out infinite alternate",
        "spin-slow": "spin 48s linear infinite",
        "pulse-soft": "pulseSoft 4s ease-in-out infinite",
      },
      keyframes: {
        drift: {
          "0%": { transform: "translate3d(-3%, -2%, 0) scale(1)" },
          "100%": { transform: "translate3d(4%, 3%, 0) scale(1.08)" },
        },
        driftRev: {
          "0%": { transform: "translate3d(3%, 2%, 0) scale(1.05)" },
          "100%": { transform: "translate3d(-4%, -3%, 0) scale(0.98)" },
        },
        pulseSoft: {
          "0%, 100%": { opacity: "0.45" },
          "50%": { opacity: "0.9" },
        },
      },
    },
  },
  plugins: [],
};
