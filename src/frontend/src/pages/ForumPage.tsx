import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ChevronUp, MessageSquare, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ForumCategory } from "../backend";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useCreateForumPost,
  useGetForumPostsByCategory,
  useRemoveUpvoteForumPost,
  useUpvoteForumPost,
} from "../hooks/useQueries";

type FilterCategory = "all" | ForumCategory;

const CATEGORY_LABELS: Record<FilterCategory, string> = {
  all: "All",
  [ForumCategory.featureSuggestion]: "Feature Suggestions",
  [ForumCategory.issueReport]: "Issue Reports",
  [ForumCategory.generalDiscussion]: "General Discussion",
};

const CATEGORY_COLORS: Record<FilterCategory, string> = {
  all: "bg-muted text-muted-foreground",
  [ForumCategory.featureSuggestion]:
    "bg-blue-500/15 text-blue-400 border-blue-500/30",
  [ForumCategory.issueReport]:
    "bg-destructive/15 text-destructive border-destructive/30",
  [ForumCategory.generalDiscussion]:
    "bg-primary/15 text-primary border-primary/30",
};

export default function ForumPage() {
  const { identity } = useInternetIdentity();
  const createPost = useCreateForumPost();
  const upvote = useUpvoteForumPost();
  const removeUpvote = useRemoveUpvoteForumPost();

  const [activeFilter, setActiveFilter] = useState<FilterCategory>("all");
  const { data: posts, isLoading } = useGetForumPostsByCategory(activeFilter);

  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [newPostCategory, setNewPostCategory] = useState<ForumCategory>(
    ForumCategory.generalDiscussion,
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identity) {
      toast.error("Please login to create a post");
      return;
    }

    try {
      await createPost.mutateAsync({
        id: `post-${Date.now()}`,
        author: identity.getPrincipal(),
        title: title.trim(),
        content: content.trim(),
        timestamp: BigInt(Date.now() * 1000000),
        replies: [],
        category: newPostCategory,
        upvoteCount: BigInt(0),
        upvoters: [],
      });
      toast.success("Post created successfully");
      setTitle("");
      setContent("");
      setNewPostCategory(ForumCategory.generalDiscussion);
      setOpen(false);
    } catch (_error) {
      toast.error("Failed to create post");
    }
  };

  const callerPrincipal = identity?.getPrincipal();

  const handleUpvote = async (postId: string, alreadyUpvoted: boolean) => {
    if (!identity) {
      toast.error("Please login to upvote");
      return;
    }
    try {
      if (alreadyUpvoted) {
        await removeUpvote.mutateAsync(postId);
      } else {
        await upvote.mutateAsync(postId);
      }
    } catch {
      toast.error("Failed to update upvote");
    }
  };

  const isUpvotedByMe = (
    upvoters: import("../backend").ForumPost["upvoters"],
  ) => {
    if (!callerPrincipal) return false;
    return upvoters.some((p) => p.toText() === callerPrincipal.toText());
  };

  const sortedPosts = posts
    ? [...posts].sort((a, b) => {
        const upvoteDiff = Number(b.upvoteCount) - Number(a.upvoteCount);
        if (upvoteDiff !== 0) return upvoteDiff;
        return Number(b.timestamp) - Number(a.timestamp);
      })
    : [];

  const formatDate = (timestamp: bigint) => {
    const date = new Date(Number(timestamp) / 1000000);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <div className="container py-8" data-ocid="forum.page">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <MessageSquare className="h-8 w-8 text-primary drop-shadow-[0_0_8px_oklch(0.72_0.3_45)]" />
          <div>
            <h1 className="text-4xl font-bold">Community Forum</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Share ideas, report issues, and join the conversation
            </p>
          </div>
        </div>
        {identity && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2" data-ocid="forum.open_modal_button">
                <Plus className="h-4 w-4" />
                New Post
              </Button>
            </DialogTrigger>
            <DialogContent data-ocid="forum.dialog">
              <DialogHeader>
                <DialogTitle>Create New Post</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Title</Label>
                  <Input
                    id="title"
                    placeholder="Enter post title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                    data-ocid="forum.title.input"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="forum-category">Category</Label>
                  <Select
                    value={newPostCategory}
                    onValueChange={(v) =>
                      setNewPostCategory(v as ForumCategory)
                    }
                  >
                    <SelectTrigger
                      id="forum-category"
                      data-ocid="forum.category.select"
                    >
                      <SelectValue placeholder="Select a category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={ForumCategory.featureSuggestion}>
                        💡 Feature Suggestions
                      </SelectItem>
                      <SelectItem value={ForumCategory.issueReport}>
                        🐛 Issue Reports
                      </SelectItem>
                      <SelectItem value={ForumCategory.generalDiscussion}>
                        💬 General Discussion
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="content">Content</Label>
                  <Textarea
                    id="content"
                    placeholder="What's on your mind?"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    rows={6}
                    required
                    data-ocid="forum.content.textarea"
                  />
                </div>
                <Button
                  type="submit"
                  className="w-full"
                  disabled={createPost.isPending}
                  data-ocid="forum.submit_button"
                >
                  {createPost.isPending ? "Creating..." : "Create Post"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Category Filter Tabs */}
      <div
        className="flex flex-wrap gap-2 mb-6"
        data-ocid="forum.category_filters"
      >
        {(
          [
            "all",
            ForumCategory.featureSuggestion,
            ForumCategory.issueReport,
            ForumCategory.generalDiscussion,
          ] as FilterCategory[]
        ).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setActiveFilter(cat)}
            data-ocid={`forum.filter.${cat}`}
            className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-all duration-200 ${
              activeFilter === cat
                ? "border-primary bg-primary/20 text-primary shadow-[0_0_10px_oklch(0.72_0.3_45/0.3)]"
                : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
            }`}
          >
            {CATEGORY_LABELS[cat]}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div
          className="text-center py-12 text-muted-foreground"
          data-ocid="forum.loading_state"
        >
          Loading forum posts...
        </div>
      ) : sortedPosts.length > 0 ? (
        <div className="space-y-4" data-ocid="forum.list">
          {sortedPosts.map((post, i) => {
            const upvoted = isUpvotedByMe(post.upvoters);
            return (
              <Card
                key={post.id}
                className="hover:shadow-lg transition-all duration-200 hover:ring-1 hover:ring-primary/30"
                data-ocid={`forum.item.${i + 1}`}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-start gap-3">
                    {/* Upvote column */}
                    <div className="flex flex-col items-center gap-1 pt-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleUpvote(post.id, upvoted)}
                        data-ocid={`forum.upvote_button.${i + 1}`}
                        className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg transition-all duration-200 ${
                          upvoted
                            ? "text-[#f97316] bg-orange-500/15 border border-orange-500/40 shadow-[0_0_8px_rgba(249,115,22,0.3)]"
                            : "text-muted-foreground hover:text-[#f97316] hover:bg-orange-500/10 border border-transparent"
                        }`}
                      >
                        <ChevronUp className="h-4 w-4" />
                        <span className="text-xs font-bold leading-none">
                          {Number(post.upvoteCount)}
                        </span>
                      </button>
                    </div>
                    {/* Title + meta */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <CardTitle className="text-base">
                          {post.title}
                        </CardTitle>
                        <Badge
                          variant="outline"
                          className={`text-[10px] px-2 py-0 ${CATEGORY_COLORS[post.category as FilterCategory] ?? ""}`}
                        >
                          {CATEGORY_LABELS[post.category as FilterCategory] ??
                            post.category}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Posted by {post.author.toString().slice(0, 8)}... ·{" "}
                        {formatDate(post.timestamp)}
                      </p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0 pl-14">
                  <p className="text-muted-foreground whitespace-pre-wrap text-sm">
                    {post.content}
                  </p>
                  <div className="flex items-center gap-3 mt-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <MessageSquare className="h-3.5 w-3.5" />
                      {post.replies.length} replies
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <div
          className="text-center py-16 text-muted-foreground"
          data-ocid="forum.empty_state"
        >
          <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-30" />
          <p className="font-medium">
            {activeFilter === "all"
              ? "No forum posts yet. Be the first to start a discussion!"
              : `No posts in ${CATEGORY_LABELS[activeFilter]} yet.`}
          </p>
        </div>
      )}
    </div>
  );
}
