import type { StreamClip } from "@/backend";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useCreateStreamClip,
  useDeleteClip,
  useGetAllClips,
  useGetCreatorClips,
  useShareClip,
} from "@/hooks/useQueries";
import {
  Clapperboard,
  Copy,
  Flame,
  Maximize2,
  Minimize2,
  PictureInPicture,
  PictureInPicture2,
  Play,
  Plus,
  Settings,
  Share2,
  Sparkles,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

// ── Mock fallback data ────────────────────────────────────────────────────────
const MOCK_CLIPS: StreamClip[] = [
  {
    id: "clip-1",
    streamId: "stream-001",
    title: "Incredible clutch moment in final round",
    startTime: BigInt(120),
    endTime: BigInt(180),
    hypeScore: BigInt(92),
    clipUrl: "https://example.com/clip1.m3u8",
    creatorId: { toText: () => "NexusPlayer_Ace" } as never,
    shareCount: BigInt(347),
    createdAt: BigInt(Date.now() - 3600000),
  },
  {
    id: "clip-2",
    streamId: "stream-002",
    title: "Epic no-scope headshot compilation",
    startTime: BigInt(45),
    endTime: BigInt(90),
    hypeScore: BigInt(78),
    clipUrl: "https://example.com/clip2.mp4",
    creatorId: { toText: () => "ShadowFire_X" } as never,
    shareCount: BigInt(194),
    createdAt: BigInt(Date.now() - 7200000),
  },
  {
    id: "clip-3",
    streamId: "stream-003",
    title: "Speed run world record attempt",
    startTime: BigInt(300),
    endTime: BigInt(360),
    hypeScore: BigInt(45),
    clipUrl: "https://example.com/clip3.mp4",
    creatorId: { toText: () => "SpeedDemon99" } as never,
    shareCount: BigInt(88),
    createdAt: BigInt(Date.now() - 10800000),
  },
  {
    id: "clip-4",
    streamId: "stream-004",
    title: "Crowd reaction to surprise drop",
    startTime: BigInt(60),
    endTime: BigInt(120),
    hypeScore: BigInt(61),
    clipUrl: "https://example.com/clip4.mp4",
    creatorId: { toText: () => "VibeKingLive" } as never,
    shareCount: BigInt(152),
    createdAt: BigInt(Date.now() - 14400000),
  },
  {
    id: "clip-5",
    streamId: "stream-005",
    title: "Insane 1v5 comeback victory",
    startTime: BigInt(500),
    endTime: BigInt(560),
    hypeScore: BigInt(99),
    clipUrl: "https://example.com/clip5.m3u8",
    creatorId: { toText: () => "Clutch_Master" } as never,
    shareCount: BigInt(521),
    createdAt: BigInt(Date.now() - 18000000),
  },
];

// ── Helpers ───────────────────────────────────────────────────────────────────
function timeAgo(ts: bigint): string {
  const diffMs = Date.now() - Number(ts);
  const hours = Math.floor(diffMs / 3600000);
  if (hours < 1) return "just now";
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function shortCreatorId(principal: { toText?: () => string } | string): string {
  const raw =
    typeof principal === "string"
      ? principal
      : typeof principal === "object" &&
          principal !== null &&
          typeof (principal as { toText?: () => string }).toText === "function"
        ? (principal as { toText: () => string }).toText()
        : String(principal);
  return raw.length > 18 ? `${raw.slice(0, 10)}…` : raw;
}

function formatDuration(startTime: bigint, endTime: bigint): string {
  const secs = Number(endTime) - Number(startTime);
  if (secs < 60) return `${secs}s`;
  return `${Math.floor(secs / 60)}m ${secs % 60}s`;
}

function hypeColor(score: bigint): string {
  const n = Number(score);
  if (n >= 90) return "text-yellow-400";
  if (n >= 70) return "text-orange-400";
  if (n >= 50) return "text-orange-300";
  return "text-muted-foreground";
}

// ── HLS Video Player (reused in modal) ───────────────────────────────────────
type HlsLevel = { height: number; bitrate: number; index: number };

interface HlsPlayerProps {
  src: string;
  theaterMode: boolean;
  playbackSpeed: number;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  onHlsReady?: (
    hls: { levels: HlsLevel[]; setLevel: (i: number) => void } | null,
  ) => void;
}

function HlsPlayer({
  src,
  theaterMode,
  playbackSpeed,
  videoRef,
  onHlsReady,
}: HlsPlayerProps) {
  const hlsRef = useRef<InstanceType<typeof import("hls.js").default> | null>(
    null,
  );

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;

    const isHlsSrc = src.includes(".m3u8");

    async function initPlayer() {
      if (isHlsSrc) {
        const canNative = video!.canPlayType("application/vnd.apple.mpegurl");
        if (canNative) {
          video!.src = src;
          onHlsReady?.(null);
        } else {
          const Hls = (await import("hls.js")).default;
          if (Hls.isSupported()) {
            const hls = new Hls({ enableWorker: false });
            hlsRef.current = hls;
            hls.loadSource(src);
            hls.attachMedia(video!);
            hls.on(Hls.Events.MANIFEST_PARSED, () => {
              onHlsReady?.({
                levels: hls.levels.map((l, i) => ({
                  height: l.height,
                  bitrate: l.bitrate,
                  index: i,
                })),
                setLevel: (i: number) => {
                  hls.currentLevel = i;
                },
              });
            });
          }
        }
      } else {
        video!.src = src;
        onHlsReady?.(null);
      }
    }

    initPlayer();

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      onHlsReady?.(null);
    };
  }, [src, onHlsReady, videoRef]);

  // Apply playback speed whenever it changes
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = playbackSpeed;
    }
  }, [playbackSpeed, videoRef]);

  return (
    <video
      ref={videoRef}
      className={`w-full rounded-lg bg-black transition-all duration-300 ${
        theaterMode ? "max-h-[90vh]" : "max-h-[60vh]"
      }`}
      controls
      playsInline
      autoPlay
      muted={false}
      crossOrigin="anonymous"
    >
      <track kind="captions" />
    </video>
  );
}

