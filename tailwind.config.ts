import type { Config } from "tailwindcss";

/**
 * Atmiva design tokens.
 *
 * Every colour is a CSS custom property defined in src/app/globals.css as
 * space-separated RGB channels, so Tailwind's `/opacity` modifiers keep working
 * (e.g. `bg-accent/10`) and a single `data-theme` swap re-themes the whole site.
 */
const withAlpha = (name: string) => `rgb(var(${name}) / <alpha-value>)`;

const config: Config = {
  darkMode: ["selector", '[data-theme="dark"]'],
  content: ["./src/**/*.{ts,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        bg: withAlpha("--c-bg"),
        "bg-alt": withAlpha("--c-bg-alt"),
        surface: withAlpha("--c-surface"),
        ink: withAlpha("--c-ink"),
        "ink-soft": withAlpha("--c-ink-soft"),
        accent: withAlpha("--c-accent"),
        "accent-deep": withAlpha("--c-accent-deep"),
        "accent-soft": withAlpha("--c-accent-soft"),
        line: withAlpha("--c-line"),
        "line-strong": withAlpha("--c-line-strong"),
        "on-accent": withAlpha("--c-on-accent"),
        "on-accent-soft": withAlpha("--c-on-accent-soft"),
      },
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "Cambria", "serif"],
        body: ["var(--font-body)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      fontSize: {
        "display-xl": ["clamp(2.65rem, 9vw, 5.25rem)", { lineHeight: "0.95", letterSpacing: "-0.03em" }],
        "display-lg": ["clamp(2.1rem, 6vw, 3.5rem)", { lineHeight: "1.02", letterSpacing: "-0.025em" }],
        "display-md": ["clamp(1.65rem, 4.2vw, 2.4rem)", { lineHeight: "1.1", letterSpacing: "-0.02em" }],
      },
      borderRadius: {
        tag: "0.375rem 0.375rem 1.5rem 1.5rem",
      },
      boxShadow: {
        tag: "0 1px 0 rgb(var(--c-line)), 0 18px 40px -28px rgb(var(--c-shadow) / 0.55)",
        lift: "0 24px 60px -34px rgb(var(--c-shadow) / 0.6)",
      },
      keyframes: {
        "mist-drift": {
          "0%, 100%": { transform: "translate3d(0,0,0) scale(1)", opacity: "0.75" },
          "50%": { transform: "translate3d(0,-2%,0) scale(1.06)", opacity: "1" },
        },
        "ember-pulse": {
          "0%, 100%": { opacity: "0.55" },
          "50%": { opacity: "1" },
        },
        "fade-up": {
          from: { opacity: "0", transform: "translateY(10px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "mist-drift": "mist-drift 9s ease-in-out infinite",
        "ember-pulse": "ember-pulse 4.5s ease-in-out infinite",
        "fade-up": "fade-up 0.5s ease-out both",
      },
    },
  },
  plugins: [],
};

export default config;
