"use client";

import { useEffect, useState } from "react";

type Theme = "light" | "dark" | "system";

const STORAGE_KEY = "atmiva.theme";

/** Applies the explicit choice, or removes the attribute so the OS decides. */
function apply(theme: Theme) {
  const root = document.documentElement;
  if (theme === "system") root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", theme);
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("system");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY) as Theme | null;
    if (stored === "light" || stored === "dark") setTheme(stored);
    setMounted(true);
  }, []);

  function choose(next: Theme) {
    setTheme(next);
    apply(next);
    try {
      if (next === "system") window.localStorage.removeItem(STORAGE_KEY);
      else window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* storage blocked — the choice still applies for this page view */
    }
  }

  // Cycle system -> dark -> light -> system, so the OS setting stays reachable.
  const next: Theme = theme === "system" ? "dark" : theme === "dark" ? "light" : "system";
  const label =
    theme === "system" ? "Theme: matching your system" : theme === "dark" ? "Theme: dark" : "Theme: light";

  return (
    <button
      type="button"
      onClick={() => choose(next)}
      aria-label={`${label}. Switch to ${next === "system" ? "system" : next} theme.`}
      title={label}
      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface text-ink-soft transition-colors hover:border-accent-deep hover:text-accent-deep"
    >
      {/* Sun / moon / auto glyphs, drawn rather than emoji. */}
      <svg viewBox="0 0 24 24" className="h-[1.05rem] w-[1.05rem]" fill="none" aria-hidden>
        {!mounted || theme === "system" ? (
          <>
            <circle cx="12" cy="12" r="7.5" stroke="currentColor" strokeWidth="1.6" />
            <path d="M12 4.5a7.5 7.5 0 0 0 0 15Z" fill="currentColor" />
          </>
        ) : theme === "dark" ? (
          <path
            d="M19 14.5A8 8 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5Z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        ) : (
          <>
            <circle cx="12" cy="12" r="4.2" stroke="currentColor" strokeWidth="1.6" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <line
                key={deg}
                x1="12"
                y1="2.6"
                x2="12"
                y2="5.2"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                transform={`rotate(${deg} 12 12)`}
              />
            ))}
          </>
        )}
      </svg>
    </button>
  );
}

/**
 * Runs before first paint so a dark-theme visitor never sees a cream flash.
 * Injected as a raw <script> from the root layout.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("${STORAGE_KEY}");if(t==="dark"||t==="light"){document.documentElement.setAttribute("data-theme",t);}}catch(e){}})();`;
