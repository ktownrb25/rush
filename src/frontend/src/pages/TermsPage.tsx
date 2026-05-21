import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Link } from "@tanstack/react-router";
import { FileText, Star, Zap } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const SECTIONS = [
  { id: "s0", num: "00", title: "Creator & Founder" },
  { id: "s1", num: "01", title: "Introduction & Acceptance" },
  { id: "s2", num: "02", title: "Eligibility & User Accounts" },
  { id: "s3", num: "03", title: "User Content & License" },
  { id: "s4", num: "04", title: "Content Guidelines" },
  { id: "s5", num: "05", title: "Creator Program & Monetization" },
  { id: "s6", num: "06", title: "Advertising" },
  { id: "s7", num: "07", title: "DMCA & Copyright" },
  { id: "s8", num: "08", title: "Prohibited Conduct" },
  { id: "s9", num: "09", title: "Moderation & Enforcement" },
  { id: "s10", num: "10", title: "Privacy & Data" },
  { id: "s11", num: "11", title: "Intellectual Property" },
  { id: "s12", num: "12", title: "Third-Party Services" },
  { id: "s13", num: "13", title: "Termination" },
  { id: "s14", num: "14", title: "Limitation of Liability" },
  { id: "s15", num: "15", title: "Dispute Resolution" },
  { id: "s16", num: "16", title: "Changes to Terms" },
  { id: "s17", num: "17", title: "Contact Information" },
];

function Callout({ children }: { children: React.ReactNode }) {
  return (
    <div className="border-l-4 border-secondary bg-secondary/10 px-4 py-3 rounded-r-lg my-4 text-sm">
      {children}
    </div>
  );
}

function SectionHeading({
  num,
  title,
  id,
}: {
  num: string;
  title: string;
  id: string;
}) {
  return (
    <h2
      id={id}
      className="flex items-center gap-3 text-2xl font-bold text-primary neon-glow-orange scroll-mt-24 mb-4"
    >
      <span className="text-secondary font-mono text-base opacity-70">
        {num}
      </span>
      {title}
    </h2>
  );
}

