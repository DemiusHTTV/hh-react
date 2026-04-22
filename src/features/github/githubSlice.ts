import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { RootState } from "../../store/store";

export type RateLimitInfo = {
  limit: number | null;
  remaining: number | null;
  resetEpochSeconds: number | null;
  lastUpdatedEpochMs: number | null;
};

export type GithubMetaState = {
  rateLimit: RateLimitInfo;
};

const initialState: GithubMetaState = {
  rateLimit: {
    limit: null,
    remaining: null,
    resetEpochSeconds: null,
    lastUpdatedEpochMs: null
  }
};

type RateLimitPayload = {
  limit?: number | null;
  remaining?: number | null;
  resetEpochSeconds?: number | null;
  lastUpdatedEpochMs?: number | null;
};

const slice = createSlice({
  name: "github",
  initialState,
  reducers: {
    setRateLimit(state, action: PayloadAction<RateLimitPayload>) {
      state.rateLimit = {
        limit: action.payload.limit ?? state.rateLimit.limit,
        remaining: action.payload.remaining ?? state.rateLimit.remaining,
        resetEpochSeconds:
          action.payload.resetEpochSeconds ?? state.rateLimit.resetEpochSeconds,
        lastUpdatedEpochMs:
          action.payload.lastUpdatedEpochMs ?? state.rateLimit.lastUpdatedEpochMs
      };
    }
  }
});

export const githubReducer = slice.reducer;
export const githubActions = slice.actions;

export const selectGithubRateLimit = (state: RootState) => state.github.rateLimit;

