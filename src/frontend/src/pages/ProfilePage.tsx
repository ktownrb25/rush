import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Principal } from "@icp-sdk/core/principal";
import { Link, useNavigate, useParams } from "@tanstack/react-router";
import {
  BadgeCheck,
  Calendar,
  Clapperboard,
  DollarSign,
  Edit2,
  Eye,
  Film,
  Play,
  Radio,
  RefreshCw,
  Share2,
  Tv2,
  User,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  Video as VideoIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { FriendStatus } from "../backend";
import VideoCard from "../components/VideoCard";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useAcceptFriendRequest,
  useFollowUser,
  useGetFriendStatus,
  useGetProfileClips,
  useGetProfileVideos,
  useGetPublicProfile,
  useGetUserProfile,
  useRemoveFriend,
  useSaveCallerUserProfile,
  useSendFriendRequest,
  useUnfollowUser,
} from "../hooks/useQueries";

function StatBlock({
  label,
  value,
}: { label: string; value: string | number }) {
  return (
    <div className="flex flex-col items-center px-4 py-3 rounded-xl bg-muted/40 border border-border min-w-[80px]">
      <span className="font-bold text-lg text-foreground leading-none">
        {value}
      </span>
      <span className="text-xs text-muted-foreground mt-1">{label}</span>
    </div>
  );
}

function formatCount(n: bigint | number): string {
  const num = Number(n);
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return num.toString();
}

