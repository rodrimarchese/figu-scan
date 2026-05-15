import { useState } from "react";
import type { MissingList } from "../types";
import { parseMissingList } from "../utils/parseList";

type Props = {
  initialRaw: string;
  list: MissingList;
  onSave: (raw: string, parsed: MissingList) => void;
};

export function ListLoader({ initialRaw, list, onSave }: Props) {
  const [open, setOpen] = useState(list.keys.size === 0);
  const [draft, setDraft] = useState(initialRaw);

  const preview = parseMissingList(draft);

  const handleSave = () => {
    onSave(draft, preview);
    setOpen(false);
  };

  return (
    <div className="list-loader">
      <div className="list-summary">
        <div>
          <strong>{list.keys.size}</strong> figuritas en la lista
          {list.parsedLines > 0 && (
            <span className="muted"> · {list.parsedLines} líneas válidas</span>
          )}
        </div>
        <button className="btn ghost small" onClick={() => setOpen((v) => !v)}>
          {open ? "Cerrar" : list.keys.size === 0 ? "Cargar lista" : "Editar lista"}
        </button>
      </div>

      {open && (
        <div className="list-editor">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Pegá acá la lista exportada de Figuritas App (Me faltan)..."
            rows={10}
            spellCheck={false}
          />
          <div className="list-actions">
            <div className="muted small">
              Vista previa: {preview.keys.size} figuritas · {preview.parsedLines} líneas
              {preview.ignoredLines.length > 0 && (
                <> · {preview.ignoredLines.length} ignoradas</>
              )}
            </div>
            <div className="row">
              <button className="btn primary" onClick={handleSave}>
                Guardar lista
              </button>
              <button
                className="btn ghost"
                onClick={() => {
                  setDraft("");
                  onSave("", parseMissingList(""));
                }}
              >
                Vaciar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
