import type { Principal } from "@icp-sdk/core/principal";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  type ForumCategory,
  FriendStatus,
  type UpvoteResult,
} from "../backend";
import type {
  CoStreamInvitation,
  Comment,
  ContentReport,
  CreatorEarnings,
  ForumPost,
  FriendInfo,
  FriendRequest,
  Game,
  GameCategory,
  Group,
  GroupBadge,
  GroupComment,
  GroupEmote,
  GroupPost,
  GroupPostV2,
  GroupV2,
  Language,
  LiveStream,
  NewsfeedComment,
  NewsfeedPost,
  Notification,
  NotificationPreferences,
  PayoutMethod,
  PublicProfile,
  RTMPConnectionLog,
  ReportStatus,
  StreamCategory,
  Subscription,
  UserLoyalty,
  UserProfile,
  Video,
} from "../backend";
import { useActor } from "./useActor";

export function useGetCallerUserProfile() {
  const { actor, isFetching: actorFetching } = useActor();

  const query = useQuery<UserProfile | null>({
    queryKey: ["currentUserProfile"],
    queryFn: async () => {
      if (!actor) throw new Error("Actor not available");
      return actor.getCallerUserProfile();
    },
    enabled: !!actor && !actorFetching,
    retry: false,
  });

  return {
    ...query,
    isLoading: actorFetching || query.isLoading,
    isFetched: !!actor && query.isFetched,
  };
}

export function useSaveCallerUserProfile() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (profile: UserProfile) => {
      if (!actor) throw new Error("Actor not available");
      return actor.saveCallerUserProfile(profile);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["currentUserProfile"] });
    },
  });
}

export function useGetUserProfile(userId: Principal | undefined) {
  const { actor, isFetching } = useActor();

  return useQuery<UserProfile | null>({
    queryKey: ["userProfile", userId?.toString()],
    queryFn: async () => {
      if (!actor || !userId) return null;
      return actor.getUserProfile(userId);
    },
    enabled: !!actor && !isFetching && !!userId,
  });
}

export function useIsCallerAdmin() {
  const { actor, isFetching } = useActor();

  return useQuery<boolean>({
    queryKey: ["isCallerAdmin"],
    queryFn: async () => {
      if (!actor) return false;
      return actor.isCallerAdmin();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetAllVideos() {
  const { actor, isFetching } = useActor();

  return useQuery<Video[]>({
    queryKey: ["videos"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllVideos();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetRecommendedVideos() {
  const { actor, isFetching } = useActor();

  return useQuery<Video[]>({
    queryKey: ["recommendedVideos"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getRecommendedVideos();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetLongVideos() {
  const { actor, isFetching } = useActor();

  return useQuery<Video[]>({
    queryKey: ["longVideos"],
    queryFn: async () => {
      if (!actor) return [];
      // getLongVideos() returns only long videos from the backend.
      // We do NOT apply isLongVideo() filter here because the generated
      // from_candid_VideoType_n43 deserializer returns VideoType.long (undefined)
      // for Candid { long: null }, causing isLongVideo(undefined) = false and
      // filtering out every video. Trust the backend query.
      return actor.getLongVideos();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetShortVideos() {
  const { actor, isFetching } = useActor();

  return useQuery<Video[]>({
    queryKey: ["shortVideos"],
    queryFn: async () => {
      if (!actor) return [];
      // getShortVideos() returns only short videos from the backend.
      // Same reason as getLongVideos — skip the client-side type filter.
      return actor.getShortVideos();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetVideo(videoId: string) {
  const { actor, isFetching } = useActor();

  return useQuery<Video | null>({
    queryKey: ["video", videoId],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getVideo(videoId);
    },
    enabled: !!actor && !isFetching,
  });
}

/**
 * Converts ANY representation of VideoType to the exact Candid variant object
 * the Motoko backend expects: { long: null } or { short: null }.
 *
 * Root cause (to_candid_VideoType_n19 in backend.ts):
 *   Generated code: value == VideoType.long ? { long_: null } : value == VideoType.short ? ...
 *   VideoType enum is: long_ = "long", short_ = "short"
 *   So VideoType.long is undefined (the key is long_, not long).
 *   Both comparisons fail → falls through returning value unchanged.
 *   Even if they matched, the output key would be long_ (wrong for Candid).
 *
 * Fix: pre-convert to { long: null } | { short: null } so the serializer fallthrough
 * returns the already-correct Candid object directly to the backend.
 *
 * Handles ALL input forms:
 *   "long", "long_", "#long" → { long: null }
 *   "short", "short_"        → { short: null }
 *   { long: null }           → { long: null }   (pass-through)
 *   { long_: null }          → { long: null }   (normalize bad key)
 *   { short: null }          → { short: null }
 *   { short_: null }         → { short: null }
 *   undefined / null / other → { short: null }  (safe default)
 */
export function toVideoTypeCandid(
  rawType: unknown,
): { long: null } | { short: null } {
  const normalized = (typeof rawType === "string" ? rawType : "")
    .replace(/^#/, "")
    .replace(/_+$/, "")
    .toLowerCase()
    .trim();
  if (normalized === "short") return { short: null };
  if (normalized === "long") return { long: null };
  // Object form — deserialized Candid responses or pre-converted objects
  if (typeof rawType === "object" && rawType !== null) {
    const obj = rawType as Record<string, unknown>;
    if ("long" in obj || "long_" in obj) return { long: null };
    if ("short" in obj || "short_" in obj) return { short: null };
  }
  // Safe fallback
  return { long: null };
}

/**
 * Checks if a video's videoType represents "long", regardless of serialization form.
 *
 * The generated from_candid_VideoType_n43 deserializer in backend.ts returns
 * VideoType.long (= undefined, since the enum key is long_ not long) when
 * the Candid variant { long: null } comes back from the backend. This means
 * v.videoType is undefined for real backend videos.
 *
 * We handle all forms:
 *   { long: null }  → true     (mock objects, pre-upload conversions)
 *   { long_: null } → true     (alternate Candid key from older backend)
 *   "long" / "long_" → true    (string form)
 *   undefined / null → false   (unknown; do NOT assume long by default)
 */
export function isLongVideo(videoType: unknown): boolean {
  if (videoType == null) return false;
  if (typeof videoType === "object") {
    const obj = videoType as Record<string, unknown>;
    return "long" in obj || "long_" in obj;
  }
  if (typeof videoType === "string") {
    const s = videoType
      .trim()
      .toLowerCase()
      .replace(/^#/, "")
      .replace(/_+$/, "");
    return s === "long";
  }
  return false;
}

/**
 * Checks if a video's videoType represents "short", regardless of serialization form.
 * Same caveat as isLongVideo — undefined means unknown, not short.
 */
export function isShortVideo(videoType: unknown): boolean {
  if (videoType == null) return false;
  if (typeof videoType === "object") {
    const obj = videoType as Record<string, unknown>;
    return "short" in obj || "short_" in obj;
  }
  if (typeof videoType === "string") {
    const s = videoType
      .trim()
      .toLowerCase()
      .replace(/^#/, "")
      .replace(/_+$/, "");
    return s === "short";
  }
  return false;
}

export function useUploadVideo() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (video: Video) => {
      if (!actor) throw new Error("Actor not available");
      // ALWAYS convert videoType right here at the call site.
      // toVideoTypeCandid handles every possible input form (string, object, undefined).
      // The generated to_candid_variant_n20 serializer has a bug where VideoType.long
      // and VideoType.short are undefined at runtime, so comparisons always fail and it
      // falls through — returning our pre-converted { long: null } / { short: null } as-is.
      const candidType = toVideoTypeCandid(video.videoType as unknown);
      console.info(
        "[uploadVideo] videoType in:",
        video.videoType,
        "→ candidType:",
        candidType,
      );
      // Convert objectStorageId from string | undefined (frontend Video type)
      // to [] | [string] (Candid opt) required by the actor call.
      const candidStorageId: [] | [string] = video.objectStorageId
        ? [video.objectStorageId as unknown as string]
        : [];
      console.info(
        "[uploadVideo] objectStorageId input:",
        video.objectStorageId,
        "→ Candid:",
        candidStorageId,
      );
      const normalizedVideo = {
        ...video,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        videoType: candidType as any,
        objectStorageId: candidStorageId,
      };
      return actor.uploadVideo(normalizedVideo as unknown as Video);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["videos"] });
      queryClient.invalidateQueries({ queryKey: ["recommendedVideos"] });
      queryClient.invalidateQueries({ queryKey: ["longVideos"] });
      queryClient.invalidateQueries({ queryKey: ["shortVideos"] });
      queryClient.invalidateQueries({ queryKey: ["currentUserProfile"] });
    },
  });
}

export function useLikeVideo() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (videoId: string) => {
      if (!actor) throw new Error("Actor not available");
      return actor.likeVideo(videoId);
    },
    onSuccess: (_, videoId) => {
      queryClient.invalidateQueries({ queryKey: ["videos"] });
      queryClient.invalidateQueries({ queryKey: ["video", videoId] });
      queryClient.invalidateQueries({ queryKey: ["recommendedVideos"] });
    },
  });
}

export function useUnlikeVideo() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (videoId: string) => {
      if (!actor) throw new Error("Actor not available");
      return actor.unlikeVideo(videoId);
    },
    onSuccess: (_, videoId) => {
      queryClient.invalidateQueries({ queryKey: ["videos"] });
      queryClient.invalidateQueries({ queryKey: ["video", videoId] });
      queryClient.invalidateQueries({ queryKey: ["recommendedVideos"] });
    },
  });
}

export function useGetComments(videoId: string) {
  const { actor, isFetching } = useActor();

  return useQuery<Comment[]>({
    queryKey: ["comments", videoId],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getComments(videoId);
    },
    enabled: !!actor && !isFetching,
  });
}

export function useAddComment() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (comment: Comment) => {
      if (!actor) throw new Error("Actor not available");
      return actor.addComment(comment);
    },
    onSuccess: (_, comment) => {
      queryClient.invalidateQueries({
        queryKey: ["comments", comment.videoId],
      });
      queryClient.invalidateQueries({ queryKey: ["videos"] });
      queryClient.invalidateQueries({ queryKey: ["video", comment.videoId] });
      queryClient.invalidateQueries({ queryKey: ["recommendedVideos"] });
    },
  });
}

export function useFollowUser() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (userToFollow: Principal) => {
      if (!actor) throw new Error("Actor not available");
      return actor.followUser(userToFollow);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["userProfile"] });
    },
  });
}

export function useUnfollowUser() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (userToUnfollow: Principal) => {
      if (!actor) throw new Error("Actor not available");
      return actor.unfollowUser(userToUnfollow);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["userProfile"] });
    },
  });
}

