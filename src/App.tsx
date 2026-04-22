import { SettingsPanel } from "./features/settings/SettingsPanel";
import { useAppSelector } from "./store/hooks";
import { selectLogin } from "./store/settingsSlice";

export function App() {
  const login = useAppSelector(selectLogin);

  return (
    <div className="app">
      <header className="header">
        <div className="title">Reviewer Finder</div>
        <div className="subtitle">
          Текущий пользователь: <b>{login || "—"}</b>
        </div>
      </header>

      <main className="main">
        <section className="card">
          <SettingsPanel />
        </section>

        <section className="card">
          <h2 className="h2">Поиск ревьюера</h2>
          <p className="muted">
            На следующем шаге добавлю запросы к GitHub API, фильтрацию и анимацию
            перебора кандидатов.
          </p>
          <button className="button" type="button" disabled>
            Найти ревьюера
          </button>
        </section>
      </main>
    </div>
  );
}

