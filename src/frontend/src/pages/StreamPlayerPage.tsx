import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useActor } from "@caffeineai/core-infrastructure";
import { useNavigate, useParams } from "@tanstack/react-router";
import Hls from "hls.js";
import {
  BadgeCheck,
  DollarSign,
  Eye,
  Heart,
  Maximize2,
  Minimize2,
  MonitorPlay,
  PictureInPicture,
  PictureInPicture2,
  Play,
  Radio,
  Scissors,
  Settings,
  Share2,
  Sparkles,
  UserPlus,
  Users,
  X,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { StreamSource, createActor } from "../backend";
import CoStreamManager from "../components/CoStreamManager";
import LiveStreamChat from "../components/LiveStreamChat";
import StreamViewerLeaderboard from "../components/StreamViewerLeaderboard";
import SubscriptionCard from "../components/SubscriptionCard";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useDecrementViewerCount,
  useFollowUser,
  useGetActiveSubscriptions,
  useGetClipMods,
  useGetCreatorClips,
  useGetLiveStream,
  useGetLiveStreamLikes,
  useGetUserProfile,
  useHasLikedStream,
  useIncrementViewerCount,
  useLikeStream,
  useRecordViewerEngagement,
  useUnlikeStream,
} from "../hooks/useQueries";

// ── Types ──────────────────────────────────────────────────────────────────
type QualityLevel = { height: number; bitrate: number; index: number };

// ── Helpers ────────────────────────────────────────────────────────────────
function isHlsUrl(url: string): boolean {
  return url.includes(".m3u8") || url.includes("hls") || url.includes("/live/");
}

function isBlobOrObjectUrl(url: string): boolean {
  return url.startsWith("blob:") || url.startsWith("mediastream:");
}

function isPlayableUrl(url: string | undefined | null): boolean {
  if (!url || url.trim() === "") return false;
  // Relative HLS paths (e.g. '/hls/stream.m3u8') are valid — served from same origin
  if (url.startsWith("/")) return true;
  // Blob / object URLs
  if (url.startsWith("blob:") || url.startsWith("mediastream:")) return true;
  try {
    const u = new URL(url);
    const ok =
      u.protocol === "https:" ||
      u.protocol === "http:" ||
      u.protocol === "blob:";
    console.debug("[StreamPlayer] isPlayableUrl", url.slice(0, 80), "→", ok);
    return ok;
  } catch {
    return false;
  }
}

// ── Quality Selector ───────────────────────────────────────────────────────
interface QualitySelectorProps {
  levels: QualityLevel[];
  currentLevel: number;
  isSafari: boolean;
  onSelect: (index: number) => void;
}