export function useGetForumPosts() {
  const { actor, isFetching } = useActor();

  return useQuery<ForumPost[]>({
    queryKey: ["forumPosts"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getForumPosts();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useCreateForumPost() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (post: ForumPost) => {
      if (!actor) throw new Error("Actor not available");
      return actor.createForumPost(post);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["forumPosts"] });
      queryClient.invalidateQueries({ queryKey: ["forumPostsByCategory"] });
    },
  });
}
export const useGetClipMods = (streamerPrincipal: any) => {
  const { actor } = useActor();
  return useQuery({
    queryKey: ["clipMods", streamerPrincipal?.toString()],
    queryFn: async () => {
      if (!streamerPrincipal || !actor) return [];
      return await actor.getClipMods(streamerPrincipal);
    },
    enabled: !!streamerPrincipal && !!actor,
  });
};

export const useUpdateClipMods = () => {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (mods: any[]) => {
      if (!actor) throw new Error("Not connected");
      return await actor.updateClipMods(mods);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["clipMods"] });
    },
  });
};

export function useGetForumPostsByCategory(category: ForumCategory | "all") {
  const { actor, isFetching } = useActor();

  return useQuery<ForumPost[]>({
    queryKey: ["forumPostsByCategory", category],
    queryFn: async () => {
      if (!actor) return [];
      if (category === "all") return actor.getForumPosts();
      return actor.getForumPostsByCategory(category);
    },
    enabled: !!actor && !isFetching,
  });
}

export function useUpvoteForumPost() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation<UpvoteResult, Error, string>({
    mutationFn: async (postId: string) => {
      if (!actor) throw new Error("Actor not available");
      return actor.upvoteForumPost(postId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["forumPosts"] });
      queryClient.invalidateQueries({ queryKey: ["forumPostsByCategory"] });
    },
  });
}

export function useRemoveUpvoteForumPost() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation<UpvoteResult, Error, string>({
    mutationFn: async (postId: string) => {
      if (!actor) throw new Error("Actor not available");
      return actor.removeUpvoteForumPost(postId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["forumPosts"] });
      queryClient.invalidateQueries({ queryKey: ["forumPostsByCategory"] });
    },
  });
}

export function useGetNotifications() {
  const { actor, isFetching } = useActor();

  return useQuery<Notification[]>({
    queryKey: ["notifications"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getNotifications();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useMarkNotificationAsRead() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (notificationId: string) => {
      if (!actor) throw new Error("Actor not available");
      return actor.markNotificationAsRead(notificationId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

export function useGetLiveStream(streamId: string) {
  const { actor, isFetching } = useActor();

  return useQuery<LiveStream | null>({
    queryKey: ["liveStream", streamId],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getLiveStream(streamId);
    },
    enabled: !!actor && !isFetching,
    // Poll faster when stream is not yet live (2s), slower when already live (5s)
    refetchInterval: (query) => {
      const data = query.state.data;
      if (data && (data as LiveStream).isLive) return 5000;
      return 2000;
    },
  });
}

export function useGetLiveStreamsByCategory(category: StreamCategory) {
  const { actor, isFetching } = useActor();

  return useQuery<LiveStream[]>({
    queryKey: ["liveStreams", category],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getLiveStreamsByCategory(category);
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 10000,
  });
}

export function useGetRisingNewStreamers() {
  const { actor, isFetching } = useActor();

  return useQuery<LiveStream[]>({
    queryKey: ["risingStreamers"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getRisingNewStreamers();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 10000,
  });
}

export function useGetRecommendedStreams() {
  const { actor, isFetching } = useActor();

  return useQuery<LiveStream[]>({
    queryKey: ["recommendedStreams"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getRecommendedStreams();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGet4KLiveStreams() {
  const { actor, isFetching } = useActor();

  return useQuery<LiveStream[]>({
    queryKey: ["4kLiveStreams"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.get4KLiveStreams();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 10000,
  });
}

export function useGetUltraLowLatencyStreams() {
  const { actor, isFetching } = useActor();

  return useQuery<LiveStream[]>({
    queryKey: ["ultraLowLatencyStreams"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getUltraLowLatencyStreams();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 10000,
  });
}

export function useStartLiveStream() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (stream: LiveStream) => {
      if (!actor) throw new Error("Actor not available");
      return actor.startLiveStream(stream);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["liveStreams"] });
      queryClient.invalidateQueries({ queryKey: ["risingStreamers"] });
      queryClient.invalidateQueries({ queryKey: ["recommendedStreams"] });
      queryClient.invalidateQueries({ queryKey: ["4kLiveStreams"] });
      queryClient.invalidateQueries({ queryKey: ["ultraLowLatencyStreams"] });
      queryClient.invalidateQueries({ queryKey: ["currentUserProfile"] });
    },
  });
}

export function useEndLiveStream() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (streamId: string) => {
      if (!actor) throw new Error("Actor not available");
      return actor.endLiveStream(streamId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["liveStreams"] });
      queryClient.invalidateQueries({ queryKey: ["liveStream"] });
      queryClient.invalidateQueries({ queryKey: ["risingStreamers"] });
      queryClient.invalidateQueries({ queryKey: ["recommendedStreams"] });
      queryClient.invalidateQueries({ queryKey: ["4kLiveStreams"] });
      queryClient.invalidateQueries({ queryKey: ["ultraLowLatencyStreams"] });
    },
  });
}

export function useGetGroup(groupId: string) {
  const { actor, isFetching } = useActor();

  return useQuery<Group | null>({
    queryKey: ["group", groupId],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getGroup(groupId);
    },
    enabled: !!actor && !isFetching,
  });
}

export function useCreateGroup() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (group: Group) => {
      if (!actor) throw new Error("Actor not available");
      return actor.createGroup(group);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["groups"] });
    },
  });
}

