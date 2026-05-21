import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import {
  Bell,
  Bookmark,
  ChevronDown,
  DollarSign,
  FileText,
  History,
  MessageSquare,
  Radio,
  Settings,
  Shield,
  Smartphone,
  Upload,
  User,
} from "lucide-react";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useGetNotifications,
  useGetUnreadDMCount,
  useIsCallerAdmin,
} from "../hooks/useQueries";
import { RushLogoFull } from "./RushLogo";

export default function Header() {
  const { login, clear, loginStatus, identity } = useInternetIdentity();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const { data: notifications } = useGetNotifications();
  const { data: isAdmin } = useIsCallerAdmin();
  const { data: unreadDMCount } = useGetUnreadDMCount();

  const isAuthenticated = !!identity;
  const disabled = loginStatus === "logging-in";
  const unreadCount = notifications?.filter((n) => !n.read).length || 0;
  const dmUnreadCount = Number(unreadDMCount ?? 0);

  const handleAuth = async () => {
    if (isAuthenticated) {
      await clear();
      queryClient.clear();
      navigate({ to: "/" });
    } else {
      try {
        await login();
      } catch (error: unknown) {
        const err = error as Error;
        console.error("Login error:", err);
        if (err.message === "User is already authenticated") {
          await clear();
          setTimeout(() => login(), 300);
        }
      }
    }
  };

  const handleProfileClick = () => {
    if (identity) {
      navigate({
        to: "/profile/$userId",
        params: { userId: identity.getPrincipal().toString() },
      });
    }
  };

  const isActive = (path: string) => {
    if (path === "/") {
      return location.pathname === "/" || location.pathname === "/newsfeed";
    }
    return (
      location.pathname === path || location.pathname.startsWith(`${path}/`)
    );
  };

  const tabs = [
    { label: "For You", path: "/" },
    { label: "Shorts", path: "/shorts" },
    { label: "Videos", path: "/videos" },
    { label: "Live", path: "/live" },
    { label: "Explore", path: "/explore" },
    { label: "Discover", path: "/discover" },
    { label: "Friends", path: "/friends" },
    { label: "Groups", path: "/groups" },
  ];

  return (
    <header className="sticky top-0 z-50 w-full">
      {/* Row 1: Brand bar */}
      <div className="bg-black border-b border-white/10">
        <div className="container flex h-14 items-center justify-between">
          <Link
            to="/"
            className="flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6500]"
            data-ocid="nav.logo_link"
          >
            <RushLogoFull className="h-9 w-auto" />
          </Link>

          <div className="flex items-center gap-1">
            {isAuthenticated && (
              <>
                <Button
                  variant="ghost"
                  size="icon"
                  className="relative h-9 w-9 text-white/60 hover:text-[#FFE500] hover:bg-white/5"
                  onClick={() => navigate({ to: "/messages" })}
                  data-ocid="nav.messages_button"
                >
                  <MessageSquare className="h-4 w-4" />
                  {dmUnreadCount > 0 && (
                    <Badge className="absolute -top-1 -right-1 h-4 w-4 flex items-center justify-center p-0 text-[10px] bg-[#FF6500] text-white border-0">
                      {dmUnreadCount}
                    </Badge>
                  )}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="relative h-9 w-9 text-white/60 hover:text-[#FFE500] hover:bg-white/5"
                  onClick={() => navigate({ to: "/notifications" })}
                  data-ocid="nav.notifications_button"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <Badge
                      variant="destructive"
                      className="absolute -top-1 -right-1 h-4 w-4 flex items-center justify-center p-0 text-[10px]"
                    >
                      {unreadCount}
                    </Badge>
                  )}
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9 text-white/60 hover:text-[#FFE500] hover:bg-white/5"
                      data-ocid="nav.create_dropdown"
                    >
                      <Upload className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuItem asChild>
                      <Link
                        to="/upload"
                        className="flex items-center gap-2 cursor-pointer"
                        data-ocid="nav.upload_link"
                      >
                        <Upload className="h-4 w-4" />
                        Upload Video
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link
                        to="/start-stream"
                        className="flex items-center gap-2 cursor-pointer"
                        data-ocid="nav.start_stream_link"
                      >
                        <Radio className="h-4 w-4" />
                        Go Live
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link
                        to="/mobile-stream"
                        className="flex items-center gap-2 cursor-pointer"
                        data-ocid="nav.mobile_stream_link"
                      >
                        <Smartphone className="h-4 w-4" />
                        Mobile Stream
                      </Link>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                <Link to="/creator-dashboard">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 text-white/60 hover:text-[#FFE500] hover:bg-white/5"
                    data-ocid="nav.dashboard_link"
                  >
                    <DollarSign className="h-4 w-4" />
                  </Button>
                </Link>
                {isAdmin && (
                  <Link to="/moderation">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9 text-white/60 hover:text-[#FFE500] hover:bg-white/5"
                      data-ocid="nav.moderation_link"
                    >
                      <Shield className="h-4 w-4" />
                    </Button>
                  </Link>
                )}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9 text-white/60 hover:text-[#FFE500] hover:bg-white/5"
                      data-ocid="nav.user_menu_button"
                    >
                      <User className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuItem
                      onClick={handleProfileClick}
                      className="cursor-pointer"
                      data-ocid="nav.profile_link"
                    >
                      <User className="h-4 w-4 mr-2" />
                      Profile
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link
                        to="/watch-history"
                        className="flex items-center cursor-pointer"
                        data-ocid="nav.watch_history_link"
                      >
                        <History className="h-4 w-4 mr-2" />
                        Watch History
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link
                        to="/bookmarks"
                        className="flex items-center cursor-pointer"
                        data-ocid="nav.bookmarks_link"
                      >
                        <Bookmark className="h-4 w-4 mr-2" />
                        Bookmarks
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link
                        to="/settings"
                        className="flex items-center cursor-pointer"
                        data-ocid="nav.settings_link"
                      >
                        <Settings className="h-4 w-4 mr-2" />
                        Settings
                      </Link>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            )}
            <Button
              onClick={handleAuth}
              disabled={disabled}
              variant={isAuthenticated ? "outline" : "default"}
              size="sm"
              className={
                isAuthenticated
                  ? "border-white/20 text-white hover:bg-white/10 hover:text-white"
                  : "bg-[#FF6500] text-black font-semibold hover:bg-[#FF6500]/90"
              }
              data-ocid="nav.auth_button"
            >
              {loginStatus === "logging-in"
                ? "..."
                : isAuthenticated
                  ? "Logout"
                  : "Login"}
            </Button>
          </div>
        </div>
      </div>

      {/* Row 2: Tabs bar */}
      <div className="bg-[#0a0a0a] border-b border-white/10">
        <div className="container">
          <nav className="flex items-center gap-1 overflow-x-auto py-0">
            {tabs.map((tab) => {
              const active = isActive(tab.path);
              return (
                <Link
                  key={tab.path}
                  to={tab.path}
                  className={`relative shrink-0 px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? "text-[#FFE500]"
                      : "text-white/50 hover:text-white/80"
                  }`}
                  data-ocid={`nav.tab.${tab.label.toLowerCase().replace(/\s+/g, "_")}`}
                >
                  {tab.label}
                  {active && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#FF6500]" />
                  )}
                </Link>
              );
            })}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="relative shrink-0 flex items-center gap-1 px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap text-white/50 hover:text-white/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6500]"
                  data-ocid="nav.tab.legal"
                >
                  <FileText className="h-3.5 w-3.5" />
                  Legal
                  <ChevronDown className="h-3 w-3" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                className="w-52 bg-[#0a0a0a] border border-[#FF6500]/60 text-white z-50"
              >
                <DropdownMenuItem asChild>
                  <Link
                    to="/about"
                    className="flex items-center gap-2 cursor-pointer focus:bg-white/10 focus:text-[#FFE500]"
                    data-ocid="nav.legal.about"
                  >
                    About Rush
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link
                    to="/terms"
                    className="flex items-center gap-2 cursor-pointer focus:bg-white/10 focus:text-[#FFE500]"
                    data-ocid="nav.legal.terms"
                  >
                    Terms of Service
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link
                    to="/privacy"
                    className="flex items-center gap-2 cursor-pointer focus:bg-white/10 focus:text-[#FFE500]"
                    data-ocid="nav.legal.privacy"
                  >
                    Privacy Policy
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link
                    to="/whitepaper"
                    className="flex items-center gap-2 cursor-pointer focus:bg-white/10 focus:text-[#FFE500]"
                    data-ocid="nav.legal.whitepaper"
                  >
                    Whitepaper
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link
                    to="/creator-guidelines"
                    className="flex items-center gap-2 cursor-pointer focus:bg-white/10 focus:text-[#FFE500]"
                    data-ocid="nav.legal.creator_guidelines"
                  >
                    Creator Guidelines
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link
                    to="/help"
                    className="flex items-center gap-2 cursor-pointer focus:bg-white/10 focus:text-[#FFE500]"
                    data-ocid="nav.legal.help"
                  >
                    Help Center
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link
                    to="/contact"
                    className="flex items-center gap-2 cursor-pointer focus:bg-white/10 focus:text-[#FFE500]"
                    data-ocid="nav.legal.contact"
                  >
                    Contact / Licensing
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </nav>
        </div>
      </div>
    </header>
  );
}
