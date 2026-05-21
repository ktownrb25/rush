import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  ChevronDown,
  ChevronUp,
  HelpCircle,
  LifeBuoy,
  MonitorPlay,
  Radio,
  Shield,
  Upload,
  User,
  Wallet,
} from "lucide-react";
import { useState } from "react";

type FAQItem = { q: string; a: string };
type FAQCategory = {
  id: string;
  icon: React.ElementType;
  label: string;
  faqs: FAQItem[];
};

const categories: FAQCategory[] = [
  {
    id: "getting-started",
    icon: User,
    label: "Getting Started",
    faqs: [
      {
        q: "How do I create a Rush account?",
        a: "Rush uses Internet Identity for authentication — no email or password required. Click 'Sign In' in the top-right corner, and you'll be guided through the Internet Identity setup process. Once authenticated, your Rush account is created automatically.",
      },
      {
        q: "What devices does Rush support?",
        a: "Rush is a fully responsive web app accessible on any modern browser — Chrome, Firefox, Safari, and Edge on desktop, tablet, and mobile. For the best mobile experience, you can add Rush to your home screen as a Progressive Web App (PWA).",
      },
      {
        q: "Is Rush free to use?",
        a: "Yes — creating an account, watching streams, uploading videos, and participating in the community is completely free. Creators can earn revenue through subscriptions ($3.99/month) and ad revenue. Rush subscriptions are $3.99/month and remove ads.",
      },
      {
        q: "How do I set up my profile?",
        a: "After signing in, navigate to your profile via the avatar icon in the header. Click 'Edit Profile' to add a username, bio, and profile picture.",
      },
    ],
  },
  {
    id: "account-profile",
    icon: User,
    label: "Account & Profile",
    faqs: [
      {
        q: "How do I update my username or bio?",
        a: "Navigate to your profile by clicking your avatar in the header, then click 'Edit Profile'. From there you can update your username, bio, and any other profile details. Changes take effect immediately.",
      },
      {
        q: "How do I change my profile picture?",
        a: "Go to your profile page and click 'Edit Profile', then click the camera icon on your current avatar to upload a new image. Rush supports JPG, PNG, and WebP formats up to 5 MB.",
      },
      {
        q: "What are loyalty badge tiers and how do I earn them?",
        a: "Loyalty badges are earned by engaging with creators on Rush. Watching streams, liking and commenting on videos, and subscribing to channels all earn you points. The tiers are: Bronze (starter), Silver (moderate engagement), Gold (high engagement), and Platinum (top-tier superfan). Your current badge tier is displayed next to your username in live chat, on your profile, and in comments.",
      },
      {
        q: "How do I block or report another user?",
        a: "To block a user: visit their profile and click the three-dot menu (⋯), then select 'Block'. Blocked users cannot see your content or send you messages. To report a user: use the same three-dot menu and select 'Report', then choose the reason. Our moderation team reviews all reports within 24 hours.",
      },
      {
        q: "How do I manage my privacy settings?",
        a: "Go to Settings (click your avatar → Settings) and select the 'Privacy' tab. From there you can control who can see your friends list, watch history, and activity status, and manage notification preferences for follows, subscriptions, and friend requests.",
      },
    ],
  },
  {
    id: "streaming",
    icon: Radio,
    label: "Live Streaming",
    faqs: [
      {
        q: "How do I go live on Rush?",
        a: "Navigate to Creator Dashboard → Start Stream. You can go live via your browser camera, mobile device (tap 'Mobile Broadcast'), or connect OBS/Streamlabs via RTMP.",
      },
      {
        q: "How do I set up OBS or Streamlabs with Rush?",
        a: "In OBS or Streamlabs, go to Settings → Stream. Set Service to 'Custom', enter the Rush RTMP Server URL, and paste your Stream Key (both found in Creator Dashboard → RTMP Setup). Click 'Start Streaming' — Rush will detect your live status within a few seconds.",
      },
      {
        q: "Why is my stream not showing as live on Rush?",
        a: "Ensure your stream key and server URL are copied exactly from the Creator Dashboard with no extra spaces. Rush polls for RTMP status every few seconds — it may take up to 10 seconds to register. If the issue persists, try generating a new stream key.",
      },
      {
        q: "Can I stream in 4K?",
        a: "Yes. Rush supports ultra-low latency 4K streaming. Your encoder must be configured at 3840×2160 with a 25+ Mbps bitrate. Viewers select quality using the gear icon in the player.",
      },
      {
        q: "What is co-streaming?",
        a: "Co-streaming allows two or more creators to broadcast together. Viewers see both streams side-by-side with shared live chat. Invite a co-streamer from Creator Dashboard → Co-Stream tab.",
      },
      {
        q: "How does the Raid feature work?",
        a: "At the end of your stream, click 'Raid' in the Creator Dashboard, search for a creator, and confirm. Your entire viewer count is sent to their stream instantly.",
      },
    ],
  },
  {
    id: "videos",
    icon: Upload,
    label: "Video Uploads",
    faqs: [
      {
        q: "What video formats does Rush support?",
        a: "Rush supports MP4, MOV, AVI, and WebM. For best results, upload MP4 with H.264 encoding. Maximum file size is 10 GB for long-form and 500 MB for short-form (under 60 seconds).",
      },
      {
        q: "How long can my videos be?",
        a: "Short-form videos are up to 60 seconds. Long-form videos have no hard maximum duration. All videos are stored on the Internet Computer's object storage.",
      },
      {
        q: "Why isn't my video appearing after upload?",
        a: "Videos typically appear within 1–2 minutes. If it hasn't appeared after 5 minutes, try refreshing the page. Ensure you selected the correct video type (Short or Long) before uploading.",
      },
      {
        q: "Can I monetise my videos with ads?",
        a: "Yes. Long-form videos are eligible for ad monetisation. Enable it per-video in the upload form by toggling 'Enable Ads'. Subscribers receive an ad-free experience.",
      },
    ],
  },
  {
    id: "monetisation",
    icon: Wallet,
    label: "Monetisation & Payouts",
    faqs: [
      {
        q: "How does the Rush subscription model work?",
        a: "Viewers can subscribe to any creator for $3.99/month. Creators receive 98% of subscription revenue — Rush retains only 2%. Subscribers get an ad-free experience and a special badge in live chat.",
      },
      {
        q: "When am I eligible for payouts?",
        a: "Verified creators are instantly eligible — there is no follower or view threshold. Payout methods include PayPal, Cash App, and direct bank transfer. Payouts are processed monthly for balances over $10.",
      },
      {
        q: "How is ad revenue calculated?",
        a: "Ad revenue uses a CPM (cost per thousand impressions) model based on views and engagement. You can see your earnings breakdown in Creator Dashboard → Analytics.",
      },
      {
        q: "What is the Loyalty Rewards program?",
        a: "Viewers earn points by watching streams, liking and commenting on videos, and subscribing. Points unlock Bronze, Silver, Gold, and Platinum badge tiers shown in live chat, comments, and profiles.",
      },
    ],
  },
  {
    id: "playback",
    icon: MonitorPlay,
    label: "Watching & Playback",
    faqs: [
      {
        q: "How do I change video quality?",
        a: "Click the gear icon (⚙) in the bottom-right of the player and select 480p, 720p, 1080p, or 4K. Auto adjusts quality based on your connection speed.",
      },
      {
        q: "What is Theater Mode?",
        a: "Press T or click the expand icon to enlarge the player while keeping the Rush interface visible. Press T or Escape to exit.",
      },
      {
        q: "Does Rush support Picture-in-Picture?",
        a: "Yes. Press P on any video to pop it into a floating window. Browse the rest of Rush while the video continues playing in the corner of your screen.",
      },
      {
        q: "How does Watch History work?",
        a: "Rush automatically saves your watch history to your account. Entries are kept for 90 days, then automatically removed. View or clear your history from the Watch History page.",
      },
    ],
  },
  {
    id: "safety",
    icon: Shield,
    label: "Safety & Moderation",
    faqs: [
      {
        q: "How do I report a stream, video, or user?",
        a: "Click the three-dot menu (⋯) on any stream, video, or post and select 'Report'. Our moderation team reviews all reports, typically within 24 hours.",
      },
      {
        q: "What happens if I violate the Community Guidelines?",
        a: "Violations result in escalating consequences: a warning, temporary suspension (1–30 days), or permanent ban for severe violations. You may appeal any action via Settings → Help & Support.",
      },
      {
        q: "How can I protect my account?",
        a: "Rush uses Internet Identity, secured by your device's hardware cryptographic keys. Register multiple trusted devices as recovery methods at identity.ic0.app.",
      },
      {
        q: "What does Rush do about DMCA copyright claims?",
        a: "Rush complies with the DMCA. Three valid strikes result in permanent account termination. Creators may file a counter-notification within 14 days if the claim is in error.",
      },
    ],
  },
];

