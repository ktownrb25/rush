import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useNavigate } from "@tanstack/react-router";
import {
  Eye,
  FileVideo,
  Radio,
  Sparkles,
  TrendingUp,
  Video,
  Zap,
} from "lucide-react";
import { useMemo } from "react";
import {
  isLongVideo,
  isShortVideo,
  useGetAllVideos,
  useGetNewsfeed,
  useGetRecommendedStreams,
  useGetRecommendedVideos,
} from "../hooks/useQueries";

// ── Types ─────────────────────────────────────────────────────────────────────

type ContentKind = "LIVE" | "VIDEO" | "SHORT" | "POST";

interface FeedItem {
  id: string;
  title: string;
  creator: string;
  viewCount: number;
  likeCount: number;
  engagementScore: number;
  thumbnailGradient: string;
  kind: ContentKind;
  isLive?: boolean;
  score: number;
}

// ── AI Scoring Algorithm ───────────────────────────────────────────────────────

function aiScore(
  viewCount: number,
  engagementScore: number,
  likeCount: number,
): number {
  return viewCount * 1.2 + engagementScore * 2 + likeCount * 1.5;
}

// ── Gradient pool for thumbnails ──────────────────────────────────────────────

const GRADIENTS = [
  "from-primary/80 to-secondary/60",
  "from-secondary/80 to-accent/60",
  "from-accent/80 to-primary/60",
  "from-primary/60 to-destructive/40",
  "from-secondary/60 to-primary/40",
  "from-destructive/60 to-accent/60",
];

function gradientFor(id: string): string {
  const idx = id.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0);
  return GRADIENTS[idx % GRADIENTS.length];
}

// ── Badge color map ────────────────────────────────────────────────────────────

function kindBadgeClass(kind: ContentKind): string {
  switch (kind) {
    case "LIVE":
      return "bg-destructive text-destructive-foreground";
    case "VIDEO":
      return "bg-secondary text-secondary-foreground";
    case "SHORT":
      return "bg-primary text-primary-foreground";
    case "POST":
      return "bg-muted text-muted-foreground";
  }
}

function kindIcon(kind: ContentKind) {
  switch (kind) {
    case "LIVE":
      return <Radio className="h-3 w-3" />;
    case "VIDEO":
      return <FileVideo className="h-3 w-3" />;
    case "SHORT":
      return <Video className="h-3 w-3" />;
    case "POST":
      return <TrendingUp className="h-3 w-3" />;
  }
}

// ── Content Card ──────────────────────────────────────────────────────────────

function ContentCard({ item, index }: { item: FeedItem; index: number }) {
  const navigate = useNavigate();

  function handleClick() {
    if (item.kind === "LIVE") navigate({ to: "/live" });
    else if (item.kind === "SHORT") navigate({ to: "/shorts" });
    else if (item.kind === "VIDEO") navigate({ to: "/videos" });
    else navigate({ to: "/newsfeed" });
  }

  return (
    <Card
      data-ocid={`discover.item.${index + 1}`}
      onClick={handleClick}
      className="overflow-hidden cursor-pointer transition-all duration-200 hover:shadow-lg hover:scale-[1.02] group"
    >
      {/* Thumbnail */}
      <div
        className={`relative w-full aspect-video bg-gradient-to-br ${gradientFor(item.id)} flex items-center justify-center`}
      >
        <div className="absolute inset-0 flex items-center justify-center opacity-20 group-hover:opacity-30 transition-opacity">
          {kindIcon(item.kind)}
        </div>
        {item.isLive && (
          <span className="absolute top-2 left-2 flex items-center gap-1 bg-destructive text-destructive-foreground text-xs font-bold px-2 py-0.5 rounded">
            <span className="h-1.5 w-1.5 rounded-full bg-destructive-foreground animate-pulse inline-block" />
            LIVE
          </span>
        )}
        <span
          className={`absolute top-2 right-2 flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded ${kindBadgeClass(item.kind)}`}
        >
          {kindIcon(item.kind)}
          {item.kind}
        </span>
      </div>

      {/* Info */}
      <div className="p-3">
        <p className="font-semibold text-sm leading-tight line-clamp-2 mb-1">
          {item.title}
        </p>
        <p className="text-xs text-muted-foreground truncate">{item.creator}</p>
        <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
          <Eye className="h-3 w-3" />
          <span>{item.viewCount.toLocaleString()}</span>
        </div>
      </div>
    </Card>
  );
}

