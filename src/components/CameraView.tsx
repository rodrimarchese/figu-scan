import { forwardRef } from "react";
import type { ScanStatus } from "../types";

type Props = {
  status: ScanStatus;
  detectedCode: string | null;
  detectedNumber: number | null;
  confidence: number;
  cameraOn: boolean;
  cameraError: string | null;
};

export const CameraView = forwardRef<HTMLVideoElement, Props>(function CameraView(
  { status, detectedCode, detectedNumber, confidence, cameraOn, cameraError },
  videoRef
) {
  const statusText =
    status === "match"
      ? "Nola"
      : status === "no-match"
      ? "Late"
      : status === "scanning"
      ? "ESCANEANDO"
      : status === "error"
      ? "ERROR"
      : "LISTO";

  const overlayClass = `overlay status-${status}`;

  return (
    <div className="camera-wrap">
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        className={cameraOn ? "video on" : "video"}
      />
      <div className="guide" aria-hidden="true">
        <div className="guide-rect" />
        <div className="guide-hint">Apuntá al dorso de la figurita</div>
      </div>

      <div className={overlayClass}>
        <div className="status-text">{statusText}</div>
        {(detectedCode || detectedNumber !== null) && (
          <div className="detected">
            {detectedCode ?? "???"} {detectedNumber ?? "??"}
          </div>
        )}
        <div className="confidence">
          <span>Confianza</span>
          <div className="bar">
            <div className="bar-fill" style={{ width: `${Math.min(confidence, 3) * 33.33}%` }} />
          </div>
        </div>
      </div>

      {!cameraOn && !cameraError && (
        <div className="camera-placeholder">
          <p>Cámara apagada</p>
        </div>
      )}
      {cameraError && (
        <div className="camera-placeholder error">
          <p>{cameraError}</p>
        </div>
      )}
    </div>
  );
});
