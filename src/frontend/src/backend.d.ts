import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface Video {
    id: string;
    title: string;
    likeCount: bigint;
    thumbnailUrl: string;
    is4K: boolean;
    description: string;
    videoType: VideoType;
    viewCount: bigint;
    commentCount: bigint;
    uploader: Principal;
    hasAds: boolean;
    engagementScore: bigint;
    videoUrl: string;
    uploadTime: Time;
    objectStorageId?: string;
}
export interface NotificationPreferences {
    importantUpdates: boolean;
    liveStreamNotifications: boolean;
    pushNotificationsEnabled: boolean;
    friendRequestNotifications: boolean;
    subscriptionNotifications: boolean;
    notificationFrequency: NotificationFrequency;
    likeNotifications: boolean;
    commentNotifications: boolean;
    newUploadNotifications: boolean;
    quietHoursStart?: bigint;
    quietHoursEnd?: bigint;
}
export interface TransformationOutput {
    status: bigint;
    body: Uint8Array;
    headers: Array<http_header>;
}
export type ReportedContent = {
    __kind__: "stream";
    stream: string;
} | {
    __kind__: "forumPost";
    forumPost: string;
} | {
    __kind__: "video";
    video: string;
} | {
    __kind__: "user";
    user: Principal;
} | {
    __kind__: "comment";
    comment: string;
};
export interface GroupPostV2 {
    id: string;
    likeCount: bigint;
    content: string;
    likedBy: Array<Principal>;
    author: Principal;
    groupId: string;
    timestamp: Time;
    commentCount: bigint;
}
export interface PaymentRecord {
    id: string;
    type: Variant_adRevenue_subscription_viewPayment;
    user: Principal;
    referenceId?: string;
    timestamp: Time;
    amount: bigint;
}
export interface StreamClip {
    id: string;
    clipUrl: string;
    startTime: bigint;
    title: string;
    endTime: bigint;
    createdAt: bigint;
    creatorId: Principal;
    hypeScore: bigint;
    shareCount: bigint;
    streamId: string;
}
export interface Game {
    id: string;
    popularityScore: bigint;
    name: string;
    lastUpdated: Time;
    isNewRelease: boolean;
    category: string;
    isTrending: boolean;
}
export interface CreatorEarnings {
    viewPayments: bigint;
    subscriptionRevenue: bigint;
    adRevenue: bigint;
    payoutHistory: Array<PaymentRecord>;
    totalEarnings: bigint;
}
export interface UserLoyalty {
    userId: Principal;
    tier: LoyaltyTier;
    totalLikes: bigint;
    totalWatchSeconds: bigint;
    totalShares: bigint;
    totalComments: bigint;
    points: bigint;
}
export interface StreamAssistantData {
    toxicityAlerts: bigint;
    burnoutRiskScore: bigint;
    suggestedTitle: string;
    generatedAt: bigint;
    growthBottlenecks: Array<string>;
    peakViewers: bigint;
    streamId: string;
    suggestedTags: Array<string>;
    lowEngagementAlerts: Array<string>;
    pollSuggestions: Array<string>;
    engagementScore: bigint;
}
export interface PayoutMethod {
    id: string;
    type: PayoutType;
    lastUpdated: Time;
    isVerified: boolean;
    details: PayoutDetails;
    addedTime: Time;
}
export interface Subscription {
    id: string;
    startTime: Time;
    creator: Principal;
    isActive: boolean;
    subscriber: Principal;
}
export interface FeaturedCreator {
    principal: Principal;
    username: string;
    isLive: boolean;
    avatarUrl: string;
    followerCount: bigint;
    engagementScore: bigint;
    viewerCount: bigint;
}
export interface FriendRequest {
    fromAvatarUrl: string;
    from: Principal;
    timestamp: bigint;
    fromUsername: string;
}
export interface GameCategory {
    id: string;
    popularityScore: bigint;
    name: string;
    lastUpdated: Time;
    isNewRelease: boolean;
    games: Array<Game>;
    isTrending: boolean;
}
export interface BankAccountDetails {
    routingNumber: string;
    accountHolderName: string;
    bankName: string;
    encryptedToken: string;
    accountNumber: string;
}
export type StripeSessionStatus = {
    __kind__: "completed";
    completed: {
        userPrincipal?: string;
        response: string;
    };
} | {
    __kind__: "failed";
    failed: {
        error: string;
    };
};
export interface StripeConfiguration {
    allowedCountries: Array<string>;
    secretKey: string;
}
export interface GroupBadge {
    id: string;
    assignedTo: Array<Principal>;
    name: string;
    description: string;
    storageId: string;
    groupId: string;
    timestamp: bigint;
    uploadedBy: Principal;
}
export interface ContactInquiry {
    id: bigint;
    submitterName: string;
    inquiryType: string;
    createdAt: bigint;
    email: string;
    company: string;
    message: string;
}
export interface Comment {
    id: string;
    likeCount: bigint;
    content: string;
    author: Principal;
    timestamp: Time;
    replies: Array<string>;
    parentId?: string;
    videoId: string;
}
export interface PayPalDetails {
    email: string;
    encryptedToken: string;
}
export interface GroupGame {
    gameId: string;
    gameSource: GameSource;
    gameCover: string;
    gameName: string;
}
export type UpvoteResult = {
    __kind__: "ok";
    ok: {
        upvoted: boolean;
        upvoteCount: bigint;
    };
} | {
    __kind__: "err";
    err: string;
};
export interface StreamStats {
    totalViewers: bigint;
    allTimePeak: bigint;
    liveNow: bigint;
}
export interface ForumPost {
    id: string;
    title: string;
    content: string;
    upvoteCount: bigint;
    author: Principal;
    timestamp: Time;
    replies: Array<string>;
    category: ForumCategory;
    upvoters: Array<Principal>;
}
export interface http_header {
    value: string;
    name: string;
}
export interface http_request_result {
    status: bigint;
    body: Uint8Array;
    headers: Array<http_header>;
}
export interface RSVP {
    name: string;
    inviteCode: string;
    timestamp: Time;
    attending: boolean;
}
export interface NewsfeedPost {
    id: string;
    likeCount: bigint;
    content: string;
    type: Variant_status_stream_video;
    referenceId?: string;
    author: Principal;
    timestamp: Time;
    commentCount: bigint;
}
export interface PublicProfile {
    bio: string;
    principal: Principal;
    username: string;
    displayName: string;
    totalViewCount: bigint;
    isLive: boolean;
    avatarUrl?: string;
    followerCount: bigint;
    followingCount: bigint;
    isVerifiedCreator: boolean;
    streamCount: bigint;
    isMonetized: boolean;
    subscriberCount: bigint;
    totalVideoCount: bigint;
}
export interface ShoppingItem {
    productName: string;
    currency: string;
    quantity: bigint;
    priceInCents: bigint;
    productDescription: string;
}
export interface ModerationAction {
    id: string;
    duration?: bigint;
    action: ModActionType;
    moderator: Principal;
    timestamp: Time;
    targetUser: Principal;
    reason: string;
}
export interface Notification {
    id: string;
    read: boolean;
    user: Principal;
    message: string;
    timestamp: Time;
}
export interface NewsfeedComment {
    id: string;
    content: string;
    author: Principal;
    timestamp: Time;
    postId: string;
}
export interface GroupPost {
    id: string;
    content: string;
    author: Principal;
    groupId: string;
    timestamp: Time;
}
export interface CoStreamInvitation {
    id: string;
    status: InvitationStatus;
    invitee: Principal;
    inviter: Principal;
    streamId: string;
    timestamp: Time;
}
export interface LiveStream {
    id: string;
    startTime: Time;
    title: string;
    thumbnailUrl: string;
    source: StreamSource;
    coHosts: Array<Principal>;
    is4K: boolean;
    chatMessages: Array<string>;
    isLive: boolean;
    isPromoted: boolean;
    streamer: Principal;
    lastHeartbeat: bigint;
    category: StreamCategory;
    streamUrl: string;
    hasAds: boolean;
    engagementScore: bigint;
    isUltraLowLatency: boolean;
    viewerCount: bigint;
    rtmpUrl: string;
}
export interface UserProfile {
    bio: string;
    languagePreference: Language;
    notificationPreferences: NotificationPreferences;
    username: string;
    displayName: string;
    rtmpStreamKey?: string;
    uploadedVideos: Array<string>;
    earnings: CreatorEarnings;
    adOptIn: boolean;
    accountType?: AccountType;
    avatarUrl?: string;
    isNewStreamer: boolean;
    isVerifiedCreator: boolean;
    streamCount: bigint;
    followers: bigint;
    following: bigint;
    friends: Array<Principal>;
    has4KStreaming: boolean;
    payoutMethods: Array<PayoutMethod>;
}
export interface WatchParty {
    id: string;
    title: string;
    contentId: string;
    participants: Array<Principal>;
    contentType: string;
    createdAt: bigint;
    isLive: boolean;
    hostId: Principal;
}
export type Time = bigint;
export type PayoutDetails = {
    __kind__: "bankAccount";
    bankAccount: BankAccountDetails;
} | {
    __kind__: "cashapp";
    cashapp: CashAppDetails;
} | {
    __kind__: "paypal";
    paypal: PayPalDetails;
};
export interface Group {
    id: string;
    creator: Principal;
    members: Array<Principal>;
    name: string;
    description: string;
    posts: Array<string>;
}
export interface CashAppDetails {
    username: string;
    encryptedToken: string;
}
export interface RichChatMsg {
    id: string;
    content: string;
    username: string;
    badgeTier?: string;
    sender: Principal;
    streamId: string;
    timestamp: bigint;
}
export interface InviteCode {
    created: Time;
    code: string;
    used: boolean;
}
export interface GroupEmote {
    id: string;
    name: string;
    storageId: string;
    groupId: string;
    timestamp: bigint;
    uploadedBy: Principal;
}
export interface FriendInfo {
    principal: Principal;
    username: string;
    displayName: string;
    lastActivity: bigint;
    avatarUrl: string;
}
export interface TransformationInput {
    context: Uint8Array;
    response: http_request_result;
}
export interface GroupV2 {
    id: string;
    creator: Principal;
    bannedMembers: Array<Principal>;
    members: Array<Principal>;
    game?: GroupGame;
    name: string;
    createdAt: Time;
    description: string;
    posts: Array<string>;
    moderators: Array<Principal>;
}
export interface ConversationSummary {
    otherUsername: string;
    lastMessage: string;
    otherUser: Principal;
    unreadCount: bigint;
    lastTimestamp: bigint;
}
export interface ContentReport {
    id: string;
    status: ReportStatus;
    reportedContent: ReportedContent;
    description: string;
    timestamp: Time;
    category: ReportCategory;
    reporter: Principal;
    moderatorNotes?: string;
}
export interface DirectMessage {
    id: string;
    content: string;
    recipient: Principal;
    isRead: boolean;
    sender: Principal;
    timestamp: bigint;
}
export interface ViewerEngagement {
    username: string;
    score: bigint;
    watchSeconds: bigint;
    streamId: string;
    interactions: bigint;
    viewer: Principal;
}
export interface GroupComment {
    id: string;
    content: string;
    author: Principal;
    groupId: string;
    timestamp: Time;
    postId: string;
}
export interface WatchHistoryEntry {
    title: string;
    thumbnailUrl: string;
    watchedAt: bigint;
    videoType: VideoType;
    objectStorageId?: string;
    videoId: string;
}
export interface SimulcastConfig {
    userId: Principal;
    enableYoutube: boolean;
    enableKick: boolean;
    kickKey: string;
    youtubeKey: string;
    enableTwitch: boolean;
    twitchKey: string;
}
export interface RTMPConnectionLog {
    id: bigint;
    startTime: Time;
    status: Variant_active_completed_failed;
    creator: Principal;
    endTime?: Time;
    is4K: boolean;
    errorMessage?: string;
    streamTitle?: string;
    streamId?: string;
    category?: StreamCategory;
    streamKey: string;
    isUltraLowLatency: boolean;
    viewerCount: bigint;
}
export enum AccountType {
    creator = "creator",
    both = "both",
    viewer = "viewer"
}
export enum ForumCategory {
    generalDiscussion = "generalDiscussion",
    issueReport = "issueReport",
    featureSuggestion = "featureSuggestion"
}
export enum FriendStatus {
    none = "none",
    pendingOutgoing = "pendingOutgoing",
    friends = "friends",
    pendingIncoming = "pendingIncoming"
}
export enum GameSource {
    igdb = "igdb",
    rawg = "rawg"
}
export enum InvitationStatus {
    cancelled = "cancelled",
    pending = "pending",
    accepted = "accepted",
    declined = "declined"
}
export enum Language {
    portuguese = "portuguese",
    japanese = "japanese",
    chinese = "chinese",
    spanish = "spanish",
    german = "german",
    french = "french",
    english = "english",
    korean = "korean"
}
export enum LoyaltyTier {
    bronze = "bronze",
    gold = "gold",
    platinum = "platinum",
    silver = "silver"
}
export enum ModActionType {
    ban = "ban",
    warning = "warning",
    contentRemoval = "contentRemoval",
    timeout = "timeout"
}
export enum NotificationFrequency {
    dailyDigest = "dailyDigest",
    instant = "instant",
    weekly = "weekly"
}
export enum PayoutType {
    bankAccount = "bankAccount",
    cashapp = "cashapp",
    paypal = "paypal"
}
export enum ReactionType {
    sad = "sad",
    wow = "wow",
    angry = "angry",
    haha = "haha",
    like = "like",
    love = "love"
}
export enum ReportCategory {
    spam = "spam",
    harassment = "harassment",
    copyright = "copyright",
    inappropriateContent = "inappropriateContent"
}
export enum ReportStatus {
    resolved = "resolved",
    pending = "pending",
    reviewed = "reviewed",
    dismissed = "dismissed"
}
export enum StreamCategory {
    dj = "dj",
    irl = "irl",
    gaming = "gaming",
    justChatting = "justChatting"
}
export enum StreamSource {
    web = "web",
    rtmp = "rtmp"
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export enum Variant_active_completed_failed {
    active = "active",
    completed = "completed",
    failed = "failed"
}
export enum Variant_adRevenue_subscription_viewPayment {
    adRevenue = "adRevenue",
    subscription = "subscription",
    viewPayment = "viewPayment"
}
export enum Variant_status_stream_video {
    status = "status",
    stream = "stream",
    video = "video"
}
export enum VideoType {
    long_ = "long",
    short_ = "short"
}
export interface backendInterface {
    acceptCoStreamInvitation(invitationId: string): Promise<void>;
    acceptFriendRequest(fromUser: Principal): Promise<void>;
    addBookmark(videoId: string): Promise<{
        __kind__: "ok";
        ok: null;
    } | {
        __kind__: "err";
        err: string;
    }>;
    addComment(comment: Comment): Promise<void>;
    addGame(game: Game): Promise<void>;
    addGameCategory(category: GameCategory): Promise<void>;
    addGroupComment(groupId: string, postId: string, content: string): Promise<{
        __kind__: "ok";
        ok: null;
    } | {
        __kind__: "err";
        err: string;
    }>;
    addNotification(notification: Notification): Promise<void>;
    addPaymentRecord(record: PaymentRecord): Promise<void>;
    addPayoutMethod(method: PayoutMethod): Promise<void>;
    addReaction(contentId: string, contentType: string, reactionType: ReactionType): Promise<void>;
    addToWatchHistory(videoId: string, title: string, thumbnailUrl: string, videoType: VideoType, objectStorageId: string | null): Promise<void>;
    addWatchPoints(seconds: bigint): Promise<void>;
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    assignGroupBadge(groupId: string, badgeId: string, memberPrincipal: Principal): Promise<{
        __kind__: "ok";
        ok: null;
    } | {
        __kind__: "err";
        err: string;
    }>;
    banMember(groupId: string, member: Principal): Promise<{
        __kind__: "ok";
        ok: null;
    } | {
        __kind__: "err";
        err: string;
    }>;
    banUser(userToBan: Principal): Promise<void>;
    cancelCoStreamInvitation(invitationId: string): Promise<void>;
    clearWatchHistory(): Promise<void>;
    commentOnPost(postId: string, commentId: string, content: string): Promise<void>;
    confirmRtmpLive(streamId: string, streamKey: string): Promise<boolean>;
    createCheckoutSession(items: Array<ShoppingItem>, successUrl: string, cancelUrl: string): Promise<string>;
    createForumPost(post: ForumPost): Promise<void>;
    createGroup(group: Group): Promise<void>;
    createGroupPost(post: GroupPost): Promise<void>;
    createGroupPostV2(postId: string, groupId: string, content: string): Promise<{
        __kind__: "ok";
        ok: null;
    } | {
        __kind__: "err";
        err: string;
    }>;
    createGroupV2(id: string, name: string, description: string, gameId: string, gameName: string, gameCover: string, gameSource: string): Promise<{
        __kind__: "ok";
        ok: string;
    } | {
        __kind__: "err";
        err: string;
    }>;
    createModerationAction(action: ModerationAction): Promise<void>;
    createNewsfeedPost(post: NewsfeedPost): Promise<void>;
    createStreamClip(streamId: string, startTime: bigint, endTime: bigint, title: string, clipUrl: string): Promise<{
        __kind__: "ok";
        ok: string;
    } | {
        __kind__: "err";
        err: string;
    }>;
    createWatchParty(contentId: string, contentType: string, title: string): Promise<{
        __kind__: "ok";
        ok: string;
    } | {
        __kind__: "err";
        err: string;
    }>;
    declineCoStreamInvitation(invitationId: string): Promise<void>;
    declineFriendRequest(fromUser: Principal): Promise<void>;
    decrementViewerCount(streamId: string): Promise<void>;
    deleteClip(clipId: string): Promise<{
        __kind__: "ok";
        ok: null;
    } | {
        __kind__: "err";
        err: string;
    }>;
    deleteComment(commentId: string): Promise<void>;
    deleteConversation(withUser: Principal): Promise<void>;
    deleteForumPost(postId: string): Promise<void>;
    deleteGame(gameId: string): Promise<void>;
    deleteGameCategory(categoryId: string): Promise<void>;
    deleteGroupBadge(groupId: string, badgeId: string): Promise<{
        __kind__: "ok";
        ok: null;
    } | {
        __kind__: "err";
        err: string;
    }>;
    deleteGroupEmote(groupId: string, emoteId: string): Promise<{
        __kind__: "ok";
        ok: null;
    } | {
        __kind__: "err";
        err: string;
    }>;
    deletePayoutMethod(methodId: string): Promise<void>;
    deleteVideo(videoId: string): Promise<void>;
    demoteModerator(groupId: string, member: Principal): Promise<{
        __kind__: "ok";
        ok: null;
    } | {
        __kind__: "err";
        err: string;
    }>;
    endLiveStream(streamId: string): Promise<void>;
    endWatchParty(partyId: string): Promise<{
        __kind__: "ok";
        ok: null;
    } | {
        __kind__: "err";
        err: string;
    }>;
    followUser(userToFollow: Principal): Promise<void>;
    generateInviteCode(): Promise<string>;
    generateRtmpStreamKey(): Promise<string>;
    generateStreamAssistantData(streamId: string): Promise<StreamAssistantData>;
    get4KLiveStreams(): Promise<Array<LiveStream>>;
    get4KRecommendedStreams(): Promise<Array<LiveStream>>;
    get4KRisingNewStreamers(): Promise<Array<LiveStream>>;
    get4KRtmpStreams(): Promise<Array<LiveStream>>;
    get4KVideos(): Promise<Array<Video>>;
    getActiveRtmpStreams(): Promise<Array<LiveStream>>;
    getActiveSubscriptions(): Promise<Array<Subscription>>;
    getActiveWatchParties(): Promise<Array<WatchParty>>;
    getAllClips(): Promise<Array<StreamClip>>;
    getAllGroupsV2(): Promise<Array<GroupV2>>;
    getAllRSVPs(): Promise<Array<RSVP>>;
    getAllVideos(): Promise<Array<Video>>;
    getBookmarkedVideoIds(): Promise<Array<string>>;
    getCallerLoyalty(): Promise<UserLoyalty | null>;
    getCallerUserProfile(): Promise<UserProfile | null>;
    getCallerUserRole(): Promise<UserRole>;
    getChatMessages(streamId: string): Promise<Array<string>>;
    getClipMods(streamer: Principal): Promise<Array<Principal>>;
    getCoStreamInvitations(): Promise<Array<CoStreamInvitation>>;
    getComments(videoId: string): Promise<Array<Comment>>;
    getContactInquiries(): Promise<Array<ContactInquiry>>;
    getContentReports(): Promise<Array<ContentReport>>;
    getConversationWithUser(withUser: Principal): Promise<Array<DirectMessage>>;
    getCreatorClips(creatorId: Principal): Promise<Array<StreamClip>>;
    getCreatorSubscribers(creator: Principal): Promise<Array<Subscription>>;
    getEarningsDashboard(): Promise<CreatorEarnings | null>;
    getFeaturedCreators(): Promise<Array<FeaturedCreator>>;
    getForumPosts(): Promise<Array<ForumPost>>;
    getForumPostsByCategory(category: ForumCategory): Promise<Array<ForumPost>>;
    getFriendRequests(): Promise<Array<FriendRequest>>;
    getFriendStatus(user: Principal): Promise<FriendStatus>;
    getFriendsList(): Promise<Array<FriendInfo>>;
    getGameCategories(): Promise<Array<GameCategory>>;
    getGameCategoriesWithSeed(): Promise<Array<GameCategory>>;
    getGames(): Promise<Array<Game>>;
    getGroup(groupId: string): Promise<Group | null>;
    getGroupBadges(groupId: string): Promise<Array<GroupBadge>>;
    getGroupComments(postId: string): Promise<Array<GroupComment>>;
    getGroupEmotes(groupId: string): Promise<Array<GroupEmote>>;
    getGroupMembers(groupId: string, offset: bigint, limit: bigint): Promise<Array<Principal>>;
    getGroupPosts(groupId: string): Promise<Array<GroupPost>>;
    getGroupPostsPaginated(groupId: string, offset: bigint, limit: bigint): Promise<Array<GroupPostV2>>;
    getGroupPostsV2(groupId: string): Promise<Array<GroupPostV2>>;
    getGroupV2(groupId: string): Promise<GroupV2 | null>;
    getGroupsByGame(gameId: string): Promise<Array<GroupV2>>;
    getInbox(): Promise<Array<ConversationSummary>>;
    getInviteCodes(): Promise<Array<InviteCode>>;
    getLanguagePreference(): Promise<Language | null>;
    getLiveStream(streamId: string): Promise<LiveStream | null>;
    getLiveStreamLikes(streamId: string): Promise<bigint>;
    getLiveStreamsByCategory(category: StreamCategory): Promise<Array<LiveStream>>;
    getLongVideos(): Promise<Array<Video>>;
    getLoyaltyProfile(userId: Principal): Promise<UserLoyalty | null>;
    getMemberBadges(groupId: string, memberPrincipal: Principal): Promise<Array<GroupBadge>>;
    getModerationActions(): Promise<Array<ModerationAction>>;
    getMyReaction(contentId: string, contentType: string, userId: Principal): Promise<string | null>;
    getMyReports(): Promise<Array<ContentReport>>;
    getNewsfeed(): Promise<Array<NewsfeedPost>>;
    getNewsfeedPost(postId: string): Promise<NewsfeedPost | null>;
    getNotificationPreferences(): Promise<NotificationPreferences | null>;
    getNotifications(): Promise<Array<Notification>>;
    getPaymentRecords(): Promise<Array<PaymentRecord>>;
    getPayoutMethods(): Promise<Array<PayoutMethod>>;
    getPostComments(postId: string): Promise<Array<NewsfeedComment>>;
    getProfileClips(userId: Principal): Promise<Array<StreamClip>>;
    getProfileVideos(userId: Principal): Promise<Array<Video>>;
    getPublicProfile(user: Principal): Promise<PublicProfile | null>;
    getReactions(contentId: string, contentType: string): Promise<Array<[string, bigint]>>;
    getRecommendedStreams(): Promise<Array<LiveStream>>;
    getRecommendedVideos(): Promise<Array<Video>>;
    getRichChatMessageCount(streamId: string): Promise<bigint>;
    getRichChatMessages(streamId: string, limit: bigint): Promise<Array<RichChatMsg>>;
    getRisingNewStreamers(): Promise<Array<LiveStream>>;
    getRtmpConnectionLogs(): Promise<Array<RTMPConnectionLog>>;
    getRtmpServerUrl(): Promise<string>;
    getRtmpStreamKey(): Promise<string | null>;
    getShareCount(contentId: string, contentType: string): Promise<bigint>;
    getShortVideos(): Promise<Array<Video>>;
    getSimulcastConfig(): Promise<SimulcastConfig | null>;
    getStreamAssistantData(streamId: string): Promise<StreamAssistantData | null>;
    getStreamClips(streamId: string): Promise<Array<StreamClip>>;
    getStreamLeaderboard(streamId: string): Promise<Array<ViewerEngagement>>;
    getStreamStats(): Promise<StreamStats>;
    getStripeSessionStatus(sessionId: string): Promise<StripeSessionStatus>;
    getUltraLowLatencyRecommendedStreams(): Promise<Array<LiveStream>>;
    getUltraLowLatencyRtmpStreams(): Promise<Array<LiveStream>>;
    getUltraLowLatencyStreams(): Promise<Array<LiveStream>>;
    getUnreadDMCount(): Promise<bigint>;
    getUserProfile(user: Principal): Promise<UserProfile | null>;
    getVideo(videoId: string): Promise<Video | null>;
    getVideosByType(videoType: VideoType): Promise<Array<Video>>;
    getWatchHistory(): Promise<Array<WatchHistoryEntry>>;
    getWatchParty(partyId: string): Promise<WatchParty | null>;
    hasLikedPost(postId: string): Promise<boolean>;
    hasLikedStream(streamId: string): Promise<boolean>;
    incrementViewerCount(streamId: string): Promise<void>;
    initializeGameCategories(): Promise<void>;
    isBookmarked(videoId: string): Promise<boolean>;
    isCallerAdmin(): Promise<boolean>;
    isStripeConfigured(): Promise<boolean>;
    joinGroup(groupId: string): Promise<void>;
    joinGroupV2(groupId: string): Promise<{
        __kind__: "ok";
        ok: null;
    } | {
        __kind__: "err";
        err: string;
    }>;
    joinWatchParty(partyId: string): Promise<{
        __kind__: "ok";
        ok: null;
    } | {
        __kind__: "err";
        err: string;
    }>;
    kickMember(groupId: string, member: Principal): Promise<{
        __kind__: "ok";
        ok: null;
    } | {
        __kind__: "err";
        err: string;
    }>;
    leaveGroup(groupId: string): Promise<{
        __kind__: "ok";
        ok: null;
    } | {
        __kind__: "err";
        err: string;
    }>;
    leaveWatchParty(partyId: string): Promise<{
        __kind__: "ok";
        ok: null;
    } | {
        __kind__: "err";
        err: string;
    }>;
    likeGroupPost(groupId: string, postId: string): Promise<{
        __kind__: "ok";
        ok: null;
    } | {
        __kind__: "err";
        err: string;
    }>;
    likePost(postId: string): Promise<void>;
    likeStream(streamId: string): Promise<void>;
    likeVideo(videoId: string): Promise<void>;
    markConversationRead(withUser: Principal): Promise<void>;
    markNotificationAsRead(notificationId: string): Promise<void>;
    muteUser(userToMute: Principal): Promise<void>;
    promoteModerator(groupId: string, member: Principal): Promise<{
        __kind__: "ok";
        ok: null;
    } | {
        __kind__: "err";
        err: string;
    }>;
    recordLoyaltyComment(): Promise<void>;
    recordLoyaltyLike(): Promise<void>;
    recordLoyaltyShare(): Promise<void>;
    recordToxicityAlert(streamId: string, message: string): Promise<void>;
    recordViewerEngagement(streamId: string, watchSeconds: bigint, interactions: bigint): Promise<void>;
    registerRtmpStream(stream: LiveStream): Promise<void>;
    removeBookmark(videoId: string): Promise<{
        __kind__: "ok";
        ok: null;
    } | {
        __kind__: "err";
        err: string;
    }>;
    removeFriend(user: Principal): Promise<void>;
    removeReaction(contentId: string, contentType: string): Promise<void>;
    removeUpvoteForumPost(postId: string): Promise<UpvoteResult>;
    reportContent(report: ContentReport): Promise<void>;
    saveCallerUserProfile(profile: UserProfile): Promise<void>;
    saveSimulcastConfig(twitchKey: string, youtubeKey: string, kickKey: string, enableTwitch: boolean, enableYoutube: boolean, enableKick: boolean): Promise<void>;
    searchGroups(q: string): Promise<Array<GroupV2>>;
    sendChatMessage(streamId: string, message: string): Promise<void>;
    sendCoStreamInvitation(invitation: CoStreamInvitation): Promise<void>;
    sendDirectMessage(recipient: Principal, content: string): Promise<{
        __kind__: "ok";
        ok: null;
    } | {
        __kind__: "err";
        err: string;
    }>;
    sendFriendRequest(toUser: Principal): Promise<void>;
    sendRichChatMessage(streamId: string, username: string, content: string, badgeTier: string | null): Promise<{
        __kind__: "ok";
        ok: string;
    } | {
        __kind__: "err";
        err: string;
    } | {
        __kind__: "rateLimited";
        rateLimited: null;
    }>;
    setStreamLive(streamId: string): Promise<void>;
    setStreamOffline(streamId: string): Promise<void>;
    setStripeConfiguration(config: StripeConfiguration): Promise<void>;
    setUserVerificationStatus(user: Principal, isVerified: boolean): Promise<void>;
    shareClip(clipId: string): Promise<{
        __kind__: "ok";
        ok: null;
    } | {
        __kind__: "err";
        err: string;
    }>;
    shareContent(contentId: string, contentType: string): Promise<bigint>;
    startLiveStream(stream: LiveStream): Promise<void>;
    submitContactInquiry(name: string, email: string, company: string, inquiryType: string, message: string): Promise<bigint>;
    submitRSVP(name: string, attending: boolean, inviteCode: string): Promise<void>;
    subscribeToCreator(creator: Principal): Promise<void>;
    trackPeakViewers(count: bigint): Promise<void>;
    transform(input: TransformationInput): Promise<TransformationOutput>;
    unbanUser(userToUnban: Principal): Promise<void>;
    unfollowUser(userToUnfollow: Principal): Promise<void>;
    unlikePost(postId: string): Promise<void>;
    unlikeStream(streamId: string): Promise<void>;
    unlikeVideo(videoId: string): Promise<void>;
    unmuteUser(userToUnmute: Principal): Promise<void>;
    updateAdOptInStatus(adOptIn: boolean): Promise<void>;
    updateClipMods(approvedMods: Array<Principal>): Promise<{
        __kind__: "ok";
        ok: null;
    } | {
        __kind__: "err";
        err: string;
    }>;
    updateGame(game: Game): Promise<void>;
    updateGameCategory(category: GameCategory): Promise<void>;
    updateGroup(groupId: string, name: string, description: string): Promise<{
        __kind__: "ok";
        ok: null;
    } | {
        __kind__: "err";
        err: string;
    }>;
    updateLanguagePreference(language: Language): Promise<void>;
    updateNotificationPreferences(preferences: NotificationPreferences): Promise<void>;
    updatePayoutMethod(methodId: string, method: PayoutMethod): Promise<void>;
    updateReportStatus(reportId: string, status: ReportStatus, moderatorNotes: string | null): Promise<void>;
    updateRtmpLiveStatus(streamId: string, streamKey: string): Promise<boolean>;
    updateStreamUrl(streamId: string, newUrl: string): Promise<boolean>;
    updateVideo(videoId: string, video: Video): Promise<void>;
    uploadGroupBadge(groupId: string, name: string, description: string, storageId: string): Promise<{
        __kind__: "ok";
        ok: GroupBadge;
    } | {
        __kind__: "err";
        err: string;
    }>;
    uploadGroupEmote(groupId: string, name: string, storageId: string): Promise<{
        __kind__: "ok";
        ok: GroupEmote;
    } | {
        __kind__: "err";
        err: string;
    }>;
    uploadVideo(video: Video): Promise<void>;
    upvoteForumPost(postId: string): Promise<UpvoteResult>;
}
