import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Clock,
  Heart,
  MessageCircle,
  Share2,
  Star,
  Trophy,
} from "lucide-react";
import { useGetCallerLoyalty } from "../hooks/useQueries";
import {
  getNextTierPoints,
  getTierColor,
  getTierIcon,
  getTierName,
  getTierProgress,
} from "../utils/loyaltyUtils";

// ─── Tier Configuration ──────────────────────────────────────────────────────

const TIERS = [
  {
    key: "bronze",
    name: "Bronze",
    icon: "🥉",
    color: "#CD7F32",
    threshold: 0,
    benefits: [
      "Bronze badge next to your username",
      "Unique bronze username color in chat",
    ],
  },
  {
    key: "silver",
    name: "Silver",
    icon: "🥈",
    color: "#C0C0C0",
    threshold: 500,
    benefits: [
      "Silver badge + priority chat position",
      "Exclusive silver emote pack",
      "Early access to new features",
    ],
  },
  {
    key: "gold",
    name: "Gold",
    icon: "🥇",
    color: "#FFD700",
    threshold: 2000,
    benefits: [
      "Gold badge + custom profile frame",
      "Ad-free viewing experience",
      "Creator collaboration requests",
    ],
  },
  {
    key: "platinum",
    name: "Platinum",
    icon: "💎",
    color: "#E5E4E2",
    threshold: 10000,
    benefits: [
      "Diamond badge — top tier status",
      "Revenue share insights dashboard",
      "Direct creator collaboration access",
      "Exclusive Platinum community channel",
    ],
  },
];

const EARN_METHODS = [
  {
    icon: Clock,
    label: "Watch Content",
    desc: "1 point per minute watched",
    points: 1,
    unit: "/min",
  },
  {
    icon: Heart,
    label: "Like Content",
    desc: "2 points per like given",
    points: 2,
    unit: "/like",
  },
  {
    icon: MessageCircle,
    label: "Comment",
    desc: "3 points per comment posted",
    points: 3,
    unit: "/comment",
  },
  {
    icon: Share2,
    label: "Share",
    desc: "4 points per share",
    points: 4,
    unit: "/share",
  },
];

// Placeholder leaderboard using deterministic data
const LEADERBOARD = [
  { rank: 1, username: "StreamKing_Pro", tier: "platinum", points: 28450 },
  { rank: 2, username: "VibezCreator", tier: "platinum", points: 21300 },
  { rank: 3, username: "NexusElite99", tier: "gold", points: 15620 },
  { rank: 4, username: "ContentQueen", tier: "gold", points: 12800 },
  { rank: 5, username: "LiveGamersX", tier: "gold", points: 9450 },
  { rank: 6, username: "TechStreamer42", tier: "silver", points: 3200 },
  { rank: 7, username: "DailyVibes", tier: "silver", points: 1890 },
  { rank: 8, username: "NexusFan001", tier: "bronze", points: 340 },
];

// ─── Sub-components ───────────────────────────────────────────────────────────

