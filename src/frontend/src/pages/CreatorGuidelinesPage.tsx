import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  AlertTriangle,
  Award,
  Ban,
  CheckCircle,
  Clapperboard,
  DollarSign,
  Radio,
  Shield,
  Sparkles,
  Star,
  TrendingUp,
  Users,
} from "lucide-react";

const sections = [
  {
    id: "community-values",
    icon: Star,
    title: "1. Community Values",
    content: [
      {
        subtitle: "1.1 Authenticity",
        text: "Rush is built on genuine connection between creators and their audiences. Be yourself — your real personality, interests, and expertise are what make Rush communities thrive. Purchasing fake followers, views, or engagement is strictly prohibited and will result in immediate account termination.",
      },
      {
        subtitle: "1.2 Respect",
        text: "Treat every viewer, fellow creator, and moderator with dignity and respect regardless of race, ethnicity, nationality, gender identity, sexual orientation, religion, age, or disability. Harassment, hate speech, targeted bullying, or coordinated attacks will result in permanent suspension.",
      },
      {
        subtitle: "1.3 Safety",
        text: "The safety of our community — especially younger viewers — is paramount. Content that sexualises minors is strictly prohibited and will be reported to law enforcement. Content promoting self-harm, eating disorders, or suicide is also prohibited.",
      },
      {
        subtitle: "1.4 Transparency",
        text: "Be transparent about sponsorships, paid partnerships, and affiliate relationships. Always disclose when content is sponsored (#AD or verbally). Failing to disclose paid promotions violates Rush policy and may violate consumer protection laws in your jurisdiction.",
      },
    ],
  },
  {
    id: "content-standards",
    icon: Clapperboard,
    title: "2. Content Standards",
    content: [
      {
        subtitle: "2.1 Permitted Content",
        text: "Rush welcomes gaming, esports, music (with appropriate licensing), art, cooking, fitness, educational content, travel, talk shows, variety streams, short films, comedy, and technology content. We celebrate creators from all backgrounds.",
      },
      {
        subtitle: "2.2 Mature Content",
        text: "Content with strong language, adult themes (non-explicit), or graphic violence in the context of mature-rated games is permitted but must be flagged as Mature Content in your stream or upload settings. Sexually explicit content is not permitted under any circumstances.",
      },
      {
        subtitle: "2.3 Prohibited Content",
        text: "Strictly prohibited: CSAM; non-consensual intimate imagery; content promoting terrorism or mass violence; malware distribution; doxxing; impersonation of other creators, public figures, or Rush staff; and content that violates applicable laws.",
      },
      {
        subtitle: "2.4 Copyright & Music",
        text: "You are responsible for ensuring you hold the rights to all music, video clips, images, and software in your streams and videos. Playing copyrighted music without a licence may result in DMCA strikes. We recommend royalty-free music for background audio.",
      },
      {
        subtitle: "2.5 Gambling & Betting",
        text: "Gambling streams are permitted only if the creator is playing on a licensed platform and discloses any sponsorship relationship. Streams encouraging viewers to gamble with referral codes without clear disclosure are prohibited.",
      },
    ],
  },
  {
    id: "live-streaming",
    icon: Radio,
    title: "3. Live Streaming Standards",
    content: [
      {
        subtitle: "3.1 Stream Key Security",
        text: "Your Rush stream key is unique to your account and must be kept private. Never share it publicly. If compromised, generate a new one immediately from Creator Dashboard → RTMP Setup. Rush is not liable for unauthorised streams using your key.",
      },
      {
        subtitle: "3.2 Moderation During Live Streams",
        text: "As a live streamer, you are responsible for the content on your stream and in your chat. Appoint trusted moderators and enable Rush's automated toxicity detection (Creator Dashboard → Stream Assistant). You may be held accountable for violations you observe and do not address.",
      },
      {
        subtitle: "3.3 Raids & Co-Streaming",
        text: "Choose raid targets whose content is appropriate for your audience. Raiding with intent to harass ('hate raids') results in immediate suspension. Co-streaming requires mutual agreement from all parties — never list someone as a co-streamer without their consent.",
      },
      {
        subtitle: "3.4 On-Screen Overlays & Alerts",
        text: "Overlays and custom alerts are fully supported. Custom sound alerts must comply with content standards — alerts containing slurs, sexual sounds, or copyrighted audio without a licence are prohibited.",
      },
    ],
  },
  {
    id: "monetisation-guidelines",
    icon: DollarSign,
    title: "4. Monetisation Guidelines",
    content: [
      {
        subtitle: "4.1 Subscriptions",
        text: "Rush subscriptions are $3.99/month, with creators receiving 98% of revenue. Channels must remain in good standing — accounts under active bans may have payouts withheld pending review.",
      },
      {
        subtitle: "4.2 Ad Revenue",
        text: "Ad revenue is available on long-form video uploads. To remain eligible, your content must meet advertiser-friendly guidelines: no excessive profanity, no polarising topics, and no graphic violence beyond incidental gameplay.",
      },
      {
        subtitle: "4.3 Sponsorships & Brand Deals",
        text: "Rush creators are free to negotiate brand sponsorships independently. Rush takes no commission on external deals. You must clearly disclose sponsored content per FTC guidelines and equivalent regulations in your jurisdiction.",
      },
      {
        subtitle: "4.4 Payout Eligibility",
        text: "Verified creators are immediately eligible — there is no minimum follower or view count. Payouts are processed monthly for balances over $10. Payout fraud or manipulation of counts will result in permanent disqualification and may result in legal action.",
      },
    ],
  },
  {
    id: "creator-tools",
    icon: Sparkles,
    title: "5. Creator Tools",
    content: [
      {
        subtitle: "5.1 AI Stream Assistant",
        text: "The Rush AI Stream Assistant provides real-time title and tag suggestions, chat toxicity detection, and content coaching. AI suggestions are guidance — you are always in control. Misusing the AI moderation tool to falsely flag community members is a violation.",
      },
      {
        subtitle: "5.2 Clips & Highlights",
        text: "You own the clips made of your content. If a clip is used without your consent in a harmful way, report it using the three-dot menu. Clips must comply with the same content standards as original content.",
      },
      {
        subtitle: "5.3 Analytics",
        text: "The Creator Dashboard provides analytics on viewer counts, watch time, engagement, subscription growth, and revenue. Rush analytics data is for your personal use and must not be shared or sold to third-party data brokers.",
      },
      {
        subtitle: "5.4 Simulcast",
        text: "Rush's Simulcast panel allows you to stream simultaneously to Rush, Twitch, YouTube, and Kick. Ensure your simulcast complies with each platform's terms. Rush is not liable for policy violations on third-party platforms during a simulcast.",
      },
    ],
  },
  {
    id: "growth",
    icon: TrendingUp,
    title: "6. Growing on Rush",
    content: [
      {
        subtitle: "6.1 Consistency",
        text: "The Rush algorithm rewards consistency. Creators who stream or upload on a regular schedule see significantly higher recommendation rates. Use the Event Calendar to announce upcoming streams and build audience anticipation.",
      },
      {
        subtitle: "6.2 Engagement",
        text: "Rush's recommendation algorithm prioritises engagement over raw view counts: comments, reactions, shares, watch time, and subscriber actions all carry more weight than a view alone. Engage authentically with your community.",
      },
      {
        subtitle: "6.3 Collaboration",
        text: "Collaborating with other Rush creators is one of the fastest ways to grow. Use co-streaming for live collaborations and tag collaborators in your video descriptions. Raid creators in your niche to build community goodwill.",
      },
      {
        subtitle: "6.4 Thumbnail & Title Optimisation",
        text: "Your thumbnail and title are the most important factors in click-through rate. Use high-contrast images with a clear focal point and bold legible text. Rush's algorithm down-ranks content with high skip rates after clicking.",
      },
    ],
  },
  {
    id: "enforcement",
    icon: Shield,
    title: "7. Enforcement & Appeals",
    content: [
      {
        subtitle: "7.1 Enforcement Actions",
        text: "Rush moderators may issue warnings, remove content, apply temporary suspensions (1–30 days), or permanently terminate accounts. For live streams, Rush reserves the right to immediately terminate a violating stream without prior warning.",
      },
      {
        subtitle: "7.2 Appeals Process",
        text: "You may appeal any enforcement action within 30 days via Settings → Help & Support. Rush moderators review appeals within 5 business days. The outcome of the appeal review is final.",
      },
      {
        subtitle: "7.3 Repeat Violations",
        text: "A third violation within 180 days for the same category of offence results in permanent account termination. Accounts terminated for severe violations (CSAM, doxxing, credible threats) are permanently ineligible for reinstatement.",
      },
    ],
  },
];