export function useJoinGroup() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (groupId: string) => {
      if (!actor) throw new Error("Actor not available");
      return actor.joinGroup(groupId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["group"] });
      queryClient.invalidateQueries({ queryKey: ["groups"] });
    },
  });
}

export function useGetGroupPosts(groupId: string) {
  const { actor, isFetching } = useActor();

  return useQuery<GroupPost[]>({
    queryKey: ["groupPosts", groupId],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getGroupPosts(groupId);
    },
    enabled: !!actor && !isFetching,
  });
}

export function useCreateGroupPost() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (post: GroupPost) => {
      if (!actor) throw new Error("Actor not available");
      return actor.createGroupPost(post);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["groupPosts"] });
      queryClient.invalidateQueries({ queryKey: ["newsfeed"] });
    },
  });
}

// ── Group V2 Hooks ────────────────────────────────────────────────────────────

export function useGetGroupV2(groupId: string) {
  const { actor, isFetching } = useActor();

  return useQuery<GroupV2 | null>({
    queryKey: ["groupV2", groupId],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getGroupV2(groupId);
    },
    enabled: !!actor && !isFetching && !!groupId,
  });
}

export function useGetAllGroupsV2() {
  const { actor, isFetching } = useActor();

  return useQuery<GroupV2[]>({
    queryKey: ["groupsV2"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllGroupsV2();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useCreateGroupV2() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: {
      name: string;
      description: string;
      gameId: string;
      gameName: string;
      gameCover: string;
      gameSource: string;
    }) => {
      if (!actor) throw new Error("Actor not available");
      const id = `group-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      return actor.createGroupV2(
        id,
        params.name,
        params.description,
        params.gameId,
        params.gameName,
        params.gameCover,
        params.gameSource,
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["groupsV2"] });
      queryClient.invalidateQueries({ queryKey: ["groups"] });
    },
  });
}

export function useJoinGroupV2() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (groupId: string) => {
      if (!actor) throw new Error("Actor not available");
      return actor.joinGroupV2(groupId);
    },
    onSuccess: (_, groupId) => {
      queryClient.invalidateQueries({ queryKey: ["groupV2", groupId] });
      queryClient.invalidateQueries({ queryKey: ["groupsV2"] });
      queryClient.invalidateQueries({ queryKey: ["currentUserProfile"] });
    },
  });
}

export function useLeaveGroup() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (groupId: string) => {
      if (!actor) throw new Error("Actor not available");
      return actor.leaveGroup(groupId);
    },
    onSuccess: (_, groupId) => {
      queryClient.invalidateQueries({ queryKey: ["groupV2", groupId] });
      queryClient.invalidateQueries({ queryKey: ["groupsV2"] });
      queryClient.invalidateQueries({ queryKey: ["currentUserProfile"] });
    },
  });
}

export function useKickMember() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      groupId,
      member,
    }: { groupId: string; member: Principal }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.kickMember(groupId, member);
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ["groupV2", vars.groupId] });
      queryClient.invalidateQueries({
        queryKey: ["groupMembers", vars.groupId],
      });
    },
  });
}

export function useBanMember() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      groupId,
      member,
    }: { groupId: string; member: Principal }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.banMember(groupId, member);
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ["groupV2", vars.groupId] });
      queryClient.invalidateQueries({
        queryKey: ["groupMembers", vars.groupId],
      });
    },
  });
}

export function usePromoteModerator() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      groupId,
      member,
    }: { groupId: string; member: Principal }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.promoteModerator(groupId, member);
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ["groupV2", vars.groupId] });
      queryClient.invalidateQueries({
        queryKey: ["groupMembers", vars.groupId],
      });
    },
  });
}

export function useDemoteModerator() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      groupId,
      member,
    }: { groupId: string; member: Principal }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.demoteModerator(groupId, member);
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ["groupV2", vars.groupId] });
      queryClient.invalidateQueries({
        queryKey: ["groupMembers", vars.groupId],
      });
    },
  });
}

export function useLikeGroupPost() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      groupId,
      postId,
    }: { groupId: string; postId: string }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.likeGroupPost(groupId, postId);
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({
        queryKey: ["groupPostsPaginated", vars.groupId],
      });
      queryClient.invalidateQueries({
        queryKey: ["groupPostsV2", vars.groupId],
      });
    },
  });
}

export function useAddGroupComment() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      groupId,
      postId,
      content,
    }: { groupId: string; postId: string; content: string }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.addGroupComment(groupId, postId, content);
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({
        queryKey: ["groupComments", vars.postId],
      });
      queryClient.invalidateQueries({
        queryKey: ["groupPostsPaginated", vars.groupId],
      });
    },
  });
}

export function useGetGroupComments(postId: string) {
  const { actor, isFetching } = useActor();

  return useQuery<GroupComment[]>({
    queryKey: ["groupComments", postId],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getGroupComments(postId);
    },
    enabled: !!actor && !isFetching && !!postId,
  });
}

export function useGetGroupMembers(
  groupId: string,
  offset: bigint,
  limit: bigint,
) {
  const { actor, isFetching } = useActor();

  return useQuery<Principal[]>({
    queryKey: ["groupMembers", groupId, offset.toString()],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getGroupMembers(groupId, offset, limit);
    },
    enabled: !!actor && !isFetching && !!groupId,
  });
}

export function useGetGroupPostsPaginated(
  groupId: string,
  offset: bigint,
  limit: bigint,
) {
  const { actor, isFetching } = useActor();

  return useQuery<GroupPostV2[]>({
    queryKey: ["groupPostsPaginated", groupId, offset.toString()],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getGroupPostsPaginated(groupId, offset, limit);
    },
    enabled: !!actor && !isFetching && !!groupId,
  });
}

export function useGetGroupPostsV2(groupId: string) {
  const { actor, isFetching } = useActor();

  return useQuery<GroupPostV2[]>({
    queryKey: ["groupPostsV2", groupId],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getGroupPostsV2(groupId);
    },
    enabled: !!actor && !isFetching && !!groupId,
  });
}

export function useSearchGroups(query: string) {
  const { actor, isFetching } = useActor();

  return useQuery<GroupV2[]>({
    queryKey: ["searchGroups", query],
    queryFn: async () => {
      if (!actor) return [];
      if (!query.trim()) return [];
      return actor.searchGroups(query);
    },
    enabled: !!actor && !isFetching && !!query.trim(),
  });
}

export function useGetGroupsByGame(gameId: string) {
  const { actor, isFetching } = useActor();

  return useQuery<GroupV2[]>({
    queryKey: ["groupsByGame", gameId],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getGroupsByGame(gameId);
    },
    enabled: !!actor && !isFetching && !!gameId,
  });
}

export function useCreateGroupPostV2() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      postId,
      groupId,
      content,
    }: { postId: string; groupId: string; content: string }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.createGroupPostV2(postId, groupId, content);
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({
        queryKey: ["groupPostsPaginated", vars.groupId],
      });
      queryClient.invalidateQueries({
        queryKey: ["groupPostsV2", vars.groupId],
      });
      queryClient.invalidateQueries({ queryKey: ["newsfeed"] });
    },
  });
}

// ── End Group V2 Hooks ────────────────────────────────────────────────────────

export function useGetNewsfeed() {
  const { actor, isFetching } = useActor();

  return useQuery<NewsfeedPost[]>({
    queryKey: ["newsfeed"],
    queryFn: async () => {
      if (!actor) return [];
      const posts = await actor.getNewsfeed();
      return posts.sort((a, b) => {
        const aRecency = Number(a.timestamp);
        const bRecency = Number(b.timestamp);
        return bRecency - aRecency;
      });
    },
    enabled: !!actor && !isFetching,
  });
}

export function useCreateNewsfeedPost() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (post: NewsfeedPost) => {
      if (!actor) throw new Error("Actor not available");
      return actor.createNewsfeedPost(post);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["newsfeed"] });
    },
  });
}

// Newsfeed likes and comments
export function useLikePost() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (postId: string) => {
      if (!actor) throw new Error("Actor not available");
      return actor.likePost(postId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["newsfeed"] });
      queryClient.invalidateQueries({ queryKey: ["newsfeedPost"] });
    },
  });
}

export function useUnlikePost() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (postId: string) => {
      if (!actor) throw new Error("Actor not available");
      return actor.unlikePost(postId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["newsfeed"] });
      queryClient.invalidateQueries({ queryKey: ["newsfeedPost"] });
    },
  });
}

export function useHasLikedPost(postId: string) {
  const { actor, isFetching } = useActor();

  return useQuery<boolean>({
    queryKey: ["hasLikedPost", postId],
    queryFn: async () => {
      if (!actor) return false;
      return actor.hasLikedPost(postId);
    },
    enabled: !!actor && !isFetching && !!postId,
  });
}

export function useCommentOnPost() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      postId,
      commentId,
      content,
    }: { postId: string; commentId: string; content: string }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.commentOnPost(postId, commentId, content);
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({
        queryKey: ["postComments", vars.postId],
      });
      queryClient.invalidateQueries({ queryKey: ["newsfeed"] });
    },
  });
}

export function useGetPostComments(postId: string) {
  const { actor, isFetching } = useActor();

  return useQuery<NewsfeedComment[]>({
    queryKey: ["postComments", postId],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getPostComments(postId);
    },
    enabled: !!actor && !isFetching && !!postId,
  });
}

// Stream likes
export function useLikeStream() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (streamId: string) => {
      if (!actor) throw new Error("Actor not available");
      return actor.likeStream(streamId);
    },
    onSuccess: (_, streamId) => {
      queryClient.invalidateQueries({ queryKey: ["liveStream", streamId] });
      queryClient.invalidateQueries({ queryKey: ["streamLikes", streamId] });
      queryClient.invalidateQueries({ queryKey: ["hasLikedStream", streamId] });
    },
  });
}

export function useUnlikeStream() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (streamId: string) => {
      if (!actor) throw new Error("Actor not available");
      return actor.unlikeStream(streamId);
    },
    onSuccess: (_, streamId) => {
      queryClient.invalidateQueries({ queryKey: ["liveStream", streamId] });
      queryClient.invalidateQueries({ queryKey: ["streamLikes", streamId] });
      queryClient.invalidateQueries({ queryKey: ["hasLikedStream", streamId] });
    },
  });
}

export function useGetLiveStreamLikes(streamId: string) {
  const { actor, isFetching } = useActor();

  return useQuery<bigint>({
    queryKey: ["streamLikes", streamId],
    queryFn: async () => {
      if (!actor) return BigInt(0);
      return actor.getLiveStreamLikes(streamId);
    },
    enabled: !!actor && !isFetching && !!streamId,
    refetchInterval: 5000,
  });
}

export function useHasLikedStream(streamId: string) {
  const { actor, isFetching } = useActor();

  return useQuery<boolean>({
    queryKey: ["hasLikedStream", streamId],
    queryFn: async () => {
      if (!actor) return false;
      return actor.hasLikedStream(streamId);
    },
    enabled: !!actor && !isFetching && !!streamId,
  });
}

// ── Friend System Hooks ───────────────────────────────────────────────────────

export function useGetFriendsList() {
  const { actor, isFetching } = useActor();

  return useQuery<FriendInfo[]>({
    queryKey: ["friendsList"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getFriendsList();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetFriendRequests() {
  const { actor, isFetching } = useActor();

  return useQuery<FriendRequest[]>({
    queryKey: ["friendRequests"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getFriendRequests();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetFriendStatus(user: Principal | undefined) {
  const { actor, isFetching } = useActor();

  return useQuery<FriendStatus>({
    queryKey: ["friendStatus", user?.toString()],
    queryFn: async () => {
      if (!actor || !user) return FriendStatus.none;
      return actor.getFriendStatus(user);
    },
    enabled: !!actor && !isFetching && !!user,
  });
}

export function useSendFriendRequest() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (toUser: Principal) => {
      if (!actor) throw new Error("Actor not available");
      return actor.sendFriendRequest(toUser);
    },
    onSuccess: (_, toUser) => {
      queryClient.invalidateQueries({ queryKey: ["friendRequests"] });
      queryClient.invalidateQueries({ queryKey: ["friendsList"] });
      queryClient.invalidateQueries({
        queryKey: ["friendStatus", toUser.toString()],
      });
    },
  });
}

export function useAcceptFriendRequest() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (fromUser: Principal) => {
      if (!actor) throw new Error("Actor not available");
      return actor.acceptFriendRequest(fromUser);
    },
    onSuccess: (_, fromUser) => {
      queryClient.invalidateQueries({ queryKey: ["friendRequests"] });
      queryClient.invalidateQueries({ queryKey: ["friendsList"] });
      queryClient.invalidateQueries({ queryKey: ["currentUserProfile"] });
      queryClient.invalidateQueries({ queryKey: ["userProfile"] });
      queryClient.invalidateQueries({
        queryKey: ["friendStatus", fromUser.toString()],
      });
    },
  });
}

export function useDeclineFriendRequest() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (fromUser: Principal) => {
      if (!actor) throw new Error("Actor not available");
      return actor.declineFriendRequest(fromUser);
    },
    onSuccess: (_, fromUser) => {
      queryClient.invalidateQueries({ queryKey: ["friendRequests"] });
      queryClient.invalidateQueries({
        queryKey: ["friendStatus", fromUser.toString()],
      });
    },
  });
}

export function useRemoveFriend() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (user: Principal) => {
      if (!actor) throw new Error("Actor not available");
      return actor.removeFriend(user);
    },
    onSuccess: (_, user) => {
      queryClient.invalidateQueries({ queryKey: ["friendsList"] });
      queryClient.invalidateQueries({
        queryKey: ["friendStatus", user.toString()],
      });
      queryClient.invalidateQueries({ queryKey: ["currentUserProfile"] });
    },
  });
}

// Subscription System Hooks

export function useSubscribeToCreator() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (creator: Principal) => {
      if (!actor) throw new Error("Actor not available");
      return actor.subscribeToCreator(creator);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["activeSubscriptions"] });
      queryClient.invalidateQueries({ queryKey: ["creatorSubscribers"] });
    },
  });
}

export function useGetActiveSubscriptions() {
  const { actor, isFetching } = useActor();

  return useQuery<Subscription[]>({
    queryKey: ["activeSubscriptions"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getActiveSubscriptions();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetCreatorSubscribers(creator: Principal | undefined) {
  const { actor, isFetching } = useActor();

  return useQuery<Subscription[]>({
    queryKey: ["creatorSubscribers", creator?.toString()],
    queryFn: async () => {
      if (!actor || !creator) return [];
      return actor.getCreatorSubscribers(creator);
    },
    enabled: !!actor && !isFetching && !!creator,
  });
}

// Monetization Hooks

export function useGetEarningsDashboard() {
  const { actor, isFetching } = useActor();

  return useQuery<CreatorEarnings | null>({
    queryKey: ["earningsDashboard"],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getEarningsDashboard();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useUpdateAdOptInStatus() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (adOptIn: boolean) => {
      if (!actor) throw new Error("Actor not available");
      return actor.updateAdOptInStatus(adOptIn);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["currentUserProfile"] });
      queryClient.invalidateQueries({ queryKey: ["earningsDashboard"] });
    },
  });
}

// RTMP Streaming Hooks

export function useGenerateRtmpStreamKey() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (): Promise<string> => {
      if (!actor)
        throw new Error("Not connected — please wait a moment and try again.");
      try {
        const result = await actor.generateRtmpStreamKey();
        if (typeof result !== "string" || !result) {
          throw new Error(
            "Stream key generation returned an unexpected result. Please try again.",
          );
        }
        return result;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes("Unauthorized") || msg.includes("Only users")) {
          throw new Error(
            "Your account isn't fully set up yet. Please save your profile first, then generate a stream key.",
          );
        }
        throw err;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["currentUserProfile"] });
      queryClient.invalidateQueries({ queryKey: ["rtmpStreamKey"] });
    },
  });
}

export function useGetRtmpStreamKey() {
  const { actor, isFetching } = useActor();

  return useQuery<string | null>({
    queryKey: ["rtmpStreamKey"],
    queryFn: async () => {
      if (!actor) return null;
      // Let errors propagate so the UI can show an error state.
      // getRtmpStreamKey returns null/empty when no key exists yet — that is fine.
      const result = await actor.getRtmpStreamKey();
      return result ?? null;
    },
    enabled: !!actor && !isFetching,
    retry: 2,
  });
}

export function useGetRtmpServerUrl() {
  const { actor, isFetching } = useActor();

  return useQuery<string>({
    queryKey: ["rtmpServerUrl"],
    queryFn: async () => {
      if (!actor) return "rtmp://live.rushstream.app/live";
      try {
        const url = await actor.getRtmpServerUrl();
        return url || "rtmp://live.rushstream.app/live";
      } catch {
        return "rtmp://live.rushstream.app/live";
      }
    },
    enabled: !!actor && !isFetching,
  });
}

export function useRegisterRtmpStream() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (stream: LiveStream) => {
      if (!actor) throw new Error("Actor not available");
      return actor.registerRtmpStream(stream);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["liveStreams"] });
      queryClient.invalidateQueries({ queryKey: ["risingStreamers"] });
      queryClient.invalidateQueries({ queryKey: ["recommendedStreams"] });
      queryClient.invalidateQueries({ queryKey: ["4kLiveStreams"] });
      queryClient.invalidateQueries({ queryKey: ["ultraLowLatencyStreams"] });
      queryClient.invalidateQueries({ queryKey: ["rtmpConnectionLogs"] });
      queryClient.invalidateQueries({ queryKey: ["currentUserProfile"] });
    },
  });
}

export function useUpdateRtmpLiveStatus() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      streamId,
      streamKey,
    }: { streamId: string; streamKey: string }) => {
      if (!actor) throw new Error("Actor not available");
      const isLive = await actor.updateRtmpLiveStatus(streamId, streamKey);
      return isLive;
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({
        queryKey: ["liveStream", vars.streamId],
      });
      queryClient.invalidateQueries({ queryKey: ["activeRtmpStreams"] });
      queryClient.invalidateQueries({ queryKey: ["liveStreams"] });
    },
  });
}

export function useGetRtmpConnectionLogs() {
  const { actor, isFetching } = useActor();

  return useQuery<RTMPConnectionLog[]>({
    queryKey: ["rtmpConnectionLogs"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getRtmpConnectionLogs();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useConfirmRtmpLive() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      streamId,
      streamKey,
    }: { streamId: string; streamKey: string }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.confirmRtmpLive(streamId, streamKey);
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({
        queryKey: ["liveStream", vars.streamId],
      });
      queryClient.invalidateQueries({ queryKey: ["liveStreams"] });
    },
  });
}

export function useUpdateStreamUrl() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      streamId,
      newUrl,
    }: { streamId: string; newUrl: string }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.updateStreamUrl(streamId, newUrl);
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({
        queryKey: ["liveStream", vars.streamId],
      });
    },
  });
}

export function useGetActiveRtmpStreams() {
  const { actor, isFetching } = useActor();

  return useQuery<LiveStream[]>({
    queryKey: ["activeRtmpStreams"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getActiveRtmpStreams();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 10000,
  });
}

// Notification Preferences Hooks

export function useUpdateNotificationPreferences() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (preferences: NotificationPreferences) => {
      if (!actor) throw new Error("Actor not available");
      return actor.updateNotificationPreferences(preferences);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["currentUserProfile"] });
    },
  });
}

export function useGetNotificationPreferences() {
  const { actor, isFetching } = useActor();

  return useQuery<NotificationPreferences | null>({
    queryKey: ["notificationPreferences"],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getNotificationPreferences();
    },
    enabled: !!actor && !isFetching,
  });
}

// Language Preference Hooks

export function useUpdateLanguagePreference() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (language: Language) => {
      if (!actor) throw new Error("Actor not available");
      return actor.updateLanguagePreference(language);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["currentUserProfile"] });
    },
  });
}

export function useGetLanguagePreference() {
  const { actor, isFetching } = useActor();

  return useQuery<Language | null>({
    queryKey: ["languagePreference"],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getLanguagePreference();
    },
    enabled: !!actor && !isFetching,
  });
}

// Moderation Hooks

export function useGetContentReports() {
  const { actor, isFetching } = useActor();

  return useQuery<ContentReport[]>({
    queryKey: ["contentReports"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getContentReports();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useUpdateReportStatus() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      reportId,
      status,
      moderatorNotes,
    }: {
      reportId: string;
      status: ReportStatus;
      moderatorNotes: string | null;
    }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.updateReportStatus(reportId, status, moderatorNotes);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contentReports"] });
    },
  });
}

// Co-Streaming Hooks

export function useSendCoStreamInvitation() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (invitation: CoStreamInvitation) => {
      if (!actor) throw new Error("Actor not available");
      return actor.sendCoStreamInvitation(invitation);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["coStreamInvitations"] });
    },
  });
}

export function useAcceptCoStreamInvitation() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (invitationId: string) => {
      if (!actor) throw new Error("Actor not available");
      return actor.acceptCoStreamInvitation(invitationId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["coStreamInvitations"] });
      queryClient.invalidateQueries({ queryKey: ["liveStream"] });
    },
  });
}

export function useDeclineCoStreamInvitation() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (invitationId: string) => {
      if (!actor) throw new Error("Actor not available");
      return actor.declineCoStreamInvitation(invitationId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["coStreamInvitations"] });
    },
  });
}

export function useCancelCoStreamInvitation() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (invitationId: string) => {
      if (!actor) throw new Error("Actor not available");
      return actor.cancelCoStreamInvitation(invitationId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["coStreamInvitations"] });
    },
  });
}

export function useGetCoStreamInvitations() {
  const { actor, isFetching } = useActor();

  return useQuery<CoStreamInvitation[]>({
    queryKey: ["coStreamInvitations"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getCoStreamInvitations();
    },
    enabled: !!actor && !isFetching,
  });
}

// Game Categories and Games Hooks — use seeded version for dropdowns

export function useGetGameCategories() {
  const { actor, isFetching } = useActor();

  return useQuery<GameCategory[]>({
    queryKey: ["gameCategories"],
    queryFn: async () => {
      if (!actor) return [];
      // initializeGameCategories seeds data if empty, then fetch seeded categories
      await actor.initializeGameCategories();
      return actor.getGameCategoriesWithSeed();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetGames() {
  const { actor, isFetching } = useActor();

  return useQuery<Game[]>({
    queryKey: ["games"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getGames();
    },
    enabled: !!actor && !isFetching,
  });
}

// Live Stream Chat — real backend integration

export function useGetStreamChatMessages(streamId: string) {
  const { actor, isFetching } = useActor();

  return useQuery<string[]>({
    queryKey: ["streamChat", streamId],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getChatMessages(streamId);
    },
    enabled: !!actor && !isFetching && !!streamId,
    refetchInterval: 3000,
  });
}

export function useSendChatMessage() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      streamId,
      message,
    }: { streamId: string; message: string }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.sendChatMessage(streamId, message);
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({
        queryKey: ["streamChat", vars.streamId],
      });
    },
  });
}

// Stream Clips Hooks

export function useGetCreatorClips(creatorId: Principal | undefined) {
  const { actor, isFetching } = useActor();

  return useQuery<import("../backend").StreamClip[]>({
    queryKey: ["creatorClips", creatorId?.toString()],
    queryFn: async () => {
      if (!actor || !creatorId) return [];
      return actor.getCreatorClips(creatorId);
    },
    enabled: !!actor && !isFetching && !!creatorId,
  });
}

export function useGetAllClips() {
  const { actor, isFetching } = useActor();

  return useQuery<import("../backend").StreamClip[]>({
    queryKey: ["clips"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllClips();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useShareClip() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (clipId: string) => {
      if (!actor) throw new Error("Actor not available");
      return actor.shareClip(clipId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["clips"] });
    },
  });
}

export function useDeleteClip() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (clipId: string) => {
      if (!actor) throw new Error("Actor not available");
      return actor.deleteClip(clipId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["clips"] });
    },
  });
}

export function useCreateStreamClip() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: {
      streamId: string;
      startTime: bigint;
      endTime: bigint;
      title: string;
      clipUrl: string;
    }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.createStreamClip(
        params.streamId,
        params.startTime,
        params.endTime,
        params.title,
        params.clipUrl,
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["clips"] });
    },
  });
}

// Payout Methods Hooks

export function useGetPayoutMethods() {
  const { actor, isFetching } = useActor();

  return useQuery<PayoutMethod[]>({
    queryKey: ["payoutMethods"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getPayoutMethods();
    },
    enabled: !!actor && !isFetching,
  });
}

// Simulcast Config Hooks

export function useGetSimulcastConfig() {
  const { actor, isFetching } = useActor();

  return useQuery<import("../backend").SimulcastConfig | null>({
    queryKey: ["simulcastConfig"],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getSimulcastConfig();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useSaveSimulcastConfig() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (config: {
      twitchKey: string;
      youtubeKey: string;
      kickKey: string;
      enableTwitch: boolean;
      enableYoutube: boolean;
      enableKick: boolean;
    }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.saveSimulcastConfig(
        config.twitchKey,
        config.youtubeKey,
        config.kickKey,
        config.enableTwitch,
        config.enableYoutube,
        config.enableKick,
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["simulcastConfig"] });
    },
  });
}

// Loyalty Hooks

export function useGetCallerLoyalty() {
  const { actor, isFetching } = useActor();

  return useQuery<UserLoyalty | null>({
    queryKey: ["callerLoyalty"],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getCallerLoyalty();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetLoyaltyProfile(userId: Principal | undefined) {
  const { actor, isFetching } = useActor();

  return useQuery<UserLoyalty | null>({
    queryKey: ["loyaltyProfile", userId?.toString()],
    queryFn: async () => {
      if (!actor || !userId) return null;
      return actor.getLoyaltyProfile(userId);
    },
    enabled: !!actor && !isFetching && !!userId,
  });
}

export function useAddWatchPoints() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (seconds: bigint) => {
      if (!actor) throw new Error("Actor not available");
      return actor.addWatchPoints(seconds);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["callerLoyalty"] });
    },
  });
}

export function useRecordLoyaltyLike() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Actor not available");
      return actor.recordLoyaltyLike();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["callerLoyalty"] });
    },
  });
}

export function useRecordLoyaltyComment() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Actor not available");
      return actor.recordLoyaltyComment();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["callerLoyalty"] });
    },
  });
}

export function useRecordLoyaltyShare() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Actor not available");
      return actor.recordLoyaltyShare();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["callerLoyalty"] });
    },
  });
}

// ── Reactions Hooks ──────────────────────────────────────────────────────────

export function useAddReaction() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      contentId,
      contentType,
      reactionType,
    }: {
      contentId: string;
      contentType: string;
      reactionType: import("../backend").ReactionType;
    }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.addReaction(contentId, contentType, reactionType);
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({
        queryKey: ["reactions", vars.contentId, vars.contentType],
      });
      queryClient.invalidateQueries({
        queryKey: ["myReaction", vars.contentId, vars.contentType],
      });
    },
  });
}

export function useRemoveReaction() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      contentId,
      contentType,
    }: {
      contentId: string;
      contentType: string;
    }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.removeReaction(contentId, contentType);
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({
        queryKey: ["reactions", vars.contentId, vars.contentType],
      });
      queryClient.invalidateQueries({
        queryKey: ["myReaction", vars.contentId, vars.contentType],
      });
    },
  });
}

export function useGetReactions(contentId: string, contentType: string) {
  const { actor, isFetching } = useActor();

  return useQuery<Array<[string, bigint]>>({
    queryKey: ["reactions", contentId, contentType],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getReactions(contentId, contentType);
    },
    enabled: !!actor && !isFetching && !!contentId,
  });
}

export function useGetMyReaction(
  contentId: string,
  contentType: string,
  userId: import("@icp-sdk/core/principal").Principal | undefined,
) {
  const { actor, isFetching } = useActor();

  return useQuery<string | null>({
    queryKey: ["myReaction", contentId, contentType],
    queryFn: async () => {
      if (!actor || !userId) return null;
      return actor.getMyReaction(contentId, contentType, userId);
    },
    enabled: !!actor && !isFetching && !!contentId && !!userId,
  });
}

// ── Share Content Hooks ───────────────────────────────────────────────────────

export function useShareContent() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      contentId,
      contentType,
    }: {
      contentId: string;
      contentType: string;
    }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.shareContent(contentId, contentType);
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({
        queryKey: ["shareCount", vars.contentId, vars.contentType],
      });
    },
  });
}

export function useGetShareCount(contentId: string, contentType: string) {
  const { actor, isFetching } = useActor();

  return useQuery<bigint>({
    queryKey: ["shareCount", contentId, contentType],
    queryFn: async () => {
      if (!actor) return BigInt(0);
      return actor.getShareCount(contentId, contentType);
    },
    enabled: !!actor && !isFetching && !!contentId,
  });
}

// ── Rich Chat Hooks ───────────────────────────────────────────────────────────

export function useGetRichChatMessages(streamId: string) {
  const { actor, isFetching } = useActor();

  return useQuery<import("../backend").RichChatMsg[]>({
    queryKey: ["richChat", streamId],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getRichChatMessages(streamId, BigInt(100));
    },
    enabled: !!actor && !isFetching && !!streamId,
    refetchInterval: 3000,
  });
}

export function useSendRichChatMessage() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      streamId,
      username,
      content,
      badgeTier,
    }: {
      streamId: string;
      username: string;
      content: string;
      badgeTier: string | null;
    }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.sendRichChatMessage(streamId, username, content, badgeTier);
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({
        queryKey: ["richChat", vars.streamId],
      });
      // Also invalidate the old chat for fallback
      queryClient.invalidateQueries({
        queryKey: ["streamChat", vars.streamId],
      });
    },
  });
}

// Watch Party Hooks

export function useGetActiveWatchParties() {
  const { actor, isFetching } = useActor();

  return useQuery<import("../backend").WatchParty[]>({
    queryKey: ["activeWatchParties"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getActiveWatchParties();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 10000,
  });
}

export function useGetWatchParty(partyId: string) {
  const { actor, isFetching } = useActor();

  return useQuery<import("../backend").WatchParty | null>({
    queryKey: ["watchParty", partyId],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getWatchParty(partyId);
    },
    enabled: !!actor && !isFetching && !!partyId,
    refetchInterval: 5000,
  });
}

export function useCreateWatchParty() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      contentId,
      contentType,
      title,
    }: { contentId: string; contentType: string; title: string }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.createWatchParty(contentId, contentType, title);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["activeWatchParties"] });
    },
  });
}

export function useJoinWatchParty() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (partyId: string) => {
      if (!actor) throw new Error("Actor not available");
      return actor.joinWatchParty(partyId);
    },
    onSuccess: (_, partyId) => {
      queryClient.invalidateQueries({ queryKey: ["watchParty", partyId] });
      queryClient.invalidateQueries({ queryKey: ["activeWatchParties"] });
    },
  });
}

export function useLeaveWatchParty() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (partyId: string) => {
      if (!actor) throw new Error("Actor not available");
      return actor.leaveWatchParty(partyId);
    },
    onSuccess: (_, partyId) => {
      queryClient.invalidateQueries({ queryKey: ["watchParty", partyId] });
      queryClient.invalidateQueries({ queryKey: ["activeWatchParties"] });
    },
  });
}

export function useEndWatchParty() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (partyId: string) => {
      if (!actor) throw new Error("Actor not available");
      return actor.endWatchParty(partyId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["activeWatchParties"] });
      queryClient.invalidateQueries({ queryKey: ["watchParty"] });
    },
  });
}

// Watch History Hooks

export function useGetWatchHistory() {
  const { actor, isFetching } = useActor();

  return useQuery<import("../backend").WatchHistoryEntry[]>({
    queryKey: ["watchHistory"],
    queryFn: async () => {
      if (!actor) return [];
      const entries = await actor.getWatchHistory();
      // Most recent first
      return [...entries].sort(
        (a, b) => Number(b.watchedAt) - Number(a.watchedAt),
      );
    },
    enabled: !!actor && !isFetching,
  });
}

export function useAddToWatchHistory() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      videoId,
      title,
      thumbnailUrl,
      videoType,
      objectStorageId,
    }: {
      videoId: string;
      title: string;
      thumbnailUrl: string;
      videoType: import("../backend").VideoType;
      objectStorageId: string | null;
    }) => {
      if (!actor) throw new Error("Actor not available");
      // Pre-convert videoType to the correct Candid variant so the buggy
      // to_candid_variant_n20 serializer in backend.ts receives a pre-converted
      // object and passes it through unchanged.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const normalizedType = toVideoTypeCandid(videoType as unknown) as any;
      // objectStorageId must be [] | [string] (Candid opt) for the backend.
      const candidStorageId: [] | [string] = objectStorageId
        ? [objectStorageId]
        : [];
      return actor.addToWatchHistory(
        videoId,
        title,
        thumbnailUrl,
        normalizedType,
        candidStorageId[0] ?? null,
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["watchHistory"] });
    },
  });
}

export function useClearWatchHistory() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Actor not available");
      return actor.clearWatchHistory();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["watchHistory"] });
    },
  });
}

// Featured Creators & Stream Stats Hooks

export function useGetFeaturedCreators() {
  const { actor, isFetching } = useActor();

  return useQuery<import("../backend").FeaturedCreator[]>({
    queryKey: ["featuredCreators"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getFeaturedCreators();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 30000,
  });
}

export function useGetStreamStats() {
  const { actor, isFetching } = useActor();

  return useQuery<import("../backend").StreamStats>({
    queryKey: ["streamStats"],
    queryFn: async () => {
      if (!actor)
        return {
          totalViewers: BigInt(0),
          allTimePeak: BigInt(0),
          liveNow: BigInt(0),
        };
      return actor.getStreamStats();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 15000,
  });
}

export function useTrackPeakViewers() {
  const { actor } = useActor();

  return useMutation({
    mutationFn: async (count: bigint) => {
      if (!actor) throw new Error("Actor not available");
      return actor.trackPeakViewers(count);
    },
  });
}

// Public Profile Hooks

export function useGetPublicProfile(userId: Principal | undefined) {
  const { actor, isFetching } = useActor();

  return useQuery<import("../backend").PublicProfile | null>({
    queryKey: ["publicProfile", userId?.toString()],
    queryFn: async () => {
      if (!actor || !userId) return null;
      return actor.getPublicProfile(userId);
    },
    enabled: !!actor && !isFetching && !!userId,
  });
}

export function useGetProfileVideos(userId: Principal | undefined) {
  const { actor, isFetching } = useActor();

  return useQuery<Video[]>({
    queryKey: ["profileVideos", userId?.toString()],
    queryFn: async () => {
      if (!actor || !userId) return [];
      return actor.getProfileVideos(userId);
    },
    enabled: !!actor && !isFetching && !!userId,
  });
}

export function useGetProfileClips(userId: Principal | undefined) {
  const { actor, isFetching } = useActor();

  return useQuery<import("../backend").StreamClip[]>({
    queryKey: ["profileClips", userId?.toString()],
    queryFn: async () => {
      if (!actor || !userId) return [];
      return actor.getProfileClips(userId);
    },
    enabled: !!actor && !isFetching && !!userId,
  });
}

// ── Bookmark Hooks — real backend integration ─────────────────────────────────

export function useGetBookmarkedVideoIds() {
  const { actor, isFetching } = useActor();

  return useQuery<string[]>({
    queryKey: ["bookmarkedVideoIds"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getBookmarkedVideoIds();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useIsBookmarked(videoId: string) {
  const { actor, isFetching } = useActor();

  return useQuery<boolean>({
    queryKey: ["isBookmarked", videoId],
    queryFn: async () => {
      if (!actor || !videoId) return false;
      return actor.isBookmarked(videoId);
    },
    enabled: !!actor && !isFetching && !!videoId,
  });
}

export function useAddBookmark() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (videoId: string) => {
      if (!actor) throw new Error("Actor not available");
      return actor.addBookmark(videoId);
    },
    onSuccess: (_, videoId) => {
      queryClient.invalidateQueries({ queryKey: ["bookmarkedVideoIds"] });
      queryClient.invalidateQueries({ queryKey: ["isBookmarked", videoId] });
    },
  });
}

export function useRemoveBookmark() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (videoId: string) => {
      if (!actor) throw new Error("Actor not available");
      return actor.removeBookmark(videoId);
    },
    onSuccess: (_, videoId) => {
      queryClient.invalidateQueries({ queryKey: ["bookmarkedVideoIds"] });
      queryClient.invalidateQueries({ queryKey: ["isBookmarked", videoId] });
    },
  });
}

export function useToggleBookmark() {
  const queryClient = useQueryClient();
  const { actor } = useActor();

  return useMutation({
    mutationFn: async (videoId: string) => {
      if (!actor) throw new Error("Actor not available");
      const isAlreadyBookmarked = await actor.isBookmarked(videoId);
      if (isAlreadyBookmarked) {
        return actor.removeBookmark(videoId);
      }
      return actor.addBookmark(videoId);
    },
    onSuccess: (_, videoId) => {
      queryClient.invalidateQueries({ queryKey: ["bookmarkedVideoIds"] });
      queryClient.invalidateQueries({ queryKey: ["isBookmarked", videoId] });
    },
  });
}

// AI Stream Assistant Hooks

export function useGetStreamAssistantData(streamId: string) {
  const { actor, isFetching } = useActor();

  return useQuery<import("../backend").StreamAssistantData | null>({
    queryKey: ["streamAssistantData", streamId],
    queryFn: async () => {
      if (!actor || !streamId) return null;
      return actor.getStreamAssistantData(streamId);
    },
    enabled: !!actor && !isFetching && !!streamId,
    refetchInterval: 30000,
  });
}

export function useGenerateStreamAssistantData() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (streamId: string) => {
      if (!actor) throw new Error("Actor not available");
      return actor.generateStreamAssistantData(streamId);
    },
    onSuccess: (_, streamId) => {
      queryClient.invalidateQueries({
        queryKey: ["streamAssistantData", streamId],
      });
    },
  });
}

export function useRecordToxicityAlert() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      streamId,
      message,
    }: { streamId: string; message: string }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.recordToxicityAlert(streamId, message);
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({
        queryKey: ["streamAssistantData", vars.streamId],
      });
    },
  });
}

// ── Live Stream State Hooks ───────────────────────────────────────────────────

export function useSetStreamLive() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (streamId: string) => {
      if (!actor) throw new Error("Actor not available");
      return actor.setStreamLive(streamId);
    },
    onSuccess: (_, streamId) => {
      queryClient.invalidateQueries({ queryKey: ["liveStream", streamId] });
      queryClient.invalidateQueries({ queryKey: ["liveStreams"] });
      queryClient.invalidateQueries({ queryKey: ["recommendedStreams"] });
      queryClient.invalidateQueries({ queryKey: ["activeRtmpStreams"] });
    },
  });
}

export function useSetStreamOffline() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (streamId: string) => {
      if (!actor) throw new Error("Actor not available");
      return actor.setStreamOffline(streamId);
    },
    onSuccess: (_, streamId) => {
      queryClient.invalidateQueries({ queryKey: ["liveStream", streamId] });
      queryClient.invalidateQueries({ queryKey: ["liveStreams"] });
      queryClient.invalidateQueries({ queryKey: ["recommendedStreams"] });
      queryClient.invalidateQueries({ queryKey: ["activeRtmpStreams"] });
    },
  });
}

export function useIncrementViewerCount() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (streamId: string) => {
      if (!actor) throw new Error("Actor not available");
      return actor.incrementViewerCount(streamId);
    },
    onSuccess: (_, streamId) => {
      queryClient.invalidateQueries({ queryKey: ["liveStream", streamId] });
    },
  });
}

export function useDecrementViewerCount() {
  const { actor } = useActor();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (streamId: string) => {
      if (!actor) throw new Error("Actor not available");
      return actor.decrementViewerCount(streamId);
    },
    onSuccess: (_, streamId) => {
      queryClient.invalidateQueries({ queryKey: ["liveStream", streamId] });
    },
  });
}

// ── Viewer Engagement Leaderboard ──────────────────────────────────────────

export interface ViewerEngagement {
  username: string;
  score: bigint;
  watchSeconds: bigint;
  streamId: string;
  interactions: bigint;
  viewer: Principal;
}

export function useGetStreamLeaderboard(
  streamId: string,
  options?: { enabled?: boolean },
) {
  const { actor, isFetching } = useActor();
  return useQuery<ViewerEngagement[]>({
    queryKey: ["streamLeaderboard", streamId],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getStreamLeaderboard(streamId) as Promise<
        ViewerEngagement[]
      >;
    },
    refetchInterval: 10000,
    enabled: options?.enabled !== false && !!streamId && !!actor && !isFetching,
  });
}

export function useRecordViewerEngagement() {
  const { actor } = useActor();
  return useMutation({
    mutationFn: async ({
      streamId,
      watchSeconds,
      interactions,
    }: {
      streamId: string;
      watchSeconds: bigint;
      interactions: bigint;
    }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.recordViewerEngagement(streamId, watchSeconds, interactions);
    },
  });
}
// ─── Direct Messages ──────────────────────────────────────────────────────────

export interface ConversationSummary {
  otherUsername: string;
  lastMessage: string;
  otherUser: Principal;
  unreadCount: bigint;
  lastTimestamp: bigint;
}

export interface DirectMessage {
  id: string;
  content: string;
  recipient: Principal;
  isRead: boolean;
  sender: Principal;
  timestamp: bigint;
}

export function useGetInbox() {
  const { actor, isFetching: actorFetching } = useActor();
  return useQuery<ConversationSummary[]>({
    queryKey: ["inbox"],
    queryFn: async () => {
      if (!actor) return [];
      return (
        actor as unknown as { getInbox(): Promise<ConversationSummary[]> }
      ).getInbox();
    },
    enabled: !!actor && !actorFetching,
    refetchInterval: 15_000,
  });
}

export function useGetConversation(withUser: Principal | null) {
  const { actor, isFetching: actorFetching } = useActor();
  return useQuery<DirectMessage[]>({
    queryKey: ["conversation", withUser?.toString()],
    queryFn: async () => {
      if (!actor || !withUser) return [];
      return (
        actor as unknown as {
          getConversationWithUser(u: Principal): Promise<DirectMessage[]>;
        }
      ).getConversationWithUser(withUser);
    },
    enabled: !!actor && !actorFetching && !!withUser,
    refetchInterval: 5_000,
  });
}

export function useSendDirectMessage() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      recipient,
      content,
    }: { recipient: Principal; content: string }) => {
      if (!actor) throw new Error("Actor not available");
      return (
        actor as unknown as {
          sendDirectMessage(
            r: Principal,
            c: string,
          ): Promise<{ Ok: null } | { Err: string }>;
        }
      ).sendDirectMessage(recipient, content);
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({
        queryKey: ["conversation", vars.recipient.toString()],
      });
      queryClient.invalidateQueries({ queryKey: ["inbox"] });
    },
  });
}

export function useMarkConversationRead() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (withUser: Principal) => {
      if (!actor) throw new Error("Actor not available");
      return (
        actor as unknown as {
          markConversationRead(u: Principal): Promise<void>;
        }
      ).markConversationRead(withUser);
    },
    onSuccess: (_, withUser) => {
      queryClient.invalidateQueries({ queryKey: ["inbox"] });
      queryClient.invalidateQueries({ queryKey: ["unreadDMCount"] });
      queryClient.invalidateQueries({
        queryKey: ["conversation", withUser.toString()],
      });
    },
  });
}

export function useGetUnreadDMCount() {
  const { actor, isFetching: actorFetching } = useActor();
  return useQuery<bigint>({
    queryKey: ["unreadDMCount"],
    queryFn: async () => {
      if (!actor) return BigInt(0);
      return (
        actor as unknown as { getUnreadDMCount(): Promise<bigint> }
      ).getUnreadDMCount();
    },
    enabled: !!actor && !actorFetching,
    refetchInterval: 15_000,
  });
}

export function useDeleteConversation() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (withUser: Principal) => {
      if (!actor) throw new Error("Actor not available");
      return (
        actor as unknown as { deleteConversation(u: Principal): Promise<void> }
      ).deleteConversation(withUser);
    },
    onSuccess: (_, withUser) => {
      queryClient.invalidateQueries({ queryKey: ["inbox"] });
      queryClient.invalidateQueries({
        queryKey: ["conversation", withUser.toString()],
      });
      queryClient.invalidateQueries({ queryKey: ["unreadDMCount"] });
    },
  });
}
export function useGetGroupEmotes(groupId: string) {
  const { actor, isFetching: actorFetching } = useActor();
  return useQuery<GroupEmote[]>({
    queryKey: ["groupEmotes", groupId],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getGroupEmotes(groupId);
    },
    enabled: !!groupId && !!actor && !actorFetching,
  });
}

export function useUploadGroupEmote() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      groupId,
      name,
      storageId,
    }: { groupId: string; name: string; storageId: string }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.uploadGroupEmote(groupId, name, storageId);
    },
    onSuccess: (_, { groupId }) => {
      queryClient.invalidateQueries({ queryKey: ["groupEmotes", groupId] });
    },
  });
}

export function useDeleteGroupEmote() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      groupId,
      emoteId,
    }: { groupId: string; emoteId: string }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.deleteGroupEmote(groupId, emoteId);
    },
    onSuccess: (_, { groupId }) => {
      queryClient.invalidateQueries({ queryKey: ["groupEmotes", groupId] });
    },
  });
}

export function useGetGroupBadges(groupId: string) {
  const { actor, isFetching: actorFetching } = useActor();
  return useQuery<GroupBadge[]>({
    queryKey: ["groupBadges", groupId],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getGroupBadges(groupId);
    },
    enabled: !!groupId && !!actor && !actorFetching,
  });
}

export function useUploadGroupBadge() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      groupId,
      name,
      description,
      storageId,
    }: {
      groupId: string;
      name: string;
      description: string;
      storageId: string;
    }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.uploadGroupBadge(groupId, name, description, storageId);
    },
    onSuccess: (_, { groupId }) => {
      queryClient.invalidateQueries({ queryKey: ["groupBadges", groupId] });
    },
  });
}

export function useDeleteGroupBadge() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      groupId,
      badgeId,
    }: { groupId: string; badgeId: string }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.deleteGroupBadge(groupId, badgeId);
    },
    onSuccess: (_, { groupId }) => {
      queryClient.invalidateQueries({ queryKey: ["groupBadges", groupId] });
    },
  });
}

export function useSubmitContactInquiry() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      name,
      email,
      company,
      inquiryType,
      message,
    }: {
      name: string;
      email: string;
      company: string;
      inquiryType: string;
      message: string;
    }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.submitContactInquiry(
        name,
        email,
        company,
        inquiryType,
        message,
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contactInquiries"] });
    },
  });
}

export function useAssignGroupBadge() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      groupId,
      badgeId,
      memberPrincipal,
    }: { groupId: string; badgeId: string; memberPrincipal: Principal }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.assignGroupBadge(groupId, badgeId, memberPrincipal);
    },
    onSuccess: (_, { groupId }) => {
      queryClient.invalidateQueries({ queryKey: ["groupBadges", groupId] });
    },
  });
}

export function useGetMemberBadges(
  groupId: string,
  memberPrincipal: Principal | null,
) {
  const { actor, isFetching: actorFetching } = useActor();
  return useQuery<GroupBadge[]>({
    queryKey: ["memberBadges", groupId, memberPrincipal?.toString()],
    queryFn: async () => {
      if (!actor || !memberPrincipal) return [];
      return actor.getMemberBadges(groupId, memberPrincipal);
    },
    enabled: !!groupId && !!memberPrincipal && !!actor && !actorFetching,
  });
}
