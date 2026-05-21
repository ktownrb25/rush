import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Link } from "@tanstack/react-router";
import {
  Bot,
  Cpu,
  DollarSign,
  Globe,
  Radio,
  Shield,
  Star,
  Users,
  Video,
  Zap,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

const SECTIONS = [
  { id: "wp1", num: "01", title: "Executive Summary", icon: Zap },
  { id: "wp2", num: "02", title: "Platform Overview", icon: Globe },
  { id: "wp3", num: "03", title: "Technical Architecture", icon: Cpu },
  { id: "wp4", num: "04", title: "Live Streaming", icon: Radio },
  { id: "wp5", num: "05", title: "Video Platform", icon: Video },
  { id: "wp6", num: "06", title: "Social & Community", icon: Users },
  { id: "wp7", num: "07", title: "Creator Tools", icon: Bot },
  { id: "wp8", num: "08", title: "Monetization Model", icon: DollarSign },
  { id: "wp9", num: "09", title: "Safety & Compliance", icon: Shield },
  { id: "wp10", num: "10", title: "Platform Roadmap", icon: Star },
  { id: "wp11", num: "11", title: "Glossary", icon: Globe },
];

function Callout({
  label,
  children,
}: { label?: string; children: React.ReactNode }) {
  return (
    <div className="border-l-4 border-secondary bg-secondary/10 px-4 py-3 rounded-r-lg my-4">
      {label && (
        <p className="text-secondary font-semibold text-sm mb-1">{label}</p>
      )}
      <div className="text-sm text-muted-foreground">{children}</div>
    </div>
  );
}

function SectionHeading({
  num,
  title,
  id,
  Icon,
}: {
  num: string;
  title: string;
  id: string;
  Icon: React.ElementType;
}) {
  return (
    <h2
      id={id}
      className="flex items-center gap-3 text-2xl font-bold text-primary neon-glow-orange scroll-mt-24 mb-6"
    >
      <span className="flex items-center justify-center h-9 w-9 rounded-lg bg-primary/10 border border-primary/30 flex-shrink-0">
        <Icon className="h-4 w-4 text-primary" />
      </span>
      <span className="text-secondary font-mono text-base opacity-70">
        {num}
      </span>
      {title}
    </h2>
  );
}

function FeatureRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-start py-2 border-b border-border/30 last:border-0">
      <span className="text-muted-foreground text-sm font-medium w-1/2">
        {label}
      </span>
      <span className="text-foreground text-sm text-right w-1/2">{value}</span>
    </div>
  );
}

