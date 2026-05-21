import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { loadConfig } from "@caffeineai/core-infrastructure";
import { StorageClient } from "@caffeineai/object-storage";
import { HttpAgent } from "@icp-sdk/core/agent";
import { useNavigate, useParams } from "@tanstack/react-router";
import Hls from "hls.js";
import {
  BadgeCheck,
  DollarSign,
  Heart,
  Maximize,
  Maximize2,
  MessageSquare,
  Minimize2,
  Pause,
  PictureInPicture,
  PictureInPicture2,
  Play,
  Settings,
  Share2,
  VideoOff,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import SubscriptionCard from "../components/SubscriptionCard";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useAddComment,
  useGetComments,
  useGetUserProfile,
  useGetVideo,
  useLikeVideo,
  useUnlikeVideo,
} from "../hooks/useQueries";

const THEATER_STORAGE_KEY = "rush-theater-mode-video";

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;
type SpeedOption = (typeof SPEED_OPTIONS)[number];

type QualityLevel = { height: number; index: number; label: string };

/**
 * Resolves a fresh playback URL for a video.
 *
 * Priority chain:
 *  1. objectStorageId → StorageClient.getDirectURL(hash)  [always fresh, never expired]
 *  2. videoUrl if it starts with http  [fallback — may be stale/expired]
 *
 * Stored videoUrls can expire. objectStorageId gives a fresh signed URL every
 * time via getDirectURL(), so it is the authoritative source when available.
 *
 * Returns empty string only if both paths fail.
 */
async function resolvePlaybackUrl(
  objectStorageId: string | null | undefined,
  videoUrl: string | null | undefined,
): Promise<string> {
  // Normalize objectStorageId — IC Candid sometimes returns option types as arrays
  const storageId = Array.isArray(objectStorageId)
    ? (objectStorageId[0] ?? "")
    : (objectStorageId ?? "");

  // Path 1 (primary): fetch a fresh URL via the storage hash.
  // Always attempt this when a hash is present — no pre-flight config guard
  // that could cause silent fallthrough to an expired stored URL.
  if (storageId.trim().length > 0) {
    try {
      const config = await loadConfig();
      // Build the storage client with whatever config fields are available.
      // StorageClient handles missing optional fields gracefully.
      const agent = new HttpAgent({
        host: config?.backend_host ?? "https://icp-api.io",
      });
      const storageClient = new StorageClient(
        config?.bucket_name ?? "",
        config?.storage_gateway_url ?? "",
        config?.backend_canister_id ?? "",
        config?.project_id ?? "",
        agent,
      );
      console.info(
        "[VideoPlayer] Fetching fresh URL for storageId:",
        storageId.trim(),
      );
      const freshUrl = await Promise.race([
        storageClient.getDirectURL(storageId.trim()),
        new Promise<string>((_, reject) =>
          setTimeout(() => reject(new Error("Storage timeout")), 5000),
        ),
      ]);
      console.info("[VideoPlayer] getDirectURL result:", freshUrl);
      if (freshUrl?.startsWith("http")) {
        console.info("[VideoPlayer] Resolved fresh URL via objectStorageId");
        return freshUrl;
      }
      console.warn(
        "[VideoPlayer] getDirectURL returned invalid URL:",
        freshUrl,
      );
    } catch (err) {
      console.warn(
        "[VideoPlayer] objectStorageId lookup failed, trying stored URL:",
        err,
      );
    }
  }

  // Path 2 (fallback): use the stored videoUrl saved at upload time.
  const storedUrl = (videoUrl ?? "").trim();
  if (storedUrl.startsWith("http")) {
    console.info("[VideoPlayer] Using stored videoUrl as fallback:", storedUrl);
    return storedUrl;
  }

  // Both paths failed
  console.error(
    "[VideoPlayer] No valid playback URL — objectStorageId:",
    objectStorageId,
    "videoUrl:",
    videoUrl,
  );
  return "";
}

