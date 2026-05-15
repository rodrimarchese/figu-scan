import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CameraView } from "./components/CameraView";
import { History } from "./components/History";
import { ListLoader } from "./components/ListLoader";
import { SettingsPanel } from "./components/SettingsPanel";
import { captureFrame } from "./utils/capture";
import { runOpenAiOcr } from "./utils/ocr";
import { makeKey, parseMissingList } from "./utils/parseList";
import { storage } from "./utils/storage";
import type { HistoryEntry, MissingList, ScanStatus } from "./types";

const DEFAULT_MODEL = "gpt-4.1-mini";

const CONFIRM_COUNT = 2;

export function App() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(document.createElement("canvas"));
  const streamRef = useRef<MediaStream | null>(null);
  const intervalRef = useRef<number | null>(null);
  const inFlightRef = useRef(false);
  const lastKeyRef = useRef<string | null>(null);
  const repeatRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  const [cameraOn, setCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [rawList, setRawList] = useState<string>(() => storage.loadList());
  const [list, setList] = useState<MissingList>(() =>
    parseMissingList(storage.loadList())
  );

  const [history, setHistory] = useState<HistoryEntry[]>(() => storage.loadHistory());

  const [apiKey, setApiKey] = useState<string>(() => storage.loadApiKey());
  const [model, setModel] = useState<string>(
    () => storage.loadModel() || DEFAULT_MODEL
  );
  const [intervalMs, setIntervalMs] = useState<number>(() => storage.loadInterval());
  const [sample, setSample] = useState<string | null>(() => storage.loadSample());

  const [status, setStatus] = useState<ScanStatus>("idle");
  const [detectedCode, setDetectedCode] = useState<string | null>(null);
  const [detectedNumber, setDetectedNumber] = useState<number | null>(null);
  const [confidence, setConfidence] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => storage.saveApiKey(apiKey), [apiKey]);
  useEffect(() => storage.saveModel(model), [model]);
  useEffect(() => storage.saveInterval(intervalMs), [intervalMs]);
  useEffect(() => storage.saveHistory(history), [history]);

  const stopCamera = useCallback(() => {
    if (intervalRef.current) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    const stream = streamRef.current;
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraOn(false);
    setStatus("idle");
    setDetectedCode(null);
    setDetectedNumber(null);
    setConfidence(0);
    lastKeyRef.current = null;
    repeatRef.current = 0;
    inFlightRef.current = false;
  }, []);

  const startCamera = useCallback(async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Este navegador no soporta acceso a la cámara.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setCameraOn(true);
      setStatus("scanning");
    } catch (err) {
      const e = err as Error;
      if (e?.name === "NotAllowedError") {
        setCameraError("Permiso de cámara denegado. Habilitalo en el navegador.");
      } else if (e?.name === "NotFoundError") {
        setCameraError("No se encontró ninguna cámara en este dispositivo.");
      } else {
        setCameraError(`No se pudo iniciar la cámara: ${e?.message ?? "error"}`);
      }
      setCameraOn(false);
    }
  }, []);

  const handleScan = useCallback(async () => {
    if (!videoRef.current || !cameraOn) return;
    if (inFlightRef.current) return;
    if (!apiKey) {
      setErrorMsg("Falta tu OpenAI API key. Cargala en Ajustes.");
      return;
    }
    if (list.keys.size === 0) {
      setErrorMsg("Cargá primero tu lista de figuritas faltantes.");
      return;
    }
    setErrorMsg(null);

    const dataUrl = captureFrame(videoRef.current, canvasRef.current);
    if (!dataUrl) return;

    inFlightRef.current = true;
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const ocr = await runOpenAiOcr({
        apiKey,
        model,
        imageDataUrl: dataUrl,
        signal: ctrl.signal,
      });

      if (!ocr.code || ocr.number === null) {
        // No hay lectura todavía: mantener "ESCANEANDO" pero NO reiniciar match.
        if (status !== "match" && status !== "no-match") {
          setStatus("scanning");
        }
        return;
      }

      const key = makeKey(ocr.code, ocr.number);

      if (lastKeyRef.current === key) {
        repeatRef.current += 1;
      } else {
        lastKeyRef.current = key;
        repeatRef.current = 1;
      }

      setDetectedCode(ocr.code);
      setDetectedNumber(ocr.number);
      setConfidence(repeatRef.current);

      if (repeatRef.current >= CONFIRM_COUNT) {
        const match = list.keys.has(key);
        setStatus(match ? "match" : "no-match");

        // Solo agregar al historial si es un nuevo match/no-match distinto al último.
        setHistory((prev) => {
          const last = prev[0];
          if (last && makeKey(last.code, last.number) === key && last.match === match) {
            return prev;
          }
          const entry: HistoryEntry = {
            id: `${key}-${Date.now()}`,
            code: ocr.code!,
            number: ocr.number!,
            match,
            at: Date.now(),
          };
          return [entry, ...prev].slice(0, 30);
        });

        if (match && "vibrate" in navigator) {
          try {
            navigator.vibrate(120);
          } catch {
            /* noop */
          }
        }
      } else {
        setStatus("scanning");
      }
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      setErrorMsg(`OCR error: ${(err as Error).message}`);
      setStatus("error");
    } finally {
      inFlightRef.current = false;
      abortRef.current = null;
    }
  }, [apiKey, cameraOn, list, model, status]);

  // Loop de escaneo
  useEffect(() => {
    if (!cameraOn) return;
    if (intervalRef.current) {
      window.clearInterval(intervalRef.current);
    }
    intervalRef.current = window.setInterval(() => {
      void handleScan();
    }, intervalMs);
    return () => {
      if (intervalRef.current) {
        window.clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [cameraOn, intervalMs, handleScan]);

  // Cleanup al desmontar
  useEffect(() => () => stopCamera(), [stopCamera]);

  const saveList = useCallback((raw: string, parsed: MissingList) => {
    setRawList(raw);
    setList(parsed);
    storage.saveList(raw);
    lastKeyRef.current = null;
    repeatRef.current = 0;
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
  }, []);

  const handleSampleUpload = useCallback((dataUrl: string) => {
    setSample(dataUrl);
    try {
      storage.saveSample(dataUrl);
    } catch {
      // Si excede el quota, no rompemos la app.
    }
  }, []);

  const clearSample = useCallback(() => {
    setSample(null);
    storage.saveSample(null);
  }, []);

  const ignoredCount = list.ignoredLines.length;

  const helpText = useMemo(() => {
    if (!apiKey) return "Cargá tu OpenAI API key en Ajustes para empezar a escanear.";
    if (list.keys.size === 0) return "Pegá tu lista de faltantes para poder comparar.";
    if (!cameraOn) return "Tocá ‘Encender cámara’ y apuntá al dorso.";
    return "Mantené el dorso dentro del recuadro.";
  }, [apiKey, list.keys.size, cameraOn]);

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <h1>FiguScan</h1>
          <span className="credit muted small">
            by RM de{" "}
            <a
              href="https://ltmsoftware.com"
              target="_blank"
              rel="noopener noreferrer"
            >
              LTM Software
            </a>
          </span>
        </div>
        <span className="muted small">Panini · FIFA World Cup 2026</span>
      </header>

      <CameraView
        ref={videoRef}
        status={status}
        detectedCode={detectedCode}
        detectedNumber={detectedNumber}
        confidence={confidence}
        cameraOn={cameraOn}
        cameraError={cameraError}
      />

      <div className="hint">{helpText}</div>
      {errorMsg && <div className="error-banner">{errorMsg}</div>}

      <div className="actions">
        {cameraOn ? (
          <button className="btn danger" onClick={stopCamera}>
            Apagar cámara
          </button>
        ) : (
          <button
            className="btn primary"
            onClick={startCamera}
            disabled={!apiKey || list.keys.size === 0}
          >
            Encender cámara
          </button>
        )}
      </div>

      <ListLoader initialRaw={rawList} list={list} onSave={saveList} />

      {ignoredCount > 0 && (
        <details className="ignored">
          <summary className="muted small">
            {ignoredCount} líneas no pudieron parsearse
          </summary>
          <ul>
            {list.ignoredLines.slice(0, 10).map((l, i) => (
              <li key={i} className="muted small">{l}</li>
            ))}
          </ul>
        </details>
      )}

      <SettingsPanel
        apiKey={apiKey}
        model={model}
        intervalMs={intervalMs}
        sample={sample}
        onApiKeyChange={setApiKey}
        onModelChange={setModel}
        onIntervalChange={setIntervalMs}
        onSampleUpload={handleSampleUpload}
        onClearSample={clearSample}
      />

      <History entries={history} onClear={clearHistory} />

      <footer className="footer muted small">
        <div>
          Tu API key y tu lista se guardan solo en este navegador (localStorage).
          Las llamadas a OpenAI viajan directo desde tu dispositivo.
        </div>
        <div className="credit-foot">
          by RM de{" "}
          <a
            href="https://ltmsoftware.com"
            target="_blank"
            rel="noopener noreferrer"
          >
            LTM Software
          </a>
        </div>
      </footer>
    </div>
  );
}
