import { configureStore } from "@reduxjs/toolkit";
import { githubApi } from "./githubApi";
import { settingsReducer } from "./settingsSlice";
import { setupSettingsPersistence } from "./persist";
import { reviewerReducer } from "../features/reviewer/reviewerSlice";

export const store = configureStore({
  reducer: {
    settings: settingsReducer,
    reviewer: reviewerReducer,
    [githubApi.reducerPath]: githubApi.reducer
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(githubApi.middleware)
});

setupSettingsPersistence(store);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
