"use client";

import { useEffect, useState } from "react";

const next: Record<string, string> = { system: "light", light: "dark", dark: "system" };
const icon: Record<string, React.ReactNode> = {
  system: <svg key="system" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" /></svg>,
  light: <svg key="light" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19" /></svg>,
  dark: <svg key="dark" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z" /></svg>,
};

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