export default function TermsPage() {
  const [activeSection, setActiveSection] = useState("s1");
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
          <div className="flex items-center gap-4 mb-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 border border-primary/30">
              <FileText className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-4xl font-bold tracking-tight text-primary neon-glow-orange">
                Terms of Service
              </h1>
              <p className="text-muted-foreground mt-1">
                Effective date: January 1, 2025 &nbsp;&middot;&nbsp; Last
                updated: May 19, 2026
              </p>
            </div>
          </div>
          <p className="text-muted-foreground max-w-2xl text-sm">
            Please read these Terms of Service carefully before using the Rush
            platform. By accessing or using Rush, you agree to be bound by these
            terms.
          </p>
        </div>
      </div>

      {/* Creator & Founder Attribution */}
      <div className="container max-w-6xl pt-8 pb-2">
        <div
          className="relative rounded-xl border-2 border-primary/60 bg-card p-6 shadow-lg shadow-primary/10"
          data-ocid="terms.creator_attribution.card"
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
                <nav className="pr-4 space-y-0.5" aria-label="Terms sections">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3 px-2">
                    Sections
                  </p>
                  {SECTIONS.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => scrollTo(s.id)}
                      data-ocid={`terms.nav.${s.id}`}
                      className={`w-full text-left flex items-center gap-2 px-2 py-1.5 rounded-md text-sm transition-colors ${
                        activeSection === s.id
                          ? "bg-primary/10 text-primary font-medium"
                          : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                      }`}
                    >
                      <span className="font-mono text-xs opacity-60 w-5 flex-shrink-0">
                        {s.num}
                      </span>
                      <span className="truncate">{s.title}</span>
                    </button>
                  ))}
                </nav>
              </ScrollArea>
            </div>
          </aside>

          {/* Main content */}
          <main className="flex-1 min-w-0 space-y-10" data-ocid="terms.content">
            {/* Section 0: Creator & Founder */}
            <section>
              <SectionHeading id="s0" num="00" title="Creator & Founder" />
              <div className="space-y-4 text-muted-foreground">
                <p>
                  Rush was created and founded by{" "}
                  <strong className="text-primary">Corey M Tilton</strong> in
                  2024. This platform — including its concept, design, technical
                  architecture, software code, and all associated intellectual
                  property — is the original work of Corey M Tilton.
                </p>
                <p>
                  By using Rush, you acknowledge that this platform was created
                  and founded by Corey M Tilton and that all rights, title, and
                  interest in the Rush platform remain with the founder unless
                  otherwise expressly granted.
                </p>
                <div className="bg-card border border-border/40 rounded-xl p-5">
                  <div className="flex items-center gap-3 mb-2">
                    <Star className="h-5 w-5 text-primary" />
                    <h3 className="text-foreground font-semibold">
                      Founder Attribution
                    </h3>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Corey M Tilton is the original creator and founder of Rush.
                    The platform&apos;s vision, architecture, and implementation
                    are the result of his work. Any reproduction, distribution,
                    or derivative work based on Rush without express written
                    permission is strictly prohibited.
                  </p>
                </div>
              </div>
            </section>

            <Separator className="opacity-30" />

            {/* Section 1 */}
            <section>
              <SectionHeading
                id="s1"
                num="01"
                title="Introduction & Acceptance"
              />
              <div className="space-y-4 text-muted-foreground">
                <p>
                  Welcome to Rush, the next-generation live streaming and social
                  media platform built entirely on the{" "}
                  <strong className="text-foreground">
                    Internet Computer (IC) blockchain
                  </strong>
                  . Rush is operated by the Rush Platform Team and provides an
                  innovative, decentralized environment where creators and
                  viewers connect through live streams, video uploads,
                  short-form content, communities, and social interaction.
                </p>
                <p>
                  This platform was created and founded by{" "}
                  <strong className="text-primary">Corey M Tilton</strong>.
                  These Terms of Service (&quot;Terms&quot;) constitute a
                  legally binding agreement between you (&quot;User,&quot;
                  &quot;you,&quot; or &quot;your&quot;) and the Rush Platform
                  (&quot;Rush,&quot; &quot;we,&quot; &quot;us,&quot; or
                  &quot;our&quot;). By accessing or using any part of the Rush
                  platform &mdash; including the website, mobile web
                  application, streaming tools, creator dashboard, social
                  features, or any associated APIs &mdash; you confirm that you
                  have read, understood, and agree to be bound by these Terms in
                  their entirety.
                </p>
                <p>
                  Rush is powered by the Internet Computer, a decentralized
                  blockchain network operated by DFINITY Foundation. All
                  application data, user content metadata, and platform logic
                  run on-chain via Motoko smart contracts (canisters).
                </p>
                <Callout>
                  <strong className="text-secondary">Important:</strong> If you
                  do not agree to these Terms, you must immediately cease all
                  use of the Rush platform. Your continued use of any Rush
                  service after the effective date constitutes irrevocable
                  acceptance of these Terms.
                </Callout>
                <p>
                  These Terms are effective as of{" "}
                  <strong className="text-foreground">January 1, 2025</strong>.
                  Rush reserves the right to amend these Terms at any time, with
                  notice provided as described in Section 16.
                </p>
              </div>
            </section>

            <Separator className="opacity-30" />

            {/* Section 2 */}
            <section>
              <SectionHeading
                id="s2"
                num="02"
                title="Eligibility & User Accounts"
              />
              <div className="space-y-4 text-muted-foreground">
                <h3 className="text-foreground font-semibold">
                  2.1 Age Requirement
                </h3>
                <p>
                  You must be at least{" "}
                  <strong className="text-foreground">13 years of age</strong>{" "}
                  to create an account on Rush or to access any platform
                  features. Users between the ages of 13 and 17 must have
                  verifiable parental or legal guardian consent. Rush does not
                  knowingly collect personal information from children under 13.
                </p>
                <h3 className="text-foreground font-semibold">
                  2.2 Account Registration
                </h3>
                <p>
                  Rush uses{" "}
                  <strong className="text-foreground">Internet Identity</strong>
                  , the Internet Computer&apos;s native cryptographic
                  authentication system, for all account creation and login. By
                  registering an account, you agree to maintain the security of
                  your Internet Identity credentials and are solely responsible
                  for all activity that occurs under your account.
                </p>
                <h3 className="text-foreground font-semibold">
                  2.3 Account Security
                </h3>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li>
                    You are responsible for all activity conducted through your
                    account.
                  </li>
                  <li>
                    You must immediately notify Rush if you suspect any
                    unauthorized use of your account.
                  </li>
                  <li>
                    You may not share your authentication credentials with any
                    third party.
                  </li>
                  <li>
                    Rush is not liable for losses resulting from unauthorized
                    account access caused by your failure to secure your
                    credentials.
                  </li>
                </ul>
                <h3 className="text-foreground font-semibold">
                  2.4 Account Types
                </h3>
                <p>
                  Rush supports two primary account types:{" "}
                  <strong className="text-foreground">Viewer Accounts</strong>{" "}
                  for users who primarily consume content, and{" "}
                  <strong className="text-foreground">Creator Accounts</strong>{" "}
                  for users who upload videos, host live streams, or publish
                  community content. Creator-specific features including the
                  creator dashboard, analytics, RTMP streaming, and monetization
                  tools are available to all registered users.
                </p>
                <h3 className="text-foreground font-semibold">
                  2.5 Account Accuracy
                </h3>
                <p>
                  You agree to provide truthful, current, and complete
                  information when setting up your profile. Impersonating
                  another person, brand, or public figure is strictly prohibited
                  and will result in immediate account termination.
                </p>
              </div>
            </section>

            <Separator className="opacity-30" />

            {/* Section 3 */}
            <section>
              <SectionHeading id="s3" num="03" title="User Content & License" />
              <div className="space-y-4 text-muted-foreground">
                <h3 className="text-foreground font-semibold">3.1 Ownership</h3>
                <p>
                  You retain full ownership of all content you create, upload,
                  or broadcast on Rush, including videos, live streams,
                  short-form clips, comments, posts, and profile information
                  (collectively, &quot;User Content&quot;). Rush does not claim
                  ownership over your User Content.
                </p>
                <h3 className="text-foreground font-semibold">
                  3.2 License Grant to Rush
                </h3>
                <p>
                  By uploading or broadcasting User Content on Rush, you grant
                  Rush a{" "}
                  <strong className="text-foreground">
                    worldwide, non-exclusive, royalty-free, sublicensable, and
                    transferable license
                  </strong>{" "}
                  to use, host, store, reproduce, modify (for technical purposes
                  such as transcoding), publicly display, publicly perform, and
                  distribute your User Content solely for the purpose of
                  operating, improving, and promoting the Rush platform.
                </p>
                <h3 className="text-foreground font-semibold">
                  3.3 Scope of License
                </h3>
                <p>
                  The license granted in Section 3.2 is limited to what is
                  necessary to provide the Rush service. Rush will not sell your
                  User Content to third parties, use it for advertising purposes
                  without your consent, or claim it as our own original creative
                  work.
                </p>
                <h3 className="text-foreground font-semibold">
                  3.4 User Representations
                </h3>
                <p>
                  By submitting User Content, you represent and warrant that:
                </p>
                <ul className="list-disc list-inside space-y-1 ml-4">
                  <li>
                    You own or have obtained all necessary rights and
                    permissions to upload and license the content.
                  </li>
                  <li>
                    Your User Content does not infringe upon the intellectual
                    property rights of any third party.
                  </li>
                  <li>
                    You have obtained all necessary releases or consents from
                    individuals featured in your content.
                  </li>
                  <li>Your User Content complies with all applicable laws.</li>
                </ul>
                <h3 className="text-foreground font-semibold">
                  3.5 Blockchain Storage Notice
                </h3>
                <Callout>
                  <strong className="text-secondary">Note:</strong> Because Rush
                  is built on the Internet Computer blockchain, certain metadata
                  about your User Content (such as upload timestamps, content
                  identifiers, and engagement data) may be permanently stored
                  on-chain and cannot be fully deleted even after account
                  termination. Actual media files can be removed from active
                  display.
                </Callout>
              </div>
            </section>

            <Separator className="opacity-30" />

            {/* Section 4 */}
            <section>
              <SectionHeading id="s4" num="04" title="Content Guidelines" />
              <div className="space-y-4 text-muted-foreground">
                <h3 className="text-foreground font-semibold">
                  4.1 Permitted Content
                </h3>
                <p>
                  Rush welcomes a wide range of creative, educational, and
                  entertainment content including but not limited to: gaming
                  streams and commentary, sports and fitness content, music
                  performances (subject to copyright rules), creative arts and
                  crafts, educational tutorials, technology and coding streams,
                  travel and lifestyle content, cooking and culinary arts, talk
                  shows and podcasts, news and commentary, and community events.
                </p>
                <h3 className="text-foreground font-semibold">
                  4.2 Prohibited Content
                </h3>
                <p>
                  The following categories of content are strictly prohibited on
                  Rush:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li>
                    <strong className="text-foreground">
                      Sexual content involving minors:
                    </strong>{" "}
                    Any depiction, discussion, or facilitation of CSAM is
                    absolutely prohibited and will be reported to law
                    enforcement.
                  </li>
                  <li>
                    <strong className="text-foreground">
                      Graphic violence:
                    </strong>{" "}
                    Gratuitous depictions of real-world violence or gore.
                  </li>
                  <li>
                    <strong className="text-foreground">Hate speech:</strong>{" "}
                    Content that promotes hatred or discrimination based on
                    race, ethnicity, religion, gender, sexual orientation,
                    disability, or nationality.
                  </li>
                  <li>
                    <strong className="text-foreground">
                      Terrorism and extremism:
                    </strong>{" "}
                    Content that promotes or glorifies violent extremist
                    ideologies.
                  </li>
                  <li>
                    <strong className="text-foreground">
                      Doxxing and privacy violations:
                    </strong>{" "}
                    Sharing personally identifiable information about
                    individuals without their consent.
                  </li>
                  <li>
                    <strong className="text-foreground">
                      Malware and scams:
                    </strong>{" "}
                    Distributing malicious software, phishing links, or
                    operating fraudulent schemes.
                  </li>
                </ul>
                <h3 className="text-foreground font-semibold">
                  4.3 Mature Content
                </h3>
                <p>
                  Content rated 18+ may be permitted in designated mature
                  content categories with appropriate labeling. Creators must
                  enable the appropriate content rating in their channel
                  settings. Rush reserves the right to reclassify or remove
                  mislabeled content.
                </p>
                <h3 className="text-foreground font-semibold">
                  4.4 Copyrighted Music and Media
                </h3>
                <p>
                  You are responsible for ensuring that any music, video clips,
                  or other media used in your streams or uploads are properly
                  licensed. Repeated use of unlicensed copyrighted material will
                  result in escalating enforcement action as described in
                  Section 7.
                </p>
              </div>
            </section>

            <Separator className="opacity-30" />

            {/* Section 5 */}
            <section>
              <SectionHeading
                id="s5"
                num="05"
                title="Creator Program & Monetization"
              />
              <div className="space-y-4 text-muted-foreground">
                <Callout>
                  <strong className="text-secondary">
                    Rush Creator Economics:
                  </strong>{" "}
                  Creators keep <strong>98%</strong> of all revenue &mdash; Rush
                  takes only 2%. Subscriptions are priced at{" "}
                  <strong>$3.99/month</strong> per channel.
                </Callout>
                <h3 className="text-foreground font-semibold">
                  5.1 Creator Eligibility
                </h3>
                <p>
                  All registered Rush users are immediately eligible to access
                  creator tools, including the creator dashboard, analytics,
                  streaming features, and monetization. There is no follower
                  minimum, view threshold, or waiting period.
                </p>
                <h3 className="text-foreground font-semibold">
                  5.2 Subscription Revenue
                </h3>
                <p>
                  Creators may enable channel subscriptions priced at a flat
                  rate of{" "}
                  <strong className="text-foreground">$3.99 per month</strong>{" "}
                  per subscriber. Subscribers receive benefits including:
                  ad-free live stream viewing on that channel, exclusive
                  subscriber-only content (where enabled), and a subscriber
                  badge in live chat.
                </p>
                <h3 className="text-foreground font-semibold">
                  5.3 Revenue Split
                </h3>
                <p>
                  Rush operates on a{" "}
                  <strong className="text-foreground">
                    98% creator / 2% platform
                  </strong>{" "}
                  revenue split on all monetized activity, including
                  subscriptions, ad revenue shares, and view-based payouts. This
                  split is applied after payment processing fees imposed by
                  third-party payment processors.
                </p>
                <h3 className="text-foreground font-semibold">
                  5.4 View-Based Payouts
                </h3>
                <p>
                  Creators with monetization enabled may earn view-based payouts
                  on both long-form video content and past live stream
                  recordings. Payout rates are determined by engagement quality,
                  geographic viewership, and overall platform performance.
                </p>
                <h3 className="text-foreground font-semibold">
                  5.5 Payout Methods
                </h3>
                <ul className="list-disc list-inside space-y-1 ml-4">
                  <li>
                    <strong className="text-foreground">PayPal:</strong> Direct
                    transfer to a verified PayPal account.
                  </li>
                  <li>
                    <strong className="text-foreground">CashApp:</strong> Direct
                    transfer via CashApp $Cashtag.
                  </li>
                  <li>
                    <strong className="text-foreground">
                      Bank Transfer (ACH/Wire):
                    </strong>{" "}
                    Direct deposit to a verified bank account.
                  </li>
                </ul>
                <h3 className="text-foreground font-semibold">
                  5.6 Payout Schedule
                </h3>
                <p>
                  Payouts are processed monthly, within the first five business
                  days of each calendar month for the prior month&apos;s
                  earnings. A minimum earnings threshold of{" "}
                  <strong className="text-foreground">$50.00</strong> must be
                  met before a payout is issued. Earnings below the threshold
                  roll over to the following month.
                </p>
                <h3 className="text-foreground font-semibold">
                  5.7 Tax Responsibilities
                </h3>
                <p>
                  Creators are solely responsible for reporting and paying any
                  applicable taxes on income earned through Rush. Rush may
                  collect tax identification information and issue applicable
                  tax forms to qualifying creators in certain jurisdictions.
                </p>
              </div>
            </section>

            <Separator className="opacity-30" />

            {/* Section 6 */}
            <section>
              <SectionHeading id="s6" num="06" title="Advertising" />
              <div className="space-y-4 text-muted-foreground">
                <h3 className="text-foreground font-semibold">
                  6.1 Ad Display Policy
                </h3>
                <p>
                  Ads may appear on long-form video content for all viewers. On
                  live streams, ads are only displayed to non-subscribing
                  viewers. Active channel subscribers enjoy a completely ad-free
                  experience on that creator&apos;s live streams.
                </p>
                <h3 className="text-foreground font-semibold">
                  6.2 Creator Opt-In
                </h3>
                <p>
                  Advertising is opt-in for creators. Creators who enable ad
                  monetization agree to allow Rush to serve platform-approved
                  advertisements on their content. Creators may not separately
                  sell or arrange their own advertising placements without prior
                  written approval from Rush.
                </p>
                <h3 className="text-foreground font-semibold">
                  6.3 Ad Content Standards
                </h3>
                <p>
                  All advertisements served on Rush must comply with platform
                  content standards. Rush does not permit advertisements for:
                  illegal products or services, tobacco or vaping products
                  targeting minors, or misleading or fraudulent claims.
                </p>
                <h3 className="text-foreground font-semibold">
                  6.4 Sponsored Content Disclosure
                </h3>
                <p>
                  Creators who receive compensation from third parties to
                  promote products in their content must clearly disclose such
                  sponsorships in compliance with applicable advertising
                  disclosure laws (including FTC guidelines). Failure to
                  disclose sponsored content may result in account action.
                </p>
              </div>
            </section>

            <Separator className="opacity-30" />

            {/* Section 7 */}
            <section>
              <SectionHeading id="s7" num="07" title="DMCA & Copyright" />
              <div className="space-y-4 text-muted-foreground">
                <h3 className="text-foreground font-semibold">
                  7.1 Safe Harbor Compliance
                </h3>
                <p>
                  Rush respects intellectual property rights and complies with
                  the Digital Millennium Copyright Act (DMCA) and applicable
                  international copyright laws. Rush operates as a service
                  provider under the DMCA safe harbor provisions (17 U.S.C.
                  &sect; 512) and will respond expeditiously to valid takedown
                  notices.
                </p>
                <h3 className="text-foreground font-semibold">
                  7.2 Filing a Takedown Notice
                </h3>
                <p>
                  If you believe your copyrighted work has been infringed on
                  Rush, you may submit a DMCA takedown notice through our
                  in-platform copyright reporting tool. A valid notice must
                  include: a description of the copyrighted work, the URL of the
                  infringing content, your contact information, a statement of
                  good faith belief, and your physical or electronic signature.
                </p>
                <h3 className="text-foreground font-semibold">
                  7.3 Counter-Notices
                </h3>
                <p>
                  If you believe your content was wrongly removed, you may file
                  a counter-notice including: identification of the removed
                  content, a statement under penalty of perjury that the removal
                  was a mistake, and your contact information. Rush will forward
                  your counter-notice to the original complainant and may
                  restore the content absent a court action within 10 business
                  days.
                </p>
                <h3 className="text-foreground font-semibold">
                  7.4 Repeat Infringer Policy
                </h3>
                <p>
                  Accounts that receive{" "}
                  <strong className="text-foreground">
                    three or more valid DMCA takedown notices
                  </strong>{" "}
                  within any 12-month period will be subject to permanent
                  account termination.
                </p>
                <h3 className="text-foreground font-semibold">
                  7.5 False Claims
                </h3>
                <p>
                  Knowingly submitting a false or fraudulent DMCA takedown
                  notice is a violation of these Terms and may expose you to
                  legal liability under 17 U.S.C. &sect; 512(f).
                </p>
              </div>
            </section>

            <Separator className="opacity-30" />

            {/* Section 8 */}
            <section>
              <SectionHeading id="s8" num="08" title="Prohibited Conduct" />
              <div className="space-y-4 text-muted-foreground">
                <h3 className="text-foreground font-semibold">
                  8.1 Harassment and Abuse
                </h3>
                <ul className="list-disc list-inside space-y-1 ml-4">
                  <li>
                    Sending repeated, unwanted messages or engaging in targeted
                    harassment.
                  </li>
                  <li>
                    Organizing or encouraging others to harass or abuse a
                    specific user.
                  </li>
                  <li>
                    Posting threatening, intimidating, or abusive messages in
                    chat or comments.
                  </li>
                  <li>
                    Using hate speech directed at individuals based on protected
                    characteristics.
                  </li>
                </ul>
                <h3 className="text-foreground font-semibold">
                  8.2 Platform Manipulation
                </h3>
                <ul className="list-disc list-inside space-y-1 ml-4">
                  <li>
                    Using bots or automated scripts to inflate view counts,
                    followers, or engagement metrics.
                  </li>
                  <li>
                    Purchasing followers, views, or engagement from third-party
                    services.
                  </li>
                  <li>Coordinating inauthentic engagement campaigns.</li>
                  <li>
                    Gaming recommendation algorithms through artificial means.
                  </li>
                </ul>
                <h3 className="text-foreground font-semibold">
                  8.3 Impersonation and Fraud
                </h3>
                <ul className="list-disc list-inside space-y-1 ml-4">
                  <li>
                    Impersonating another person, creator, brand, or public
                    figure.
                  </li>
                  <li>Creating false profiles to deceive other users.</li>
                  <li>
                    Misrepresenting your identity, credentials, or affiliations.
                  </li>
                </ul>
                <h3 className="text-foreground font-semibold">
                  8.4 Security Violations
                </h3>
                <ul className="list-disc list-inside space-y-1 ml-4">
                  <li>
                    Attempting to probe or test the vulnerability of Rush
                    systems.
                  </li>
                  <li>
                    Attempting to gain unauthorized access to any account or
                    data.
                  </li>
                  <li>
                    Interfering with or disrupting Rush services or network
                    infrastructure.
                  </li>
                  <li>
                    Distributing malware or any malicious code through the
                    platform.
                  </li>
                </ul>
                <h3 className="text-foreground font-semibold">8.5 Spam</h3>
                <ul className="list-disc list-inside space-y-1 ml-4">
                  <li>Sending bulk unsolicited messages or spam content.</li>
                  <li>
                    Excessive self-promotion in other creators&apos; channels
                    without permission.
                  </li>
                  <li>
                    Posting repetitive, irrelevant content intended to flood
                    feeds.
                  </li>
                </ul>
              </div>
            </section>

            <Separator className="opacity-30" />

            {/* Section 9 */}
            <section>
              <SectionHeading
                id="s9"
                num="09"
                title="Moderation & Enforcement"
              />
              <div className="space-y-4 text-muted-foreground">
                <h3 className="text-foreground font-semibold">
                  9.1 Moderation Approach
                </h3>
                <p>
                  Rush uses a combination of AI-assisted automated detection and
                  human moderator review. Automated systems scan content for
                  known prohibited material. Human moderators review reported
                  content and make final enforcement decisions.
                </p>
                <h3 className="text-foreground font-semibold">
                  9.2 Enforcement Actions
                </h3>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li>
                    <strong className="text-foreground">Verbal Warning:</strong>{" "}
                    Notification of a minor violation with no immediate account
                    restriction.
                  </li>
                  <li>
                    <strong className="text-foreground">
                      Content Removal:
                    </strong>{" "}
                    Removal of specific content that violates these Terms.
                  </li>
                  <li>
                    <strong className="text-foreground">
                      Temporary Suspension:
                    </strong>{" "}
                    Account access restricted for a defined period (1 day, 7
                    days, or 30 days).
                  </li>
                  <li>
                    <strong className="text-foreground">
                      Monetization Suspension:
                    </strong>{" "}
                    Removal of creator monetization privileges pending
                    investigation.
                  </li>
                  <li>
                    <strong className="text-foreground">Permanent Ban:</strong>{" "}
                    Irrevocable termination of account for severe violations or
                    repeated offenses.
                  </li>
                </ul>
                <h3 className="text-foreground font-semibold">
                  9.3 Reporting Content
                </h3>
                <p>
                  Users may report content or accounts using the in-platform
                  reporting tools available on all content types. Reports are
                  reviewed within 48 hours for serious violations and within 7
                  business days for general reports. Rush does not reveal the
                  identity of users who submit reports.
                </p>
                <h3 className="text-foreground font-semibold">
                  9.4 Appeal Process
                </h3>
                <p>
                  Users who believe an enforcement action was applied in error
                  may submit an appeal within{" "}
                  <strong className="text-foreground">30 days</strong> of the
                  enforcement action through the account settings panel. Rush
                  will review and respond to appeals within 14 business days.
                  Appeal decisions are final.
                </p>
              </div>
            </section>

            <Separator className="opacity-30" />

            {/* Section 10 */}
            <section>
              <SectionHeading id="s10" num="10" title="Privacy & Data" />
              <div className="space-y-4 text-muted-foreground">
                <h3 className="text-foreground font-semibold">
                  10.1 Data We Collect
                </h3>
                <p>
                  Rush collects and processes: your account identifier (Internet
                  Identity principal ID), username and profile information,
                  content you upload or stream, interaction data (likes,
                  comments, follows, watch history), technical usage data, and
                  payment information processed through third-party providers.
                </p>
                <h3 className="text-foreground font-semibold">
                  10.2 How We Use Your Data
                </h3>
                <p>
                  Rush uses collected data to: operate and maintain platform
                  functionality, personalize content recommendations, process
                  monetization and payouts, enforce these Terms and prevent
                  fraud, comply with legal obligations, and improve platform
                  performance. Rush does not sell personal data to third-party
                  advertisers.
                </p>
                <h3 className="text-foreground font-semibold">
                  10.3 GDPR Compliance
                </h3>
                <p>
                  For users in the European Economic Area (EEA), Rush complies
                  with the General Data Protection Regulation (GDPR). You have
                  the following rights: right to access, right to rectification,
                  right to erasure (subject to blockchain storage limitations in
                  Section 3.5), right to data portability, right to restrict or
                  object to processing, and right to lodge a complaint with a
                  supervisory authority.
                </p>
                <h3 className="text-foreground font-semibold">
                  10.4 Data Retention
                </h3>
                <p>
                  Rush retains active account data for as long as your account
                  remains active. Watch history entries expire after{" "}
                  <strong className="text-foreground">90 days</strong>. Upon
                  account deletion, we remove your display profile and media
                  within 30 days. Some data may be retained longer to comply
                  with legal obligations.
                </p>
                <h3 className="text-foreground font-semibold">
                  10.5 Security Measures
                </h3>
                <p>
                  Rush employs industry-standard security measures including
                  encrypted data transmission, cryptographic access controls
                  provided by the Internet Computer protocol, and segregated
                  storage for financial information.
                </p>
              </div>
            </section>

            <Separator className="opacity-30" />

            {/* Section 11 */}
            <section>
              <SectionHeading id="s11" num="11" title="Intellectual Property" />
              <div className="space-y-4 text-muted-foreground">
                <h3 className="text-foreground font-semibold">
                  11.1 Rush Platform IP
                </h3>
                <p>
                  The Rush name, wordmark, logos, platform design, software,
                  code, algorithms, features, and all associated intellectual
                  property are owned exclusively by Rush and were created and
                  founded by{" "}
                  <strong className="text-primary">Corey M Tilton</strong>.
                  Nothing in these Terms grants you any right to use Rush&apos;s
                  trademarks, logos, or brand assets without prior written
                  permission.
                </p>
                <h3 className="text-foreground font-semibold">
                  11.2 User Content Ownership
                </h3>
                <p>
                  You retain ownership of all User Content you create.
                  Rush&apos;s license to your content is limited to what is
                  necessary to operate the platform and does not constitute
                  ownership or a claim to your creative work.
                </p>
                <h3 className="text-foreground font-semibold">
                  11.3 Feedback and Suggestions
                </h3>
                <p>
                  If you provide Rush with feedback or suggestions about
                  improving the platform, you grant Rush a perpetual,
                  irrevocable, royalty-free license to use that feedback for any
                  purpose without compensation or attribution. Rush is not
                  obligated to implement any feedback.
                </p>
                <h3 className="text-foreground font-semibold">
                  11.4 Trademark Notice
                </h3>
                <p>
                  RUSH&trade; is a trademark. Unauthorized use of the Rush name,
                  logo, or associated marks in any context that could cause
                  consumer confusion or disparage the brand is prohibited.
                </p>
              </div>
            </section>

            <Separator className="opacity-30" />

            {/* Section 12 */}
            <section>
              <SectionHeading id="s12" num="12" title="Third-Party Services" />
              <div className="space-y-4 text-muted-foreground">
                <h3 className="text-foreground font-semibold">
                  12.1 Game Data (IGDB & RAWG)
                </h3>
                <p>
                  Rush integrates game data from IGDB (Internet Games Database,
                  operated by Twitch Interactive, Inc.) and RAWG (rawg.io) to
                  power category and game selection features. Rush is not
                  affiliated with IGDB or RAWG beyond an API integration
                  relationship.
                </p>
                <h3 className="text-foreground font-semibold">
                  12.2 Internet Identity
                </h3>
                <p>
                  Authentication on Rush is handled by Internet Identity,
                  developed by DFINITY Foundation. Your use of Internet Identity
                  is also subject to DFINITY&apos;s applicable terms. Rush is
                  not responsible for Internet Identity service interruptions.
                </p>
                <h3 className="text-foreground font-semibold">
                  12.3 Payment Processors
                </h3>
                <p>
                  Creator payouts are processed through PayPal (PayPal Holdings,
                  Inc.), CashApp (Block, Inc.), and banking network providers.
                  Your use of these services is also governed by those
                  providers&apos; terms. Rush is not responsible for delays or
                  disputes originating within third-party payment networks.
                </p>
                <h3 className="text-foreground font-semibold">
                  12.4 RTMP Streaming Integration
                </h3>
                <p>
                  Rush supports RTMP streaming from OBS Studio, Streamlabs, and
                  any RTMP-capable encoder. These are third-party products not
                  affiliated with Rush. Rush provides stream keys and RTMP
                  endpoints to facilitate this integration but is not
                  responsible for technical issues arising from third-party
                  broadcasting software.
                </p>
                <h3 className="text-foreground font-semibold">
                  12.5 Third-Party Links
                </h3>
                <p>
                  Rush may contain links to third-party websites or services
                  provided for convenience only. Rush does not endorse or assume
                  responsibility for the content or terms of any third-party
                  site.
                </p>
              </div>
            </section>

            <Separator className="opacity-30" />

            {/* Section 13 */}
            <section>
              <SectionHeading id="s13" num="13" title="Termination" />
              <div className="space-y-4 text-muted-foreground">
                <h3 className="text-foreground font-semibold">
                  13.1 Voluntary Termination
                </h3>
                <p>
                  You may close your Rush account at any time through your
                  account settings. Your public profile, uploaded videos, and
                  live stream content will be removed from public display within
                  30 days. Any pending earnings meeting the minimum payout
                  threshold will be disbursed in the next regular payout cycle.
                </p>
                <h3 className="text-foreground font-semibold">
                  13.2 Involuntary Termination by Rush
                </h3>
                <p>
                  Rush may suspend or terminate your account at any time, with
                  or without notice, if we determine that you have violated
                  these Terms, engaged in fraudulent activity, posed a security
                  risk, or for any other legitimate business reason.
                </p>
                <h3 className="text-foreground font-semibold">
                  13.3 Effect of Termination
                </h3>
                <p>
                  Upon termination, all rights and licenses granted to you under
                  these Terms immediately cease. For terminations due to serious
                  policy violations or fraud, outstanding earnings may be
                  forfeited in their entirety.
                </p>
                <h3 className="text-foreground font-semibold">13.4 Survival</h3>
                <p>
                  Sections 3, 7, 10, 11, 14, and 15 shall survive the
                  termination of your account and these Terms.
                </p>
              </div>
            </section>

            <Separator className="opacity-30" />

            {/* Section 14 */}
            <section>
              <SectionHeading
                id="s14"
                num="14"
                title="Limitation of Liability & Disclaimers"
              />
              <div className="space-y-4 text-muted-foreground">
                <h3 className="text-foreground font-semibold">
                  14.1 Service Provided &quot;As-Is&quot;
                </h3>
                <p>
                  RUSH IS PROVIDED ON AN &quot;AS IS&quot; AND &quot;AS
                  AVAILABLE&quot; BASIS WITHOUT WARRANTIES OF ANY KIND, EXPRESS
                  OR IMPLIED, INCLUDING BUT NOT LIMITED TO WARRANTIES OF
                  MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, TITLE, AND
                  NON-INFRINGEMENT.
                </p>
                <h3 className="text-foreground font-semibold">
                  14.2 Limitation of Liability
                </h3>
                <p>
                  TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW, IN NO EVENT
                  WILL RUSH, ITS OPERATORS, AFFILIATES, OR DIRECTORS BE LIABLE
                  FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR
                  PUNITIVE DAMAGES, INCLUDING BUT NOT LIMITED TO LOSS OF
                  PROFITS, LOSS OF DATA, OR BUSINESS INTERRUPTION.
                </p>
                <h3 className="text-foreground font-semibold">
                  14.3 Liability Cap
                </h3>
                <p>
                  Rush&apos;s total liability to you for all claims shall not
                  exceed the greater of: (a) the total amount paid by you to
                  Rush in the 12 months prior to the claim, or (b) one hundred
                  US dollars ($100.00).
                </p>
                <h3 className="text-foreground font-semibold">
                  14.4 User Content Disclaimer
                </h3>
                <p>
                  Rush is not responsible for User Content posted by third
                  parties. We do not endorse, verify, or guarantee the accuracy
                  of any user-generated content.
                </p>
                <Callout>
                  <strong className="text-secondary">Note:</strong> Some
                  jurisdictions do not allow the exclusion of certain warranties
                  or limitation of liability for incidental or consequential
                  damages. In such jurisdictions, Rush&apos;s liability shall be
                  limited to the greatest extent permitted by law.
                </Callout>
              </div>
            </section>

            <Separator className="opacity-30" />

            {/* Section 15 */}
            <section>
              <SectionHeading
                id="s15"
                num="15"
                title="Dispute Resolution & Governing Law"
              />
              <div className="space-y-4 text-muted-foreground">
                <h3 className="text-foreground font-semibold">
                  15.1 Informal Resolution
                </h3>
                <p>
                  Before initiating any formal legal proceedings, you agree to
                  first attempt to resolve any dispute with Rush informally by
                  contacting us through the platform&apos;s support system. We
                  will make good faith efforts to resolve disputes within 30
                  days.
                </p>
                <h3 className="text-foreground font-semibold">
                  15.2 Binding Arbitration
                </h3>
                <p>
                  If informal resolution fails, you agree that any dispute
                  arising out of or relating to these Terms will be resolved
                  exclusively through{" "}
                  <strong className="text-foreground">
                    binding arbitration
                  </strong>
                  , rather than in court. The arbitration shall be conducted
                  under the rules of the American Arbitration Association (AAA)
                  or equivalent in your jurisdiction.
                </p>
                <h3 className="text-foreground font-semibold">
                  15.3 Class Action Waiver
                </h3>
                <p>
                  YOU AND RUSH EACH WAIVE THE RIGHT TO PARTICIPATE IN CLASS
                  ACTION LAWSUITS OR CLASS-WIDE ARBITRATION. ALL CLAIMS MUST BE
                  BROUGHT ON AN INDIVIDUAL BASIS.
                </p>
                <h3 className="text-foreground font-semibold">
                  15.4 Exceptions to Arbitration
                </h3>
                <p>
                  Either party may seek emergency injunctive relief in a court
                  of competent jurisdiction to prevent irreparable harm pending
                  arbitration. Claims involving intellectual property
                  infringement may also be brought in court.
                </p>
                <h3 className="text-foreground font-semibold">
                  15.5 Governing Law
                </h3>
                <p>
                  These Terms shall be governed by the laws of the{" "}
                  <strong className="text-foreground">
                    State of California, United States
                  </strong>
                  , without regard to conflict of law principles.
                </p>
              </div>
            </section>

            <Separator className="opacity-30" />

            {/* Section 16 */}
            <section>
              <SectionHeading id="s16" num="16" title="Changes to Terms" />
              <div className="space-y-4 text-muted-foreground">
                <h3 className="text-foreground font-semibold">
                  16.1 Right to Amend
                </h3>
                <p>
                  Rush reserves the right to modify these Terms at any time. We
                  will provide notice of material changes through an in-platform
                  notification, a banner on the Rush homepage, or an update to
                  the &quot;Last Updated&quot; date at the top of this page.
                </p>
                <h3 className="text-foreground font-semibold">
                  16.2 Acceptance of Changes
                </h3>
                <p>
                  Your continued use of Rush after changes become effective
                  constitutes your acceptance of the revised Terms. If you do
                  not agree to the revised Terms, you must stop using Rush.
                </p>
                <h3 className="text-foreground font-semibold">
                  16.3 Effective Date of Changes
                </h3>
                <p>
                  For significant changes affecting user rights, we will provide
                  at least{" "}
                  <strong className="text-foreground">
                    14 days&apos; notice
                  </strong>{" "}
                  before the new Terms take effect.
                </p>
              </div>
            </section>

            <Separator className="opacity-30" />

            {/* Section 17 */}
            <section>
              <SectionHeading id="s17" num="17" title="Contact Information" />
              <div className="space-y-4 text-muted-foreground">
                <p>
                  If you have questions, concerns, or requests related to these
                  Terms, please contact Rush through the following channels:
                </p>
                <ul className="space-y-3">
                  <li>
                    <strong className="text-foreground">
                      General Support:
                    </strong>{" "}
                    Use the in-platform Help &amp; Support feature accessible
                    from your account menu.
                  </li>
                  <li>
                    <strong className="text-foreground">
                      DMCA / Copyright Inquiries:
                    </strong>{" "}
                    Use the Copyright Reporting tool available on any content
                    page.
                  </li>
                  <li>
                    <strong className="text-foreground">
                      Privacy Requests (GDPR):
                    </strong>{" "}
                    Submit data subject requests through Privacy Settings in
                    your account.
                  </li>
                  <li>
                    <strong className="text-foreground">
                      Creator Payout Issues:
                    </strong>{" "}
                    Use the Creator Dashboard support ticket system.
                  </li>
                </ul>
                <p>
                  Rush strives to respond to all support inquiries within 5
                  business days.
                </p>
              </div>
            </section>

            {/* Footer callout */}
            <div className="bg-primary/10 border border-primary/30 rounded-xl p-6 flex items-start gap-4">
              <Zap className="h-6 w-6 text-primary flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-foreground mb-1">
                  By using Rush, you acknowledge that you have read, understood,
                  and agree to be bound by these Terms of Service.
                </p>
                <p className="text-sm text-muted-foreground">
                  For the full platform overview including technical
                  architecture and feature documentation, see the{" "}
                  <Link
                    to="/whitepaper"
                    className="text-secondary hover:underline"
                  >
                    Rush Whitepaper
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
