import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "@tanstack/react-router";
import { Film, Sparkles, Upload, Volume2, VolumeX } from "lucide-react";
import { useCallback, useState } from "react";
import VideoCard from "../components/VideoCard";
import { useGetLongVideos } from "../hooks/useQueries";

export default function LongVideosPage() {
  // useGetLongVideos calls actor.getLongVideos() — the backend already returns
  // only long videos. No client-side type filter needed (from_candid_VideoType
  // deserializes VideoType.long as undefined, breaking any type-based filter).
  const { data: longVideos, isLoading } = useGetLongVideos();
  const [isMuted, setIsMuted] = useState(false);
  const handleMuteToggle = useCallback(() => setIsMuted((prev) => !prev), []);

  return (
    <div className="container py-8">
      <div className="flex items-center gap-3 mb-4">
        <Film className="h-8 w-8 text-primary" />
        <h1 className="text-4xl font-bold">Long Videos</h1>
        <Badge variant="secondary" className="gap-1">
          <Sparkles className="h-3 w-3" />
          All Videos
        </Badge>
        <button
          type="button"
          data-ocid="long-videos.feed_mute_toggle"
          onClick={handleMuteToggle}
          className="ml-auto flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-full border border-border hover:bg-muted transition-all"
          aria-label={isMuted ? "Unmute all videos" : "Mute all videos"}
        >
          {isMuted ? (
            <VolumeX className="h-4 w-4 text-orange-500" />
          ) : (
            <Volume2 className="h-4 w-4 text-muted-foreground" />
          )}
          <span className="text-muted-foreground text-xs">
            {isMuted ? "Unmute" : "Mute"}
          </span>
        </button>
      </div>

      <p className="text-muted-foreground mb-8">
        Watch full-length content from creators on Rush
      </p>

      {isLoading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {(["a", "b", "c", "d", "e", "f"] as const).map((k) => (
            <div key={k} className="space-y-3">
              <Skeleton className="aspect-video w-full rounded-lg" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          ))}
        </div>
      ) : longVideos && longVideos.length > 0 ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {longVideos.map((video) => (
            <VideoCard
              key={video.id}
              video={video}
              isMuted={isMuted}
              onMuteToggle={handleMuteToggle}
            />
          ))}
        </div>
      ) : (
        <div
          data-ocid="long-videos.empty_state"
          className="flex flex-col items-center justify-center py-20 text-center space-y-4"
        >
          <Film className="h-16 w-16 text-muted-foreground/40" />
          <h2 className="text-2xl font-bold">No long videos yet</h2>
          <p className="text-muted-foreground max-w-md">
            Be the first to upload a long-form video! Share your content with
            the Rush community.
          </p>
          <Button asChild data-ocid="long-videos.upload_button">
            <Link to="/upload">
              <Upload className="h-4 w-4 mr-2" />
              Upload a Video
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}
