import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useNavigate } from "@tanstack/react-router";
import {
  Crown,
  Film,
  Flame,
  MessageSquare,
  Newspaper,
  Radio,
  Sparkles,
  TrendingUp,
  Users,
  Video,
  Zap,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { FeaturedCreator } from "../backend";
import LiveStreamCard from "../components/LiveStreamCard";
import VideoCard from "../components/VideoCard";
import {
  useGet4KLiveStreams,
  useGetFeaturedCreators,
  useGetRecommendedVideos,
  useGetRisingNewStreamers,
  useGetStreamStats,
  useTrackPeakViewers,
} from "../hooks/useQueries";

// ─── Animated counter ───────────────────────────────────────────────────
function useCountUp(target: number, duration = 1800) {
  const [value, setValue] = useState(0);
  const raf = useRef<number | null>(null);
  const start = useRef<number | null>(null);

  useEffect(() => {
    if (target === 0) {
      setValue(0);
      return;
    }
    const animate = (ts: number) => {
      if (!start.current) start.current = ts;
      const progress = Math.min((ts - start.current) / duration, 1);
      // ease-out cubic
      const eased = 1 - (1 - progress) ** 3;
      setValue(Math.floor(eased * target));
      if (progress < 1) {
        raf.current = requestAnimationFrame(animate);
      }
    };
    start.current = null;
    raf.current = requestAnimationFrame(animate);
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, [target, duration]);

  return value;
}

function StatCard({
  label,
  value,
  icon: Icon,
  glowColor = "orange",
}: {
  label: string;
  value: number;
  icon: React.ElementType;
  glowColor?: "orange" | "yellow";
}) {
  const animated = useCountUp(value);
  const neonColor =
    glowColor === "orange" ? "oklch(0.72 0.3 45)" : "oklch(0.9 0.24 95)";

  return (
    <div
      className="flex flex-col items-center gap-2 px-6 py-5 rounded-2xl border border-border/40 bg-card"
      style={{
        boxShadow: `0 0 24px ${glowColor === "orange" ? "oklch(0.72 0.3 45 / 0.15)" : "oklch(0.9 0.24 95 / 0.12)"}`,
      }}
    >
      <Icon className="h-5 w-5" style={{ color: neonColor }} />
      <span
        className="text-3xl font-black tabular-nums neon-glow-text"
        style={{ color: neonColor }}
      >
        {animated.toLocaleString()}
      </span>
      <span className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">
        {label}
      </span>
    </div>
  );
}

// ─── Featured creator card ───────────────────────────────────────────────
function CreatorCard({
  creator,
  rank,
}: {
  creator: FeaturedCreator;
  rank: number;
}) {
  const navigate = useNavigate();
  const initials = creator.username.slice(0, 2).toUpperCase();

  return (
    <button
      type="button"
      data-ocid={`featured_creators.item.${rank}`}
      className="group flex flex-col items-center gap-3 p-4 rounded-2xl border border-border/40 bg-card hover:border-primary/50 hover-neon-glow transition-all text-center w-full"
      onClick={() =>
        navigate({
          to: "/profile/$userId",
          params: { userId: creator.principal.toString() },
        })
      }
    >
      {/* Avatar */}
      <div className="relative">
        <div className="w-14 h-14 rounded-full overflow-hidden bg-muted flex items-center justify-center ring-2 ring-border group-hover:ring-primary/60 transition-all">
          {creator.avatarUrl ? (
            <img
              src={creator.avatarUrl}
              alt={creator.username}
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = "none";
              }}
            />
          ) : (
            <span
              className="text-sm font-bold"
              style={{ color: "oklch(0.72 0.3 45)" }}
            >
              {initials}
            </span>
          )}
        </div>
        {creator.isLive && (
          <span
            className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-card animate-pulse"
            style={{ background: "oklch(0.72 0.3 45)" }}
          />
        )}
      </div>

      {/* Name */}
      <div className="w-full space-y-1">
        <p className="font-bold text-sm truncate">{creator.username}</p>
        {creator.isLive ? (
          <Badge
            className="text-xs gap-1"
            style={{
              background: "oklch(0.72 0.3 45 / 0.2)",
              color: "oklch(0.72 0.3 45)",
              border: "1px solid oklch(0.72 0.3 45 / 0.4)",
            }}
          >
            <Radio className="h-2.5 w-2.5" />
            LIVE · {Number(creator.viewerCount).toLocaleString()}
          </Badge>
        ) : (
          <p className="text-xs text-muted-foreground">
            {Number(creator.followerCount).toLocaleString()} followers
          </p>
        )}
      </div>
    </button>
  );
}

