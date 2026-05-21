import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { loadConfig } from "@caffeineai/core-infrastructure";
import { StorageClient } from "@caffeineai/object-storage";
import { HttpAgent } from "@icp-sdk/core/agent";
import { Loader2, Newspaper, Sparkles, Video as VideoIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { NewsfeedPost } from "../backend";
import { Variant_status_stream_video } from "../backend";
import PostCard from "../components/PostCard";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useCreateNewsfeedPost,
  useGetNewsfeed,
  useUploadVideo,
} from "../hooks/useQueries";

// Pre-converted Candid variant objects — bypass the buggy generated serializer.
const VIDEO_TYPE_LONG = { long: null } as const;
const VIDEO_TYPE_SHORT = { short: null } as const;

async function uploadFileToStorage(
  file: File,
  config: Awaited<ReturnType<typeof loadConfig>>,
  agent: HttpAgent,
): Promise<{ url: string; hash: string }> {
  const storageClient = new StorageClient(
    config.bucket_name,
    config.storage_gateway_url,
    config.backend_canister_id,
    config.project_id,
    agent,
  );
  const bytes = new Uint8Array(await file.arrayBuffer());
  const { hash } = await storageClient.putFile(bytes, () => {});
  const url = await storageClient.getDirectURL(hash);
  return { url, hash };
}