export default function VideoPlayerPage() {
  const { videoId } = useParams({ from: "/watch/$videoId" });
  const navigate = useNavigate();
  const { identity } = useInternetIdentity();
  const { data: video, isLoading } = useGetVideo(videoId);
  const { data: comments } = useGetComments(videoId);
  const { data: uploaderProfile } = useGetUserProfile(video?.uploader);
  const addComment = useAddComment();
  const likeVideo = useLikeVideo();
  const unlikeVideo = useUnlikeVideo();

  const [commentText, setCommentText] = useState("");
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [hasLiked, setHasLiked] = useState(false);
  const [isTheater, setIsTheater] = useState(() => {
    try {
      return localStorage.getItem(THEATER_STORAGE_KEY) === "true";
    } catch {
      return false;
    }
  });
  const [isHls, setIsHls] = useState(false);
  const [qualityLevels, setQualityLevels] = useState<QualityLevel[]>([]);
  const [currentQuality, setCurrentQuality] = useState<number>(-1);
  const [showQualityMenu, setShowQualityMenu] = useState(false);
  const [isPiP, setIsPiP] = useState(false);
  const [pipSupported, setPipSupported] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<SpeedOption>(1);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [localLikeCount, setLocalLikeCount] = useState(0);

  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const qualityMenuRef = useRef<HTMLDivElement>(null);
  const speedMenuRef = useRef<HTMLDivElement>(null);

  // Resolved playback URL — starts empty, filled once video loads + URL resolves
  const [playbackUrl, setPlaybackUrl] = useState<string>("");
  const [urlResolving, setUrlResolving] = useState(false);

  // Sync localLikeCount when video data arrives
  useEffect(() => {
    if (video) {
      setLocalLikeCount(Number(video.likeCount));
    }
  }, [video]);

  // Resolve the playback URL whenever the video record arrives
  useEffect(() => {
    if (!video) return;

    setUrlResolving(true);
    resolvePlaybackUrl(video.objectStorageId, video.videoUrl)
      .then((url) => {
        setPlaybackUrl(url);
      })
      .finally(() => {
        setUrlResolving(false);
      });
  }, [video]);

  // Check PiP support once
  // Autoplay with sound when playback URL resolves
  useEffect(() => {
    if (playbackUrl && videoRef.current) {
      videoRef.current.muted = false;
      videoRef.current.play().catch(() => {});
    }
  }, [playbackUrl]);

  useEffect(() => {
    setPipSupported(
      typeof document !== "undefined" && !!document.pictureInPictureEnabled,
    );
  }, []);

  // Theater mode keyboard shortcut
  const handleToggleTheater = useCallback(() => {
    setIsTheater((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(THEATER_STORAGE_KEY, String(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  // PiP toggle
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

  // Listen for PiP events on the video element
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

  // Playback speed
  const handleSpeedChange = useCallback((speed: SpeedOption) => {
    setPlaybackSpeed(speed);
    setShowSpeedMenu(false);
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
    }
  }, []);

  // Apply speed when video element loads / changes
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = playbackSpeed;
    }
  }, [playbackSpeed]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName.toLowerCase();
      if (tag === "input" || tag === "textarea") return;
      if (e.key === "t" || e.key === "T") handleToggleTheater();
      if (e.key === "p" || e.key === "P") handleTogglePiP();
      if (e.key === "Escape") {
        setIsTheater(false);
        setShowQualityMenu(false);
        setShowSpeedMenu(false);
        try {
          localStorage.setItem(THEATER_STORAGE_KEY, "false");
        } catch {
          /* ignore */
        }
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [handleToggleTheater, handleTogglePiP]);

  // Close menus on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        qualityMenuRef.current &&
        !qualityMenuRef.current.contains(e.target as Node)
      ) {
        setShowQualityMenu(false);
      }
      if (
        speedMenuRef.current &&
        !speedMenuRef.current.contains(e.target as Node)
      ) {
        setShowSpeedMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // HLS / native video setup — keyed on the resolved playbackUrl.
  // The <video> element is always in the DOM (mounted unconditionally in
  // VideoPlayerContent), so videoRef.current is guaranteed non-null here.
  useEffect(() => {
    const src = playbackUrl;
    if (!src) return;

    // Destroy any existing HLS instance before deciding what to do
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    const detectedHls = src.endsWith(".m3u8");
    setIsHls(detectedHls);

    // videoEl must be confirmed non-null before attaching anything
    const videoEl = videoRef.current;
    if (!videoEl) return;

    if (detectedHls) {
      // HLS path
      if (videoEl.canPlayType("application/vnd.apple.mpegurl")) {
        // Safari native HLS
        videoEl.src = src;
        videoEl.load();
      } else if (Hls.isSupported()) {
        const hls = new Hls({ enableWorker: true });
        hlsRef.current = hls;
        hls.loadSource(src);
        hls.attachMedia(videoEl);
        hls.on(Hls.Events.MANIFEST_PARSED, (_, data) => {
          const levels: QualityLevel[] = data.levels.map((l, i) => ({
            height: l.height,
            index: i,
            label:
              l.height >= 2160
                ? "4K"
                : l.height >= 1080
                  ? "1080p"
                  : l.height >= 720
                    ? "720p"
                    : "480p",
          }));
          setQualityLevels(levels);
          setCurrentQuality(-1);
        });
      }
    } else {
      // Plain MP4 / direct URL — inject a <source type="video/mp4"> so the
      // browser gets a MIME type hint and initialises the audio decoder correctly.
      // Direct src assignment leaves MIME type unknown, causing silent audio drops.
      console.log("[VideoPlayer] playback URL resolved:", src);
      videoEl.innerHTML = "";
      const sourceEl = document.createElement("source");
      sourceEl.src = src;
      sourceEl.type = "video/mp4";
      videoEl.appendChild(sourceEl);
      videoEl.load();
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [playbackUrl]);

  const handleQualityChange = (levelIndex: number) => {
    setCurrentQuality(levelIndex);
    setShowQualityMenu(false);
    if (hlsRef.current) {
      hlsRef.current.currentLevel = levelIndex;
    }
  };

  const handlePlayPause = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const handleMuteToggle = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const handleFullscreen = () => {
    if (videoRef.current) {
      videoRef.current.requestFullscreen();
    }
  };

  const handleLike = async () => {
    if (!identity) {
      toast.error("Please login to like videos");
      return;
    }
    try {
      if (hasLiked) {
        setLocalLikeCount((c) => Math.max(0, c - 1));
        await unlikeVideo.mutateAsync(videoId);
        setHasLiked(false);
        toast.success("Like removed");
      } else {
        setLocalLikeCount((c) => c + 1);
        await likeVideo.mutateAsync(videoId);
        setHasLiked(true);
        toast.success("Video liked");
      }
    } catch (error: unknown) {
      console.error("Like error:", error);
      const message = error instanceof Error ? error.message : "";
      if (message.includes("Unauthorized")) {
        toast.error("You must be logged in to like videos");
      } else {
        toast.error("Failed to update like");
      }
    }
  };

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identity) {
      toast.error("Please login to comment");
      return;
    }
    if (!commentText.trim()) {
      toast.error("Please enter a comment");
      return;
    }

    try {
      await addComment.mutateAsync({
        id: `comment-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        videoId,
        author: identity.getPrincipal(),
        content: commentText.trim(),
        timestamp: BigInt(Date.now() * 1000000),
        replies: [],
        likeCount: BigInt(0),
        parentId: undefined,
      });
      setCommentText("");
      toast.success("Comment posted successfully");
    } catch (error: unknown) {
      console.error("Comment error:", error);
      let errorMessage = "Failed to post comment";
      if (error instanceof Error) {
        if (error.message.includes("Unauthorized")) {
          errorMessage = "You must be logged in to comment";
        } else if (error.message.includes("banned")) {
          errorMessage = "Your account has been restricted from commenting";
        } else if (error.message.includes("author must match")) {
          errorMessage = "Authentication error. Please try logging in again.";
        } else {
          errorMessage = `Error: ${error.message}`;
        }
      }
      toast.error(errorMessage);
    }
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    toast.success("Link copied to clipboard");
  };

  const formatDate = (timestamp: bigint) => {
    const date = new Date(Number(timestamp) / 1000000);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const qualityLabel =
    currentQuality === -1
      ? "Auto"
      : (qualityLevels.find((l) => l.index === currentQuality)?.label ??
        "Auto");

  if (isLoading) {
    return (
      <div className="container py-8 text-center text-muted-foreground">
        Loading video...
      </div>
    );
  }

  if (!video) {
    return (
      <div className="container py-8 text-center">
        <h2 className="text-2xl font-bold mb-2">Video Not Found</h2>
        <Button onClick={() => navigate({ to: "/" })}>Go Home</Button>
      </div>
    );
  }

  const theaterWrapClass = isTheater
    ? "w-full fixed top-0 left-0 right-0 z-40 bg-[#0a0a0a] border-b-2 border-primary shadow-lg transition-all duration-200"
    : "";
  const playerAspectClass = isTheater
    ? "relative bg-black w-full group"
    : "relative bg-black aspect-video group";
  const playerHeightStyle = isTheater ? { height: "75vh" } : undefined;

  const sharedPlayerProps = {
    video,
    playbackUrl,
    urlResolving,
    videoRef,
    isPlaying,
    isMuted,
    isHls,
    qualityLevels,
    qualityLabel,
    currentQuality,
    showQualityMenu,
    qualityMenuRef,
    isTheater,
    isPiP,
    pipSupported,
    playbackSpeed,
    showSpeedMenu,
    speedMenuRef,
    onPlayPause: handlePlayPause,
    onMuteToggle: handleMuteToggle,
    onFullscreen: handleFullscreen,
    onToggleQualityMenu: () => setShowQualityMenu((p) => !p),
    onQualityChange: handleQualityChange,
    onToggleTheater: handleToggleTheater,
    onTogglePiP: handleTogglePiP,
    onToggleSpeedMenu: () => setShowSpeedMenu((p) => !p),
    onSpeedChange: handleSpeedChange,
    setIsPlaying,
  };

  return (
    <>
      {isTheater && <div style={{ height: "75vh" }} aria-hidden="true" />}

      <div className={isTheater ? "" : "container py-8"}>
        {isTheater && (
          <div className={theaterWrapClass} data-ocid="video.theater_container">
            <div className={playerAspectClass} style={playerHeightStyle}>
              <VideoPlayerContent {...sharedPlayerProps} />
            </div>
          </div>
        )}

        <div
          className={
            isTheater ? "container py-8 mt-4" : "grid lg:grid-cols-3 gap-6"
          }
        >
          <div
            className={
              isTheater
                ? "grid lg:grid-cols-3 gap-6"
                : "lg:col-span-2 space-y-4"
            }
          >
            <div
              className={isTheater ? "lg:col-span-2 space-y-4" : "space-y-4"}
            >
              {!isTheater && (
                <Card className="overflow-hidden">
                  <div className="relative bg-black aspect-video group">
                    <VideoPlayerContent {...sharedPlayerProps} />
                  </div>
                </Card>
              )}

              {video.hasAds && (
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
                          This video is monetized with ads (98% to creator)
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              <Card>
                <CardContent className="pt-6">
                  <h1 className="text-2xl font-bold mb-2">{video.title}</h1>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <Avatar
                        className="h-10 w-10 cursor-pointer"
                        onClick={() =>
                          navigate({
                            to: "/profile/$userId",
                            params: { userId: video.uploader.toString() },
                          })
                        }
                      >
                        <AvatarImage
                          src={
                            uploaderProfile?.avatarUrl ||
                            "/assets/generated/default-avatar.dim_200x200.png"
                          }
                        />
                        <AvatarFallback>
                          {uploaderProfile?.displayName[0]?.toUpperCase() ||
                            "U"}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-semibold">
                            {uploaderProfile?.displayName || "Unknown User"}
                          </p>
                          {uploaderProfile?.isVerifiedCreator && (
                            <BadgeCheck className="h-4 w-4 text-primary" />
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {formatDate(video.uploadTime)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant={hasLiked ? "default" : "outline"}
                        size="sm"
                        onClick={handleLike}
                        className="gap-2"
                        disabled={likeVideo.isPending || unlikeVideo.isPending}
                        data-ocid="video.like_button"
                      >
                        <Heart
                          className={
                            hasLiked ? "h-4 w-4 fill-current" : "h-4 w-4"
                          }
                        />
                        {localLikeCount}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleShare}
                        className="gap-2"
                        data-ocid="video.share_button"
                      >
                        <Share2 className="h-4 w-4" />
                        Share
                      </Button>
                    </div>
                  </div>
                  <p className="text-muted-foreground whitespace-pre-wrap">
                    {video.description}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                    <MessageSquare className="h-5 w-5" />
                    Comments ({comments?.length || 0})
                  </h2>
                  {identity ? (
                    <form onSubmit={handleComment} className="mb-6">
                      <Textarea
                        placeholder="Add a comment..."
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        rows={3}
                        className="mb-2"
                        disabled={addComment.isPending}
                        data-ocid="video.comment_input"
                      />
                      <Button
                        type="submit"
                        disabled={addComment.isPending || !commentText.trim()}
                        data-ocid="video.comment_submit_button"
                      >
                        {addComment.isPending ? "Posting..." : "Post Comment"}
                      </Button>
                    </form>
                  ) : (
                    <div className="mb-6 p-4 border rounded-lg bg-muted/50 text-center">
                      <p className="text-sm text-muted-foreground">
                        Please login to comment
                      </p>
                    </div>
                  )}
                  <div className="space-y-4">
                    {comments && comments.length > 0 ? (
                      comments
                        .slice()
                        .sort(
                          (a, b) => Number(b.timestamp) - Number(a.timestamp),
                        )
                        .map((comment) => (
                          <div key={comment.id}>
                            <div className="flex gap-3">
                              <Avatar className="h-8 w-8">
                                <AvatarFallback>
                                  {comment.author.toString()[0]}
                                </AvatarFallback>
                              </Avatar>
                              <div className="flex-1">
                                <p className="text-sm font-semibold">
                                  {comment.author.toString().slice(0, 8)}...
                                </p>
                                <p className="text-sm text-muted-foreground">
                                  {formatDate(comment.timestamp)}
                                </p>
                                <p className="mt-1">{comment.content}</p>
                              </div>
                            </div>
                            <Separator className="mt-4" />
                          </div>
                        ))
                    ) : (
                      <p className="text-center text-muted-foreground py-8">
                        No comments yet. Be the first to comment!
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="space-y-4">
              <Card>
                <CardContent className="pt-6">
                  <h3 className="font-semibold mb-4">Video Stats</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Views</span>
                      <span className="font-semibold">
                        {Number(video.viewCount)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Likes</span>
                      <span className="font-semibold">{localLikeCount}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Comments</span>
                      <span className="font-semibold">
                        {Number(video.commentCount)}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {uploaderProfile?.isVerifiedCreator && (
                <Card>
                  <CardContent className="pt-6">
                    <h3 className="font-semibold mb-4 flex items-center gap-2">
                      <DollarSign className="h-5 w-5" />
                      Support Creator
                    </h3>
                    <SubscriptionCard
                      creatorPrincipal={video.uploader}
                      creatorName={uploaderProfile.displayName}
                    />
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

// ─── Extracted video player content (controls overlay) ──────────────────────

interface VideoPlayerContentProps {
  video: {
    thumbnailUrl: string;
    hasAds: boolean;
    is4K: boolean;
  };
  playbackUrl: string;
  urlResolving: boolean;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  isPlaying: boolean;
  isMuted: boolean;
  isHls: boolean;
  qualityLevels: QualityLevel[];
  qualityLabel: string;
  currentQuality: number;
  showQualityMenu: boolean;
  qualityMenuRef: React.RefObject<HTMLDivElement | null>;
  isTheater: boolean;
  isPiP: boolean;
  pipSupported: boolean;
  playbackSpeed: SpeedOption;
  showSpeedMenu: boolean;
  speedMenuRef: React.RefObject<HTMLDivElement | null>;
  onPlayPause: () => void;
  onMuteToggle: () => void;
  onFullscreen: () => void;
  onToggleQualityMenu: () => void;
  onQualityChange: (index: number) => void;
  onToggleTheater: () => void;
  onTogglePiP: () => void;
  onToggleSpeedMenu: () => void;
  onSpeedChange: (speed: SpeedOption) => void;
  setIsPlaying: (v: boolean) => void;
}

function VideoPlayerContent({
  video,
  playbackUrl,
  urlResolving,
  videoRef,
  isPlaying,
  isMuted,
  isHls,
  qualityLevels,
  qualityLabel,
  currentQuality,
  showQualityMenu,
  qualityMenuRef,
  isTheater,
  isPiP,
  pipSupported,
  playbackSpeed,
  showSpeedMenu,
  speedMenuRef,
  onPlayPause,
  onMuteToggle,
  onFullscreen,
  onToggleQualityMenu,
  onQualityChange,
  onToggleTheater,
  onTogglePiP,
  onToggleSpeedMenu,
  onSpeedChange,
  setIsPlaying,
}: VideoPlayerContentProps) {
  // The <video> element is ALWAYS mounted so that videoRef.current is always
  // non-null when the parent's HLS/MP4 useEffect fires. Loading and error
  // states are rendered as overlays on top of the permanently-mounted element.
  const showLoading = urlResolving;
  const showUnavailable = !urlResolving && !playbackUrl;

  return (
    <>
      {/* video is always in DOM — hidden until URL resolves */}
      <video
        ref={videoRef}
        poster={video.thumbnailUrl || undefined}
        controls
        playsInline
        muted={isMuted}
        crossOrigin="anonymous"
        className={`w-full h-full object-contain${showLoading || showUnavailable ? " opacity-0" : ""}`}
        onClick={onPlayPause}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        data-ocid="video.player"
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") onPlayPause();
        }}
      />

      {/* Loading overlay — shown while URL is resolving */}
      {showLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-black">
          {video.thumbnailUrl && (
            <img
              src={video.thumbnailUrl}
              alt="Loading..."
              className="absolute inset-0 w-full h-full object-cover opacity-30"
            />
          )}
          <div className="relative z-10 flex flex-col items-center gap-3">
            <div className="h-10 w-10 rounded-full border-4 border-primary border-t-transparent animate-spin" />
            <p className="text-sm text-white/70">Loading video…</p>
          </div>
        </div>
      )}

      {/* Unavailable overlay — shown when URL resolution finished but nothing found */}
      {showUnavailable && (
        <div className="absolute inset-0 flex items-center justify-center bg-black">
          <div className="text-center space-y-3">
            <VideoOff className="h-16 w-16 text-muted-foreground mx-auto" />
            <p className="text-lg font-semibold text-muted-foreground">
              Video unavailable
            </p>
            <p className="text-sm text-muted-foreground">
              This video could not be loaded. Please try again later.
            </p>
          </div>
        </div>
      )}

      {/* Ad badge */}
      {video.hasAds && (
        <Badge
          variant="secondary"
          className="absolute top-4 right-4 gap-1 pointer-events-none"
        >
          <img
            src="/assets/generated/ad-banner-icon-transparent.dim_64x64.png"
            alt="Ad"
            className="h-3 w-3"
          />
          Ad
        </Badge>
      )}

      {/* 4K badge */}
      {video.is4K && (
        <Badge className="absolute top-4 left-4 pointer-events-none text-xs font-bold bg-primary text-primary-foreground">
          4K
        </Badge>
      )}

      {/* Center play/pause overlay */}
      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
        <div className="pointer-events-auto">
          <Button
            variant="ghost"
            size="icon"
            className="h-16 w-16"
            onClick={onPlayPause}
          >
            {isPlaying ? (
              <Pause className="h-8 w-8" />
            ) : (
              <Play className="h-8 w-8" />
            )}
          </Button>
        </div>
      </div>

      {/* Bottom controls bar */}
      <div className="absolute bottom-0 left-0 right-0 px-3 pb-3 pt-6 bg-gradient-to-t from-black/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
        <div className="flex items-center gap-1">
          {/* Mute */}
          <button
            type="button"
            onClick={onMuteToggle}
            className="p-1.5 rounded hover:bg-white/20 transition-colors text-white"
            aria-label={isMuted ? "Unmute" : "Mute"}
          >
            {isMuted ? (
              <VolumeX className="h-5 w-5" />
            ) : (
              <Volume2 className="h-5 w-5" />
            )}
          </button>

          <div className="flex-1" />

          {/* Playback speed selector */}
          <div className="relative" ref={speedMenuRef}>
            <button
              type="button"
              onClick={onToggleSpeedMenu}
              className="flex items-center gap-1 px-2 py-1 rounded text-xs font-semibold hover:bg-white/20 transition-colors text-white min-w-[42px] justify-center"
              aria-label="Playback speed"
              data-ocid="video.speed_button"
              title="Playback speed"
            >
              {playbackSpeed === 1 ? "1×" : `${playbackSpeed}×`}
            </button>
            {showSpeedMenu && (
              <div
                className="absolute bottom-full right-0 mb-2 rounded-lg overflow-hidden shadow-xl border border-border z-50"
                style={{ background: "#1a1a1a", minWidth: "80px" }}
                data-ocid="video.speed_menu"
              >
                {SPEED_OPTIONS.map((speed) => (
                  <button
                    key={speed}
                    type="button"
                    onClick={() => onSpeedChange(speed)}
                    className={`w-full text-left px-4 py-2 text-sm transition-colors ${
                      playbackSpeed === speed
                        ? "font-bold text-primary"
                        : "text-white hover:bg-white/10"
                    }`}
                    data-ocid={`video.speed_option.${String(speed).replace(".", "_")}`}
                  >
                    {speed === 1 ? "1× Normal" : `${speed}×`}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Quality selector */}
          {isHls && qualityLevels.length > 0 ? (
            <div className="relative" ref={qualityMenuRef}>
              <button
                type="button"
                onClick={onToggleQualityMenu}
                className="flex items-center gap-1 px-2 py-1 rounded text-xs font-semibold hover:bg-white/20 transition-colors text-white"
                aria-label="Quality settings"
                data-ocid="video.quality_button"
              >
                <Settings className="h-4 w-4" />
                {qualityLabel}
              </button>
              {showQualityMenu && (
                <div
                  className="absolute bottom-full right-0 mb-2 rounded-lg overflow-hidden shadow-xl border border-border z-50"
                  style={{ background: "#1a1a1a", minWidth: "100px" }}
                  data-ocid="video.quality_menu"
                >
                  <button
                    type="button"
                    onClick={() => onQualityChange(-1)}
                    className={`w-full text-left px-4 py-2 text-sm transition-colors ${
                      currentQuality === -1
                        ? "font-bold text-primary"
                        : "text-white hover:bg-white/10"
                    }`}
                    data-ocid="video.quality_option.auto"
                  >
                    Auto
                  </button>
                  {qualityLevels
                    .slice()
                    .sort((a, b) => b.height - a.height)
                    .map((level) => (
                      <button
                        key={level.index}
                        type="button"
                        onClick={() => onQualityChange(level.index)}
                        className={`w-full text-left px-4 py-2 text-sm transition-colors ${
                          currentQuality === level.index
                            ? "font-bold text-primary"
                            : "text-white hover:bg-white/10"
                        }`}
                        data-ocid={`video.quality_option.${level.label.toLowerCase()}`}
                      >
                        {level.label}
                      </button>
                    ))}
                </div>
              )}
            </div>
          ) : (
            <span className="flex items-center gap-1 px-2 py-1 text-xs text-white/70">
              <Settings className="h-4 w-4" />
              Quality: Auto
            </span>
          )}

          {/* Picture-in-Picture */}
          {pipSupported && (
            <button
              type="button"
              onClick={onTogglePiP}
              className="p-1.5 rounded hover:bg-white/20 transition-colors text-white"
              aria-label={
                isPiP ? "Exit picture-in-picture (P)" : "Picture-in-picture (P)"
              }
              title={
                isPiP ? "Exit picture-in-picture (P)" : "Picture-in-picture (P)"
              }
              data-ocid="video.pip_button"
            >
              {isPiP ? (
                <PictureInPicture2 className="h-5 w-5 text-primary" />
              ) : (
                <PictureInPicture className="h-5 w-5" />
              )}
            </button>
          )}

          {/* Theater mode toggle */}
          <button
            type="button"
            onClick={onToggleTheater}
            className="p-1.5 rounded hover:bg-white/20 transition-colors text-white"
            aria-label={
              isTheater ? "Exit theater mode (T)" : "Theater mode (T)"
            }
            title={isTheater ? "Exit theater mode (T)" : "Theater mode (T)"}
            data-ocid="video.theater_toggle"
          >
            {isTheater ? (
              <Minimize2 className="h-5 w-5" />
            ) : (
              <Maximize2 className="h-5 w-5" />
            )}
          </button>

          {/* Native fullscreen */}
          <button
            type="button"
            onClick={onFullscreen}
            className="p-1.5 rounded hover:bg-white/20 transition-colors text-white"
            aria-label="Fullscreen"
            data-ocid="video.fullscreen_button"
          >
            <Maximize className="h-5 w-5" />
          </button>
        </div>
      </div>
    </>
  );
}
