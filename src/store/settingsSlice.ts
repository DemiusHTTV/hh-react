import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { loadPersistedSettings } from "./persist";
import type { RootState } from "./store";

export type SettingsState = {
  login: string;
  repo: string;
  token: string;
  blacklistRaw: string;
};

const persisted = typeof window !== "undefined" ? loadPersistedSettings() : null;

const initialState: SettingsState = {
  login: persisted?.login ?? "",
  repo: persisted?.repo ?? "",
  token: persisted?.token ?? "",
  blacklistRaw: persisted?.blacklistRaw ?? ""
};

const slice = createSlice({
  name: "settings",
  initialState,
  reducers: {
    setLogin(state, action: PayloadAction<string>) {
      state.login = action.payload;
    },
    setRepo(state, action: PayloadAction<string>) {
      state.repo = action.payload;
    },
    setToken(state, action: PayloadAction<string>) {
      state.token = action.payload;
    },
    setBlacklistRaw(state, action: PayloadAction<string>) {
      state.blacklistRaw = action.payload;
    }
  }
});

export const settingsReducer = slice.reducer;
export const settingsActions = slice.actions;

export const selectSettingsState = (state: RootState) => state.settings;
export const selectLogin = (state: RootState) => state.settings.login;
export const selectRepo = (state: RootState) => state.settings.repo;
export const selectToken = (state: RootState) => state.settings.token;
export const selectBlacklistRaw = (state: RootState) => state.settings.blacklistRaw;

function parseBlacklist(raw: string): string[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];

  if (trimmed.startsWith("[")) {
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      if (Array.isArray(parsed)) {
        return parsed.map((v) => String(v).trim()).filter(Boolean);
      }
    } catch {
      // fall back to comma split
    }
  }

  return trimmed
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
}

export const selectBlacklist = (state: RootState) =>
  parseBlacklist(state.settings.blacklistRaw);
