import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useNavigate } from "@tanstack/react-router";
import { Clock, Film, History, Trash2, Video } from "lucide-react";
import type { WatchHistoryEntry } from "../backend";
import {
  isLongVideo,
  useClearWatchHistory,
  useGetWatchHistory,
} from "../hooks/useQueries";

function formatWatchedAt(watchedAt: bigint): string {
  const ms = Number(watchedAt) / 1_000_000;
  const date = new Date(ms);
  const now = Date.now();
  const diff = now - date.getTime();
  const minutes = Math.floor(diff / 60_000);
  const hours = Math.floor(diff / 3_600_000);
  const days = Math.floor(diff / 86_400_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString();
}

function HistoryEntryCard({
  entry,
  rank,
}: {
  entry: WatchHistoryEntry;
  rank: number;
}) {
  const navigate = useNavigate();
  const isLong = isLongVideo(entry.videoType);

  return (
    <button
      type="button"
      data-ocid={`watch_history.item.${rank}`}
      className="group flex gap-4 p-3 rounded-xl border border-border/50 bg-card hover:border-primary/40 hover-neon-glow transition-all cursor-pointer w-full text-left"
      onClick={() =>
        navigate({ to: "/watch/$videoId", params: { videoId: entry.videoId } })
      }
    >
      {/* Thumbnail */}
      <div className="relative flex-shrink-0 w-32 h-20 rounded-lg overflow-hidden bg-muted">
        {entry.thumbnailUrl ? (
          <img
            src={entry.thumbnailUrl}
            alt={entry.title}
            className="w-full h-full object-cover"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = "none";
            }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            {isLong ? (
              <Film className="h-8 w-8 text-muted-foreground" />
            ) : (
              <Video className="h-8 w-8 text-muted-foreground" />
            )}
          </div>
        )}
        <Badge
          className="absolute bottom-1 left-1 text-xs px-1.5 py-0.5"
          style={{
            background: isLong
              ? "oklch(0.72 0.3 45 / 0.9)"
              : "oklch(0.55 0.25 280 / 0.9)",
            color: "white",
            border: "none",
          }}
        >
          {isLong ? "Long" : "Short"}
        </Badge>
      </div>

      {/* Info */}
      <div className="flex flex-col justify-between min-w-0 flex-1">
        <p className="font-semibold text-sm text-foreground truncate group-hover:text-primary transition-colors">
          {entry.title}
        </p>
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Clock className="h-3 w-3 flex-shrink-0" />
          <span>{formatWatchedAt(entry.watchedAt)}</span>
        </div>
      </div>
    </button>
  );
}

const LOADING_PLACEHOLDERS = [
  "loading-a",
  "loading-b",
  "loading-c",
  "loading-d",
  "loading-e",
];

export default function WatchHistoryPage() {
  const { data: history, isLoading } = useGetWatchHistory();
  const clearHistory = useClearWatchHistory();

  return (
    <div className="container py-8 max-w-3xl">
      {/* Page header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <div
            className="p-2.5 rounded-xl neon-glow-orange"
            style={{ background: "oklch(0.72 0.3 45 / 0.15)" }}
          >
            <History
              className="h-6 w-6"
              style={{ color: "oklch(0.72 0.3 45)" }}
            />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Watch History</h1>
            <p className="text-sm text-muted-foreground">
              Your recently watched videos — saved permanently to your account
            </p>
          </div>
        </div>
        {history && history.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            className="gap-2 border-destructive/40 text-destructive hover:bg-destructive/10"
            onClick={() => clearHistory.mutate()}
            disabled={clearHistory.isPending}
            data-ocid="watch_history.clear_button"
          >
            <Trash2 className="h-4 w-4" />
            {clearHistory.isPending ? "Clearing..." : "Clear All"}
          </Button>
        )}
      </div>

      {/* Loading skeletons */}
      {isLoading && (
        <div className="space-y-3" data-ocid="watch_history.loading_state">
          {LOADING_PLACEHOLDERS.map((id) => (
            <div
              key={id}
              className="flex gap-4 p-3 rounded-xl border border-border/50"
            >
              <Skeleton className="w-32 h-20 rounded-lg flex-shrink-0" />
              <div className="flex flex-col gap-2 flex-1 justify-center">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty state */}
      {!isLoading && (!history || history.length === 0) && (
        <div
          className="flex flex-col items-center justify-center py-20 gap-4"
          data-ocid="watch_history.empty_state"
        >
          <div
            className="p-5 rounded-full"
            style={{ background: "oklch(0.72 0.3 45 / 0.1)" }}
          >
            <History
              className="h-12 w-12"
              style={{ color: "oklch(0.72 0.3 45 / 0.6)" }}
            />
          </div>
          <div className="text-center space-y-2">
            <h2 className="text-xl font-semibold">No watch history yet</h2>
            <p className="text-muted-foreground max-w-sm">
              Videos you watch will appear here, permanently saved to your
              account.
            </p>
          </div>
          <Button
            onClick={() => window.history.back()}
            className="gap-2 mt-2"
            style={{ background: "oklch(0.72 0.3 45)", color: "white" }}
            data-ocid="watch_history.browse_button"
          >
            <Film className="h-4 w-4" />
            Browse Videos
          </Button>
        </div>
      )}

      {/* History list */}
      {!isLoading && history && history.length > 0 && (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground mb-4">
            {history.length} video{history.length !== 1 ? "s" : ""} watched
          </p>
          {history.map((entry, i) => (
            <HistoryEntryCard
              key={`${entry.videoId}-${entry.watchedAt.toString()}`}
              entry={entry}
              rank={i + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}
