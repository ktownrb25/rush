import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Cookie,
  Eye,
  Lock,
  Server,
  Settings,
  Shield,
  Trash2,
  UserCheck,
} from "lucide-react";

const sections = [
  {
    id: "information-we-collect",
    icon: Eye,
    title: "1. Information We Collect",
    content: [
      {
        subtitle: "1.1 Account Information",
        text: "When you register for a Rush account, we collect your Internet Identity principal identifier, username, profile bio, and any optional profile picture you choose to upload. We do not collect email addresses, phone numbers, or government-issued identification unless explicitly required by a specific feature you opt into.",
      },
      {
        subtitle: "1.2 Content You Create",
        text: "Rush stores all content you create on the Internet Computer blockchain, including videos (short-form and long-form), live stream metadata, clips, social posts, comments, reactions, and group contributions. Because Rush is built on the Internet Computer, your content is stored in decentralised canister smart contracts rather than on traditional centralised servers.",
      },
      {
        subtitle: "1.3 Usage Data",
        text: "We automatically collect usage data such as pages visited, streams watched, video interaction timestamps, watch history (retained for 90 days), notification preferences, and engagement events (likes, reactions, shares). This data is stored on-chain within your account canister and is used solely to personalise your experience.",
      },
      {
        subtitle: "1.4 Technical Data",
        text: "Standard browser and device information may be collected including browser type, operating system, IP address (for rate-limiting and security purposes only), and referral URLs. This data is not linked to your identity and is not retained beyond the current session.",
      },
    ],
  },
  {
    id: "how-we-use",
    icon: Settings,
    title: "2. How We Use Your Information",
    content: [
      {
        subtitle: "2.1 To Provide the Service",
        text: "Your account information and content are used to operate Rush, including displaying your profile, serving your videos to viewers, processing subscriptions, calculating creator payouts, and personalising your content recommendations through our engagement-weighted algorithm.",
      },
      {
        subtitle: "2.2 To Improve Rush",
        text: "Aggregated, anonymised usage data helps us understand how the platform is used and where improvements are needed. We do not sell individual usage profiles to third parties.",
      },
      {
        subtitle: "2.3 Communications",
        text: "Rush may send platform notifications (such as new subscriber alerts or when a creator you follow goes live) via the in-app notifications system. We do not send unsolicited marketing emails. If email notifications are enabled for your account, you may opt out at any time from your Settings page.",
      },
      {
        subtitle: "2.4 Safety and Moderation",
        text: "Content you post may be reviewed by our automated moderation systems and, where required, by human moderators for violations of our Community Guidelines. We retain moderation logs to enforce bans and appeals.",
      },
    ],
  },
  {
    id: "blockchain-storage",
    icon: Server,
    title: "3. Blockchain Storage & the Internet Computer",
    content: [
      {
        subtitle: "3.1 On-Chain Data",
        text: "Rush is deployed entirely on the Internet Computer (IC) blockchain. This means your account data, content metadata, social connections, and interaction history are stored in decentralised canister smart contracts. On-chain data is immutable at the protocol level once committed — Rush cannot unilaterally delete data from the underlying blockchain, though we can make data inaccessible through the application layer.",
      },
      {
        subtitle: "3.2 Implications for Data Deletion",
        text: "When you delete your account or request content removal, Rush will remove the data from all application-layer queries and displays. However, due to the immutable nature of the Internet Computer blockchain, historical transaction records may persist at the protocol level. No personal identifiers (such as names or profile pictures) are stored in permanent blockchain transaction logs — only principal identifiers, which are cryptographic identifiers not directly linked to real-world identity.",
      },
      {
        subtitle: "3.3 DFINITY Foundation",
        text: "The Internet Computer is maintained by the DFINITY Foundation and the Network Nervous System (NNS). Rush is an independent application built on the IC and is not affiliated with, endorsed by, or operated by DFINITY. DFINITY does not have access to your Rush content or account data beyond what is inherent to the public blockchain ledger.",
      },
    ],
  },
  {
    id: "sharing",
    icon: UserCheck,
    title: "4. Information Sharing",
    content: [
      {
        subtitle: "4.1 Public Content",
        text: "Content you post publicly on Rush — including videos, streams, social posts, comments, and your public profile — is visible to all Rush users and may be discoverable through search. Ensure you only post content you are comfortable sharing publicly.",
      },
      {
        subtitle: "4.2 No Sale of Personal Data",
        text: "Rush does not sell, rent, or trade your personal data to third parties for marketing purposes. We may share aggregated, non-identifiable statistics with partners or for research purposes.",
      },
      {
        subtitle: "4.3 Legal Requirements",
        text: "We may disclose information if required by applicable law, regulation, or court order, or to protect the rights, property, or safety of Rush, our users, or the public.",
      },
      {
        subtitle: "4.4 Business Transfers",
        text: "In the event of a merger, acquisition, or sale of assets, user data may be transferred as part of that transaction. We will notify affected users via the platform.",
      },
    ],
  },
  {
    id: "cookies",
    icon: Cookie,
    title: "4. Cookies & Tracking",
    content: [
      {
        subtitle: "4.1 Cookies We Use",
        text: "Rush uses a minimal set of first-party cookies to operate the platform. Session cookies keep you logged in via Internet Identity during your browsing session and expire when you close your browser. Preference cookies save your UI settings such as video quality, theatre mode preference, and notification preferences across sessions. These cookies are strictly necessary for the platform to function correctly.",
      },
      {
        subtitle: "4.2 No Third-Party Ad Tracking",
        text: "Rush does not use third-party advertising tracking cookies. We do not embed Facebook Pixel, Google Ads tags, or any cross-site tracking technology that shares your behaviour with third-party advertisers. Your browsing activity on Rush is not sold or shared with advertising networks.",
      },
      {
        subtitle: "4.3 Analytics",
        text: "Rush uses on-chain, privacy-preserving analytics to understand aggregate platform usage. No external analytics services (such as Google Analytics) are used. All analytics data is stored within the Rush Internet Computer canisters and is not shared with external parties.",
      },
      {
        subtitle: "4.4 Managing Cookies",
        text: "You can manage or delete cookies at any time through your browser settings. In Chrome, go to Settings \u2192 Privacy and Security \u2192 Cookies. In Firefox, go to Settings \u2192 Privacy & Security \u2192 Cookies and Site Data. In Safari, go to Preferences \u2192 Privacy \u2192 Manage Website Data. Note that disabling session cookies will prevent you from staying logged in to Rush.",
      },
    ],
  },
  {
    id: "your-rights",
    icon: Shield,
    title: "5. Your Rights & Choices",
    content: [
      {
        subtitle: "5.1 Access and Portability",
        text: "You may access and download your Rush data at any time from your Settings page. Data exports include your profile information, uploaded content metadata, watch history, and interaction history.",
      },
      {
        subtitle: "5.2 Correction",
        text: "You may update your profile information, username, bio, and profile picture at any time from your Settings page.",
      },
      {
        subtitle: "5.3 Deletion",
        text: "You may delete your Rush account from the Settings page. Account deletion removes your profile from search and makes your content inaccessible. Due to the blockchain nature of the platform, some metadata may persist at the protocol level as described in Section 3.",
      },
      {
        subtitle: "5.4 GDPR Rights (EU Residents)",
        text: "If you are located in the European Economic Area, you have additional rights under the General Data Protection Regulation (GDPR), including the right to object to processing, the right to restrict processing, and the right to lodge a complaint with a supervisory authority. To exercise these rights, contact us through the platform's Support page.",
      },
      {
        subtitle: "5.5 CCPA Rights (California Residents)",
        text: "California residents have the right to know what personal information is collected, the right to delete personal information, the right to opt out of the sale of personal information (Rush does not sell personal data), and the right to non-discrimination for exercising your privacy rights.",
      },
    ],
  },
  {
    id: "security",
    icon: Lock,
    title: "6. Data Security",
    content: [
      {
        subtitle: "6.1 Technical Safeguards",
        text: "Rush employs Internet Identity for authentication — a cryptographic, passwordless login system that never exposes your private keys to Rush. All data transmitted between your browser and Rush canisters is encrypted in transit using TLS. Canister-level data is protected by the Internet Computer's cryptographic security model.",
      },
      {
        subtitle: "6.2 Payout Security",
        text: "Creator payout information and financial data are handled with additional security controls. Payout requests require re-authentication and are subject to a review period to detect and prevent fraudulent claims.",
      },
      {
        subtitle: "6.3 Breach Notification",
        text: "In the unlikely event of a data security incident, Rush will notify affected users via in-app notification and, where required by law, to the relevant supervisory authorities within the timeframes mandated by applicable law.",
      },
    ],
  },
  {
    id: "retention",
    icon: Trash2,
    title: "7. Data Retention",
    content: [
      {
        subtitle: "7.1 Account Data",
        text: "Your account data is retained for as long as your account is active. Upon account deletion, application-layer data is removed within 30 days.",
      },
      {
        subtitle: "7.2 Watch History",
        text: "Watch history entries expire automatically after 90 days. You may clear your watch history at any time from the Watch History page.",
      },
      {
        subtitle: "7.3 Moderation Logs",
        text: "Moderation action logs (warnings, bans, content removals) are retained for up to 3 years to support appeals and to maintain the integrity of the platform.",
      },
    ],
  },
];

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background" data-ocid="privacy.page">
      <div className="bg-card border-b border-border/40">
        <div className="container py-12 md:py-16">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 rounded-lg bg-primary/10 border border-primary/20">
              <Lock className="h-6 w-6 text-primary" />
            </div>
            <Badge variant="outline" className="text-primary border-primary/40">
              Last updated: May 2026
            </Badge>
          </div>
          <h1 className="text-4xl md:text-5xl font-display font-bold text-foreground mb-4">
            Privacy Policy
          </h1>
          <p className="text-lg text-muted-foreground max-w-3xl">
            Rush is built on the Internet Computer blockchain. This policy
            explains what data we collect, how it is stored on-chain, and your
            rights as a Rush user.
          </p>
        </div>
      </div>

      <div className="bg-muted/30 border-b border-border/40">
        <div className="container py-6">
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

      <div className="container py-12">
        <div className="max-w-4xl mx-auto space-y-12">
          {sections.map((section, idx) => (
            <section
              key={section.id}
              id={section.id}
              data-ocid={`privacy.section.${idx + 1}`}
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
              Contact & Privacy Requests
            </h2>
            <p className="text-muted-foreground leading-relaxed">
              For privacy requests, data access or deletion inquiries, or GDPR /
              CCPA rights exercises, please use the{" "}
              <a
                href="/help"
                className="text-primary hover:underline font-medium"
              >
                Help Center
              </a>{" "}
              accessible from the Legal menu. We aim to respond to all privacy
              requests within 30 days.
            </p>
            <p className="mt-3 text-sm text-muted-foreground">
              Rush is operated by the Rush Platform. This Privacy Policy applies
              to all Rush services.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