export default function WhitepaperPage() {
  const [activeSection, setActiveSection] = useState("wp1");
  const observerRef = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    const ids = SECTIONS.map((s) => s.id);
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter(Boolean) as HTMLElement[];
    observerRef.current?.disconnect();
    observerRef.current = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
            break;
          }
        }
      },
      { rootMargin: "-20% 0px -70% 0px" },
    );
    for (const el of elements) {
      observerRef.current?.observe(el);
    }
    return () => observerRef.current?.disconnect();
  }, []);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Hero banner */}
      <div className="bg-card border-b border-border/40 py-10">
        <div className="container max-w-6xl">
          <div className="flex items-start gap-4 mb-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10 border border-primary/30 flex-shrink-0">
              <Zap className="h-7 w-7 text-primary" />
            </div>
            <div>
              <div className="flex items-center gap-3 mb-1">
                <h1 className="text-4xl font-bold tracking-tight text-primary neon-glow-orange">
                  Rush Whitepaper
                </h1>
                <Badge
                  variant="outline"
                  className="border-secondary text-secondary text-xs"
                >
                  v2.0 — May 2026
                </Badge>
              </div>
              <p className="text-muted-foreground text-sm">
                Technical overview, feature documentation, and platform
                architecture
              </p>
            </div>
          </div>
          <p className="text-muted-foreground max-w-3xl text-sm leading-relaxed">
            This document provides a comprehensive reference for the Rush
            platform — covering architecture, features, monetization, safety
            systems, and development roadmap. It is intended for creators,
            developers, investors, and curious users.
          </p>
        </div>
      </div>

      {/* Creator & Founder Attribution */}
      <div className="container max-w-6xl pt-8 pb-2">
        <div
          className="relative rounded-xl border-2 border-primary/60 bg-card p-6 shadow-lg shadow-primary/10"
          data-ocid="whitepaper.creator_attribution.card"
        >
          <div className="absolute -top-3 left-6">
            <span className="inline-flex items-center rounded-full bg-primary px-3 py-0.5 text-xs font-bold uppercase tracking-wider text-primary-foreground shadow-sm">
              Founder
            </span>
          </div>
          <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <h2 className="text-xl font-bold text-foreground">
                Created & Founded by{" "}
                <span className="text-primary neon-glow-orange">
                  Corey M Tilton
                </span>
              </h2>
              <p className="text-sm text-muted-foreground max-w-2xl leading-relaxed">
                Rush — including its concept, platform design, technical
                architecture, and implementation — is the original intellectual
                property of Corey M Tilton. This platform, its features, and its
                underlying systems may not be copied, reproduced, or distributed
                in whole or in part without express written permission.
              </p>
            </div>
            <div className="flex-shrink-0 text-right">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Established
              </p>
              <p className="text-lg font-bold text-primary">2024</p>
            </div>
          </div>
        </div>
      </div>

      <div className="container max-w-6xl py-8">
        <div className="flex gap-8">
          {/* Sticky sidebar */}
          <aside className="hidden lg:block w-64 flex-shrink-0">
            <div className="sticky top-24">
              <ScrollArea className="h-[calc(100vh-8rem)]">
                <nav
                  className="pr-4 space-y-0.5"
                  aria-label="Whitepaper sections"
                >
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3 px-2">
                    Contents
                  </p>
                  {SECTIONS.map((s) => {
                    const Icon = s.icon;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => scrollTo(s.id)}
                        data-ocid={`whitepaper.nav.${s.id}`}
                        className={`w-full text-left flex items-center gap-2 px-2 py-1.5 rounded-md text-sm transition-colors ${
                          activeSection === s.id
                            ? "bg-primary/10 text-primary font-medium"
                            : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5 flex-shrink-0" />
                        <span className="font-mono text-xs opacity-60 w-5 flex-shrink-0">
                          {s.num}
                        </span>
                        <span className="truncate">{s.title}</span>
                      </button>
                    );
                  })}
                </nav>
              </ScrollArea>
            </div>
          </aside>

          {/* Main content */}
          <main
            className="flex-1 min-w-0 space-y-12"
            data-ocid="whitepaper.content"
          >
            {/* Section 1: Executive Summary */}
            <section>
              <SectionHeading
                id="wp1"
                num="01"
                title="Executive Summary"
                Icon={Zap}
              />
              <div className="space-y-4 text-muted-foreground">
                <Callout label="Vision">
                  Rush is the world's first fully on-chain streaming and social
                  media platform — built entirely on the Internet Computer
                  blockchain. No traditional servers. No centralized databases.
                  No gatekeepers.
                </Callout>
                <p>
                  Rush combines the live streaming experience of Twitch, the
                  short-form video discovery of TikTok, the long-form content
                  depth of YouTube, the community tools of Discord, and the
                  social networking of Facebook — all within a single,
                  decentralized platform powered by blockchain technology.
                </p>
                <p>
                  The key differentiators that set Rush apart from every
                  competing platform:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                  {[
                    {
                      title: "100% On-Chain",
                      desc: "All data stored on Internet Computer smart contracts — no AWS, no Google Cloud, no central point of failure.",
                    },
                    {
                      title: "Creator-First Revenue",
                      desc: "Creators keep 98% of all subscription and ad revenue. Rush takes only 2%.",
                    },
                    {
                      title: "Ultra-Low Latency 4K",
                      desc: "Sub-2-second live stream latency with 4K resolution support via RTMP, browser, and mobile.",
                    },
                    {
                      title: "Instant Monetization",
                      desc: "Every verified creator has immediate access to all monetization features — no thresholds, no waiting periods.",
                    },
                  ].map((item) => (
                    <div
                      key={item.title}
                      className="bg-card border border-border/40 rounded-xl p-4"
                    >
                      <p className="text-secondary font-semibold text-sm mb-1">
                        {item.title}
                      </p>
                      <p className="text-muted-foreground text-sm">
                        {item.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <Separator className="opacity-30" />

            {/* Section 2: Platform Overview */}
            <section>
              <SectionHeading
                id="wp2"
                num="02"
                title="Platform Overview"
                Icon={Globe}
              />
              <div className="space-y-4 text-muted-foreground">
                <h3 className="text-foreground font-semibold">
                  Mission Statement
                </h3>
                <p>
                  Rush's mission is to empower creators and build genuine
                  communities through transparent, fair, and
                  censorship-resistant media infrastructure. We believe the
                  future of content creation is decentralized, creator-owned,
                  and globally accessible without geographic or institutional
                  gatekeeping.
                </p>

                <h3 className="text-foreground font-semibold">Core Values</h3>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li>
                    <strong className="text-foreground">
                      Creator Sovereignty:
                    </strong>{" "}
                    Creators retain ownership of their content and the lion's
                    share of revenue.
                  </li>
                  <li>
                    <strong className="text-foreground">
                      Radical Transparency:
                    </strong>{" "}
                    Platform logic runs on open, auditable blockchain smart
                    contracts.
                  </li>
                  <li>
                    <strong className="text-foreground">
                      Community First:
                    </strong>{" "}
                    Features are built based on community feedback and creator
                    needs.
                  </li>
                  <li>
                    <strong className="text-foreground">
                      Accessible Innovation:
                    </strong>{" "}
                    Advanced tools available to every creator, regardless of
                    audience size.
                  </li>
                </ul>

                <h3 className="text-foreground font-semibold">
                  Target Audience
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-card border border-border/40 rounded-xl p-4">
                    <p className="text-primary font-semibold mb-2">Creators</p>
                    <ul className="text-sm space-y-1 list-disc list-inside ml-2">
                      <li>Gamers and esports athletes</li>
                      <li>Musicians and performing artists</li>
                      <li>Educators and tutorial creators</li>
                      <li>Lifestyle and travel content producers</li>
                      <li>Technology and coding streamers</li>
                    </ul>
                  </div>
                  <div className="bg-card border border-border/40 rounded-xl p-4">
                    <p className="text-secondary font-semibold mb-2">Viewers</p>
                    <ul className="text-sm space-y-1 list-disc list-inside ml-2">
                      <li>Gaming enthusiasts and fans</li>
                      <li>Social media natives (18–34)</li>
                      <li>Community-driven content consumers</li>
                      <li>Blockchain-native early adopters</li>
                      <li>Global audiences seeking diverse content</li>
                    </ul>
                  </div>
                </div>
              </div>
            </section>

            <Separator className="opacity-30" />

            {/* Section 3: Technical Architecture */}
            <section>
              <SectionHeading
                id="wp3"
                num="03"
                title="Technical Architecture"
                Icon={Cpu}
              />
              <div className="space-y-4 text-muted-foreground">
                <Callout label="Key Insight">
                  Rush runs 100% on the Internet Computer blockchain. No
                  traditional databases, no cloud servers, no WebSocket servers.
                  All state is stored in Motoko smart contracts called
                  "canisters."
                </Callout>

                <h3 className="text-foreground font-semibold">
                  Internet Computer (IC) Blockchain
                </h3>
                <p>
                  The Internet Computer is a public blockchain network developed
                  by DFINITY Foundation that can host full-stack applications
                  entirely on-chain. Unlike Ethereum or Solana which store only
                  financial transactions, the IC can store arbitrary data and
                  run general-purpose computation — making it suitable for
                  hosting a full social media platform.
                </p>

                <h3 className="text-foreground font-semibold">
                  Architecture Stack
                </h3>
                <div className="bg-card border border-border/40 rounded-xl p-4 space-y-1">
                  <FeatureRow
                    label="Backend Language"
                    value="Motoko (native IC language)"
                  />
                  <FeatureRow
                    label="Frontend"
                    value="React 19 + TypeScript + Tailwind CSS"
                  />
                  <FeatureRow
                    label="Data Storage"
                    value="Persistent canister memory (on-chain)"
                  />
                  <FeatureRow
                    label="Authentication"
                    value="Internet Identity (cryptographic, passwordless)"
                  />
                  <FeatureRow
                    label="Real-Time Updates"
                    value="Polling + React Query (no WebSockets)"
                  />
                  <FeatureRow
                    label="Video Storage"
                    value="IC Object Storage extension"
                  />
                  <FeatureRow
                    label="Camera Access"
                    value="IC Camera extension"
                  />
                  <FeatureRow
                    label="Deployment"
                    value="IC Network (no traditional hosting)"
                  />
                </div>

                <h3 className="text-foreground font-semibold">
                  Why Blockchain for Streaming?
                </h3>
                <p>
                  Traditional streaming platforms store user data in centralized
                  databases controlled by corporations. This creates risks: data
                  can be sold, altered, or deleted without user consent;
                  creators can be demonetized without recourse; content can be
                  censored by a single company decision. By building Rush on the
                  IC blockchain, we eliminate these single points of control.
                  Platform logic is transparent, data storage is verifiable, and
                  creator relationships are contractually enforced by code
                  rather than corporate policy.
                </p>

                <h3 className="text-foreground font-semibold">
                  Polling-Based Real-Time Updates
                </h3>
                <p>
                  Because the Internet Computer does not support persistent
                  server-sent connections (WebSockets), Rush implements
                  real-time functionality through efficient polling. React Query
                  manages the polling lifecycle, automatically refreshing live
                  chat, viewer counts, stream status, and notification feeds at
                  configurable intervals. Message throttling prevents excessive
                  load during high-traffic streams.
                </p>
              </div>
            </section>

            <Separator className="opacity-30" />

            {/* Section 4: Live Streaming */}
            <section>
              <SectionHeading
                id="wp4"
                num="04"
                title="Live Streaming"
                Icon={Radio}
              />
              <div className="space-y-4 text-muted-foreground">
                <h3 className="text-foreground font-semibold">
                  Streaming Methods
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {[
                    {
                      title: "RTMP (OBS/Streamlabs)",
                      desc: "Professional desktop streaming via unique stream key and RTMP ingest URL. Compatible with OBS Studio, Streamlabs Desktop, and any RTMP-capable encoder.",
                    },
                    {
                      title: "Browser Streaming",
                      desc: "Go live directly from any modern browser using WebRTC camera capture. No software installation required.",
                    },
                    {
                      title: "Mobile Camera",
                      desc: "One-tap mobile live streaming using the device's front or rear camera via the Rush mobile web app.",
                    },
                  ].map((item) => (
                    <div
                      key={item.title}
                      className="bg-card border border-border/40 rounded-xl p-4"
                    >
                      <p className="text-primary font-semibold text-sm mb-2">
                        {item.title}
                      </p>
                      <p className="text-sm">{item.desc}</p>
                    </div>
                  ))}
                </div>

                <h3 className="text-foreground font-semibold">
                  Stream Key Management
                </h3>
                <p>
                  Each Rush creator receives a unique, cryptographically
                  generated stream key tied to their Internet Identity
                  principal. Stream keys can be regenerated at any time from the
                  Creator Dashboard. The RTMP ingest URL and stream key are
                  displayed in the RTMP Setup panel and can be copied directly
                  into OBS, Streamlabs, or any RTMP-compatible broadcast
                  software.
                </p>

                <h3 className="text-foreground font-semibold">Video Quality</h3>
                <div className="bg-card border border-border/40 rounded-xl p-4">
                  <FeatureRow
                    label="Maximum Live Resolution"
                    value="4K (3840×2160)"
                  />
                  <FeatureRow
                    label="Viewer Quality Options"
                    value="480p, 720p, 1080p, 4K"
                  />
                  <FeatureRow
                    label="Target Latency"
                    value="Sub-2 seconds (ultra-low latency mode)"
                  />
                  <FeatureRow
                    label="Mobile Camera"
                    value="HD (front/rear switching)"
                  />
                </div>

                <h3 className="text-foreground font-semibold">
                  Advanced Streaming Features
                </h3>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li>
                    <strong className="text-foreground">Co-Streaming:</strong>{" "}
                    Invite up to 3 additional verified creators to join your
                    live stream simultaneously. Each co-host's video feed is
                    mixed into the unified stream view.
                  </li>
                  <li>
                    <strong className="text-foreground">Raids:</strong> At the
                    end of your stream, send your entire live audience to
                    another creator's channel with a single click. Raid
                    notifications appear prominently in the destination stream's
                    chat.
                  </li>
                  <li>
                    <strong className="text-foreground">
                      Custom Sound Alerts:
                    </strong>{" "}
                    Upload custom audio clips that trigger when viewers
                    subscribe, cheer, or perform other supported interactions
                    during your live stream.
                  </li>
                  <li>
                    <strong className="text-foreground">
                      Live Status Sync:
                    </strong>{" "}
                    Platform live status updates within 3 seconds of RTMP
                    connection being established or terminated.
                  </li>
                  <li>
                    <strong className="text-foreground">Theater Mode:</strong>{" "}
                    Viewers can expand any live stream player to full-screen
                    cinematic view with dimmed background.
                  </li>
                  <li>
                    <strong className="text-foreground">
                      Picture-in-Picture:
                    </strong>{" "}
                    Keep watching a live stream in a floating overlay while
                    browsing other parts of Rush.
                  </li>
                </ul>
              </div>
            </section>

            <Separator className="opacity-30" />

            {/* Section 5: Video Platform */}
            <section>
              <SectionHeading
                id="wp5"
                num="05"
                title="Video Platform"
                Icon={Video}
              />
              <div className="space-y-4 text-muted-foreground">
                <h3 className="text-foreground font-semibold">Content Types</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-card border border-border/40 rounded-xl p-4">
                    <p className="text-primary font-semibold mb-2">
                      Short-Form Videos
                    </p>
                    <p className="text-sm">
                      TikTok-style vertical videos for quick engagement. Appears
                      in the Shorts feed with algorithm-driven discovery. Ideal
                      for highlights, announcements, and viral moments.
                    </p>
                  </div>
                  <div className="bg-card border border-border/40 rounded-xl p-4">
                    <p className="text-secondary font-semibold mb-2">
                      Long-Form Videos
                    </p>
                    <p className="text-sm">
                      Full-length video content for tutorials, vlogs, full game
                      sessions, and documentary-style content. Supports ad
                      monetization and quality selection.
                    </p>
                  </div>
                </div>

                <h3 className="text-foreground font-semibold">
                  Discovery Algorithm
                </h3>
                <p>
                  Rush's For-You algorithm surfaces content using a multi-factor
                  scoring system that weights: watch completion rate (40%),
                  explicit engagement actions (likes, comments, shares — 30%),
                  recency (15%), and viewer preference history (15%). The
                  algorithm intentionally avoids pure follower-count bias,
                  giving emerging creators equal opportunity for discovery.
                </p>

                <h3 className="text-foreground font-semibold">
                  Video Features
                </h3>
                <div className="bg-card border border-border/40 rounded-xl p-4">
                  <FeatureRow
                    label="Quality Selector"
                    value="480p, 720p, 1080p, 4K"
                  />
                  <FeatureRow
                    label="Playback Speed"
                    value="0.5×, 0.75×, 1×, 1.25×, 1.5×, 2×"
                  />
                  <FeatureRow
                    label="Theater Mode"
                    value="Full-screen with dimmed background"
                  />
                  <FeatureRow
                    label="Picture-in-Picture"
                    value="Float video while browsing Rush"
                  />
                  <FeatureRow
                    label="Watch History"
                    value="Permanent, most recent first, 90-day expiry"
                  />
                  <FeatureRow
                    label="Bookmarks"
                    value="Save any video for later viewing"
                  />
                </div>
              </div>
            </section>

            <Separator className="opacity-30" />

            {/* Section 6: Social & Community */}
            <section>
              <SectionHeading
                id="wp6"
                num="06"
                title="Social & Community"
                Icon={Users}
              />
              <div className="space-y-4 text-muted-foreground">
                <h3 className="text-foreground font-semibold">Friend System</h3>
                <p>
                  Rush's friend system allows users to build a personal social
                  graph separate from follower relationships. Send and receive
                  friend requests, manage your friends list, view friends'
                  activity status, and see what your friends are watching or
                  streaming in real time. Friend connections are mutual and must
                  be accepted by the recipient.
                </p>

                <h3 className="text-foreground font-semibold">Groups</h3>
                <p>
                  Create or join interest-based groups centered around games,
                  genres, or communities. Group creation includes a game
                  selector powered by the combined IGDB and RAWG databases,
                  displaying cover art and platform information with visual
                  source indicators. Groups support: community posts and
                  reactions, member management, moderator roles, dedicated
                  content feeds, and join/leave controls.
                </p>

                <h3 className="text-foreground font-semibold">Newsfeed</h3>
                <p>
                  The Rush Newsfeed aggregates activity from your followed
                  creators, friends, and joined groups into a single unified
                  timeline. The feed surfaces: new video uploads, live stream
                  announcements, group posts, social interactions, and platform
                  announcements. The algorithm weights recency and relationship
                  strength to keep the feed relevant and noise-free.
                </p>

                <h3 className="text-foreground font-semibold">
                  Reactions System
                </h3>
                <p>
                  Rush supports multi-type reactions (like, love, and additional
                  reaction types) on all content: live streams, uploaded videos,
                  short clips, social posts, and group content. Reaction counts
                  display in real time during live streams via the polling
                  infrastructure. Reactions are lightweight operations optimized
                  for high concurrency during popular events.
                </p>

                <h3 className="text-foreground font-semibold">Live Chat</h3>
                <p>
                  Real-time chat during live streams uses efficient polling to
                  deliver messages with minimal latency. Chat messages are
                  stored on-chain and associated with the sender's profile,
                  including their loyalty badge tier. During high-traffic
                  streams, automatic message throttling prevents system overload
                  while maintaining a smooth chat experience. Co-streams display
                  a unified chat across all participating creators' audiences.
                </p>

                <h3 className="text-foreground font-semibold">
                  Viewer Loyalty Badges
                </h3>
                <div className="bg-card border border-border/40 rounded-xl p-4">
                  <FeatureRow
                    label="Bronze"
                    value="Entry-level engagement (views + interactions)"
                  />
                  <FeatureRow
                    label="Silver"
                    value="Regular viewer with sustained engagement"
                  />
                  <FeatureRow
                    label="Gold"
                    value="Highly engaged viewer with long watch history"
                  />
                  <FeatureRow
                    label="Platinum"
                    value="Top-tier dedicated community member"
                  />
                </div>
                <p>
                  Badges appear next to usernames in live chat, in comment
                  sections, and on user profiles. They are awarded automatically
                  based on cumulative engagement scores and do not expire once
                  earned.
                </p>

                <h3 className="text-foreground font-semibold">Watch Parties</h3>
                <p>
                  Watch Parties allow groups of viewers to experience a live
                  stream or video together with a synchronized shared chat. All
                  Watch Party members see the same content simultaneously,
                  creating a communal viewing experience similar to watching
                  together in person.
                </p>
              </div>
            </section>

            <Separator className="opacity-30" />

            {/* Section 7: Creator Tools */}
            <section>
              <SectionHeading
                id="wp7"
                num="07"
                title="Creator Tools"
                Icon={Bot}
              />
              <div className="space-y-4 text-muted-foreground">
                <h3 className="text-foreground font-semibold">
                  Creator Dashboard
                </h3>
                <p>
                  The Rush Creator Dashboard is the central hub for all creator
                  management activities. It provides: stream setup (RTMP and
                  browser), stream key management, channel analytics, subscriber
                  management, monetization settings, and access to AI-powered
                  tools.
                </p>

                <h3 className="text-foreground font-semibold">Analytics</h3>
                <p>
                  Rush provides comprehensive real-time and historical analytics
                  to creators including: live viewer count, peak concurrent
                  viewers, average watch duration, chat message rate, subscriber
                  growth over time, revenue breakdown by source, geographic
                  viewer distribution, and engagement rate by content type.
                </p>

                <h3 className="text-foreground font-semibold">
                  Stream Highlights & Clips
                </h3>
                <p>
                  Creators can mark key moments during live streams with a
                  single click to create stream highlights. After the stream,
                  these markers become shareable clips accessible from the Clips
                  page and the creator's profile. Clips support the same player
                  features as full videos including quality selection and
                  theater mode.
                </p>

                <h3 className="text-foreground font-semibold">
                  AI-Powered Tools
                </h3>
                <Callout label="AI Suite">
                  Rush's integrated AI tools are available to all creators at no
                  additional cost.
                </Callout>
                <div className="space-y-3">
                  <div className="bg-card border border-border/40 rounded-xl p-4">
                    <p className="text-primary font-semibold mb-1">
                      AI Auto-Clips
                    </p>
                    <p className="text-sm">
                      Automatically detects high-engagement moments in your
                      stream (chat spikes, viewer count jumps, reaction bursts)
                      and generates shareable clips without any manual action
                      from the creator.
                    </p>
                  </div>
                  <div className="bg-card border border-border/40 rounded-xl p-4">
                    <p className="text-primary font-semibold mb-1">
                      AI Stream Assistant
                    </p>
                    <p className="text-sm">
                      Real-time suggestions for stream titles and tags based on
                      your content category and trending topics. Integrated
                      toxicity detection in live chat alerts creators to
                      problematic messages before they escalate.
                    </p>
                  </div>
                  <div className="bg-card border border-border/40 rounded-xl p-4">
                    <p className="text-primary font-semibold mb-1">
                      AI Content Coach
                    </p>
                    <p className="text-sm">
                      Post-stream performance reports summarizing what worked
                      and what didn't. Actionable suggestions for improving
                      thumbnails, titles, stream scheduling, and content variety
                      based on your analytics history.
                    </p>
                  </div>
                </div>

                <h3 className="text-foreground font-semibold">
                  Simulcast Panel
                </h3>
                <p>
                  Send your Rush stream simultaneously to Twitch, YouTube, and
                  Kick with the simulcast panel in the Creator Dashboard.
                  Configure separate stream keys for each destination platform
                  and manage all simulcast connections from a single interface.
                </p>

                <h3 className="text-foreground font-semibold">
                  Event Calendar
                </h3>
                <p>
                  Schedule upcoming streams, announce events, and let your
                  community add them to their personal calendars. Scheduled
                  events appear in the platform-wide Events feed and are
                  promoted to your followers via notifications.
                </p>
              </div>
            </section>

            <Separator className="opacity-30" />

            {/* Section 8: Monetization */}
            <section>
              <SectionHeading
                id="wp8"
                num="08"
                title="Monetization Model"
                Icon={DollarSign}
              />
              <div className="space-y-4 text-muted-foreground">
                <Callout label="Rush Creator Economics">
                  <strong>98% of all revenue goes to creators.</strong> Rush
                  keeps only 2% to sustain infrastructure. This is among the
                  highest creator revenue shares of any major streaming
                  platform.
                </Callout>

                <h3 className="text-foreground font-semibold">
                  Revenue Sources
                </h3>
                <div className="bg-card border border-border/40 rounded-xl p-4">
                  <FeatureRow
                    label="Channel Subscriptions"
                    value="$3.99/month — 98% creator / 2% platform"
                  />
                  <FeatureRow
                    label="Ad Revenue Share"
                    value="Long-form videos — 98% creator / 2% platform"
                  />
                  <FeatureRow
                    label="View-Based Payouts"
                    value="Engagement-weighted — monthly disbursement"
                  />
                  <FeatureRow
                    label="Subscriber Ad-Free Benefit"
                    value="Live streams ad-free for all subscribers"
                  />
                </div>

                <h3 className="text-foreground font-semibold">
                  Payout Infrastructure
                </h3>
                <p>
                  Rush processes creator payouts through three third-party
                  payment networks: PayPal, CashApp, and direct bank transfer
                  (ACH/wire). Payouts are processed monthly within the first
                  five business days of each calendar month for the prior
                  month's earnings. Minimum payout threshold: $50.00.
                  Sub-threshold earnings roll over to the following month.
                </p>

                <h3 className="text-foreground font-semibold">
                  Instant Eligibility
                </h3>
                <p>
                  There are no artificial barriers to monetization on Rush.
                  Every verified creator has immediate access to subscriptions,
                  ad revenue sharing, and payout methods from day one. There are
                  no follower minimums, view count thresholds, or review waiting
                  periods.
                </p>

                <h3 className="text-foreground font-semibold">
                  Payout Security
                </h3>
                <p>
                  All financial information is processed through PCI-compliant
                  third-party payment processors. Rush does not store raw
                  financial credentials. Payout transactions are logged on-chain
                  for full transparency and auditability. Suspicious payout
                  activity triggers automatic holds pending manual review.
                </p>
              </div>
            </section>

            <Separator className="opacity-30" />

            {/* Section 9: Safety */}
            <section>
              <SectionHeading
                id="wp9"
                num="09"
                title="Safety & Compliance"
                Icon={Shield}
              />
              <div className="space-y-4 text-muted-foreground">
                <h3 className="text-foreground font-semibold">
                  Content Moderation
                </h3>
                <p>
                  Rush employs a multi-layer moderation system combining
                  automated AI detection and human moderator review. Automated
                  systems scan for: known CSAM hashes (PhotoDNA integration),
                  spam patterns, known malware URLs, keyword-based hate speech
                  detection, and unusual engagement patterns indicative of bot
                  activity.
                </p>

                <h3 className="text-foreground font-semibold">
                  Reporting System
                </h3>
                <p>
                  Every piece of content on Rush — videos, streams, comments,
                  posts, profiles — has a built-in report button. Reports are
                  triaged by severity: reports involving potential illegal
                  content (CSAM, threats of violence) are escalated to human
                  moderators within 1 hour. General conduct violations are
                  reviewed within 48 hours.
                </p>

                <h3 className="text-foreground font-semibold">
                  DMCA Compliance
                </h3>
                <p>
                  Rush implements the full DMCA takedown, counter-notice, and
                  repeat infringer workflow as required by 17 U.S.C. § 512.
                  Three valid takedowns within 12 months results in permanent
                  account termination. False takedown notices from copyright
                  claimants are tracked and abusive filers are blocked from
                  future submissions.
                </p>

                <h3 className="text-foreground font-semibold">
                  GDPR & Privacy
                </h3>
                <p>
                  Rush is fully GDPR-compliant for EEA users. Users can exercise
                  data rights (access, portability, erasure, restriction)
                  through their account Privacy Settings. Rush's legal basis for
                  data processing is: contract performance for core platform
                  features, legitimate interest for abuse prevention, and
                  consent for optional personalization features.
                </p>

                <h3 className="text-foreground font-semibold">
                  Age Verification
                </h3>
                <p>
                  Rush enforces a minimum age requirement of 13 years. Users who
                  are suspected of being under 13 based on self-disclosed age or
                  behavioral signals are subject to immediate account review and
                  potential termination. Mature (18+) content requires users to
                  confirm their age and creators to explicitly label their
                  content with the appropriate maturity rating.
                </p>

                <h3 className="text-foreground font-semibold">
                  Admin Moderation Tools
                </h3>
                <p>
                  Platform administrators have access to a dedicated Moderation
                  Dashboard providing: real-time flagged content review queue,
                  user account management (suspension, ban, reinstatement),
                  content removal tools, escalation audit logs, and automated
                  enforcement rule configuration.
                </p>
              </div>
            </section>

            <Separator className="opacity-30" />

            {/* Section 10: Roadmap */}
            <section>
              <SectionHeading
                id="wp10"
                num="10"
                title="Platform Roadmap"
                Icon={Star}
              />
              <div className="space-y-4 text-muted-foreground">
                <p>
                  Rush is actively developed with new features and improvements
                  shipped on an ongoing basis. The following roadmap reflects
                  our current development priorities and community feedback.
                </p>

                <h3 className="text-foreground font-semibold">
                  Near-Term (Next 3 Months)
                </h3>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li>Native mobile app for iOS and Android (React Native)</li>
                  <li>
                    Enhanced stream quality adaptive bitrate (ABR) switching
                  </li>
                  <li>
                    Creator subscription gifting (gift a subscription to another
                    viewer)
                  </li>
                  <li>Group watch party with synchronized video playback</li>
                  <li>Advanced analytics with heatmap visualizations</li>
                </ul>

                <h3 className="text-foreground font-semibold">
                  Medium-Term (3–9 Months)
                </h3>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li>
                    Rush Creator Fund — additional direct payments to
                    top-performing creators
                  </li>
                  <li>Virtual events and ticketed live streams</li>
                  <li>On-chain NFT badges and exclusive content access</li>
                  <li>Creator marketplace for digital goods and merchandise</li>
                  <li>
                    Enhanced AI dubbing and automatic subtitles in 20+ languages
                  </li>
                </ul>

                <h3 className="text-foreground font-semibold">
                  Long-Term Vision
                </h3>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li>
                    Decentralized governance — Rush DAO for platform policy
                    decisions
                  </li>
                  <li>
                    Rush Token (RSH) — utility token for platform interactions
                    and creator tips
                  </li>
                  <li>
                    Open API for third-party integrations and developer
                    ecosystem
                  </li>
                  <li>Global content licensing marketplace</li>
                </ul>

                <Callout label="Community Feedback">
                  Rush roadmap priorities are heavily influenced by creator and
                  community feedback. Feature requests can be submitted through
                  the platform's Feedback system, and the most-requested
                  features are fast-tracked for development.
                </Callout>
              </div>
            </section>

            <Separator className="opacity-30" />

            {/* Section 11: Glossary */}
            <section>
              <SectionHeading
                id="wp11"
                num="11"
                title="Glossary"
                Icon={Globe}
              />
              <div className="space-y-2">
                {[
                  {
                    term: "Internet Computer (IC)",
                    def: "A public blockchain network by DFINITY Foundation that hosts full-stack applications entirely on-chain, without traditional servers.",
                  },
                  {
                    term: "Motoko",
                    def: "The native programming language for the Internet Computer, used for Rush's backend smart contracts (canisters).",
                  },
                  {
                    term: "Canister",
                    def: "A smart contract on the Internet Computer that stores data and executes logic. Rush's backend consists of multiple canisters.",
                  },
                  {
                    term: "Principal ID",
                    def: "A user's unique cryptographic identity on the Internet Computer, derived from their Internet Identity authentication credentials.",
                  },
                  {
                    term: "RTMP",
                    def: "Real-Time Messaging Protocol. A protocol used by streaming software (OBS, Streamlabs) to send live video to a streaming platform.",
                  },
                  {
                    term: "HLS",
                    def: "HTTP Live Streaming. An adaptive streaming protocol used to deliver live and recorded video to viewers in web browsers.",
                  },
                  {
                    term: "WebRTC",
                    def: "Web Real-Time Communication. A browser API that allows real-time peer-to-peer audio and video streaming directly from a browser or mobile device.",
                  },
                  {
                    term: "Stream Key",
                    def: "A unique authentication token that creators enter into their broadcasting software to authorize and authenticate their live stream to Rush.",
                  },
                  {
                    term: "IGDB",
                    def: "Internet Games Database — a comprehensive game database operated by Twitch Interactive, used by Rush for game category and cover art data.",
                  },
                  {
                    term: "RAWG",
                    def: "An independent game discovery platform and database API used by Rush as a supplementary source of game metadata.",
                  },
                  {
                    term: "Internet Identity",
                    def: "DFINITY's cryptographic authentication service for the Internet Computer, providing passwordless login using device biometrics or security keys.",
                  },
                  {
                    term: "DMCA",
                    def: "Digital Millennium Copyright Act. US copyright law that governs online platforms' obligations for copyright infringement, including takedown procedures.",
                  },
                  {
                    term: "GDPR",
                    def: "General Data Protection Regulation. European Union data privacy law governing the collection, storage, and processing of personal data of EU residents.",
                  },
                  {
                    term: "Co-streaming",
                    def: "A feature allowing multiple Rush creators to broadcast together, combining their video feeds and audiences in a single shared live stream.",
                  },
                  {
                    term: "Raid",
                    def: "An action where a creator, at the end of their live stream, redirects their entire live audience to another creator's channel.",
                  },
                  {
                    term: "ABR",
                    def: "Adaptive Bitrate Streaming. A technique that adjusts video quality in real time based on the viewer's available network bandwidth.",
                  },
                ].map(({ term, def }) => (
                  <div
                    key={term}
                    className="flex gap-4 py-3 border-b border-border/20 last:border-0"
                  >
                    <span className="text-primary font-semibold text-sm w-44 flex-shrink-0">
                      {term}
                    </span>
                    <span className="text-muted-foreground text-sm">{def}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* Footer callout */}
            <div className="bg-primary/10 border border-primary/30 rounded-xl p-6 flex items-start gap-4">
              <Zap className="h-6 w-6 text-primary flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-foreground mb-1">
                  Ready to create on Rush?
                </p>
                <p className="text-sm text-muted-foreground">
                  Every creator has instant access to all features and
                  monetization. No follower minimums, no waiting periods. For
                  platform rules and legal terms, see the{" "}
                  <Link to="/terms" className="text-secondary hover:underline">
                    Terms of Service
                  </Link>
                  .
                </p>
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
