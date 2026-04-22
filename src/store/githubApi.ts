import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { RootState } from "./store";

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
        `/repos/${owner}/${repo}/contributors?per_page=${perPage}&page=${page}`
    })
  })
});

export const { useLazyGetContributorsQuery } = githubApi;
