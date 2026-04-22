import { useCallback, useMemo, useState } from "react";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import {
  selectBlacklistRaw,
  selectLogin,
  selectRepo,
  settingsActions
} from "../../store/settingsSlice";
import { isValidRepoFullName } from "./repoValidation";

export function SettingsPanel() {
  const dispatch = useAppDispatch();
  const login = useAppSelector(selectLogin);
  const repo = useAppSelector(selectRepo);
  const blacklistRaw = useAppSelector(selectBlacklistRaw);

  const [open, setOpen] = useState(true);

  const repoOk = useMemo(() => (repo ? isValidRepoFullName(repo) : true), [repo]);

  const toggle = useCallback(() => setOpen((v) => !v), []);

  return (
    <div>
      <div className="settingsHeader">
        <h2 className="h2">Настройки</h2>
        <button className="linkButton" type="button" onClick={toggle}>
          {open ? "Скрыть" : "Показать"}
        </button>
      </div>

      {open ? (
        <div className="row">
          <label className="label">
            login
            <input
              className="input"
              value={login}
              onChange={(e) => dispatch(settingsActions.setLogin(e.target.value))}
              placeholder="octocat"
              autoComplete="off"
              spellCheck={false}
            />
          </label>

          <label className="label">
            repo (owner/repo)
            <input
              className="input"
              value={repo}
              onChange={(e) => dispatch(settingsActions.setRepo(e.target.value))}
              placeholder="facebook/react"
              autoComplete="off"
              spellCheck={false}
              aria-invalid={!repoOk}
            />
            {!repoOk ? (
              <div className="hint">Неверный формат. Нужно: owner/repo</div>
            ) : null}
          </label>

          <label className="label">
            blacklist (через запятую)
            <input
              className="input"
              value={blacklistRaw}
              onChange={(e) =>
                dispatch(settingsActions.setBlacklistRaw(e.target.value))
              }
              placeholder="bot1, bot2, dependabot[bot]"
              autoComplete="off"
              spellCheck={false}
            />
            <div className="hint">
              На следующем шаге этот список будет использоваться для фильтрации
              кандидатов.
            </div>
          </label>
        </div>
      ) : null}
    </div>
  );
}

