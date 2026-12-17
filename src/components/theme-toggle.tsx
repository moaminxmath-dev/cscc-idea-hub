"use client";

import { useEffect, useState } from "react";

const next: Record<string, string> = { system: "light", light: "dark", dark: "system" };
const icon: Record<string, string> = { system: "◐", light: "☀", dark: "☾" };

export default function ThemeToggle() {
  const [mode, setMode] = useState<string | null>(null);

  useEffect(() => {
    setMode(localStorage.getItem("cscc_theme") || "system");
  }, []);

  useEffect(() => {
    if (!mode) return;
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const dark = mode === "dark" || (mode === "system" && query.matches);
      document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
    };
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, [mode]);

  const current = mode || "system";

  return (
    <button
      type="button"
      className="btn btn-secondary w-11 !px-0"
      aria-label={`Theme: ${current}. Change theme`}
      onClick={() => {
        localStorage.setItem("cscc_theme", next[current]);
        setMode(next[current]);
      }}
    >
      {icon[current]}
    </button>
  );
}
