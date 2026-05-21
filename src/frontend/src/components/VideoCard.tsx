import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Link } from "@tanstack/react-router";
import {
  Bookmark,
  BookmarkCheck,
  Eye,
  Heart,
  MessageSquare,
  Play,
  Share2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { Video } from "../backend";
import {
  isShortVideo,
  useGetShareCount,
  useIsBookmarked,
  useLikeVideo,
  useShareContent,
  useToggleBookmark,
  useUnlikeVideo,
} from "../hooks/useQueries";

interface VideoCardProps {
  video: Video;
  /** When true, always show the bookmark button prominently. Default: show subtly on hover. */
  showBookmarkButton?: boolean;
  /** Feed-level mute state — when provided, shows a mute toggle button on the card */
  isMuted?: boolean;
  /** Called when user taps the mute button — toggles feed-level mute */
  onMuteToggle?: () => void;
}

export default function VideoCard({
  video,
  showBookmarkButton = false,
  isMuted,
  onMuteToggle,
}: VideoCardProps) {
  const { data: bookmarked } = useIsBookmarked(video.id);
  const toggleBookmark = useToggleBookmark();
  const [liked, setLiked] = useState(false);
  const likeVideo = useLikeVideo();
  const unlikeVideo = useUnlikeVideo();
  const shareContent = useShareContent();
  const { data: shareCount } = useGetShareCount(video.id, "video");

  const handleLike = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (liked) {
      unlikeVideo.mutate(video.id);
    } else {
      likeVideo.mutate(video.id);
    }
    setLiked(!liked);
  };

  const handleShare = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    shareContent.mutate({ contentId: video.id, contentType: "video" });
    navigator.clipboard.writeText(window.location.href);
    toast.success("Link copied to clipboard!");
  };

  const formatCount = (count: bigint) => {
    const num = Number(count);
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  const formatDate = (timestamp: bigint) => {
    const date = new Date(Number(timestamp) / 1000000);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    if (days === 0) return "Today";
    if (days === 1) return "Yesterday";
    if (days < 7) return `${days} days ago`;
    if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
    if (days < 365) return `${Math.floor(days / 30)} months ago`;
    return `${Math.floor(days / 365)} years ago`;
  };

  const hasThumbnail = !!video.thumbnailUrl && video.thumbnailUrl.length > 0;
  const typeLabel =
    video.videoType == null
      ? "Video"
      : isShortVideo(video.videoType)
        ? "Short"
        : "Long";

  return (
    <div className="relative">
      <Link to="/watch/$videoId" params={{ videoId: video.id }}>
        <Card className="overflow-hidden hover:ring-2 hover:ring-primary transition-all cursor-pointer group">
          <div className="relative aspect-video bg-muted overflow-hidden">
            {hasThumbnail ? (
              <img
                src={video.thumbnailUrl}
                alt={video.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-muted">
                <Play className="h-12 w-12 text-muted-foreground/40" />
              </div>
            )}
            <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <div className="h-12 w-12 rounded-full bg-primary/90 flex items-center justify-center">
                <Play className="h-6 w-6 text-primary-foreground fill-current" />
              </div>
            </div>
            <Badge
              variant="secondary"
              className="absolute top-2 right-2 pointer-events-none"
            >
              {typeLabel}
            </Badge>
            {video.is4K && (
              <Badge
                variant="default"
                className="absolute bottom-2 right-2 pointer-events-none text-xs bg-gradient-to-r from-purple-600 to-pink-600"
              >
                4K
              </Badge>
            )}
          </div>
          <CardContent className="p-4">
            <h3 className="font-semibold text-lg line-clamp-2 group-hover:text-primary transition-colors">
              {video.title}
            </h3>
            <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
              {video.description}
            </p>
            <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <Eye className="h-4 w-4" />
                {formatCount(video.viewCount)}
              </span>
              <span className="flex items-center gap-1">
                <MessageSquare className="h-4 w-4" />
                {formatCount(video.commentCount)}
              </span>
              <span className="ml-auto">{formatDate(video.uploadTime)}</span>
            </div>
            <div className="flex items-center gap-2 mt-3 pt-3 border-t">
              {onMuteToggle !== undefined && (
                <button
                  type="button"
                  data-ocid="long-videos.mute_button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onMuteToggle();
                  }}
                  className="flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted transition-all"
                  aria-label={isMuted ? "Unmute feed" : "Mute feed"}
                >
                  {isMuted ? (
                    <VolumeX className="h-4 w-4 text-orange-500" />
                  ) : (
                    <Volume2 className="h-4 w-4" />
                  )}
                </button>
              )}
              <button
                type="button"
                data-ocid={`video_card.like_button.${video.id}`}
                onClick={handleLike}
                disabled={likeVideo.isPending || unlikeVideo.isPending}
                className={`flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-full transition-all hover:bg-muted ${
                  liked
                    ? "text-orange-500"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                aria-label={liked ? "Unlike video" : "Like video"}
              >
                <Heart className={`h-4 w-4 ${liked ? "fill-current" : ""}`} />
                <span>
                  {formatCount(
                    video.likeCount + (liked ? BigInt(1) : BigInt(0)),
                  )}
                </span>
              </button>
              <button
                type="button"
                data-ocid={`video_card.share_button.${video.id}`}
                onClick={handleShare}
                disabled={shareContent.isPending}
                className="flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted transition-all"
                aria-label="Share video"
              >
                <Share2 className="h-4 w-4" />
                <span>
                  {shareCount !== undefined && Number(shareCount) > 0
                    ? formatCount(shareCount)
                    : "Share"}
                </span>
              </button>
            </div>
          </CardContent>
        </Card>
      </Link>

      {/* Bookmark button — always present, prominent when showBookmarkButton=true,
          subtly visible on hover otherwise */}
      <button
        type="button"
        data-ocid={`video_card.bookmark_button.${video.id}`}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          toggleBookmark.mutate(video.id);
        }}
        className={`absolute top-3 left-3 z-10 h-8 w-8 rounded-full bg-background/80 backdrop-blur flex items-center justify-center transition-all hover:bg-background hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
          showBookmarkButton || bookmarked
            ? "opacity-100"
            : "opacity-0 group-hover:opacity-100"
        }`}
        aria-label={bookmarked ? "Remove bookmark" : "Add bookmark"}
      >
        {bookmarked ? (
          <BookmarkCheck className="h-4 w-4 text-primary" />
        ) : (
          <Bookmark className="h-4 w-4 text-muted-foreground" />
        )}
      </button>
    </div>
  );
}