function FAQAccordion({ faqs }: { faqs: FAQItem[] }) {
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  return (
    <div className="space-y-2">
      {faqs.map((item, i) => (
        <div
          key={item.q}
          className="rounded-lg border border-border/40 bg-card overflow-hidden"
          data-ocid={`help.faq.item.${i + 1}`}
        >
          <button
            type="button"
            onClick={() => setOpenIdx(openIdx === i ? null : i)}
            className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left hover:bg-muted/40 transition-colors"
            data-ocid={`help.faq.toggle.${i + 1}`}
          >
            <span className="font-medium text-foreground">{item.q}</span>
            {openIdx === i ? (
              <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" />
            ) : (
              <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
            )}
          </button>
          {openIdx === i && (
            <div className="px-5 pb-5 pt-1 text-muted-foreground leading-relaxed border-t border-border/40">
              {item.a}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export default function HelpCenterPage() {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] =
    useState<string>("getting-started");

  const filtered = categories
    .map((cat) => ({
      ...cat,
      faqs: search
        ? cat.faqs.filter(
            (f) =>
              f.q.toLowerCase().includes(search.toLowerCase()) ||
              f.a.toLowerCase().includes(search.toLowerCase()),
          )
        : cat.faqs,
    }))
    .filter((cat) => cat.faqs.length > 0);

  const displayCategories = search ? filtered : categories;
  const activeData =
    displayCategories.find((c) => c.id === activeCategory) ??
    displayCategories[0];

  return (
    <div className="min-h-screen bg-background" data-ocid="help.page">
      <div className="bg-card border-b border-border/40">
        <div className="container py-12 md:py-16">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 rounded-lg bg-primary/10 border border-primary/20">
              <LifeBuoy className="h-6 w-6 text-primary" />
            </div>
            <Badge variant="outline" className="text-primary border-primary/40">
              Rush Help Center
            </Badge>
          </div>
          <h1 className="text-4xl md:text-5xl font-display font-bold text-foreground mb-4">
            How can we help?
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mb-8">
            Find answers to common questions about streaming, uploading,
            monetisation, safety, and more.
          </p>
          <div className="relative max-w-xl">
            <HelpCircle className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search the Help Center…"
              className="pl-10"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              data-ocid="help.search_input"
            />
          </div>
        </div>
      </div>

      <div className="bg-muted/30 border-b border-border/40">
        <div className="container py-3">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {displayCategories.map((cat) => (
              <Button
                key={cat.id}
                variant={activeCategory === cat.id ? "default" : "ghost"}
                size="sm"
                className="shrink-0 gap-2"
                onClick={() => setActiveCategory(cat.id)}
                data-ocid={`help.category.${cat.id}`}
              >
                <cat.icon className="h-4 w-4" />
                {cat.label}
              </Button>
            ))}
          </div>
        </div>
      </div>

      <div className="container py-12">
        {search ? (
          <div className="max-w-3xl mx-auto space-y-10">
            {filtered.length === 0 ? (
              <div className="text-center py-16" data-ocid="help.empty_state">
                <HelpCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h2 className="text-xl font-semibold text-foreground mb-2">
                  No results found
                </h2>
                <p className="text-muted-foreground">
                  Try a different search term or browse by category.
                </p>
              </div>
            ) : (
              filtered.map((cat) => (
                <div key={cat.id}>
                  <div className="flex items-center gap-2 mb-4">
                    <cat.icon className="h-5 w-5 text-primary" />
                    <h2 className="text-lg font-display font-semibold text-foreground">
                      {cat.label}
                    </h2>
                  </div>
                  <FAQAccordion faqs={cat.faqs} />
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="max-w-3xl mx-auto">
            {activeData && (
              <div>
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-2 rounded-lg bg-primary/10 border border-primary/20">
                    <activeData.icon className="h-5 w-5 text-primary" />
                  </div>
                  <h2 className="text-2xl font-display font-bold text-foreground">
                    {activeData.label}
                  </h2>
                </div>
                <FAQAccordion faqs={activeData.faqs} />
              </div>
            )}
          </div>
        )}
        <Separator className="max-w-3xl mx-auto mt-12 mb-8" />
        <div className="max-w-3xl mx-auto text-center">
          <h3 className="text-lg font-semibold text-foreground mb-2">
            Still need help?
          </h3>
          <p className="text-muted-foreground mb-4">
            Can't find what you're looking for? Reach out through your account
            settings.
          </p>
          <Button variant="outline" asChild>
            <a href="/settings" data-ocid="help.settings_link">
              Go to Settings
            </a>
          </Button>
        </div>
      </div>
    </div>
  );
}
