"use client";

import { useEffect, useState } from "react";

export default function ThemeToggle() {
  const [theme, setTheme] = useState<string>("light");

  useEffect(() => {
    const current = document.documentElement.getAttribute("data-theme") || "light";
    setTheme(current);
  }, []);

  const toggleTheme = (newTheme: string) => {
    setTheme(newTheme);
    document.documentElement.setAttribute("data-theme", newTheme);
    localStorage.setItem("cscc_theme", newTheme);
  };

  return (
    <div className="flex items-center gap-1 bg-surface-subtle border border-border rounded-lg p-1 text-xs">
      <button
        onClick={() => toggleTheme("light")}
        className={`px-2.5 py-1 rounded-md font-medium transition-all ${
          theme === "light" ? "bg-accent-dark text-white shadow-sm" : "text-muted hover:text-foreground"
        }`}
        aria-label="Light mode"
      >
        Light
      </button>
      <button
        onClick={() => toggleTheme("dark")}
        className={`px-2.5 py-1 rounded-md font-medium transition-all ${
          theme === "dark" ? "bg-accent text-zinc-900 shadow-sm font-bold" : "text-muted hover:text-foreground"
        }`}
        aria-label="Dark mode"
      >
        Dark
      </button>
    </div>
  );
}
