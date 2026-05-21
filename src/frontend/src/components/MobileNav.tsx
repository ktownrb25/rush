import { cn } from "@/lib/utils";
import { Link, useLocation } from "@tanstack/react-router";
import {
  Bookmark,
  Compass,
  Film,
  MessageSquare,
  Radio,
  Video,
} from "lucide-react";
import { useGetUnreadDMCount } from "../hooks/useQueries";

export default function MobileNav() {
  const location = useLocation();
  const { data: dmCount } = useGetUnreadDMCount();
  const unreadDMCount = Number(dmCount ?? BigInt(0));

  const tabs = [
    { path: "/videos", label: "Videos", icon: Film },
    { path: "/shorts", label: "Shorts", icon: Video },
    { path: "/live", label: "Live", icon: Radio },
    { path: "/explore", label: "Explore", icon: Compass },
    { path: "/bookmarks", label: "Saved", icon: Bookmark },
    {
      path: "/messages",
      label: "DMs",
      icon: MessageSquare,
      badge: unreadDMCount,
    },
  ];

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-t border-border/40">
      <div className="grid grid-cols-6 h-16">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = location.pathname === tab.path;
          const badge = (
            tab as {
              path: string;
              label: string;
              icon: typeof Film;
              badge?: number;
            }
          ).badge;

          return (
            <Link
              key={tab.path}
              to={tab.path}
              data-ocid={`mobile_nav.${tab.label.toLowerCase()}_tab`}
              className={cn(
                "flex flex-col items-center justify-center gap-1 transition-colors relative",
                isActive
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <div className="relative">
                <Icon
                  className={cn("h-5 w-5", isActive && "fill-primary/20")}
                />
                {badge != null && badge > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 h-4 w-4 rounded-full bg-primary text-primary-foreground text-[9px] font-bold flex items-center justify-center leading-none">
                    {badge > 9 ? "9+" : badge}
                  </span>
                )}
              </div>
              <span className="text-xs font-medium">{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