export default function NewsfeedPage() {
  const { data: posts, isLoading } = useGetNewsfeed();
  const { identity } = useInternetIdentity();
  const createPost = useCreateNewsfeedPost();
  const uploadVideo = useUploadVideo();
  const [postContent, setPostContent] = useState("");
  const [showVideoDialog, setShowVideoDialog] = useState(false);
  const [videoTitle, setVideoTitle] = useState("");
  const [videoDescription, setVideoDescription] = useState("");
  const [videoType, setVideoType] = useState<"short" | "long">("short");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const formatDate = (timestamp: bigint) => {
    const date = new Date(Number(timestamp) / 1000000);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / (1000 * 60));
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  const handleCreatePost = async () => {
    if (!identity) {
      toast.error("Please login to create posts");
      return;
    }
    if (!postContent.trim()) {
      toast.error("Please enter some content");
      return;
    }

    const post: NewsfeedPost = {
      id: `post-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      author: identity.getPrincipal(),
      content: postContent.trim(),
      timestamp: BigInt(Date.now() * 1000000),
      type: Variant_status_stream_video.status,
      referenceId: undefined,
      likeCount: BigInt(0),
      commentCount: BigInt(0),
    };

    try {
      await createPost.mutateAsync(post);
      setPostContent("");
      toast.success("Post created successfully!");
    } catch (error: unknown) {
      console.error("Post creation error:", error);
      let errorMessage = "Failed to create post";
      if (error instanceof Error) {
        if (error.message.includes("Unauthorized")) {
          errorMessage = "You must be logged in to create posts";
        } else if (error.message.includes("author must match")) {
          errorMessage = "Authentication error. Please try logging in again.";
        } else {
          errorMessage = `Error: ${error.message}`;
        }
      }
      toast.error(errorMessage);
    }
  };

  const handleVideoPost = async () => {
    if (!identity) {
      toast.error("Please login to post videos");
      return;
    }
    if (!videoTitle.trim() || !videoDescription.trim()) {
      toast.error("Please fill in all fields");
      return;
    }
    if (!videoFile || !thumbnailFile) {
      toast.error("Please select both video and thumbnail files");
      return;
    }

    setIsUploading(true);

    try {
      // Use object-storage — same pattern as UploadPage (correct)
      const config = await loadConfig();
      const agent = new HttpAgent({ identity, host: config.backend_host });

      const { url: videoUrl, hash: videoHash } = await uploadFileToStorage(
        videoFile,
        config,
        agent,
      );

      const { url: thumbnailUrl } = await uploadFileToStorage(
        thumbnailFile,
        config,
        agent,
      );

      const videoId = `video-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

      // Use pre-converted Candid variant — bypass the buggy serializer entirely
      const candidVideoType =
        videoType === "long" ? VIDEO_TYPE_LONG : VIDEO_TYPE_SHORT;

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await uploadVideo.mutateAsync({
        id: videoId,
        title: videoTitle.trim(),
        description: videoDescription.trim(),
        uploader: identity.getPrincipal(),
        uploadTime: BigInt(Date.now() * 1000000),
        viewCount: BigInt(0),
        likeCount: BigInt(0),
        commentCount: BigInt(0),
        videoType: candidVideoType as unknown as import("../backend").VideoType,
        videoUrl,
        objectStorageId: videoHash,
        thumbnailUrl,
        engagementScore: BigInt(0),
        is4K: false,
        hasAds: false,
      });

      const post: NewsfeedPost = {
        id: `post-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        author: identity.getPrincipal(),
        content: `Posted a new ${videoType} video: ${videoTitle.trim()}`,
        timestamp: BigInt(Date.now() * 1000000),
        type: Variant_status_stream_video.video,
        referenceId: videoId,
        likeCount: BigInt(0),
        commentCount: BigInt(0),
      };

      await createPost.mutateAsync(post);

      setVideoTitle("");
      setVideoDescription("");
      setVideoFile(null);
      setThumbnailFile(null);
      setShowVideoDialog(false);
      toast.success("Video posted to newsfeed successfully!");
    } catch (error: unknown) {
      console.error("Video post error:", error);
      let errorMessage = "Failed to post video";
      if (error instanceof Error) {
        if (error.message.includes("Unauthorized")) {
          errorMessage = "You must be logged in to post videos";
        } else if (error.message.includes("banned")) {
          errorMessage =
            "Your account has been restricted from posting content";
        } else if (error.message.includes("verified creator")) {
          errorMessage = "Only verified creators can enable ads on videos";
        } else {
          errorMessage = `Error: ${error.message}`;
        }
      }
      toast.error(errorMessage);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="container max-w-3xl py-8">
      <div className="flex items-center gap-3 mb-8">
        <Newspaper className="h-8 w-8 text-primary" />
        <h1 className="text-4xl font-bold">Newsfeed</h1>
        <Badge variant="secondary" className="gap-1">
          <Sparkles className="h-3 w-3" />
          Personalized
        </Badge>
      </div>

      <p className="text-muted-foreground mb-6">
        Stay updated with your friends, groups, and trending content powered by
        our recommendation algorithm
      </p>

      {identity ? (
        <Card className="mb-6">
          <CardContent className="pt-6 space-y-4">
            <Textarea
              placeholder="What's on your mind?"
              rows={3}
              value={postContent}
              onChange={(e) => setPostContent(e.target.value)}
              disabled={createPost.isPending}
              data-ocid="newsfeed.post_textarea"
            />
            <div className="flex gap-2">
              <Button
                onClick={handleCreatePost}
                disabled={createPost.isPending || !postContent.trim()}
                data-ocid="newsfeed.post_button"
              >
                {createPost.isPending ? "Posting..." : "Post"}
              </Button>
              <Dialog open={showVideoDialog} onOpenChange={setShowVideoDialog}>
                <DialogTrigger asChild>
                  <Button
                    variant="outline"
                    className="gap-2"
                    data-ocid="newsfeed.post_video_button"
                  >
                    <VideoIcon className="h-4 w-4" />
                    Post Video
                  </Button>
                </DialogTrigger>
                <DialogContent
                  className="max-w-md"
                  data-ocid="newsfeed.video_dialog"
                >
                  <DialogHeader>
                    <DialogTitle>Post Video to Newsfeed</DialogTitle>
                    <DialogDescription>
                      Share a video with your followers and friends
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 pt-4">
                    <div className="space-y-2">
                      <Label htmlFor="video-title">Video Title *</Label>
                      <Input
                        id="video-title"
                        placeholder="Enter video title..."
                        value={videoTitle}
                        onChange={(e) => setVideoTitle(e.target.value)}
                        disabled={isUploading}
                        data-ocid="newsfeed.video_title_input"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="video-description">Description *</Label>
                      <Textarea
                        id="video-description"
                        placeholder="Describe your video..."
                        value={videoDescription}
                        onChange={(e) => setVideoDescription(e.target.value)}
                        rows={3}
                        disabled={isUploading}
                        data-ocid="newsfeed.video_description_textarea"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="video-type">Video Type *</Label>
                      <Select
                        value={videoType}
                        onValueChange={(value: "short" | "long") =>
                          setVideoType(value)
                        }
                        disabled={isUploading}
                      >
                        <SelectTrigger
                          id="video-type"
                          data-ocid="newsfeed.video_type_select"
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="short">Short Video</SelectItem>
                          <SelectItem value="long">Long Video</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="video-file">Video File *</Label>
                      <Input
                        id="video-file"
                        type="file"
                        accept="video/*"
                        disabled={isUploading}
                        onChange={(e) =>
                          setVideoFile(e.target.files?.[0] || null)
                        }
                        data-ocid="newsfeed.video_file_input"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="thumbnail-file">Thumbnail *</Label>
                      <Input
                        id="thumbnail-file"
                        type="file"
                        accept="image/*"
                        disabled={isUploading}
                        onChange={(e) =>
                          setThumbnailFile(e.target.files?.[0] || null)
                        }
                        data-ocid="newsfeed.thumbnail_file_input"
                      />
                    </div>

                    {isUploading && (
                      <div
                        className="flex items-center gap-2 text-sm text-muted-foreground"
                        data-ocid="newsfeed.video_upload_loading_state"
                      >
                        <Loader2 className="h-4 w-4 animate-spin text-primary" />
                        Uploading video to storage…
                      </div>
                    )}

                    <div className="flex gap-2">
                      <Button
                        onClick={handleVideoPost}
                        disabled={
                          isUploading ||
                          uploadVideo.isPending ||
                          createPost.isPending ||
                          !videoTitle.trim() ||
                          !videoDescription.trim() ||
                          !videoFile ||
                          !thumbnailFile
                        }
                        className="flex-1"
                        data-ocid="newsfeed.video_submit_button"
                      >
                        {isUploading ||
                        uploadVideo.isPending ||
                        createPost.isPending ? (
                          <span className="flex items-center gap-2">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Uploading…
                          </span>
                        ) : (
                          "Post Video"
                        )}
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => setShowVideoDialog(false)}
                        disabled={isUploading}
                        data-ocid="newsfeed.video_cancel_button"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="mb-6">
          <CardContent className="pt-6 text-center">
            <p className="text-muted-foreground mb-4">
              Please login to create posts and share videos
            </p>
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <div
          className="text-center py-12 text-muted-foreground"
          data-ocid="newsfeed.loading_state"
        >
          Loading your personalized feed...
        </div>
      ) : posts && posts.length > 0 ? (
        <div className="space-y-6">
          {posts.map((post, idx) => (
            <PostCard
              key={post.id}
              post={post}
              formatDate={formatDate}
              data-ocid={`newsfeed.post.item.${idx + 1}`}
            />
          ))}
        </div>
      ) : (
        <Card data-ocid="newsfeed.empty_state">
          <CardContent className="pt-6 text-center text-muted-foreground">
            <img
              src="/assets/generated/post-creation-icon-transparent.dim_48x48.png"
              alt="Post"
              className="h-16 w-16 mx-auto mb-4 opacity-50"
            />
            <p>
              No posts yet. Start following friends and joining groups to see
              their updates!
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
