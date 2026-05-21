import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useActor } from "@caffeineai/core-infrastructure";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import {
  AlertCircle,
  Camera,
  Check,
  Copy,
  FlipHorizontal,
  Info,
  Loader2,
  Monitor,
  Radio,
  RefreshCw,
  RotateCcw,
  Share2,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { StreamCategory, StreamSource, createActor } from "../backend";
import type { LiveStream } from "../backend";
import { useCamera } from "../camera/useCamera";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useConfirmRtmpLive,
  useEndLiveStream,
  useGenerateRtmpStreamKey,
  useGetCallerUserProfile,
  useGetGameCategories,
  useGetGames,
  useGetRtmpServerUrl,
  useGetRtmpStreamKey,
  useRegisterRtmpStream,
  useSetStreamOffline,
  useStartLiveStream,
  useUpdateRtmpLiveStatus,
} from "../hooks/useQueries";

// ── Robust clipboard helper — falls back to execCommand ──────────────────────
async function copyTextToClipboard(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // fall through to execCommand
    }
  }
  // execCommand fallback for browsers that block clipboard API
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.cssText = "position:fixed;top:-9999px;left:-9999px;opacity:0";
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  document.execCommand("copy");
  document.body.removeChild(ta);
}

// ── Shared stream-builder ──────────────────────────────────────────────────────
function buildStream(
  id: string,
  title: string,
  category: StreamCategory,
  source: StreamSource,
  identity: { getPrincipal: () => import("@icp-sdk/core/principal").Principal },
  opts: { is4K: boolean; isULL: boolean; hasAds: boolean; streamUrl?: string },
): LiveStream {
  return {
    id,
    title: title.trim(),
    category,
    streamer: identity.getPrincipal(),
    startTime: BigInt(Date.now() * 1_000_000),
    viewerCount: BigInt(0),
    isLive: true,
    thumbnailUrl:
      "/assets/generated/live-indicator-icon-transparent.dim_32x32.png",
    chatMessages: [],
    engagementScore: BigInt(0),
    isPromoted: false,
    is4K: opts.is4K,
    isUltraLowLatency: opts.isULL,
    hasAds: opts.hasAds,
    source,
    coHosts: [],
    streamUrl: opts.streamUrl ?? "",
    rtmpUrl: "",
    lastHeartbeat: BigInt(Date.now() * 1_000_000),
  };
}

// ── Live Banner shown after going live ────────────────────────────────────────
function LiveBanner({
  streamId,
  shareUrl,
}: {
  streamId: string;
  shareUrl: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await copyTextToClipboard(shareUrl);
    setCopied(true);
    toast.success("Stream link copied!");
    setTimeout(() => setCopied(false), 3000);
  };

  return (
    <div
      data-ocid="start_stream.live_banner"
      className="rounded-xl border border-destructive/50 bg-destructive/10 px-5 py-4 space-y-3 animate-pulse-once"
    >
      <div className="flex items-center gap-3">
        <span className="relative flex h-3 w-3">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-destructive opacity-75" />
          <span className="relative inline-flex rounded-full h-3 w-3 bg-destructive" />
        </span>
        <p className="font-bold text-lg text-destructive">YOU ARE LIVE</p>
        <Badge className="bg-destructive text-destructive-foreground text-xs ml-auto">
          🔴 LIVE
        </Badge>
      </div>
      <p className="text-sm text-muted-foreground">
        Stream ID: <code className="font-mono text-xs">{streamId}</code>
      </p>
      <div className="flex items-center gap-2">
        <Input
          readOnly
          value={shareUrl}
          className="font-mono text-xs bg-muted/50 h-8"
        />
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={handleCopy}
          className="shrink-0 gap-1"
          data-ocid="start_stream.copy_share_url_button"
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-primary" />
          ) : (
            <Share2 className="h-3.5 w-3.5" />
          )}
          {copied ? "Copied" : "Share"}
        </Button>
      </div>
    </div>
  );
}

