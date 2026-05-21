import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "@tanstack/react-router";
import { Bookmark, Upload } from "lucide-react";
import VideoCard from "../components/VideoCard";
import { useGetAllVideos, useGetBookmarkedVideoIds } from "../hooks/useQueries";

export default function BookmarksPage() {
  const { data: bookmarkedIds, isLoading: idsLoading } =
    useGetBookmarkedVideoIds();
  const { data: allVideos, isLoading: videosLoading } = useGetAllVideos();

  const isLoading = idsLoading || videosLoading;

  const bookmarkedVideos =
    !isLoading && bookmarkedIds && allVideos
      ? bookmarkedIds
          .map((id) => allVideos.find((v) => v.id === id))
          .filter((v): v is NonNullable<typeof v> => v !== undefined)
      : [];

  return (
    <div className="container py-8">
      <div className="flex items-center gap-3 mb-4">
        <div className="relative">
          <Bookmark className="h-8 w-8 text-primary drop-shadow-[0_0_8px_oklch(0.72_0.3_45)]" />
        </div>
        <h1 className="text-4xl font-bold">Bookmarks</h1>
        {!isLoading && bookmarkedVideos.length > 0 && (
          <Badge variant="secondary" className="gap-1">
            {bookmarkedVideos.length} saved
          </Badge>
        )}
      </div>

      <p className="text-muted-foreground mb-8">
        Your saved videos — watch them anytime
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
      ) : bookmarkedVideos.length > 0 ? (
        <div
          className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6"
          data-ocid="bookmarks.list"
        >
          {bookmarkedVideos.map((video, i) => (
            <div key={video.id} data-ocid={`bookmarks.item.${i + 1}`}>
              <VideoCard video={video} showBookmarkButton />
            </div>
          ))}
        </div>
      ) : (
        <div
          data-ocid="bookmarks.empty_state"
          className="flex flex-col items-center justify-center py-24 text-center space-y-5"
        >
          <div className="relative">
            <Bookmark className="h-20 w-20 text-muted-foreground/20" />
            <div className="absolute inset-0 rounded-full bg-primary/5" />
          </div>
          <h2 className="text-2xl font-bold">No bookmarks yet</h2>
          <p className="text-muted-foreground max-w-md text-base">
            Tap the <Bookmark className="inline h-4 w-4 mx-1 text-primary" />
            bookmark icon on any video to save it here for later.
          </p>
          <div className="flex gap-3">
            <Button
              asChild
              variant="default"
              data-ocid="bookmarks.browse_videos_button"
            >
              <Link to="/videos">Browse Videos</Link>
            </Button>
            <Button
              asChild
              variant="outline"
              data-ocid="bookmarks.browse_shorts_button"
            >
              <Link to="/shorts">Browse Shorts</Link>
            </Button>
          </div>
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="text-muted-foreground"
            data-ocid="bookmarks.upload_button"
          >
            <Link to="/upload">
              <Upload className="h-4 w-4 mr-2" />
              Upload your own
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}
