import { useCallback, useEffect, useMemo, useRef } from "react";
import { type GithubContributor, useLazyGetContributorsQuery } from "../../store/githubApi";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { selectBlacklist, selectLogin, selectRepo } from "../../store/settingsSlice";
import { isValidRepoFullName } from "../settings/repoValidation";
import { selectGithubRateLimit } from "../github/githubSlice";
import {
  reviewerActions,
  selectCurrentCandidate,
  selectReviewerState
} from "./reviewerSlice";

function parseRepoFullName(value: string) {
  const trimmed = value.trim();
  const [owner, repo] = trimmed.split("/").map((s) => s.trim());
  if (!owner || !repo) return null;
  return { owner, repo };
}

type RateLimitLike = {
  remaining: number | null;
  resetEpochSeconds: number | null;
};

function formatGithubError(error: unknown, rateLimit: RateLimitLike) {
  const e = error as any;
  const status = e?.status;
  const message =
    typeof e?.data?.message === "string" ? (e.data.message as string) : "";
  const rawError = typeof e?.error === "string" ? (e.error as string) : "";

  if (status === "FETCH_ERROR") {
    return rawError
      ? `Сетевая ошибка при запросе к GitHub API: ${rawError}`
      : "Сетевая ошибка при запросе к GitHub API.";
  }
  if (status === "PARSING_ERROR") {
    return "Не удалось разобрать ответ GitHub API (PARSING_ERROR).";
  }
  if (status === 404) return "Репозиторий не найден или нет доступа (404).";
  if (status === 401) return "Не авторизовано (401).";
  if (status === 403) {
    const remaining = rateLimit.remaining;
    if (message.toLowerCase().includes("rate limit") || remaining === 0) {
      const resetText = rateLimit.resetEpochSeconds
        ? ` (reset: ${new Date(rateLimit.resetEpochSeconds * 1000).toLocaleString(
            "ru-RU"
          )})`
        : "";
      return `Превышен rate limit GitHub API (403). Добавь token в Settings.${resetText}`;
    }
    return "Доступ запрещён или превышен лимит запросов (403).";
  }
  if (status === 429) return "Слишком много запросов (429).";
  if (status === 422) return "Некорректный запрос к GitHub API (422).";
  if (typeof status === "number") return `Ошибка GitHub API (${status}).`;
  return "Не удалось выполнить запрос к GitHub API.";
}

