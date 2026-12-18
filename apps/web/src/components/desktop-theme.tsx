"use client";

import { useEffect } from "react";

export function DesktopTheme(): null {
  useEffect(() => {
    const applyTheme = () => {
      const current = localStorage.getItem("anvil-theme");
      document.documentElement.dataset.anvilTheme =
        current === "dark" || current === "light" ? current : "system";
    };
    applyTheme();
    window.addEventListener("anvil:theme", applyTheme);
    window.addEventListener("storage", applyTheme);
    return () => {
      window.removeEventListener("anvil:theme", applyTheme);
      window.removeEventListener("storage", applyTheme);
    };
  }, []);
  return null;
}
