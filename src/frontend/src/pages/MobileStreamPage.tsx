import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  FlipHorizontal,
  Info,
  Layers,
  Loader2,
  Mic,
  MicOff,
  Radio,
  RefreshCw,
  RotateCcw,
  Smartphone,
  Timer,
  Wifi,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { LiveStream } from "../backend";
import { StreamCategory, StreamSource } from "../backend";
import { useCamera } from "../camera/useCamera";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useEndLiveStream,
  useGenerateRtmpStreamKey,
  useGetCallerUserProfile,
  useGetLiveStream,
  useGetRtmpServerUrl,
  useGetRtmpStreamKey,
  useGetSimulcastConfig,
  useRegisterRtmpStream,
  useSaveSimulcastConfig,
  useSetStreamOffline,
  useUpdateRtmpLiveStatus,
} from "../hooks/useQueries";

// ── Robust clipboard helper ───────────────────────────────────────────────────
async function copyTextToClipboard(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // fall through
    }
  }
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.cssText = "position:fixed;top:-9999px;left:-9999px;opacity:0";
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  document.execCommand("copy");
  document.body.removeChild(ta);
}

const EFFECTS = [
  { id: "normal", label: "Normal", emoji: "🎥" },
  { id: "blur", label: "Blur BG", emoji: "🌫️" },
  { id: "vibrant", label: "Vibrant", emoji: "✨" },
  { id: "bw", label: "B&W", emoji: "⬛" },
];

const OVERLAYS = [
  { id: "subscribers", label: "Subscriber count" },
  { id: "viewers", label: "Viewer count" },
  { id: "chat", label: "Chat overlay" },
  { id: "logo", label: "Custom logo" },
];

