import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BarChart3,
  Clock,
  DollarSign,
  Eye,
  MessageSquare,
  ThumbsUp,
  TrendingUp,
  Users,
} from "lucide-react";
import { Variant_active_completed_failed } from "../backend";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useGetAllVideos,
  useGetCallerUserProfile,
  useGetCreatorSubscribers,
  useGetEarningsDashboard,
  useGetRtmpConnectionLogs,
} from "../hooks/useQueries";

export default function AnalyticsDashboardPage() {
  const { identity } = useInternetIdentity();
  const { data: profile } = useGetCallerUserProfile();
  const { data: earnings } = useGetEarningsDashboard();
  const { data: subscribers } = useGetCreatorSubscribers(
    identity?.getPrincipal(),
  );
  const { data: allVideos } = useGetAllVideos();
  const { data: rtmpLogs } = useGetRtmpConnectionLogs();

  if (!identity) {
    return (
      <div className="container py-8 text-center">
        <BarChart3 className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold mb-2">Login Required</h2>
        <p className="text-muted-foreground">
          Please login to access analytics
        </p>
      </div>
    );
  }

  const myVideos =
    allVideos?.filter(
      (v) => v.uploader.toString() === identity.getPrincipal().toString(),
    ) || [];
  const totalViews = myVideos.reduce((sum, v) => sum + Number(v.viewCount), 0);
  const totalLikes = myVideos.reduce((sum, v) => sum + Number(v.likeCount), 0);
  const totalComments = myVideos.reduce(
    (sum, v) => sum + Number(v.commentCount),
    0,
  );
  const avgEngagement =
    myVideos.length > 0 ? (totalLikes + totalComments) / myVideos.length : 0;

  const activeStreams =
    rtmpLogs?.filter(
      (log) => log.status === Variant_active_completed_failed.active,
    ).length || 0;
  const totalStreamViews =
    rtmpLogs?.reduce((sum, log) => sum + Number(log.viewerCount), 0) || 0;

  const formatCurrency = (amount: bigint) => {
    return `$${(Number(amount) / 100).toFixed(2)}`;
  };

  return (
    <div className="container py-8">
      <div className="flex items-center gap-3 mb-8">
        <img
          src="/assets/generated/analytics-dashboard-icon-transparent.dim_64x64.png"
          alt="Analytics"
          className="h-10 w-10"
        />
        <div>
          <h1 className="text-4xl font-bold">Analytics Dashboard</h1>
          <p className="text-muted-foreground">
            Real-time performance metrics and insights
          </p>
        </div>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Views</CardTitle>
            <Eye className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {totalViews.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">Across all content</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Subscribers</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{subscribers?.length || 0}</div>
            <p className="text-xs text-muted-foreground">
              Active subscriptions
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Earnings
            </CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(earnings?.totalEarnings || BigInt(0))}
            </div>
            <p className="text-xs text-muted-foreground">98% revenue share</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Engagement Rate
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{avgEngagement.toFixed(1)}</div>
            <p className="text-xs text-muted-foreground">Avg per video</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="realtime" className="space-y-6">
        <TabsList>
          <TabsTrigger value="realtime">Real-Time</TabsTrigger>
          <TabsTrigger value="videos">Video Performance</TabsTrigger>
          <TabsTrigger value="streams">Stream Analytics</TabsTrigger>
          <TabsTrigger value="revenue">Revenue Breakdown</TabsTrigger>
        </TabsList>

        <TabsContent value="realtime" className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <img
                    src="/assets/generated/realtime-analytics-icon-transparent.dim_48x48.png"
                    alt="Real-time"
                    className="h-8 w-8"
                  />
                  <div>
                    <CardTitle>Live Metrics</CardTitle>
                    <CardDescription>
                      Current activity on your content
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-destructive/10 flex items-center justify-center">
                      <div className="h-3 w-3 rounded-full bg-destructive animate-pulse" />
                    </div>
                    <div>
                      <p className="font-semibold">Active Streams</p>
                      <p className="text-sm text-muted-foreground">
                        Currently live
                      </p>
                    </div>
                  </div>
                  <div className="text-2xl font-bold">{activeStreams}</div>
                </div>

                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <Eye className="h-10 w-10 text-primary" />
                    <div>
                      <p className="font-semibold">Live Viewers</p>
                      <p className="text-sm text-muted-foreground">
                        Watching now
                      </p>
                    </div>
                  </div>
                  <div className="text-2xl font-bold">{totalStreamViews}</div>
                </div>

                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <DollarSign className="h-10 w-10 text-green-500" />
                    <div>
                      <p className="font-semibold">Today's Earnings</p>
                      <p className="text-sm text-muted-foreground">Estimated</p>
                    </div>
                  </div>
                  <div className="text-2xl font-bold">$0.00</div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Engagement Overview</CardTitle>
                <CardDescription>
                  Interaction metrics across all content
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <ThumbsUp className="h-8 w-8 text-primary" />
                    <div>
                      <p className="font-semibold">Total Likes</p>
                      <p className="text-sm text-muted-foreground">All time</p>
                    </div>
                  </div>
                  <div className="text-2xl font-bold">
                    {totalLikes.toLocaleString()}
                  </div>
                </div>

                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <MessageSquare className="h-8 w-8 text-accent" />
                    <div>
                      <p className="font-semibold">Total Comments</p>
                      <p className="text-sm text-muted-foreground">All time</p>
                    </div>
                  </div>
                  <div className="text-2xl font-bold">
                    {totalComments.toLocaleString()}
                  </div>
                </div>

                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <Users className="h-8 w-8 text-purple-500" />
                    <div>
                      <p className="font-semibold">Followers</p>
                      <p className="text-sm text-muted-foreground">
                        Current count
                      </p>
                    </div>
                  </div>
                  <div className="text-2xl font-bold">
                    {Number(profile?.followers ?? 0).toLocaleString()}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="videos" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Video Performance</CardTitle>
              <CardDescription>
                Detailed metrics for your uploaded videos
              </CardDescription>
            </CardHeader>
            <CardContent>
              {myVideos.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Eye className="h-16 w-16 mx-auto mb-4 opacity-50" />
                  <p>No videos uploaded yet</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {myVideos.slice(0, 10).map((video) => (
                    <div
                      key={video.id}
                      className="flex items-center justify-between p-4 border rounded-lg"
                    >
                      <div className="flex-1">
                        <p className="font-semibold truncate">{video.title}</p>
                        <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Eye className="h-3 w-3" />
                            {Number(video.viewCount).toLocaleString()}
                          </span>
                          <span className="flex items-center gap-1">
                            <ThumbsUp className="h-3 w-3" />
                            {Number(video.likeCount).toLocaleString()}
                          </span>
                          <span className="flex items-center gap-1">
                            <MessageSquare className="h-3 w-3" />
                            {Number(video.commentCount).toLocaleString()}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {video.is4K && <Badge variant="secondary">4K</Badge>}
                        {video.hasAds && (
                          <Badge variant="default">Monetized</Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="streams" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Stream Analytics</CardTitle>
              <CardDescription>
                Performance data for your live streams
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!rtmpLogs || rtmpLogs.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Clock className="h-16 w-16 mx-auto mb-4 opacity-50" />
                  <p>No stream history yet</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {rtmpLogs.slice(0, 10).map((log) => (
                    <div
                      key={log.id}
                      className="flex items-center justify-between p-4 border rounded-lg"
                    >
                      <div className="flex-1">
                        <p className="font-semibold">
                          {log.streamTitle || "Untitled Stream"}
                        </p>
                        <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Eye className="h-3 w-3" />
                            {Number(log.viewerCount).toLocaleString()} viewers
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {new Date(
                              Number(log.startTime) / 1000000,
                            ).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {log.is4K && <Badge variant="secondary">4K</Badge>}
                        {log.isUltraLowLatency && (
                          <Badge variant="destructive">ULL</Badge>
                        )}
                        <Badge
                          variant={
                            log.status ===
                            Variant_active_completed_failed.active
                              ? "default"
                              : "secondary"
                          }
                        >
                          {log.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="revenue" className="space-y-6">
          <div className="grid md:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Subscription Revenue</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-primary mb-2">
                  {formatCurrency(earnings?.subscriptionRevenue || BigInt(0))}
                </div>
                <p className="text-sm text-muted-foreground">
                  {subscribers?.length || 0} subscribers × $3.91/mo
                </p>
                <p className="text-xs text-muted-foreground mt-2">
                  98% revenue share
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Ad Revenue</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-primary mb-2">
                  {formatCurrency(earnings?.adRevenue || BigInt(0))}
                </div>
                <p className="text-sm text-muted-foreground">
                  From ad placements
                </p>
                <p className="text-xs text-muted-foreground mt-2">
                  98% revenue share
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">View Payments</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-primary mb-2">
                  {formatCurrency(earnings?.viewPayments || BigInt(0))}
                </div>
                <p className="text-sm text-muted-foreground">
                  Based on {totalViews.toLocaleString()} views
                </p>
                <p className="text-xs text-muted-foreground mt-2">
                  98% revenue share
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