function LoyaltyHeroCard() {
  const { data: loyalty, isLoading } = useGetCallerLoyalty();

  if (isLoading) {
    return (
      <Card className="bg-card border-border" data-ocid="loyalty.hero_card">
        <CardContent className="pt-6 space-y-4">
          <Skeleton className="h-16 w-16 rounded-full" />
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-full" />
        </CardContent>
      </Card>
    );
  }

  const points = loyalty ? Number(loyalty.points) : 0;
  const tier = loyalty ? loyalty.tier : "bronze";
  const tierName = getTierName(tier);
  const tierIcon = getTierIcon(tier);
  const tierColor = getTierColor(tier);
  const progress = getTierProgress(points);
  const nextTier = getNextTierPoints(points);
  const isPlatinum = points >= 10000;

  const watchMins = loyalty
    ? Math.floor(Number(loyalty.totalWatchSeconds) / 60)
    : 0;
  const watchHours = Math.floor(watchMins / 60);
  const watchDisplay =
    watchHours > 0 ? `${watchHours}h ${watchMins % 60}m` : `${watchMins}m`;

  const stats = [
    { label: "Watch Time", value: watchDisplay, icon: Clock },
    {
      label: "Likes Given",
      value: loyalty ? Number(loyalty.totalLikes).toLocaleString() : "0",
      icon: Heart,
    },
    {
      label: "Comments",
      value: loyalty ? Number(loyalty.totalComments).toLocaleString() : "0",
      icon: MessageCircle,
    },
    {
      label: "Shares",
      value: loyalty ? Number(loyalty.totalShares).toLocaleString() : "0",
      icon: Share2,
    },
  ];

  return (
    <Card
      className="bg-card border-border overflow-hidden"
      style={{ borderColor: `${tierColor}40` }}
      data-ocid="loyalty.hero_card"
    >
      <div className="h-1.5 w-full" style={{ background: tierColor }} />
      <CardContent className="pt-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-6">
          {/* Tier badge */}
          <div className="flex-shrink-0 flex flex-col items-center gap-2">
            <div
              className="w-20 h-20 rounded-full flex items-center justify-center text-4xl shadow-lg"
              style={{
                background: `${tierColor}20`,
                boxShadow: `0 0 24px ${tierColor}40, 0 0 0 4px ${tierColor}50`,
              }}
            >
              {tierIcon}
            </div>
            <Badge
              className="font-bold text-sm px-3 py-1"
              style={{
                background: `${tierColor}25`,
                color: tierColor,
                borderColor: `${tierColor}60`,
              }}
            >
              {tierName}
            </Badge>
          </div>

          {/* Points + progress */}
          <div className="flex-1 space-y-3">
            <div>
              <p
                className="text-3xl font-bold tabular-nums"
                style={{ color: tierColor }}
              >
                {points.toLocaleString()}{" "}
                <span className="text-base text-muted-foreground font-normal">
                  pts
                </span>
              </p>
              {!isPlatinum && (
                <p className="text-sm text-muted-foreground">
                  {(nextTier - points).toLocaleString()} points to next tier
                </p>
              )}
              {isPlatinum && (
                <p className="text-sm text-muted-foreground">
                  Maximum tier reached 🎉
                </p>
              )}
            </div>
            <div className="space-y-1">
              <Progress value={progress} className="h-2.5" />
              <p className="text-xs text-muted-foreground">
                {progress}% to{" "}
                {isPlatinum ? "Max" : `${getNextTierName(tier)} tier`}
              </p>
            </div>
          </div>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
          {stats.map(({ label, value, icon: Icon }) => (
            <div key={label} className="bg-muted/40 rounded-lg p-3 text-center">
              <Icon className="h-4 w-4 mx-auto mb-1 text-muted-foreground" />
              <p className="font-semibold text-sm">{value}</p>
              <p className="text-xs text-muted-foreground">{label}</p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function getNextTierName(tier: string): string {
  if (tier === "bronze") return "Silver";
  if (tier === "silver") return "Gold";
  if (tier === "gold") return "Platinum";
  return "Platinum";
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function LoyaltyPage() {
  return (
    <div
      className="container max-w-4xl py-8 space-y-10"
      data-ocid="loyalty.page"
    >
      {/* Header */}
      <div className="space-y-2" data-ocid="loyalty.header">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-primary/10">
            <Trophy className="h-6 w-6 text-primary" />
          </div>
          <h1 className="text-3xl font-bold">Rewards &amp; Loyalty</h1>
        </div>
        <p className="text-muted-foreground text-lg">
          Earn points, level up your tier, unlock perks
        </p>
      </div>

      {/* Hero — caller loyalty profile */}
      <LoyaltyHeroCard />

      {/* How to Earn */}
      <section data-ocid="loyalty.earn_section">
        <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
          <Star className="h-5 w-5 text-primary" />
          How to Earn Points
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {EARN_METHODS.map(({ icon: Icon, label, desc, points, unit }) => (
            <Card
              key={label}
              className="bg-card border-border hover:border-primary/40 transition-colors"
              data-ocid={`loyalty.earn_card.${label.toLowerCase().replace(/\s+/g, "_")}`}
            >
              <CardContent className="pt-5 pb-4 text-center space-y-2">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
                  <Icon className="h-5 w-5 text-primary" />
                </div>
                <p className="font-semibold text-sm">{label}</p>
                <p className="text-muted-foreground text-xs">{desc}</p>
                <p className="text-2xl font-bold text-primary">
                  +{points}
                  <span className="text-xs text-muted-foreground font-normal ml-0.5">
                    {unit}
                  </span>
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Tier Benefits */}
      <section data-ocid="loyalty.tiers_section">
        <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
          <Trophy className="h-5 w-5 text-primary" />
          Tier Benefits
        </h2>
        <div className="grid sm:grid-cols-2 gap-4">
          {TIERS.map((t) => (
            <Card
              key={t.key}
              className="bg-card border-border overflow-hidden"
              style={{ borderColor: `${t.color}35` }}
              data-ocid={`loyalty.tier_card.${t.key}`}
            >
              <div className="h-1 w-full" style={{ background: t.color }} />
              <CardHeader className="pb-2 pt-4">
                <CardTitle className="flex items-center gap-2 text-base">
                  <span className="text-2xl">{t.icon}</span>
                  <span style={{ color: t.color }}>{t.name}</span>
                  <span className="text-xs text-muted-foreground font-normal ml-auto">
                    {t.threshold === 0
                      ? "0+ pts"
                      : `${t.threshold.toLocaleString()}+ pts`}
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-0">
                <ul className="space-y-1.5">
                  {t.benefits.map((b) => (
                    <li key={b} className="flex items-start gap-2 text-sm">
                      <span
                        className="mt-0.5 text-xs"
                        style={{ color: t.color }}
                      >
                        ✦
                      </span>
                      <span className="text-muted-foreground">{b}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Leaderboard */}
      <section data-ocid="loyalty.leaderboard_section">
        <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
          <Trophy className="h-5 w-5 text-primary" />
          Top Loyalty Earners
        </h2>
        <Card className="bg-card border-border overflow-hidden">
          <div className="divide-y divide-border">
            {LEADERBOARD.map((entry, idx) => {
              const color = getTierColor(entry.tier);
              const icon = getTierIcon(entry.tier);
              return (
                <div
                  key={entry.username}
                  className="flex items-center gap-4 px-4 py-3 hover:bg-muted/30 transition-colors"
                  data-ocid={`loyalty.leaderboard_item.${idx + 1}`}
                >
                  {/* Rank */}
                  <span
                    className="w-7 text-center font-bold text-base shrink-0"
                    style={entry.rank <= 3 ? { color } : { color: "inherit" }}
                  >
                    {entry.rank <= 3
                      ? ["🥇", "🥈", "🥉"][entry.rank - 1]
                      : entry.rank}
                  </span>

                  {/* Avatar placeholder */}
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold shrink-0"
                    style={{ background: `${color}25`, color }}
                  >
                    {entry.username[0]}
                  </div>

                  {/* Username + tier */}
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm truncate">
                      {entry.username}
                    </p>
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <span>{icon}</span>
                      <span style={{ color }}>{getTierName(entry.tier)}</span>
                    </p>
                  </div>

                  {/* Points */}
                  <span
                    className="font-bold text-sm tabular-nums shrink-0"
                    style={{ color }}
                  >
                    {entry.points.toLocaleString()} pts
                  </span>
                </div>
              );
            })}
          </div>
        </Card>
      </section>
    </div>
  );
}
