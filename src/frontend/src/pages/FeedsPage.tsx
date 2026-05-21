import PostCard from "@/components/PostCard";
import { RushLogoFull } from "@/components/RushLogo";
import { useInternetIdentity } from "@/hooks/useInternetIdentity";
import { useGetCallerUserProfile, useGetNewsfeed } from "@/hooks/useQueries";
import { cn } from "@/lib/utils";
import {
  Compass,
  Film,
  Loader2,
  Radio,
  Sparkles,
  Users,
  Video,
} from "lucide-react";
import { useMemo, useState } from "react";
import ExplorePage from "./ExplorePage";
import LiveStreamsPage from "./LiveStreamsPage";
import LongVideosPage from "./LongVideosPage";
import NewsfeedPage from "./NewsfeedPage";
import ShortVideosPage from "./ShortVideosPage";

// ── Helpers ─────────────────────────────────────────────────────────────────

function formatDate(timestamp: bigint) {
  const date = new Date(Number(timestamp) / 1000000);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const minutes = Math.floor(diff / (1000 * 60));
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

// ── Following Feed ──────────────────────────────────────────────────────────

function FollowingFeed() {
  const { data: posts, isLoading } = useGetNewsfeed();
  const { data: profile } = useGetCallerUserProfile();
  const { identity } = useInternetIdentity();

  const followingIds = useMemo(() => {
    try {
      const list = (profile as any)?.following ?? [];
      return new Set(
        list.map((f: any) => (f.toString ? f.toString() : String(f))),
      );
    } catch {
      return new Set<string>();
    }
  }, [profile]);

  const filteredPosts = useMemo(() => {
    if (!posts) return [];
    if (followingIds.size === 0) return posts;
    return posts.filter((post) => followingIds.has(post.author.toString()));
  }, [posts, followingIds]);

  return (
    <div className="container max-w-3xl py-8">
      <div className="flex items-center gap-3 mb-6">
        <Users className="h-8 w-8 text-primary" />
        <h1 className="text-4xl font-bold">Following</h1>
      </div>

      {!identity && (
        <div className="mb-6 p-4 rounded-lg bg-muted/50 text-sm text-muted-foreground">
          Login to see posts from creators you follow.
        </div>
      )}

      {identity && followingIds.size === 0 && (
        <div className="mb-6 p-4 rounded-lg bg-muted/50 text-sm text-muted-foreground">
          You are not following anyone yet. Follow creators to personalize this
          feed.
        </div>
      )}

      {isLoading ? (
        <div
          className="text-center py-12 text-muted-foreground"
          data-ocid="feeds.following.loading_state"
        >
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-3 text-primary" />
          Loading your following feed...
        </div>
      ) : filteredPosts.length > 0 ? (
        <div className="space-y-6">
          {filteredPosts.map((post, idx) => (
            <div
              key={post.id}
              data-ocid={`feeds.following.post.item.${idx + 1}`}
            >
              <PostCard post={post} formatDate={formatDate} />
            </div>
          ))}
        </div>
      ) : (
        <div
          className="text-center py-12 text-muted-foreground"
          data-ocid="feeds.following.empty_state"
        >
          <Users className="h-12 w-12 mx-auto mb-4 opacity-30" />
          <p className="text-lg font-medium mb-1">No posts yet</p>
          <p className="text-sm">Follow creators to see their updates here.</p>
        </div>
      )}
    </div>
  );
}

// ── Main Feeds Page ─────────────────────────────────────────────────────────

const tabs = [
  { id: "for-you", label: "For You", icon: Sparkles },
  { id: "following", label: "Following", icon: Users },
  { id: "shorts", label: "Shorts", icon: Video },
  { id: "videos", label: "Videos", icon: Film },
  { id: "live", label: "Live", icon: Radio },
  { id: "explore", label: "Explore", icon: Compass },
];

export default function FeedsPage() {
  const [activeTab, setActiveTab] = useState("for-you");

  return (
    <div className="min-h-screen bg-background" data-ocid="feeds.page">
      {/* Rush Logo */}
      <div className="flex items-center justify-center py-5 bg-card border-b border-border/40">
        <RushLogoFull className="h-12 w-auto" data-ocid="feeds.logo" />
      </div>

      {/* Tab Bar */}
      <div className="sticky top-16 z-40 bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80 border-b border-border/40">
        <style>{`
          .feeds-tab-bar::-webkit-scrollbar { display: none; }
          .feeds-tab-bar { -ms-overflow-style: none; scrollbar-width: none; }
        `}</style>
        <div className="feeds-tab-bar flex overflow-x-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex items-center gap-1.5 px-3 sm:px-4 py-3 whitespace-nowrap transition-all flex-shrink-0",
                  isActive
                    ? "text-[#FFE500] border-b-2 border-[#FF6500]"
                    : "text-muted-foreground hover:text-foreground",
                )}
                data-ocid={`feeds.tab.${tab.id}`}
              >
                <Icon className={cn("h-4 w-4", isActive && "text-[#FF6500]")} />
                <span className="text-sm font-medium">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Panels */}
      <div className="pb-24">
        {activeTab === "for-you" && (
          <div data-ocid="feeds.panel.for-you">
            <NewsfeedPage />
          </div>
        )}
        {activeTab === "following" && (
          <div data-ocid="feeds.panel.following">
            <FollowingFeed />
          </div>
        )}
        {activeTab === "shorts" && (
          <div data-ocid="feeds.panel.shorts">
            <ShortVideosPage />
          </div>
        )}
        {activeTab === "videos" && (
          <div data-ocid="feeds.panel.videos">
            <LongVideosPage />
          </div>
        )}
        {activeTab === "live" && (
          <div data-ocid="feeds.panel.live">
            <LiveStreamsPage />
          </div>
        )}
        {activeTab === "explore" && (
          <div data-ocid="feeds.panel.explore">
            <ExplorePage />
          </div>
        )}
      </div>
    </div>
  );
}
