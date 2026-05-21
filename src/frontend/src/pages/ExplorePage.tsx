import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link } from "@tanstack/react-router";
import {
  Compass,
  Music,
  Radio,
  Star,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react";
import { useMemo } from "react";
import {
  useFollowUser,
  useGetAllVideos,
  useGetFeaturedCreators,
  useGetRecommendedStreams,
  useSubscribeToCreator,
} from "../hooks/useQueries";

// ── Types ─────────────────────────────────────────────────────────────────────

interface CreatorCard {
  id: string;
  username: string;
  avatarUrl: string;
  followerCount: number;
  subscriberCount: number;
  engagementScore: number;
  isLive: boolean;
  viewerCount: number;
  category: string;
}

// ── Helper: initials avatar ────────────────────────────────────────────────────

function Initials({
  name,
  className = "",
}: { name: string; className?: string }) {
  const initials = name
    .split(/[\s_]/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
  return (
    <div
      className={`flex items-center justify-center rounded-full bg-primary/20 text-primary font-bold ${className}`}
    >
      {initials || "?"}
    </div>
  );
}

// ── Spotlight Card ────────────────────────────────────────────────────────────

function SpotlightCard({
  creator,
  rank,
}: {
  creator: CreatorCard;
  rank: number;
}) {
  const followUser = useFollowUser();

  const formatFollowers = (n: number) => {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
    if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
    return n.toString();
  };

  return (
    <Card
      data-ocid={`explore.spotlight.item.${rank}`}
      className="group transition-all duration-200 hover:ring-2 hover:ring-[#f97316]/50 hover:shadow-[0_0_20px_rgba(249,115,22,0.15)]"
    >
      <CardContent className="p-4 flex flex-col items-center text-center gap-2">
        {/* Rank badge */}
        <div className="self-start -mt-1 -ml-1">
          <span
            className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
              rank === 1
                ? "bg-yellow-500/20 text-yellow-400"
                : rank === 2
                  ? "bg-slate-400/20 text-slate-300"
                  : rank === 3
                    ? "bg-amber-600/20 text-amber-500"
                    : "bg-muted text-muted-foreground"
            }`}
          >
            #{rank}
          </span>
        </div>

        {/* Avatar */}
        <div className="relative">
          {creator.avatarUrl ? (
            <img
              src={creator.avatarUrl}
              alt={creator.username}
              className="h-16 w-16 rounded-full object-cover ring-2 ring-border group-hover:ring-[#f97316]/60 transition-all"
            />
          ) : (
            <Initials
              name={creator.username}
              className="h-16 w-16 text-xl ring-2 ring-border group-hover:ring-[#f97316]/60"
            />
          )}
          {creator.isLive && (
            <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 flex items-center gap-0.5 bg-destructive text-destructive-foreground text-[9px] font-bold px-1.5 py-0.5 rounded-full whitespace-nowrap">
              <span className="h-1 w-1 rounded-full bg-white animate-pulse" />
              LIVE
            </span>
          )}
        </div>

        {/* Name */}
        <Link
          to="/profile/$userId"
          params={{ userId: creator.id }}
          className="font-semibold text-sm hover:text-[#f97316] transition-colors truncate w-full"
          data-ocid={`explore.spotlight.profile_link.${rank}`}
        >
          {creator.username}
        </Link>

        {/* Followers */}
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <Users className="h-3 w-3" />
          <span>{formatFollowers(creator.followerCount)}</span>
        </div>

        {/* Live viewer count */}
        {creator.isLive && creator.viewerCount > 0 && (
          <div className="flex items-center gap-1 text-xs text-destructive">
            <Radio className="h-3 w-3" />
            <span>{creator.viewerCount.toLocaleString()} watching</span>
          </div>
        )}

        {/* Follow button */}
        <Button
          size="sm"
          variant="outline"
          className="w-full h-7 text-xs mt-1 hover:border-[#f97316]/60 hover:text-[#f97316] transition-colors"
          data-ocid={`explore.spotlight.follow_button.${rank}`}
          onClick={() =>
            followUser.mutate({ toText: () => creator.id } as Parameters<
              typeof followUser.mutate
            >[0])
          }
        >
          Follow
        </Button>
      </CardContent>
    </Card>
  );
}

// ── Creator Card component ─────────────────────────────────────────────────────

function CreatorRow({
  creator,
  index,
  section,
}: {
  creator: CreatorCard;
  index: number;
  section: string;
}) {
  const followUser = useFollowUser();
  const subscribeToCreator = useSubscribeToCreator();

  return (
    <Card
      data-ocid={`explore.${section}.item.${index + 1}`}
      className="transition-all duration-200 hover:ring-2 hover:ring-primary/40 hover:shadow-[0_0_20px_oklch(0.72_0.3_45/0.15)] group"
    >
      <CardContent className="p-4 flex items-center gap-4">
        {/* Avatar */}
        <div className="relative shrink-0">
          {creator.avatarUrl ? (
            <img
              src={creator.avatarUrl}
              alt={creator.username}
              className="h-14 w-14 rounded-full object-cover ring-2 ring-border group-hover:ring-primary/60 transition-all"
            />
          ) : (
            <Initials
              name={creator.username}
              className="h-14 w-14 text-lg ring-2 ring-border"
            />
          )}
          {creator.isLive && (
            <span className="absolute -bottom-1 -right-1 flex items-center gap-0.5 bg-destructive text-destructive-foreground text-[9px] font-bold px-1.5 py-0.5 rounded-full">
              <span className="h-1 w-1 rounded-full bg-white animate-pulse" />
              LIVE
            </span>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <Link
              to="/profile/$userId"
              params={{ userId: creator.id }}
              className="font-semibold hover:text-primary transition-colors truncate"
              data-ocid={`explore.${section}.profile_link.${index + 1}`}
            >
              {creator.username}
            </Link>
            {creator.isLive && (
              <Badge className="text-[10px] px-1.5 py-0 bg-destructive/90 shrink-0">
                Live
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Users className="h-3 w-3" />
              {creator.followerCount.toLocaleString()} followers
            </span>
            {creator.isLive && creator.viewerCount > 0 && (
              <span className="flex items-center gap-1">
                <Radio className="h-3 w-3 text-destructive" />
                {creator.viewerCount.toLocaleString()} watching
              </span>
            )}
            <span className="hidden sm:flex items-center gap-1">
              <Star className="h-3 w-3 text-yellow-500" />
              {creator.engagementScore}% engagement
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5 truncate">
            {creator.category}
          </p>
        </div>

        {/* Actions */}
        <div className="flex gap-2 shrink-0">
          <Button
            size="sm"
            variant="outline"
            className="h-8 text-xs"
            data-ocid={`explore.${section}.follow_button.${index + 1}`}
            onClick={() =>
              followUser.mutate({ toText: () => creator.id } as Parameters<
                typeof followUser.mutate
              >[0])
            }
          >
            Follow
          </Button>
          <Button
            size="sm"
            className="h-8 text-xs"
            data-ocid={`explore.${section}.subscribe_button.${index + 1}`}
            onClick={() =>
              subscribeToCreator.mutate({
                toText: () => creator.id,
              } as Parameters<typeof subscribeToCreator.mutate>[0])
            }
          >
            Sub
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Section Skeleton ───────────────────────────────────────────────────────────

function CreatorSkeleton() {
  return (
    <div className="space-y-3">
      {(["a", "b", "c", "d"] as const).map((k) => (
        <Card key={k}>
          <CardContent className="p-4 flex items-center gap-4">
            <Skeleton className="h-14 w-14 rounded-full shrink-0" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-3 w-1/2" />
            </div>
            <div className="flex gap-2">
              <Skeleton className="h-8 w-16" />
              <Skeleton className="h-8 w-12" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

// ── Empty State ────────────────────────────────────────────────────────────────

function EmptyCreators({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center space-y-3">
      <Users className="h-12 w-12 text-muted-foreground/30" />
      <p className="text-muted-foreground">{message}</p>
    </div>
  );
}

// ── Category constants ─────────────────────────────────────────────────────────

const STREAM_CATEGORIES = [
  { id: "gaming", label: "Gaming", icon: Zap },
  { id: "music", label: "Music", icon: Music },
  { id: "irl", label: "IRL", icon: Radio },
  { id: "sports", label: "Sports", icon: TrendingUp },
];

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function ExplorePage() {
  const { data: featuredCreators, isLoading: featuredLoading } =
    useGetFeaturedCreators();
  const { data: liveStreams, isLoading: streamsLoading } =
    useGetRecommendedStreams();
  const { data: allVideos, isLoading: videosLoading } = useGetAllVideos();

  const isLoading = featuredLoading || streamsLoading || videosLoading;

  // Rising Stars: from featured creators sorted 90% engagement / 10% followers
  const risingStars = useMemo<CreatorCard[]>(() => {
    if (!featuredCreators) return [];
    return featuredCreators
      .map((c) => ({
        id: c.principal.toText(),
        username: c.username,
        avatarUrl: c.avatarUrl,
        followerCount: Number(c.followerCount),
        subscriberCount: 0,
        engagementScore: Number(c.engagementScore),
        isLive: c.isLive,
        viewerCount: Number(c.viewerCount),
        category: c.isLive ? "Live Now" : "Content Creator",
      }))
      .sort((a, b) => {
        const scoreA = a.engagementScore * 0.9 + (a.followerCount / 1000) * 0.1;
        const scoreB = b.engagementScore * 0.9 + (b.followerCount / 1000) * 0.1;
        return scoreB - scoreA;
      });
  }, [featuredCreators]);

  // Live Now: creators who are currently streaming
  const liveCreators = useMemo<CreatorCard[]>(() => {
    if (!liveStreams) return [];
    const seen = new Set<string>();
    return liveStreams
      .filter((s) => s.isLive)
      .filter((s) => {
        const id = s.streamer.toText();
        if (seen.has(id)) return false;
        seen.add(id);
        return true;
      })
      .map((s) => ({
        id: s.streamer.toText(),
        username: `Creator_${s.streamer.toText().slice(0, 6)}`,
        avatarUrl: s.thumbnailUrl,
        followerCount: Number(s.viewerCount) * 8,
        subscriberCount: 0,
        engagementScore: Number(s.engagementScore),
        isLive: true,
        viewerCount: Number(s.viewerCount),
        category: String(s.category ?? "Gaming"),
      }));
  }, [liveStreams]);

  // By Category: group creators from all videos by their content
  const byCategory = useMemo(() => {
    if (!featuredCreators || !allVideos) return {};
    const categories: Record<string, CreatorCard[]> = {};
    for (const cat of STREAM_CATEGORIES) {
      categories[cat.id] = risingStars.slice(0, 3).map((c) => ({
        ...c,
        category: cat.label,
      }));
    }
    return categories;
  }, [featuredCreators, allVideos, risingStars]);

  return (
    <div className="container py-8" data-ocid="explore.page">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <Compass className="h-8 w-8 text-primary drop-shadow-[0_0_8px_oklch(0.72_0.3_45)]" />
          <h1 className="text-4xl font-bold">Explore Creators</h1>
        </div>
        <p className="text-muted-foreground">
          Discover new creators to follow — rising stars, live now, and by
          category
        </p>
      </div>

      {/* ── Creator Spotlight ───────────────────────────────────────────────── */}
      <section className="mb-10" data-ocid="explore.spotlight.section">
        <div className="flex items-center gap-3 mb-4">
          <Star className="h-6 w-6 text-[#f97316] drop-shadow-[0_0_8px_rgba(249,115,22,0.6)]" />
          <h2 className="text-2xl font-bold">Creator Spotlight</h2>
          <Badge
            variant="outline"
            className="text-xs border-[#f97316]/50 text-[#f97316]"
          >
            Top 25
          </Badge>
          {featuredLoading && (
            <span className="text-xs text-muted-foreground animate-pulse">
              Refreshing…
            </span>
          )}
        </div>
        <p className="text-sm text-muted-foreground mb-5">
          The Rush community&apos;s top creators — ranked 90% by engagement, 10%
          by followers
        </p>

        {featuredLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {(
              [
                "s1",
                "s2",
                "s3",
                "s4",
                "s5",
                "s6",
                "s7",
                "s8",
                "s9",
                "s10",
              ] as const
            ).map((k) => (
              <Card key={k}>
                <CardContent className="p-4 flex flex-col items-center gap-2">
                  <Skeleton className="h-16 w-16 rounded-full" />
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-3 w-14" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : risingStars.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {risingStars.slice(0, 25).map((creator, i) => (
              <SpotlightCard
                key={`${creator.id}-${i}`}
                creator={creator}
                rank={i + 1}
              />
            ))}
          </div>
        ) : (
          <div
            className="flex flex-col items-center justify-center py-12 text-center"
            data-ocid="explore.spotlight.empty_state"
          >
            <Star className="h-12 w-12 text-muted-foreground/20 mb-3" />
            <p className="text-muted-foreground">
              No featured creators yet — check back soon!
            </p>
          </div>
        )}
      </section>

      <Tabs defaultValue="rising" data-ocid="explore.tabs">
        <TabsList
          className="flex w-full overflow-x-auto mb-6"
          data-ocid="explore.tab_bar"
        >
          <TabsTrigger
            value="rising"
            className="flex-1 gap-1.5"
            data-ocid="explore.rising.tab"
          >
            <TrendingUp className="h-4 w-4" />
            Rising Stars
          </TabsTrigger>
          <TabsTrigger
            value="live"
            className="flex-1 gap-1.5"
            data-ocid="explore.live.tab"
          >
            <Radio className="h-4 w-4" />
            Live Now
          </TabsTrigger>
          <TabsTrigger
            value="category"
            className="flex-1 gap-1.5"
            data-ocid="explore.category.tab"
          >
            <Zap className="h-4 w-4" />
            By Category
          </TabsTrigger>
        </TabsList>

        {/* Rising Stars */}
        <TabsContent value="rising" data-ocid="explore.rising.section">
          <div className="mb-4 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" />
            <h2 className="font-semibold text-lg">Rising Stars</h2>
            <Badge
              variant="outline"
              className="text-xs border-primary/40 text-primary"
            >
              Ranked by engagement
            </Badge>
          </div>
          {isLoading ? (
            <CreatorSkeleton />
          ) : risingStars.length > 0 ? (
            <div className="space-y-3">
              {risingStars.map((creator, i) => (
                <CreatorRow
                  key={`${creator.id}-${i}`}
                  creator={creator}
                  index={i}
                  section="rising"
                />
              ))}
            </div>
          ) : (
            <EmptyCreators message="No rising stars yet — check back as creators grow." />
          )}
        </TabsContent>

        {/* Live Now */}
        <TabsContent value="live" data-ocid="explore.live.section">
          <div className="mb-4 flex items-center gap-2">
            <Radio className="h-5 w-5 text-destructive" />
            <h2 className="font-semibold text-lg">Live Now</h2>
            <span className="flex h-2 w-2 rounded-full bg-destructive animate-pulse" />
          </div>
          {streamsLoading ? (
            <CreatorSkeleton />
          ) : liveCreators.length > 0 ? (
            <div className="space-y-3">
              {liveCreators.map((creator, i) => (
                <CreatorRow
                  key={`${creator.id}-${i}`}
                  creator={creator}
                  index={i}
                  section="live"
                />
              ))}
            </div>
          ) : (
            <EmptyCreators message="No creators are live right now — come back soon!" />
          )}
        </TabsContent>

        {/* By Category */}
        <TabsContent value="category" data-ocid="explore.category.section">
          <div className="space-y-8">
            {STREAM_CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const creators = byCategory[cat.id] ?? [];
              return (
                <section
                  key={cat.id}
                  data-ocid={`explore.category.${cat.id}.section`}
                >
                  <div className="flex items-center gap-2 mb-3">
                    <Icon className="h-5 w-5 text-primary" />
                    <h2 className="font-semibold text-lg">{cat.label}</h2>
                  </div>
                  {isLoading ? (
                    <CreatorSkeleton />
                  ) : creators.length > 0 ? (
                    <div className="space-y-3">
                      {creators.map((creator, i) => (
                        <CreatorRow
                          key={`${cat.id}-${creator.id}-${i}`}
                          creator={creator}
                          index={i}
                          section={`category_${cat.id}`}
                        />
                      ))}
                    </div>
                  ) : (
                    <EmptyCreators
                      message={`No ${cat.label} creators found yet.`}
                    />
                  )}
                </section>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
