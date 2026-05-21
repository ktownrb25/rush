import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertTriangle,
  BarChart2,
  Brain,
  Check,
  Copy,
  Lightbulb,
  Sparkles,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { StreamAssistantData } from "../backend";
import {
  useGenerateStreamAssistantData,
  useGetRecommendedStreams,
} from "../hooks/useQueries";

function generateWhyItWorked(title: string, viewCount: bigint): string {
  const views = Number(viewCount);
  if (
    title.toLowerCase().includes("vs") ||
    title.toLowerCase().includes("challenge")
  )
    return "Head-to-head or challenge framing drives curiosity and click-throughs.";
  if (
    title.toLowerCase().includes("live") ||
    title.toLowerCase().includes("stream")
  )
    return "Live / real-time keywords signal urgency and pull in viewers seeking fresh content.";
  if (views > 500)
    return "High view count driven by strong title clarity and well-timed broadcast.";
  if (views > 100)
    return "Consistent audience engagement fueled by recognizable category keywords.";
  return "Niche focus + clear title made this discoverable by the right audience segment.";
}

function BurnoutGauge({ score }: { score: number }) {
  const pct = Math.min(100, Math.max(0, score));
  const level = pct <= 30 ? "healthy" : pct <= 60 ? "monitor" : "break";
  const colors = {
    healthy: "text-emerald-400",
    monitor: "text-yellow-400",
    break: "text-destructive",
  };
  const labels = {
    healthy: "🟢 Healthy",
    monitor: "🟡 Monitor",
    break: "🔴 Take a break",
  };
  const barColor = {
    healthy: "bg-emerald-500",
    monitor: "bg-yellow-400",
    break: "bg-destructive",
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">Burnout Risk</span>
        <span className={`text-sm font-bold ${colors[level]}`}>
          {labels[level]}
        </span>
      </div>
      <div className="relative h-4 w-full rounded-full bg-muted overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ${barColor[level]}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="text-xs text-muted-foreground">{pct}/100 risk score</p>
    </div>
  );
}

function ReportSkeleton() {
  return (
    <div className="space-y-4" data-ocid="ai_coach.loading_state">
      <Skeleton className="h-20 w-full rounded-xl" />
      <Skeleton className="h-20 w-full rounded-xl" />
      <Skeleton className="h-20 w-full rounded-xl" />
      <Skeleton className="h-20 w-full rounded-xl" />
    </div>
  );
}

