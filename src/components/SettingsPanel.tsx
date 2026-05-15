import { useState } from "react";

export const MODEL_OPTIONS = [
  { value: "gpt-4.1-mini", label: "gpt-4.1-mini · rápido (recomendado)" },
  { value: "gpt-4.1", label: "gpt-4.1 · más inteligente (más caro y lento)" },
] as const;

type Props = {
  apiKey: string;
  model: string;
  intervalMs: number;
  onApiKeyChange: (v: string) => void;
  onModelChange: (v: string) => void;
  onIntervalChange: (v: number) => void;
  onSampleUpload: (dataUrl: string) => void;
  sample: string | null;
  onClearSample: () => void;
};

export function SettingsPanel(props: Props) {
  const [open, setOpen] = useState(false);

  const handleFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        props.onSampleUpload(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="settings">
      <button
        className="btn ghost wide"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        {open ? "Ocultar ajustes" : "Ajustes / OpenAI"}
      </button>
      {open && (
        <div className="settings-body">
          <label className="field">
            <span>OpenAI API key</span>
            <input
              type="password"
              autoComplete="off"
              spellCheck={false}
              placeholder="sk-..."
              value={props.apiKey}
              onChange={(e) => props.onApiKeyChange(e.target.value)}
            />
          </label>
          <label className="field">
            <span>Modelo</span>
            <select
              value={props.model}
              onChange={(e) => props.onModelChange(e.target.value)}
            >
              {MODEL_OPTIONS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Intervalo de escaneo (ms)</span>
            <input
              type="number"
              min={400}
              step={100}
              value={props.intervalMs}
              onChange={(e) =>
                props.onIntervalChange(parseInt(e.target.value, 10) || 1500)
              }
            />
          </label>

          <div className="field">
            <span>Foto de ejemplo del dorso</span>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFile(file);
              }}
            />
            {props.sample && (
              <div className="sample-preview">
                <img src={props.sample} alt="Muestra del dorso" />
                <button className="btn small ghost" onClick={props.onClearSample}>
                  Quitar foto
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
