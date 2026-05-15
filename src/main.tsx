import React from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { runOpenAiOcr } from "./utils/ocr";
import "./styles.css";

if (import.meta.env.DEV) {
  // Exponer para debugging desde DevTools / preview_eval.
  (window as unknown as { __ocr: typeof runOpenAiOcr }).__ocr = runOpenAiOcr;
}

const container = document.getElementById("root")!;
createRoot(container).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