// ── Playback Quality Selector ─────────────────────────────────────────────────
type HlsControl = { levels: HlsLevel[]; setLevel: (i: number) => void } | null;

interface PlaybackQualitySelectorProps {
  hlsControl: HlsControl;
  currentLevel: number;
  onSelect: (i: number) => void;
}

function PlaybackQualitySelector({
  hlsControl,
  currentLevel,
  onSelect,
}: PlaybackQualitySelectorProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node))
        setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const getLabel = (index: number) => {
    if (index === -1) return "Auto";
    const lvl = hlsControl?.levels[index];
    if (!lvl) return "Auto";
    if (lvl.height >= 2160) return "4K";
    if (lvl.height >= 1080) return "1080p";
    if (lvl.height >= 720) return "720p";
    return "480p";
  };

  if (!hlsControl || hlsControl.levels.length === 0) {
    return (
      <div className="flex items-center gap-1 text-xs text-muted-foreground/50">
        <Settings className="w-3 h-3" />
        <span>Auto</span>
      </div>
    );
  }

  const options = [
    { label: "Auto", index: -1 },
    ...hlsControl.levels
      .slice()
      .sort((a, b) => b.height - a.height)
      .map((l) => ({ label: getLabel(l.index), index: l.index })),
  ];

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1 text-xs text-muted-foreground/70 hover:text-foreground transition-colors px-1.5 py-1 rounded hover:bg-muted/60"
        aria-label="Quality settings"
        data-ocid="clips.playback.quality_button"
      >
        <Settings className="w-3 h-3" />
        <span>{getLabel(currentLevel)}</span>
      </button>
      {open && (
        <div
          className="absolute bottom-full right-0 mb-2 rounded-lg overflow-hidden shadow-xl border border-border z-50 min-w-[100px]"
          style={{ background: "#1a1a1a" }}
          data-ocid="clips.playback.quality_menu"
        >
          {options.map((opt) => (
            <button
              key={opt.index}
              type="button"
              className={`w-full text-left px-4 py-2 text-sm transition-colors hover:bg-white/10 ${
                currentLevel === opt.index
                  ? "font-semibold text-[#FF6B00]"
                  : "text-foreground"
              }`}
              onClick={() => {
                onSelect(opt.index);
                setOpen(false);
              }}
              data-ocid={`clips.playback.quality_option.${opt.label.toLowerCase()}`}
            >
              {opt.label}
              {currentLevel === opt.index && (
                <span className="ml-2 text-[#FF6B00]">✓</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Speed Options ─────────────────────────────────────────────────────────────
const CLIP_SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;
type ClipSpeedOption = (typeof CLIP_SPEED_OPTIONS)[number];

// ── Playback Speed Selector ───────────────────────────────────────────────────
interface SpeedSelectorProps {
  speed: ClipSpeedOption;
  onSelect: (s: ClipSpeedOption) => void;
}

function SpeedSelector({ speed, onSelect }: SpeedSelectorProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node))
        setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1 text-xs text-muted-foreground/70 hover:text-foreground transition-colors px-1.5 py-1 rounded hover:bg-muted/60 font-semibold min-w-[36px] justify-center"
        aria-label="Playback speed"
        data-ocid="clips.playback.speed_button"
        title="Playback speed"
      >
        {speed === 1 ? "1×" : `${speed}×`}
      </button>
      {open && (
        <div
          className="absolute bottom-full right-0 mb-2 rounded-lg overflow-hidden shadow-xl border border-border z-50 min-w-[90px]"
          style={{ background: "#1a1a1a" }}
          data-ocid="clips.playback.speed_menu"
        >
          {CLIP_SPEED_OPTIONS.map((s) => (
            <button
              key={s}
              type="button"
              className={`w-full text-left px-4 py-2 text-sm transition-colors hover:bg-white/10 ${
                speed === s ? "font-semibold text-[#FF6B00]" : "text-foreground"
              }`}
              onClick={() => {
                onSelect(s);
                setOpen(false);
              }}
              data-ocid={`clips.playback.speed_option.${String(s).replace(".", "_")}`}
            >
              {s === 1 ? "1× Normal" : `${s}×`}
              {speed === s && <span className="ml-2 text-[#FF6B00]">✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Playback Modal ────────────────────────────────────────────────────────────
interface PlaybackModalProps {
  clip: StreamClip | null;
  onClose: () => void;
}

function PlaybackModal({ clip, onClose }: PlaybackModalProps) {
  const [theaterMode, setTheaterMode] = useState(false);
  const [hlsControl, setHlsControl] = useState<HlsControl>(null);
  const [currentLevel, setCurrentLevel] = useState(-1);
  const [isPiP, setIsPiP] = useState(false);
  const [pipSupported, setPipSupported] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<ClipSpeedOption>(1);
  const videoRef = useRef<HTMLVideoElement>(null);
  const isOpen = !!clip;

  useEffect(() => {
    setPipSupported(
      typeof document !== "undefined" && !!document.pictureInPictureEnabled,
    );
  }, []);

  // Listen for browser-native PiP close
  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl) return;
    const onEnter = () => setIsPiP(true);
    const onLeave = () => setIsPiP(false);
    videoEl.addEventListener("enterpictureinpicture", onEnter);
    videoEl.addEventListener("leavepictureinpicture", onLeave);
    return () => {
      videoEl.removeEventListener("enterpictureinpicture", onEnter);
      videoEl.removeEventListener("leavepictureinpicture", onLeave);
    };
  }, []);

  const handleTogglePiP = useCallback(async () => {
    const videoEl = videoRef.current;
    if (!videoEl) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await videoEl.requestPictureInPicture();
      }
    } catch (err) {
      console.error("PiP error:", err);
      toast.error("Picture-in-picture not available");
    }
  }, []);

  const handleHlsReady = useCallback((ctrl: HlsControl) => {
    setHlsControl(ctrl);
    setCurrentLevel(-1);
  }, []);

  const handleQualitySelect = useCallback(
    (index: number) => {
      setCurrentLevel(index);
      hlsControl?.setLevel(index);
    },
    [hlsControl],
  );

  const handleSpeedSelect = useCallback((s: ClipSpeedOption) => {
    setPlaybackSpeed(s);
  }, []);

  // Reset state when clip changes
  const clipId = clip?.id ?? null;
  useEffect(() => {
    if (clipId) {
      setTheaterMode(false);
      setHlsControl(null);
      setCurrentLevel(-1);
      setPlaybackSpeed(1);
      setIsPiP(false);
    }
  }, [clipId]);

  // Keyboard shortcuts: Escape to close, T for theater, P for PiP
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName.toLowerCase();
      if (tag === "input" || tag === "textarea") return;
      if (e.key === "Escape") onClose();
      if (e.key === "t" || e.key === "T") setTheaterMode((v) => !v);
      if (e.key === "p" || e.key === "P") handleTogglePiP();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isOpen, onClose, handleTogglePiP]);

  if (!clip) return null;

  const isValidUrl = clip.clipUrl?.startsWith("http");
  const isHls = clip.clipUrl?.includes(".m3u8");
  const duration = formatDuration(clip.startTime, clip.endTime);
  const score = Number(clip.hypeScore);
  const creator = shortCreatorId(clip.creatorId);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      data-ocid="clips.playback.dialog"
    >
      {/* Backdrop */}
      <div
        role="button"
        tabIndex={0}
        className="absolute inset-0 bg-black/85 backdrop-blur-sm"
        onClick={onClose}
        onKeyDown={(e) => e.key === "Escape" && onClose()}
        aria-label="Close player"
      />

      {/* Modal container */}
      <div
        className={`relative z-10 rounded-2xl border border-border bg-[#0a0a0a] shadow-2xl transition-all duration-300 ${
          theaterMode ? "w-full max-w-6xl" : "w-full max-w-3xl"
        }`}
        style={{
          boxShadow:
            "0 0 40px oklch(0.72 0.3 45 / 0.25), 0 25px 60px rgba(0,0,0,0.8)",
        }}
      >
        {/* Top bar */}
        <div className="flex items-start justify-between gap-3 p-4 pb-3">
          <div className="flex-1 min-w-0">
            <h2
              className="text-base font-bold text-foreground leading-snug line-clamp-2"
              data-ocid="clips.playback.title"
            >
              {clip.title}
            </h2>
            <div className="flex flex-wrap items-center gap-2 mt-1.5">
              {/* Creator */}
              <div className="flex items-center gap-1.5">
                <div className="w-5 h-5 rounded-full bg-primary/30 flex items-center justify-center flex-shrink-0">
                  <span className="text-[9px] text-primary font-bold">
                    {creator[0]?.toUpperCase() ?? "?"}
                  </span>
                </div>
                <span className="text-xs text-muted-foreground">{creator}</span>
              </div>
              {/* Duration */}
              <span className="text-xs text-muted-foreground/60 font-mono">
                {duration}
              </span>
              {/* Hype score */}
              <Badge
                className={`gap-1 text-xs px-2 py-0 border-0 ${
                  score >= 70
                    ? "bg-primary/20 text-primary"
                    : "bg-muted text-muted-foreground"
                }`}
                data-ocid="clips.playback.hype_badge"
              >
                <Flame className="w-3 h-3" />
                {String(clip.hypeScore)}
              </Badge>
              {/* Shares */}
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <Share2 className="w-3 h-3" />
                {String(clip.shareCount)}
              </span>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-1 flex-shrink-0">
            {/* PiP button */}
            {pipSupported && (
              <Button
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                onClick={handleTogglePiP}
                aria-label={
                  isPiP
                    ? "Exit picture-in-picture (P)"
                    : "Picture-in-picture (P)"
                }
                title={
                  isPiP
                    ? "Exit picture-in-picture (P)"
                    : "Picture-in-picture (P)"
                }
                data-ocid="clips.playback.pip_button"
              >
                {isPiP ? (
                  <PictureInPicture2 className="w-4 h-4 text-[#FF6B00]" />
                ) : (
                  <PictureInPicture className="w-4 h-4" />
                )}
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
              onClick={() => setTheaterMode((v) => !v)}
              aria-label={theaterMode ? "Exit theater mode" : "Theater mode"}
              data-ocid="clips.playback.theater_toggle"
            >
              {theaterMode ? (
                <Minimize2 className="w-4 h-4" />
              ) : (
                <Maximize2 className="w-4 h-4" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
              onClick={onClose}
              aria-label="Close player"
              data-ocid="clips.playback.close_button"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Video area */}
        <div className="px-4 pb-4">
          {isValidUrl ? (
            <HlsPlayer
              key={clip.id}
              src={clip.clipUrl}
              theaterMode={theaterMode}
              playbackSpeed={playbackSpeed}
              videoRef={videoRef}
              onHlsReady={handleHlsReady}
            />
          ) : (
            <div
              className={`w-full rounded-lg bg-[#1a1a1a] flex flex-col items-center justify-center gap-3 border border-border ${
                theaterMode ? "h-[60vh]" : "h-72"
              }`}
            >
              <div
                className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center"
                style={{ boxShadow: "0 0 24px oklch(0.72 0.3 45 / 0.3)" }}
              >
                <Play className="w-7 h-7 text-primary ml-1" />
              </div>
              <div className="text-center">
                <p className="text-sm text-muted-foreground">
                  Preview not available
                </p>
                <p className="text-xs text-muted-foreground/50 mt-1">
                  {isHls ? "HLS stream" : "Direct video"} — {clip.clipUrl}
                </p>
              </div>
            </div>
          )}

          {/* Speed + quality selector + format hint */}
          <div className="flex items-center justify-between mt-3">
            <span className="text-xs text-muted-foreground/50">
              {isHls ? "HLS" : "MP4"} · Press{" "}
              <kbd className="px-1 py-0.5 bg-muted rounded text-xs">T</kbd>{" "}
              theater ·{" "}
              <kbd className="px-1 py-0.5 bg-muted rounded text-xs">P</kbd> PiP
            </span>
            <div className="flex items-center gap-2">
              <SpeedSelector
                speed={playbackSpeed}
                onSelect={handleSpeedSelect}
              />
              <PlaybackQualitySelector
                hlsControl={hlsControl}
                currentLevel={currentLevel}
                onSelect={handleQualitySelect}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Create Clip Modal ─────────────────────────────────────────────────────────
interface CreateClipModalProps {
  open: boolean;
  onClose: () => void;
}

function CreateClipModal({ open, onClose }: CreateClipModalProps) {
  const [streamId, setStreamId] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [title, setTitle] = useState("");
  const [clipUrl, setClipUrl] = useState("");

  const createClip = useCreateStreamClip();

  function reset() {
    setStreamId("");
    setStartTime("");
    setEndTime("");
    setTitle("");
    setClipUrl("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!streamId || !startTime || !endTime || !title || !clipUrl) {
      toast.error("All fields are required");
      return;
    }
    try {
      const result = await createClip.mutateAsync({
        streamId,
        startTime: BigInt(Math.round(Number(startTime))),
        endTime: BigInt(Math.round(Number(endTime))),
        title,
        clipUrl,
      });
      if (result && "__kind__" in result && result.__kind__ === "err") {
        toast.error(`Failed: ${(result as { err: string }).err}`);
        return;
      }
      toast.success("Clip created successfully!");
      reset();
      onClose();
    } catch {
      toast.error("Failed to create clip");
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent
        className="bg-card border-border max-w-md w-full"
        data-ocid="create_clip.dialog"
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-foreground">
            <Clapperboard className="w-5 h-5 text-primary" />
            Create Clip
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          <div className="space-y-1.5">
            <Label htmlFor="clip-stream-id" className="text-foreground">
              Stream ID
            </Label>
            <Input
              id="clip-stream-id"
              placeholder="stream-001"
              value={streamId}
              onChange={(e) => setStreamId(e.target.value)}
              className="bg-muted border-input text-foreground"
              data-ocid="create_clip.stream_id.input"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="clip-start" className="text-foreground">
                Start Time (s)
              </Label>
              <Input
                id="clip-start"
                type="number"
                placeholder="0"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="bg-muted border-input text-foreground"
                data-ocid="create_clip.start_time.input"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="clip-end" className="text-foreground">
                End Time (s)
              </Label>
              <Input
                id="clip-end"
                type="number"
                placeholder="60"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="bg-muted border-input text-foreground"
                data-ocid="create_clip.end_time.input"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="clip-title" className="text-foreground">
              Title
            </Label>
            <Input
              id="clip-title"
              placeholder="Amazing moment..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="bg-muted border-input text-foreground"
              data-ocid="create_clip.title.input"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="clip-url" className="text-foreground">
              Clip URL
            </Label>
            <Input
              id="clip-url"
              placeholder="https://..."
              value={clipUrl}
              onChange={(e) => setClipUrl(e.target.value)}
              className="bg-muted border-input text-foreground"
              data-ocid="create_clip.url.input"
            />
          </div>
          <div className="flex gap-3 pt-1">
            <Button
              type="button"
              variant="outline"
              className="flex-1 border-border"
              onClick={() => {
                reset();
                onClose();
              }}
              data-ocid="create_clip.cancel_button"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1 bg-primary text-primary-foreground"
              disabled={createClip.isPending}
              data-ocid="create_clip.submit_button"
            >
              {createClip.isPending ? "Creating…" : "Create Clip"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ── Clip Card ─────────────────────────────────────────────────────────────────
interface ClipCardProps {
  clip: StreamClip;
  index: number;
  onPlay: (clip: StreamClip) => void;
}

function ClipCard({ clip, index, onPlay }: ClipCardProps) {
  const shareClip = useShareClip();
  const deleteClip = useDeleteClip();
  const score = Number(clip.hypeScore);
  const isHighHype = score >= 70;
  const isHypeMoment = score > 50;
  const creator = shortCreatorId(clip.creatorId);
  const duration = formatDuration(clip.startTime, clip.endTime);

  function handleCopyLink() {
    const text = clip.clipUrl || `${window.location.origin}/clips/${clip.id}`;
    navigator.clipboard.writeText(text).then(() => {
      toast.success("Link copied to clipboard!");
    });
  }

  async function handleShareFeed() {
    try {
      await shareClip.mutateAsync(clip.id);
      toast.success("Clip shared to your feed!");
    } catch {
      toast.error("Failed to share clip");
    }
  }

  async function handleDelete() {
    try {
      await deleteClip.mutateAsync(clip.id);
      toast.success("Clip deleted");
    } catch {
      toast.error("Failed to delete clip");
    }
  }

  return (
    <Card
      className="group bg-[#111111] border-border overflow-hidden transition-all duration-200 hover:border-primary/50 hover:shadow-lg"
      style={{
        boxShadow: isHighHype
          ? "0 0 0 1px oklch(0.72 0.3 45 / 0.15)"
          : undefined,
      }}
      data-ocid={`clips.item.${index + 1}`}
    >
      {/* Thumbnail — click to play */}
      <button
        type="button"
        className="relative w-full h-44 bg-[#1a1a1a] flex items-center justify-center overflow-hidden cursor-pointer p-0 border-0 outline-none focus-visible:ring-2 focus-visible:ring-primary"
        onClick={() => onPlay(clip)}
        aria-label={`Play ${clip.title}`}
      >
        {/* Gradient background */}
        <div
          className="absolute inset-0"
          style={{
            background: isHighHype
              ? "linear-gradient(135deg, oklch(0.72 0.3 45 / 0.18) 0%, oklch(0.9 0.24 95 / 0.08) 50%, transparent 100%)"
              : "linear-gradient(135deg, oklch(0.72 0.3 45 / 0.08) 0%, transparent 60%)",
          }}
        />
        {/* Icon */}
        <Clapperboard className="w-12 h-12 text-muted-foreground/25" />

        {/* Play overlay — shown on hover */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-black/40">
          <div
            className="w-14 h-14 rounded-full bg-primary/90 flex items-center justify-center shadow-lg"
            style={{ boxShadow: "0 0 20px oklch(0.72 0.3 45 / 0.6)" }}
          >
            <Play className="w-6 h-6 text-primary-foreground ml-1" />
          </div>
        </div>

        {/* Duration badge */}
        <span className="absolute bottom-2 right-2 text-xs bg-black/70 text-foreground/90 px-2 py-0.5 rounded font-mono border border-white/10">
          {duration}
        </span>

        {/* Hype badge */}
        {isHypeMoment && (
          <Badge
            className="absolute top-2 left-2 gap-1 text-xs border-0"
            style={{
              background: isHighHype
                ? "linear-gradient(90deg, oklch(0.72 0.3 45 / 0.9), oklch(0.9 0.24 95 / 0.85))"
                : "oklch(0.72 0.3 45 / 0.8)",
              color: "#0a0a0a",
            }}
            data-ocid={`clips.hype_badge.${index + 1}`}
          >
            <Flame className="w-3 h-3" />
            {isHighHype ? "🔥 Hype" : "Hype"}
          </Badge>
        )}
      </button>

      {/* Content */}
      <div
        className="p-4 space-y-3"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
        role="presentation"
      >
        <button
          type="button"
          className="w-full text-left font-semibold text-foreground leading-snug line-clamp-2 cursor-pointer hover:text-primary transition-colors bg-transparent border-0 p-0"
          onClick={() => onPlay(clip)}
          data-ocid={`clips.title.${index + 1}`}
        >
          {clip.title}
        </button>

        {/* Creator + time */}
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <div className="flex items-center gap-1.5 min-w-0">
            <div className="w-5 h-5 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
              <span className="text-[10px] text-primary font-bold">
                {creator[0]?.toUpperCase() ?? "?"}
              </span>
            </div>
            <span className="truncate">{creator}</span>
          </div>
          <span className="flex-shrink-0 ml-2 text-xs">
            {timeAgo(clip.createdAt)}
          </span>
        </div>

        {/* Stats row */}
        <div className="flex items-center gap-4 text-sm">
          <div
            className={`flex items-center gap-1.5 font-medium ${hypeColor(clip.hypeScore)}`}
          >
            <Zap className="w-4 h-4" />
            <span>Hype: {String(clip.hypeScore)}</span>
          </div>
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Share2 className="w-3.5 h-3.5" />
            <span>{String(clip.shareCount)} shares</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2 pt-1">
          <Button
            variant="outline"
            size="sm"
            className="flex-1 border-border gap-1.5 text-xs hover:border-primary/50 hover:text-primary transition-colors"
            onClick={handleCopyLink}
            data-ocid={`clips.copy_link.${index + 1}`}
          >
            <Copy className="w-3.5 h-3.5" />
            Copy Link
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="flex-1 border-border gap-1.5 text-xs hover:border-primary/50 hover:text-primary transition-colors"
            onClick={handleShareFeed}
            disabled={shareClip.isPending}
            data-ocid={`clips.share_feed.${index + 1}`}
          >
            <Share2 className="w-3.5 h-3.5" />
            Share
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors px-2"
            onClick={handleDelete}
            disabled={deleteClip.isPending}
            aria-label="Delete clip"
            data-ocid={`clips.delete_button.${index + 1}`}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>
    </Card>
  );
}

// ── Loading Skeleton ──────────────────────────────────────────────────────────
function ClipSkeleton() {
  return (
    <Card className="bg-card border-border overflow-hidden">
      <Skeleton className="w-full h-44" />
      <div className="p-4 space-y-3">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-3 w-1/3" />
        <div className="flex gap-2 pt-1">
          <Skeleton className="h-8 flex-1" />
          <Skeleton className="h-8 flex-1" />
          <Skeleton className="h-8 w-9" />
        </div>
      </div>
    </Card>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────
export default function ClipsPage() {
  const [createOpen, setCreateOpen] = useState(false);
  const [activeClip, setActiveClip] = useState<StreamClip | null>(null);

  // Creator filter from query param
  const searchParams = new URLSearchParams(window.location.search);
  const creatorParam = searchParams.get("creatorId");

  const {
    data: allClips,
    isLoading: allLoading,
    isError: allError,
  } = useGetAllClips();
  const { data: creatorClips, isLoading: creatorLoading } = useGetCreatorClips(
    creatorParam ? ({ toText: () => creatorParam } as never) : undefined,
  );

  const isLoading = creatorParam ? creatorLoading : allLoading;

  const rawClips = creatorParam ? (creatorClips ?? []) : (allClips ?? []);
  const displayClips: StreamClip[] =
    !isLoading && (allError || rawClips.length === 0)
      ? creatorParam
        ? []
        : MOCK_CLIPS
      : rawClips;

  const handlePlay = useCallback((clip: StreamClip) => {
    setActiveClip(clip);
  }, []);

  const handleClosePlayer = useCallback(() => {
    setActiveClip(null);
  }, []);

  return (
    <div className="min-h-screen bg-background" data-ocid="clips.page">
      {/* Header */}
      <div className="bg-card border-b border-border sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center"
              style={{ boxShadow: "0 0 12px oklch(0.72 0.3 45 / 0.25)" }}
            >
              <Sparkles className="w-4 h-4 text-primary" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-foreground leading-tight">
                {creatorParam ? "Creator Clips" : "AI Clips"}
              </h1>
              <p className="text-xs text-muted-foreground hidden sm:block">
                {creatorParam
                  ? `Clips by ${creatorParam}`
                  : "Auto-detected hype moments from live streams"}
              </p>
            </div>
          </div>
          <Button
            size="sm"
            className="bg-primary text-primary-foreground hover:bg-primary/90 gap-1.5 transition-colors"
            onClick={() => setCreateOpen(true)}
            data-ocid="clips.create_clip.open_modal_button"
          >
            <Plus className="w-4 h-4" />
            Create Clip
          </Button>
        </div>
        {/* Mobile subtitle */}
        <div className="px-4 pb-3 sm:hidden">
          <p className="text-xs text-muted-foreground">
            {creatorParam
              ? `Clips by ${creatorParam}`
              : "Auto-detected hype moments from live streams"}
          </p>
        </div>
      </div>

      {/* Creator filter banner */}
      {creatorParam && (
        <div
          className="max-w-2xl mx-auto px-4 pt-4"
          data-ocid="clips.creator_filter.panel"
        >
          <div
            className="flex items-center gap-3 p-3 rounded-xl border border-primary/30 text-sm"
            style={{
              background:
                "linear-gradient(90deg, oklch(0.72 0.3 45 / 0.08), transparent)",
            }}
          >
            <div className="w-8 h-8 rounded-full bg-primary/25 flex items-center justify-center flex-shrink-0">
              <span className="text-sm text-primary font-bold">
                {creatorParam[0]?.toUpperCase() ?? "?"}
              </span>
            </div>
            <div>
              <p className="text-foreground font-medium">
                Clips by <span className="text-primary">{creatorParam}</span>
              </p>
              <p className="text-xs text-muted-foreground">
                Showing clips filtered for this creator
              </p>
            </div>
            <a
              href="/clips"
              className="ml-auto text-xs text-muted-foreground hover:text-foreground transition-colors"
              data-ocid="clips.creator_filter.clear_link"
            >
              View all
            </a>
          </div>
        </div>
      )}

      {/* Clip feed */}
      <div className="max-w-2xl mx-auto px-4 py-6 space-y-4">
        {isLoading ? (
          <>
            {Array.from({ length: 3 }).map((_, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: skeleton
              <ClipSkeleton key={i} />
            ))}
          </>
        ) : displayClips.length === 0 ? (
          <div
            className="flex flex-col items-center justify-center py-24 gap-4 text-center"
            data-ocid="clips.empty_state"
          >
            <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center">
              <Clapperboard className="w-8 h-8 text-muted-foreground" />
            </div>
            <div className="space-y-1">
              <p className="text-foreground font-semibold">No clips yet</p>
              <p className="text-sm text-muted-foreground max-w-xs">
                {creatorParam
                  ? "This creator has no clips yet."
                  : "AI-detected hype moments will appear here as you stream. Create your first clip manually to get started."}
              </p>
            </div>
            {!creatorParam && (
              <Button
                className="bg-primary text-primary-foreground gap-1.5"
                onClick={() => setCreateOpen(true)}
                data-ocid="clips.empty_state.create_button"
              >
                <Plus className="w-4 h-4" />
                Create First Clip
              </Button>
            )}
          </div>
        ) : (
          <>
            {/* Stats bar */}
            <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-muted/30 border border-border text-sm">
              <div className="flex items-center gap-1.5 text-primary font-medium">
                <Flame className="w-4 h-4" />
                <span>
                  {displayClips.filter((c) => Number(c.hypeScore) > 50).length}{" "}
                  Hype Moments
                </span>
              </div>
              <div className="w-px h-4 bg-border" />
              <span className="text-muted-foreground">
                {displayClips.length} total clips
              </span>
              <div className="w-px h-4 bg-border" />
              <div className="flex items-center gap-1 text-secondary">
                <Share2 className="w-3.5 h-3.5" />
                <span>
                  {displayClips
                    .reduce((s, c) => s + Number(c.shareCount), 0)
                    .toLocaleString()}{" "}
                  shares
                </span>
              </div>
            </div>

            {displayClips.map((clip, i) => (
              <ClipCard
                key={clip.id}
                clip={clip}
                index={i}
                onPlay={handlePlay}
              />
            ))}
          </>
        )}
      </div>

      {/* Modals */}
      <CreateClipModal open={createOpen} onClose={() => setCreateOpen(false)} />
      {activeClip && (
        <PlaybackModal clip={activeClip} onClose={handleClosePlayer} />
      )}
    </div>
  );
}
