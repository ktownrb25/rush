import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useNavigate } from "@tanstack/react-router";
import { Trophy } from "lucide-react";
import { useGetStreamLeaderboard } from "../hooks/useQueries";

interface StreamViewerLeaderboardProps {
  streamId: string;
  isLive: boolean;
}

export default function StreamViewerLeaderboard({
  streamId,
  isLive,
}: StreamViewerLeaderboardProps) {
  const navigate = useNavigate();
  const { data: leaderboard, isLoading } = useGetStreamLeaderboard(streamId, {
    enabled: isLive,
  });

  if (!isLive) return null;

  const entries = leaderboard?.slice(0, 5) ?? [];

  return (
    <Card
      className="bg-[#0d0d0d] border-border"
      data-ocid="stream.leaderboard.card"
    >
      <CardHeader className="pb-2 pt-4 px-4">
        <CardTitle className="text-sm font-bold flex items-center gap-2 text-foreground">
          <Trophy className="w-4 h-4" style={{ color: "#FFE500" }} />
          Top Viewers
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4 pb-4 space-y-1">
        {isLoading &&
          entries.length === 0 &&
          [1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-9 w-full rounded-md" />
          ))}
        {!isLoading && entries.length === 0 && (
          <p
            className="text-xs text-muted-foreground text-center py-3"
            data-ocid="stream.leaderboard.empty_state"
          >
            No viewers yet
          </p>
        )}
        {entries.map((entry, index) => {
          const isTop = index === 0;
          const accentColor = isTop ? "#FFE500" : "#FF6B00";
          const initials = entry.username
            ? entry.username.slice(0, 2).toUpperCase()
            : "?";
          const rank = index + 1;

          return (
            <button
              type="button"
              key={entry.viewer.toString()}
              onClick={() =>
                navigate({
                  to: "/profile/$userId",
                  params: { userId: entry.viewer.toString() },
                })
              }
              className="flex items-center gap-2 px-2 py-1.5 rounded-md cursor-pointer hover:bg-muted/20 transition-colors w-full text-left"
              data-ocid={`stream.leaderboard.item.${rank}`}
            >
              {/* Rank */}
              <span
                className="text-xs font-bold w-5 text-center shrink-0"
                style={{ color: accentColor }}
              >
                {rank}
              </span>

              {/* Avatar */}
              <Avatar className="w-6 h-6 shrink-0">
                <AvatarFallback
                  className="text-[10px] font-bold"
                  style={{
                    backgroundColor: isTop ? "#FFE50022" : "#FF6B0022",
                    color: accentColor,
                  }}
                >
                  {initials}
                </AvatarFallback>
              </Avatar>

              {/* Username */}
              <span
                className="text-xs font-medium truncate flex-1 min-w-0"
                style={{ color: isTop ? "#FFE500" : "#FF6B00" }}
              >
                {entry.username || entry.viewer.toString().slice(0, 8)}
              </span>

              {/* Score */}
              <span
                className="text-xs font-mono shrink-0"
                style={{ color: accentColor, opacity: 0.9 }}
                data-ocid={`stream.leaderboard.score.${rank}`}
              >
                {Number(entry.score).toLocaleString()}
              </span>
            </button>
          );
        })}
      </CardContent>
    </Card>
  );
}