export function ReviewerFinder() {
  const dispatch = useAppDispatch();
  const login = useAppSelector(selectLogin);
  const repoFullName = useAppSelector(selectRepo);
  const blacklist = useAppSelector(selectBlacklist);
  const rateLimit = useAppSelector(selectGithubRateLimit);

  const state = useAppSelector(selectReviewerState);
  const current = useAppSelector(selectCurrentCandidate);

  const [trigger, { isFetching }] = useLazyGetContributorsQuery();

  const canSearch = useMemo(() => {
    if (!repoFullName.trim()) return false;
    return isValidRepoFullName(repoFullName);
  }, [repoFullName]);

  const rateLimitText = useMemo(() => {
    const { remaining, limit, resetEpochSeconds } = rateLimit;
    if (remaining == null && limit == null) return null;
    const base =
      remaining != null && limit != null
        ? `Rate limit: ${remaining}/${limit}`
        : remaining != null
          ? `Rate limit remaining: ${remaining}`
          : limit != null
            ? `Rate limit: ${limit}`
            : null;
    if (!base) return null;
    if (!resetEpochSeconds) return base;
    const resetDate = new Date(resetEpochSeconds * 1000);
    return `${base} (reset: ${resetDate.toLocaleString("ru-RU")})`;
  }, [rateLimit]);

  const animationTimerRef = useRef<number | null>(null);
  const stopTimer = useCallback(() => {
    if (animationTimerRef.current) {
      window.clearInterval(animationTimerRef.current);
      animationTimerRef.current = null;
    }
  }, []);

  useEffect(() => stopTimer, [stopTimer]);

  const onFind = useCallback(async () => {
    stopTimer();
    dispatch(reviewerActions.startLoading());

    if (!isValidRepoFullName(repoFullName)) {
      dispatch(reviewerActions.setError("Укажи repo в формате owner/repo."));
      return;
    }

    const parsed = parseRepoFullName(repoFullName);
    if (!parsed) {
      dispatch(reviewerActions.setError("Укажи repo в формате owner/repo."));
      return;
    }

    try {
      const perPage = 100;
      const maxPages = 3;

      const contributors: GithubContributor[] = [];

      for (let page = 1; page <= maxPages; page += 1) {
        const chunk: GithubContributor[] = await trigger({
          owner: parsed.owner,
          repo: parsed.repo,
          perPage,
          page
        }).unwrap();

        contributors.push(...chunk);

        if (chunk.length < perPage) break;
      }

      if (!contributors.length) {
        dispatch(
          reviewerActions.setError(
            "GitHub API вернул пустой список контрибьютеров. Возможные причины: нет публичных контрибьютеров, нет доступа к репозиторию, или контрибьютеры скрыты."
          )
        );
        return;
      }

      const self = login.trim().toLowerCase();
      const blacklistSet = new Set(
        blacklist.map((v) => v.trim().toLowerCase()).filter(Boolean)
      );

      let excludedSelf = 0;
      let excludedBlacklist = 0;

      const candidates = contributors.filter((c) => {
        const candidateLogin = c.login?.toLowerCase?.() ?? "";
        if (!candidateLogin) return false;
        if (self && candidateLogin === self) {
          excludedSelf += 1;
          return false;
        }
        if (blacklistSet.has(candidateLogin)) {
          excludedBlacklist += 1;
          return false;
        }
        return true;
      });

      dispatch(
        reviewerActions.setLastRun({
          repoFullName: repoFullName.trim(),
          totalContributors: contributors.length,
          excludedSelf,
          excludedBlacklist,
          candidatesCount: candidates.length
        })
      );

      if (!candidates.length) {
        dispatch(
          reviewerActions.setError(
            "После фильтрации не осталось кандидатов (проверь login/blacklist)."
          )
        );
        return;
      }

      dispatch(reviewerActions.setCandidates(candidates));

      const finalIndex = Math.floor(Math.random() * candidates.length);
      const ticksTotal = 22;
      let tick = 0;

      animationTimerRef.current = window.setInterval(() => {
        tick += 1;
        dispatch(reviewerActions.setCurrentIndex(tick));

        if (tick >= ticksTotal) {
          stopTimer();
          dispatch(reviewerActions.setCurrentIndex(finalIndex));
          dispatch(reviewerActions.setSelected(candidates[finalIndex]!));
        }
      }, 80);
    } catch (err) {
      dispatch(reviewerActions.setError(formatGithubError(err, rateLimit)));
    }
  }, [blacklist, dispatch, login, rateLimit, repoFullName, stopTimer, trigger]);

  return (
    <div>
      <div className="settingsHeader">
        <h2 className="h2">Поиск ревьюера</h2>
        {state.status !== "idle" ? (
          <button
            className="linkButton"
            type="button"
            onClick={() => dispatch(reviewerActions.reset())}
            disabled={isFetching}
          >
            Сбросить
          </button>
        ) : null}
      </div>

      <p className="muted">
        Берём контрибьютеров репозитория из GitHub API, фильтруем по login и
        blacklist, затем случайно выбираем ревьюера.
      </p>

      {rateLimitText ? <div className="hint">{rateLimitText}</div> : null}

      <button
        className="button"
        type="button"
        onClick={onFind}
        disabled={!canSearch || isFetching || state.status === "loading"}
        title={!canSearch ? "Укажи repo в формате owner/repo" : undefined}
      >
        {isFetching || state.status === "loading" ? "Ищем..." : "Найти ревьюера"}
      </button>

      {!canSearch && repoFullName.trim() ? (
        <div className="hint mt8">
          repo должен быть в формате <b>owner/repo</b>
        </div>
      ) : null}

      {state.lastRun ? (
        <div className="stats">
          <div className="statsRow">
            <span className="statsKey">repo</span>
            <span className="statsVal">{state.lastRun.repoFullName}</span>
          </div>
          <div className="statsRow">
            <span className="statsKey">contributors</span>
            <span className="statsVal">{state.lastRun.totalContributors}</span>
          </div>
          <div className="statsRow">
            <span className="statsKey">excluded self</span>
            <span className="statsVal">{state.lastRun.excludedSelf}</span>
          </div>
          <div className="statsRow">
            <span className="statsKey">excluded blacklist</span>
            <span className="statsVal">{state.lastRun.excludedBlacklist}</span>
          </div>
          <div className="statsRow">
            <span className="statsKey">candidates</span>
            <span className="statsVal">{state.lastRun.candidatesCount}</span>
          </div>
        </div>
      ) : null}

      {state.status === "error" && state.error ? (
        <div className="alert" role="alert">
          {state.error}
        </div>
      ) : null}

      {state.status === "animating" && current ? (
        <div className="candidate">
          <div className="muted">Перебираем кандидатов…</div>
          <div className="candidateRow">
            <img className="avatar" src={current.avatar_url} alt={current.login} />
            <div>
              <div className="candidateLogin">{current.login}</div>
              <div className="hint">{current.contributions} contributions</div>
            </div>
          </div>
        </div>
      ) : null}

      {state.status === "selected" && state.selected ? (
        <div className="candidate">
          <div className="muted">Выбранный ревьюер</div>
          <div className="candidateRow">
            <img
              className="avatar"
              src={state.selected.avatar_url}
              alt={state.selected.login}
            />
            <div>
              <div className="candidateLogin">{state.selected.login}</div>
              <a
                className="hintLink"
                href={state.selected.html_url}
                target="_blank"
                rel="noreferrer"
              >
                {state.selected.html_url}
              </a>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