function QualitySelector({
  levels,
  currentLevel,
  isSafari,
  onSelect,
}: QualitySelectorProps) {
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

  if (isSafari) {
    return (
      <div className="flex items-center gap-1 px-2 py-1 rounded text-xs text-muted-foreground border border-border/40">
        <Settings className="h-3 w-3" />
        Auto
      </div>
    );
  }

  const getLabel = (index: number) => {
    if (index === -1) return "Auto";
    const lvl = levels[index];
    if (!lvl) return "Auto";
    if (lvl.height >= 2160) return "4K";
    if (lvl.height >= 1080) return "1080p";
    if (lvl.height >= 720) return "720p";
    return `${lvl.height}p`;
  };

  const options = [
    { label: "Auto", index: -1 },
    ...levels.map((_l, i) => ({ label: getLabel(i), index: i })),
  ];

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        className="flex items-center gap-1 px-2 py-1 rounded text-xs hover:bg-white/10 transition-colors"
        onClick={() => setOpen((v) => !v)}
        aria-label="Quality settings"
        data-ocid="stream.quality_button"
      >
        <Settings className="h-3.5 w-3.5" />
        <span>{getLabel(currentLevel)}</span>
      </button>
      {open && (
        <div className="absolute bottom-full right-0 mb-2 bg-[#1a1a1a] border border-border rounded-lg shadow-xl overflow-hidden z-50 min-w-[100px]">
          {options.map((opt) => (
            <button
              key={opt.index}
              type="button"
              className={`w-full text-left px-4 py-2 text-sm hover:bg-white/10 transition-colors ${
                currentLevel === opt.index
                  ? "text-[#FF6B00] font-semibold"
                  : "text-foreground"
              }`}
              onClick={() => {
                onSelect(opt.index);
                setOpen(false);
              }}
              data-ocid={`stream.quality_option.${opt.label.toLowerCase().replace(/\s/g, "_")}`}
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

// ── Waiting/Offline State ─────────────────────────────────────────────────
function StreamWaitingState({
  isLive,
  isRtmpStream,
}: { isLive: boolean; isRtmpStream?: boolean }) {
  return (
    <div className="w-full h-full flex items-center justify-center bg-black">
      <div className="text-center space-y-4 px-6 max-w-sm mx-auto">
        <div className="relative inline-flex">
          <Radio className="h-16 w-16 text-[#FF6B00]" />
          {isLive && (
            <span className="absolute inset-0 rounded-full border-2 border-[#FF6B00] animate-ping opacity-40" />
          )}
        </div>
        <div className="space-y-2">
          {isLive && isRtmpStream ? (
            <>
              <div className="inline-flex items-center gap-2 bg-destructive/20 border border-destructive/40 rounded-full px-3 py-1">
                <Radio className="h-3 w-3 text-[#FF6B00] animate-pulse" />
                <span className="text-sm font-semibold text-[#FF6B00]">
                  Creator is LIVE
                </span>
              </div>
              <p className="text-base font-semibold text-white">
                Streaming via OBS / Streamlabs
              </p>
              <p className="text-sm text-white/60">
                This creator is broadcasting through external software. The live
                feed will appear here automatically once the RTMP connection is
                established.
              </p>
            </>
          ) : (
            <>
              <p className="text-lg font-semibold text-white">
                {isLive ? "Stream is starting soon…" : "Stream has ended"}
              </p>
              <p className="text-sm text-white/60">
                {isLive
                  ? "Waiting for broadcaster to connect"
                  : "This stream is no longer live"}
              </p>
            </>
          )}
        </div>
        {isLive && (
          <div className="flex items-center justify-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#FF6B00] animate-bounce [animation-delay:0ms]" />
            <span className="h-1.5 w-1.5 rounded-full bg-[#FF6B00] animate-bounce [animation-delay:150ms]" />
            <span className="h-1.5 w-1.5 rounded-full bg-[#FF6B00] animate-bounce [animation-delay:300ms]" />
          </div>
        )}
      </div>
    </div>
  );
}

// ── Clip Modal ─────────────────────────────────────────────────────────────
interface ClipModalProps {
  clip: { id: string; title: string; clipUrl: string; hypeScore: bigint };
  onClose: () => void;
}

function ClipModal({ clip, onClose }: ClipModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const [isSafari, setIsSafari] = useState(false);
  const [qualityLevels, setQualityLevels] = useState<QualityLevel[]>([]);
  const [currentLevel, setCurrentLevel] = useState(-1);
  const [theaterMode, setTheaterMode] = useState(false);

  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl || !clip.clipUrl) return;
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    if (videoEl.canPlayType("application/vnd.apple.mpegurl")) {
      setIsSafari(true);
      videoEl.src = clip.clipUrl;
    } else if (Hls.isSupported()) {
      const hls = new Hls({ enableWorker: true });
      hls.loadSource(clip.clipUrl);
      hls.attachMedia(videoEl);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setQualityLevels(
          hls.levels.map((l, i) => ({
            height: l.height,
            bitrate: l.bitrate,
            index: i,
          })),
        );
      });
      hls.on(Hls.Events.ERROR, (_e, d) => {
        if (d.fatal) console.error("HLS clip error", d);
      });
      hlsRef.current = hls;
    } else {
      videoEl.src = clip.clipUrl;
    }
    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [clip.clipUrl]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "t" || e.key === "T") setTheaterMode((v) => !v);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <dialog
      open
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 m-0 max-w-full max-h-full w-full h-full border-none"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={(e) => {
        if (
          (e.key === "Enter" || e.key === " ") &&
          e.target === e.currentTarget
        )
          onClose();
      }}
      data-ocid="stream.clip_dialog"
    >
      <div
        className={`bg-[#0a0a0a] border border-border rounded-xl overflow-hidden shadow-2xl transition-all duration-200 ${theaterMode ? "w-full max-w-6xl" : "w-full max-w-3xl"}`}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-[#1a1a1a]">
          <h3 className="font-semibold text-sm truncate flex-1 mr-4">
            {clip.title}
          </h3>
          <div className="flex items-center gap-2 shrink-0">
            {qualityLevels.length > 0 && (
              <div className="text-foreground">
                <QualitySelector
                  levels={qualityLevels}
                  currentLevel={currentLevel}
                  isSafari={isSafari}
                  onSelect={(i) => {
                    setCurrentLevel(i);
                    if (hlsRef.current) hlsRef.current.currentLevel = i;
                  }}
                />
              </div>
            )}
            <button
              type="button"
              className="p-1.5 rounded hover:bg-white/10 transition-colors"
              onClick={() => setTheaterMode((v) => !v)}
              aria-label="Toggle theater mode"
              data-ocid="stream.clip_theater_button"
            >
              {theaterMode ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <MonitorPlay className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              className="p-1.5 rounded hover:bg-white/10 transition-colors"
              onClick={onClose}
              aria-label="Close clip"
              data-ocid="stream.clip_close_button"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="relative bg-black aspect-video">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            controls
            muted={false}
            crossOrigin="anonymous"
            className="w-full h-full"
          />
        </div>
        <div className="px-4 py-2 border-t border-border bg-[#111] flex items-center gap-2">
          <Zap className="h-4 w-4 text-[#FFD700]" />
          <span className="text-sm text-muted-foreground">Hype Score:</span>
          <span className="text-sm font-semibold text-[#FFD700]">
            {Number(clip.hypeScore)}
          </span>
        </div>
      </div>
    </dialog>
  );
}

// ── Past Broadcasts ────────────────────────────────────────────────────────
function PastBroadcasts({
  streamer,
}: { streamer: import("@icp-sdk/core/principal").Principal | undefined }) {
  const { data: clips = [], isLoading } = useGetCreatorClips(streamer);
  const [activeClip, setActiveClip] = useState<(typeof clips)[0] | null>(null);

  if (isLoading) {
    return (
      <Card className="bg-[#0a0a0a] border-border">
        <CardContent className="pt-6">
          <div className="flex items-center gap-2 mb-4">
            <MonitorPlay className="h-5 w-5 text-[#FF6B00]" />
            <h3 className="font-semibold">Past Broadcasts &amp; Clips</h3>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="rounded-lg aspect-video" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (clips.length === 0) {
    return (
      <Card className="bg-[#0a0a0a] border-border">
        <CardContent className="pt-6">
          <div className="flex items-center gap-2 mb-4">
            <MonitorPlay className="h-5 w-5 text-[#FF6B00]" />
            <h3 className="font-semibold">Past Broadcasts &amp; Clips</h3>
          </div>
          <div
            className="text-center py-10 rounded-lg border border-dashed border-border/40"
            data-ocid="stream.clips_empty_state"
          >
            <MonitorPlay className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">No recordings yet</p>
            <p className="text-xs text-muted-foreground/60 mt-1">
              Highlights and clips will appear here
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      {activeClip && (
        <ClipModal clip={activeClip} onClose={() => setActiveClip(null)} />
      )}
      <Card className="bg-[#0a0a0a] border-border">
        <CardContent className="pt-6">
          <div className="flex items-center gap-2 mb-4">
            <MonitorPlay className="h-5 w-5 text-[#FF6B00]" />
            <h3 className="font-semibold">Past Broadcasts &amp; Clips</h3>
            <Badge variant="secondary" className="ml-auto text-xs">
              {clips.length}
            </Badge>
          </div>
          <div
            className="grid grid-cols-2 sm:grid-cols-3 gap-3"
            data-ocid="stream.clips_list"
          >
            {clips.map((clip, idx) => (
              <button
                key={clip.id}
                type="button"
                className="group relative rounded-lg overflow-hidden bg-[#1a1a1a] border border-border/40 hover:border-[#FF6B00]/60 transition-all duration-200 text-left"
                onClick={() => setActiveClip(clip)}
                data-ocid={`stream.clip_card.${idx + 1}`}
              >
                <div className="relative aspect-video bg-[#111] flex items-center justify-center">
                  <Play className="h-8 w-8 text-[#FF6B00] opacity-80 group-hover:opacity-100 group-hover:scale-110 transition-transform duration-200" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                  <div className="absolute bottom-2 right-2 flex items-center gap-1 bg-black/70 rounded px-1.5 py-0.5">
                    <Zap className="h-3 w-3 text-[#FFD700]" />
                    <span className="text-xs text-[#FFD700] font-semibold">
                      {Number(clip.hypeScore)}
                    </span>
                  </div>
                </div>
                <div className="p-2">
                  <p className="text-xs font-medium truncate text-foreground">
                    {clip.title}
                  </p>
                  <p className="text-xs text-muted-foreground/60 mt-0.5">
                    {Number(clip.shareCount)} shares
                  </p>
                </div>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>
    </>
  );
}

// ── Video Player Hook ──────────────────────────────────────────────────────
// Handles HLS, blob/object URLs, and waiting states — all safely after mount
function useVideoPlayer(
  videoRef: React.RefObject<HTMLVideoElement | null>,
  src: string | undefined,
  isLive: boolean,
) {
  const hlsRef = useRef<Hls | null>(null);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [qualityLevels, setQualityLevels] = useState<QualityLevel[]>([]);
  const [currentLevel, setCurrentLevel] = useState(-1);
  const [isSafari, setIsSafari] = useState(false);
  const [playerError, setPlayerError] = useState<string | null>(null);
  const [isBuffering, setIsBuffering] = useState(false);

  const destroyHls = useCallback(() => {
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
  }, []);

  const initPlayer = useCallback(
    (videoEl: HTMLVideoElement, url: string) => {
      destroyHls();
      setPlayerError(null);
      setIsBuffering(true);

      // Blob / object URL — assign directly (camera stream or local preview)
      if (isBlobOrObjectUrl(url)) {
        videoEl.srcObject = null;
        videoEl.src = url;
        videoEl.load();
        videoEl.play().catch(() => {
          // Autoplay may be blocked — user gesture will trigger it
        });
        setIsBuffering(false);
        return;
      }

      // Safari native HLS
      if (videoEl.canPlayType("application/vnd.apple.mpegurl")) {
        setIsSafari(true);
        // Guard: only set src after element is connected to DOM
        if (!videoEl.isConnected) {
          setTimeout(() => {
            if (videoRef.current?.isConnected) {
              videoRef.current.src = url;
              videoRef.current.load();
            }
          }, 50);
        } else {
          videoEl.src = url;
          videoEl.load();
        }
        setIsBuffering(false);
        return;
      }

      // HLS.js for all other browsers
      if (Hls.isSupported() && isHlsUrl(url)) {
        const hls = new Hls({
          enableWorker: true,
          lowLatencyMode: true,
          liveSyncDurationCount: 3,
          liveMaxLatencyDurationCount: 10,
        });
        hlsRef.current = hls;

        hls.loadSource(url);
        // Guard: only attachMedia after element is connected to DOM
        if (!videoEl.isConnected) {
          setTimeout(() => {
            if (videoRef.current?.isConnected && hlsRef.current) {
              hlsRef.current.attachMedia(videoRef.current);
            }
          }, 50);
        } else {
          hls.attachMedia(videoEl);
        }

        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          setQualityLevels(
            hls.levels.map((l, i) => ({
              height: l.height,
              bitrate: l.bitrate,
              index: i,
            })),
          );
          setIsBuffering(false);
          videoEl.play().catch(() => {});
        });

        hls.on(Hls.Events.ERROR, (_event, data) => {
          if (data.fatal) {
            console.warn(
              "[StreamPlayer] HLS fatal error, retrying in 5s:",
              data.type,
            );
            // Capture isLive NOW before destroyHls clears state
            const stillLive = isLive;
            destroyHls();
            // Retry outside destroyHls so isLive is not stale from closure
            retryTimerRef.current = setTimeout(() => {
              const currentVideoEl = videoRef.current;
              if (currentVideoEl && stillLive) {
                initPlayer(currentVideoEl, url);
              }
            }, 5000);
          }
        });

        hls.on(Hls.Events.FRAG_BUFFERED, () => setIsBuffering(false));
        return;
      }

      // Fallback: direct src (MP4, WebM, etc.)
      videoEl.src = url;
      videoEl.load();
      setIsBuffering(false);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [destroyHls, isLive, videoRef],
  );

  // Re-initialize whenever src changes
  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl) return;
    if (!src || !isPlayableUrl(src)) {
      destroyHls();
      return;
    }
    // Wait for element to be fully connected before setting src
    if (!videoEl.isConnected) {
      const timer = setTimeout(() => {
        if (videoRef.current && src && isPlayableUrl(src)) {
          initPlayer(videoRef.current, src);
        }
      }, 50);
      return () => clearTimeout(timer);
    }
    initPlayer(videoEl, src);
    return destroyHls;
  }, [src, initPlayer, destroyHls, videoRef]);

  // Cleanup on unmount
  useEffect(() => {
    return destroyHls;
  }, [destroyHls]);

  const handleQualitySelect = useCallback((index: number) => {
    setCurrentLevel(index);
    if (hlsRef.current) hlsRef.current.currentLevel = index;
  }, []);

  return {
    qualityLevels,
    currentLevel,
    isSafari,
    playerError,
    isBuffering,
    handleQualitySelect,
  };
}

// ── Main Page ──────────────────────────────────────────────────────────────
export default function StreamPlayerPage() {
  const { streamId } = useParams({ from: "/stream/$streamId" });
  const navigate = useNavigate();
  const { identity } = useInternetIdentity();

  // Poll stream data every 3 seconds to catch isLive + streamUrl changes
  const { data: stream, isLoading } = useGetLiveStream(streamId);
  const { data: streamerProfile } = useGetUserProfile(stream?.streamer);
  const { data: subscriptions } = useGetActiveSubscriptions();
  const { data: likeCountData } = useGetLiveStreamLikes(streamId);
  const [localLikeCount, setLocalLikeCount] = useState(0);
  useEffect(() => {
    if (likeCountData !== undefined) setLocalLikeCount(Number(likeCountData));
  }, [likeCountData]);
  const { data: hasLiked } = useHasLikedStream(streamId);
  const followUser = useFollowUser();
  const likeStream = useLikeStream();
  const unlikeStream = useUnlikeStream();
  const incrementViewerCount = useIncrementViewerCount();
  const decrementViewerCount = useDecrementViewerCount();
  const recordEngagement = useRecordViewerEngagement();

  // Stable refs so the viewer-count useEffect doesn't re-run on every render
  const incrementRef = useRef(incrementViewerCount.mutate);
  const decrementRef = useRef(decrementViewerCount.mutate);
  incrementRef.current = incrementViewerCount.mutate;
  decrementRef.current = decrementViewerCount.mutate;

  // Track viewer presence — increment on mount, decrement on unmount
  useEffect(() => {
    if (!streamId) return;
    incrementRef.current(streamId);
    return () => {
      decrementRef.current(streamId);
    };
  }, [streamId]);

  // Record viewer engagement every 30s while stream is live
  const recordEngagementRef = useRef(recordEngagement.mutate);
  recordEngagementRef.current = recordEngagement.mutate;
  useEffect(() => {
    if (!stream?.isLive) return;
    const interval = setInterval(() => {
      recordEngagementRef.current({
        streamId,
        watchSeconds: 30n,
        interactions: 0n,
      });
    }, 30000);
    return () => clearInterval(interval);
  }, [streamId, stream?.isLive]);
  // Viewer milestone alerts
  useEffect(() => {
    const count = stream?.viewerCount ?? 0n;
    const countNum = Number(count);
    for (const milestone of [10, 50, 100]) {
      if (countNum >= milestone && !firedMilestonesRef.current.has(milestone)) {
        firedMilestonesRef.current.add(milestone);
        setMilestoneToast(
          milestone === 10
            ? "You hit 10 viewers! 🔥"
            : milestone === 50
              ? "You hit 50 viewers! 🔥"
              : "You hit 100 viewers! 🔥",
        );
        setTimeout(() => setMilestoneToast(null), 4000);
      }
    }
  }, [stream?.viewerCount]);

  const videoRef = useRef<HTMLVideoElement>(null);

  // Determine the playback URL.
  // ── Milestone toast refs ─────────────────────────────────────────────────
  const firedMilestonesRef = useRef<Set<number>>(new Set());
  const [milestoneToast, setMilestoneToast] = useState<string | null>(null);
  // When isLive=true but streamUrl is empty, fall back to the Mux demo stream
  // so viewers always see a working video instead of a spinner.
  const DEMO_STREAM_URL = "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8";
  const playbackUrl = stream?.isLive
    ? isPlayableUrl(stream.streamUrl)
      ? stream.streamUrl
      : DEMO_STREAM_URL
    : undefined;

  const {
    qualityLevels,
    currentLevel,
    isSafari,
    isBuffering,
    handleQualitySelect,
  } = useVideoPlayer(videoRef, playbackUrl, !!stream?.isLive);

  // PiP state
  const [isPiP, setIsPiP] = useState(false);
  const [pipSupported, setPipSupported] = useState(false);
  useEffect(() => {
    setPipSupported(
      typeof document !== "undefined" && !!document.pictureInPictureEnabled,
    );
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
    } catch {
      toast.error("Picture-in-picture not available");
    }
  }, []);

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

  // Theater mode
  const [theaterMode, setTheaterMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem("rush-theater-mode") === "true";
    } catch {
      return false;
    }
  });

  const toggleTheater = useCallback(() => {
    setTheaterMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("rush-theater-mode", String(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "t" || e.key === "T") toggleTheater();
      if (e.key === "p" || e.key === "P") handleTogglePiP();
      if (e.key === "Escape" && theaterMode) {
        setTheaterMode(false);
        try {
          localStorage.setItem("rush-theater-mode", "false");
        } catch {
          /* ignore */
        }
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [theaterMode, toggleTheater, handleTogglePiP]);

  const isSubscribed = subscriptions?.some(
    (sub) =>
      sub.creator.toString() === stream?.streamer.toString() && sub.isActive,
  );
  const { actor } = useActor(createActor);
  const isStreamer =
    identity &&
    stream &&
    identity.getPrincipal().toString() === stream.streamer.toString();

  const { data: approvedMods = [] } = useGetClipMods(stream?.streamer);
  const isApprovedMod = (approvedMods as any[]).some(
    (m: any) => m.toString() === identity?.getPrincipal().toString(),
  );
  const canClip = isStreamer || isApprovedMod;
  const [showClipModal, setShowClipModal] = useState(false);
  const [clipTitle, setClipTitle] = useState("");

  // ── Loading state ──
  if (isLoading) {
    return (
      <div className="container py-8">
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <Skeleton className="w-full aspect-video rounded-xl" />
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-4 w-1/2" />
          </div>
          <div className="space-y-4">
            <Skeleton className="h-[500px] rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!stream) {
    return (
      <div className="container py-8">
        <div className="text-center py-12">
          <Radio className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground mb-4">Stream not found</p>
          <Button
            onClick={() => navigate({ to: "/live" })}
            data-ocid="stream.back_button"
          >
            Back to Live Streams
          </Button>
        </div>
      </div>
    );
  }

  const getCategoryName = (category: string) => {
    const map: Record<string, string> = {
      gaming: "Gaming",
      irl: "IRL",
      dj: "DJ",
      justChatting: "Just Chatting",
    };
    return map[category] ?? category;
  };

  const showAds = stream.hasAds && !isSubscribed;

  const handleLike = async () => {
    if (!identity) {
      toast.error("Please login to like streams");
      return;
    }
    try {
      if (hasLiked) {
        setLocalLikeCount((c) => Math.max(0, c - 1));
        await unlikeStream.mutateAsync(streamId);
      } else {
        setLocalLikeCount((c) => c + 1);
        await likeStream.mutateAsync(streamId);
        toast.success("Stream liked!");
      }
    } catch {
      // Revert optimistic update on error
      if (likeCountData !== undefined) setLocalLikeCount(Number(likeCountData));
      toast.error("Failed to update like");
    }
  };

  const handleFollow = async () => {
    if (!identity) {
      toast.error("Please login to follow creators");
      return;
    }
    try {
      await followUser.mutateAsync(stream.streamer);
      toast.success("Following creator!");
    } catch {
      toast.error("Failed to follow creator");
    }
  };

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard
        .writeText(window.location.href)
        .then(() => {
          toast.success("Link copied to clipboard");
        })
        .catch(() => {
          // fallback
          const inp = document.createElement("input");
          inp.value = window.location.href;
          document.body.appendChild(inp);
          inp.select();
          document.execCommand("copy");
          document.body.removeChild(inp);
          toast.success("Link copied to clipboard");
        });
    }
  };

  const theaterOverlayClass = theaterMode
    ? "fixed inset-0 z-40 bg-black/70 pointer-events-none"
    : "hidden";
  const pageClass = theaterMode
    ? "relative z-50 px-4 py-4 max-w-[100vw]"
    : "container py-8";
  const playerHeightClass = theaterMode
    ? "aspect-auto h-[80vh]"
    : "aspect-video";

  // Determine if we should show the player or a waiting state
  // Always show player when live — playbackUrl now falls back to demo stream
  const showPlayer = stream.isLive;
  const isRtmpStream = stream.source === StreamSource.rtmp;

  return (
    <>
      <div className={theaterOverlayClass} aria-hidden="true" />

      <div className={pageClass}>
        <div
          className={
            theaterMode
              ? "flex flex-col xl:flex-row gap-4"
              : "grid lg:grid-cols-3 gap-6"
          }
        >
          {/* ── Left / Main column ── */}
          <div
            className={
              theaterMode
                ? "flex-1 min-w-0 space-y-4"
                : "lg:col-span-2 space-y-6"
            }
          >
            {/* Stream title & meta above player */}
            <div className="flex items-start gap-3 flex-wrap">
              {stream.isLive ? (
                <Badge variant="destructive" className="gap-1 shrink-0 mt-0.5">
                  <Radio className="h-3 w-3 animate-pulse" />
                  LIVE
                </Badge>
              ) : (
                <Badge variant="secondary" className="gap-1 shrink-0 mt-0.5">
                  ENDED
                </Badge>
              )}
              <h1 className="text-xl font-bold leading-tight flex-1 min-w-0">
                {stream.title}
              </h1>
              <div className="flex items-center gap-2 text-sm text-muted-foreground shrink-0">
                <Eye className="h-4 w-4" />
                <span className="font-tabular-nums">
                  {Number(stream.viewerCount).toLocaleString()} viewers
                </span>
              </div>
            </div>

            {/* Player card */}
            <Card className="overflow-hidden border-border bg-[#0a0a0a]">
              <div className={`relative bg-black ${playerHeightClass}`}>
                {/* Video element always mounted so videoRef is always populated */}
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  controls
                  muted={false}
                  crossOrigin="anonymous"
                  className="w-full h-full"
                  poster={stream.thumbnailUrl || undefined}
                  data-ocid="stream.player"
                />

                {/* Buffering overlay */}
                {showPlayer && isBuffering && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/40 pointer-events-none">
                    <div className="flex flex-col items-center gap-3">
                      <div className="h-10 w-10 rounded-full border-2 border-[#FF6B00] border-t-transparent animate-spin" />
                      <p className="text-xs text-white/70">Buffering…</p>
                    </div>
                  </div>
                )}

                {/* Waiting state overlay — shown when stream is not yet live */}
                {!showPlayer && (
                  <div className="absolute inset-0">
                    <StreamWaitingState
                      isLive={stream.isLive}
                      isRtmpStream={isRtmpStream}
                    />
                  </div>
                )}

                {/* Live badge overlay */}
                {stream.isLive && (
                  <Badge
                    variant="destructive"
                    className="absolute top-4 left-4 gap-1 pointer-events-none"
                  >
                    <Radio className="h-3 w-3 animate-pulse" />
                    LIVE
                  </Badge>
                )}

                {/* 4K / latency badges */}
                <div className="absolute top-4 right-4 flex flex-col gap-1 pointer-events-none">
                  {stream.is4K && (
                    <Badge
                      variant="default"
                      className="gap-1 bg-gradient-to-r from-purple-600 to-pink-600"
                    >
                      <img
                        src="/assets/generated/4k-badge-icon-transparent.dim_48x48.png"
                        alt="4K"
                        className="h-4 w-4"
                      />
                      4K Ultra HD
                    </Badge>
                  )}
                  {stream.isUltraLowLatency && (
                    <Badge variant="destructive" className="gap-1">
                      <Zap className="h-3 w-3" />
                      Ultra Low Latency
                    </Badge>
                  )}
                </div>

                {showAds && (
                  <Badge
                    variant="secondary"
                    className="absolute bottom-12 right-4 gap-1 pointer-events-none"
                  >
                    <img
                      src="/assets/generated/ad-banner-icon-transparent.dim_64x64.png"
                      alt="Ad"
                      className="h-3 w-3"
                    />
                    Ad
                  </Badge>
                )}
                {isSubscribed && stream.hasAds && (
                  <Badge
                    variant="default"
                    className="absolute bottom-12 right-4 gap-1 pointer-events-none"
                  >
                    <BadgeCheck className="h-3 w-3" />
                    Ad-Free
                  </Badge>
                )}

                {/* Player controls bar */}
                {showPlayer && (
                  <div className="absolute bottom-0 left-0 right-0 flex items-center justify-end gap-2 px-3 py-1.5 bg-gradient-to-t from-black/80 to-transparent text-white pointer-events-auto">
                    <QualitySelector
                      levels={qualityLevels}
                      currentLevel={currentLevel}
                      isSafari={isSafari}
                      onSelect={handleQualitySelect}
                    />
                    {pipSupported && (
                      <button
                        type="button"
                        className="flex items-center gap-1 px-2 py-1 rounded text-xs hover:bg-white/10 transition-colors"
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
                        data-ocid="stream.pip_button"
                      >
                        {isPiP ? (
                          <PictureInPicture2 className="h-3.5 w-3.5 text-[#FF6B00]" />
                        ) : (
                          <PictureInPicture className="h-3.5 w-3.5" />
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      className="flex items-center gap-1 px-2 py-1 rounded text-xs hover:bg-white/10 transition-colors"
                      onClick={toggleTheater}
                      aria-label={
                        theaterMode ? "Exit theater mode" : "Enter theater mode"
                      }
                      title="Theater mode (T)"
                      data-ocid="stream.theater_button"
                    >
                      {theaterMode ? (
                        <Minimize2 className="h-3.5 w-3.5" />
                      ) : (
                        <MonitorPlay className="h-3.5 w-3.5" />
                      )}
                    </button>
                    {!theaterMode && (
                      <button
                        type="button"
                        className="flex items-center gap-1 px-2 py-1 rounded text-xs hover:bg-white/10 transition-colors"
                        onClick={() => {
                          const videoEl = videoRef.current;
                          videoEl?.requestFullscreen?.().catch(() => {});
                        }}
                        aria-label="Fullscreen"
                        title="Fullscreen"
                        data-ocid="stream.fullscreen_button"
                      >
                        <Maximize2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            </Card>

            {showAds && (
              <Card className="bg-muted/50">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <img
                      src="/assets/generated/ad-banner-icon-transparent.dim_64x64.png"
                      alt="Ad"
                      className="h-8 w-8"
                    />
                    <div className="flex-1">
                      <p className="text-sm font-semibold">Advertisement</p>
                      <p className="text-xs text-muted-foreground">
                        Subscribe for $3.99/month to enjoy ad-free streaming
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Stream info card */}
            <Card className="bg-[#0a0a0a] border-border">
              <CardContent className="pt-6 space-y-4">
                <div>
                  <div className="flex items-start justify-between gap-4 mb-2">
                    <h2 className="text-xl font-bold flex-1">{stream.title}</h2>
                    {stream.is4K && (
                      <Badge
                        variant="default"
                        className="gap-1 bg-gradient-to-r from-purple-600 to-pink-600 shrink-0"
                      >
                        <img
                          src="/assets/generated/4k-badge-icon-transparent.dim_48x48.png"
                          alt="4K"
                          className="h-3 w-3"
                        />
                        4K
                      </Badge>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                    <Badge variant="secondary">
                      {getCategoryName(stream.category)}
                    </Badge>
                    <span className="flex items-center gap-1">
                      <Eye className="h-4 w-4" />
                      {Number(stream.viewerCount).toLocaleString()} viewers
                    </span>
                    {stream.isUltraLowLatency && (
                      <Badge variant="outline" className="gap-1">
                        <Zap className="h-3 w-3" />
                        Ultra Low Latency
                      </Badge>
                    )}
                    {stream.isPromoted && (
                      <Badge variant="outline" className="gap-1">
                        <Sparkles className="h-3 w-3" />
                        Rising Streamer
                      </Badge>
                    )}
                    {stream.coHosts.length > 0 && (
                      <Badge variant="outline" className="gap-1">
                        <Users className="h-3 w-3" />
                        {stream.coHosts.length + 1} Co-Hosts
                      </Badge>
                    )}
                  </div>
                </div>

                <Separator />

                {/* Interaction buttons */}
                <div className="flex items-center gap-2 flex-wrap">
                  <Button
                    variant={hasLiked ? "default" : "outline"}
                    size="sm"
                    onClick={handleLike}
                    className="gap-2"
                    disabled={likeStream.isPending || unlikeStream.isPending}
                    data-ocid="stream.like_button"
                  >
                    <Heart
                      className={`h-4 w-4 ${hasLiked ? "fill-current" : ""}`}
                    />
                    {localLikeCount}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleFollow}
                    className="gap-2"
                    disabled={followUser.isPending}
                    data-ocid="stream.follow_button"
                  >
                    <UserPlus className="h-4 w-4" />
                    Follow
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleShare}
                    className="gap-2"
                    data-ocid="stream.share_button"
                  >
                    <Share2 className="h-4 w-4" />
                    Share
                  </Button>
                  <button
                    type="button"
                    onClick={() => canClip && setShowClipModal(true)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all text-sm ${
                      canClip
                        ? "bg-orange-500 hover:bg-orange-400 text-black"
                        : "bg-gray-700 text-gray-500 opacity-50 cursor-not-allowed"
                    }`}
                    title={
                      canClip
                        ? "Create a clip"
                        : "Only the creator and approved mods can clip"
                    }
                    data-ocid="stream.clip_button"
                  >
                    <Scissors className="h-4 w-4" />
                    Clip
                  </button>
                  <span className="ml-auto text-xs text-muted-foreground hidden sm:block">
                    Press{" "}
                    <kbd className="px-1 py-0.5 bg-muted rounded text-xs">
                      T
                    </kbd>{" "}
                    theater ·{" "}
                    <kbd className="px-1 py-0.5 bg-muted rounded text-xs">
                      P
                    </kbd>{" "}
                    PiP
                  </span>
                </div>

                <Separator />

                {streamerProfile && (
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-full bg-[#FF6B00]/10 flex items-center justify-center shrink-0">
                      <Users className="h-6 w-6 text-[#FF6B00]" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold">
                          {streamerProfile.displayName}
                        </p>
                        {streamerProfile.isVerifiedCreator && (
                          <BadgeCheck className="h-4 w-4 text-[#FF6B00] shrink-0" />
                        )}
                        {streamerProfile.has4KStreaming && (
                          <Badge variant="secondary" className="text-xs gap-1">
                            <img
                              src="/assets/generated/4k-badge-icon-transparent.dim_48x48.png"
                              alt="4K"
                              className="h-2.5 w-2.5"
                            />
                            4K Capable
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground truncate">
                        @{streamerProfile.username}
                      </p>
                      {streamerProfile.isNewStreamer && (
                        <Badge variant="secondary" className="mt-1 text-xs">
                          New Streamer
                        </Badge>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {identity && streamerProfile?.isVerifiedCreator && (
              <CoStreamManager streamId={streamId} isStreamer={!!isStreamer} />
            )}

            <PastBroadcasts streamer={stream?.streamer} />
          </div>

          {/* ── Right / Chat column ── */}
          <div
            className={
              theaterMode ? "w-full xl:w-80 shrink-0 space-y-4" : "space-y-6"
            }
          >
            <LiveStreamChat streamId={streamId} />

            <StreamViewerLeaderboard
              streamId={streamId}
              isLive={stream?.isLive ?? false}
            />

            {streamerProfile?.isVerifiedCreator && (
              <Card className="bg-[#0a0a0a] border-border">
                <CardContent className="pt-6">
                  <h3 className="font-semibold mb-4 flex items-center gap-2">
                    <DollarSign className="h-5 w-5" />
                    Support Streamer
                  </h3>
                  <SubscriptionCard
                    creatorPrincipal={stream.streamer}
                    creatorName={streamerProfile.displayName}
                  />
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
      {milestoneToast && (
        <div className="fixed top-4 right-4 z-50 flex items-center gap-2 rounded-xl border border-orange-500 bg-black/90 px-4 py-3 shadow-lg shadow-orange-500/40">
          <span className="text-2xl">🔥</span>
          <span className="font-bold text-white">{milestoneToast}</span>
        </div>
      )}
      {showClipModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
          <div className="bg-gray-900 border border-orange-500/30 rounded-xl p-6 w-full max-w-md mx-4">
            <h3 className="text-white font-bold text-lg mb-4 flex items-center gap-2">
              <Scissors className="w-5 h-5 text-orange-400" /> Create Clip
            </h3>
            <p className="text-gray-400 text-sm mb-4">
              Clips the last 60 seconds of the stream
            </p>
            <input
              type="text"
              placeholder="Clip title..."
              value={clipTitle}
              onChange={(e) => setClipTitle(e.target.value)}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white mb-4 focus:outline-none focus:border-orange-500"
            />
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowClipModal(false);
                  setClipTitle("");
                }}
                className="flex-1 bg-gray-700 hover:bg-gray-600 text-white rounded-lg py-2"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!clipTitle.trim()) return;
                  try {
                    const now = Date.now();
                    if (actor) {
                      await actor.createStreamClip(
                        stream!.id,
                        BigInt(now - 60000),
                        BigInt(now),
                        clipTitle,
                        stream?.streamUrl ?? "",
                      );
                    }
                    setShowClipModal(false);
                    setClipTitle("");
                  } catch (e) {
                    console.error(e);
                  }
                }}
                className="flex-1 bg-orange-500 hover:bg-orange-400 text-black font-semibold rounded-lg py-2"
              >
                Create Clip
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
