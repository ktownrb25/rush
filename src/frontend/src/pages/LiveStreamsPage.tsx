import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useNavigate } from "@tanstack/react-router";
import {
  Filter,
  Gamepad2,
  Globe,
  MessageCircle,
  Music,
  Radio,
  Search,
  Sparkles,
  TrendingUp,
  Users,
  Users as UsersIcon,
  Zap,
} from "lucide-react";
import { useMemo, useState } from "react";
import { StreamCategory } from "../backend";
import LiveStreamCard from "../components/LiveStreamCard";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useGet4KLiveStreams,
  useGetGameCategories,
  useGetLiveStreamsByCategory,
  useGetRisingNewStreamers,
  useGetUltraLowLatencyStreams,
} from "../hooks/useQueries";

type SortOption = "viewers" | "newest" | "trending";
type LanguageFilter =
  | "all"
  | "english"
  | "spanish"
  | "french"
  | "german"
  | "portuguese"
  | "japanese"
  | "korean"
  | "chinese";

export default function LiveStreamsPage() {
  const navigate = useNavigate();
  const { identity } = useInternetIdentity();
  const [activeCategory, setActiveCategory] = useState<StreamCategory>(
    StreamCategory.gaming,
  );
  const [filter4K, setFilter4K] = useState(false);
  const [filterULL, setFilterULL] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("viewers");
  const [languageFilter, setLanguageFilter] = useState<LanguageFilter>("all");
  const [selectedGameCategory, setSelectedGameCategory] = useState<
    string | null
  >(null);

  const { data: gamingStreams, isLoading: gamingLoading } =
    useGetLiveStreamsByCategory(StreamCategory.gaming);
  const { data: irlStreams, isLoading: irlLoading } =
    useGetLiveStreamsByCategory(StreamCategory.irl);
  const { data: djStreams, isLoading: djLoading } = useGetLiveStreamsByCategory(
    StreamCategory.dj,
  );
  const { data: chatStreams, isLoading: chatLoading } =
    useGetLiveStreamsByCategory(StreamCategory.justChatting);
  const { data: risingStreamers, isLoading: risingLoading } =
    useGetRisingNewStreamers();
  const { data: streams4K } = useGet4KLiveStreams();
  const { data: streamsULL } = useGetUltraLowLatencyStreams();
  const { data: gameCategories } = useGetGameCategories();

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "gaming":
        return <Gamepad2 className="h-5 w-5" />;
      case "irl":
        return <UsersIcon className="h-5 w-5" />;
      case "dj":
        return <Music className="h-5 w-5" />;
      case "justChatting":
        return <MessageCircle className="h-5 w-5" />;
      default:
        return <Radio className="h-5 w-5" />;
    }
  };

  const filterAndSortStreams = (streams: any[] | undefined) => {
    if (!streams) return [];
    let filtered = [...streams];

    // Apply quality filters
    if (filter4K) {
      filtered = filtered.filter((s) => s.is4K);
    }
    if (filterULL) {
      filtered = filtered.filter((s) => s.isUltraLowLatency);
    }

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (s) =>
          s.title.toLowerCase().includes(query) ||
          s.streamer.toString().toLowerCase().includes(query),
      );
    }

    // Apply game category filter (only for gaming streams)
    if (selectedGameCategory && activeCategory === StreamCategory.gaming) {
      // In a real implementation, streams would have a gameCategory field
      // For now, we'll keep all streams when a category is selected
      // This would be filtered based on stream.gameCategory === selectedGameCategory
    }

    // Apply sorting
    switch (sortBy) {
      case "viewers":
        filtered.sort((a, b) => Number(b.viewerCount) - Number(a.viewerCount));
        break;
      case "newest":
        filtered.sort((a, b) => Number(b.startTime) - Number(a.startTime));
        break;
      case "trending":
        filtered.sort(
          (a, b) => Number(b.engagementScore) - Number(a.engagementScore),
        );
        break;
    }

    return filtered;
  };

  const getFilteredStreams = () => {
    switch (activeCategory) {
      case StreamCategory.gaming:
        return filterAndSortStreams(gamingStreams);
      case StreamCategory.irl:
        return filterAndSortStreams(irlStreams);
      case StreamCategory.dj:
        return filterAndSortStreams(djStreams);
      case StreamCategory.justChatting:
        return filterAndSortStreams(chatStreams);
      default:
        return [];
    }
  };

  const isLoading = () => {
    switch (activeCategory) {
      case StreamCategory.gaming:
        return gamingLoading;
      case StreamCategory.irl:
        return irlLoading;
      case StreamCategory.dj:
        return djLoading;
      case StreamCategory.justChatting:
        return chatLoading;
      default:
        return false;
    }
  };

  const filteredStreams = getFilteredStreams();
  const total4K = streams4K?.length || 0;
  const totalULL = streamsULL?.length || 0;

  const gameCategoryIcons: Record<string, string> = {
    "Action/Adventure":
      "/assets/generated/action-adventure-icon-transparent.dim_64x64.png",
    "Battle Royale":
      "/assets/generated/battle-royale-icon-transparent.dim_64x64.png",
    Fighting: "/assets/generated/fighting-icon-transparent.dim_64x64.png",
    RPG: "/assets/generated/rpg-icon-transparent.dim_64x64.png",
    Strategy: "/assets/generated/strategy-icon-transparent.dim_64x64.png",
    Sports: "/assets/generated/sports-icon-transparent.dim_64x64.png",
    Horror: "/assets/generated/horror-icon-transparent.dim_64x64.png",
    "Indie/Small Games":
      "/assets/generated/indie-icon-transparent.dim_64x64.png",
    Mobile: "/assets/generated/mobile-icon-transparent.dim_64x64.png",
    "New Releases":
      "/assets/generated/new-releases-icon-transparent.dim_64x64.png",
  };

  return (
    <div className="container py-8">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <Radio className="h-8 w-8 text-destructive" />
          <h1 className="text-4xl font-bold">Live Streams</h1>
          <Badge variant="destructive" className="gap-1">
            <Zap className="h-3 w-3" />
            Ultra Low Latency
          </Badge>
        </div>
        {identity && (
          <Button
            onClick={() => navigate({ to: "/start-stream" })}
            className="gap-2"
          >
            <Radio className="h-4 w-4" />
            Start Streaming
          </Button>
        )}
      </div>

      {/* Search and Filters */}
      <div className="grid gap-4 mb-8">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search streams by title, streamer, or game..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex gap-2">
            <Select
              value={sortBy}
              onValueChange={(value) => setSortBy(value as SortOption)}
            >
              <SelectTrigger className="w-[180px]">
                <img
                  src="/assets/generated/sort-icon-transparent.dim_32x32.png"
                  alt="Sort"
                  className="h-4 w-4 mr-2"
                />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="viewers">
                  <div className="flex items-center gap-2">
                    <img
                      src="/assets/generated/popularity-icon-transparent.dim_32x32.png"
                      alt="Popularity"
                      className="h-4 w-4"
                    />
                    Most Viewers
                  </div>
                </SelectItem>
                <SelectItem value="newest">Newest</SelectItem>
                <SelectItem value="trending">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4" />
                    Trending
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <Button
            variant={filter4K ? "default" : "outline"}
            size="sm"
            onClick={() => setFilter4K(!filter4K)}
            className="gap-1"
          >
            <img
              src="/assets/generated/4k-badge-icon-transparent.dim_48x48.png"
              alt="4K"
              className="h-3 w-3"
            />
            4K ({total4K})
          </Button>
          <Button
            variant={filterULL ? "default" : "outline"}
            size="sm"
            onClick={() => setFilterULL(!filterULL)}
            className="gap-1"
          >
            <Zap className="h-3 w-3" />
            ULL ({totalULL})
          </Button>
          <Separator orientation="vertical" className="h-6" />
          <Select
            value={languageFilter}
            onValueChange={(value) =>
              setLanguageFilter(value as LanguageFilter)
            }
          >
            <SelectTrigger className="w-[150px] h-8">
              <Globe className="h-3 w-3 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Languages</SelectItem>
              <SelectItem value="english">English</SelectItem>
              <SelectItem value="spanish">Spanish</SelectItem>
              <SelectItem value="french">French</SelectItem>
              <SelectItem value="german">German</SelectItem>
              <SelectItem value="portuguese">Portuguese</SelectItem>
              <SelectItem value="japanese">Japanese</SelectItem>
              <SelectItem value="korean">Korean</SelectItem>
              <SelectItem value="chinese">Chinese</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {risingStreamers && risingStreamers.length > 0 && (
        <section className="mb-12">
          <div className="flex items-center gap-2 mb-6">
            <Sparkles className="h-6 w-6 text-accent" />
            <h2 className="text-2xl font-bold">Rising New Streamers</h2>
            <Badge variant="secondary">Promoted</Badge>
          </div>
          {risingLoading ? (
            <div className="text-center py-8 text-muted-foreground">
              Loading rising streamers...
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-4">
              {risingStreamers.map((stream) => (
                <LiveStreamCard key={stream.id} stream={stream} />
              ))}
            </div>
          )}
          <p className="text-sm text-muted-foreground">
            First 3 streams from new streamers are automatically promoted. 4K
            capable streamers get additional visibility!
          </p>
        </section>
      )}

      <div className="flex gap-6">
        {/* Gaming Category Sidebar - Only show for gaming category */}
        {activeCategory === StreamCategory.gaming &&
          gameCategories &&
          gameCategories.length > 0 && (
            <aside className="hidden lg:block w-64 flex-shrink-0">
              <Card className="p-4">
                <h3 className="font-semibold mb-4 flex items-center gap-2">
                  <Gamepad2 className="h-5 w-5" />
                  Game Categories
                </h3>
                <ScrollArea className="h-[600px] pr-4">
                  <div className="space-y-2">
                    <Button
                      variant={
                        selectedGameCategory === null ? "default" : "ghost"
                      }
                      className="w-full justify-start"
                      onClick={() => setSelectedGameCategory(null)}
                    >
                      All Games
                    </Button>
                    {gameCategories.map((category) => (
                      <Button
                        key={category.id}
                        variant={
                          selectedGameCategory === category.id
                            ? "default"
                            : "ghost"
                        }
                        className="w-full justify-start gap-2"
                        onClick={() => setSelectedGameCategory(category.id)}
                      >
                        {gameCategoryIcons[category.name] && (
                          <img
                            src={gameCategoryIcons[category.name]}
                            alt={category.name}
                            className="h-5 w-5"
                          />
                        )}
                        <span className="flex-1 text-left">
                          {category.name}
                        </span>
                        {category.isTrending && (
                          <TrendingUp className="h-3 w-3 text-destructive" />
                        )}
                        {category.isNewRelease && (
                          <Badge variant="secondary" className="text-xs">
                            New
                          </Badge>
                        )}
                      </Button>
                    ))}
                  </div>
                </ScrollArea>
              </Card>
            </aside>
          )}

        {/* Main Content */}
        <div className="flex-1">
          <Tabs
            value={activeCategory}
            onValueChange={(value) =>
              setActiveCategory(value as StreamCategory)
            }
            className="w-full"
          >
            <TabsList className="grid w-full grid-cols-4 mb-8">
              <TabsTrigger value={StreamCategory.gaming} className="gap-2">
                {getCategoryIcon("gaming")}
                <span className="hidden sm:inline">Gaming</span>
              </TabsTrigger>
              <TabsTrigger value={StreamCategory.irl} className="gap-2">
                {getCategoryIcon("irl")}
                <span className="hidden sm:inline">IRL</span>
              </TabsTrigger>
              <TabsTrigger value={StreamCategory.dj} className="gap-2">
                {getCategoryIcon("dj")}
                <span className="hidden sm:inline">DJ</span>
              </TabsTrigger>
              <TabsTrigger
                value={StreamCategory.justChatting}
                className="gap-2"
              >
                {getCategoryIcon("justChatting")}
                <span className="hidden sm:inline">Just Chatting</span>
              </TabsTrigger>
            </TabsList>

            {/* Mobile Game Categories - Show as horizontal scroll */}
            {activeCategory === StreamCategory.gaming &&
              gameCategories &&
              gameCategories.length > 0 && (
                <div className="lg:hidden mb-6">
                  <ScrollArea className="w-full whitespace-nowrap">
                    <div className="flex gap-2 pb-4">
                      <Button
                        variant={
                          selectedGameCategory === null ? "default" : "outline"
                        }
                        size="sm"
                        onClick={() => setSelectedGameCategory(null)}
                      >
                        All Games
                      </Button>
                      {gameCategories.map((category) => (
                        <Button
                          key={category.id}
                          variant={
                            selectedGameCategory === category.id
                              ? "default"
                              : "outline"
                          }
                          size="sm"
                          className="gap-2"
                          onClick={() => setSelectedGameCategory(category.id)}
                        >
                          {gameCategoryIcons[category.name] && (
                            <img
                              src={gameCategoryIcons[category.name]}
                              alt={category.name}
                              className="h-4 w-4"
                            />
                          )}
                          {category.name}
                          {category.isTrending && (
                            <TrendingUp className="h-3 w-3" />
                          )}
                        </Button>
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              )}

            <TabsContent value={StreamCategory.gaming}>
              {isLoading() ? (
                <div className="text-center py-12 text-muted-foreground">
                  Loading gaming streams...
                </div>
              ) : filteredStreams.length > 0 ? (
                <>
                  <div className="flex items-center justify-between mb-4">
                    <p className="text-sm text-muted-foreground">
                      {filteredStreams.length} stream
                      {filteredStreams.length !== 1 ? "s" : ""} found
                    </p>
                  </div>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredStreams.map((stream) => (
                      <LiveStreamCard key={stream.id} stream={stream} />
                    ))}
                  </div>
                </>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  {searchQuery || filter4K || filterULL || selectedGameCategory
                    ? "No streams match your filters"
                    : "No gaming streams live right now"}
                </div>
              )}
            </TabsContent>

            <TabsContent value={StreamCategory.irl}>
              {isLoading() ? (
                <div className="text-center py-12 text-muted-foreground">
                  Loading IRL streams...
                </div>
              ) : filteredStreams.length > 0 ? (
                <>
                  <div className="flex items-center justify-between mb-4">
                    <p className="text-sm text-muted-foreground">
                      {filteredStreams.length} stream
                      {filteredStreams.length !== 1 ? "s" : ""} found
                    </p>
                  </div>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredStreams.map((stream) => (
                      <LiveStreamCard key={stream.id} stream={stream} />
                    ))}
                  </div>
                </>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  {searchQuery || filter4K || filterULL
                    ? "No streams match your filters"
                    : "No IRL streams live right now"}
                </div>
              )}
            </TabsContent>

            <TabsContent value={StreamCategory.dj}>
              {isLoading() ? (
                <div className="text-center py-12 text-muted-foreground">
                  Loading DJ streams...
                </div>
              ) : filteredStreams.length > 0 ? (
                <>
                  <div className="flex items-center justify-between mb-4">
                    <p className="text-sm text-muted-foreground">
                      {filteredStreams.length} stream
                      {filteredStreams.length !== 1 ? "s" : ""} found
                    </p>
                  </div>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredStreams.map((stream) => (
                      <LiveStreamCard key={stream.id} stream={stream} />
                    ))}
                  </div>
                </>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  {searchQuery || filter4K || filterULL
                    ? "No streams match your filters"
                    : "No DJ streams live right now"}
                </div>
              )}
            </TabsContent>

            <TabsContent value={StreamCategory.justChatting}>
              {isLoading() ? (
                <div className="text-center py-12 text-muted-foreground">
                  Loading Just Chatting streams...
                </div>
              ) : filteredStreams.length > 0 ? (
                <>
                  <div className="flex items-center justify-between mb-4">
                    <p className="text-sm text-muted-foreground">
                      {filteredStreams.length} stream
                      {filteredStreams.length !== 1 ? "s" : ""} found
                    </p>
                  </div>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredStreams.map((stream) => (
                      <LiveStreamCard key={stream.id} stream={stream} />
                    ))}
                  </div>
                </>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  {searchQuery || filter4K || filterULL
                    ? "No streams match your filters"
                    : "No Just Chatting streams live right now"}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