const quickRules = [
  {
    icon: CheckCircle,
    color: "text-primary",
    text: "Be authentic — no fake followers or engagement",
  },
  {
    icon: CheckCircle,
    color: "text-primary",
    text: "Disclose sponsorships and paid partnerships",
  },
  {
    icon: CheckCircle,
    color: "text-primary",
    text: "Moderate your community actively",
  },
  {
    icon: CheckCircle,
    color: "text-primary",
    text: "Keep your stream key private",
  },
  {
    icon: Ban,
    color: "text-destructive",
    text: "No hate speech or targeted harassment",
  },
  {
    icon: Ban,
    color: "text-destructive",
    text: "No sexually explicit content",
  },
  {
    icon: Ban,
    color: "text-destructive",
    text: "No CSAM — immediate ban and law enforcement referral",
  },
  {
    icon: AlertTriangle,
    color: "text-secondary",
    text: "Mature content must be flagged in settings",
  },
  {
    icon: AlertTriangle,
    color: "text-secondary",
    text: "Copyright music requires a licence",
  },
];

export default function CreatorGuidelinesPage() {
  return (
    <div className="min-h-screen bg-background" data-ocid="guidelines.page">
      <div className="bg-card border-b border-border/40">
        <div className="container py-12 md:py-16">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 rounded-lg bg-primary/10 border border-primary/20">
              <Award className="h-6 w-6 text-primary" />
            </div>
            <Badge variant="outline" className="text-primary border-primary/40">
              Rush Creator Program
            </Badge>
          </div>
          <h1 className="text-4xl md:text-5xl font-display font-bold text-foreground mb-4">
            Creator Guidelines
          </h1>
          <p className="text-lg text-muted-foreground max-w-3xl">
            Everything you need to know to build, grow, and monetise your Rush
            channel — from content standards and community values to creator
            tools and the enforcement process.
          </p>
        </div>
      </div>

      <div className="bg-muted/30 border-b border-border/40">
        <div className="container py-8">
          <div className="flex items-center gap-2 mb-4">
            <Users className="h-5 w-5 text-primary" />
            <h2 className="font-display font-semibold text-foreground">
              Quick Reference Rules
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {quickRules.map((rule, i) => (
              <div
                key={rule.text}
                className="flex items-start gap-3 rounded-lg bg-card border border-border/40 px-4 py-3"
                data-ocid={`guidelines.quick_rule.${i + 1}`}
              >
                <rule.icon
                  className={`h-4 w-4 mt-0.5 shrink-0 ${rule.color}`}
                />
                <span className="text-sm text-foreground">{rule.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="container pt-8 pb-4">
        <div className="max-w-4xl mx-auto">
          <p className="text-sm font-medium text-muted-foreground mb-3">
            Jump to section
          </p>
          <div className="flex flex-wrap gap-2">
            {sections.map((s) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                className="text-sm px-3 py-1.5 rounded-full bg-card border border-border/40 text-muted-foreground hover:text-primary hover:border-primary/40 transition-colors"
              >
                {s.title.replace(/^\d+\.\s/, "")}
              </a>
            ))}
          </div>
        </div>
      </div>

      <div className="container pb-16">
        <div className="max-w-4xl mx-auto space-y-12">
          {sections.map((section, idx) => (
            <section
              key={section.id}
              id={section.id}
              data-ocid={`guidelines.section.${idx + 1}`}
            >
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 rounded-lg bg-primary/10 border border-primary/20">
                  <section.icon className="h-5 w-5 text-primary" />
                </div>
                <h2 className="text-2xl font-display font-bold text-foreground">
                  {section.title}
                </h2>
              </div>
              <div className="space-y-6">
                {section.content.map((item) => (
                  <div key={item.subtitle}>
                    <h3 className="text-base font-semibold text-foreground mb-2">
                      {item.subtitle}
                    </h3>
                    <p className="text-muted-foreground leading-relaxed">
                      {item.text}
                    </p>
                  </div>
                ))}
              </div>
              {idx < sections.length - 1 && <Separator className="mt-10" />}
            </section>
          ))}
          <div className="rounded-xl bg-card border border-border/40 p-8">
            <h2 className="text-xl font-display font-bold text-foreground mb-3">
              Questions about these guidelines?
            </h2>
            <p className="text-muted-foreground leading-relaxed">
              Check the{" "}
              <a href="/help" className="text-primary hover:underline">
                Help Center
              </a>{" "}
              first. Moderation decisions can be appealed within 30 days through
              Settings → Help & Support.
            </p>
            <p className="mt-3 text-sm text-muted-foreground">
              Last updated May 2026. Rush reserves the right to update these
              guidelines at any time.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
