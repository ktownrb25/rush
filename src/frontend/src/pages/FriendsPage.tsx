import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link } from "@tanstack/react-router";
import {
  AlertCircle,
  Check,
  RefreshCw,
  UserMinus,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { FriendInfo, FriendRequest } from "../backend";
import {
  useAcceptFriendRequest,
  useDeclineFriendRequest,
  useGetFriendRequests,
  useGetFriendsList,
  useRemoveFriend,
} from "../hooks/useQueries";

function formatRelativeTime(ts: bigint): string {
  const ms = Number(ts) / 1_000_000;
  const diff = (Date.now() - ms) / 1000;
  if (diff < 60) return "Active just now";
  if (diff < 3600) return `Active ${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `Active ${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `Active ${Math.floor(diff / 86400)}d ago`;
  return `Active ${Math.floor(diff / 604800)}w ago`;
}

function formatRequestTime(ts: bigint): string {
  const ms = Number(ts) / 1_000_000;
  const diff = (Date.now() - ms) / 1000;
  if (diff < 60) return "Just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return `${Math.floor(diff / 604800)}w ago`;
}

// ── Friend Card ───────────────────────────────────────────────────────────────
function FriendCard({
  friend,
  index,
}: {
  friend: FriendInfo;
  index: number;
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const removeFriend = useRemoveFriend();

  const initials = (
    friend.displayName?.[0] ??
    friend.username?.[0] ??
    "?"
  ).toUpperCase();

  const handleRemove = async () => {
    try {
      await removeFriend.mutateAsync(friend.principal);
      toast.success(
        `Removed ${friend.displayName || friend.username} from friends`,
      );
      setConfirmOpen(false);
    } catch {
      toast.error("Could not remove friend. Please try again.", {
        action: {
          label: "Retry",
          onClick: () => handleRemove(),
        },
      });
    }
  };

  return (
    <>
      <Card
        className="border-border bg-card hover:border-primary/40 transition-all"
        data-ocid={`friends.item.${index}`}
      >
        <CardContent className="pt-5 pb-4">
          <div className="flex items-center gap-3">
            <Link
              to="/profile/$userId"
              params={{ userId: friend.principal.toString() }}
            >
              <Avatar className="h-12 w-12 ring-2 ring-border hover:ring-primary/60 transition-all cursor-pointer shrink-0">
                <AvatarImage src={friend.avatarUrl} alt={friend.displayName} />
                <AvatarFallback className="bg-muted text-foreground font-bold">
                  {initials}
                </AvatarFallback>
              </Avatar>
            </Link>
            <div className="flex-1 min-w-0">
              <Link
                to="/profile/$userId"
                params={{ userId: friend.principal.toString() }}
                className="font-semibold text-sm truncate hover:text-primary transition-colors block"
              >
                {friend.displayName || friend.username}
              </Link>
              <p className="text-xs text-muted-foreground truncate">
                @{friend.username}
              </p>
              <p className="text-xs mt-0.5" style={{ color: "#FF6B00" }}>
                {formatRelativeTime(friend.lastActivity)}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="shrink-0 gap-1.5 text-xs hover:border-destructive/60 hover:text-destructive"
              onClick={() => setConfirmOpen(true)}
              disabled={removeFriend.isPending}
              data-ocid={`friends.remove_button.${index}`}
            >
              <UserMinus className="h-3.5 w-3.5" />
              Remove
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Confirm remove dialog */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent
          className="sm:max-w-sm"
          data-ocid="friends.remove.dialog"
        >
          <DialogHeader>
            <DialogTitle>Remove Friend</DialogTitle>
            <DialogDescription>
              Are you sure you want to remove{" "}
              <span className="font-semibold text-foreground">
                {friend.displayName || friend.username}
              </span>{" "}
              from your friends?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setConfirmOpen(false)}
              data-ocid="friends.remove.cancel_button"
              disabled={removeFriend.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleRemove}
              disabled={removeFriend.isPending}
              data-ocid="friends.remove.confirm_button"
            >
              {removeFriend.isPending ? "Removing..." : "Remove Friend"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ── Friend Request Card ───────────────────────────────────────────────────────
function FriendRequestCard({
  request,
  index,
}: {
  request: FriendRequest;
  index: number;
}) {
  const acceptRequest = useAcceptFriendRequest();
  const declineRequest = useDeclineFriendRequest();

  const initials = (request.fromUsername?.[0] ?? "?").toUpperCase();

  const handleAccept = async () => {
    try {
      await acceptRequest.mutateAsync(request.from);
      toast.success(`You and ${request.fromUsername} are now friends!`);
    } catch {
      toast.error("Could not accept friend request. Please try again.", {
        action: {
          label: "Retry",
          onClick: () => handleAccept(),
        },
      });
    }
  };

  const handleDecline = async () => {
    try {
      await declineRequest.mutateAsync(request.from);
      toast.success("Friend request declined.");
    } catch {
      toast.error("Could not decline friend request. Please try again.", {
        action: {
          label: "Retry",
          onClick: () => handleDecline(),
        },
      });
    }
  };

  const isPending = acceptRequest.isPending || declineRequest.isPending;

  return (
    <Card
      className="border-border bg-card hover:border-primary/30 transition-all"
      data-ocid={`friends.request.item.${index}`}
    >
      <CardContent className="pt-5 pb-4">
        <div className="flex items-center gap-3">
          <Avatar className="h-12 w-12 ring-2 ring-border shrink-0">
            <AvatarImage
              src={request.fromAvatarUrl}
              alt={request.fromUsername}
            />
            <AvatarFallback className="bg-muted text-foreground font-bold">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-sm truncate">
              {request.fromUsername}
            </p>
            <p className="text-xs text-muted-foreground">
              {formatRequestTime(request.timestamp)}
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            <Button
              size="sm"
              className="gap-1.5 text-xs"
              style={{ background: "#FF6B00", color: "#fff" }}
              onClick={handleAccept}
              disabled={isPending}
              data-ocid={`friends.accept_button.${index}`}
            >
              {acceptRequest.isPending ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Check className="h-3.5 w-3.5" />
              )}
              Accept
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5 text-xs"
              onClick={handleDecline}
              disabled={isPending}
              data-ocid={`friends.decline_button.${index}`}
            >
              {declineRequest.isPending ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <X className="h-3.5 w-3.5" />
              )}
              Decline
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Skeletons ─────────────────────────────────────────────────────────────────
function FriendsSkeleton() {
  return (
    <div className="grid sm:grid-cols-2 gap-4">
      {[1, 2, 3, 4].map((i) => (
        <Card key={i} className="border-border">
          <CardContent className="pt-5 pb-4">
            <div className="flex items-center gap-3">
              <Skeleton className="h-12 w-12 rounded-full shrink-0" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-20" />
              </div>
              <Skeleton className="h-8 w-20 rounded-md" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function RequestsSkeleton() {
  return (
    <div className="space-y-3">
      {[1, 2, 3].map((i) => (
        <Card key={i} className="border-border">
          <CardContent className="pt-5 pb-4">
            <div className="flex items-center gap-3">
              <Skeleton className="h-12 w-12 rounded-full shrink-0" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-3 w-16" />
              </div>
              <Skeleton className="h-8 w-20 rounded-md" />
              <Skeleton className="h-8 w-20 rounded-md" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function FriendsPage() {
  const {
    data: friends,
    isLoading: friendsLoading,
    isError: friendsError,
    refetch: refetchFriends,
  } = useGetFriendsList();

  const {
    data: requests,
    isLoading: requestsLoading,
    isError: requestsError,
    refetch: refetchRequests,
  } = useGetFriendRequests();

  const pendingCount = requests?.length ?? 0;

  return (
    <div className="container py-8 max-w-4xl" data-ocid="friends.page">
      {/* Header */}
      <div className="flex items-center gap-3 mb-8">
        <div
          className="h-10 w-10 rounded-xl flex items-center justify-center"
          style={{ background: "linear-gradient(135deg, #FF6B00, #FFE000)" }}
        >
          <Users className="h-5 w-5 text-white" />
        </div>
        <div>
          <h1 className="text-3xl font-bold leading-none">Friends</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {friends
              ? `${friends.length} friend${friends.length !== 1 ? "s" : ""}`
              : "Manage your connections"}
          </p>
        </div>
      </div>

      <Tabs defaultValue="friends" className="w-full" data-ocid="friends.tabs">
        <TabsList className="bg-muted/40 border border-border mb-6 w-full sm:w-auto">
          <TabsTrigger
            value="friends"
            className="gap-2"
            data-ocid="friends.friends.tab"
          >
            <Users className="h-4 w-4" />
            Friends
            {friends && friends.length > 0 && (
              <span className="text-xs bg-muted text-muted-foreground rounded-full px-1.5 py-0.5">
                {friends.length}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger
            value="pending"
            className="gap-2"
            data-ocid="friends.pending.tab"
          >
            <UserPlus className="h-4 w-4" />
            Pending
            {pendingCount > 0 && (
              <Badge
                className="text-xs h-5 min-w-[20px] px-1.5 rounded-full"
                style={{ background: "#FF6B00", color: "#fff" }}
              >
                {pendingCount}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        {/* ── Friends Tab ─────────────────────────────────────────── */}
        <TabsContent value="friends" data-ocid="friends.list">
          {friendsLoading ? (
            <FriendsSkeleton />
          ) : friendsError ? (
            <div
              className="flex flex-col items-center justify-center py-16 gap-4 text-center"
              data-ocid="friends.error_state"
            >
              <div className="h-16 w-16 rounded-full bg-destructive/10 flex items-center justify-center">
                <AlertCircle className="h-8 w-8 text-destructive" />
              </div>
              <h3 className="text-lg font-semibold">Could not load friends</h3>
              <p className="text-sm text-muted-foreground max-w-sm">
                There was a problem loading your friends list. Please try again.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => refetchFriends()}
                className="gap-2"
                data-ocid="friends.retry_button"
              >
                <RefreshCw className="h-4 w-4" />
                Try Again
              </Button>
            </div>
          ) : !friends || friends.length === 0 ? (
            <div
              className="flex flex-col items-center justify-center py-20 gap-4 text-center"
              data-ocid="friends.empty_state"
            >
              <div className="h-20 w-20 rounded-full bg-muted flex items-center justify-center">
                <Users className="h-10 w-10 text-muted-foreground/50" />
              </div>
              <h3 className="text-xl font-semibold">No friends yet</h3>
              <p className="text-sm text-muted-foreground max-w-xs">
                Visit a creator's profile to send them a friend request and grow
                your network on Rush.
              </p>
              <Button
                asChild
                size="sm"
                style={{ background: "#FF6B00", color: "#fff" }}
              >
                <a href="/explore">Discover Creators</a>
              </Button>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              {friends.map((friend, idx) => (
                <FriendCard
                  key={friend.principal.toString()}
                  friend={friend}
                  index={idx + 1}
                />
              ))}
            </div>
          )}
        </TabsContent>

        {/* ── Pending Requests Tab ────────────────────────────────── */}
        <TabsContent value="pending" data-ocid="friends.requests.list">
          {requestsLoading ? (
            <RequestsSkeleton />
          ) : requestsError ? (
            <div
              className="flex flex-col items-center justify-center py-16 gap-4 text-center"
              data-ocid="friends.requests.error_state"
            >
              <div className="h-16 w-16 rounded-full bg-destructive/10 flex items-center justify-center">
                <AlertCircle className="h-8 w-8 text-destructive" />
              </div>
              <h3 className="text-lg font-semibold">
                Could not load friend requests
              </h3>
              <p className="text-sm text-muted-foreground max-w-sm">
                There was a problem loading your pending requests. Please try
                again.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => refetchRequests()}
                className="gap-2"
                data-ocid="friends.requests.retry_button"
              >
                <RefreshCw className="h-4 w-4" />
                Try Again
              </Button>
            </div>
          ) : !requests || requests.length === 0 ? (
            <div
              className="flex flex-col items-center justify-center py-20 gap-4 text-center"
              data-ocid="friends.requests.empty_state"
            >
              <div className="h-20 w-20 rounded-full bg-muted flex items-center justify-center">
                <UserPlus className="h-10 w-10 text-muted-foreground/50" />
              </div>
              <h3 className="text-xl font-semibold">No pending requests</h3>
              <p className="text-sm text-muted-foreground max-w-xs">
                When someone sends you a friend request, it will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {requests.map((req, idx) => (
                <FriendRequestCard
                  key={req.from.toString()}
                  request={req}
                  index={idx + 1}
                />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
