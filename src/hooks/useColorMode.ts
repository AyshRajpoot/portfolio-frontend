import { useState } from "react";

export function useColorMode(scope: "portfolio" | "admin") {
  const key = "ayesha." + scope + ".mode";
  const [light, setLight] = useState(() => {
    try { return localStorage.getItem(key) === "light"; }
    catch { return false; }
  });
  function toggle() {
    setLight(!light);
    try { localStorage.setItem(key, light ? "dark" : "light"); }
    catch { /* Storage may be disabled in private browsing. */ }
  }
  return { light, toggle, label: "Switch " + scope + " to " + (light ? "dark" : "light") + " mode" };
}
