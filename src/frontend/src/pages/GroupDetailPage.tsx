import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import type { Principal } from "@icp-sdk/core/principal";
import { useNavigate, useParams } from "@tanstack/react-router";
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Gamepad2,
  Heart,
  Loader2,
  MessageCircle,
  MoreVertical,
  Send,
  Shield,
  ShieldOff,
  UserMinus,
  UserX,
  Users,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { GroupComment, GroupPostV2, GroupV2 } from "../backend";

type AnyResult =
  | { __kind__: "ok"; ok: unknown }
  | { __kind__: "err"; err: string };
function isErr(r: AnyResult): r is { __kind__: "err"; err: string } {
  return r.__kind__ === "err";
}
import { GroupBadgeManager } from "../components/GroupBadgeManager";
import { GroupEmotePicker } from "../components/GroupEmotePicker";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useAddGroupComment,
  useBanMember,
  useCreateGroupPostV2,
  useDemoteModerator,
  useGetGroupComments,
  useGetGroupMembers,
  useGetGroupPostsPaginated,
  useGetGroupV2,
  useGetPublicProfile,
  useJoinGroupV2,
  useKickMember,
  useLeaveGroup,
  useLikeGroupPost,
  usePromoteModerator,
} from "../hooks/useQueries";

// ── PostComments ──────────────────────────────────────────────────────────────
function PostComments({
  post,
  groupId,
}: {
  post: GroupPostV2;
  groupId: string;
}) {
  const { data: comments = [], isLoading } = useGetGroupComments(post.id);
  const addComment = useAddGroupComment();
  const [content, setContent] = useState("");
  const [showAll, setShowAll] = useState(false);

  const visible = showAll ? comments : comments.slice(0, 3);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    try {
      const result = await addComment.mutateAsync({
        groupId,
        postId: post.id,
        content: content.trim(),
      });
      if (isErr(result)) {
        toast.error(result.err);
        return;
      }
      setContent("");
    } catch {
      toast.error("Failed to post comment");
    }
  };

  return (
    <div className="mt-3 pt-3 border-t border-border space-y-3">
      {isLoading ? (
        <Skeleton className="h-8 w-full" />
      ) : (
        <>
          {visible.map((c: GroupComment) => (
            <div key={c.id} className="flex gap-2">
              <Avatar className="h-7 w-7 shrink-0">
                <AvatarFallback className="text-xs bg-muted">
                  {c.author.toString().slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="bg-muted/50 rounded-lg px-3 py-2 flex-1 min-w-0">
                <p className="text-xs font-medium text-muted-foreground mb-0.5">
                  {c.author.toString().slice(0, 8)}…
                </p>
                <p className="text-sm break-words">{c.content}</p>
              </div>
            </div>
          ))}
          {comments.length > 3 && (
            <Button
              variant="ghost"
              size="sm"
              className="text-xs h-7"
              onClick={() => setShowAll((s) => !s)}
              data-ocid="group_detail.comments_toggle"
            >
              {showAll ? (
                <>
                  <ChevronUp className="h-3 w-3 mr-1" />
                  Show less
                </>
              ) : (
                <>
                  <ChevronDown className="h-3 w-3 mr-1" />
                  Show {comments.length - 3} more
                </>
              )}
            </Button>
          )}
        </>
      )}
      <form onSubmit={handleSubmit} className="flex gap-2 items-end">
        <Textarea
          placeholder="Write a comment..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={1}
          className="min-h-0 resize-none text-sm py-2"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSubmit(e);
            }
          }}
          data-ocid="group_detail.comment_input"
        />
        <Button
          type="submit"
          size="icon"
          className="shrink-0 h-8 w-8"
          disabled={addComment.isPending || !content.trim()}
          data-ocid="group_detail.comment_submit"
        >
          {addComment.isPending ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : (
            <Send className="h-3 w-3" />
          )}
        </Button>
      </form>
    </div>
  );
}

