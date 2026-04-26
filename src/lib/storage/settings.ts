// Settings stored in localStorage

const SETTINGS_KEY = "english-trainer-settings";

export interface AppSettings {
  ttsSpeed?: number; // 0.5 - 2.0
  dailyGoal?: number; // number of items per day
  theme?: "light" | "dark" | "system";
}

const DEFAULT_SETTINGS: AppSettings = {
  ttsSpeed: 1.0,
  dailyGoal: 10,
  theme: "light",
};

export function getSettings(): AppSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;

  try {
    const stored = localStorage.getItem(SETTINGS_KEY);
    if (!stored) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(stored) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: Partial<AppSettings>): void {
  if (typeof window === "undefined") return;

  try {
    const current = getSettings();
    const updated = { ...current, ...settings };
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(updated));
  } catch (e) {
    console.error("Failed to save settings:", e);
  }
}

export function clearSettings(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(SETTINGS_KEY);
}