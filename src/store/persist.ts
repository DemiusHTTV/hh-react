import type { Store } from "@reduxjs/toolkit";
import { type RootState } from "./store";
import { selectSettingsState } from "./settingsSlice";

const STORAGE_KEY = "reviewer_finder_settings_v1";

export type SettingsPersisted = ReturnType<typeof selectSettingsState>;

export function loadPersistedSettings(): SettingsPersisted | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return null;

    const maybe = parsed as Partial<SettingsPersisted>;
    return {
      login: typeof maybe.login === "string" ? maybe.login : "",
      repo: typeof maybe.repo === "string" ? maybe.repo : "",
      token: typeof maybe.token === "string" ? maybe.token : "",
      blacklistRaw:
        typeof maybe.blacklistRaw === "string" ? maybe.blacklistRaw : ""
    };
  } catch {
    return null;
  }
}

export function persistSettings(value: SettingsPersisted) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  } catch {
    // ignore
  }
}

export function setupSettingsPersistence(store: Store) {
  let last: SettingsPersisted | null = null;
  let timer: number | null = null;

  store.subscribe(() => {
    const state = store.getState() as RootState;
    const next = selectSettingsState(state);

    if (
      last &&
      last.login === next.login &&
      last.repo === next.repo &&
      last.token === next.token &&
      last.blacklistRaw === next.blacklistRaw
    ) {
      return;
    }

    last = next;

    if (timer) window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      persistSettings(next);
    }, 150);
  });
}
