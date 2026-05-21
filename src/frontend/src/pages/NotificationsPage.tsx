import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useNavigate } from "@tanstack/react-router";
import { Bell, BellOff, Radio, Star, UserPlus, Users } from "lucide-react";
import { useState } from "react";
import type { Notification } from "../backend";
import {
  useGetNotifications,
  useMarkNotificationAsRead,
} from "../hooks/useQueries";

type FilterType = "all" | "live" | "subscribers" | "followers";

function relativeTime(timestamp: bigint): string {
  const nowMs = Date.now();
  const thenMs = Number(timestamp) / 1_000_000; // nanoseconds → ms
  const diffSec = Math.floor((nowMs - thenMs) / 1000);
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.floor(diffHr / 24)}d ago`;
}

function getNotificationType(
  message: string,
): "live" | "subscriber" | "follower" | "general" {
  const lower = message.toLowerCase();
  if (lower.includes("live") || lower.includes("stream")) return "live";
  if (lower.includes("subscrib")) return "subscriber";
  if (lower.includes("follow")) return "follower";
  return "general";
}

function NotificationIcon({
  type,
}: { type: ReturnType<typeof getNotificationType> }) {
  const classes = "h-5 w-5";
  switch (type) {
    case "live":
      return <Radio className={`${classes} text-red-500`} />;
    case "subscriber":
      return (
        <Star
          className={`${classes}`}
          style={{ color: "var(--glow-yellow-raw)" }}
        />
      );
    case "follower":
      return (
        <UserPlus
          className={`${classes}`}
          style={{ color: "var(--glow-orange-raw)" }}
        />
      );
    default:
      return <Bell className={`${classes} text-muted-foreground`} />;
  }
}

function matchesFilter(
  notification: Notification,
  filter: FilterType,
): boolean {
  if (filter === "all") return true;
  const type = getNotificationType(notification.message);
  if (filter === "live") return type === "live";
  if (filter === "subscribers") return type === "subscriber";
  if (filter === "followers") return type === "follower";
  return true;
}

function extractStreamId(message: string): string | null {
  const match = message.match(/stream[:\s]+([a-zA-Z0-9_-]+)/i);
  return match ? match[1] : null;
}

function extractUserId(principalStr: string): string {
  return principalStr;
}

export default function NotificationsPage() {
  const navigate = useNavigate();
  const [activeFilter, setActiveFilter] = useState<FilterType>("all");
  const {
    data: notifications = [],
    isLoading,
    isError,
  } = useGetNotifications();
  const markAsRead = useMarkNotificationAsRead();

  const unreadCount = notifications.filter((n) => !n.read).length;
  const filtered = notifications.filter((n) => matchesFilter(n, activeFilter));

  const handleMarkAllRead = () => {
    for (const n of notifications.filter((n) => !n.read)) {
      markAsRead.mutate(n.id);
    }
  };

  const handleNotificationClick = (notification: Notification) => {
    if (!notification.read) {
      markAsRead.mutate(notification.id);
    }
    const type = getNotificationType(notification.message);
    if (type === "live") {
      const streamId = extractStreamId(notification.message);
      if (streamId) {
        navigate({ to: "/stream/$streamId", params: { streamId } });
        return;
      }
    }
    const userId = extractUserId(notification.user.toString());
    navigate({ to: "/profile/$userId", params: { userId } });
  };

  const filters: { key: FilterType; label: string; icon: React.ReactNode }[] = [
    { key: "all", label: "All", icon: <Bell className="h-3.5 w-3.5" /> },
    { key: "live", label: "Live", icon: <Radio className="h-3.5 w-3.5" /> },
    {
      key: "subscribers",
      label: "Subscribers",
      icon: <Star className="h-3.5 w-3.5" />,
    },
    {
      key: "followers",
      label: "Followers",
      icon: <Users className="h-3.5 w-3.5" />,
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <h1
              className="text-2xl font-bold tracking-tight"
              style={{ color: "var(--glow-orange-raw)" }}
              data-ocid="notifications.page"
            >
              Notifications
            </h1>
            {unreadCount > 0 && (
              <Badge
                className="text-xs font-semibold px-2 py-0.5"
                style={{ background: "var(--glow-orange-raw)", color: "#000" }}
                data-ocid="notifications.unread_count"
              >
                {unreadCount} new
              </Badge>
            )}
          </div>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleMarkAllRead}
              disabled={markAsRead.isPending}
              className="text-muted-foreground hover:text-foreground text-sm"
              data-ocid="notifications.mark_all_read_button"
            >
              Mark all as read
            </Button>
          )}
        </div>

        {/* Filter Tabs */}
        <div
          className="flex gap-2 mb-6 border-b border-border/40 pb-3"
          data-ocid="notifications.filter.tab"
        >
          {filters.map((f) => (
            <button
              type="button"
              key={f.key}
              onClick={() => setActiveFilter(f.key)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all duration-200 ${
                activeFilter === f.key
                  ? "text-black neon-glow-orange"
                  : "bg-muted/30 text-muted-foreground hover:text-foreground hover:bg-muted/60"
              }`}
              style={
                activeFilter === f.key
                  ? { background: "var(--glow-orange-raw)" }
                  : {}
              }
              data-ocid={`notifications.filter.${f.key}`}
            >
              {f.icon}
              {f.label}
            </button>
          ))}
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="space-y-3" data-ocid="notifications.loading_state">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="flex items-start gap-3 p-4 rounded-xl bg-card border border-border/30"
              >
                <Skeleton className="h-10 w-10 rounded-full shrink-0" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/4" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {isError && !isLoading && (
          <div
            className="flex flex-col items-center justify-center py-16 text-center"
            data-ocid="notifications.error_state"
          >
            <BellOff className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">
              Failed to load notifications. Please try again.
            </p>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !isError && filtered.length === 0 && (
          <div
            className="flex flex-col items-center justify-center py-20 text-center"
            data-ocid="notifications.empty_state"
          >
            <div
              className="h-20 w-20 rounded-full flex items-center justify-center mb-5"
              style={{
                background: "oklch(0.72 0.3 45 / 0.1)",
                border: "1px solid oklch(0.72 0.3 45 / 0.3)",
              }}
            >
              <Bell
                className="h-9 w-9"
                style={{ color: "var(--glow-orange-raw)" }}
              />
            </div>
            <h3 className="text-lg font-semibold mb-2 text-foreground">
              {activeFilter === "all"
                ? "No notifications yet"
                : `No ${activeFilter} notifications`}
            </h3>
            <p className="text-muted-foreground text-sm max-w-xs">
              {activeFilter === "all"
                ? "Follow creators to get notified when they go live, post new content, or interact with you."
                : `Switch to "All" to see all your notifications.`}
            </p>
          </div>
        )}

        {/* Notification List */}
        {!isLoading && !isError && filtered.length > 0 && (
          <div className="space-y-2" data-ocid="notifications.list">
            {filtered.map((notification, index) => {
              const type = getNotificationType(notification.message);
              return (
                <button
                  type="button"
                  key={notification.id}
                  onClick={() => handleNotificationClick(notification)}
                  className={`w-full text-left flex items-start gap-3 p-4 rounded-xl border transition-all duration-200 hover:scale-[1.01] cursor-pointer ${
                    notification.read
                      ? "bg-card border-border/20 hover:border-border/50"
                      : "bg-card/80 border-border/40 hover:border-border"
                  }`}
                  style={
                    !notification.read
                      ? { borderLeft: "3px solid var(--glow-orange-raw)" }
                      : {}
                  }
                  data-ocid={`notifications.item.${index + 1}`}
                >
                  {/* Icon */}
                  <div
                    className="h-10 w-10 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                    style={{ background: "oklch(0.72 0.3 45 / 0.1)" }}
                  >
                    <NotificationIcon type={type} />
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p
                        className={`text-sm leading-snug ${notification.read ? "text-muted-foreground" : "text-foreground font-medium"}`}
                      >
                        {notification.message}
                      </p>
                      {!notification.read && (
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0 mt-1"
                          style={{ background: "var(--glow-orange-raw)" }}
                          aria-label="Unread"
                        />
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-1.5">
                      <span className="text-xs text-muted-foreground">
                        {relativeTime(notification.timestamp)}
                      </span>
                      {type === "live" && (
                        <Badge className="text-[10px] px-1.5 py-0 h-4 font-semibold bg-red-500 text-white border-0">
                          LIVE
                        </Badge>
                      )}
                      {type === "subscriber" && (
                        <Badge
                          className="text-[10px] px-1.5 py-0 h-4 font-semibold"
                          style={{
                            background: "var(--glow-yellow-raw)",
                            color: "#000",
                          }}
                        >
                          SUB
                        </Badge>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
