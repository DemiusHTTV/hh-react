import { useCallback, useEffect, useMemo, useRef } from "react";
import { type GithubContributor, useLazyGetContributorsQuery } from "../../store/githubApi";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { selectBlacklist, selectLogin, selectRepo } from "../../store/settingsSlice";
import { isValidRepoFullName } from "../settings/repoValidation";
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

function formatGithubError(error: unknown) {
  const e = error as any;
  const status = e?.status;
  const message =
    typeof e?.data?.message === "string" ? (e.data.message as string) : "";
  if (status === 404) return "Репозиторий не найден или нет доступа (404).";
  if (status === 401) return "Не авторизовано (401).";
  if (status === 403) {
    if (message.toLowerCase().includes("rate limit")) {
      return "Превышен rate limit GitHub API (403). Добавь token в Settings.";
    }
    return "Доступ запрещён или превышен лимит запросов (403).";
  }
  if (status === 429) return "Слишком много запросов (429).";
  if (typeof status === "number") return `Ошибка GitHub API (${status}).`;
  return "Не удалось выполнить запрос к GitHub API.";
}

export function ReviewerFinder() {
  const dispatch = useAppDispatch();
  const login = useAppSelector(selectLogin);
  const repoFullName = useAppSelector(selectRepo);
  const blacklist = useAppSelector(selectBlacklist);

  const state = useAppSelector(selectReviewerState);
  const current = useAppSelector(selectCurrentCandidate);

  const [trigger, { isFetching }] = useLazyGetContributorsQuery();

  const canSearch = useMemo(() => {
    if (!repoFullName.trim()) return false;
    return isValidRepoFullName(repoFullName);
  }, [repoFullName]);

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
            "В репозитории нет контрибьютеров или GitHub API вернул пустой список."
          )
        );
        return;
      }

      const self = login.trim().toLowerCase();
      const blacklistSet = new Set(
        blacklist.map((v) => v.trim().toLowerCase()).filter(Boolean)
      );

      const candidates = contributors.filter((c) => {
        const candidateLogin = c.login?.toLowerCase?.() ?? "";
        if (!candidateLogin) return false;
        if (self && candidateLogin === self) return false;
        if (blacklistSet.has(candidateLogin)) return false;
        return true;
      });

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
      dispatch(reviewerActions.setError(formatGithubError(err)));
    }
  }, [blacklist, dispatch, login, repoFullName, stopTimer, trigger]);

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

      <button
        className="button"
        type="button"
        onClick={onFind}
        disabled={!canSearch || isFetching || state.status === "loading"}
        title={!canSearch ? "Укажи repo в формате owner/repo" : undefined}
      >
        {isFetching || state.status === "loading" ? "Ищем..." : "Найти ревьюера"}
      </button>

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
