import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { RootState } from "../../store/store";
import type { GithubContributor } from "../../store/githubApi";

export type ReviewerState = {
  status: "idle" | "loading" | "animating" | "selected" | "error";
  candidates: GithubContributor[];
  currentIndex: number;
  selected: GithubContributor | null;
  lastRun: {
    repoFullName: string;
    totalContributors: number;
    excludedSelf: number;
    excludedBlacklist: number;
    candidatesCount: number;
  } | null;
  error: string | null;
};

const initialState: ReviewerState = {
  status: "idle",
  candidates: [],
  currentIndex: 0,
  selected: null,
  lastRun: null,
  error: null
};

const slice = createSlice({
  name: "reviewer",
  initialState,
  reducers: {
    reset() {
      return initialState;
    },
    startLoading(state) {
      state.status = "loading";
      state.error = null;
      state.selected = null;
      state.candidates = [];
      state.currentIndex = 0;
      state.lastRun = null;
    },
    setCandidates(state, action: PayloadAction<GithubContributor[]>) {
      state.candidates = action.payload;
      state.currentIndex = 0;
      state.status = "animating";
    },
    setLastRun(
      state,
      action: PayloadAction<NonNullable<ReviewerState["lastRun"]>>
    ) {
      state.lastRun = action.payload;
    },
    setCurrentIndex(state, action: PayloadAction<number>) {
      state.currentIndex = action.payload;
    },
    setSelected(state, action: PayloadAction<GithubContributor>) {
      state.selected = action.payload;
      state.status = "selected";
    },
    setError(state, action: PayloadAction<string>) {
      state.status = "error";
      state.error = action.payload;
      state.candidates = [];
      state.selected = null;
      state.currentIndex = 0;
    }
  }
});

export const reviewerReducer = slice.reducer;
export const reviewerActions = slice.actions;

export const selectReviewerState = (state: RootState) => state.reviewer;
export const selectCandidates = (state: RootState) => state.reviewer.candidates;
export const selectCurrentCandidate = (state: RootState) => {
  const { candidates, currentIndex } = state.reviewer;
  if (!candidates.length) return null;
  return candidates[currentIndex % candidates.length] ?? null;
};