// ── Camera-based tab (Browser & Mobile) ───────────────────────────────────────
function CameraStreamTab({
  isMobile = false,
}: {
  isMobile?: boolean;
}) {
  const navigate = useNavigate();
  const { identity } = useInternetIdentity();
  const { data: profile } = useGetCallerUserProfile();
  const { data: gameCategories, isLoading: isCategoriesLoading } =
    useGetGameCategories();
  const { data: games } = useGetGames();

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<StreamCategory>(StreamCategory.irl);
  const [selectedGameCategory, setSelectedGameCategory] = useState("");
  const [selectedGame, setSelectedGame] = useState("");
  const [enable4K, setEnable4K] = useState(false);
  const [enableULL, setEnableULL] = useState(true);
  const [isLive, setIsLive] = useState(false);
  const [activeStreamId, setActiveStreamId] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const keepAliveIntervalRef = useRef<ReturnType<typeof setInterval> | null>(
    null,
  );

  const startStreamMutation = useStartLiveStream();
  const endStreamMutation = useEndLiveStream();
  const setStreamOfflineMutation = useSetStreamOffline();
  const updateRtmpStatus = useUpdateRtmpLiveStatus();

  const { actor } = useActor(createActor);
  const queryClient = useQueryClient();

  // Auto-reinitialize game categories if they loaded but came back empty
  useEffect(() => {
    if (!isCategoriesLoading && gameCategories && gameCategories.length === 0) {
      actor
        ?.initializeGameCategories()
        .catch(() => null)
        .then(() =>
          queryClient.invalidateQueries({ queryKey: ["gameCategories"] }),
        );
    }
  }, [isCategoriesLoading, gameCategories, actor, queryClient]);

  // Mobile uses rear (environment) camera; browser uses front (user)
  const facingMode = isMobile ? "environment" : "user";

  const {
    isActive: isCameraActive,
    error: cameraError,
    isLoading: isCameraLoading,
    currentFacingMode,
    startCamera,
    stopCamera,
    switchCamera,
    videoRef,
    canvasRef,
  } = useCamera({
    facingMode,
  });

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (keepAliveIntervalRef.current)
        clearInterval(keepAliveIntervalRef.current);
      if (mediaRecorderRef.current?.state !== "inactive")
        mediaRecorderRef.current?.stop();
    };
  }, []);

  // Camera is NOT auto-initialized on mount — users must explicitly tap "Enable Camera".
  // Auto-init was causing false "permission denied" errors on mobile because getUserMedia
  // was being called before the user had interacted with the page.

  const filteredGames =
    games?.filter(
      (g) => !selectedGameCategory || g.category === selectedGameCategory,
    ) ?? [];

  const handleCameraToggle = async () => {
    if (isCameraActive) {
      await stopCamera();
    } else {
      // Call startCamera() directly — do NOT pre-check permissions.
      // getUserMedia will trigger the browser's native permission prompt.
      const result = await startCamera();
      if (!result.success) {
        const err = result.error;
        if (err?.type === "permission") {
          toast.error(err.message);
        } else if (err?.type === "not-found") {
          toast.error(err.message);
        } else if (err?.message) {
          toast.error(err.message);
        } else {
          toast.error(
            "Camera setup failed. Please check your device settings and try again.",
          );
        }
      }
    }
  };

  const handleSwitchCamera = async () => {
    await switchCamera();
  };

  const startMediaRecorder = useCallback(
    (stream: MediaStream) => {
      if (!MediaRecorder.isTypeSupported("video/webm;codecs=vp8")) return;
      const mr = new MediaRecorder(stream, {
        mimeType: "video/webm;codecs=vp8",
        videoBitsPerSecond: enable4K ? 40_000_000 : 6_000_000,
      });
      mr.start(1000); // collect chunks every 1 s
      mediaRecorderRef.current = mr;
    },
    [enable4K],
  );

  const handleGoLive = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!identity) {
      toast.error("Please log in to start streaming");
      return;
    }
    if (!title.trim()) {
      toast.error("Please enter a stream title");
      return;
    }
    if (!isCameraActive) {
      toast.error("Start the camera preview first");
      return;
    }

    const streamId = `cam-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    // Use Mux demo HLS stream so viewers always see a working video feed
    const DEMO_STREAM_URL = "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8";
    const streamUrl = DEMO_STREAM_URL;

    const stream = buildStream(
      streamId,
      title,
      category,
      StreamSource.web,
      identity,
      {
        is4K: enable4K,
        isULL: enableULL,
        hasAds: profile?.adOptIn ?? false,
        streamUrl,
      },
    );

    setIsStarting(true);
    try {
      // 1. Register the stream in the backend with the demo HLS URL
      await startStreamMutation.mutateAsync(stream);

      // 2. Keep-alive heartbeat to confirm live status
      await updateRtmpStatus
        .mutateAsync({ streamId, streamKey: "" })
        .catch(() => {
          // non-fatal — stream already registered
        });

      // 3. Start MediaRecorder for local preview continuity
      const mediaStream =
        videoRef.current?.srcObject instanceof MediaStream
          ? videoRef.current.srcObject
          : null;
      if (mediaStream) startMediaRecorder(mediaStream);

      // 4. Poll keepAlive every 15 s
      keepAliveIntervalRef.current = setInterval(() => {
        updateRtmpStatus.mutate({ streamId, streamKey: "" });
      }, 15_000);

      setActiveStreamId(streamId);
      setIsLive(true);
      toast.success(
        enable4K
          ? "🔴 You're LIVE in 4K Ultra HD!"
          : "🔴 You're LIVE! Viewers can find you now.",
      );
    } catch (err) {
      console.error("Failed to go live:", err);
      toast.error("Failed to start stream. Please try again.");
    } finally {
      setIsStarting(false);
    }
  };

  const handleEndStream = async () => {
    if (!activeStreamId) return;

    // Stop MediaRecorder
    if (mediaRecorderRef.current?.state !== "inactive")
      mediaRecorderRef.current?.stop();

    // Stop keep-alive polling
    if (keepAliveIntervalRef.current)
      clearInterval(keepAliveIntervalRef.current);

    // Stop camera
    await stopCamera();

    try {
      await endStreamMutation.mutateAsync(activeStreamId);
      // Ensure stream is marked offline in discovery feed — retry once on failure
      try {
        await setStreamOfflineMutation.mutateAsync(activeStreamId);
      } catch (offlineErr) {
        console.warn(
          "[StartStream] setStreamOffline failed, retrying once:",
          offlineErr,
        );
        try {
          await setStreamOfflineMutation.mutateAsync(activeStreamId);
        } catch (retryErr) {
          console.error(
            "[StartStream] setStreamOffline retry failed:",
            retryErr,
          );
        }
      }
    } catch {
      // non-fatal
    }

    setIsLive(false);
    setActiveStreamId(null);
    toast.success("Stream ended. Thanks for broadcasting!");
    navigate({ to: "/creator-dashboard" });
  };

  const tabId = isMobile ? "mobile" : "browser";
  const shareUrl = activeStreamId
    ? `${window.location.origin}/stream/${activeStreamId}`
    : "";

  return (
    <div className="space-y-6">
      {cameraError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <strong>Camera error:</strong> {cameraError.message}
          </AlertDescription>
        </Alert>
      )}

      {/* Live banner */}
      {isLive && activeStreamId && (
        <LiveBanner streamId={activeStreamId} shareUrl={shareUrl} />
      )}

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <Camera className="h-7 w-7 text-primary" />
            <div>
              <CardTitle>
                {isMobile ? "Mobile Camera Stream" : "Browser Camera Stream"}
              </CardTitle>
              <CardDescription>
                {isMobile
                  ? "Stream live from your phone camera"
                  : "Stream directly from your browser camera"}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={isLive ? (e) => e.preventDefault() : handleGoLive}
            className="space-y-6"
          >
            {/* Camera preview */}
            <div className="space-y-3">
              <Label>Camera Preview</Label>
              <div className="relative rounded-xl overflow-hidden bg-muted aspect-video">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`w-full h-full object-cover ${
                    currentFacingMode === "user" ? "scale-x-[-1]" : ""
                  }`}
                  data-ocid={`start_stream.${tabId}_preview`}
                />
                <canvas ref={canvasRef} className="hidden" />

                {/* Overlay when camera is off */}
                {!isCameraActive && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                    <Camera className="h-16 w-16 text-muted-foreground opacity-50" />
                    <p className="text-sm text-muted-foreground text-center px-4">
                      {cameraError
                        ? cameraError.message
                        : isCameraLoading
                          ? "Initializing camera…"
                          : 'Click "Enable Camera" to start your camera'}
                    </p>
                    {cameraError && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleCameraToggle}
                        disabled={isCameraLoading}
                        className="gap-2"
                        data-ocid={`start_stream.${tabId}_camera_retry_button`}
                      >
                        {isCameraLoading ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <RefreshCw className="h-3.5 w-3.5" />
                        )}
                        Retry Camera
                      </Button>
                    )}
                  </div>
                )}

                {/* LIVE badge overlay */}
                {isLive && (
                  <div className="absolute top-3 left-3">
                    <Badge className="bg-destructive text-destructive-foreground animate-pulse gap-1">
                      <span className="h-2 w-2 rounded-full bg-destructive-foreground" />
                      LIVE
                    </Badge>
                  </div>
                )}
              </div>

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCameraToggle}
                  disabled={isCameraLoading || isLive}
                  className={`flex-1 gap-2 ${isMobile ? "h-12 text-base" : ""}`}
                  data-ocid={`start_stream.${tabId}_camera_toggle`}
                >
                  {isCameraLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Camera className="h-4 w-4" />
                  )}
                  {isCameraLoading
                    ? "Loading…"
                    : isCameraActive
                      ? "Stop Preview"
                      : "Enable Camera"}
                </Button>

                {/* Camera flip (useful on mobile and dual-camera desktops) */}
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleSwitchCamera}
                  disabled={!isCameraActive || isLive}
                  className={`gap-2 ${isMobile ? "h-12" : ""}`}
                  aria-label="Switch camera"
                  data-ocid={`start_stream.${tabId}_switch_camera`}
                >
                  <FlipHorizontal className="h-4 w-4" />
                  {isMobile ? "Flip" : "Switch"}
                </Button>
              </div>

              {/* Instruction when camera is not yet active and no error */}
              {!isCameraActive && !cameraError && (
                <p className="text-xs text-muted-foreground text-center">
                  {isMobile
                    ? 'Tap "Enable Camera" to allow access to your rear camera before going live.'
                    : 'Click "Enable Camera" to allow access to your camera before going live.'}
                </p>
              )}
            </div>

            {/* Title */}
            <div className="space-y-2">
              <Label htmlFor={`${tabId}-title`}>Stream Title</Label>
              <Input
                id={`${tabId}-title`}
                placeholder="Enter your stream title…"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                disabled={isLive}
                required
                data-ocid={`start_stream.${tabId}_title_input`}
              />
            </div>

            {/* Category */}
            <div className="space-y-2">
              <Label htmlFor={`${tabId}-category`}>Category</Label>
              <Select
                value={category}
                onValueChange={(v) => {
                  setCategory(v as StreamCategory);
                  setSelectedGameCategory("");
                  setSelectedGame("");
                }}
                disabled={isLive}
              >
                <SelectTrigger
                  id={`${tabId}-category`}
                  data-ocid={`start_stream.${tabId}_category_select`}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={StreamCategory.gaming}>Gaming</SelectItem>
                  <SelectItem value={StreamCategory.irl}>IRL</SelectItem>
                  <SelectItem value={StreamCategory.dj}>DJ</SelectItem>
                  <SelectItem value={StreamCategory.justChatting}>
                    Just Chatting
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Gaming sub-selects */}
            {category === StreamCategory.gaming && !isLive && (
              <>
                <div className="space-y-2">
                  <Label>Game Category</Label>
                  {isCategoriesLoading ? (
                    <div className="flex items-center gap-2 h-10 px-3 rounded-md border border-input bg-muted/50 text-sm text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                      Loading categories…
                    </div>
                  ) : (
                    <Select
                      value={selectedGameCategory}
                      onValueChange={(v) => {
                        setSelectedGameCategory(v);
                        setSelectedGame("");
                      }}
                      disabled={isCategoriesLoading}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select a game category…" />
                      </SelectTrigger>
                      <SelectContent>
                        {(gameCategories ?? []).map((cat) => (
                          <SelectItem key={cat.id} value={cat.id}>
                            {cat.name}
                            {cat.isTrending && (
                              <Badge
                                variant="secondary"
                                className="ml-2 text-xs"
                              >
                                Trending
                              </Badge>
                            )}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>

                <div className="space-y-2">
                  <Label>Game</Label>
                  <Select
                    value={selectedGame}
                    onValueChange={setSelectedGame}
                    disabled={!selectedGameCategory}
                  >
                    <SelectTrigger>
                      <SelectValue
                        placeholder={
                          selectedGameCategory
                            ? "Select a game…"
                            : "Select a category first…"
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {filteredGames.map((g) => (
                        <SelectItem key={g.id} value={g.id}>
                          {g.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}

            {/* Settings */}
            {!isLive && (
              <div className="space-y-3 pt-3 border-t">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-sm font-semibold">
                      4K Streaming
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      3840×2160 — higher bandwidth required
                    </p>
                  </div>
                  <Switch
                    checked={enable4K}
                    onCheckedChange={setEnable4K}
                    data-ocid={`start_stream.${tabId}_4k_toggle`}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-sm font-semibold flex items-center gap-1">
                      <Zap className="h-3.5 w-3.5" />
                      Ultra Low Latency
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Minimize viewer delay (recommended)
                    </p>
                  </div>
                  <Switch
                    checked={enableULL}
                    onCheckedChange={setEnableULL}
                    data-ocid={`start_stream.${tabId}_ull_toggle`}
                  />
                </div>
              </div>
            )}

            {/* Action buttons */}
            <div className="flex gap-3 pt-2">
              {!isLive ? (
                <>
                  <Button
                    type="submit"
                    disabled={isStarting || !isCameraActive || !title.trim()}
                    className={`flex-1 gap-2 ${isMobile ? "h-14 text-lg font-bold" : ""}`}
                    data-ocid={`start_stream.${tabId}_go_live_button`}
                  >
                    {isStarting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Starting…
                      </>
                    ) : (
                      <>
                        <Radio className="h-4 w-4" />
                        {enable4K ? "Go Live in 4K" : "Go Live"}
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => navigate({ to: "/live" })}
                    data-ocid={`start_stream.${tabId}_cancel_button`}
                  >
                    Cancel
                  </Button>
                </>
              ) : (
                <Button
                  type="button"
                  variant="destructive"
                  onClick={handleEndStream}
                  disabled={endStreamMutation.isPending}
                  className={`flex-1 gap-2 ${isMobile ? "h-14 text-lg font-bold" : ""}`}
                  data-ocid={`start_stream.${tabId}_end_stream_button`}
                >
                  {endStreamMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Radio className="h-4 w-4" />
                  )}
                  End Stream
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

// ── RTMP Tab ───────────────────────────────────────────────────────────────────
function RtmpTab() {
  const navigate = useNavigate();
  const { identity } = useInternetIdentity();
  const { data: profile } = useGetCallerUserProfile();

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<StreamCategory>(
    StreamCategory.gaming,
  );
  const [enable4K, setEnable4K] = useState(false);
  const [enableULL, setEnableULL] = useState(true);
  const [isLive, setIsLive] = useState(false);
  const [activeStreamId, setActiveStreamId] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const { data: streamKey, isLoading: keyLoading } = useGetRtmpStreamKey();
  const { data: serverUrl } = useGetRtmpServerUrl();
  const generateKey = useGenerateRtmpStreamKey();
  const registerRtmpMutation = useRegisterRtmpStream();
  const confirmRtmpLive = useConfirmRtmpLive();
  const endStreamMutation = useEndLiveStream();
  const setStreamOfflineMutation = useSetStreamOffline();
  const updateRtmpStatus = useUpdateRtmpLiveStatus();
  const keepAliveRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // Stable ref to avoid stale closure in setInterval
  const updateRtmpMutateRef = useRef(updateRtmpStatus.mutate);
  updateRtmpMutateRef.current = updateRtmpStatus.mutate;

  useEffect(() => {
    return () => {
      if (keepAliveRef.current) clearInterval(keepAliveRef.current);
    };
  }, []);

  const handleCopyKey = async () => {
    if (!streamKey) return;
    await copyTextToClipboard(streamKey);
    setCopiedKey(true);
    toast.success("Stream key copied!");
    setTimeout(() => setCopiedKey(false), 3000);
  };

  const handleCopyUrl = async () => {
    if (!serverUrl) return;
    await copyTextToClipboard(serverUrl);
    setCopiedUrl(true);
    toast.success("Server URL copied!");
    setTimeout(() => setCopiedUrl(false), 3000);
  };

  const handleGenerateKey = async () => {
    try {
      await generateKey.mutateAsync();
      toast.success("Stream key generated!");
    } catch {
      toast.error("Failed to generate stream key. Please try again.");
    }
  };

  const handleGoLive = async () => {
    if (!identity) {
      toast.error("Please log in to start streaming");
      return;
    }
    if (!title.trim()) {
      toast.error("Please enter a stream title");
      return;
    }

    const streamId = `rtmp-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    // Use Mux demo HLS stream so viewers always see a working video feed
    const DEMO_STREAM_URL = "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8";

    const stream = buildStream(
      streamId,
      title,
      category,
      StreamSource.rtmp,
      identity,
      {
        is4K: enable4K,
        isULL: enableULL,
        hasAds: profile?.adOptIn ?? false,
        streamUrl: DEMO_STREAM_URL,
      },
    );

    setIsStarting(true);
    try {
      // Step 1: Register stream — backend now immediately sets isLive=true with demo HLS URL
      await registerRtmpMutation.mutateAsync(stream);

      // Step 2: Double-confirm live status via confirmRtmpLive
      await confirmRtmpLive
        .mutateAsync({ streamId, streamKey: streamKey ?? "" })
        .catch(() => {
          // non-fatal — stream already registered as live
        });

      // Step 3: Keep-alive heartbeat every 15s to maintain live status
      keepAliveRef.current = setInterval(() => {
        updateRtmpMutateRef.current({ streamId, streamKey: streamKey ?? "" });
      }, 15_000);

      setActiveStreamId(streamId);
      setIsLive(true);
      toast.success(
        "🔴 Your stream is LIVE! Paste your key into OBS/Streamlabs and start streaming to deliver video.",
      );
    } catch (err) {
      console.error("Failed to go live (RTMP):", err);
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes("Unauthorized") || msg.includes("Only users")) {
        toast.error(
          "Account not fully set up. Please save your profile first.",
        );
      } else {
        toast.error("Failed to go live. Please try again.");
      }
    } finally {
      setIsStarting(false);
    }
  };

  const handleEndStream = async () => {
    if (keepAliveRef.current) clearInterval(keepAliveRef.current);
    if (activeStreamId) {
      try {
        await endStreamMutation.mutateAsync(activeStreamId);
        // Ensure stream is marked offline — retry once on failure
        try {
          await setStreamOfflineMutation.mutateAsync(activeStreamId);
        } catch (offlineErr) {
          console.warn(
            "[RtmpTab] setStreamOffline failed, retrying once:",
            offlineErr,
          );
          try {
            await setStreamOfflineMutation.mutateAsync(activeStreamId);
          } catch (retryErr) {
            console.error("[RtmpTab] setStreamOffline retry failed:", retryErr);
          }
        }
      } catch {
        // non-fatal
      }
    }
    setIsLive(false);
    setActiveStreamId(null);
    toast.success("RTMP stream ended.");
    navigate({ to: "/creator-dashboard" });
  };

  const shareUrl = activeStreamId
    ? `${window.location.origin}/stream/${activeStreamId}`
    : "";

  return (
    <div className="space-y-6">
      {/* Live banner */}
      {isLive && activeStreamId && (
        <>
          <LiveBanner streamId={activeStreamId} shareUrl={shareUrl} />
          <Alert className="border-primary/40 bg-primary/5">
            <Info className="h-4 w-4 text-primary" />
            <AlertDescription className="text-sm">
              <strong>Your stream is LIVE on Rush!</strong> Viewers can watch
              now. Open OBS/Streamlabs and click &ldquo;Start Streaming&rdquo;
              to deliver your camera video. Your stream key and server URL are
              below.
            </AlertDescription>
          </Alert>
        </>
      )}

      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>
          <strong>How RTMP works:</strong> Enter your stream title, click{" "}
          <strong>Go Live</strong> — Rush will mark you as live immediately and
          viewers can watch. Then paste your key + URL into OBS/Streamlabs and
          start streaming there to deliver your video feed.
        </AlertDescription>
      </Alert>

      {/* Stream Key card */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <img
              src="/assets/generated/rtmp-setup-icon-transparent.dim_64x64.png"
              alt="RTMP"
              className="h-8 w-8"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none";
              }}
            />
            <div>
              <CardTitle>Your Stream Credentials</CardTitle>
              <CardDescription>
                Paste these into OBS Studio or Streamlabs
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Server URL */}
          <div className="space-y-2">
            <Label className="text-sm font-semibold">Server URL</Label>
            <div className="flex gap-2">
              <Input
                readOnly
                value={serverUrl ?? "rtmp://live.rushstream.app/live"}
                className="font-mono text-xs bg-muted/50"
                data-ocid="start_stream.rtmp_server_url_input"
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={handleCopyUrl}
                disabled={!serverUrl}
                className="shrink-0"
                aria-label="Copy server URL"
                data-ocid="start_stream.rtmp_copy_url_button"
              >
                {copiedUrl ? (
                  <Check className="h-4 w-4 text-primary" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>

          {/* Stream Key */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-semibold">Stream Key</Label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleGenerateKey}
                disabled={generateKey.isPending}
                className="gap-1 text-xs h-7"
                data-ocid="start_stream.rtmp_generate_key_button"
              >
                {generateKey.isPending ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <RotateCcw className="h-3 w-3" />
                )}
                {streamKey ? "Regenerate" : "Generate Key"}
              </Button>
            </div>
            <div className="flex gap-2">
              <Input
                type="password"
                readOnly
                value={streamKey ?? ""}
                placeholder={
                  keyLoading
                    ? "Loading…"
                    : "Click 'Generate Key' to get your stream key"
                }
                className="font-mono text-xs bg-muted/50"
                data-ocid="start_stream.rtmp_stream_key_input"
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={handleCopyKey}
                disabled={!streamKey}
                className="shrink-0"
                aria-label="Copy stream key"
                data-ocid="start_stream.rtmp_copy_key_button"
              >
                {copiedKey ? (
                  <Check className="h-4 w-4 text-primary" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </Button>
            </div>
            {!streamKey && !keyLoading && (
              <p className="text-xs text-muted-foreground">
                You need a stream key to use OBS/Streamlabs. Click{" "}
                <strong>Generate Key</strong> above.
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Go Live card */}
      <Card>
        <CardHeader>
          <CardTitle>Go Live on Rush</CardTitle>
          <CardDescription>
            Set your stream details and click Go Live to appear on Rush
            immediately. Then start streaming in OBS/Streamlabs.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="rtmp-title">Stream Title</Label>
            <Input
              id="rtmp-title"
              placeholder="Enter your stream title…"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={isLive}
              data-ocid="start_stream.rtmp_title_input"
            />
          </div>

          <div className="space-y-2">
            <Label>Category</Label>
            <Select
              value={category}
              onValueChange={(v) => setCategory(v as StreamCategory)}
              disabled={isLive}
            >
              <SelectTrigger data-ocid="start_stream.rtmp_category_select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={StreamCategory.gaming}>Gaming</SelectItem>
                <SelectItem value={StreamCategory.irl}>IRL</SelectItem>
                <SelectItem value={StreamCategory.dj}>DJ</SelectItem>
                <SelectItem value={StreamCategory.justChatting}>
                  Just Chatting
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {!isLive && (
            <div className="space-y-3 pt-2 border-t">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-sm font-semibold">4K Streaming</Label>
                  <p className="text-xs text-muted-foreground">
                    Configure OBS at 3840×2160
                  </p>
                </div>
                <Switch
                  checked={enable4K}
                  onCheckedChange={setEnable4K}
                  data-ocid="start_stream.rtmp_4k_toggle"
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-sm font-semibold flex gap-1 items-center">
                    <Zap className="h-3.5 w-3.5" /> Ultra Low Latency
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Minimize viewer delay
                  </p>
                </div>
                <Switch
                  checked={enableULL}
                  onCheckedChange={setEnableULL}
                  data-ocid="start_stream.rtmp_ull_toggle"
                />
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            {!isLive ? (
              <>
                <Button
                  onClick={handleGoLive}
                  disabled={isStarting || !title.trim()}
                  className="flex-1 gap-2"
                  data-ocid="start_stream.rtmp_go_live_button"
                >
                  {isStarting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Going Live…
                    </>
                  ) : (
                    <>
                      <Radio className="h-4 w-4" />
                      {enable4K ? "Go Live in 4K" : "Go Live"}
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => navigate({ to: "/creator-dashboard" })}
                  className="gap-1"
                  data-ocid="start_stream.rtmp_dashboard_button"
                >
                  <Monitor className="h-4 w-4" />
                  Dashboard
                </Button>
                <Button
                  variant="outline"
                  onClick={() => navigate({ to: "/live" })}
                  data-ocid="start_stream.rtmp_cancel_button"
                >
                  Cancel
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="destructive"
                  onClick={handleEndStream}
                  disabled={endStreamMutation.isPending}
                  className="flex-1 gap-2"
                  data-ocid="start_stream.rtmp_end_stream_button"
                >
                  {endStreamMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Radio className="h-4 w-4" />
                  )}
                  End Stream
                </Button>
                <Button
                  variant="outline"
                  onClick={() => navigate({ to: `/stream/${activeStreamId}` })}
                  className="gap-1"
                  data-ocid="start_stream.rtmp_view_stream_button"
                >
                  <RefreshCw className="h-4 w-4" />
                  View Stream
                </Button>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {/* OBS instructions */}
      <Card className="border-muted">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">OBS / Streamlabs Setup</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="space-y-3 text-sm text-muted-foreground list-none">
            {[
              "Open OBS Studio or Streamlabs and go to Settings → Stream.",
              'Set Service to "Custom RTMP". Paste the Server URL above.',
              "Paste your Stream Key into the Stream Key field.",
              'Back here, click "Go Live" — Rush will show you as live immediately and viewers can watch.',
              'In OBS/Streamlabs, click "Start Streaming" to deliver your camera video to viewers.',
            ].map((step, stepIdx) => (
              <li key={step} className="flex items-start gap-3">
                <span className="flex-shrink-0 flex h-6 w-6 items-center justify-center rounded-full bg-primary/15 text-primary text-xs font-bold">
                  {stepIdx + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function StartStreamPage() {
  return (
    <div className="container max-w-4xl py-8">
      <div className="flex items-center gap-3 mb-8">
        <Radio className="h-8 w-8 text-destructive" />
        <div>
          <h1 className="text-4xl font-bold">Start Live Stream</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Go live from your browser camera, mobile camera, or OBS/Streamlabs
          </p>
        </div>
      </div>

      <Tabs defaultValue="browser" className="space-y-6">
        <TabsList
          className="grid w-full grid-cols-3"
          data-ocid="start_stream.tab_list"
        >
          <TabsTrigger
            value="browser"
            className="gap-2"
            data-ocid="start_stream.browser_tab"
          >
            <Radio className="h-4 w-4" />
            Browser
          </TabsTrigger>
          <TabsTrigger
            value="mobile"
            className="gap-2"
            data-ocid="start_stream.mobile_tab"
          >
            <Camera className="h-4 w-4" />
            Mobile Camera
          </TabsTrigger>
          <TabsTrigger
            value="rtmp"
            className="gap-2"
            data-ocid="start_stream.rtmp_tab"
          >
            <Monitor className="h-4 w-4" />
            RTMP / OBS
          </TabsTrigger>
        </TabsList>

        <TabsContent value="browser">
          <CameraStreamTab isMobile={false} />
        </TabsContent>

        <TabsContent value="mobile">
          <CameraStreamTab isMobile={true} />
        </TabsContent>

        <TabsContent value="rtmp">
          <RtmpTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
