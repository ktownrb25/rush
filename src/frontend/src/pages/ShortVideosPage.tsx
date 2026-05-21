import { loadConfig } from "@caffeineai/core-infrastructure";
import { StorageClient } from "@caffeineai/object-storage";
import { HttpAgent } from "@icp-sdk/core/agent";
import type { Principal } from "@icp-sdk/core/principal";
import { Link } from "@tanstack/react-router";
import {
  Bookmark,
  Heart,
  MessageCircle,
  Send,
  Share2,
  User,
  VideoOff,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Video } from "../backend";
import { useActor } from "../hooks/useActor";
import { useGetShortVideos } from "../hooks/useQueries";

interface CommentsDrawerProps {
  video: Video;
  onClose: () => void;
}

function CommentsDrawer({ video, onClose }: CommentsDrawerProps) {
  const { actor } = useActor();
  const [comments, setComments] = useState<
    { id: string; content: string; userId: string }[]
  >([]);
  const [newComment, setNewComment] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!actor) return;
    actor
      .getComments(video.id)
      .then((c: unknown[]) => {
        const mapped = c.map((x: unknown) => {
          const cm = x as {
            id: string;
            content: string;
            userId?: string;
            authorId?: string;
          };
          return {
            id: cm.id ?? Math.random().toString(),
            content: cm.content ?? "",
            userId: cm.userId ?? cm.authorId ?? "user",
          };
        });
        setComments(mapped);
      })
      .catch(() => {});
  }, [actor, video.id]);

  const handleSend = async () => {
    if (!actor || !newComment.trim()) return;
    setLoading(true);
    try {
      await actor.addComment({
        id: Date.now().toString(),
        videoId: video.id,
        content: newComment.trim(),
        author: {} as unknown as Principal,
        timestamp: BigInt(Date.now()),
        likeCount: BigInt(0),
        replies: [],
        parentId: undefined,
      });
      setComments((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          content: newComment.trim(),
          userId: "You",
        },
      ]);
      setNewComment("");
    } catch {
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div
        role="button"
        tabIndex={0}
        className="fixed inset-0 z-40 bg-black/40"
        onClick={onClose}
        onKeyDown={(e) => {
          if (e.key === "Escape" || e.key === "Enter") onClose();
        }}
      />
      <div
        className="fixed bottom-0 left-0 right-0 z-50 flex flex-col rounded-t-2xl bg-zinc-900 border-t border-zinc-700"
        style={{ height: "60vh" }}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800">
          <h3 className="font-semibold text-white">
            {Number(video.commentCount).toLocaleString()} Comments
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-zinc-400 hover:text-white p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-2 space-y-3">
          {comments.length === 0 && (
            <p className="text-zinc-500 text-sm text-center py-8">
              No comments yet. Be the first!
            </p>
          )}
          {comments.map((c) => (
            <div key={c.id} className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-zinc-700 flex items-center justify-center flex-shrink-0">
                <User className="w-4 h-4 text-zinc-300" />
              </div>
              <div>
                <p className="text-xs text-zinc-400 font-medium">{c.userId}</p>
                <p className="text-sm text-white">{c.content}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-2 px-4 py-3 border-t border-zinc-800">
          <div className="w-8 h-8 rounded-full bg-zinc-700 flex items-center justify-center flex-shrink-0">
            <User className="w-4 h-4 text-zinc-300" />
          </div>
          <input
            className="flex-1 bg-zinc-800 rounded-full px-4 py-2 text-sm text-white placeholder-zinc-500 outline-none"
            placeholder="Add a comment..."
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
          />
          <button
            type="button"
            onClick={handleSend}
            disabled={loading || !newComment.trim()}
            className="w-8 h-8 flex items-center justify-center rounded-full bg-orange-500 disabled:opacity-40"
          >
            <Send className="w-4 h-4 text-white" />
          </button>
        </div>
      </div>
    </>
  );
}

async function resolvePlaybackUrl(
  objectStorageId: string | null | undefined,
  videoUrl: string | null | undefined,
): Promise<string> {
  const storageId = Array.isArray(objectStorageId)
    ? (objectStorageId[0] ?? "")
    : (objectStorageId ?? "");
  if (storageId.trim().length > 0) {
    try {
      const config = await loadConfig();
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
      const freshUrl = await Promise.race([
        storageClient.getDirectURL(storageId.trim()),
        new Promise<string>((_, reject) =>
          setTimeout(() => reject(new Error("Storage timeout")), 5000),
        ),
      ]);
      if (freshUrl?.startsWith("http")) return freshUrl;
    } catch {}
  }
  const storedUrl = (videoUrl ?? "").trim();
  if (storedUrl.startsWith("http")) return storedUrl;
  return "";
}

interface VideoItemProps {
  video: Video;
  isMuted: boolean;
  onMuteToggle: () => void;
  onOpenComments: (video: Video) => void;
  isActive: boolean;
}

function VideoItem({
  video,
  isMuted,
  onMuteToggle,
  onOpenComments,
  isActive,
}: VideoItemProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const { actor } = useActor();
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(Number(video.likeCount));
  const [bookmarked, setBookmarked] = useState(false);
  const [shareCount, setShareCount] = useState(0);
  const [playbackUrl, setPlaybackUrl] = useState<string>("");
  const [urlResolving, setUrlResolving] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showHeart, setShowHeart] = useState(false);
  const [heartPos, setHeartPos] = useState({ x: 50, y: 50 });
  const lastTapRef = useRef<number>(0);
  const tapTimeoutRef = useRef<number | null>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);

  // Resolve playback URL when video becomes active
  useEffect(() => {
    if (!isActive) return;
    let cancelled = false;
    setUrlResolving(true);
    resolvePlaybackUrl(video.objectStorageId, video.videoUrl)
      .then((url) => {
        if (!cancelled) setPlaybackUrl(url);
      })
      .finally(() => {
        if (!cancelled) setUrlResolving(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isActive, video.objectStorageId, video.videoUrl]);

  // Set up video source when playbackUrl changes
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !playbackUrl) return;
    vid.innerHTML = "";
    const sourceEl = document.createElement("source");
    sourceEl.src = playbackUrl;
    sourceEl.type = "video/mp4";
    vid.appendChild(sourceEl);
    vid.load();
  }, [playbackUrl]);

  // Handle play/pause based on active state
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (isActive && playbackUrl) {
      vid.muted = isMuted;
      const p = vid.play();
      if (p !== undefined) {
        p.catch(() => {
          vid.muted = true;
          vid.play().catch(() => {});
        });
      }
    } else {
      vid.pause();
      vid.currentTime = 0;
    }
  }, [isActive, isMuted, playbackUrl]);

  // Update mute state
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = isMuted;
    }
  }, [isMuted]);

  // Progress tracking
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    const onTimeUpdate = () => {
      if (vid.duration) {
        setProgress(vid.currentTime / vid.duration);
      }
    };
    vid.addEventListener("timeupdate", onTimeUpdate);
    return () => vid.removeEventListener("timeupdate", onTimeUpdate);
  }, []);

  // Cleanup tap timeout on unmount
  useEffect(() => {
    return () => {
      if (tapTimeoutRef.current) {
        clearTimeout(tapTimeoutRef.current);
      }
    };
  }, []);

  const handleLike = useCallback(async () => {
    if (!actor) return;
    try {
      if (liked) {
        await actor.unlikeVideo(video.id);
        setLikeCount((n) => Math.max(0, n - 1));
        setLiked(false);
      } else {
        await actor.likeVideo(video.id);
        setLikeCount((n) => n + 1);
        setLiked(true);
      }
    } catch {}
  }, [actor, liked, video.id]);

  const handleShare = useCallback(async () => {
    if (!actor) return;
    try {
      await actor.shareContent(video.id, "video");
      setShareCount((n) => n + 1);
      if (navigator.share) {
        await navigator.share({
          title: video.title,
          url: window.location.href,
        });
      } else {
        await navigator.clipboard
          .writeText(window.location.href)
          .catch(() => {});
      }
    } catch {}
  }, [actor, video.id, video.title]);

  const handleBookmark = useCallback(async () => {
    if (!actor) return;
    try {
      if (bookmarked) {
        await actor.removeBookmark(video.id);
        setBookmarked(false);
      } else {
        await actor.addBookmark(video.id);
        setBookmarked(true);
      }
    } catch {}
  }, [actor, bookmarked, video.id]);

  // Double-tap detection with single-tap play/pause
  const handleVideoTap = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      const now = Date.now();
      const isDoubleTap = now - lastTapRef.current < 300;
      lastTapRef.current = now;

      const rect = e.currentTarget.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      setHeartPos({ x, y });

      if (isDoubleTap) {
        e.preventDefault();
        if (tapTimeoutRef.current) {
          clearTimeout(tapTimeoutRef.current);
          tapTimeoutRef.current = null;
        }
        handleLike();
        setShowHeart(true);
        setTimeout(() => setShowHeart(false), 600);
      } else {
        tapTimeoutRef.current = window.setTimeout(() => {
          const vid = videoRef.current;
          if (vid) {
            if (vid.paused) {
              vid.play().catch(() => {});
            } else {
              vid.pause();
            }
          }
        }, 300);
      }
    },
    [handleLike],
  );

  // Progress bar seek helpers
  const seekToRatio = useCallback((clientX: number) => {
    const bar = progressBarRef.current;
    const vid = videoRef.current;
    if (!bar || !vid || !vid.duration) return;
    const rect = bar.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    vid.currentTime = ratio * vid.duration;
    setProgress(ratio);
  }, []);

  const handleProgressMouse = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      seekToRatio(e.clientX);
    },
    [seekToRatio],
  );

  const handleProgressTouch = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      const touch = e.touches[0] || e.changedTouches[0];
      if (!touch) return;
      seekToRatio(touch.clientX);
    },
    [seekToRatio],
  );

  const uploaderStr =
    typeof video.uploader === "object"
      ? video.uploader.toString().slice(0, 10)
      : String(video.uploader).slice(0, 10);

  return (
    <div
      className="relative flex-shrink-0 w-full bg-black"
      style={{ height: "100dvh", scrollSnapAlign: "start", overflow: "hidden" }}
    >
      {/* Video always in DOM */}
      <video
        ref={videoRef}
        className="absolute inset-0 w-full h-full"
        style={{ objectFit: "cover" }}
        playsInline
        loop
        preload="metadata"
        crossOrigin="anonymous"
      />

      {/* Transparent tap-capture overlay for double-tap */}
      <button
        type="button"
        className="absolute inset-0 z-[1] bg-transparent border-0"
        onClick={handleVideoTap}
        data-ocid="shorts.video_overlay"
      />

      {/* Loading overlay */}
      {urlResolving && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/60 z-20">
          {video.thumbnailUrl && (
            <img
              src={video.thumbnailUrl}
              alt="Loading..."
              className="absolute inset-0 w-full h-full object-cover opacity-30"
            />
          )}
          <div className="relative z-10 flex flex-col items-center gap-3">
            <div className="h-10 w-10 rounded-full border-4 border-orange-500 border-t-transparent animate-spin" />
            <p className="text-sm text-white/70">Loading video…</p>
          </div>
        </div>
      )}

      {/* Unavailable overlay */}
      {!urlResolving && !playbackUrl && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80 z-20">
          <div className="text-center space-y-3">
            <VideoOff className="h-16 w-16 text-white/40 mx-auto" />
            <p className="text-lg font-semibold text-white/70">
              Video unavailable
            </p>
          </div>
        </div>
      )}

      {/* Double-tap heart animation */}
      {showHeart && (
        <div
          className="absolute z-30 pointer-events-none heart-float"
          style={{
            left: `${heartPos.x}%`,
            top: `${heartPos.y}%`,
          }}
          data-ocid="shorts.heart_animation"
        >
          <Heart
            className="w-20 h-20"
            style={{
              fill: "#ff6500",
              stroke: "#ff6500",
              filter: "drop-shadow(0 0 12px #ff6500)",
            }}
          />
        </div>
      )}

      {/* Bottom info */}
      <div
        className="absolute bottom-0 left-0 right-20 p-4 z-10 pointer-events-none"
        style={{
          background:
            "linear-gradient(to top, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.4) 60%, transparent 100%)",
          paddingBottom: "calc(1rem + env(safe-area-inset-bottom, 0px) + 12px)",
        }}
      >
        <Link
          to="/profile/$userId"
          params={{ userId: uploaderStr }}
          className="font-semibold text-white text-sm mb-1 block hover:text-orange-400 transition-colors pointer-events-auto"
        >
          @{uploaderStr}
        </Link>
        <p
          className="text-white/90 text-sm leading-snug"
          style={{
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {video.title}
        </p>
        {video.description && (
          <p
            className="text-white/60 text-xs mt-1 leading-snug"
            style={{
              display: "-webkit-box",
              WebkitLineClamp: 1,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {video.description}
          </p>
        )}
      </div>

      {/* Right-side action buttons */}
      <div
        className="absolute right-3 flex flex-col items-center gap-5 z-10"
        style={{ bottom: "calc(6rem + env(safe-area-inset-bottom, 0px))" }}
      >
        <Link
          to="/profile/$userId"
          params={{ userId: uploaderStr }}
          className="flex flex-col items-center gap-1"
        >
          <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-sm border-2 border-white/40 flex items-center justify-center overflow-hidden">
            {video.thumbnailUrl ? (
              <img
                src={video.thumbnailUrl}
                alt="creator"
                className="w-full h-full object-cover"
              />
            ) : (
              <User className="w-5 h-5 text-white" />
            )}
          </div>
          <div className="w-5 h-5 rounded-full bg-orange-500 flex items-center justify-center -mt-3">
            <span className="text-white text-xs font-bold">+</span>
          </div>
        </Link>
        <button
          type="button"
          onClick={handleLike}
          className="flex flex-col items-center gap-1"
          data-ocid="shorts.like_button"
        >
          <Heart
            className="w-7 h-7 drop-shadow-md transition-transform active:scale-110"
            style={{
              fill: liked ? "#ff6500" : "transparent",
              stroke: liked ? "#ff6500" : "white",
              filter: liked ? "drop-shadow(0 0 6px #ff6500)" : undefined,
            }}
          />
          <span className="text-white text-xs font-medium drop-shadow">
            {likeCount > 0 ? likeCount.toLocaleString() : "Like"}
          </span>
        </button>
        <button
          type="button"
          onClick={() => onOpenComments(video)}
          className="flex flex-col items-center gap-1"
          data-ocid="shorts.comment_button"
        >
          <MessageCircle className="w-7 h-7 text-white drop-shadow-md" />
          <span className="text-white text-xs font-medium drop-shadow">
            {Number(video.commentCount) > 0
              ? Number(video.commentCount).toLocaleString()
              : "Comment"}
          </span>
        </button>
        <button
          type="button"
          onClick={handleShare}
          className="flex flex-col items-center gap-1"
          data-ocid="shorts.share_button"
        >
          <Share2 className="w-7 h-7 text-white drop-shadow-md" />
          <span className="text-white text-xs font-medium drop-shadow">
            {shareCount > 0 ? shareCount.toLocaleString() : "Share"}
          </span>
        </button>
        <button
          type="button"
          onClick={handleBookmark}
          className="flex flex-col items-center gap-1"
          data-ocid="shorts.bookmark_button"
        >
          <Bookmark
            className="w-7 h-7 drop-shadow-md transition-transform active:scale-110"
            style={{
              fill: bookmarked ? "#ff6500" : "transparent",
              stroke: bookmarked ? "#ff6500" : "white",
              filter: bookmarked ? "drop-shadow(0 0 6px #ff6500)" : undefined,
            }}
          />
          <span className="text-white text-xs font-medium drop-shadow">
            Save
          </span>
        </button>
        <button
          type="button"
          onClick={onMuteToggle}
          className="flex flex-col items-center gap-1"
          data-ocid="shorts.mute_button"
        >
          {isMuted ? (
            <VolumeX className="w-7 h-7 text-white drop-shadow-md" />
          ) : (
            <Volume2
              className="w-7 h-7 drop-shadow-md"
              style={{
                color: "#ff6500",
                filter: "drop-shadow(0 0 4px #ff6500)",
              }}
            />
          )}
        </button>
      </div>

      {/* Progress bar */}
      <div
        ref={progressBarRef}
        className="absolute bottom-0 left-0 right-0 h-1 z-20 cursor-pointer"
        style={{
          background: "rgba(255,255,255,0.2)",
          marginBottom: "env(safe-area-inset-bottom, 0px)",
        }}
        onClick={handleProgressMouse}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleProgressMouse(
              e as unknown as React.MouseEvent<HTMLDivElement>,
            );
          }
        }}
        onMouseDown={() => {
          isDraggingRef.current = true;
        }}
        onMouseUp={() => {
          isDraggingRef.current = false;
        }}
        onMouseMove={(e) => {
          if (isDraggingRef.current) handleProgressMouse(e);
        }}
        onTouchStart={() => {
          isDraggingRef.current = true;
        }}
        onTouchEnd={() => {
          isDraggingRef.current = false;
        }}
        onTouchMove={(e) => {
          if (isDraggingRef.current) handleProgressTouch(e);
        }}
        data-ocid="shorts.progress_bar"
      >
        <div
          className="h-full transition-all duration-100"
          style={{
            width: `${progress * 100}%`,
            background: "#FF6B00",
            boxShadow: "0 0 6px #FF6B00",
          }}
        />
      </div>
    </div>
  );
}

