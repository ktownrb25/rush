import { useCallback, useEffect, useRef, useState } from "react";

export interface CameraConfig {
  facingMode?: "user" | "environment";
  width?: number;
  height?: number;
  quality?: number;
  format?: "image/jpeg" | "image/png" | "image/webp";
}

/** @deprecated kept for interface compatibility only — use string error state */
export interface CameraError {
  type: "permission" | "not-supported" | "not-found" | "unknown";
  message: string;
}

const getErrorMessage = (err: unknown): string => {
  if (!(err instanceof Error)) return `Camera error: ${String(err)}`;
  // Return the raw browser error so users can report exactly what went wrong.
  return `${err.name}: ${err.message}`;
};

export const useCamera = (config: CameraConfig = {}) => {
  const {
    facingMode: initialFacingMode = "environment",
    quality = 0.8,
    format = "image/jpeg",
  } = config;

  const [isActive, setIsActive] = useState(false);
  const [error, setError] = useState<CameraError | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [currentFacingMode, setCurrentFacingMode] = useState(initialFacingMode);
  const [hasSingleCamera, setHasSingleCamera] = useState(false);
  const [isSwitching, setIsSwitching] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  // Stable ref so we don't need to rebuild startCamera on every facing-mode change
  const facingModeRef = useRef(initialFacingMode);

  // Keep facingModeRef in sync
  useEffect(() => {
    facingModeRef.current = currentFacingMode;
  }, [currentFacingMode]);

  const cleanup = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) track.stop();
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
    setIsActive(false);
  }, []);

  // Stop camera on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        for (const track of streamRef.current.getTracks()) track.stop();
        streamRef.current = null;
      }
    };
  }, []);

  const startCamera = useCallback(async (): Promise<{
    success: boolean;
    error?: CameraError;
  }> => {
    setIsLoading(true);
    setError(null);
    // Stop any existing stream first
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) track.stop();
      streamRef.current = null;
    }

    // Use `ideal` facingMode so the browser tries the requested camera but
    // gracefully falls back instead of hard-failing with NotAllowedError /
    // OverconstrainedError. NEVER use `exact` or bare string facingMode —
    // those are treated as mandatory constraints on many mobile browsers.
    // NEVER pass width/height/frameRate — OverconstrainedError on many devices.
    const constraints: MediaStreamConstraints = {
      video: { facingMode: { ideal: facingModeRef.current } },
      audio: true,
    };

    try {
      console.log(
        "[useCamera] Requesting camera with constraints:",
        constraints,
      );
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      console.log(
        "[useCamera] Camera stream obtained:",
        stream.getTracks().map((t) => t.label),
      );

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        try {
          await videoRef.current.play();
        } catch {
          // play() rejection is non-fatal (e.g. autoplay policy); stream is still attached
        }
      }
      setIsActive(true);
      setIsLoading(false);
      return { success: true };
    } catch (err: unknown) {
      console.error("[useCamera] getUserMedia failed:", err);
      const msg = getErrorMessage(err);
      const cameraErr: CameraError = { type: "unknown", message: msg };
      setError(cameraErr);
      setIsLoading(false);
      return { success: false, error: cameraErr };
    }
  }, []);

  const stopCamera = useCallback(async (): Promise<void> => {
    cleanup();
    setError(null);
  }, [cleanup]);

  /** Probe how many video input devices are available and set hasSingleCamera. */
  const probeDeviceCount = useCallback(async () => {
    try {
      if (!navigator.mediaDevices?.enumerateDevices) return;
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoInputs = devices.filter((d) => d.kind === "videoinput");
      setHasSingleCamera(videoInputs.length <= 1);
    } catch {
      // enumerateDevices can fail in certain browser contexts — leave hasSingleCamera false
    }
  }, []);

  const switchCamera = useCallback(
    async (newFacingMode?: "user" | "environment"): Promise<boolean> => {
      // Probe device count first so we can give the user a useful message
      await probeDeviceCount();

      const target =
        newFacingMode ??
        (facingModeRef.current === "user" ? "environment" : "user");

      // Stop existing stream
      if (streamRef.current) {
        for (const track of streamRef.current.getTracks()) track.stop();
        streamRef.current = null;
      }
      if (videoRef.current) videoRef.current.srcObject = null;
      setIsActive(false);
      setCurrentFacingMode(target);
      facingModeRef.current = target;

      setIsLoading(true);
      setIsSwitching(true);
      setError(null);
      try {
        // Use `ideal` so the browser falls back gracefully if the target
        // camera is unavailable (e.g. device only has one camera).
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: target } },
          audio: true,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          try {
            await videoRef.current.play();
          } catch {
            // non-fatal
          }
        }
        setIsActive(true);
        setIsLoading(false);
        setIsSwitching(false);
        return true;
      } catch (err: unknown) {
        console.error("[useCamera] switchCamera failed:", err);
        const msg = getErrorMessage(err);
        setError({ type: "unknown", message: msg });
        setIsLoading(false);
        setIsSwitching(false);
        return false;
      }
    },
    [probeDeviceCount],
  );

  const retry = useCallback(async (): Promise<{
    success: boolean;
    error?: CameraError;
  }> => {
    setError(null);
    // Brief delay to let the OS fully release the camera
    await new Promise((r) => setTimeout(r, 200));
    return startCamera();
  }, [startCamera]);

  /** @deprecated stub kept for interface compatibility */
  const checkPermission = useCallback(
    async (): Promise<"granted" | "denied" | "prompt" | "unknown"> => "unknown",
    [],
  );

  const capturePhoto = useCallback((): Promise<File | null> => {
    return new Promise((resolve) => {
      if (!videoRef.current || !canvasRef.current || !isActive) {
        resolve(null);
        return;
      }
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(null);
        return;
      }
      if (currentFacingMode === "user") {
        ctx.scale(-1, 1);
        ctx.drawImage(video, -canvas.width, 0);
      } else {
        ctx.drawImage(video, 0, 0);
      }
      canvas.toBlob(
        (blob) => {
          if (blob) {
            const ext = format.split("/")[1];
            resolve(
              new File([blob], `photo_${Date.now()}.${ext}`, { type: format }),
            );
          } else {
            resolve(null);
          }
        },
        format,
        quality,
      );
    });
  }, [isActive, format, quality, currentFacingMode]);

  return {
    isActive,
    error,
    isLoading,
    isSwitching,
    hasSingleCamera,
    currentFacingMode,
    startCamera,
    stopCamera,
    capturePhoto,
    switchCamera,
    probeDeviceCount,
    retry,
    checkPermission,
    videoRef,
    canvasRef,
    getStream: () => streamRef.current,
  };
};