// ─── Main page ───────────────────────────────────────────────────────────
export default function HomePage() {
  const navigate = useNavigate();
  const { data: recommendedVideos, isLoading: videosLoading } =
    useGetRecommendedVideos();
  const { data: risingStreamers, isLoading: streamersLoading } =
    useGetRisingNewStreamers();
  const { data: streams4K } = useGet4KLiveStreams();
  const { data: streamStats } = useGetStreamStats();
  const { data: featuredCreators, isLoading: creatorsLoading } =
    useGetFeaturedCreators();
  const trackPeakMutate = useTrackPeakViewers().mutate;

  const topVideos = recommendedVideos?.slice(0, 6);
  const total4KStreams = streams4K?.length ?? 0;
  const liveNow = Number(streamStats?.liveNow ?? 0);
  const totalViewers = Number(streamStats?.totalViewers ?? 0);
  const allTimePeak = Number(streamStats?.allTimePeak ?? 0);

  // Track peak viewers when stats arrive
  useEffect(() => {
    if (totalViewers > 0) {
      trackPeakMutate(BigInt(totalViewers));
    }
  }, [totalViewers, trackPeakMutate]);

  return (
    <div className="container py-8">
      {/* ── Hero ── */}
      <section className="text-center py-12 space-y-4">
        <div className="flex items-center justify-center gap-2 mb-4">
          <Badge variant="destructive" className="gap-1">
            <Zap className="h-3 w-3" />
            Ultra Low Latency
          </Badge>
          <Badge
            variant="default"
            className="gap-1 bg-gradient-to-r from-purple-600 to-pink-600"
          >
            <img
              src="/assets/generated/4k-badge-icon-transparent.dim_48x48.png"
              alt="4K"
              className="h-3 w-3"
            />
            4K Streaming
          </Badge>
          <Badge variant="secondary" className="gap-1">
            <Sparkles className="h-3 w-3" />
            AI Recommendations
          </Badge>
        </div>
        <h1 className="text-4xl md:text-6xl font-bold bg-gradient-to-r from-primary via-accent to-secondary bg-clip-text text-transparent">
          Welcome to RUSH
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          Experience true 4K ultra low latency streaming, discover content with
          TikTok-style recommendations, and connect with creators worldwide
        </p>
        {total4KStreams > 0 && (
          <p className="text-sm text-accent font-semibold">
            🔴 {total4KStreams} live 4K stream{total4KStreams !== 1 ? "s" : ""}{" "}
            available now!
          </p>
        )}
        <div className="flex flex-wrap justify-center gap-4 pt-4">
          <Button
            size="lg"
            onClick={() => navigate({ to: "/live" })}
            className="gap-2"
            data-ocid="home.watch_live_button"
          >
            <Radio className="h-5 w-5" />
            Watch Live Streams
          </Button>
          <Button
            size="lg"
            variant="outline"
            onClick={() => navigate({ to: "/shorts" })}
            className="gap-2"
            data-ocid="home.discover_shorts_button"
          >
            <Video className="h-5 w-5" />
            Discover Shorts
          </Button>
          <Button
            size="lg"
            variant="outline"
            onClick={() => navigate({ to: "/videos" })}
            className="gap-2"
            data-ocid="home.browse_videos_button"
          >
            <Film className="h-5 w-5" />
            Browse Videos
          </Button>
        </div>
      </section>

      {/* ── Animated Stream Stats Bar ── */}
      <section className="py-6" data-ocid="home.stream_stats_section">
        <div className="grid grid-cols-3 gap-4">
          <StatCard
            label="Live Now"
            value={liveNow}
            icon={Radio}
            glowColor="orange"
          />
          <StatCard
            label="Total Viewers"
            value={totalViewers}
            icon={Users}
            glowColor="yellow"
          />
          <StatCard
            label="All-Time Peak"
            value={allTimePeak}
            icon={Flame}
            glowColor="orange"
          />
        </div>
      </section>

      {/* ── Featured Creators Spotlight ── */}
      <section className="py-8" data-ocid="home.featured_creators_section">
        <div className="flex items-center gap-2 mb-6">
          <Crown className="h-6 w-6" style={{ color: "oklch(0.9 0.24 95)" }} />
          <h2 className="text-3xl font-bold">Featured Creators</h2>
          <Badge
            className="ml-2 text-xs"
            style={{
              background: "oklch(0.9 0.24 95 / 0.15)",
              color: "oklch(0.9 0.24 95)",
              border: "1px solid oklch(0.9 0.24 95 / 0.35)",
            }}
          >
            Live · refreshes every 30s
          </Badge>
        </div>
        <p className="text-muted-foreground mb-6 text-sm">
          Top creators ranked by engagement. Live indicators show who&apos;s
          streaming right now.
        </p>
        {creatorsLoading ? (
          <div
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4"
            data-ocid="home.featured_creators.loading_state"
          >
            {["fc-a", "fc-b", "fc-c", "fc-d", "fc-e", "fc-f"].map((id) => (
              <div
                key={id}
                className="flex flex-col items-center gap-3 p-4 rounded-2xl border border-border/40 bg-card"
              >
                <Skeleton className="w-14 h-14 rounded-full" />
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-3 w-14" />
              </div>
            ))}
          </div>
        ) : featuredCreators && featuredCreators.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
            {featuredCreators.slice(0, 6).map((creator, i) => (
              <CreatorCard
                key={creator.principal.toString()}
                creator={creator}
                rank={i + 1}
              />
            ))}
          </div>
        ) : (
          <div
            className="text-center py-10 text-muted-foreground"
            data-ocid="home.featured_creators.empty_state"
          >
            <Users className="h-10 w-10 mx-auto mb-3 opacity-30" />
            <p>No featured creators yet. Be the first to go live!</p>
          </div>
        )}
      </section>

      {/* ── Rising New Streamers ── */}
      {risingStreamers && risingStreamers.length > 0 && (
        <section className="py-8">
          <div className="flex items-center gap-2 mb-6">
            <Sparkles className="h-6 w-6 text-accent" />
            <h2 className="text-3xl font-bold">Rising New Streamers</h2>
            <Badge variant="secondary" className="ml-2">
              Promoted
            </Badge>
          </div>
          <p className="text-muted-foreground mb-6">
            Support new creators! First 3 streams from new streamers are
            automatically promoted. Look for 4K badges for premium quality!
          </p>
          {streamersLoading ? (
            <div className="text-center py-12 text-muted-foreground">
              Loading rising streamers...
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {risingStreamers.map((stream) => (
                <LiveStreamCard key={stream.id} stream={stream} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* ── Feature Cards Grid ── */}
      <section className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 py-12">
        {[
          {
            icon: Video,
            title: "Short Videos",
            meta: "AI Recommended",
            metaIcon: TrendingUp,
            desc: "Quick, engaging vertical videos with personalized recommendations",
            to: "/shorts",
            ocid: "home.shorts_card",
          },
          {
            icon: Film,
            title: "Long Videos",
            meta: "AI Recommended",
            metaIcon: TrendingUp,
            desc: "In-depth content tailored to your interests and viewing patterns",
            to: "/videos",
            ocid: "home.videos_card",
          },
          {
            icon: Radio,
            title: "Live Streams",
            meta: "4K Ultra Low Latency",
            metaIcon: Zap,
            desc: "Real-time 4K streaming in Gaming, IRL, DJ, and Just Chatting categories",
            to: "/live",
            ocid: "home.live_card",
          },
          {
            icon: Newspaper,
            title: "Social Feed",
            meta: "Personalized",
            metaIcon: Sparkles,
            desc: "Stay connected with friends, groups, and trending content",
            to: "/newsfeed",
            ocid: "home.social_card",
          },
        ].map(
          ({ icon: Icon, title, meta, metaIcon: MetaIcon, desc, to, ocid }) => (
            <button
              key={to}
              type="button"
              data-ocid={ocid}
              className="hover:shadow-lg transition-shadow cursor-pointer rounded-xl border border-border/50 bg-card p-6 text-left hover-neon-glow"
              onClick={() => navigate({ to: to as "/" })}
            >
              <div className="flex items-center gap-2 mb-1">
                <Icon className="h-6 w-6 text-primary" />
                <span className="font-semibold text-base">{title}</span>
              </div>
              <div className="flex items-center gap-1 text-xs text-muted-foreground mb-3">
                <MetaIcon className="h-3 w-3" />
                {meta}
              </div>
              <p className="text-sm text-muted-foreground">{desc}</p>
            </button>
          ),
        )}
      </section>

      {/* ── Recommended Videos ── */}
      {topVideos && topVideos.length > 0 && (
        <section className="py-12">
          <div className="flex items-center gap-2 mb-6">
            <Sparkles className="h-6 w-6 text-primary" />
            <h2 className="text-3xl font-bold">Recommended For You</h2>
          </div>
          <p className="text-muted-foreground mb-6">
            Personalized video recommendations based on engagement, trends, and
            your viewing preferences
          </p>
          {videosLoading ? (
            <div className="text-center py-12 text-muted-foreground">
              Loading recommendations...
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {topVideos.map((video) => (
                <VideoCard key={video.id} video={video} />
              ))}
            </div>
          )}
        </section>
      )}

      {/* ── Community ── */}
      <section className="py-8 rounded-2xl bg-muted/30 border border-border/40 px-6 my-4">
        <div className="flex items-center gap-2 mb-4">
          <MessageSquare className="h-5 w-5 text-primary" />
          <h3 className="text-xl font-bold">Join the Community</h3>
        </div>
        <p className="text-muted-foreground mb-4 text-sm">
          Connect with other viewers and creators in the RUSH community
        </p>
        <div className="flex flex-wrap gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate({ to: "/forum" })}
            className="gap-2"
            data-ocid="home.forum_button"
          >
            <MessageSquare className="h-4 w-4" />
            Forum
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate({ to: "/groups" })}
            className="gap-2"
            data-ocid="home.groups_button"
          >
            <Users className="h-4 w-4" />
            Groups
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate({ to: "/discover" })}
            className="gap-2"
            data-ocid="home.discover_button"
          >
            <Sparkles className="h-4 w-4" />
            Discover
          </Button>
        </div>
      </section>
    </div>
  );
}
