import { configureStore } from "@reduxjs/toolkit";
import { settingsReducer } from "./settingsSlice";
import { setupSettingsPersistence } from "./persist";

export const store = configureStore({
  reducer: {
    settings: settingsReducer
  }
});

setupSettingsPersistence(store);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

