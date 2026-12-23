/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["selector", '[data-theme="dark"]'],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "var(--bg)",
        "bg-2": "var(--bg-2)",
        surface: "var(--surface)",
        fg: "var(--fg)",
        "fg-2": "var(--fg-2)",
        "fg-3": "var(--fg-3)",
        line: "var(--line)",
        "line-strong": "var(--line-strong)",
        accent: "var(--accent)",
        "accent-solid": "var(--accent-solid)",
        "accent-deep": "var(--accent-deep)",
        plate: "var(--plate)",
        "plate-2": "var(--plate-2)",
        "plate-fg": "var(--plate-fg)",
        "plate-muted": "var(--plate-muted)",
        "plate-line": "var(--plate-line)",
        slatebrand: "var(--slate)",
        // Semantic aliases used across existing components mapped cleanly onto the portfolio palette
        void: "var(--bg)",
        obsidian: "var(--surface)",
        elevated: "var(--bg-2)",
        ivory: "var(--fg)",
        stone: "var(--fg-2)",
        muted: "var(--fg-3)",
        gold: {
          DEFAULT: "var(--accent)",
          soft: "var(--accent)",
          deep: "var(--accent-deep)",
          dim: "color-mix(in srgb, var(--accent) 12%, transparent)",
        },
      },
      fontFamily: {
        display: ['"Big Shoulders Display"', '"Arial Narrow"', "Impact", "sans-serif"],
        serif: ['"Big Shoulders Display"', '"Arial Narrow"', "Impact", "sans-serif"],
        sans: ['"Manrope"', "system-ui", "-apple-system", "sans-serif"],
        mono: ['"IBM Plex Mono"', "ui-monospace", "Menlo", "Consolas", "monospace"],
      },
      animation: {
        "spin-slow": "spin 48s linear infinite",
      },
    },
  },
  plugins: [],
};