// ── Skeleton grid ─────────────────────────────────────────────────────────────

const SKEL_KEYS = ["a", "b", "c", "d", "e", "f"];

function ContentSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {SKEL_KEYS.map((k) => (
        <Card key={k} className="overflow-hidden">
          <Skeleton className="w-full aspect-video" />
          <div className="p-3 space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </Card>
      ))}
    </div>
  );
}

// ── AI Match Section ──────────────────────────────────────────────────────────

function AiMatchSection({ items }: { items: FeedItem[] }) {
  const navigate = useNavigate();
  const top3 = items.slice(0, 3);

  if (top3.length === 0) return null;

  return (
    <section
      className="mb-8 rounded-xl border border-primary/30 bg-primary/5 p-4"
      data-ocid="discover.ai_match.section"
    >
      <div className="flex items-center gap-2 mb-4">
        <Sparkles className="h-5 w-5 text-primary" />
        <h2 className="font-bold text-lg">AI Match</h2>
        <Badge
          variant="outline"
          className="border-primary/50 text-primary text-xs gap-1"
        >
          <Zap className="h-3 w-3" />
          Powered by AI
        </Badge>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {top3.map((item, i) => (
          <div
            key={item.id}
            className="relative"
            data-ocid={`discover.ai_match.item.${i + 1}`}
          >
            <Card
              onClick={() => {
                if (item.kind === "LIVE") navigate({ to: "/live" });
                else if (item.kind === "SHORT") navigate({ to: "/shorts" });
                else if (item.kind === "VIDEO") navigate({ to: "/videos" });
                else navigate({ to: "/newsfeed" });
              }}
              className="overflow-hidden cursor-pointer hover:shadow-md transition-all duration-200 hover:scale-[1.02]"
            >
              <div
                className={`relative w-full aspect-video bg-gradient-to-br ${gradientFor(item.id)} flex items-center justify-center`}
              >
                {item.isLive && (
                  <span className="absolute top-2 left-2 flex items-center gap-1 bg-destructive text-destructive-foreground text-xs font-bold px-2 py-0.5 rounded">
                    <span className="h-1.5 w-1.5 rounded-full bg-destructive-foreground animate-pulse inline-block" />
                    LIVE
                  </span>
                )}
                <span
                  className={`absolute top-2 right-2 flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded ${kindBadgeClass(item.kind)}`}
                >
                  {kindIcon(item.kind)}
                  {item.kind}
                </span>
              </div>
              <div className="p-3">
                <div className="flex items-center gap-1 mb-1">
                  <Sparkles className="h-3 w-3 text-primary" />
                  <span className="text-xs text-primary font-medium">
                    ✨ Matched for you
                  </span>
                </div>
                <p className="font-semibold text-sm line-clamp-1">
                  {item.title}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  {item.creator}
                </p>
              </div>
            </Card>
          </div>
        ))}
      </div>
    </section>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function DiscoverPage() {
  const { data: allVideos, isLoading: videosLoading } = useGetAllVideos();
  const { data: recommendedVideos, isLoading: recsLoading } =
    useGetRecommendedVideos();
  const { data: liveStreams, isLoading: streamsLoading } =
    useGetRecommendedStreams();
  const { data: newsfeed, isLoading: feedLoading } = useGetNewsfeed();

  const isLoading =
    videosLoading || recsLoading || streamsLoading || feedLoading;

  // Build unified feed items
  const { forYou, liveItems, videoItems, shortItems, postItems } =
    useMemo(() => {
      const liveItems: FeedItem[] = (liveStreams ?? []).map((s) => ({
        id: s.id,
        title: s.title,
        creator: `${s.streamer.toString().slice(0, 12)}…`,
        viewCount: Number(s.viewerCount),
        likeCount: 0,
        engagementScore: Number(s.engagementScore),
        thumbnailGradient: gradientFor(s.id),
        kind: "LIVE" as ContentKind,
        isLive: s.isLive,
        score: aiScore(Number(s.viewerCount), Number(s.engagementScore), 0),
      }));

      const videos = recommendedVideos ?? allVideos ?? [];
      const longItems: FeedItem[] = videos
        .filter((v) => isLongVideo(v.videoType))
        .map((v) => ({
          id: v.id,
          title: v.title,
          creator: `${v.uploader.toString().slice(0, 12)}…`,
          viewCount: Number(v.viewCount),
          likeCount: Number(v.likeCount),
          engagementScore: Number(v.engagementScore),
          thumbnailGradient: gradientFor(v.id),
          kind: "VIDEO" as ContentKind,
          score: aiScore(
            Number(v.viewCount),
            Number(v.engagementScore),
            Number(v.likeCount),
          ),
        }));

      const shortItems: FeedItem[] = videos
        .filter((v) => isShortVideo(v.videoType))
        .map((v) => ({
          id: v.id,
          title: v.title,
          creator: `${v.uploader.toString().slice(0, 12)}…`,
          viewCount: Number(v.viewCount),
          likeCount: Number(v.likeCount),
          engagementScore: Number(v.engagementScore),
          thumbnailGradient: gradientFor(v.id),
          kind: "SHORT" as ContentKind,
          score: aiScore(
            Number(v.viewCount),
            Number(v.engagementScore),
            Number(v.likeCount),
          ),
        }));

      const postItems: FeedItem[] = (newsfeed ?? []).map((p) => ({
        id: p.id,
        title: p.content.length > 80 ? `${p.content.slice(0, 80)}…` : p.content,
        creator: `${p.author.toString().slice(0, 12)}…`,
        viewCount: Number(p.likeCount) * 3,
        likeCount: Number(p.likeCount),
        engagementScore: Number(p.commentCount) * 2,
        thumbnailGradient: gradientFor(p.id),
        kind: "POST" as ContentKind,
        score: aiScore(
          Number(p.likeCount) * 3,
          Number(p.commentCount) * 2,
          Number(p.likeCount),
        ),
      }));

      // For You: interleave all types sorted by AI score
      const forYou = [
        ...liveItems,
        ...longItems,
        ...shortItems,
        ...postItems,
      ].sort((a, b) => b.score - a.score);

      return {
        forYou,
        liveItems,
        videoItems: longItems,
        shortItems,
        postItems,
      };
    }, [liveStreams, allVideos, recommendedVideos, newsfeed]);

  return (
    <div className="container py-8" data-ocid="discover.page">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <Sparkles className="h-8 w-8 text-primary" />
          <h1 className="text-4xl font-bold">Discover</h1>
        </div>
        <p className="text-muted-foreground">
          Your personalized For You feed — powered by AI
        </p>
      </div>

      {/* AI Match Section */}
      {!isLoading && forYou.length > 0 && <AiMatchSection items={forYou} />}

      {/* Tab Bar */}
      <Tabs defaultValue="for-you" data-ocid="discover.tabs">
        <TabsList
          className="flex w-full overflow-x-auto mb-6"
          data-ocid="discover.tab_bar"
        >
          <TabsTrigger
            value="for-you"
            className="flex-1 gap-1.5"
            data-ocid="discover.for_you.tab"
          >
            <Sparkles className="h-4 w-4" />
            <span>For You</span>
          </TabsTrigger>
          <TabsTrigger
            value="live"
            className="flex-1 gap-1.5"
            data-ocid="discover.live.tab"
          >
            <Radio className="h-4 w-4" />
            <span>Live Now</span>
          </TabsTrigger>
          <TabsTrigger
            value="videos"
            className="flex-1 gap-1.5"
            data-ocid="discover.videos.tab"
          >
            <FileVideo className="h-4 w-4" />
            <span>Videos</span>
          </TabsTrigger>
          <TabsTrigger
            value="shorts"
            className="flex-1 gap-1.5"
            data-ocid="discover.shorts.tab"
          >
            <Video className="h-4 w-4" />
            <span>Shorts</span>
          </TabsTrigger>
          <TabsTrigger
            value="posts"
            className="flex-1 gap-1.5"
            data-ocid="discover.posts.tab"
          >
            <TrendingUp className="h-4 w-4" />
            <span>Posts</span>
          </TabsTrigger>
        </TabsList>

        {/* For You Tab */}
        <TabsContent value="for-you" data-ocid="discover.for_you.section">
          {isLoading ? (
            <ContentSkeleton />
          ) : forYou.length > 0 ? (
            <div
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
              data-ocid="discover.for_you.list"
            >
              {forYou.map((item, i) => (
                <ContentCard key={item.id} item={item} index={i} />
              ))}
            </div>
          ) : (
            <div
              className="text-center py-16 text-muted-foreground"
              data-ocid="discover.for_you.empty_state"
            >
              <Sparkles className="h-12 w-12 mx-auto mb-4 opacity-30" />
              <p className="text-lg font-medium mb-1">Nothing here yet</p>
              <p className="text-sm">
                Content will appear here as creators go live and upload videos.
              </p>
            </div>
          )}
        </TabsContent>

        {/* Live Now Tab */}
        <TabsContent value="live" data-ocid="discover.live.section">
          {streamsLoading ? (
            <ContentSkeleton />
          ) : liveItems.length > 0 ? (
            <div
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
              data-ocid="discover.live.list"
            >
              {liveItems.map((item, i) => (
                <ContentCard key={item.id} item={item} index={i} />
              ))}
            </div>
          ) : (
            <div
              className="text-center py-16 text-muted-foreground"
              data-ocid="discover.live.empty_state"
            >
              <Radio className="h-12 w-12 mx-auto mb-4 opacity-30" />
              <p className="text-lg font-medium mb-1">
                No live streams right now
              </p>
              <p className="text-sm">
                Check back soon — creators go live every day.
              </p>
            </div>
          )}
        </TabsContent>

        {/* Videos Tab */}
        <TabsContent value="videos" data-ocid="discover.videos.section">
          {videosLoading || recsLoading ? (
            <ContentSkeleton />
          ) : videoItems.length > 0 ? (
            <div
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
              data-ocid="discover.videos.list"
            >
              {videoItems.map((item, i) => (
                <ContentCard key={item.id} item={item} index={i} />
              ))}
            </div>
          ) : (
            <div
              className="text-center py-16 text-muted-foreground"
              data-ocid="discover.videos.empty_state"
            >
              <FileVideo className="h-12 w-12 mx-auto mb-4 opacity-30" />
              <p className="text-lg font-medium mb-1">No long videos yet</p>
              <p className="text-sm">Creators will upload videos here soon.</p>
            </div>
          )}
        </TabsContent>

        {/* Shorts Tab */}
        <TabsContent value="shorts" data-ocid="discover.shorts.section">
          {videosLoading || recsLoading ? (
            <ContentSkeleton />
          ) : shortItems.length > 0 ? (
            <div
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
              data-ocid="discover.shorts.list"
            >
              {shortItems.map((item, i) => (
                <ContentCard key={item.id} item={item} index={i} />
              ))}
            </div>
          ) : (
            <div
              className="text-center py-16 text-muted-foreground"
              data-ocid="discover.shorts.empty_state"
            >
              <Video className="h-12 w-12 mx-auto mb-4 opacity-30" />
              <p className="text-lg font-medium mb-1">No short videos yet</p>
              <p className="text-sm">
                Short-form clips will appear here once uploaded.
              </p>
            </div>
          )}
        </TabsContent>

        {/* Posts Tab */}
        <TabsContent value="posts" data-ocid="discover.posts.section">
          {feedLoading ? (
            <ContentSkeleton />
          ) : postItems.length > 0 ? (
            <div
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
              data-ocid="discover.posts.list"
            >
              {postItems.map((item, i) => (
                <ContentCard key={item.id} item={item} index={i} />
              ))}
            </div>
          ) : (
            <div
              className="text-center py-16 text-muted-foreground"
              data-ocid="discover.posts.empty_state"
            >
              <TrendingUp className="h-12 w-12 mx-auto mb-4 opacity-30" />
              <p className="text-lg font-medium mb-1">No posts yet</p>
              <p className="text-sm">
                Social posts from the community will appear here.
              </p>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