export default function MobileStreamPage() {
  const { identity } = useInternetIdentity();
  const { data: profile } = useGetCallerUserProfile();

  const [isLive, setIsLive] = useState(false);
  const [activeStreamId, setActiveStreamId] = useState<string | null>(null);
  const [activeStreamKey, setActiveStreamKey] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [cameraEnableError, setCameraEnableError] = useState<string | null>(
    null,
  );
  const [orientation, setOrientation] = useState<"vertical" | "horizontal">(
    "vertical",
  );
  const [activeEffect, setActiveEffect] = useState("normal");
  const [showOverlays, setShowOverlays] = useState(false);
  const [enabledOverlays, setEnabledOverlays] = useState<Set<string>>(
    new Set(),
  );
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [streamTitle, setStreamTitle] = useState("");
  // ── Go-live countdown ───────────────────────────────────────────────────
  const [countdownActive, setCountdownActive] = useState(false);
  const [countdownValue, setCountdownValue] = useState(3);

  // ── Mute / unmute audio track ────────────────────────────────────────────
  const [isMuted, setIsMuted] = useState(false);

  const handleToggleMute = () => {
    if (!videoRef.current?.srcObject) return;
    const stream = videoRef.current.srcObject as MediaStream;
    for (const track of stream.getAudioTracks()) {
      track.enabled = isMuted; // flip: if currently muted, re-enable
    }
    setIsMuted((prev) => !prev);
  };

  // ── Live countdown timer ─────────────────────────────────────────────────
  const [liveSeconds, setLiveSeconds] = useState(0);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const formatDuration = (secs: number): string => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    const mm = String(m).padStart(2, "0");
    const ss = String(s).padStart(2, "0");
    return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
  };

  useEffect(() => {
    if (isLive) {
      setLiveSeconds(0);
      countdownRef.current = setInterval(() => {
        setLiveSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      if (countdownRef.current) {
        clearInterval(countdownRef.current);
        countdownRef.current = null;
      }
      setLiveSeconds(0);
    }
    return () => {
      if (countdownRef.current) {
        clearInterval(countdownRef.current);
        countdownRef.current = null;
      }
    };
  }, [isLive]);

  // Reset mute state when stream stops
  useEffect(() => {
    if (!isLive) setIsMuted(false);
  }, [isLive]);

  const [twitchKey, setTwitchKey] = useState("");
  const [youtubeKey, setYoutubeKey] = useState("");
  const [kickKey, setKickKey] = useState("");
  const [enableTwitch, setEnableTwitch] = useState(false);
  const [enableYoutube, setEnableYoutube] = useState(false);
  const [enableKick, setEnableKick] = useState(false);

  const { data: streamKey } = useGetRtmpStreamKey();
  const { data: serverUrl } = useGetRtmpServerUrl();
  const generateKey = useGenerateRtmpStreamKey();
  const { data: simulcastConfig } = useGetSimulcastConfig();
  const saveSimulcast = useSaveSimulcastConfig();
  const registerRtmpMutation = useRegisterRtmpStream();
  const endStreamMutation = useEndLiveStream();
  const setStreamOfflineMutation = useSetStreamOffline();
  const updateRtmpStatus = useUpdateRtmpLiveStatus();

  // ── Platform camera extension (useCamera hook) ──────────────────────────────
  // Mobile uses rear camera (environment); matches StartStreamPage pattern.
  const {
    isActive: isCameraActive,
    error: cameraError,
    isLoading: isCameraLoading,
    isSwitching: isCameraSwitching,
    hasSingleCamera,
    currentFacingMode,
    startCamera,
    stopCamera,
    switchCamera,
    probeDeviceCount,
    retry: retryCamera,
    videoRef,
    canvasRef,
  } = useCamera({ facingMode: "environment" });

  // Keep-alive polling refs
  const keepAliveRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const updateRtmpMutateRef = useRef(updateRtmpStatus.mutate);
  updateRtmpMutateRef.current = updateRtmpStatus.mutate;
  const activeStreamKeyRef = useRef<string | null>(null);
  activeStreamKeyRef.current = activeStreamKey;
  const activeStreamIdRef = useRef<string | null>(null);
  activeStreamIdRef.current = activeStreamId;

  // Clear keep-alive on unmount; also stop camera
  useEffect(() => {
    return () => {
      if (keepAliveRef.current) clearInterval(keepAliveRef.current);
      stopCamera();
    };
  }, [stopCamera]);

  // Reactively mirror cameraError into the local display state.
  // Mirror cameraError into local display state. Show the raw browser error
  // message (err.name + err.message) so the exact failure reason is visible.
  useEffect(() => {
    if (cameraError) {
      console.error("[MobileStreamPage] cameraError:", cameraError);
      setCameraEnableError(cameraError.message);
    }
  }, [cameraError]);

  useEffect(() => {
    if (simulcastConfig) {
      setTwitchKey(simulcastConfig.twitchKey);
      setYoutubeKey(simulcastConfig.youtubeKey);
      setKickKey(simulcastConfig.kickKey);
      setEnableTwitch(simulcastConfig.enableTwitch);
      setEnableYoutube(simulcastConfig.enableYoutube);
      setEnableKick(simulcastConfig.enableKick);
    }
  }, [simulcastConfig]);

  const copyToClipboard = async (text: string, field: string) => {
    try {
      await copyTextToClipboard(text);
      setCopiedField(field);
      toast.success("Copied!");
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      toast.error("Failed to copy — please copy manually.");
    }
  };

  const handleGenerateKey = async () => {
    try {
      await generateKey.mutateAsync();
      toast.success("New stream key generated!");
    } catch {
      toast.error("Failed to generate stream key");
    }
  };

  // ── Step 1: Enable camera (separate from going live) ────────────────────────
  // NOTE: No pre-checks — call startCamera directly so the browser shows its
  // native permission prompt every time the user taps "Enable Camera".
  const handleToggleCamera = async () => {
    if (isCameraActive) {
      setCameraEnableError(null);
      await stopCamera();
    } else {
      setCameraEnableError(null);
      // startCamera() returns { success, error } directly — read it synchronously
      // before the next React render so the error is never lost.
      const result = await startCamera();
      if (!result.success) {
        // Log the full result so developers can see what the browser returned.
        console.error("[MobileStreamPage] handleToggleCamera failed:", result);
        const msg = result.error
          ? result.error.message // already formatted as "err.name: err.message"
          : "Camera could not be started — no error detail available.";
        setCameraEnableError(msg);
      }
    }
  };

  const handleSwitchCamera = async () => {
    if (hasSingleCamera) {
      toast.info("Only one camera available on this device.");
      return;
    }
    const ok = await switchCamera();
    if (!ok) {
      toast.error(
        "Could not switch camera — your device may only have one camera.",
      );
    }
  };

  // Probe camera count once camera becomes active so we know whether to show flip
  useEffect(() => {
    if (isCameraActive) {
      probeDeviceCount();
    }
  }, [isCameraActive, probeDeviceCount]);

  // ── Step 2: Go live (camera MUST already be active) ─────────────────────────
  const handleGoLive = async () => {
    if (!streamKey) {
      toast.error("Generate a stream key first");
      return;
    }
    if (!identity) {
      toast.error("Please log in to start streaming");
      return;
    }
    // CRITICAL: Camera must be active before we register as live
    if (!isCameraActive) {
      toast.error("Enable your camera preview first before going live");
      return;
    }

    // Countdown before going live
    setCountdownValue(3);
    setCountdownActive(true);
    await new Promise<void>((resolve) => {
      let count = 3;
      const interval = setInterval(() => {
        count -= 1;
        if (count > 0) {
          setCountdownValue(count);
        } else {
          clearInterval(interval);
          setCountdownActive(false);
          resolve();
        }
      }, 1000);
    });

    setIsStarting(true);
    try {
      const title = streamTitle.trim() || "Mobile Live Stream";
      const streamId = `mobile-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

      const stream: LiveStream = {
        id: streamId,
        title,
        category: StreamCategory.irl,
        streamer: identity.getPrincipal(),
        startTime: BigInt(Date.now() * 1_000_000),
        viewerCount: BigInt(0),
        isLive: true,
        thumbnailUrl:
          "/assets/generated/live-indicator-icon-transparent.dim_32x32.png",
        chatMessages: [],
        engagementScore: BigInt(0),
        isPromoted: false,
        is4K: false,
        isUltraLowLatency: true,
        hasAds: profile?.adOptIn ?? false,
        source: StreamSource.rtmp,
        coHosts: [],
        streamUrl: "",
        rtmpUrl: "",
        lastHeartbeat: BigInt(Date.now() * 1_000_000),
      };

      // Register the stream — camera is already confirmed active above
      await registerRtmpMutation.mutateAsync(stream);

      // Send initial keep-alive with streamKey
      await updateRtmpStatus
        .mutateAsync({ streamId, streamKey })
        .catch(() => {});

      // Start keep-alive polling every 10s
      keepAliveRef.current = setInterval(() => {
        const sid = activeStreamIdRef.current;
        const key = activeStreamKeyRef.current;
        if (sid && key) {
          updateRtmpMutateRef.current({ streamId: sid, streamKey: key });
        }
      }, 10_000);

      setActiveStreamId(streamId);
      setActiveStreamKey(streamKey);
      setIsLive(true);
      toast.success("🔴 You're LIVE on Rush!");

      if (enableTwitch || enableYoutube || enableKick) {
        setTimeout(() => {
          toast.info(
            "Simulcast enabled — remember to also start streaming in your platforms.",
          );
        }, 2000);
      }
    } catch (err) {
      console.error("Failed to go live:", err);
      toast.error("Failed to start stream. Please try again.");
    } finally {
      setIsStarting(false);
    }
  };

  const handleStopStream = async () => {
    // Stop keep-alive polling
    if (keepAliveRef.current) {
      clearInterval(keepAliveRef.current);
      keepAliveRef.current = null;
    }
    // Stop camera
    await stopCamera();
    // End stream
    if (activeStreamId) {
      try {
        await endStreamMutation.mutateAsync(activeStreamId);
        try {
          await setStreamOfflineMutation.mutateAsync(activeStreamId);
        } catch {
          try {
            await setStreamOfflineMutation.mutateAsync(activeStreamId);
          } catch {
            // non-fatal
          }
        }
      } catch {
        // non-fatal
      }
    }
    setIsLive(false);
    setActiveStreamId(null);
    setActiveStreamKey(null);
    toast.success("Stream ended");
  };

  const handleSaveSimulcast = async () => {
    try {
      await saveSimulcast.mutateAsync({
        twitchKey,
        youtubeKey,
        kickKey,
        enableTwitch,
        enableYoutube,
        enableKick,
      });
      toast.success("Simulcast config saved!");
      if (enableTwitch || enableYoutube || enableKick) {
        toast.info(
          "Tip: Also paste your Rush stream key into OBS/Streamlabs to deliver simulcast.",
        );
      }
    } catch {
      toast.error("Failed to save simulcast config");
    }
  };

  const simulcastActive = enableTwitch || enableYoutube || enableKick;

  // ── Live viewer count polling (while stream is active) ────────────────────
  const { data: liveStreamData } = useGetLiveStream(activeStreamId ?? "");
  const liveViewerCount =
    isLive && liveStreamData ? Number(liveStreamData.viewerCount) : 0;

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <div className="bg-card border-b px-4 py-5 flex items-center gap-3">
        <div className="p-2 rounded-xl bg-primary/10">
          <Smartphone className="h-6 w-6 text-primary" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-foreground">
            Mobile Broadcast
          </h1>
          <p className="text-sm text-muted-foreground">
            Go live from your phone camera
          </p>
        </div>
        {isLive && (
          <Badge className="ml-auto bg-destructive text-destructive-foreground animate-pulse px-3 py-1">
            🔴 LIVE
          </Badge>
        )}
      </div>

      <div className="px-4 py-5 space-y-5">
        {/* Camera enable error — rich card with retry */}
        {cameraEnableError && (
          <div
            data-ocid="mobile_stream.camera_error_state"
            className="rounded-2xl border border-destructive/50 bg-destructive/10 p-4 flex flex-col gap-3"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-destructive">
                  Camera Error
                </p>
                {/* Raw browser error in monospace so users can report the exact message */}
                <p className="text-xs font-mono break-all text-muted-foreground mt-1 leading-relaxed bg-destructive/10 rounded-lg px-2 py-1.5 border border-destructive/20">
                  {cameraEnableError}
                </p>
                <p className="text-xs text-muted-foreground mt-2">
                  If your browser already allows camera access, try refreshing
                  the page or using a different browser.
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              className="w-full h-10 gap-2 border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive rounded-xl text-sm font-semibold"
              data-ocid="mobile_stream.camera_retry_button"
              onClick={async () => {
                setCameraEnableError(null);
                // retryCamera() returns { success, error } directly — read synchronously.
                const result = await retryCamera();
                console.error("[MobileStreamPage] retryCamera result:", result);
                if (!result.success) {
                  const msg = result.error
                    ? result.error.message
                    : "Camera setup failed — please check your device settings and try again.";
                  setCameraEnableError(msg);
                }
              }}
              disabled={isCameraLoading}
            >
              {isCameraLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Retrying…
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4" />
                  Retry Camera
                </>
              )}
            </Button>
          </div>
        )}

        {/* Camera Preview — video element ALWAYS in the DOM with real dimensions.
         * This is critical: the stream cannot attach to a zero-size or off-screen
         * element. When camera is inactive we show a placeholder overlay ON TOP
         * of the video area — we never reposition or hide the containing element. */}
        <Card className="border-border shadow-sm overflow-hidden">
          <CardContent className="p-0 relative">
            <div
              className={`relative bg-black ${
                orientation === "vertical"
                  ? "aspect-[9/16] max-h-[70vh]"
                  : "aspect-video"
              } overflow-hidden`}
            >
              {/* Video element — ALWAYS rendered, always has real dimensions */}
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                crossOrigin="anonymous"
                className={`w-full h-full object-cover ${
                  currentFacingMode === "user" ? "scale-x-[-1]" : ""
                }`}
                data-ocid="mobile_stream.camera_preview"
              />
              <canvas ref={canvasRef} className="hidden" />

              {/* Placeholder overlay — shown OVER the video when camera is off.
               * Uses absolute positioning on the OVERLAY, not the video container. */}
              {!isCameraActive && !isLive && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-black/90">
                  <div className="p-4 rounded-full bg-muted/20 border border-border/40">
                    <Camera className="h-10 w-10 text-muted-foreground" />
                  </div>
                  <div className="text-center space-y-1 px-6">
                    <p className="text-sm font-semibold text-foreground">
                      Camera Preview
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Tap <strong>Enable Camera</strong> below to see your live
                      preview before going live.
                    </p>
                  </div>
                </div>
              )}

              {/* Status badge overlay */}
              <div className="absolute top-3 left-3 flex items-center gap-2">
                {isLive ? (
                  <Badge className="bg-destructive text-destructive-foreground animate-pulse gap-1 text-xs">
                    <Radio className="h-3 w-3" />
                    LIVE
                  </Badge>
                ) : isCameraActive ? (
                  <Badge className="bg-black/60 text-white gap-1 text-xs border border-white/20">
                    <Camera className="h-3 w-3" />
                    Preview
                  </Badge>
                ) : null}
              </div>

              {/* ── Live viewer count overlay (top-right) ─────────── */}
              {isLive && (
                <div
                  data-ocid="mobile_stream.viewer_count_overlay"
                  className="absolute top-3 right-3 flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-black/70 border border-primary/40"
                >
                  <Eye className="h-3.5 w-3.5 text-primary" />
                  <span className="text-xs font-bold text-primary tabular-nums">
                    {liveViewerCount.toLocaleString()}
                  </span>
                </div>
              )}

              {/* ── Camera flip button — visible when camera active and device has multiple cameras ── */}
              {(isCameraActive || isLive) && !hasSingleCamera && (
                <div className="absolute bottom-4 right-4 flex flex-col items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={`Switch to ${currentFacingMode === "environment" ? "front" : "rear"} camera`}
                    data-ocid="mobile_stream.switch_camera_button"
                    onClick={handleSwitchCamera}
                    disabled={isCameraLoading || isCameraSwitching}
                    className="h-12 w-12 rounded-full bg-black/70 border border-white/25 flex items-center justify-center text-white hover:bg-black/90 active:scale-95 transition-all disabled:opacity-50 shadow-lg"
                  >
                    {isCameraSwitching ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <FlipHorizontal className="h-5 w-5" />
                    )}
                  </button>
                  <span className="text-[10px] font-semibold text-white/80 bg-black/60 px-1.5 py-0.5 rounded-full tracking-wide">
                    {isCameraSwitching
                      ? "Switching…"
                      : currentFacingMode === "environment"
                        ? "REAR"
                        : "FRONT"}
                  </span>
                </div>
              )}

              {/* ── Mute/unmute button — bottom-left, visible when camera active ── */}
              {(isCameraActive || isLive) && (
                <div className="absolute bottom-4 left-4 flex flex-col items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={
                      isMuted ? "Unmute microphone" : "Mute microphone"
                    }
                    data-ocid="mobile_stream.mute_toggle"
                    onClick={handleToggleMute}
                    className={`h-12 w-12 rounded-full border flex items-center justify-center transition-all active:scale-95 shadow-lg ${
                      isMuted
                        ? "bg-destructive/90 border-destructive/60 text-white"
                        : "bg-black/70 border-white/25 text-white hover:bg-black/90"
                    }`}
                  >
                    {isMuted ? (
                      <MicOff className="h-5 w-5" />
                    ) : (
                      <Mic className="h-5 w-5" />
                    )}
                  </button>
                  <span className="text-[10px] font-semibold text-white/80 bg-black/60 px-1.5 py-0.5 rounded-full tracking-wide">
                    {isMuted ? "MUTED" : "MIC"}
                  </span>
                </div>
              )}

              {/* ── Live countdown timer — bottom-center, only when live ── */}
              {isLive && (
                <div
                  data-ocid="mobile_stream.live_timer"
                  className="absolute bottom-4 left-0 right-0 flex justify-center pointer-events-none"
                >
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/70 border border-primary/40">
                    <Timer className="h-3.5 w-3.5 text-primary" />
                    <span className="text-xs font-bold text-primary tabular-nums font-mono">
                      {formatDuration(liveSeconds)}
                    </span>
                  </div>
                </div>
              )}

              {/* Camera ready indicator */}
              {isCameraActive && !isLive && (
                <div className="absolute bottom-3 left-0 right-0 flex justify-center px-16">
                  <div
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/60 border border-green-500/50 text-xs text-green-400 font-medium"
                    data-ocid="mobile_stream.camera_ready_indicator"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Camera Ready — tap Go Live to start broadcasting
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Section 1 — Go Live Now */}
        <Card className="border-border shadow-sm overflow-hidden">
          <CardHeader className="bg-muted/30 pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Radio className="h-5 w-5 text-primary" />
              Go Live Now
              <Badge
                variant="outline"
                className={`ml-auto text-xs font-semibold ${
                  isLive
                    ? "border-destructive text-destructive"
                    : "border-muted-foreground text-muted-foreground"
                }`}
              >
                {isLive ? "● Live" : "○ Offline"}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4 space-y-5">
            {/* Stream Title */}
            {!isLive && (
              <div className="space-y-2">
                <Label className="text-sm font-semibold">Stream Title</Label>
                <Input
                  data-ocid="mobile_stream.title_input"
                  placeholder="Enter a title for your stream…"
                  value={streamTitle}
                  onChange={(e) => setStreamTitle(e.target.value)}
                  className="h-11"
                />
              </div>
            )}

            {/* ── Step 1: Camera toggle (must happen BEFORE going live) ─── */}
            {!isLive && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-semibold flex items-center gap-1.5">
                    <Camera className="h-4 w-4 text-primary" />
                    Step 1 — Enable Camera Preview
                  </Label>
                  {isCameraActive && (
                    <Badge className="bg-green-500/15 text-green-600 border border-green-500/30 text-xs gap-1">
                      <CheckCircle2 className="h-3 w-3" />
                      Ready
                    </Badge>
                  )}
                </div>

                <Button
                  type="button"
                  variant={isCameraActive ? "outline" : "secondary"}
                  onClick={handleToggleCamera}
                  disabled={isCameraLoading}
                  className="w-full h-12 gap-2 text-sm font-medium rounded-xl"
                  data-ocid="mobile_stream.camera_toggle"
                >
                  {isCameraLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Loading camera…
                    </>
                  ) : isCameraActive ? (
                    <>
                      <Camera className="h-4 w-4" />
                      Stop Preview
                    </>
                  ) : (
                    <>
                      <Camera className="h-4 w-4" />
                      Enable Camera
                    </>
                  )}
                </Button>

                {/* Instruction message */}
                {!isCameraActive && !cameraError && (
                  <p className="text-xs text-muted-foreground text-center">
                    Tap <strong>Enable Camera</strong> to allow access to your
                    camera and see a preview before going live.
                  </p>
                )}
              </div>
            )}

            {/* ── Step 2: Go Live / Stop Stream button ─────────────────── */}
            {!isLive ? (
              <div className="space-y-2">
                {isCameraActive && (
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
                    <span className="text-green-600 font-medium">
                      Camera is live and previewing.
                    </span>{" "}
                    Tap Go Live to broadcast.
                  </p>
                )}
                <Button
                  data-ocid="mobile_stream.primary_button"
                  type="button"
                  onClick={handleGoLive}
                  disabled={isStarting || !isCameraActive}
                  className="w-full h-14 text-lg font-bold rounded-2xl shadow-md transition-all bg-primary hover:bg-primary/90 text-primary-foreground disabled:opacity-50"
                >
                  {isStarting ? (
                    <>
                      <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                      Going Live…
                    </>
                  ) : (
                    <>
                      <Radio className="h-5 w-5 mr-2" />
                      {isCameraActive ? "Go Live" : "Enable Camera First"}
                    </>
                  )}
                </Button>
                {!isCameraActive && (
                  <p className="text-xs text-center text-muted-foreground">
                    You must enable your camera before you can go live.
                  </p>
                )}
              </div>
            ) : (
              <Button
                data-ocid="mobile_stream.stop_button"
                type="button"
                onClick={handleStopStream}
                disabled={endStreamMutation.isPending}
                className="w-full h-14 text-lg font-bold rounded-2xl shadow-md bg-destructive hover:bg-destructive/90 text-destructive-foreground"
              >
                {endStreamMutation.isPending ? (
                  <>
                    <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                    Ending…
                  </>
                ) : (
                  <>
                    <Radio className="h-5 w-5 mr-2" />
                    Stop Stream
                  </>
                )}
              </Button>
            )}

            {/* Orientation Toggle */}
            <div className="space-y-2">
              <Label className="text-sm font-semibold">Orientation</Label>
              <div className="grid grid-cols-2 gap-2">
                {(["vertical", "horizontal"] as const).map((o) => (
                  <button
                    key={o}
                    data-ocid={`mobile_stream.orientation_${o}`}
                    type="button"
                    onClick={() => setOrientation(o)}
                    className={`flex items-center justify-center gap-2 h-11 rounded-xl border text-sm font-medium transition-colors ${
                      orientation === o
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-background text-muted-foreground hover:border-primary/50"
                    }`}
                  >
                    <span
                      className={`text-lg ${o === "vertical" ? "rotate-0" : "rotate-90"}`}
                    >
                      📱
                    </span>
                    {o === "vertical" ? "Vertical (9:16)" : "Horizontal (16:9)"}
                  </button>
                ))}
              </div>
            </div>

            {/* Stream Key */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-semibold">Your Stream Key</Label>
                <button
                  data-ocid="mobile_stream.generate_key_button"
                  type="button"
                  onClick={handleGenerateKey}
                  disabled={generateKey.isPending}
                  className="flex items-center gap-1 text-xs text-primary hover:underline"
                >
                  <RotateCcw className="h-3 w-3" />
                  {streamKey ? "Regenerate" : "Generate Key"}
                </button>
              </div>
              <div className="flex gap-2">
                <Input
                  data-ocid="mobile_stream.stream_key_input"
                  type="password"
                  readOnly
                  value={streamKey ?? ""}
                  placeholder="Generate a stream key first…"
                  className="font-mono text-sm bg-muted/50"
                />
                <Button
                  data-ocid="mobile_stream.copy_key_button"
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => streamKey && copyToClipboard(streamKey, "key")}
                  disabled={!streamKey}
                  className="shrink-0 h-10 w-10"
                  aria-label="Copy stream key"
                >
                  {copiedField === "key" ? (
                    <Check className="h-4 w-4 text-primary" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>

            {/* Server URL */}
            <div className="space-y-2">
              <Label className="text-sm font-semibold">Server URL</Label>
              <div className="flex gap-2">
                <Input
                  data-ocid="mobile_stream.server_url_input"
                  readOnly
                  value={serverUrl ?? "rtmp://live.rushstream.app/live"}
                  placeholder="Loading server URL…"
                  className="font-mono text-sm bg-muted/50"
                />
                <Button
                  data-ocid="mobile_stream.copy_url_button"
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => serverUrl && copyToClipboard(serverUrl, "url")}
                  disabled={!serverUrl}
                  className="shrink-0 h-10 w-10"
                  aria-label="Copy server URL"
                >
                  {copiedField === "url" ? (
                    <Check className="h-4 w-4 text-primary" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
              {isLive && (
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <Info className="h-3 w-3" />
                  Paste these into your streaming app to send video
                </p>
              )}
            </div>

            {/* Pro Overlays Toggle */}
            <div className="space-y-3 pt-1 border-t border-border/60">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-secondary" />
                  <span className="text-sm font-semibold">Pro Overlays</span>
                  <Badge
                    variant="outline"
                    className="text-xs border-secondary/50 text-secondary"
                  >
                    PRO
                  </Badge>
                </div>
                <Switch
                  data-ocid="mobile_stream.overlays_toggle"
                  checked={showOverlays}
                  onCheckedChange={setShowOverlays}
                />
              </div>
              {showOverlays && (
                <div className="grid grid-cols-2 gap-2">
                  {OVERLAYS.map((o) => (
                    <button
                      key={o.id}
                      data-ocid={`mobile_stream.overlay_${o.id}`}
                      type="button"
                      onClick={() =>
                        setEnabledOverlays((prev) => {
                          const next = new Set(prev);
                          next.has(o.id) ? next.delete(o.id) : next.add(o.id);
                          return next;
                        })
                      }
                      className={`flex items-center gap-2 h-10 px-3 rounded-xl border text-sm transition-colors ${
                        enabledOverlays.has(o.id)
                          ? "border-secondary bg-secondary/10 text-secondary"
                          : "border-border bg-background text-muted-foreground hover:border-secondary/50"
                      }`}
                    >
                      {enabledOverlays.has(o.id) && (
                        <Check className="h-3.5 w-3.5 shrink-0" />
                      )}
                      <span className="truncate">{o.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Effects Panel */}
            <div className="space-y-3 pt-1 border-t border-border/60">
              <Label className="text-sm font-semibold">Effects</Label>
              <div className="grid grid-cols-4 gap-2">
                {EFFECTS.map((effect) => (
                  <button
                    key={effect.id}
                    data-ocid={`mobile_stream.effect_${effect.id}`}
                    type="button"
                    onClick={() => setActiveEffect(effect.id)}
                    className={`flex flex-col items-center gap-1 py-3 rounded-xl border text-xs font-medium transition-colors ${
                      activeEffect === effect.id
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border bg-background text-muted-foreground hover:border-primary/40"
                    }`}
                  >
                    <span className="text-xl">{effect.emoji}</span>
                    {effect.label}
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Section 2 — Multi-Platform Simulcast */}
        <Card className="border-border shadow-sm overflow-hidden">
          <CardHeader className="bg-muted/30 pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Wifi className="h-5 w-5 text-secondary" />
              Multi-Platform Simulcast
              {simulcastActive && (
                <Badge className="ml-auto bg-secondary/20 text-secondary border border-secondary/30 text-xs">
                  ✓ Simulcast Active
                </Badge>
              )}
            </CardTitle>
            <p className="text-sm text-muted-foreground mt-0.5">
              Stream Everywhere at Once — Twitch, YouTube, and Kick
              simultaneously
            </p>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            {simulcastActive && (
              <div className="rounded-xl border border-primary/30 bg-primary/5 px-4 py-3 text-sm text-muted-foreground flex items-start gap-2">
                <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <span>
                  Simulcast requires OBS or a similar app. Paste your{" "}
                  <strong>Rush stream key</strong> into OBS, then add your
                  platform keys as additional outputs.
                </span>
              </div>
            )}

            <PlatformCard
              id="twitch"
              emoji="🟣"
              name="Twitch"
              enabled={enableTwitch}
              onToggle={setEnableTwitch}
              streamKey={twitchKey}
              onKeyChange={setTwitchKey}
              placeholder="paste-twitch-stream-key"
            />
            <PlatformCard
              id="youtube"
              emoji="🔴"
              name="YouTube"
              enabled={enableYoutube}
              onToggle={setEnableYoutube}
              streamKey={youtubeKey}
              onKeyChange={setYoutubeKey}
              placeholder="paste-youtube-stream-key"
            />
            <PlatformCard
              id="kick"
              emoji="🟢"
              name="Kick"
              enabled={enableKick}
              onToggle={setEnableKick}
              streamKey={kickKey}
              onKeyChange={setKickKey}
              placeholder="paste-kick-stream-key"
            />

            <Button
              data-ocid="mobile_stream.save_simulcast_button"
              type="button"
              className="w-full h-12 font-semibold bg-secondary hover:bg-secondary/90 text-secondary-foreground rounded-xl"
              onClick={handleSaveSimulcast}
              disabled={saveSimulcast.isPending}
            >
              {saveSimulcast.isPending ? "Saving…" : "Save Simulcast Config"}
            </Button>
          </CardContent>
        </Card>
      </div>
      {countdownActive && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70">
          <span className="text-9xl font-black text-orange-500 drop-shadow-[0_0_30px_rgba(255,165,0,0.9)]">
            {countdownValue > 0 ? countdownValue : "GO!"}
          </span>
        </div>
      )}
    </div>
  );
}

interface PlatformCardProps {
  id: string;
  emoji: string;
  name: string;
  enabled: boolean;
  onToggle: (v: boolean) => void;
  streamKey: string;
  onKeyChange: (v: string) => void;
  placeholder: string;
}

function PlatformCard({
  id,
  emoji,
  name,
  enabled,
  onToggle,
  streamKey,
  onKeyChange,
  placeholder,
}: PlatformCardProps) {
  return (
    <div
      className={`rounded-2xl border p-4 space-y-3 transition-colors ${
        enabled ? "border-primary/40 bg-primary/5" : "border-border bg-muted/20"
      }`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="text-2xl">{emoji}</span>
          <span className="font-semibold text-foreground">{name}</span>
          {enabled && (
            <Badge className="text-xs bg-primary/15 text-primary border border-primary/30">
              Enabled
            </Badge>
          )}
        </div>
        <Switch
          data-ocid={`mobile_stream.${id}_toggle`}
          checked={enabled}
          onCheckedChange={onToggle}
        />
      </div>
      <div className="space-y-1.5">
        <Label className="text-xs text-muted-foreground">Stream Key</Label>
        <Input
          data-ocid={`mobile_stream.${id}_key_input`}
          type="password"
          value={streamKey}
          onChange={(e) => onKeyChange(e.target.value)}
          placeholder={placeholder}
          className="font-mono text-sm h-10 bg-background"
        />
      </div>
    </div>
  );
}