function ClipCard({ clip }: { clip: import("../backend").StreamClip }) {
  const formatTime = (ts: bigint) => {
    const d = new Date(Number(ts) / 1_000_000);
    const diff = (Date.now() - d.getTime()) / 1000;
    if (diff < 60) return "Just now";
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
  };

  return (
    <Link to="/stream/$streamId" params={{ streamId: clip.streamId }}>
      <div className="group rounded-xl overflow-hidden border border-border bg-card hover:border-primary/60 hover-neon-glow transition-all cursor-pointer">
        <div className="relative aspect-video bg-muted flex items-center justify-center">
          <Clapperboard className="h-10 w-10 text-muted-foreground/40" />
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <div className="h-12 w-12 rounded-full bg-primary/90 flex items-center justify-center">
              <Play className="h-6 w-6 text-primary-foreground fill-current" />
            </div>
          </div>
          <Badge
            variant="secondary"
            className="absolute top-2 left-2 pointer-events-none text-xs"
          >
            Clip
          </Badge>
        </div>
        <div className="p-3">
          <p className="font-semibold text-sm line-clamp-2 group-hover:text-primary transition-colors">
            {clip.title}
          </p>
          <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Share2 className="h-3 w-3" />
              {formatCount(clip.shareCount)}
            </span>
            <span className="ml-auto">{formatTime(clip.createdAt)}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}

function ProfileSkeleton() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6 animate-pulse">
      <div className="flex gap-6 items-start">
        <Skeleton className="h-28 w-28 rounded-full shrink-0" />
        <div className="flex-1 space-y-3">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-4 w-full max-w-sm" />
          <div className="flex gap-3 pt-1">
            <Skeleton className="h-12 w-20 rounded-xl" />
            <Skeleton className="h-12 w-20 rounded-xl" />
            <Skeleton className="h-12 w-20 rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}

function EditProfileModal({
  open,
  onClose,
  currentUsername,
  currentBio,
  currentProfile,
}: {
  open: boolean;
  onClose: () => void;
  currentUsername: string;
  currentBio: string;
  currentProfile: import("../backend").UserProfile | null | undefined;
}) {
  const [username, setUsername] = useState(currentUsername);
  const [bio, setBio] = useState(currentBio);
  const saveProfile = useSaveCallerUserProfile();

  const handleSave = async () => {
    if (!currentProfile) {
      toast.error("Profile data not loaded yet, please try again.");
      return;
    }
    try {
      await saveProfile.mutateAsync({
        ...currentProfile,
        username: username.trim() || currentProfile.username,
        bio: bio.trim(),
      });
      toast.success("Profile updated!");
      onClose();
    } catch (err) {
      console.error("Profile save error:", err);
      toast.error("Failed to save profile. Please try again.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent data-ocid="edit-profile.dialog" className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Profile</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <Label htmlFor="ep-username">Username</Label>
            <Input
              id="ep-username"
              data-ocid="edit-profile.username.input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Your username"
              disabled={saveProfile.isPending}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ep-bio">Bio</Label>
            <textarea
              id="ep-bio"
              data-ocid="edit-profile.bio.textarea"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell the world about yourself..."
              rows={3}
              disabled={saveProfile.isPending}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={onClose}
              disabled={saveProfile.isPending}
              data-ocid="edit-profile.cancel_button"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={saveProfile.isPending}
              data-ocid="edit-profile.save_button"
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {saveProfile.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ── Friend Action Button ──────────────────────────────────────────────────────
function FriendActionButton({
  targetPrincipal,
}: { targetPrincipal: Principal }) {
  const {
    data: status,
    isLoading,
    refetch,
  } = useGetFriendStatus(targetPrincipal);
  const sendRequest = useSendFriendRequest();
  const acceptRequest = useAcceptFriendRequest();
  const removeFriend = useRemoveFriend();

  const isPending =
    sendRequest.isPending || acceptRequest.isPending || removeFriend.isPending;

  const handleSend = async () => {
    try {
      await sendRequest.mutateAsync(targetPrincipal);
      await refetch();
      toast.success("Friend request sent!");
    } catch {
      toast.error("Could not send friend request. Please try again.", {
        action: { label: "Retry", onClick: handleSend },
      });
    }
  };

  const handleAccept = async () => {
    try {
      await acceptRequest.mutateAsync(targetPrincipal);
      await refetch();
      toast.success("You are now friends!");
    } catch {
      toast.error("Could not accept friend request. Please try again.", {
        action: { label: "Retry", onClick: handleAccept },
      });
    }
  };

  const handleRemove = async () => {
    try {
      await removeFriend.mutateAsync(targetPrincipal);
      await refetch();
      toast.success("Friend removed.");
    } catch {
      toast.error("Could not remove friend. Please try again.", {
        action: { label: "Retry", onClick: handleRemove },
      });
    }
  };

  if (isLoading) {
    return (
      <Button variant="outline" size="sm" disabled className="gap-2">
        <RefreshCw className="h-4 w-4 animate-spin" />
        Loading...
      </Button>
    );
  }

  if (status === FriendStatus.friends) {
    return (
      <Button
        variant="outline"
        size="sm"
        className="gap-2 border-primary/40 text-primary hover:border-destructive/60 hover:text-destructive hover:bg-destructive/5"
        onClick={handleRemove}
        disabled={isPending}
        data-ocid="profile.remove-friend_button"
      >
        {isPending ? (
          <RefreshCw className="h-4 w-4 animate-spin" />
        ) : (
          <UserCheck className="h-4 w-4" />
        )}
        Friends
      </Button>
    );
  }

  if (status === FriendStatus.pendingOutgoing) {
    return (
      <Button
        variant="outline"
        size="sm"
        className="gap-2 opacity-70 cursor-not-allowed"
        disabled
        data-ocid="profile.friend-request-sent_button"
      >
        <UserPlus className="h-4 w-4" />
        Request Sent
      </Button>
    );
  }

  if (status === FriendStatus.pendingIncoming) {
    return (
      <Button
        size="sm"
        className="gap-2"
        style={{ background: "#FF6B00", color: "#fff" }}
        onClick={handleAccept}
        disabled={isPending}
        data-ocid="profile.accept-friend_button"
      >
        {isPending ? (
          <RefreshCw className="h-4 w-4 animate-spin" />
        ) : (
          <UserCheck className="h-4 w-4" />
        )}
        Accept Request
      </Button>
    );
  }

  // FriendStatus.none — show Add Friend
  return (
    <Button
      variant="outline"
      size="sm"
      className="gap-2 hover:border-primary/60"
      onClick={handleSend}
      disabled={isPending}
      data-ocid="profile.add-friend_button"
    >
      {isPending ? (
        <RefreshCw className="h-4 w-4 animate-spin" />
      ) : (
        <UserPlus className="h-4 w-4" />
      )}
      Add Friend
    </Button>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function ProfilePage() {
  const { userId } = useParams({ from: "/profile/$userId" });
  const navigate = useNavigate();
  const { identity } = useInternetIdentity();
  const [editOpen, setEditOpen] = useState(false);

  const principal = (() => {
    try {
      return Principal.fromText(userId);
    } catch {
      return undefined;
    }
  })();

  const {
    data: profile,
    isLoading: profileLoading,
    isError,
  } = useGetPublicProfile(principal);
  const { data: videos, isLoading: videosLoading } =
    useGetProfileVideos(principal);
  const { data: clips, isLoading: clipsLoading } =
    useGetProfileClips(principal);

  const isOwnProfile = identity?.getPrincipal().toString() === userId;

  const { data: callerProfile } = useGetUserProfile(
    isOwnProfile ? identity?.getPrincipal() : undefined,
  );
  const followUser = useFollowUser();
  const unfollowUser = useUnfollowUser();

  const handleFollow = async () => {
    if (!principal) return;
    try {
      await followUser.mutateAsync(principal);
      toast.success(`Following ${profile?.username ?? "user"}`);
    } catch {
      toast.error("Failed to follow user");
    }
  };

  const handleUnfollow = async () => {
    if (!principal) return;
    try {
      await unfollowUser.mutateAsync(principal);
      toast.success("Unfollowed");
    } catch {
      toast.error("Failed to unfollow user");
    }
  };

  if (profileLoading) return <ProfileSkeleton />;

  if (isError || !profile) {
    return (
      <div
        data-ocid="profile.error_state"
        className="flex flex-col items-center justify-center py-24 gap-4 text-center px-4"
      >
        <div className="h-20 w-20 rounded-full bg-muted flex items-center justify-center">
          <User className="h-10 w-10 text-muted-foreground" />
        </div>
        <h2 className="text-2xl font-bold">Profile Not Found</h2>
        <p className="text-muted-foreground max-w-sm">
          This creator hasn't set up their profile yet, or the ID is invalid.
        </p>
        <Button variant="outline" onClick={() => navigate({ to: "/" })}>
          Go Home
        </Button>
      </div>
    );
  }

  const avatarFallback = (
    profile.displayName?.[0] ??
    profile.username?.[0] ??
    "R"
  ).toUpperCase();
  const joinYear = 2024; // approximate since join date not in PublicProfile

  return (
    <div
      className="max-w-5xl mx-auto px-4 py-8 space-y-8"
      data-ocid="profile.page"
    >
      {/* ── Hero Banner ─────────────────────────────────────────── */}
      <div className="relative rounded-2xl overflow-hidden border border-border bg-card">
        {/* Banner bg */}
        <div className="h-32 md:h-44 w-full bg-gradient-to-br from-primary/20 via-muted/20 to-secondary/10" />

        {/* Profile info row */}
        <div className="px-5 pb-5">
          <div className="flex flex-col sm:flex-row sm:items-end gap-4 -mt-14">
            {/* Avatar */}
            <div
              className={`relative shrink-0 ${profile.isLive ? "neon-glow-orange rounded-full" : ""}`}
              data-ocid="profile.avatar"
            >
              <Avatar className="h-24 w-24 border-4 border-card ring-2 ring-border">
                <AvatarImage
                  src={profile.avatarUrl ?? ""}
                  alt={profile.displayName}
                />
                <AvatarFallback className="text-2xl font-bold bg-muted text-foreground">
                  {avatarFallback}
                </AvatarFallback>
              </Avatar>
              {profile.isLive && (
                <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground text-xs font-bold px-2 py-0.5 rounded-full animate-pulse shadow-md">
                  LIVE
                </span>
              )}
            </div>

            {/* Name + actions */}
            <div className="flex-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mt-2 sm:mt-0 pb-1">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold truncate">
                    {profile.displayName}
                  </h1>
                  {profile.isVerifiedCreator && (
                    <Badge
                      variant="default"
                      className="gap-1 bg-primary/20 text-primary border border-primary/40 text-xs"
                      data-ocid="profile.verified_badge"
                    >
                      <BadgeCheck className="h-3 w-3" /> Verified
                    </Badge>
                  )}
                  {profile.isMonetized && (
                    <Badge
                      variant="secondary"
                      className="gap-1 text-xs"
                      data-ocid="profile.monetized_badge"
                    >
                      <DollarSign className="h-3 w-3" /> Monetized
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground">
                  @{profile.username}
                </p>
              </div>

              {/* Action buttons */}
              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                {profile.isLive && (
                  <Button
                    asChild
                    data-ocid="profile.watch-live_button"
                    className="gap-2 bg-primary text-primary-foreground neon-glow-orange animate-pulse hover:animate-none"
                    size="sm"
                  >
                    <Link to="/live">
                      <Radio className="h-4 w-4" />
                      Watch Live
                    </Link>
                  </Button>
                )}
                {isOwnProfile ? (
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2"
                    onClick={() => setEditOpen(true)}
                    data-ocid="profile.edit_button"
                  >
                    <Edit2 className="h-4 w-4" />
                    Edit Profile
                  </Button>
                ) : identity && principal ? (
                  <>
                    {/* Friend action — separate from follow */}
                    <FriendActionButton targetPrincipal={principal} />

                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-2"
                      onClick={handleUnfollow}
                      disabled={unfollowUser.isPending}
                      data-ocid="profile.unfollow_button"
                    >
                      <UserMinus className="h-4 w-4" />
                      Unfollow
                    </Button>
                    <Button
                      size="sm"
                      className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
                      onClick={handleFollow}
                      disabled={followUser.isPending}
                      data-ocid="profile.follow_button"
                    >
                      <UserPlus className="h-4 w-4" />
                      Follow
                    </Button>
                    {profile.isVerifiedCreator && (
                      <Button
                        variant="secondary"
                        size="sm"
                        className="gap-2"
                        data-ocid="profile.subscribe_button"
                        onClick={() =>
                          toast.info(
                            "Subscription: $3.99/mo — payment flow coming soon",
                          )
                        }
                      >
                        <DollarSign className="h-4 w-4" />
                        Subscribe $3.99
                      </Button>
                    )}
                  </>
                ) : null}
              </div>
            </div>
          </div>

          {/* Bio */}
          {profile.bio && (
            <p className="mt-4 text-sm text-muted-foreground max-w-2xl leading-relaxed">
              {profile.bio}
            </p>
          )}

          {/* Stats row */}
          <div className="flex flex-wrap gap-3 mt-5" data-ocid="profile.stats">
            <StatBlock
              label="Followers"
              value={formatCount(profile.followerCount)}
            />
            <StatBlock
              label="Following"
              value={formatCount(profile.followingCount)}
            />
            <StatBlock
              label="Subscribers"
              value={formatCount(profile.subscriberCount)}
            />
            <StatBlock
              label="Videos"
              value={formatCount(profile.totalVideoCount)}
            />
            <StatBlock
              label="Total Views"
              value={formatCount(profile.totalViewCount)}
            />
            <StatBlock
              label="Streams"
              value={formatCount(profile.streamCount)}
            />
          </div>
        </div>
      </div>

      {/* ── Tabs ─────────────────────────────────────────────────── */}
      <Tabs defaultValue="videos" data-ocid="profile.tabs">
        <TabsList className="bg-muted/40 border border-border w-full sm:w-auto">
          <TabsTrigger
            value="videos"
            className="gap-2"
            data-ocid="profile.videos.tab"
          >
            <VideoIcon className="h-4 w-4" />
            Videos
            {videos && videos.length > 0 && (
              <span className="text-xs bg-primary/20 text-primary rounded-full px-1.5 py-0.5">
                {videos.length}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger
            value="clips"
            className="gap-2"
            data-ocid="profile.clips.tab"
          >
            <Film className="h-4 w-4" />
            Clips
            {clips && clips.length > 0 && (
              <span className="text-xs bg-primary/20 text-primary rounded-full px-1.5 py-0.5">
                {clips.length}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger
            value="about"
            className="gap-2"
            data-ocid="profile.about.tab"
          >
            <User className="h-4 w-4" />
            About
          </TabsTrigger>
        </TabsList>

        {/* Videos tab */}
        <TabsContent value="videos" className="mt-6">
          {videosLoading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="aspect-video rounded-xl" />
              ))}
            </div>
          ) : videos && videos.length > 0 ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {videos.map((video, idx) => (
                <div key={video.id} data-ocid={`profile.video.item.${idx + 1}`}>
                  <VideoCard video={video} />
                </div>
              ))}
            </div>
          ) : (
            <div
              data-ocid="profile.videos.empty_state"
              className="flex flex-col items-center justify-center py-20 gap-4 text-center"
            >
              <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center">
                <Tv2 className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold">No videos yet</h3>
              <p className="text-sm text-muted-foreground">
                {isOwnProfile
                  ? "Upload your first video to get started."
                  : "This creator hasn't uploaded videos yet."}
              </p>
              {isOwnProfile && (
                <Button
                  asChild
                  size="sm"
                  className="bg-primary text-primary-foreground"
                >
                  <Link to="/upload">Upload Video</Link>
                </Button>
              )}
            </div>
          )}
        </TabsContent>

        {/* Clips tab */}
        <TabsContent value="clips" className="mt-6">
          {clipsLoading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="aspect-video rounded-xl" />
              ))}
            </div>
          ) : clips && clips.length > 0 ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {clips.map((clip, idx) => (
                <div key={clip.id} data-ocid={`profile.clip.item.${idx + 1}`}>
                  <ClipCard clip={clip} />
                </div>
              ))}
            </div>
          ) : (
            <div
              data-ocid="profile.clips.empty_state"
              className="flex flex-col items-center justify-center py-20 gap-4 text-center"
            >
              <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center">
                <Clapperboard className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold">No clips yet</h3>
              <p className="text-sm text-muted-foreground">
                {isOwnProfile
                  ? "Clips will appear here after your streams."
                  : "No clips from this creator yet."}
              </p>
            </div>
          )}
        </TabsContent>

        {/* About tab */}
        <TabsContent value="about" className="mt-6">
          <div
            className="grid sm:grid-cols-2 gap-6 max-w-2xl"
            data-ocid="profile.about.panel"
          >
            <div className="space-y-4">
              <h3 className="font-semibold text-base border-b border-border pb-2">
                Creator Info
              </h3>
              <div className="space-y-3 text-sm">
                <div className="flex items-center gap-3 text-muted-foreground">
                  <User className="h-4 w-4 shrink-0" />
                  <span>{profile.bio || "No bio provided."}</span>
                </div>
                <div className="flex items-center gap-3 text-muted-foreground">
                  <Calendar className="h-4 w-4 shrink-0" />
                  <span>Joined {joinYear}</span>
                </div>
                {profile.isVerifiedCreator && (
                  <div className="flex items-center gap-3 text-primary">
                    <BadgeCheck className="h-4 w-4 shrink-0" />
                    <span>Verified Creator</span>
                  </div>
                )}
                {profile.isMonetized && (
                  <div className="flex items-center gap-3 text-secondary-foreground">
                    <DollarSign className="h-4 w-4 shrink-0" />
                    <span>Monetized Partner</span>
                  </div>
                )}
              </div>
            </div>
            <div className="space-y-4">
              <h3 className="font-semibold text-base border-b border-border pb-2">
                Stats
              </h3>
              <div className="space-y-2 text-sm">
                {[
                  {
                    label: "Total Videos",
                    value: formatCount(profile.totalVideoCount),
                    icon: VideoIcon,
                  },
                  {
                    label: "Total Views",
                    value: formatCount(profile.totalViewCount),
                    icon: Eye,
                  },
                  {
                    label: "Streams Hosted",
                    value: formatCount(profile.streamCount),
                    icon: Radio,
                  },
                  {
                    label: "Followers",
                    value: formatCount(profile.followerCount),
                    icon: Users,
                  },
                  {
                    label: "Subscribers",
                    value: formatCount(profile.subscriberCount),
                    icon: DollarSign,
                  },
                ].map(({ label, value, icon: Icon }) => (
                  <div
                    key={label}
                    className="flex items-center justify-between"
                  >
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <Icon className="h-4 w-4" />
                      {label}
                    </span>
                    <span className="font-semibold">{value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Edit Profile Modal */}
      {isOwnProfile && (
        <EditProfileModal
          open={editOpen}
          onClose={() => setEditOpen(false)}
          currentUsername={profile.username}
          currentBio={profile.bio}
          currentProfile={callerProfile}
        />
      )}
    </div>
  );
}