export default function ShortVideosPage() {
  const { data: shortVideos, isLoading } = useGetShortVideos();
  const [isMuted, setIsMuted] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [activeTab, setActiveTab] = useState<"foryou" | "following">("foryou");
  const [commentsVideo, setCommentsVideo] = useState<Video | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const items = itemRefs.current;
    if (!items.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.8) {
            const idx = items.indexOf(entry.target as HTMLDivElement);
            if (idx !== -1) setActiveIndex(idx);
          }
        }
      },
      { threshold: 0.8, root: containerRef.current },
    );
    for (const item of items) {
      if (item) observer.observe(item);
    }
    return () => observer.disconnect();
  }, []);

  const handleMuteToggle = useCallback(() => setIsMuted((p) => !p), []);
  const handleOpenComments = useCallback(
    (video: Video) => setCommentsVideo(video),
    [],
  );
  const handleCloseComments = useCallback(() => setCommentsVideo(null), []);

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-black flex items-center justify-center z-50">
        <div className="flex flex-col items-center gap-4">
          <div
            className="w-12 h-12 rounded-full border-4 border-orange-500 border-t-transparent animate-spin"
            style={{ boxShadow: "0 0 20px #ff6500" }}
          />
          <p className="text-white/60 text-sm">Loading shorts...</p>
        </div>
      </div>
    );
  }

  if (!shortVideos || shortVideos.length === 0) {
    return (
      <div className="fixed inset-0 bg-black flex flex-col items-center justify-center z-50 gap-6">
        <div
          className="w-24 h-24 rounded-full bg-zinc-900 border-2 border-orange-500 flex items-center justify-center"
          style={{ boxShadow: "0 0 30px rgba(255,101,0,0.4)" }}
        >
          <MessageCircle className="w-10 h-10 text-orange-500" />
        </div>
        <div className="text-center px-8">
          <h2 className="text-2xl font-bold text-white mb-2">No Shorts Yet</h2>
          <p className="text-zinc-400 text-sm">
            Be the first to share a short clip on Rush!
          </p>
        </div>
        <Link
          to="/upload"
          className="px-6 py-3 rounded-full font-semibold text-white"
          style={{
            background: "#ff6500",
            boxShadow: "0 0 20px rgba(255,101,0,0.5)",
          }}
        >
          Upload a Short
        </Link>
      </div>
    );
  }

  return (
    <>
      <div
        ref={containerRef}
        data-shorts-feed
        className="fixed inset-0 bg-black z-30"
        style={{
          overflowY: "scroll",
          scrollSnapType: "y mandatory",
          scrollbarWidth: "none",
          msOverflowStyle: "none",
        }}
      >
        <style>{`
          [data-shorts-feed]::-webkit-scrollbar{display:none}
          @keyframes heart-float {
            0% { transform: scale(0); opacity: 1; }
            50% { transform: scale(1.2); opacity: 1; }
            100% { transform: scale(1); opacity: 0; }
          }
          .heart-float {
            animation: heart-float 600ms ease-out forwards;
          }
        `}</style>
        {shortVideos.map((video, idx) => (
          <div
            key={video.id}
            ref={(el) => {
              itemRefs.current[idx] = el;
            }}
          >
            <VideoItem
              video={video}
              isMuted={isMuted}
              onMuteToggle={handleMuteToggle}
              onOpenComments={handleOpenComments}
              isActive={activeIndex === idx}
            />
          </div>
        ))}
      </div>
      <div
        className="fixed top-0 left-0 right-0 flex justify-center gap-8 z-40 pointer-events-none"
        style={{
          paddingTop: "calc(0.75rem + env(safe-area-inset-top, 0px))",
          paddingBottom: "0.75rem",
          background:
            "linear-gradient(to bottom, rgba(0,0,0,0.6) 0%, transparent 100%)",
        }}
      >
        <button
          type="button"
          onClick={() => setActiveTab("foryou")}
          className="pointer-events-auto font-semibold text-base transition-all pb-1"
          style={{
            color: activeTab === "foryou" ? "white" : "rgba(255,255,255,0.5)",
            borderBottom:
              activeTab === "foryou"
                ? "2px solid #ff6500"
                : "2px solid transparent",
            textShadow:
              activeTab === "foryou"
                ? "0 0 8px rgba(255,101,0,0.8)"
                : undefined,
          }}
        >
          For You
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("following")}
          className="pointer-events-auto font-semibold text-base transition-all pb-1"
          style={{
            color:
              activeTab === "following" ? "white" : "rgba(255,255,255,0.5)",
            borderBottom:
              activeTab === "following"
                ? "2px solid #ff6500"
                : "2px solid transparent",
            textShadow:
              activeTab === "following"
                ? "0 0 8px rgba(255,101,0,0.8)"
                : undefined,
          }}
        >
          Following
        </button>
      </div>
      {commentsVideo && (
        <CommentsDrawer video={commentsVideo} onClose={handleCloseComments} />
      )}
    </>
  );
}
