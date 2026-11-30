import React from "react";
import ReactDOM from "react-dom/client";
import { startOfWeek } from "date-fns";
import { getCurrentWindow } from "@tauri-apps/api/window";
import App from "./App";
import { QuickWindow } from "./components/quick/QuickWindow";
import "./index.css";
import { applyTheme, useThemeStore } from "./store/themeStore";
import { useGeneralStore } from "./store/generalStore";
import { useTaskStore } from "./store/taskStore";

// Apply saved theme + accent before first render to avoid flash
const { theme, accent } = useThemeStore.getState();
applyTheme(theme, accent);

// Sync generalStore settings to taskStore after persist hydration
const { weekStartsOn, defaultView } = useGeneralStore.getState();
useTaskStore.setState({
  currentView: defaultView,
  currentWeekStart: startOfWeek(new Date(), { weekStartsOn }),
});

// Keep accent in sync with system preference changes
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
  const { theme, accent } = useThemeStore.getState();
  applyTheme(theme, accent);
});

// The same bundle runs in the global quick-add window (⌥Space), which shows only the box.
// @ts-expect-error Tauri injects this global in the webview
const isQuick = Boolean(window.__TAURI_INTERNALS__) && getCurrentWindow().label === "quick";
if (isQuick) document.documentElement.classList.add("cx-quick-window");

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    {isQuick ? <QuickWindow /> : <App />}
  </React.StrictMode>,
);
