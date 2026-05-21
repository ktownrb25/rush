import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Link } from "@tanstack/react-router";
import { Eye, Radio, Sparkles, Zap } from "lucide-react";
import type { LiveStream } from "../backend";

interface LiveStreamCardProps {
  stream: LiveStream;
}

export default function LiveStreamCard({ stream }: LiveStreamCardProps) {
  const formatCount = (count: bigint) => {
    const num = Number(count);
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  const getCategoryName = (category: string) => {
    switch (category) {
      case "gaming":
        return "Gaming";
      case "irl":
        return "IRL";
      case "dj":
        return "DJ";
      case "justChatting":
        return "Just Chatting";
      default:
        return category;
    }
  };

  return (
    <Link to="/stream/$streamId" params={{ streamId: stream.id }}>
      <Card className="overflow-hidden hover:ring-2 hover:ring-destructive transition-all cursor-pointer group">
        <div className="relative aspect-video bg-muted flex items-center justify-center overflow-hidden">
          {/* Animated background for live streams */}
          <div
            className={`absolute inset-0 ${stream.isLive ? "bg-gradient-to-br from-destructive/20 via-muted to-muted" : "bg-muted"}`}
          />
          <Radio
            className={`relative h-12 w-12 ${stream.isLive ? "text-destructive animate-pulse" : "text-muted-foreground/40"}`}
          />

          {/* LIVE badge */}
          {stream.isLive ? (
            <Badge
              variant="destructive"
              className="absolute top-2 left-2 gap-1 shadow-lg"
            >
              <span className="h-2 w-2 rounded-full bg-white animate-pulse inline-block" />
              LIVE
            </Badge>
          ) : (
            <Badge variant="secondary" className="absolute top-2 left-2 gap-1">
              Offline
            </Badge>
          )}

          <div className="absolute top-2 right-2 flex flex-col gap-1">
            {stream.is4K && (
              <Badge
                variant="default"
                className="gap-1 bg-gradient-to-r from-purple-600 to-pink-600"
              >
                <img
                  src="/assets/generated/4k-badge-icon-transparent.dim_48x48.png"
                  alt="4K"
                  className="h-3 w-3"
                />
                4K
              </Badge>
            )}
            {stream.isUltraLowLatency && (
              <Badge variant="secondary" className="gap-1">
                <Zap className="h-3 w-3" />
                ULL
              </Badge>
            )}
            {stream.isPromoted && (
              <Badge variant="secondary" className="gap-1">
                <Sparkles className="h-3 w-3" />
                Rising
              </Badge>
            )}
          </div>
        </div>
        <CardContent className="p-4">
          <h3 className="font-semibold text-lg line-clamp-2 group-hover:text-destructive transition-colors">
            {stream.title}
          </h3>
          <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground">
            <Badge variant="secondary">
              {getCategoryName(stream.category)}
            </Badge>
            <span className="flex items-center gap-1">
              <Eye className="h-4 w-4" />
              {formatCount(stream.viewerCount)}
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
