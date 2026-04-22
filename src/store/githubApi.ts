import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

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
    prepareHeaders: (headers) => {
      headers.set("Accept", "application/vnd.github+json");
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

