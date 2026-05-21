import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Link } from "@tanstack/react-router";
import {
  BookOpen,
  Globe,
  Heart,
  Lightbulb,
  Rocket,
  Shield,
  Star,
  Users,
  Zap,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

const SECTIONS = [
  { id: "a1", num: "01", title: "Creator & Founder", icon: Star },
  { id: "a2", num: "02", title: "Vision", icon: Lightbulb },
  { id: "a3", num: "03", title: "Mission", icon: Rocket },
  { id: "a4", num: "04", title: "Platform Values", icon: Heart },
  { id: "a5", num: "05", title: "Platform History", icon: BookOpen },
  { id: "a6", num: "06", title: "Intellectual Property", icon: Shield },
];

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

function ValueCard({
  title,
  description,
  icon: Icon,
}: {
  title: string;
  description: string;
  icon: React.ElementType;
}) {
  return (
    <div className="bg-card border border-border/40 rounded-xl p-5 space-y-2">
      <div className="flex items-center gap-2">
        <Icon className="h-5 w-5 text-primary" />
        <h3 className="font-semibold text-foreground">{title}</h3>
      </div>
      <p className="text-sm text-muted-foreground leading-relaxed">
        {description}
      </p>
    </div>
  );
}

export default function AboutPage() {
  const [activeSection, setActiveSection] = useState("a1");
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
              <Globe className="h-7 w-7 text-primary" />
            </div>
            <div>
              <h1 className="text-4xl font-bold tracking-tight text-primary neon-glow-orange">
                About Rush
              </h1>
              <p className="text-muted-foreground text-sm mt-1">
                The next-generation streaming and social platform built on the
                Internet Computer
              </p>
            </div>
          </div>
          <p className="text-muted-foreground max-w-3xl text-sm leading-relaxed">
            Rush is the world&apos;s first fully on-chain live streaming and
            social media platform — combining the best of Twitch, YouTube,
            TikTok, Discord, and Facebook into a single decentralized
            experience. Learn more about who built Rush, why it exists, and
            where it&apos;s headed.
          </p>
        </div>
      </div>

      {/* Creator & Founder Attribution */}
      <div className="container max-w-6xl pt-8 pb-2">
        <div
          className="relative rounded-xl border-2 border-primary/60 bg-card p-6 shadow-lg shadow-primary/10"
          data-ocid="about.creator_attribution.card"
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
                <nav className="pr-4 space-y-0.5" aria-label="About sections">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3 px-2">
                    Sections
                  </p>
                  {SECTIONS.map((s) => {
                    const Icon = s.icon;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => scrollTo(s.id)}
                        data-ocid={`about.nav.${s.id}`}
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
          <main className="flex-1 min-w-0 space-y-12" data-ocid="about.content">
            {/* Section 1: Creator & Founder */}
            <section>
              <SectionHeading
                id="a1"
                num="01"
                title="Creator & Founder"
                Icon={Star}
              />
              <div className="space-y-4 text-muted-foreground">
                <p>
                  Rush was conceived, designed, and built by{" "}
                  <strong className="text-primary">Corey M Tilton</strong>, the
                  original creator and founder of the platform. From the
                  earliest concept sketches to the fully functional
                  decentralized application running on the Internet Computer,
                  every aspect of Rush reflects a singular vision: to build a
                  streaming and social platform that puts creators first.
                </p>
                <p>
                  Corey M Tilton founded Rush in{" "}
                  <strong className="text-foreground">2024</strong> with the
                  goal of creating a platform free from the constraints of
                  traditional centralized infrastructure. By leveraging the
                  Internet Computer blockchain, Rush eliminates the need for
                  traditional servers, centralized databases, and corporate
                  gatekeepers — giving creators true ownership of their content
                  and communities.
                </p>
                <div className="bg-card border border-border/40 rounded-xl p-5">
                  <h3 className="text-foreground font-semibold mb-2">
                    Founder&apos;s Statement
                  </h3>
                  <p className="text-sm italic leading-relaxed">
                    &quot;I built Rush because I believe creators deserve
                    better. Better revenue shares. Better tools. Better
                    communities. And most importantly — better ownership of what
                    they create. Rush isn&apos;t just another streaming
                    platform. It&apos;s a movement toward a future where
                    creators control their own destiny, powered by decentralized
                    technology that works for people, not corporations.&quot;
                  </p>
                  <p className="text-sm text-primary font-semibold mt-3">
                    — Corey M Tilton, Founder & Creator of Rush
                  </p>
                </div>
              </div>
            </section>

            <Separator className="opacity-30" />

            {/* Section 2: Vision */}
            <section>
              <SectionHeading
                id="a2"
                num="02"
                title="Vision"
                Icon={Lightbulb}
              />
              <div className="space-y-4 text-muted-foreground">
                <p>
                  Rush envisions a world where content creation is truly
                  decentralized — where creators own their audiences, their
                  content, and their revenue streams without intermediaries
                  taking the majority share. We believe the future of media is
                  on-chain, transparent, and community-governed.
                </p>
                <p>
                  Our vision is to become the definitive platform for live
                  streaming and social media on the Internet Computer — a
                  one-stop destination that rivals Twitch for streaming, YouTube
                  for long-form video, TikTok for short-form discovery, Discord
                  for community, and Facebook for social networking — all within
                  a single, unified ecosystem that respects user privacy and
                  creator sovereignty.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                  <div className="bg-card border border-border/40 rounded-xl p-4">
                    <p className="text-secondary font-semibold text-sm mb-1">
                      Decentralized by Design
                    </p>
                    <p className="text-muted-foreground text-sm">
                      No single point of failure. No corporate control. All
                      platform logic runs on transparent, auditable blockchain
                      smart contracts.
                    </p>
                  </div>
                  <div className="bg-card border border-border/40 rounded-xl p-4">
                    <p className="text-secondary font-semibold text-sm mb-1">
                      Creator Sovereignty
                    </p>
                    <p className="text-muted-foreground text-sm">
                      Creators keep 98% of revenue. No arbitrary demonetization.
                      No algorithmic suppression. Full ownership of content and
                      community.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            <Separator className="opacity-30" />

            {/* Section 3: Mission */}
            <section>
              <SectionHeading id="a3" num="03" title="Mission" Icon={Rocket} />
              <div className="space-y-4 text-muted-foreground">
                <p>
                  Rush&apos;s mission is to empower creators and build genuine
                  communities through transparent, fair, and
                  censorship-resistant media infrastructure. We are committed
                  to:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li>
                    <strong className="text-foreground">
                      Democratizing monetization
                    </strong>{" "}
                    — Every verified creator has instant access to all
                    monetization tools with no follower minimums, view
                    thresholds, or waiting periods.
                  </li>
                  <li>
                    <strong className="text-foreground">
                      Building genuine community
                    </strong>{" "}
                    — Tools for friends, groups, co-streaming, raids, and
                    real-time interaction that foster authentic connections.
                  </li>
                  <li>
                    <strong className="text-foreground">
                      Protecting creator rights
                    </strong>{" "}
                    — Transparent policies, fair moderation, and on-chain
                    accountability that treats creators as partners, not
                    products.
                  </li>
                  <li>
                    <strong className="text-foreground">
                      Driving innovation
                    </strong>{" "}
                    — AI-powered tools, advanced analytics, and cutting-edge
                    streaming technology available to every creator regardless
                    of audience size.
                  </li>
                </ul>
              </div>
            </section>

            <Separator className="opacity-30" />

            {/* Section 4: Platform Values */}
            <section>
              <SectionHeading
                id="a4"
                num="04"
                title="Platform Values"
                Icon={Heart}
              />
              <div className="space-y-4 text-muted-foreground">
                <p>
                  The following core values guide every decision we make at Rush
                  — from product development to community policy:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <ValueCard
                    title="Creator-First"
                    description="Every feature, policy, and business decision starts with one question: does this help creators succeed? If the answer is no, we don't build it."
                    icon={Star}
                  />
                  <ValueCard
                    title="Community"
                    description="Rush is built by and for communities. We believe the strongest platforms are those that foster genuine human connection, not just passive consumption."
                    icon={Users}
                  />
                  <ValueCard
                    title="Security"
                    description="User data, creator content, and financial transactions are protected by the cryptographic security of the Internet Computer blockchain."
                    icon={Shield}
                  />
                  <ValueCard
                    title="Innovation"
                    description="We push the boundaries of what's possible on-chain — from AI-powered creator tools to ultra-low latency streaming, all without traditional servers."
                    icon={Zap}
                  />
                  <ValueCard
                    title="Decentralization"
                    description="No single entity controls Rush. Platform logic is transparent, data is verifiable, and creator relationships are enforced by code, not corporate policy."
                    icon={Globe}
                  />
                  <ValueCard
                    title="Transparency"
                    description="Open algorithms, clear monetization terms, and auditable smart contracts mean creators always know how the platform works and where their money goes."
                    icon={Lightbulb}
                  />
                </div>
              </div>
            </section>

            <Separator className="opacity-30" />

            {/* Section 5: Platform History */}
            <section>
              <SectionHeading
                id="a5"
                num="05"
                title="Platform History"
                Icon={BookOpen}
              />
              <div className="space-y-4 text-muted-foreground">
                <p>
                  Rush has evolved significantly since its founding. Here&apos;s
                  a brief look at the platform&apos;s journey:
                </p>
                <div className="space-y-4">
                  <div className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className="h-3 w-3 rounded-full bg-primary" />
                      <div className="w-0.5 flex-1 bg-primary/30" />
                    </div>
                    <div className="pb-4">
                      <p className="text-sm font-semibold text-primary">
                        2024 — Foundation
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">
                        Corey M Tilton conceives and begins building Rush as a
                        fully on-chain streaming platform on the Internet
                        Computer. The core architecture is established using
                        Motoko smart contracts.
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className="h-3 w-3 rounded-full bg-primary" />
                      <div className="w-0.5 flex-1 bg-primary/30" />
                    </div>
                    <div className="pb-4">
                      <p className="text-sm font-semibold text-primary">
                        2025 — Core Features
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">
                        Live streaming (browser, mobile, and RTMP), video
                        uploads (short and long-form), social features (friends,
                        groups, newsfeed), and creator monetization tools are
                        launched.
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className="h-3 w-3 rounded-full bg-primary" />
                      <div className="w-0.5 flex-1 bg-primary/30" />
                    </div>
                    <div className="pb-4">
                      <p className="text-sm font-semibold text-primary">
                        2026 — Platform Maturity
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">
                        AI-powered creator tools, advanced analytics, community
                        forum, feedback systems, loyalty badges, and
                        comprehensive legal frameworks (Terms, Privacy,
                        Whitepaper) are released. Rush reaches feature parity
                        with major centralized platforms while maintaining its
                        decentralized ethos.
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className="h-3 w-3 rounded-full bg-secondary" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-secondary">
                        Future — Decentralized Governance
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">
                        Rush DAO for platform policy decisions, Rush Token (RSH)
                        for utility and creator tips, and an open API for
                        third-party integrations.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <Separator className="opacity-30" />

            {/* Section 6: Intellectual Property */}
            <section>
              <SectionHeading
                id="a6"
                num="06"
                title="Intellectual Property"
                Icon={Shield}
              />
              <div className="space-y-4 text-muted-foreground">
                <p>
                  Rush — including its name, branding, platform design,
                  technical architecture, software code, and all associated
                  intellectual property — was created and founded by{" "}
                  <strong className="text-primary">Corey M Tilton</strong>. This
                  platform and its underlying systems may not be copied,
                  reproduced, modified, distributed, or used in whole or in part
                  without express written permission from the founder.
                </p>
                <div className="bg-card border border-border/40 rounded-xl p-5">
                  <h3 className="text-foreground font-semibold mb-2">
                    Intellectual Property Notice
                  </h3>
                  <p className="text-sm leading-relaxed">
                    The Rush platform, its concept, design, implementation, and
                    all related materials are the original intellectual property
                    of Corey M Tilton, established in 2024. Any unauthorized
                    reproduction, distribution, or creation of derivative works
                    based on Rush is strictly prohibited. For licensing
                    inquiries or partnership opportunities, please{" "}
                    <Link
                      to="/contact"
                      className="text-secondary hover:underline"
                    >
                      contact us
                    </Link>{" "}
                    through the platform&apos;s support system.
                  </p>
                </div>
                <p>
                  The Rush name, wordmark, logos, and associated marks are
                  trademarks of the platform. Unauthorized use of Rush branding
                  in any context that could cause consumer confusion or
                  disparage the brand is prohibited.
                </p>
                <p>
                  For the full intellectual property terms, please refer to the{" "}
                  <Link to="/terms" className="text-secondary hover:underline">
                    Terms of Service
                  </Link>{" "}
                  and{" "}
                  <Link
                    to="/whitepaper"
                    className="text-secondary hover:underline"
                  >
                    Whitepaper
                  </Link>
                  .
                </p>
              </div>
            </section>

            {/* Footer callout */}
            <div className="bg-primary/10 border border-primary/30 rounded-xl p-6 flex items-start gap-4">
              <Zap className="h-6 w-6 text-primary flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-foreground mb-1">
                  Rush is more than a platform — it&apos;s a movement.
                </p>
                <p className="text-sm text-muted-foreground">
                  Built by creators, for creators. Founded by Corey M Tilton.
                  Powered by the Internet Computer.
                </p>
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
