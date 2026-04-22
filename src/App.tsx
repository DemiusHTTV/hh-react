import { SettingsPanel } from "./features/settings/SettingsPanel";
import { useAppSelector } from "./store/hooks";
import { selectLogin } from "./store/settingsSlice";
import { ReviewerFinder } from "./features/reviewer/ReviewerFinder";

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
          <ReviewerFinder />
        </section>
      </main>
    </div>
  );
}
