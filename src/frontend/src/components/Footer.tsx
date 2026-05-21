import { Link } from "@tanstack/react-router";
import { Heart } from "lucide-react";

export default function Footer() {
  const year = new Date().getFullYear();
  const utm = `https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(typeof window !== "undefined" ? window.location.hostname : "rush")}`;

  return (
    <footer className="border-t border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container py-6">
        <div className="flex flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
          <p className="flex items-center gap-1">
            © {year} RUSH. Built with{" "}
            <Heart className="h-4 w-4 text-destructive fill-destructive" />{" "}
            using{" "}
            <a
              href={utm}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              caffeine.ai
            </a>
          </p>
          <div className="flex items-center gap-4">
            <Link
              to="/about"
              className="text-muted-foreground hover:text-primary transition-colors"
              data-ocid="footer.about_link"
            >
              About Rush
            </Link>
            <span className="text-border">·</span>
            <Link
              to="/terms"
              className="text-muted-foreground hover:text-primary transition-colors"
              data-ocid="footer.terms_link"
            >
              Terms of Service
            </Link>
            <span className="text-border">·</span>
            <Link
              to="/whitepaper"
              className="text-muted-foreground hover:text-primary transition-colors"
              data-ocid="footer.whitepaper_link"
            >
              Whitepaper
            </Link>{" "}
            <span className="text-border">·</span>
            <Link
              to="/privacy"
              className="text-muted-foreground hover:text-primary transition-colors"
              data-ocid="footer.privacy_link"
            >
              Privacy Policy
            </Link>
            <span className="text-border">·</span>
            <Link
              to="/help"
              className="text-muted-foreground hover:text-primary transition-colors"
              data-ocid="footer.help_link"
            >
              Help Center
            </Link>
            <span className="text-border">·</span>
            <Link
              to="/creator-guidelines"
              className="text-muted-foreground hover:text-primary transition-colors"
              data-ocid="footer.creator_guidelines_link"
            >
              Creator Guidelines
            </Link>
            <span className="text-border">·</span>
            <Link
              to="/contact"
              className="text-muted-foreground hover:text-primary transition-colors"
              data-ocid="footer.contact_link"
            >
              Contact
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
