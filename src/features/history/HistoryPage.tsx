import type { HistoryEntry, TranslateFn } from "../../types";

interface HistoryPageProps {
  entries: HistoryEntry[];
  onClearHistory: () => void;
  t: TranslateFn;
}

export const HistoryPage = ({ entries, onClearHistory, t }: HistoryPageProps) => {
  const formatter = new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short"
  });

  return (
    <section className="panel panel-wide">
      <header className="panel-head panel-head-inline">
        <div>
          <h2>{t("history.title")}</h2>
          <p>{t("history.description")}</p>
        </div>

        <button type="button" className="btn btn-danger" onClick={onClearHistory} disabled={entries.length === 0}>
          {t("history.clear")}
        </button>
      </header>

      {entries.length === 0 ? (
        <div className="empty-state">
          <p>{t("history.empty")}</p>
        </div>
      ) : (
        <ul className="history-list">
          {entries.map((entry) => (
            <li key={entry.id} className="history-item">
              <div className="history-item-head">
                <span className={entry.action === "generate" ? "badge badge-generate" : "badge badge-decode"}>
                  {entry.action === "generate" ? t("history.generated") : t("history.decoded")}
                </span>
                <span>{formatter.format(entry.timestamp)}</span>
              </div>

              <h3>{entry.preview}</h3>

              <p>
                {t("generator.payloadType")}: {entry.payloadType}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
