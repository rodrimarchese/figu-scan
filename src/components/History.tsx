import type { HistoryEntry } from "../types";

type Props = {
  entries: HistoryEntry[];
  onClear: () => void;
};

const fmtTime = (t: number) => {
  const d = new Date(t);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
};

export function History({ entries, onClear }: Props) {
  return (
    <div className="history">
      <div className="history-head">
        <h3>Historial</h3>
        <button className="btn ghost small" onClick={onClear} disabled={entries.length === 0}>
          Limpiar
        </button>
      </div>
      {entries.length === 0 ? (
        <div className="muted small">Sin escaneos todavía.</div>
      ) : (
        <ul>
          {entries.map((e) => (
            <li key={e.id} className={e.match ? "ok" : "bad"}>
              <span className="badge">{e.match ? "Nola" : "Late"}</span>
              <span className="code">{e.code} {e.number}</span>
              <span className="time muted small">{fmtTime(e.at)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
