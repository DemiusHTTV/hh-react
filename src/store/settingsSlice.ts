import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { loadPersistedSettings } from "./persist";
import type { RootState } from "./store";

export type SettingsState = {
  login: string;
  repo: string;
  blacklistRaw: string;
};

const persisted = typeof window !== "undefined" ? loadPersistedSettings() : null;

const initialState: SettingsState = {
  login: persisted?.login ?? "",
  repo: persisted?.repo ?? "",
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
export const selectBlacklistRaw = (state: RootState) => state.settings.blacklistRaw;
export const selectBlacklist = (state: RootState) =>
  state.settings.blacklistRaw
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);