export default function AiCoachPage() {
  const [streamId, setStreamId] = useState("");
  const [reportData, setReportData] = useState<StreamAssistantData | null>(
    null,
  );
  const [copied, setCopied] = useState<string | null>(null);

  const generateReport = useGenerateStreamAssistantData();
  const { data: liveStreams } = useGetRecommendedStreams();

  const topStreams = [...(liveStreams || [])]
    .sort((a, b) => Number(b.viewerCount) - Number(a.viewerCount))
    .slice(0, 3);

  const topCategory = liveStreams?.length
    ? ([...liveStreams].sort(
        (a, b) => Number(b.viewerCount) - Number(a.viewerCount),
      )[0]?.category ?? "Gaming")
    : "Gaming";

  const nextStreamIdeas = [
    `Your audience loves ${topCategory} — try a "24-hour survival challenge" marathon stream`,
    `Trending: Reaction + commentary format for ${topCategory} events. High engagement potential.`,
    `Collaborate with another creator in ${topCategory} for a co-stream — raids boost discovery`,
  ];

  const handleGenerateReport = async () => {
    if (!streamId.trim()) {
      toast.error("Enter a Stream ID first");
      return;
    }
    try {
      const data = await generateReport.mutateAsync(streamId.trim());
      setReportData(data);
      toast.success("Report generated!");
    } catch {
      toast.error(
        "Failed to generate report. Check the Stream ID and try again.",
      );
    }
  };

  const handleCopy = async (text: string, key: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(key);
    toast.success("Copied to clipboard");
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div className="container max-w-4xl py-8 space-y-8">
      {/* Header */}
      <div className="flex items-center gap-4">
        <div className="h-12 w-12 rounded-2xl bg-primary/15 flex items-center justify-center">
          <Brain className="h-6 w-6 text-primary" />
        </div>
        <div>
          <h1 className="text-3xl font-bold" data-ocid="ai_coach.page">
            AI Content Coach
          </h1>
          <p className="text-muted-foreground">
            Your personal streaming performance advisor
          </p>
        </div>
      </div>

      {/* Stream Report */}
      <Card data-ocid="ai_coach.stream_report.card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart2 className="h-5 w-5 text-primary" />
            Stream Report
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex gap-3">
            <Input
              placeholder="Enter Stream ID to analyze..."
              value={streamId}
              onChange={(e) => setStreamId(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleGenerateReport()}
              data-ocid="ai_coach.stream_id.input"
              className="flex-1"
            />
            <Button
              onClick={handleGenerateReport}
              disabled={generateReport.isPending || !streamId.trim()}
              data-ocid="ai_coach.generate_report.primary_button"
              className="gap-2 shrink-0"
            >
              <Sparkles className="h-4 w-4" />
              {generateReport.isPending ? "Generating..." : "Generate Report"}
            </Button>
          </div>

          {generateReport.isPending && <ReportSkeleton />}

          {generateReport.isError && (
            <div
              className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
              data-ocid="ai_coach.stream_report.error_state"
            >
              Could not generate report. Please verify the Stream ID and try
              again.
            </div>
          )}

          {reportData && !generateReport.isPending && (
            <div
              className="space-y-5"
              data-ocid="ai_coach.stream_report.success_state"
            >
              {/* Suggested Title */}
              <div className="rounded-xl bg-muted/40 p-4 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  Suggested Title
                </p>
                <div className="flex items-start gap-3">
                  <p className="flex-1 font-semibold text-foreground text-lg leading-snug">
                    {reportData.suggestedTitle}
                  </p>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() =>
                      handleCopy(reportData.suggestedTitle, "title")
                    }
                    data-ocid="ai_coach.copy_title.button"
                    aria-label="Copy suggested title"
                  >
                    {copied === "title" ? (
                      <Check className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>

              {/* Suggested Tags */}
              {reportData.suggestedTags.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    Suggested Tags
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {reportData.suggestedTags.map((tag) => (
                      <Badge key={tag} variant="secondary" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Engagement Score */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    Engagement Score
                  </p>
                  <span className="text-sm font-bold text-primary">
                    {Number(reportData.engagementScore)}/100
                  </span>
                </div>
                <Progress
                  value={Number(reportData.engagementScore)}
                  className="h-3"
                />
              </div>

              {/* Peak Viewers */}
              <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
                <Users className="h-8 w-8 text-secondary shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Peak Viewers</p>
                  <p className="text-2xl font-bold">
                    {Number(reportData.peakViewers).toLocaleString()}
                  </p>
                </div>
              </div>

              {/* Low Engagement Moments */}
              {reportData.lowEngagementAlerts.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    Low Engagement Moments
                  </p>
                  <ul className="space-y-2">
                    {reportData.lowEngagementAlerts.map((alert) => (
                      <li
                        key={alert}
                        className="flex items-start gap-2 text-sm rounded-lg bg-yellow-500/10 border border-yellow-500/30 px-3 py-2"
                      >
                        <AlertTriangle className="h-4 w-4 text-yellow-400 mt-0.5 shrink-0" />
                        {alert}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Poll Suggestions */}
              {reportData.pollSuggestions.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    Poll Suggestions
                  </p>
                  <ul className="space-y-2">
                    {reportData.pollSuggestions.map((poll) => (
                      <li
                        key={poll}
                        className="flex items-start gap-2 text-sm rounded-lg bg-secondary/10 border border-secondary/30 px-3 py-2"
                      >
                        <Zap className="h-4 w-4 text-secondary mt-0.5 shrink-0" />
                        {poll}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Toxicity Alerts */}
              <div
                className="flex items-center gap-3 rounded-xl border p-4"
                style={{
                  borderColor:
                    Number(reportData.toxicityAlerts) > 0
                      ? "oklch(0.65 0.24 25 / 0.5)"
                      : undefined,
                  background:
                    Number(reportData.toxicityAlerts) > 0
                      ? "oklch(0.65 0.24 25 / 0.08)"
                      : undefined,
                }}
                data-ocid="ai_coach.toxicity_alerts.panel"
              >
                <AlertTriangle
                  className={`h-6 w-6 shrink-0 ${Number(reportData.toxicityAlerts) > 0 ? "text-destructive" : "text-muted-foreground"}`}
                />
                <div className="flex-1">
                  <p className="text-sm font-medium">Toxicity Alerts</p>
                  <p className="text-xs text-muted-foreground">
                    Chat moderation events detected
                  </p>
                </div>
                <Badge
                  variant={
                    Number(reportData.toxicityAlerts) > 0
                      ? "destructive"
                      : "secondary"
                  }
                  className="text-lg px-4 py-1"
                >
                  {Number(reportData.toxicityAlerts)}
                </Badge>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Burnout Risk */}
      <Card data-ocid="ai_coach.burnout_risk.card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-secondary" />
            Burnout Risk & Growth
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {reportData ? (
            <>
              <BurnoutGauge score={Number(reportData.burnoutRiskScore)} />
              {reportData.growthBottlenecks.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    Growth Bottlenecks
                  </p>
                  <ul className="space-y-2">
                    {reportData.growthBottlenecks.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2 text-sm rounded-lg bg-primary/10 border border-primary/20 px-3 py-2"
                      >
                        <Lightbulb className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          ) : (
            <div
              className="text-center py-8 text-muted-foreground"
              data-ocid="ai_coach.burnout_risk.empty_state"
            >
              <Brain className="h-10 w-10 mx-auto mb-3 opacity-40" />
              <p className="text-sm">
                Generate a stream report above to see your burnout risk score
                and growth insights.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Title & Thumbnail Optimizer */}
      <Card data-ocid="ai_coach.title_optimizer.card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Title & Thumbnail Optimizer
          </CardTitle>
        </CardHeader>
        <CardContent>
          {topStreams.length > 0 ? (
            <div className="space-y-4">
              {topStreams.map((stream, i) => (
                <div
                  key={stream.id}
                  className="rounded-xl border border-border bg-muted/30 p-4 space-y-3"
                  data-ocid={`ai_coach.top_stream.item.${i + 1}`}
                >
                  <div className="flex items-start gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm leading-snug truncate">
                        {stream.title}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {Number(stream.viewerCount).toLocaleString()} viewers
                      </p>
                    </div>
                    <Badge variant="secondary" className="shrink-0 text-xs">
                      #{i + 1}
                    </Badge>
                  </div>
                  <div className="rounded-lg bg-primary/10 border border-primary/20 px-3 py-2">
                    <p className="text-xs text-primary font-medium mb-1">
                      ✦ Why it worked
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {generateWhyItWorked(stream.title, stream.viewerCount)}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2 text-xs"
                    onClick={() => handleCopy(stream.title, `formula-${i}`)}
                    data-ocid={`ai_coach.use_title_formula.button.${i + 1}`}
                  >
                    {copied === `formula-${i}` ? (
                      <Check className="h-3 w-3" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    Use this title formula
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <div
              className="text-center py-8 text-muted-foreground"
              data-ocid="ai_coach.title_optimizer.empty_state"
            >
              <TrendingUp className="h-10 w-10 mx-auto mb-3 opacity-40" />
              <p className="text-sm">
                No live stream data yet. Start streaming to see your top
                performers.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Next Stream Ideas */}
      <Card data-ocid="ai_coach.next_ideas.card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lightbulb className="h-5 w-5 text-accent" />
            Next Stream Ideas
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {nextStreamIdeas.map((idea) => (
              <div
                key={idea}
                className="rounded-xl bg-gradient-to-r from-primary/10 to-secondary/10 border border-border p-4 flex items-start gap-3"
              >
                <Sparkles className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                <p className="text-sm leading-relaxed">{idea}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