// ── useLiveStream — broadcaster camera hook ──────────────────────────────────

export interface LiveStreamBroadcastState {
  isRecording: boolean;
  previewUrl: string | null;
  startBroadcast: () => void;
  stopBroadcast: () => void;
  getLatestChunkBlob: () => Blob | null;
  getMediaStream: () => MediaStream | null;
  error: string | null;
}

export function useLiveStream(): LiveStreamBroadcastState {
  const [isRecording, setIsRecording] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const previewUrlRef = useRef<string | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    return () => {
      isMountedRef.current = false;
      stopBroadcast();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startBroadcast = useCallback(async () => {
    setError(null);
    try {
      // Use `ideal` facingMode — bare string facingMode is a strict constraint
      // that causes NotAllowedError / OverconstrainedError on many mobile browsers.
      // No width/height/frameRate — those trigger OverconstrainedError on many devices.
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "user" } },
        audio: true,
      });
      console.log("[useLiveStream] Camera stream obtained");
      if (!isMountedRef.current) {
        for (const t of stream.getTracks()) t.stop();
        return;
      }
      streamRef.current = stream;
      chunksRef.current = [];

      previewUrlRef.current = "mediastream:active";
      setPreviewUrl("mediastream:active");

      const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
        ? "video/webm;codecs=vp9"
        : MediaRecorder.isTypeSupported("video/webm")
          ? "video/webm"
          : "video/mp4";

      const recorder = new MediaRecorder(stream, { mimeType });
      recorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data);
          if (chunksRef.current.length > 30)
            chunksRef.current = chunksRef.current.slice(-30);
        }
      };
      recorder.onerror = () => {
        if (isMountedRef.current) setError("Recording error occurred");
      };
      recorder.start(1000);
      if (isMountedRef.current) setIsRecording(true);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to start camera";
      if (isMountedRef.current) setError(msg);
    }
  }, []);

  const stopBroadcast = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
      recorderRef.current = null;
    }
    if (streamRef.current) {
      for (const t of streamRef.current.getTracks()) t.stop();
      streamRef.current = null;
    }
    previewUrlRef.current = null;
    chunksRef.current = [];
    if (isMountedRef.current) {
      setIsRecording(false);
      setPreviewUrl(null);
    }
  }, []);

  const getLatestChunkBlob = useCallback((): Blob | null => {
    const chunks = chunksRef.current;
    if (chunks.length === 0) return null;
    return new Blob(chunks, { type: "video/webm" });
  }, []);

  return {
    isRecording,
    previewUrl,
    startBroadcast,
    stopBroadcast,
    getLatestChunkBlob,
    getMediaStream: () => streamRef.current,
    error,
  };
}
