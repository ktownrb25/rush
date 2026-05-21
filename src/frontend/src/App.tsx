import { Toaster } from "@/components/ui/sonner";
import {
  RouterProvider,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { ThemeProvider } from "next-themes";
import Layout from "./components/Layout";
import AboutPage from "./pages/AboutPage";
import AiCoachPage from "./pages/AiCoachPage";
import AnalyticsDashboardPage from "./pages/AnalyticsDashboardPage";
import BookmarksPage from "./pages/BookmarksPage";
import ClipsPage from "./pages/ClipsPage";
import ContactPage from "./pages/ContactPage";
import CreatorDashboardPage from "./pages/CreatorDashboardPage";
import CreatorGuidelinesPage from "./pages/CreatorGuidelinesPage";
import DiscoverPage from "./pages/DiscoverPage";
import EventCalendarPage from "./pages/EventCalendarPage";
import ExplorePage from "./pages/ExplorePage";
import FeedsPage from "./pages/FeedsPage";
import ForumPage from "./pages/ForumPage";
import FriendsPage from "./pages/FriendsPage";
import GroupDetailPage from "./pages/GroupDetailPage";
import GroupsPage from "./pages/GroupsPage";
import HelpCenterPage from "./pages/HelpCenterPage";
import HomePage from "./pages/HomePage";
import LiveStreamsPage from "./pages/LiveStreamsPage";
import LongVideosPage from "./pages/LongVideosPage";
import LoyaltyPage from "./pages/LoyaltyPage";
import MessagesPage from "./pages/MessagesPage";
import MobileStreamPage from "./pages/MobileStreamPage";
import ModerationDashboardPage from "./pages/ModerationDashboardPage";
import NewsfeedPage from "./pages/NewsfeedPage";
import NotificationsPage from "./pages/NotificationsPage";
import PrivacyPage from "./pages/PrivacyPage";
import ProfilePage from "./pages/ProfilePage";
import SettingsPage from "./pages/SettingsPage";
import ShortVideosPage from "./pages/ShortVideosPage";
import StartStreamPage from "./pages/StartStreamPage";
import StreamPlayerPage from "./pages/StreamPlayerPage";
import TermsPage from "./pages/TermsPage";
import UploadPage from "./pages/UploadPage";
import VideoPlayerPage from "./pages/VideoPlayerPage";
import WatchHistoryPage from "./pages/WatchHistoryPage";
import WatchPartyPage from "./pages/WatchPartyPage";
import WhitepaperPage from "./pages/WhitepaperPage";

const rootRoute = createRootRoute({
  component: Layout,
});

const aboutRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/about",
  component: AboutPage,
});

const feedsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/feeds",
  component: FeedsPage,
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: HomePage,
});

const shortVideosRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/shorts",
  component: ShortVideosPage,
});

const longVideosRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/videos",
  component: LongVideosPage,
});

const liveStreamsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/live",
  component: LiveStreamsPage,
});

const streamPlayerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/stream/$streamId",
  component: StreamPlayerPage,
});

const startStreamRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/start-stream",
  component: StartStreamPage,
});

const profileRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/profile/$userId",
  component: ProfilePage,
});

const forumRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/forum",
  component: ForumPage,
});

const groupsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/groups",
  component: GroupsPage,
});

const groupDetailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/groups/$groupId",
  component: GroupDetailPage,
});

const newsfeedRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/newsfeed",
  component: NewsfeedPage,
});

const friendsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/friends",
  component: FriendsPage,
});

const videoPlayerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/watch/$videoId",
  component: VideoPlayerPage,
});

const uploadRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/upload",
  component: UploadPage,
});

const creatorDashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/creator-dashboard",
  component: CreatorDashboardPage,
});

const settingsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/settings",
  component: SettingsPage,
});

const moderationDashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/moderation",
  component: ModerationDashboardPage,
});

const analyticsDashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/analytics",
  component: AnalyticsDashboardPage,
});

const eventCalendarRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/calendar",
  component: EventCalendarPage,
});

const termsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/terms",
  component: TermsPage,
});

const whitepaperRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/whitepaper",
  component: WhitepaperPage,
});

const privacyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/privacy",
  component: PrivacyPage,
});

const helpRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/help",
  component: HelpCenterPage,
});

const creatorGuidelinesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/creator-guidelines",
  component: CreatorGuidelinesPage,
});

const contactRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/contact",
  component: ContactPage,
});

// New RUSH routes
const discoverRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/discover",
  component: DiscoverPage,
});

const clipsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/clips",
  component: ClipsPage,
});

const mobileStreamRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/mobile-stream",
  component: MobileStreamPage,
});

const watchPartyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/watch-party/$partyId",
  component: WatchPartyPage,
});

const loyaltyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/loyalty",
  component: LoyaltyPage,
});

const aiCoachRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/ai-coach",
  component: AiCoachPage,
});

const watchHistoryRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/watch-history",
  component: WatchHistoryPage,
});

const notificationsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/notifications",
  component: NotificationsPage,
});

const bookmarksRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/bookmarks",
  component: BookmarksPage,
});

const exploreRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/explore",
  component: ExplorePage,
});

const messagesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/messages",
  component: MessagesPage,
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  aboutRoute,
  feedsRoute,
  shortVideosRoute,
  longVideosRoute,
  liveStreamsRoute,
  streamPlayerRoute,
  startStreamRoute,
  profileRoute,
  forumRoute,
  groupsRoute,
  groupDetailRoute,
  newsfeedRoute,
  friendsRoute,
  videoPlayerRoute,
  uploadRoute,
  creatorDashboardRoute,
  settingsRoute,
  moderationDashboardRoute,
  analyticsDashboardRoute,
  eventCalendarRoute,
  termsRoute,
  whitepaperRoute,
  privacyRoute,
  helpRoute,
  creatorGuidelinesRoute,
  contactRoute,
  discoverRoute,
  clipsRoute,
  mobileStreamRoute,
  watchPartyRoute,
  loyaltyRoute,
  aiCoachRoute,
  watchHistoryRoute,
  notificationsRoute,
  bookmarksRoute,
  exploreRoute,
  messagesRoute,
]);

const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

export default function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
      <RouterProvider router={router} />
      <Toaster />
    </ThemeProvider>
  );
}
