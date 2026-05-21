import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Principal } from "@dfinity/principal";
import {
  AlertTriangle,
  BadgeCheck,
  Brain,
  Check,
  Copy,
  DollarSign,
  ExternalLink,
  Eye,
  Info,
  Lightbulb,
  Loader2,
  Plus,
  Radio,
  RefreshCw,
  Scissors,
  Sparkles,
  Trash2,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { StreamCategory, StreamSource } from "../backend";
import PayoutMethodsManager from "../components/PayoutMethodsManager";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useEndLiveStream,
  useGenerateRtmpStreamKey,
  useGenerateStreamAssistantData,
  useGetCallerUserProfile,
  useGetClipMods,
  useGetCreatorSubscribers,
  useGetEarningsDashboard,
  useGetRecommendedStreams,
  useGetRtmpServerUrl,
  useGetRtmpStreamKey,
  useGetStreamAssistantData,
  useRegisterRtmpStream,
  useUpdateAdOptInStatus,
  useUpdateClipMods,
  useUpdateRtmpLiveStatus,
} from "../hooks/useQueries";

export default function CreatorDashboardPage() {
  const { identity } = useInternetIdentity();
  const { data: profile } = useGetCallerUserProfile();
  const { data: earnings } = useGetEarningsDashboard();
  const { data: subscribers } = useGetCreatorSubscribers(
    identity?.getPrincipal(),
  );
  const {
    data: rtmpStreamKey,
    isError: rtmpKeyError,
    isLoading: rtmpKeyLoading,
  } = useGetRtmpStreamKey();
  const { data: rtmpServerUrl } = useGetRtmpServerUrl();
  const { data: liveStreams } = useGetRecommendedStreams();
  const updateAdOptIn = useUpdateAdOptInStatus();
  const generateStreamKey = useGenerateRtmpStreamKey();
  const registerRtmpStream = useRegisterRtmpStream();
  const endStream = useEndLiveStream();
  const updateRtmpLiveStatus = useUpdateRtmpLiveStatus();
  const generateAssistant = useGenerateStreamAssistantData();
  const updateRtmpMutateRef = useRef(updateRtmpLiveStatus.mutateAsync);
  updateRtmpMutateRef.current = updateRtmpLiveStatus.mutateAsync;
  const updateClipModsMutation = useUpdateClipMods();
  const callerPrincipal = identity?.getPrincipal();
  const { data: clipMods = [] } = useGetClipMods(callerPrincipal);
  const [newModInput, setNewModInput] = useState("");
  const [modInputError, setModInputError] = useState("");
  const [copiedServer, setCopiedServer] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedAiTitle, setCopiedAiTitle] = useState(false);
  const [raidTarget, setRaidTarget] = useState("");
  const [showRaidDialog, setShowRaidDialog] = useState(false);
  const [rtmpLiveDetected, setRtmpLiveDetected] = useState(false);
  const [rtmpStreamId, setRtmpStreamId] = useState<string | null>(null);
  const [isRegisteringRtmp, setIsRegisteringRtmp] = useState(false);
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // Store the stream key for keep-alive polling without triggering re-renders
  const rtmpActiveKeyRef = useRef<string | null>(null);

  const myActiveStream = liveStreams?.find(
    (stream) =>
      stream.isLive &&
      identity &&
      stream.streamer.toString() === identity.getPrincipal().toString(),
  );

  const hasActiveStream = !!myActiveStream;

  // Fetch AI assistant data for the active stream
  const activeStreamId = myActiveStream?.id ?? "";
  const { data: assistantData, isLoading: assistantLoading } =
    useGetStreamAssistantData(activeStreamId);

  // Poll every 10s to detect when OBS/Streamlabs connects and marks stream live
  useEffect(() => {
    // Only poll if we have a registered streamId and no active stream yet
    if (!rtmpStreamId || hasActiveStream) {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
      return;
    }
    if (pollingRef.current) return; // already polling
    setRtmpLiveDetected(false);
    const streamId = rtmpStreamId;
    pollingRef.current = setInterval(() => {
      const key = rtmpActiveKeyRef.current ?? "";
      updateRtmpMutateRef
        .current({ streamId, streamKey: key })
        .then((isLive) => {
          if (isLive) {
            setRtmpLiveDetected(true);
            if (pollingRef.current) clearInterval(pollingRef.current);
            pollingRef.current = null;
          }
        })
        .catch(() => {
          /* silent – polling errors should not disrupt the UI */
        });
    }, 10000);
    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
    };
  }, [rtmpStreamId, hasActiveStream]);

  if (!identity) {
    return (
      <div className="container py-8 text-center">
        <DollarSign className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold mb-2">Login Required</h2>
        <p className="text-muted-foreground">
          Please login to access your creator dashboard
        </p>
      </div>
    );
  }

  const handleAdOptInToggle = async (checked: boolean) => {
    try {
      await updateAdOptIn.mutateAsync(checked);
      toast.success(
        checked
          ? "Ads enabled on your content"
          : "Ads disabled on your content",
      );
    } catch (_error) {
      toast.error("Failed to update ad settings");
    }
  };

  const handleGenerateStreamKey = async () => {
    try {
      await generateStreamKey.mutateAsync();
      toast.success(
        "RTMP stream key generated! You can now copy it and use it in OBS or Streamlabs.",
      );
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Failed to generate stream key. Please try again.";
      toast.error(msg);
    }
  };

  const handleGoLiveRtmp = async () => {
    if (!identity || !rtmpStreamKey) return;
    setIsRegisteringRtmp(true);
    try {
      const streamId = `rtmp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const stream = {
        id: streamId,
        title: `${profile?.displayName || profile?.username || "Creator"}'s Stream`,
        category: StreamCategory.gaming,
        streamer: identity.getPrincipal(),
        startTime: BigInt(Date.now() * 1000000),
        viewerCount: BigInt(0),
        isLive: true,
        thumbnailUrl:
          "/assets/generated/live-indicator-icon-transparent.dim_32x32.png",
        chatMessages: [],
        engagementScore: BigInt(0),
        isPromoted: false,
        is4K: false,
        isUltraLowLatency: true,
        hasAds: profile?.adOptIn || false,
        source: StreamSource.rtmp,
        coHosts: [],
        streamUrl: "",
        rtmpUrl: "",
        lastHeartbeat: BigInt(Date.now() * 1000000),
      };
      await registerRtmpStream.mutateAsync(stream);
      // Store the stream key so keep-alive polling can send it to backend
      rtmpActiveKeyRef.current = rtmpStreamKey;
      setRtmpStreamId(streamId);
      // Send initial keep-alive so the backend marks us live immediately
      await updateRtmpLiveStatus
        .mutateAsync({ streamId, streamKey: rtmpStreamKey })
        .catch(() => {});
      toast.success(
        "RTMP stream registered! Start streaming in OBS/Streamlabs now.",
      );
    } catch (_error) {
      toast.error("Failed to register RTMP stream. Please try again.");
    } finally {
      setIsRegisteringRtmp(false);
    }
  };

  const handleCopyServer = async () => {
    if (!rtmpServerUrl) return;
    const text = rtmpServerUrl;
    if (
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === "function"
    ) {
      try {
        await navigator.clipboard.writeText(text);
        setCopiedServer(true);
        toast.success("Server URL copied to clipboard!");
        setTimeout(() => setCopiedServer(false), 2500);
        return;
      } catch {
        // fall through to execCommand fallback
      }
    }
    try {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.top = "-9999px";
      textarea.style.left = "-9999px";
      textarea.setAttribute("readonly", "");
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      const success = document.execCommand("copy");
      document.body.removeChild(textarea);
      if (success) {
        setCopiedServer(true);
        toast.success("Server URL copied to clipboard!");
        setTimeout(() => setCopiedServer(false), 2500);
      } else {
        toast.error(
          "Could not copy automatically. Please select the URL and copy manually.",
        );
      }
    } catch {
      toast.error(
        "Could not copy automatically. Please select the URL and copy manually.",
      );
    }
  };

  const handleCopyAiTitle = async () => {
    if (assistantData?.suggestedTitle) {
      await navigator.clipboard.writeText(assistantData.suggestedTitle);
      setCopiedAiTitle(true);
      toast.success("Title copied to clipboard");
      setTimeout(() => setCopiedAiTitle(false), 2000);
    }
  };

  const handleRefreshAssistant = async () => {
    if (!activeStreamId) return;
    try {
      await generateAssistant.mutateAsync(activeStreamId);
      toast.success("AI assistant refreshed");
    } catch {
      toast.error("Failed to refresh assistant data");
    }
  };

  const handleCopyKey = async () => {
    if (!rtmpStreamKey) return;
    const text = rtmpStreamKey;
    // Primary: Clipboard API
    if (
      navigator.clipboard &&
      typeof navigator.clipboard.writeText === "function"
    ) {
      try {
        await navigator.clipboard.writeText(text);
        setCopiedKey(true);
        toast.success("Stream key copied to clipboard!");
        setTimeout(() => setCopiedKey(false), 2500);
        return;
      } catch {
        // fall through to execCommand fallback
      }
    }
    // Fallback: document.execCommand('copy') via hidden textarea
    try {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.top = "-9999px";
      textarea.style.left = "-9999px";
      textarea.setAttribute("readonly", "");
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      const success = document.execCommand("copy");
      document.body.removeChild(textarea);
      if (success) {
        setCopiedKey(true);
        toast.success("Stream key copied to clipboard!");
        setTimeout(() => setCopiedKey(false), 2500);
      } else {
        toast.error(
          "Could not copy automatically. Please select the key and copy manually.",
        );
      }
    } catch {
      toast.error(
        "Could not copy automatically. Please select the key and copy manually.",
      );
    }
  };

  const handleStopStream = async () => {
    if (!myActiveStream) return;
    try {
      await endStream.mutateAsync(myActiveStream.id);
      toast.success("Stream ended successfully");
    } catch (_error) {
      toast.error("Failed to end stream");
    }
  };

  const handleRaid = async () => {
    if (!myActiveStream || !raidTarget) return;
    try {
      await endStream.mutateAsync(myActiveStream.id);
      toast.success(
        `Raiding ${raidTarget}! Your viewers are being sent to their stream.`,
      );
      setShowRaidDialog(false);
      setRaidTarget("");
    } catch (_error) {
      toast.error("Failed to raid stream");
    }
  };

  const formatCurrency = (amount: bigint) => {
    return `$${(Number(amount) / 100).toFixed(2)}`;
  };

  const calculatePlatformFee = (amount: bigint) => {
    return (Number(amount) * 0.02) / 100;
  };

  const otherLiveStreamers =
    liveStreams?.filter(
      (stream) =>
        stream.isLive &&
        identity &&
        stream.streamer.toString() !== identity.getPrincipal().toString(),
    ) || [];

  return (
    <div className="container py-8">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <img
            src="/assets/generated/creator-dashboard-icon-transparent.dim_64x64.png"
            alt="Dashboard"
            className="h-10 w-10"
          />
          <div>
            <h1 className="text-4xl font-bold">Creator Dashboard</h1>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant="secondary" className="gap-1">
                <BadgeCheck className="h-3 w-3" />
                Verified Creator
              </Badge>
              {myActiveStream && (
                <Badge variant="destructive" className="gap-1">
                  <Radio className="h-3 w-3 animate-pulse" />
                  LIVE NOW
                </Badge>
              )}
            </div>
          </div>
        </div>
        {myActiveStream && (
          <div className="flex gap-2">
            <Dialog open={showRaidDialog} onOpenChange={setShowRaidDialog}>
              <DialogTrigger asChild>
                <Button variant="outline" className="gap-2">
                  <img
                    src="/assets/generated/raid-feature-icon-transparent.dim_64x64.png"
                    alt="Raid"
                    className="h-4 w-4"
                  />
                  Raid
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Raid Another Stream</DialogTitle>
                  <DialogDescription>
                    Send your viewers to another live creator when ending your
                    stream
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 pt-4">
                  <div className="space-y-2">
                    <Label htmlFor="raid-target">Select Creator to Raid</Label>
                    <Select value={raidTarget} onValueChange={setRaidTarget}>
                      <SelectTrigger id="raid-target">
                        <SelectValue placeholder="Choose a live streamer..." />
                      </SelectTrigger>
                      <SelectContent>
                        {otherLiveStreamers.length > 0 ? (
                          otherLiveStreamers.map((stream) => (
                            <SelectItem
                              key={stream.id}
                              value={stream.streamer.toString()}
                            >
                              {stream.title} ({Number(stream.viewerCount)}{" "}
                              viewers)
                            </SelectItem>
                          ))
                        ) : (
                          <SelectItem value="none" disabled>
                            No other live streams available
                          </SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                  <Alert>
                    <Info className="h-4 w-4" />
                    <AlertDescription>
                      Raiding will end your stream and redirect your viewers to
                      the selected creator's stream.
                    </AlertDescription>
                  </Alert>
                  <div className="flex gap-2">
                    <Button
                      onClick={handleRaid}
                      disabled={!raidTarget || raidTarget === "none"}
                      className="flex-1"
                    >
                      Start Raid
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setShowRaidDialog(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
            <Button
              variant="destructive"
              onClick={handleStopStream}
              className="gap-2"
            >
              <img
                src="/assets/generated/stop-stream-button-transparent.dim_64x64.png"
                alt="Stop"
                className="h-4 w-4"
              />
              Stop Stream
            </Button>
          </div>
        )}
      </div>

      <Alert className="mb-6">
        <Info className="h-4 w-4" />
        <AlertDescription>
          <strong>Revenue Split:</strong> You earn 98% of all revenue. Platform
          fee is 2%.
        </AlertDescription>
      </Alert>

      <div className="grid md:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Earnings (98%)
            </CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(earnings?.totalEarnings || BigInt(0))}
            </div>
            <p className="text-xs text-muted-foreground">
              Platform fee: $
              {calculatePlatformFee(
                earnings?.totalEarnings || BigInt(0),
              ).toFixed(2)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Subscription Revenue
            </CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(earnings?.subscriptionRevenue || BigInt(0))}
            </div>
            <p className="text-xs text-muted-foreground">
              {subscribers?.length || 0} active subscribers @ $3.99/mo
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Ad Revenue</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(earnings?.adRevenue || BigInt(0))}
            </div>
            <p className="text-xs text-muted-foreground">From ad placements</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">View Payments</CardTitle>
            <Eye className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatCurrency(earnings?.viewPayments || BigInt(0))}
            </div>
            <p className="text-xs text-muted-foreground">Based on views</p>
          </CardContent>
        </Card>
      </div>

      {/* AI Stream Assistant Panel — only when actively streaming */}
      {hasActiveStream && (
        <Card
          className="mb-6 border-primary/40 bg-gradient-to-br from-primary/5 to-secondary/5"
          data-ocid="creator_dashboard.ai_assistant.panel"
        >
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-primary/15 flex items-center justify-center">
                  <Brain className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-base flex items-center gap-2">
                    AI Stream Assistant
                    <Badge variant="secondary" className="text-xs">
                      LIVE
                    </Badge>
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">
                    Real-time coaching for your active stream
                  </p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="gap-2 text-xs"
                onClick={handleRefreshAssistant}
                disabled={generateAssistant.isPending || assistantLoading}
                data-ocid="creator_dashboard.ai_refresh.button"
              >
                <RefreshCw
                  className={`h-3 w-3 ${generateAssistant.isPending ? "animate-spin" : ""}`}
                />
                Refresh
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {assistantData ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Suggested Title */}
                <div
                  className="rounded-lg bg-card border border-border p-3 space-y-1"
                  data-ocid="creator_dashboard.ai_suggested_title.panel"
                >
                  <div className="flex items-center gap-1.5 mb-2">
                    <Sparkles className="h-3.5 w-3.5 text-primary" />
                    <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Suggested Title
                    </span>
                  </div>
                  <p className="text-sm font-medium leading-snug line-clamp-2">
                    {assistantData.suggestedTitle}
                  </p>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs gap-1 mt-1"
                    onClick={handleCopyAiTitle}
                    data-ocid="creator_dashboard.copy_ai_title.button"
                  >
                    {copiedAiTitle ? (
                      <Check className="h-3 w-3 text-emerald-400" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    Copy
                  </Button>
                </div>

                {/* Engagement Tip */}
                <div
                  className="rounded-lg bg-card border border-border p-3"
                  data-ocid="creator_dashboard.ai_engagement_tip.panel"
                >
                  <div className="flex items-center gap-1.5 mb-2">
                    <Lightbulb className="h-3.5 w-3.5 text-yellow-400" />
                    <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Engagement Tip
                    </span>
                  </div>
                  {assistantData.lowEngagementAlerts.length > 0 ? (
                    <p className="text-sm leading-snug line-clamp-3">
                      {assistantData.lowEngagementAlerts[0]}
                    </p>
                  ) : (
                    <p className="text-sm text-emerald-400 font-medium">
                      Engagement is healthy! Keep it up.
                    </p>
                  )}
                </div>

                {/* Poll Idea */}
                <div
                  className="rounded-lg bg-card border border-border p-3"
                  data-ocid="creator_dashboard.ai_poll_idea.panel"
                >
                  <div className="flex items-center gap-1.5 mb-2">
                    <Zap className="h-3.5 w-3.5 text-secondary" />
                    <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Poll Idea
                    </span>
                  </div>
                  {assistantData.pollSuggestions.length > 0 ? (
                    <p className="text-sm leading-snug line-clamp-3">
                      {assistantData.pollSuggestions[0]}
                    </p>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      No poll suggestions yet
                    </p>
                  )}
                </div>

                {/* Toxicity Alerts */}
                <div
                  className="rounded-lg bg-card border p-3"
                  style={{
                    borderColor:
                      Number(assistantData.toxicityAlerts) > 0
                        ? "oklch(0.65 0.24 25 / 0.5)"
                        : undefined,
                  }}
                  data-ocid="creator_dashboard.ai_toxicity.panel"
                >
                  <div className="flex items-center gap-1.5 mb-2">
                    <AlertTriangle
                      className={`h-3.5 w-3.5 ${Number(assistantData.toxicityAlerts) > 0 ? "text-destructive" : "text-muted-foreground"}`}
                    />
                    <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Toxicity Alerts
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-2xl font-bold ${Number(assistantData.toxicityAlerts) > 0 ? "text-destructive" : "text-foreground"}`}
                    >
                      {Number(assistantData.toxicityAlerts)}
                    </span>
                    {Number(assistantData.toxicityAlerts) > 0 && (
                      <Badge variant="destructive" className="text-xs">
                        Review chat
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div
                className="text-center py-6 text-muted-foreground"
                data-ocid="creator_dashboard.ai_assistant.empty_state"
              >
                <Brain className="h-8 w-8 mx-auto mb-2 opacity-40" />
                <p className="text-sm">
                  Click Refresh to load AI insights for your stream
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="rtmp" className="space-y-6">
        <TabsList>
          <TabsTrigger value="rtmp">RTMP Streaming</TabsTrigger>
          <TabsTrigger value="monetization">Monetization</TabsTrigger>
          <TabsTrigger value="subscriptions">Subscriptions</TabsTrigger>
          <TabsTrigger value="payouts">Payout Methods</TabsTrigger>
          <TabsTrigger value="history">Payout History</TabsTrigger>
        </TabsList>

        <TabsContent value="rtmp" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <img
                  src="/assets/generated/rtmp-setup-icon-transparent.dim_64x64.png"
                  alt="RTMP"
                  className="h-8 w-8"
                />
                <div>
                  <CardTitle>RTMP Streaming Setup</CardTitle>
                  <CardDescription>
                    Stream from desktop software like OBS Studio and Streamlabs
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  <strong>Desktop Streaming:</strong> Use professional streaming
                  software to broadcast to RUSH. Your RTMP streams will
                  automatically appear on the platform with all features
                  including 4K support, ultra low latency, rising streamer
                  promotion, and monetization.
                </AlertDescription>
              </Alert>

              {rtmpLiveDetected && (
                <Alert className="border-green-600/50 bg-green-600/10">
                  <Radio className="h-4 w-4 text-green-600" />
                  <AlertDescription className="ml-2 text-green-700 dark:text-green-400">
                    <strong>You are LIVE!</strong> RUSH has detected your RTMP
                    connection from OBS/Streamlabs. Your stream is now visible
                    on the platform.
                  </AlertDescription>
                </Alert>
              )}

              {/* Stream Key section — always visible once logged in */}
              {rtmpKeyError && (
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    Could not load your stream key. Click{" "}
                    <strong>Generate Stream Key</strong> below to create one, or
                    refresh the page to retry.
                  </AlertDescription>
                </Alert>
              )}

              <div className="space-y-6">
                {/* RTMP Server URL — always shown */}
                <div className="space-y-3">
                  <Label htmlFor="rtmp-server">RTMP Server URL</Label>
                  <div className="flex gap-2">
                    <Input
                      id="rtmp-server"
                      value={rtmpServerUrl || "rtmp://live.rushstream.app/live"}
                      readOnly
                      className="font-mono text-sm"
                      data-ocid="creator_dashboard.rtmp_server_url.input"
                    />
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={handleCopyServer}
                      disabled={!rtmpServerUrl}
                      title={copiedServer ? "Copied!" : "Copy server URL"}
                      data-ocid="creator_dashboard.copy_server_url.button"
                    >
                      {copiedServer ? (
                        <Check className="h-4 w-4 text-emerald-500" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>

                {/* Stream Key — always shown with generate CTA if missing */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="stream-key">Stream Key</Label>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleGenerateStreamKey}
                      disabled={generateStreamKey.isPending}
                      className="gap-2 h-8 text-xs"
                      data-ocid="creator_dashboard.generate_stream_key.button"
                    >
                      {generateStreamKey.isPending ? (
                        <>
                          <Loader2 className="h-3 w-3 animate-spin" />
                          Generating…
                        </>
                      ) : (
                        <>
                          <RefreshCw className="h-3 w-3" />
                          {rtmpStreamKey ? "Regenerate" : "Generate Stream Key"}
                        </>
                      )}
                    </Button>
                  </div>
                  <div className="flex gap-2">
                    <Input
                      id="stream-key"
                      value={
                        rtmpKeyLoading
                          ? "Loading…"
                          : rtmpStreamKey
                            ? rtmpStreamKey
                            : ""
                      }
                      readOnly
                      type={rtmpStreamKey ? "password" : "text"}
                      placeholder={
                        rtmpKeyLoading
                          ? "Loading stream key…"
                          : "Click Generate Stream Key to create your key"
                      }
                      className="font-mono text-sm"
                      data-ocid="creator_dashboard.stream_key.input"
                    />
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={handleCopyKey}
                      disabled={!rtmpStreamKey}
                      title={
                        !rtmpStreamKey
                          ? "Generate a stream key first"
                          : copiedKey
                            ? "Copied!"
                            : "Copy stream key"
                      }
                      className={
                        !rtmpStreamKey ? "opacity-50 cursor-not-allowed" : ""
                      }
                      data-ocid="creator_dashboard.copy_stream_key.button"
                    >
                      {copiedKey ? (
                        <Check className="h-4 w-4 text-emerald-500" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {rtmpStreamKey
                      ? "Keep your stream key private. Anyone with this key can stream to your channel."
                      : "Generate a stream key to connect OBS or Streamlabs to RUSH."}
                  </p>
                </div>

                {/* Go Live with RTMP — registers the stream so OBS connects */}
                {rtmpStreamKey && (
                  <div className="pt-4 border-t">
                    {rtmpStreamId && !hasActiveStream ? (
                      <Alert className="border-blue-500/50 bg-blue-500/10">
                        <Radio className="h-4 w-4 text-blue-500 animate-pulse" />
                        <AlertDescription className="ml-2">
                          <strong>Stream registered!</strong> Open
                          OBS/Streamlabs, paste your Server URL and Stream Key,
                          then click <strong>Start Streaming</strong>. The
                          platform will detect you automatically.
                        </AlertDescription>
                      </Alert>
                    ) : !hasActiveStream ? (
                      <div className="flex flex-col gap-2">
                        <p className="text-sm text-muted-foreground">
                          Click <strong>Go Live with RTMP</strong> to register
                          your stream on the platform, then start broadcasting
                          in OBS or Streamlabs.
                        </p>
                        <Button
                          onClick={handleGoLiveRtmp}
                          disabled={
                            isRegisteringRtmp || registerRtmpStream.isPending
                          }
                          className="gap-2 w-fit"
                          data-ocid="creator_dashboard.go_live_rtmp.button"
                        >
                          {isRegisteringRtmp || registerRtmpStream.isPending ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" />
                              Registering…
                            </>
                          ) : (
                            <>
                              <Radio className="h-4 w-4" />
                              Go Live with RTMP
                            </>
                          )}
                        </Button>
                      </div>
                    ) : null}
                  </div>
                )}

                <div className="pt-4 border-t">
                  <h3 className="font-semibold mb-4 flex items-center gap-2">
                    <img
                      src="/assets/generated/obs-icon-transparent.dim_32x32.png"
                      alt="OBS"
                      className="h-5 w-5"
                    />
                    OBS Studio Setup Instructions
                  </h3>
                  <ol className="space-y-3 text-sm">
                    <li className="flex gap-3">
                      <span className="font-semibold text-primary">1.</span>
                      <span>
                        Open OBS Studio and go to{" "}
                        <strong>Settings → Stream</strong>
                      </span>
                    </li>
                    <li className="flex gap-3">
                      <span className="font-semibold text-primary">2.</span>
                      <span>
                        Select <strong>Custom</strong> as the Service
                      </span>
                    </li>
                    <li className="flex gap-3">
                      <span className="font-semibold text-primary">3.</span>
                      <span>
                        Paste the <strong>Server URL</strong> above into the
                        Server field
                      </span>
                    </li>
                    <li className="flex gap-3">
                      <span className="font-semibold text-primary">4.</span>
                      <span>
                        Paste your <strong>Stream Key</strong> into the Stream
                        Key field
                      </span>
                    </li>
                    <li className="flex gap-3">
                      <span className="font-semibold text-primary">5.</span>
                      <span>
                        Click <strong>Apply</strong> and <strong>OK</strong>
                      </span>
                    </li>
                    <li className="flex gap-3">
                      <span className="font-semibold text-primary">6.</span>
                      <span>
                        Click <strong>Start Streaming</strong> to go live!
                      </span>
                    </li>
                  </ol>
                </div>

                <div className="pt-4 border-t">
                  <h3 className="font-semibold mb-4 flex items-center gap-2">
                    <img
                      src="/assets/generated/streamlabs-icon-transparent.dim_32x32.png"
                      alt="Streamlabs"
                      className="h-5 w-5"
                    />
                    Streamlabs Setup Instructions
                  </h3>
                  <ol className="space-y-3 text-sm">
                    <li className="flex gap-3">
                      <span className="font-semibold text-primary">1.</span>
                      <span>
                        Open Streamlabs and go to{" "}
                        <strong>Settings → Stream</strong>
                      </span>
                    </li>
                    <li className="flex gap-3">
                      <span className="font-semibold text-primary">2.</span>
                      <span>
                        Select <strong>Custom Streaming Server</strong>
                      </span>
                    </li>
                    <li className="flex gap-3">
                      <span className="font-semibold text-primary">3.</span>
                      <span>
                        Enter the <strong>Server URL</strong> and{" "}
                        <strong>Stream Key</strong> from above
                      </span>
                    </li>
                    <li className="flex gap-3">
                      <span className="font-semibold text-primary">4.</span>
                      <span>
                        Click <strong>Done</strong> and start streaming!
                      </span>
                    </li>
                  </ol>
                </div>

                <Alert className="border-purple-600/50 bg-purple-600/10">
                  <img
                    src="/assets/generated/4k-badge-icon-transparent.dim_48x48.png"
                    alt="4K"
                    className="h-5 w-5"
                  />
                  <AlertDescription className="ml-2">
                    <strong>4K Streaming:</strong> Configure your streaming
                    software to output at 3840x2160 resolution for automatic 4K
                    detection and priority placement. Your stream will receive
                    special 4K badges and enhanced visibility in
                    recommendations.
                  </AlertDescription>
                </Alert>

                <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/50">
                  <div className="flex items-center gap-3">
                    <Info className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="font-medium text-sm">Need help?</p>
                      <p className="text-xs text-muted-foreground">
                        Check our streaming guides and tutorials
                      </p>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" className="gap-2">
                    View Guides
                    <ExternalLink className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
          <div className="bg-gray-900 border border-orange-500/20 rounded-xl p-6 mt-4">
            <h3 className="text-white font-bold text-lg mb-2 flex items-center gap-2">
              <Scissors className="w-5 h-5 text-orange-400" /> Clip Moderators
            </h3>
            <p className="text-gray-400 text-sm mb-4">
              These users can create clips during your live streams.
            </p>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                placeholder="Principal ID (e.g. abc12-...)"
                value={newModInput}
                onChange={(e) => {
                  setNewModInput(e.target.value);
                  setModInputError("");
                }}
                className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-orange-500"
              />
              <button
                type="button"
                onClick={async () => {
                  if (!newModInput.trim()) {
                    setModInputError("Enter a Principal ID");
                    return;
                  }
                  try {
                    const { Principal } = await import("@dfinity/principal");
                    const p = Principal.fromText(newModInput.trim());
                    await updateClipModsMutation.mutateAsync([
                      ...(clipMods as Principal[]),
                      p,
                    ]);
                    setNewModInput("");
                    setModInputError("");
                  } catch {
                    setModInputError("Invalid Principal ID");
                  }
                }}
                className="bg-orange-500 hover:bg-orange-400 text-black font-semibold rounded-lg px-4 py-2 flex items-center gap-1"
              >
                <Plus className="w-4 h-4" /> Add
              </button>
            </div>
            {modInputError && (
              <p className="text-red-400 text-xs mb-3">{modInputError}</p>
            )}
            <div className="space-y-2">
              {(clipMods as Principal[]).length === 0 && (
                <p className="text-gray-500 text-sm">No clip mods added yet.</p>
              )}
              {(clipMods as Principal[]).map((mod: Principal, i: number) => (
                <div
                  key={mod.toString()}
                  className="flex items-center justify-between bg-gray-800 rounded-lg px-3 py-2"
                >
                  <span className="text-gray-300 text-sm font-mono">
                    {mod.toString().slice(0, 20)}...{mod.toString().slice(-6)}
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      await updateClipModsMutation.mutateAsync(
                        (clipMods as Principal[]).filter(
                          (_: Principal, idx: number) => idx !== i,
                        ),
                      );
                    }}
                    className="text-red-400 hover:text-red-300"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="monetization" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Monetization Settings</CardTitle>
              <CardDescription>
                Configure how you earn from your content
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  <strong>Enhanced Ad System:</strong> All long-form videos
                  display ads automatically. For live streams, ads are only
                  shown to non-subscribers - your subscribers enjoy ad-free
                  streaming!
                </AlertDescription>
              </Alert>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <Label
                      htmlFor="ad-opt-in"
                      className="text-base font-semibold"
                    >
                      Enable Ads
                    </Label>
                    <img
                      src="/assets/generated/ad-banner-icon-transparent.dim_64x64.png"
                      alt="Ads"
                      className="h-5 w-5"
                    />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Display ads on your videos and streams to earn revenue (98%
                    to you)
                  </p>
                </div>
                <Switch
                  id="ad-opt-in"
                  checked={profile?.adOptIn || false}
                  onCheckedChange={handleAdOptInToggle}
                  disabled={updateAdOptIn.isPending}
                />
              </div>

              <div className="pt-4 border-t">
                <h3 className="font-semibold mb-2">View-Based Payments</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  You automatically earn based on the number of views your
                  videos and streams receive. Payment rates vary by content type
                  and viewer engagement. You receive 98% of all view-based
                  payments.
                </p>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="p-4 border rounded-lg">
                    <p className="text-sm font-medium">Short Videos</p>
                    <p className="text-2xl font-bold text-primary">$0.001</p>
                    <p className="text-xs text-muted-foreground">
                      per view (98% to you)
                    </p>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <p className="text-sm font-medium">Long Videos & Streams</p>
                    <p className="text-2xl font-bold text-primary">$0.002</p>
                    <p className="text-xs text-muted-foreground">
                      per view (98% to you)
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="subscriptions" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Subscription System</CardTitle>
              <CardDescription>
                Fixed $3.99/month subscription for all verified creators
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <Alert>
                <BadgeCheck className="h-4 w-4" />
                <AlertDescription>
                  <strong>Automatic Eligibility:</strong> As a verified creator,
                  you are automatically eligible to receive subscriptions. All
                  subscriptions are $3.99/month, and you receive 98% ($3.91) of
                  each subscription.
                </AlertDescription>
              </Alert>

              <div className="grid sm:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">
                      Subscription Details
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">
                        Monthly Price
                      </span>
                      <span className="font-semibold">$3.99</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">
                        Your Share (98%)
                      </span>
                      <span className="font-semibold text-primary">$3.91</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">
                        Platform Fee (2%)
                      </span>
                      <span className="font-semibold">$0.08</span>
                    </div>
                    <div className="flex justify-between pt-3 border-t">
                      <span className="text-sm text-muted-foreground">
                        Active Subscribers
                      </span>
                      <span className="font-semibold">
                        {subscribers?.length || 0}
                      </span>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">
                      Monthly Projection
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">
                        Subscribers
                      </span>
                      <span className="font-semibold">
                        {subscribers?.length || 0}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">
                        Gross Revenue
                      </span>
                      <span className="font-semibold">
                        ${((subscribers?.length || 0) * 3.99).toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">
                        Your Earnings (98%)
                      </span>
                      <span className="font-semibold text-primary">
                        ${((subscribers?.length || 0) * 3.91).toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">
                        Platform Fee (2%)
                      </span>
                      <span className="font-semibold">
                        ${((subscribers?.length || 0) * 0.08).toFixed(2)}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {subscribers && subscribers.length > 0 && (
                <div>
                  <h3 className="font-semibold mb-3">Recent Subscribers</h3>
                  <div className="space-y-2">
                    {subscribers.slice(0, 5).map((sub) => (
                      <div
                        key={sub.id}
                        className="flex items-center justify-between p-3 border rounded-lg"
                      >
                        <div className="flex items-center gap-3">
                          <Users className="h-5 w-5 text-muted-foreground" />
                          <div>
                            <p className="text-sm font-medium">
                              {sub.subscriber.toString().slice(0, 12)}...
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Subscribed{" "}
                              {new Date(
                                Number(sub.startTime) / 1000000,
                              ).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <Badge variant="secondary">Active</Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="payouts" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <img
                  src="/assets/generated/payout-icon-transparent.dim_64x64.png"
                  alt="Payout"
                  className="h-8 w-8"
                />
                <div>
                  <CardTitle>Payout Methods</CardTitle>
                  <CardDescription>
                    Manage how you receive your earnings
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <PayoutMethodsManager />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Payout History</CardTitle>
              <CardDescription>
                Track your earnings and payment records (98% revenue share)
              </CardDescription>
            </CardHeader>
            <CardContent>
              {earnings?.payoutHistory && earnings.payoutHistory.length > 0 ? (
                <div className="space-y-4">
                  {earnings.payoutHistory.map((payout) => (
                    <div
                      key={payout.id}
                      className="flex items-center justify-between p-4 border rounded-lg"
                    >
                      <div className="flex items-center gap-4">
                        <img
                          src="/assets/generated/payout-icon-transparent.dim_64x64.png"
                          alt="Payout"
                          className="h-10 w-10"
                        />
                        <div>
                          <p className="font-semibold">
                            {formatCurrency(payout.amount)}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {new Date(
                              Number(payout.timestamp) / 1000000,
                            ).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge variant="secondary">
                          {payout.type === "subscription"
                            ? "Subscription"
                            : payout.type === "adRevenue"
                              ? "Ad Revenue"
                              : "View Payment"}
                        </Badge>
                        <p className="text-xs text-muted-foreground mt-1">
                          98% share
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <img
                    src="/assets/generated/earnings-icon-transparent.dim_64x64.png"
                    alt="Earnings"
                    className="h-16 w-16 mx-auto mb-4 opacity-50"
                  />
                  <p>No payout history yet. Start creating content to earn!</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
