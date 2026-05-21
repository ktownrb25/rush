import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Heart, MessageSquare, Send, Share2, Smile } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { NewsfeedPost } from "../backend";
import { ReactionType } from "../backend";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useAddReaction,
  useCommentOnPost,
  useGetPostComments,
  useGetReactions,
  useGetShareCount,
  useHasLikedPost,
  useLikePost,
  useRemoveReaction,
  useShareContent,
  useUnlikePost,
} from "../hooks/useQueries";

interface PostCardProps {
  post: NewsfeedPost;
  formatDate: (timestamp: bigint) => string;
}

function PostCard({ post, formatDate }: PostCardProps) {
  const { identity } = useInternetIdentity();
  const { data: hasLiked } = useHasLikedPost(post.id);
  const { data: comments } = useGetPostComments(post.id);
  const { data: reactions = [] } = useGetReactions(post.id, "post");
  const { data: shareCount } = useGetShareCount(post.id, "post");
  const likePost = useLikePost();
  const unlikePost = useUnlikePost();
  const commentOnPost = useCommentOnPost();
  const addReaction = useAddReaction();
  const _removeReaction = useRemoveReaction();
  const shareContent = useShareContent();
  const [showComments, setShowComments] = useState(false);
  const [showReactions, setShowReactions] = useState(false);
  const [commentText, setCommentText] = useState("");

  const reactionMap = new Map<string, bigint>(
    reactions.map(([type, count]) => [type, count]),
  );

  const EMOJIS: { type: ReactionType; emoji: string; label: string }[] = [
    { type: ReactionType.like, emoji: "👍", label: "Like" },
    { type: ReactionType.love, emoji: "❤️", label: "Love" },
    { type: ReactionType.haha, emoji: "😂", label: "Haha" },
    { type: ReactionType.wow, emoji: "😮", label: "Wow" },
    { type: ReactionType.sad, emoji: "😢", label: "Sad" },
    { type: ReactionType.angry, emoji: "😡", label: "Angry" },
  ];

  const handleLike = async () => {
    if (!identity) {
      toast.error("Please login to like posts");
      return;
    }
    try {
      if (hasLiked) {
        await unlikePost.mutateAsync(post.id);
      } else {
        await likePost.mutateAsync(post.id);
        toast.success("Post liked!");
      }
    } catch {
      toast.error("Failed to update like");
    }
  };

  const handleReaction = async (type: ReactionType) => {
    if (!identity) {
      toast.error("Please login to react");
      return;
    }
    try {
      await addReaction.mutateAsync({
        contentId: post.id,
        contentType: "post",
        reactionType: type,
      });
      setShowReactions(false);
    } catch {
      toast.error("Failed to add reaction");
    }
  };

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identity) {
      toast.error("Please login to comment");
      return;
    }
    const trimmed = commentText.trim();
    if (!trimmed) return;
    try {
      await commentOnPost.mutateAsync({
        postId: post.id,
        commentId: `comment-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        content: trimmed,
      });
      setCommentText("");
      toast.success("Comment posted!");
    } catch {
      toast.error("Failed to post comment");
    }
  };

  const handleShare = async () => {
    const url = `${window.location.origin}/social`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied!");
    } catch {
      const el = document.createElement("textarea");
      el.value = url;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
      toast.success("Link copied!");
    }
    if (identity) {
      try {
        await shareContent.mutateAsync({
          contentId: post.id,
          contentType: "post",
        });
      } catch {
        // share count update failure is non-critical
      }
    }
  };

  const totalReactions = reactions.reduce(
    (sum, [, count]) => sum + Number(count),
    0,
  );

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <Avatar>
            <AvatarFallback>
              {post.author.toString()[0]?.toUpperCase() ?? "U"}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <p className="font-semibold text-sm">
              {post.author.toString().slice(0, 10)}...
            </p>
            <p className="text-xs text-muted-foreground">
              {formatDate(post.timestamp)}
            </p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p>{post.content}</p>

        {/* Reaction summary bar */}
        {totalReactions > 0 && (
          <div className="flex flex-wrap gap-1 pt-1">
            {EMOJIS.filter(
              ({ type }) => (reactionMap.get(type) ?? BigInt(0)) > BigInt(0),
            ).map(({ type, emoji }) => (
              <span
                key={type}
                className="inline-flex items-center gap-1 text-xs bg-muted/60 rounded-full px-2 py-0.5"
              >
                <span>{emoji}</span>
                <span className="text-muted-foreground">
                  {Number(reactionMap.get(type) ?? BigInt(0))}
                </span>
              </span>
            ))}
          </div>
        )}

        <div className="flex items-center gap-1 pt-2 border-t flex-wrap">
          <Button
            variant="ghost"
            size="sm"
            className={`gap-2 ${hasLiked ? "text-primary" : ""}`}
            onClick={handleLike}
            disabled={likePost.isPending || unlikePost.isPending}
            data-ocid="post.like_button"
          >
            <Heart className={`h-4 w-4 ${hasLiked ? "fill-current" : ""}`} />
            {Number(post.likeCount)}
          </Button>

          {/* Reaction picker */}
          <div className="relative">
            <Button
              variant="ghost"
              size="sm"
              className="gap-1 text-xs"
              onClick={() => setShowReactions(!showReactions)}
              data-ocid="post.reaction_button"
            >
              <Smile className="h-4 w-4" />
              React
            </Button>
            {showReactions && (
              <div className="absolute bottom-full left-0 mb-1 bg-card border rounded-full shadow-lg flex gap-1 px-2 py-1.5 z-20">
                {EMOJIS.map(({ type, emoji, label }) => (
                  <button
                    key={type}
                    type="button"
                    title={label}
                    className="text-lg hover:scale-125 transition-transform cursor-pointer"
                    onClick={() => handleReaction(type)}
                    data-ocid={`post.reaction_emoji.${type}`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}
          </div>

          <Button
            variant="ghost"
            size="sm"
            className="gap-2"
            onClick={() => setShowComments(!showComments)}
            data-ocid="post.comment_toggle"
          >
            <MessageSquare className="h-4 w-4" />
            {Number(post.commentCount)}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="gap-2"
            onClick={handleShare}
            disabled={shareContent.isPending}
            data-ocid="post.share_button"
          >
            <Share2 className="h-4 w-4" />
            {shareCount !== undefined && Number(shareCount) > 0
              ? Number(shareCount)
              : "Share"}
          </Button>
        </div>

        {showComments && (
          <div className="space-y-3 pt-2 border-t">
            {identity && (
              <form onSubmit={handleComment} className="flex gap-2">
                <Input
                  placeholder="Write a comment..."
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  className="flex-1"
                  disabled={commentOnPost.isPending}
                  data-ocid="post.comment_input"
                />
                <Button
                  type="submit"
                  size="icon"
                  disabled={commentOnPost.isPending || !commentText.trim()}
                  data-ocid="post.comment_submit"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            )}
            {comments && comments.length > 0 ? (
              comments.map((c) => (
                <div key={c.id} className="flex gap-2 text-sm">
                  <Avatar className="h-6 w-6">
                    <AvatarFallback className="text-xs">
                      {c.author.toString()[0]?.toUpperCase() ?? "U"}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 bg-muted/50 rounded-lg px-3 py-2">
                    <p className="font-semibold text-xs mb-1">
                      {c.author.toString().slice(0, 10)}...
                    </p>
                    <p>{c.content}</p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-muted-foreground text-center">
                No comments yet
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default PostCard;
