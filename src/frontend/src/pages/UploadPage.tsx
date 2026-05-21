import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { loadConfig } from "@caffeineai/core-infrastructure";
import { StorageClient } from "@caffeineai/object-storage";
import { HttpAgent } from "@icp-sdk/core/agent";
import { useNavigate } from "@tanstack/react-router";
import {
  CheckCircle2,
  Film,
  Loader2,
  Upload as UploadIcon,
  Video,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import { useGetCallerUserProfile, useUploadVideo } from "../hooks/useQueries";

// Video type is tracked as a plain string in component state.
// Conversion to Candid variant { long: null } / { short: null } happens
// ONLY inside useUploadVideo.mutateAsync via toVideoTypeCandid().
type VideoTypeString = "long" | "short";

type UploadPhase =
  | "idle"
  | "uploading-video"
  | "uploading-thumbnail"
  | "saving"
  | "done";

async function uploadFileToStorage(
  file: File,
  config: Awaited<ReturnType<typeof loadConfig>>,
  agent: HttpAgent,
  onProgress: (pct: number) => void,
): Promise<{ url: string; hash: string }> {
  const storageClient = new StorageClient(
    config.bucket_name,
    config.storage_gateway_url,
    config.backend_canister_id,
    config.project_id,
    agent,
  );

  const bytes = new Uint8Array(await file.arrayBuffer());
  const { hash } = await storageClient.putFile(bytes, onProgress);
  const url = await storageClient.getDirectURL(hash);
  return { url, hash };
}

export default function UploadPage() {
  const { identity } = useInternetIdentity();
  const { data: profile } = useGetCallerUserProfile();
  const navigate = useNavigate();
  const uploadVideo = useUploadVideo();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  // Plain string — "long" or "short". Conversion happens at mutation call time.
  const [videoTypeStr, setVideoTypeStr] = useState<VideoTypeString>("short");
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [phase, setPhase] = useState<UploadPhase>("idle");

  const isUploading = phase !== "idle" && phase !== "done";

  const getPhaseLabel = () => {
    switch (phase) {
      case "uploading-video":
        return `Uploading video… ${uploadProgress}%`;
      case "uploading-thumbnail":
        return "Uploading thumbnail…";
      case "saving":
        return "Saving to platform…";
      case "done":
        return "Upload complete!";
      default:
        return "Upload Video";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identity) {
      toast.error("Please login to upload videos");
      return;
    }
    if (!videoFile || !thumbnailFile) {
      toast.error("Please select both video and thumbnail files");
      return;
    }
    if (!title.trim()) {
      toast.error("Please enter a video title");
      return;
    }
    if (!description.trim()) {
      toast.error("Please enter a video description");
      return;
    }

    setPhase("uploading-video");
    setUploadProgress(0);

    try {
      const config = await loadConfig();
      const agent = new HttpAgent({
        identity,
        host: config.backend_host,
      });

      // Step 1: Upload video file and get storage hash + URL
      const { url: videoUrl, hash: videoHash } = await uploadFileToStorage(
        videoFile,
        config,
        agent,
        (pct) => setUploadProgress(pct),
      );

      // Step 2: Upload thumbnail
      setPhase("uploading-thumbnail");
      const { url: thumbnailUrl } = await uploadFileToStorage(
        thumbnailFile,
        config,
        agent,
        () => {},
      );

      // Step 3: Save metadata to backend.
      // videoTypeStr is "long" or "short" — toVideoTypeCandid() inside useUploadVideo
      // converts this to { long: null } or { short: null } right before the actor call.
      setPhase("saving");
      await uploadVideo.mutateAsync({
        id: `video-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
        title: title.trim(),
        description: description.trim(),
        uploader: identity.getPrincipal(),
        uploadTime: BigInt(Date.now() * 1000000),
        viewCount: BigInt(0),
        likeCount: BigInt(0),
        commentCount: BigInt(0),
        // Pass the plain string — mutation hook converts to Candid variant internally.
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        videoType: videoTypeStr as any,
        videoUrl,
        // objectStorageId: plain string or undefined — useUploadVideo mutationFn
        // wraps it to [] | [string] for the Candid actor call.
        objectStorageId: videoHash ?? undefined,
        thumbnailUrl,
        engagementScore: BigInt(0),
        is4K: false,
        hasAds: profile?.adOptIn ?? false,
      });

      setPhase("done");
      setUploadProgress(100);
      toast.success("Video uploaded successfully!");

      // Navigate to the correct tab after upload
      const destination = videoTypeStr === "long" ? "/videos" : "/shorts";

      setTimeout(() => {
        setPhase("idle");
        setTitle("");
        setDescription("");
        setVideoTypeStr("short");
        setVideoFile(null);
        setThumbnailFile(null);
        setUploadProgress(0);
        navigate({ to: destination });
      }, 1500);
    } catch (error: unknown) {
      console.error("Upload error:", error);
      setPhase("idle");
      setUploadProgress(0);

      let errorMessage = "Failed to upload video";
      if (error instanceof Error) {
        if (error.message.includes("Unauthorized")) {
          errorMessage =
            "You do not have permission to upload videos. Please ensure you are logged in.";
        } else if (error.message.includes("banned")) {
          errorMessage =
            "Your account has been restricted from uploading content.";
        } else if (error.message.includes("verified creator")) {
          errorMessage = "Only verified creators can enable ads on videos.";
        } else {
          errorMessage = `Upload failed: ${error.message}`;
        }
      }
      toast.error(errorMessage);
    }
  };

  if (!identity) {
    return (
      <div className="container py-8 text-center">
        <UploadIcon className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold mb-2">Login Required</h2>
        <p className="text-muted-foreground">Please login to upload videos</p>
      </div>
    );
  }

  return (
    <div className="container py-8 max-w-2xl">
      <div className="flex items-center gap-3 mb-8">
        <UploadIcon className="h-8 w-8 text-primary" />
        <h1 className="text-4xl font-bold">Upload Video</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Video Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="title">Title *</Label>
              <Input
                id="title"
                data-ocid="upload.title.input"
                placeholder="Enter video title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                disabled={isUploading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description *</Label>
              <Textarea
                id="description"
                data-ocid="upload.description.textarea"
                placeholder="Describe your video"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                required
                disabled={isUploading}
              />
            </div>

            <div className="space-y-2">
              <Label>Video Type *</Label>
              <RadioGroup
                value={videoTypeStr}
                onValueChange={(v) => setVideoTypeStr(v as VideoTypeString)}
                disabled={isUploading}
                data-ocid="upload.videotype.radio"
              >
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="short" id="short" />
                  <Label
                    htmlFor="short"
                    className="flex items-center gap-2 cursor-pointer"
                  >
                    <Video className="h-4 w-4" />
                    Short Video (Vertical, TikTok-style)
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="long" id="long" />
                  <Label
                    htmlFor="long"
                    className="flex items-center gap-2 cursor-pointer"
                  >
                    <Film className="h-4 w-4" />
                    Long Video (Horizontal, YouTube-style)
                  </Label>
                </div>
              </RadioGroup>
            </div>

            <div className="space-y-2">
              <Label htmlFor="video">Video File *</Label>
              <Input
                id="video"
                data-ocid="upload.video.input"
                type="file"
                accept="video/*"
                onChange={(e) => setVideoFile(e.target.files?.[0] ?? null)}
                required
                disabled={isUploading}
              />
              {videoFile && (
                <p className="text-sm text-muted-foreground">
                  Selected: {videoFile.name} (
                  {(videoFile.size / 1024 / 1024).toFixed(2)} MB)
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="thumbnail">Thumbnail Image *</Label>
              <Input
                id="thumbnail"
                data-ocid="upload.thumbnail.input"
                type="file"
                accept="image/*"
                onChange={(e) => setThumbnailFile(e.target.files?.[0] ?? null)}
                required
                disabled={isUploading}
              />
              {thumbnailFile && (
                <p className="text-sm text-muted-foreground">
                  Selected: {thumbnailFile.name} (
                  {(thumbnailFile.size / 1024 / 1024).toFixed(2)} MB)
                </p>
              )}
            </div>

            {/* Upload progress */}
            {isUploading && (
              <div
                data-ocid="upload.loading_state"
                className="space-y-3 p-4 border rounded-lg bg-muted/30"
              >
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 font-medium">
                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                    {getPhaseLabel()}
                  </span>
                  {phase === "uploading-video" && (
                    <span className="text-muted-foreground">
                      {uploadProgress}%
                    </span>
                  )}
                </div>
                {phase === "uploading-video" && (
                  <Progress value={uploadProgress} className="h-2" />
                )}
              </div>
            )}

            {phase === "done" && (
              <div
                data-ocid="upload.success_state"
                className="flex items-center gap-2 p-3 rounded-lg bg-primary/10 border border-primary/20 text-sm font-medium"
              >
                <CheckCircle2 className="h-4 w-4 text-primary" />
                Upload complete! Redirecting to{" "}
                {videoTypeStr === "long" ? "Long Videos" : "Short Videos"}…
              </div>
            )}

            {profile?.adOptIn && (
              <div className="p-4 border rounded-lg bg-muted/50">
                <div className="flex items-center gap-2 mb-2">
                  <img
                    src="/assets/generated/ad-banner-icon-transparent.dim_64x64.png"
                    alt="Ads"
                    className="h-5 w-5"
                  />
                  <p className="text-sm font-semibold">Ads Enabled</p>
                </div>
                <p className="text-xs text-muted-foreground">
                  This video will be monetized with ads based on your creator
                  settings (98% revenue to you).
                </p>
              </div>
            )}

            <Button
              type="submit"
              data-ocid="upload.submit_button"
              className="w-full"
              disabled={
                isUploading ||
                !videoFile ||
                !thumbnailFile ||
                !title.trim() ||
                !description.trim()
              }
            >
              {isUploading ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {getPhaseLabel()}
                </span>
              ) : (
                "Upload Video"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