// ── PostCard ──────────────────────────────────────────────────────────────────
function PostCard({
  post,
  groupId,
  index,
}: {
  post: GroupPostV2;
  groupId: string;
  index: number;
}) {
  const likePost = useLikeGroupPost();
  const [showComments, setShowComments] = useState(false);
  const { identity } = useInternetIdentity();
  const callerStr = identity?.getPrincipal().toString();
  const hasLiked = callerStr
    ? post.likedBy.map((p) => p.toString()).includes(callerStr)
    : false;

  const handleLike = async () => {
    try {
      const result = await likePost.mutateAsync({ groupId, postId: post.id });
      if (isErr(result)) {
        toast.error(result.err);
        return;
      }
    } catch {
      toast.error("Failed to like post");
    }
  };

  const relativeTime = (ts: bigint) => {
    const diff = Date.now() - Number(ts) / 1_000_000;
    if (diff < 60000) return "just now";
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return `${Math.floor(diff / 86400000)}d ago`;
  };

  return (
    <Card data-ocid={`group_detail.post.${index}`}>
      <CardContent className="pt-4">
        <div className="flex items-start gap-3">
          <Avatar className="h-9 w-9 shrink-0">
            <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
              {post.author.toString().slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-sm font-medium">
                {post.author.toString().slice(0, 8)}…
              </span>
              <span className="text-xs text-muted-foreground">
                {relativeTime(post.timestamp)}
              </span>
            </div>
            <p className="text-sm break-words leading-relaxed">
              {post.content}
            </p>
            <div className="flex items-center gap-3 mt-3">
              <button
                type="button"
                onClick={handleLike}
                disabled={likePost.isPending}
                className={`flex items-center gap-1.5 text-sm transition-colors ${hasLiked ? "text-red-400" : "text-muted-foreground hover:text-red-400"}`}
                data-ocid={`group_detail.like_button.${index}`}
              >
                <Heart
                  className={`h-4 w-4 ${hasLiked ? "fill-current" : ""}`}
                />
                {Number(post.likeCount)}
              </button>
              <button
                type="button"
                onClick={() => setShowComments((s) => !s)}
                className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary transition-colors"
                data-ocid={`group_detail.comments_button.${index}`}
              >
                <MessageCircle className="h-4 w-4" />
                {Number(post.commentCount)} Comments
              </button>
            </div>
            {showComments && <PostComments post={post} groupId={groupId} />}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ── PostsTab ──────────────────────────────────────────────────────────────────
function PostsTab({
  group,
  isMember,
}: {
  group: GroupV2;
  isMember: boolean;
}) {
  const [offset, setOffset] = useState<bigint>(BigInt(0));
  const [allPosts, setAllPosts] = useState<GroupPostV2[]>([]);
  const [postContent, setPostContent] = useState("");
  const createPost = useCreateGroupPostV2();

  const { data: page = [], isFetching: loadingPosts } =
    useGetGroupPostsPaginated(group.id, offset, BigInt(50));

  // Merge new page into allPosts
  const mergedPosts = (() => {
    if (page.length === 0) return allPosts;
    const existing = new Set(allPosts.map((p) => p.id));
    const newOnes = page.filter((p) => !existing.has(p.id));
    return offset === BigInt(0) ? page : [...allPosts, ...newOnes];
  })();

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postContent.trim()) return;
    try {
      const postId = `gpost-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
      const result = await createPost.mutateAsync({
        postId,
        groupId: group.id,
        content: postContent.trim(),
      });
      if (isErr(result)) {
        toast.error(result.err);
        return;
      }
      setPostContent("");
      setOffset(BigInt(0));
    } catch {
      toast.error("Failed to create post");
    }
  };

  return (
    <div className="space-y-4">
      {isMember && (
        <Card>
          <CardContent className="pt-4">
            <form onSubmit={handleCreatePost} className="space-y-3">
              <Textarea
                placeholder="Share something with the group..."
                value={postContent}
                onChange={(e) => setPostContent(e.target.value)}
                rows={3}
                data-ocid="group_detail.new_post_input"
              />
              <div className="flex justify-end">
                <Button
                  type="submit"
                  disabled={createPost.isPending || !postContent.trim()}
                  size="sm"
                  data-ocid="group_detail.new_post_submit"
                >
                  {createPost.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Posting...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4 mr-2" />
                      Post
                    </>
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {loadingPosts && offset === BigInt(0) ? (
        <div className="space-y-3">
          {["p1", "p2", "p3"].map((k) => (
            <Skeleton key={k} className="h-28 rounded-xl" />
          ))}
        </div>
      ) : mergedPosts.length === 0 ? (
        <div className="text-center py-12" data-ocid="group_detail.posts_empty">
          <MessageCircle className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground">
            No posts yet. {isMember ? "Be the first to post!" : "Join to post."}
          </p>
        </div>
      ) : (
        <>
          {mergedPosts.map((post, i) => (
            <PostCard
              key={post.id}
              post={post}
              groupId={group.id}
              index={i + 1}
            />
          ))}
          {page.length === 50 && (
            <div className="flex justify-center pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  setAllPosts(mergedPosts);
                  setOffset((o) => o + BigInt(50));
                }}
                disabled={loadingPosts}
                data-ocid="group_detail.posts_load_more"
              >
                {loadingPosts ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : null}
                Load More Posts
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ── MemberRow ─────────────────────────────────────────────────────────────────
function MemberRow({
  principal,
  group,
  isCreator,
  isModerator,
  callerIsCreator,
  callerIsModerator,
  index,
}: {
  principal: Principal;
  group: GroupV2;
  isCreator: boolean;
  isModerator: boolean;
  callerIsCreator: boolean;
  callerIsModerator: boolean;
  index: number;
}) {
  const { data: profile } = useGetPublicProfile(principal);
  const kick = useKickMember();
  const ban = useBanMember();
  const promote = usePromoteModerator();
  const demote = useDemoteModerator();
  const canManage = (callerIsCreator || callerIsModerator) && !isCreator;

  return (
    <div
      className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors"
      data-ocid={`group_detail.member.${index}`}
    >
      <Avatar className="h-9 w-9 shrink-0">
        <AvatarFallback className="bg-primary/10 text-primary text-sm font-bold">
          {(profile?.username ?? principal.toString())
            .slice(0, 2)
            .toUpperCase()}
        </AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">
          {profile?.displayName ||
            profile?.username ||
            `${principal.toString().slice(0, 10)}…`}
        </p>
        <p className="text-xs text-muted-foreground truncate">
          {principal.toString().slice(0, 14)}…
        </p>
      </div>
      {isCreator ? (
        <Badge
          className="bg-primary/20 text-primary border-primary/30 shrink-0"
          variant="outline"
        >
          Creator
        </Badge>
      ) : isModerator ? (
        <Badge
          className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30 shrink-0"
          variant="outline"
        >
          Mod
        </Badge>
      ) : (
        <Badge className="shrink-0" variant="secondary">
          Member
        </Badge>
      )}
      {canManage && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 shrink-0"
              data-ocid={`group_detail.member_menu.${index}`}
            >
              <MoreVertical className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {callerIsCreator && !isModerator && (
              <DropdownMenuItem
                onClick={() =>
                  promote
                    .mutateAsync({ groupId: group.id, member: principal })
                    .then((r) => {
                      if (isErr(r)) toast.error(r.err);
                      else toast.success("Promoted to moderator");
                    })
                    .catch(() => toast.error("Failed"))
                }
              >
                <Shield className="h-4 w-4 mr-2 text-yellow-400" />
                Promote to Mod
              </DropdownMenuItem>
            )}
            {callerIsCreator && isModerator && (
              <DropdownMenuItem
                onClick={() =>
                  demote
                    .mutateAsync({ groupId: group.id, member: principal })
                    .then((r) => {
                      if (isErr(r)) toast.error(r.err);
                      else toast.success("Demoted from moderator");
                    })
                    .catch(() => toast.error("Failed"))
                }
              >
                <ShieldOff className="h-4 w-4 mr-2 text-muted-foreground" />
                Demote from Mod
              </DropdownMenuItem>
            )}
            <DropdownMenuItem
              className="text-orange-400"
              onClick={() => {
                if (!confirm("Kick this member?")) return;
                kick
                  .mutateAsync({ groupId: group.id, member: principal })
                  .then((r) => {
                    if (isErr(r)) toast.error(r.err);
                    else toast.success("Member kicked");
                  })
                  .catch(() => toast.error("Failed"));
              }}
            >
              <UserMinus className="h-4 w-4 mr-2" />
              Kick
            </DropdownMenuItem>
            <DropdownMenuItem
              className="text-destructive"
              onClick={() => {
                if (
                  !confirm("Ban this member? They will not be able to rejoin.")
                )
                  return;
                ban
                  .mutateAsync({ groupId: group.id, member: principal })
                  .then((r) => {
                    if (isErr(r)) toast.error(r.err);
                    else toast.success("Member banned");
                  })
                  .catch(() => toast.error("Failed"));
              }}
            >
              <UserX className="h-4 w-4 mr-2" />
              Ban
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}

// ── MembersTab ────────────────────────────────────────────────────────────────
function MembersTab({
  group,
  callerPrincipal,
}: {
  group: GroupV2;
  callerPrincipal: string | undefined;
}) {
  const [offset, setOffset] = useState<bigint>(BigInt(0));
  const { data: members = [], isFetching } = useGetGroupMembers(
    group.id,
    offset,
    BigInt(50),
  );
  const [allMembers, setAllMembers] = useState<Principal[]>([]);

  const merged = (() => {
    if (members.length === 0 && offset === BigInt(0)) return [];
    if (offset === BigInt(0)) return members;
    const existing = new Set(allMembers.map((m) => m.toString()));
    return [
      ...allMembers,
      ...members.filter((m) => !existing.has(m.toString())),
    ];
  })();

  const creatorStr = group.creator.toString();
  const moderatorStrs = new Set(group.moderators.map((m) => m.toString()));
  const callerIsCreator = callerPrincipal === creatorStr;
  const callerIsModerator = callerPrincipal
    ? moderatorStrs.has(callerPrincipal)
    : false;

  return (
    <div className="space-y-1">
      {isFetching && offset === BigInt(0) ? (
        <div className="space-y-2">
          {["m1", "m2", "m3"].map((k) => (
            <Skeleton key={k} className="h-14 rounded-lg" />
          ))}
        </div>
      ) : merged.length === 0 && members.length === 0 ? (
        <div
          className="text-center py-12"
          data-ocid="group_detail.members_empty"
        >
          <Users className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground">No members yet</p>
        </div>
      ) : (
        <>
          {(merged.length > 0 ? merged : members).map((member, i) => (
            <MemberRow
              key={member.toString()}
              principal={member}
              group={group}
              isCreator={member.toString() === creatorStr}
              isModerator={moderatorStrs.has(member.toString())}
              callerIsCreator={callerIsCreator}
              callerIsModerator={callerIsModerator}
              index={i + 1}
            />
          ))}
          {members.length === 50 && (
            <div className="flex justify-center pt-3">
              <Button
                variant="outline"
                onClick={() => {
                  setAllMembers(merged.length > 0 ? merged : members);
                  setOffset((o) => o + BigInt(50));
                }}
                disabled={isFetching}
                data-ocid="group_detail.members_load_more"
              >
                {isFetching ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : null}
                Load More Members
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ── AboutTab ──────────────────────────────────────────────────────────────────
function AboutTab({ group }: { group: GroupV2 }) {
  const { data: creatorProfile } = useGetPublicProfile(group.creator);

  const formatDate = (ts: bigint) => {
    const d = new Date(Number(ts) / 1_000_000);
    return d.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="pt-4 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-2">
              About
            </h3>
            <p className="text-sm leading-relaxed">
              {group.description || "No description provided."}
            </p>
          </div>
          {group.game && (
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                Game
              </h3>
              <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/40">
                <img
                  src={group.game.gameCover}
                  alt={group.game.gameName}
                  className="w-12 h-16 object-cover rounded"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = "none";
                  }}
                />
                <div>
                  <p className="font-medium">{group.game.gameName}</p>
                  <Badge
                    className={`mt-1 text-xs ${String(group.game.gameSource) === "igdb" ? "bg-blue-500/20 text-blue-400 border-blue-500/30" : "bg-green-500/20 text-green-400 border-green-500/30"}`}
                    variant="outline"
                  >
                    {String(group.game.gameSource).toUpperCase()}
                  </Badge>
                </div>
              </div>
            </div>
          )}
          <div className="grid grid-cols-2 gap-4 pt-2 border-t border-border">
            <div>
              <p className="text-xs text-muted-foreground">Members</p>
              <p className="font-semibold">{group.members.length}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Posts</p>
              <p className="font-semibold">{group.posts.length}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Created</p>
              <p className="font-semibold text-sm">
                {formatDate(group.createdAt)}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Creator</p>
              <p className="font-semibold text-sm truncate">
                {creatorProfile?.username ??
                  `${group.creator.toString().slice(0, 10)}…`}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ── GroupDetailPage ───────────────────────────────────────────────────────────
export default function GroupDetailPage() {
  const { groupId } = useParams({ from: "/groups/$groupId" });
  const navigate = useNavigate();
  const { identity } = useInternetIdentity();
  const { data: group, isLoading } = useGetGroupV2(groupId);
  const joinMutation = useJoinGroupV2();
  const leaveMutation = useLeaveGroup();

  const callerPrincipal = identity?.getPrincipal().toString();

  if (isLoading) {
    return (
      <div className="container py-8 space-y-4">
        <Skeleton className="h-10 w-32" />
        <Skeleton className="h-36 rounded-xl" />
        <Skeleton className="h-10 w-full rounded-lg" />
        <div className="space-y-3">
          {["l1", "l2", "l3"].map((k) => (
            <Skeleton key={k} className="h-24 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (!group) {
    return (
      <div className="container py-8">
        <div className="text-center py-12">
          <p className="text-muted-foreground mb-4">Group not found</p>
          <Button onClick={() => navigate({ to: "/groups" })}>
            Back to Groups
          </Button>
        </div>
      </div>
    );
  }

  const memberStrings = group.members.map((m) => m.toString());
  const bannedStrings = group.bannedMembers.map((m) => m.toString());
  const isMember = callerPrincipal
    ? memberStrings.includes(callerPrincipal)
    : false;
  const isBanned = callerPrincipal
    ? bannedStrings.includes(callerPrincipal)
    : false;
  const isCreator = callerPrincipal === group.creator.toString();
  const isModerator = callerPrincipal
    ? group.moderators.map((m) => m.toString()).includes(callerPrincipal)
    : false;

  const handleJoin = async () => {
    if (!identity) {
      toast.error("Please log in to join");
      return;
    }
    try {
      const result = await joinMutation.mutateAsync(group.id);
      if (isErr(result)) {
        toast.error(result.err);
        return;
      }
      toast.success(`Joined ${group.name}!`);
    } catch {
      toast.error("Failed to join group");
    }
  };

  const handleLeave = async () => {
    if (!confirm(`Leave "${group.name}"?`)) return;
    try {
      const result = await leaveMutation.mutateAsync(group.id);
      if (isErr(result)) {
        toast.error(result.err);
        return;
      }
      toast.success("Left group");
    } catch {
      toast.error("Failed to leave group");
    }
  };

  return (
    <div className="container py-8 max-w-4xl">
      <Button
        variant="ghost"
        onClick={() => navigate({ to: "/groups" })}
        className="mb-5 gap-2"
        data-ocid="group_detail.back_button"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Groups
      </Button>

      {/* Group Header */}
      <Card className="mb-6" data-ocid="group_detail.header">
        {group.game && (
          <div className="relative h-36 overflow-hidden rounded-t-xl">
            <img
              src={group.game.gameCover}
              alt={group.game.gameName}
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none";
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-card via-card/60 to-transparent" />
          </div>
        )}
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-4">
              <div className="h-14 w-14 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                {group.game ? (
                  <Gamepad2 className="h-7 w-7 text-primary" />
                ) : (
                  <Users className="h-7 w-7 text-primary" />
                )}
              </div>
              <div>
                <h1 className="text-2xl font-bold">{group.name}</h1>
                {group.game && (
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <Gamepad2 className="h-3.5 w-3.5 text-primary" />
                    <span className="text-sm text-primary font-medium">
                      {group.game.gameName}
                    </span>
                  </div>
                )}
                <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" />
                    {group.members.length} members
                  </span>
                  {isBanned && (
                    <Badge variant="destructive" className="text-xs">
                      Banned
                    </Badge>
                  )}
                  {isMember && !isBanned && (
                    <Badge
                      className="bg-green-500/20 text-green-400 border-green-500/30 text-xs"
                      variant="outline"
                    >
                      Joined
                    </Badge>
                  )}
                  {isCreator && (
                    <Badge
                      className="bg-primary/20 text-primary border-primary/30 text-xs"
                      variant="outline"
                    >
                      Creator
                    </Badge>
                  )}
                  {isModerator && !isCreator && (
                    <Badge
                      className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30 text-xs"
                      variant="outline"
                    >
                      Moderator
                    </Badge>
                  )}
                </div>
              </div>
            </div>
            <div className="flex gap-2 shrink-0">
              {!isBanned &&
                identity &&
                (isMember ? (
                  <Button
                    variant="outline"
                    onClick={handleLeave}
                    disabled={leaveMutation.isPending}
                    data-ocid="group_detail.leave_button"
                  >
                    {leaveMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : null}
                    Leave Group
                  </Button>
                ) : (
                  <Button
                    onClick={handleJoin}
                    disabled={joinMutation.isPending}
                    data-ocid="group_detail.join_button"
                  >
                    {joinMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : null}
                    Join Group
                  </Button>
                ))}
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Tabs */}
      <Tabs defaultValue="posts" data-ocid="group_detail.tabs">
        <TabsList className="w-full mb-6">
          <TabsTrigger
            value="posts"
            className="flex-1"
            data-ocid="group_detail.posts_tab"
          >
            Posts
          </TabsTrigger>
          <TabsTrigger
            value="members"
            className="flex-1"
            data-ocid="group_detail.members_tab"
          >
            Members
          </TabsTrigger>
          <TabsTrigger
            value="about"
            className="flex-1"
            data-ocid="group_detail.about_tab"
          >
            About
          </TabsTrigger>
          <TabsTrigger
            value="emotes"
            className="flex-1"
            data-ocid="group_detail.emotes_tab"
          >
            Emotes
          </TabsTrigger>
        </TabsList>

        <TabsContent value="posts">
          <PostsTab group={group} isMember={isMember && !isBanned} />
        </TabsContent>

        <TabsContent value="members">
          {(isCreator || isModerator) && (
            <GroupBadgeManager
              groupId={group.id}
              isAdmin={isCreator || isModerator}
              callerPrincipal={identity?.getPrincipal() ?? null}
              members={group.members.map((m) => ({
                principal: m,
                username: m.toString().slice(0, 8),
              }))}
            />
          )}
          <MembersTab group={group} callerPrincipal={callerPrincipal} />
        </TabsContent>

        <TabsContent value="about">
          <AboutTab group={group} />
        </TabsContent>

        <TabsContent value="emotes">
          <GroupEmotePicker
            groupId={group.id}
            isAdmin={isCreator || isModerator}
            onEmoteSelect={(_code) => {}}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
