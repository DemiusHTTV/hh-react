import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { RootState } from "./store";
import { githubActions } from "../features/github/githubSlice";

export type GithubContributor = {
  id: number;
  login: string;
  avatar_url: string;
  html_url: string;
  type: string;
  contributions: number;
};

type GetContributorsArgs = {
  owner: string;
  repo: string;
  perPage?: number;
  page?: number;
};

export const githubApi = createApi({
  reducerPath: "githubApi",
  baseQuery: fetchBaseQuery({
    baseUrl: "https://api.github.com",
    prepareHeaders: (headers, api) => {
      headers.set("Accept", "application/vnd.github+json");
      const state = api.getState() as RootState;
      const token = state.settings.token?.trim();
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }
      return headers;
    }
  }),
  endpoints: (builder) => ({
    getContributors: builder.query<GithubContributor[], GetContributorsArgs>({
      query: ({ owner, repo, perPage = 100, page = 1 }) =>
        `/repos/${owner}/${repo}/contributors?per_page=${perPage}&page=${page}`,
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        const readRateLimit = (headers: Headers | null | undefined) => {
          if (!headers) return;
          const limit = Number(headers.get("x-ratelimit-limit"));
          const remaining = Number(headers.get("x-ratelimit-remaining"));
          const reset = Number(headers.get("x-ratelimit-reset"));

          dispatch(
            githubActions.setRateLimit({
              limit: Number.isFinite(limit) ? limit : null,
              remaining: Number.isFinite(remaining) ? remaining : null,
              resetEpochSeconds: Number.isFinite(reset) ? reset : null,
              lastUpdatedEpochMs: Date.now()
            })
          );
        };

        try {
          const { meta } = await queryFulfilled;
          const response = (meta as any)?.response as Response | undefined;
          readRateLimit(response?.headers);
        } catch (err) {
          const response = (err as any)?.meta?.response as Response | undefined;
          readRateLimit(response?.headers);
        }
      }
    })
  })
});

export const { useLazyGetContributorsQuery } = githubApi;
