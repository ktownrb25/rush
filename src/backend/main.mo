import AccessControl "mo:caffeineai-authorization/access-control";
import MixinAuthorization "mo:caffeineai-authorization/MixinAuthorization";
import MixinObjectStorage "mo:caffeineai-object-storage/Mixin";
import Stripe "mo:caffeineai-stripe/stripe";
import OutCall "mo:caffeineai-http-outcalls/outcall";
import InviteLinksModule "mo:caffeineai-invite-links/invite-links-module";
import WatchHistoryTypes "types/watch-history-stats-creators";
import WatchHistoryMixin "mixins/watch-history-stats-creators-api";
import BookmarkTypes "types/bookmarks";
import BookmarksMixin "mixins/bookmarks-api";
import FriendTypes "types/friends";
import FriendsMixin "mixins/friends-api";
import GroupTypes "types/groups";
import GroupsMixin "mixins/groups-api";
import List "mo:core/List";




import Map "mo:core/Map";
import Set "mo:core/Set";
import Array "mo:core/Array";
import Text "mo:core/Text";
import Principal "mo:core/Principal";
import Nat "mo:core/Nat";
import Int "mo:core/Int";
import Time "mo:core/Time";
import Random "mo:core/Random";
import Runtime "mo:core/Runtime";
import Nat8 "mo:core/Nat8";
import Blob "mo:core/Blob";
import ForumTypes "types/forum";
import ForumMixin "mixins/forum-api";
import MessagingTypes "types/messaging";
import MessagingMixin "mixins/messaging-api";
import EngagementTypes "types/engagement";
import EngagementMixin "mixins/engagement-api";











actor Rush {
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);
  include MixinObjectStorage();

  // ── State ──────────────────────────────────────────────────────────────────

  var userProfiles = Map.empty<Principal, UserProfile>();
  var videos = Map.empty<Text, Video>();
  var liveStreams = Map.empty<Text, LiveStream>();
  var comments = Map.empty<Text, Comment>();
  var forumPosts : ForumTypes.ForumPostStore = Map.empty<Text, ForumTypes.ForumPost>();
  var notifications = Map.empty<Principal, [Notification]>();
  var likes = Map.empty<Text, [Principal]>();
  var followers = Map.empty<Principal, [Principal]>();
  var following = Map.empty<Principal, [Principal]>();
  var groups = Map.empty<Text, Group>();
  var groupPosts = Map.empty<Text, GroupPost>();
  // ── Groups V2 state (enhanced — moderators, bans, game, engagement) ────────
  var groupsV2      : GroupTypes.GroupV2Store      = Map.empty<Text, GroupTypes.GroupV2>();
  var groupPostsV2  : GroupTypes.GroupPostV2Store  = Map.empty<Text, GroupTypes.GroupPostV2>();
  var groupComments : GroupTypes.GroupCommentStore = Map.empty<Text, GroupTypes.GroupComment>();
  var newsfeed = Map.empty<Text, NewsfeedPost>();
  // Friends domain state — FriendRequestStore maps recipient → [FriendRequest],
  // newFriendStore maps user → [confirmed friend Principals]
  var friendRequestStore : FriendTypes.FriendRequestStore = Map.empty<Principal, List.List<FriendTypes.FriendRequest>>();
  var newFriendStore : FriendTypes.FriendStore = Map.empty<Principal, List.List<Principal>>();
  var subscriptions = Map.empty<Text, Subscription>();
  var paymentRecords = Map.empty<Text, PaymentRecord>();
  var rtmpConnectionLogs = Map.empty<Nat, RTMPConnectionLog>();
  var nextRtmpLogId : Nat = 0;
  var contentReports = Map.empty<Text, ContentReport>();
  var moderationActions = Map.empty<Text, ModerationAction>();
  var mutedUsers = Map.empty<Principal, [Principal]>();
  var bannedUsers = Map.empty<Principal, Bool>();
  var coStreamInvitations = Map.empty<Text, CoStreamInvitation>();
  var gameCategories = Map.empty<Text, GameCategory>();
  var games = Map.empty<Text, Game>();
  var gameCategoriesInitialized : Bool = false;
  var streamLikes = Map.empty<Text, [Principal]>();
  var newsfeedComments = Map.empty<Text, NewsfeedComment>();
  var stripeConfig : ?Stripe.StripeConfiguration = null;
  let inviteState = InviteLinksModule.initState();

  // ── New Feature State ──────────────────────────────────────────────────────
  var streamClips = Map.empty<Text, StreamClip>();
  var clipModerators = Map.empty<Principal, [Principal]>();
  var userLoyalty = Map.empty<Principal, UserLoyalty>();
  var watchParties = Map.empty<Text, WatchParty>();
  var simulcastConfigs = Map.empty<Principal, SimulcastConfig>();
  var streamAssistantData = Map.empty<Text, StreamAssistantData>();
  var toxicityAlerts = Map.empty<Text, [Text]>();

  // ── Watch History / Stats / Featured Creators State ────────────────────────
  var userWatchHistory = Map.empty<Principal, [WatchHistoryTypes.WatchHistoryEntry]>();
  let allTimePeakViewers = { var value : Nat = 0 };

  // ── Bookmarks State ────────────────────────────────────────────────────────
  var bookmarkStore : BookmarkTypes.BookmarkStore = Map.empty<Principal, Set.Set<Text>>();

  // ── Reactions / Rich Chat / Share State ──────────────────────────────────
  type ReactionType = { #like; #love; #haha; #wow; #sad; #angry };
  var reactions : Map.Map<Text, Map.Map<Principal, ReactionType>> = Map.empty<Text, Map.Map<Principal, ReactionType>>();
  type RichChatMsg = { id: Text; streamId: Text; sender: Principal; username: Text; content: Text; timestamp: Int; badgeTier: ?Text };
  var richChatMessages : Map.Map<Text, List.List<RichChatMsg>> = Map.empty<Text, List.List<RichChatMsg>>();
  var chatRateLimit : Map.Map<Principal, (Int, Nat)> = Map.empty<Principal, (Int, Nat)>();
  var shareCounts : Map.Map<Text, Nat> = Map.empty<Text, Nat>();

  // ── Contact Inquiry State ─────────────────────────────────────────────────
  type ContactInquiry = {
    id          : Nat;
    submitterName : Text;
    email       : Text;
    company     : Text;
    inquiryType : Text;
    message     : Text;
    createdAt   : Int;
  };
  var contactInquiries : Map.Map<Nat, ContactInquiry> = Map.empty<Nat, ContactInquiry>();
  var nextContactInquiryId : Nat = 0;

  // ── Accessor closures injected into WatchHistoryMixin ─────────────────────
  private func getLiveNowCount() : Nat {
    liveStreams.values().filter(func(s : LiveStream) : Bool { s.isLive }).size();
  };

  private func getTotalViewers() : Nat {
    liveStreams.values().foldLeft(
      0,
      func(acc : Nat, s : LiveStream) : Nat { if (s.isLive) { acc + s.viewerCount } else { acc } }
    );
  };

  // Returns (username, avatarUrl, followerCount, engagementScore, isLive, viewerCount)
  private func getCreatorInfo(p : Principal) : ?(Text, ?Text, Nat, Nat, Bool, Nat) {
    switch (userProfiles.get(p)) {
      case null { null };
      case (?profile) {
        let followerCount = switch (followers.get(p)) {
          case null { 0 };
          case (?f) { f.size() };
        };
        // Engagement = likes received on videos + comments received on videos + loyalty watch points
        let videoLikes = videos.values().foldLeft(
          0,
          func(acc : Nat, v : Video) : Nat { if (v.uploader == p) { acc + v.likeCount } else { acc } }
        );
        let videoComments = videos.values().foldLeft(
          0,
          func(acc : Nat, v : Video) : Nat { if (v.uploader == p) { acc + v.commentCount } else { acc } }
        );
        let watchPoints = switch (userLoyalty.get(p)) {
          case null { 0 };
          case (?loyalty) { loyalty.totalWatchSeconds / 60 };
        };
        let engagementScore = videoLikes + videoComments + watchPoints;
        // Find active live stream for this creator
        let liveStream = liveStreams.values().find(func(s : LiveStream) : Bool {
          s.streamer == p and s.isLive
        });
        let (isLive, viewerCount) = switch (liveStream) {
          case null { (false, 0) };
          case (?s) { (true, s.viewerCount) };
        };
        ?(profile.username, profile.avatarUrl, followerCount, engagementScore, isLive, viewerCount);
      };
    };
  };

  private func getAllCreatorPrincipals() : [Principal] {
    userProfiles.keys().toArray();
  };

  include WatchHistoryMixin(
    userWatchHistory,
    allTimePeakViewers,
    getLiveNowCount,
    getTotalViewers,
    getCreatorInfo,
    getAllCreatorPrincipals,
    accessControlState
  );

  include BookmarksMixin(bookmarkStore, accessControlState);

  // ── Friends profile lookup closure ────────────────────────────────────────
  // Resolves a Principal to (username, avatarUrl, displayName, lastActivity).
  // lastActivity is approximated by profile creation data (no dedicated field).
  private func friendProfileLookup(p : Principal) : ?(Text, Text, Text, Int) {
    switch (userProfiles.get(p)) {
      case null { null };
      case (?profile) {
        let avatarUrl = switch (profile.avatarUrl) {
          case null { "" };
          case (?url) { url };
        };
        // Use 0 as lastActivity default — no dedicated timestamp in UserProfile
        ?(profile.username, avatarUrl, profile.displayName, 0);
      };
    };
  };

  include FriendsMixin(friendRequestStore, newFriendStore, accessControlState, friendProfileLookup);

  include GroupsMixin(groupsV2, groupPostsV2, groupComments, accessControlState);

  include ForumMixin(forumPosts, accessControlState);

  // ── Messaging state ────────────────────────────────────────────────────────
  var dmStore : MessagingTypes.DirectMessageStore = Map.empty<Text, List.List<MessagingTypes.DirectMessage>>();

  // ── Engagement state ───────────────────────────────────────────────────────
  var viewerEngagementStore : EngagementTypes.ViewerEngagementStore = Map.empty<Text, Map.Map<Principal, EngagementTypes.ViewerEngagement>>();
  var groupEmoteStore       : EngagementTypes.GroupEmoteStore       = Map.empty<Text, List.List<EngagementTypes.GroupEmote>>();
  var groupBadgeStore       : EngagementTypes.GroupBadgeStore       = Map.empty<Text, List.List<EngagementTypes.GroupBadge>>();

  // ── Messaging profile lookup closure ──────────────────────────────────────
  private func messagingProfileLookup(p : Principal) : Text {
    switch (userProfiles.get(p)) {
      case null    { "" };
      case (?prof) { prof.username };
    };
  };

  include MessagingMixin(dmStore, messagingProfileLookup, accessControlState);

  include EngagementMixin(viewerEngagementStore, groupEmoteStore, groupBadgeStore, accessControlState);

  // ── Types ──────────────────────────────────────────────────────────────────

  public type NotificationPreferences = {
    pushNotificationsEnabled : Bool;
    liveStreamNotifications : Bool;
    newUploadNotifications : Bool;
    commentNotifications : Bool;
    likeNotifications : Bool;
    friendRequestNotifications : Bool;
    subscriptionNotifications : Bool;
    importantUpdates : Bool;
    notificationFrequency : NotificationFrequency;
    quietHoursStart : ?Nat;
    quietHoursEnd : ?Nat;
  };

  public type NotificationFrequency = {
    #instant;
    #dailyDigest;
    #weekly;
  };

  public type Language = {
    #english;
    #spanish;
    #french;
    #german;
    #portuguese;
    #japanese;
    #korean;
    #chinese;
  };

  public type VideoType = {
    #short;
    #long;
  };

  public type Video = {
    id : Text;
    title : Text;
    description : Text;
    uploader : Principal;
    uploadTime : Time.Time;
    viewCount : Nat;
    likeCount : Nat;
    commentCount : Nat;
    videoType : VideoType;
    videoUrl : Text;
    thumbnailUrl : Text;
    engagementScore : Nat;
    is4K : Bool;
    hasAds : Bool;
    // objectStorageId holds the blob hash returned by the object-storage
    // extension after the client uploads the video bytes. When present,
    // the frontend uses it to construct the playback URL via the storage
    // gateway instead of relying on the raw videoUrl text field.
    objectStorageId : ?Text;
  };

  public type StreamCategory = {
    #gaming;
    #irl;
    #dj;
    #justChatting;
  };

  public type LiveStream = {
    id : Text;
    title : Text;
    category : StreamCategory;
    streamer : Principal;
    startTime : Time.Time;
    viewerCount : Nat;
    isLive : Bool;
    thumbnailUrl : Text;
    chatMessages : [Text];
    engagementScore : Nat;
    isPromoted : Bool;
    is4K : Bool;
    isUltraLowLatency : Bool;
    hasAds : Bool;
    source : StreamSource;
    coHosts : [Principal];
    // streamUrl is the HLS/DASH playback URL viewers use to watch the stream.
    // rtmpUrl is the ingest URL the broadcaster pushes to (OBS/Streamlabs).
    streamUrl : Text;
    rtmpUrl : Text;
    // lastHeartbeat tracks when updateRtmpLiveStatus was last called (nanoseconds).
    lastHeartbeat : Int;
  };

  public type StreamSource = {
    #web;
    #rtmp;
  };

  public type Comment = {
    id : Text;
    videoId : Text;
    author : Principal;
    content : Text;
    timestamp : Time.Time;
    replies : [Text];
    parentId : ?Text;
    likeCount : Nat;
  };

  public type Notification = {
    id : Text;
    user : Principal;
    message : Text;
    timestamp : Time.Time;
    read : Bool;
  };

  public type Group = {
    id : Text;
    name : Text;
    description : Text;
    creator : Principal;
    members : [Principal];
    posts : [Text];
  };

  public type GroupPost = {
    id : Text;
    groupId : Text;
    author : Principal;
    content : Text;
    timestamp : Time.Time;
  };

  public type NewsfeedPost = {
    id : Text;
    author : Principal;
    content : Text;
    timestamp : Time.Time;
    type_ : {
      #video;
      #stream;
      #status;
    };
    referenceId : ?Text;
    likeCount : Nat;
    commentCount : Nat;
  };

  public type NewsfeedComment = {
    id : Text;
    postId : Text;
    author : Principal;
    content : Text;
    timestamp : Time.Time;
  };

  public type Subscription = {
    id : Text;
    subscriber : Principal;
    creator : Principal;
    startTime : Time.Time;
    isActive : Bool;
  };

  public type PaymentRecord = {
    id : Text;
    user : Principal;
    amount : Nat;
    timestamp : Time.Time;
    type_ : {
      #subscription;
      #adRevenue;
      #viewPayment;
    };
    referenceId : ?Text;
  };

  public type CreatorEarnings = {
    subscriptionRevenue : Nat;
    adRevenue : Nat;
    viewPayments : Nat;
    totalEarnings : Nat;
    payoutHistory : [PaymentRecord];
  };

  public type RTMPConnectionLog = {
    id : Nat;
    creator : Principal;
    streamKey : Text;
    startTime : Time.Time;
    endTime : ?Time.Time;
    status : {
      #active;
      #completed;
      #failed;
    };
    streamId : ?Text;
    streamTitle : ?Text;
    category : ?StreamCategory;
    is4K : Bool;
    isUltraLowLatency : Bool;
    viewerCount : Nat;
    errorMessage : ?Text;
  };

  public type ContentReport = {
    id : Text;
    reporter : Principal;
    reportedContent : ReportedContent;
    category : ReportCategory;
    description : Text;
    timestamp : Time.Time;
    status : ReportStatus;
    moderatorNotes : ?Text;
  };

  public type ReportedContent = {
    #video : Text;
    #comment : Text;
    #stream : Text;
    #user : Principal;
    #forumPost : Text;
  };

  public type ReportCategory = {
    #harassment;
    #spam;
    #inappropriateContent;
    #copyright;
  };

  public type ReportStatus = {
    #pending;
    #reviewed;
    #resolved;
    #dismissed;
  };

  public type ModerationAction = {
    id : Text;
    moderator : Principal;
    targetUser : Principal;
    action : ModActionType;
    reason : Text;
    timestamp : Time.Time;
    duration : ?Nat;
  };

  public type ModActionType = {
    #warning;
    #timeout;
    #ban;
    #contentRemoval;
  };

  public type PayoutMethod = {
    id : Text;
    type_ : PayoutType;
    details : PayoutDetails;
    isVerified : Bool;
    addedTime : Time.Time;
    lastUpdated : Time.Time;
  };

  public type PayoutType = {
    #paypal;
    #cashapp;
    #bankAccount;
  };

  public type PayoutDetails = {
    #paypal : PayPalDetails;
    #cashapp : CashAppDetails;
    #bankAccount : BankAccountDetails;
  };

  public type PayPalDetails = {
    email : Text;
    encryptedToken : Text;
  };

  public type CashAppDetails = {
    username : Text;
    encryptedToken : Text;
  };

  public type BankAccountDetails = {
    accountNumber : Text;
    routingNumber : Text;
    bankName : Text;
    accountHolderName : Text;
    encryptedToken : Text;
  };

  public type GameCategory = {
    id : Text;
    name : Text;
    games : [Game];
    isTrending : Bool;
    isNewRelease : Bool;
    popularityScore : Nat;
    lastUpdated : Time.Time;
  };

  public type Game = {
    id : Text;
    name : Text;
    category : Text;
    isTrending : Bool;
    isNewRelease : Bool;
    popularityScore : Nat;
    lastUpdated : Time.Time;
  };

  public type CoStreamInvitation = {
    id : Text;
    inviter : Principal;
    invitee : Principal;
    streamId : Text;
    status : InvitationStatus;
    timestamp : Time.Time;
  };

  public type InvitationStatus = {
    #pending;
    #accepted;
    #declined;
    #cancelled;
  };

  public type AccountType = { #creator; #viewer; #both };

  public type UserProfile = {
    username : Text;
    displayName : Text;
    avatarUrl : ?Text;
    bio : Text;
    uploadedVideos : [Text];
    followers : Nat;
    following : Nat;
    friends : [Principal];
    isNewStreamer : Bool;
    streamCount : Nat;
    has4KStreaming : Bool;
    isVerifiedCreator : Bool;
    adOptIn : Bool;
    earnings : CreatorEarnings;
    rtmpStreamKey : ?Text;
    notificationPreferences : NotificationPreferences;
    languagePreference : Language;
    payoutMethods : [PayoutMethod];
    accountType : ?AccountType;
  };

  // ── New Feature Types ──────────────────────────────────────────────────────

  // ── Public / Enriched Profile ─────────────────────────────────────────────

  public type PublicProfile = {
    principal : Principal;
    username : Text;
    displayName : Text;
    avatarUrl : ?Text;
    bio : Text;
    followerCount : Nat;
    followingCount : Nat;
    subscriberCount : Nat;
    totalVideoCount : Nat;
    totalViewCount : Nat;
    isLive : Bool;
    isVerifiedCreator : Bool;
    isMonetized : Bool;
    streamCount : Nat;
  };

  public type StreamClip = {
    id : Text;
    streamId : Text;
    startTime : Int;
    endTime : Int;
    title : Text;
    hypeScore : Nat;
    clipUrl : Text;
    creatorId : Principal;
    shareCount : Nat;
    createdAt : Int;
  };

  public type LoyaltyTier = {
    #bronze;
    #silver;
    #gold;
    #platinum;
  };

  public type UserLoyalty = {
    userId : Principal;
    points : Nat;
    tier : LoyaltyTier;
    totalWatchSeconds : Nat;
    totalLikes : Nat;
    totalComments : Nat;
    totalShares : Nat;
  };

  public type WatchParty = {
    id : Text;
    hostId : Principal;
    contentId : Text;
    contentType : Text;
    title : Text;
    isLive : Bool;
    participants : [Principal];
    createdAt : Int;
  };

  public type SimulcastConfig = {
    userId : Principal;
    twitchKey : Text;
    youtubeKey : Text;
    kickKey : Text;
    enableTwitch : Bool;
    enableYoutube : Bool;
    enableKick : Bool;
  };

  public type StreamAssistantData = {
    streamId : Text;
    suggestedTitle : Text;
    suggestedTags : [Text];
    engagementScore : Nat;
    peakViewers : Nat;
    lowEngagementAlerts : [Text];
    pollSuggestions : [Text];
    toxicityAlerts : Nat;
    burnoutRiskScore : Nat;
    growthBottlenecks : [Text];
    generatedAt : Int;
  };

  // ── User Profiles ──────────────────────────────────────────────────────────

  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can access profiles");
    };
    userProfiles.get(caller);
  };

  public query func getUserProfile(user : Principal) : async ?UserProfile {
    userProfiles.get(user);
  };

  // Returns an enriched read-only profile with computed social counts.
  public query func getPublicProfile(user : Principal) : async ?PublicProfile {
    switch (userProfiles.get(user)) {
      case null { null };
      case (?profile) {
        let followerCount = switch (followers.get(user)) {
          case null { 0 };
          case (?f) { f.size() };
        };
        let followingCount = switch (following.get(user)) {
          case null { 0 };
          case (?f) { f.size() };
        };
        let subscriberCount = subscriptions.values()
          .filter(func(s : Subscription) : Bool { s.creator == user and s.isActive })
          .size();
        let totalVideoCount = videos.values()
          .filter(func(v : Video) : Bool { v.uploader == user })
          .size();
        let totalViewCount = videos.values().foldLeft(
          0,
          func(acc : Nat, v : Video) : Nat {
            if (v.uploader == user) { acc + v.viewCount } else { acc }
          }
        );
        let isLive = liveStreams.values().any(
          func(s : LiveStream) : Bool { s.streamer == user and s.isLive }
        );
        ?{
          principal = user;
          username = profile.username;
          displayName = profile.displayName;
          avatarUrl = profile.avatarUrl;
          bio = profile.bio;
          followerCount;
          followingCount;
          subscriberCount;
          totalVideoCount;
          totalViewCount;
          isLive;
          isVerifiedCreator = profile.isVerifiedCreator;
          isMonetized = profile.adOptIn;
          streamCount = profile.streamCount;
        };
      };
    };
  };

  // Returns all videos uploaded by a given user, newest first.
  public query func getProfileVideos(userId : Principal) : async [Video] {
    let userVids = videos.values()
      .filter(func(v : Video) : Bool { v.uploader == userId })
      .toArray();
    userVids.sort(func(a, b) {
      if (a.uploadTime > b.uploadTime) { #less }
      else if (a.uploadTime < b.uploadTime) { #greater }
      else { #equal }
    });
  };

  // Returns all clips/highlights created by a given user, highest hype first.
  public query func getProfileClips(userId : Principal) : async [StreamClip] {
    let userClips = streamClips.values()
      .filter(func(c : StreamClip) : Bool { c.creatorId == userId })
      .toArray();
    userClips.sort(func(a, b) {
      if (a.hypeScore > b.hypeScore) { #less }
      else if (a.hypeScore < b.hypeScore) { #greater }
      else { #equal }
    });
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save profiles");
    };
    userProfiles.add(caller, profile);
  };

  // ── Videos ─────────────────────────────────────────────────────────────────

  public shared ({ caller }) func uploadVideo(video : Video) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can upload videos");
    };
    if (video.uploader != caller) {
      Runtime.trap("Unauthorized: Video uploader must match authenticated user");
    };
    switch (bannedUsers.get(caller)) {
      case (?true) { Runtime.trap("Unauthorized: User is banned from uploading content") };
      case _ {};
    };
    if (video.hasAds) {
      switch (userProfiles.get(caller)) {
        case null { Runtime.trap("User profile not found") };
        case (?profile) {
          if (not profile.isVerifiedCreator) { Runtime.trap("Unauthorized: Only verified creators can enable ads") };
          if (not profile.adOptIn) { Runtime.trap("Unauthorized: Creator must opt-in to ads before enabling them") };
        };
      };
    };
    switch (video.objectStorageId) {
      case null {
        if (video.videoUrl == "") {
          Debug.print("[uploadVideo] Warning: objectStorageId is null and videoUrl is empty for video " # video.id);
        };
      };
      case _ {};
    };
    videos.add(video.id, video);
  };

  public shared ({ caller }) func updateVideo(videoId : Text, video : Video) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can update videos");
    };
    switch (videos.get(videoId)) {
      case null { Runtime.trap("Video not found") };
      case (?existing) {
        if (existing.uploader != caller and not AccessControl.isAdmin(accessControlState, caller)) {
          Runtime.trap("Unauthorized: Can only update your own videos or be an admin");
        };
        if (video.uploader != existing.uploader) {
          Runtime.trap("Unauthorized: Cannot change video uploader");
        };
        if (video.hasAds and not existing.hasAds and caller == existing.uploader) {
          switch (userProfiles.get(existing.uploader)) {
            case null { Runtime.trap("User profile not found") };
            case (?profile) {
              if (not profile.isVerifiedCreator) { Runtime.trap("Unauthorized: Only verified creators can enable ads") };
              if (not profile.adOptIn) { Runtime.trap("Unauthorized: Creator must opt-in to ads before enabling them") };
            };
          };
        };
        videos.add(videoId, video);
      };
    };
  };

  public shared ({ caller }) func deleteVideo(videoId : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can delete videos");
    };
    switch (videos.get(videoId)) {
      case null { Runtime.trap("Video not found") };
      case (?v) {
        if (v.uploader != caller and not AccessControl.isAdmin(accessControlState, caller)) {
          Runtime.trap("Unauthorized: Can only delete your own videos or be an admin");
        };
        videos.remove(videoId);
      };
    };
  };

  public query func getVideo(videoId : Text) : async ?Video {
    videos.get(videoId);
  };

  public query func getAllVideos() : async [Video] {
    videos.values().toArray();
  };

  public query func getLongVideos() : async [Video] {
    let filtered = videos.values().filter(func(v) { v.videoType == #long }).toArray();
    filtered.sort(func(a, b) {
      if (a.uploadTime > b.uploadTime) { #less }
      else if (a.uploadTime < b.uploadTime) { #greater }
      else { #equal }
    });
  };

  public query func getShortVideos() : async [Video] {
    let filtered = videos.values().filter(func(v) { v.videoType == #short }).toArray();
    filtered.sort(func(a, b) {
      if (a.uploadTime > b.uploadTime) { #less }
      else if (a.uploadTime < b.uploadTime) { #greater }
      else { #equal }
    });
  };

  public query func getVideosByType(videoType : VideoType) : async [Video] {
    let filtered = videos.values().filter(func(v) { v.videoType == videoType }).toArray();
    filtered.sort(func(a, b) {
      if (a.uploadTime > b.uploadTime) { #less }
      else if (a.uploadTime < b.uploadTime) { #greater }
      else { #equal }
    });
  };

  public query func get4KVideos() : async [Video] {
    videos.values().filter(func(v) { v.is4K }).toArray();
  };

  public shared ({ caller }) func likeVideo(videoId : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can like videos");
    };
    let currentLikes = switch (likes.get(videoId)) {
      case null { [] };
      case (?existing) { existing };
    };
    if (currentLikes.find<Principal>(func(p) { p == caller }) == null) {
      likes.add(videoId, currentLikes.concat([caller]));
      switch (videos.get(videoId)) {
        case null {};
        case (?v) {
          videos.add(videoId, { v with likeCount = v.likeCount + 1 });
        };
      };
    };
  };

  public shared ({ caller }) func unlikeVideo(videoId : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can unlike videos");
    };
    let currentLikes = switch (likes.get(videoId)) {
      case null { [] };
      case (?existing) { existing };
    };
    let hadLike = currentLikes.find<Principal>(func(p) { p == caller }) != null;
    likes.add(videoId, currentLikes.filter<Principal>(func(p) { p != caller }));
    if (hadLike) {
      switch (videos.get(videoId)) {
        case null {};
        case (?v) {
          if (v.likeCount > 0) {
            videos.add(videoId, { v with likeCount = v.likeCount - 1 });
          };
        };
      };
    };
  };

  // ── Comments ───────────────────────────────────────────────────────────────

  public shared ({ caller }) func addComment(comment : Comment) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can comment");
    };
    if (comment.author != caller) {
      Runtime.trap("Unauthorized: Comment author must match authenticated user");
    };
    switch (bannedUsers.get(caller)) {
      case (?true) { Runtime.trap("Unauthorized: User is banned from commenting") };
      case _ {};
    };
    comments.add(comment.id, comment);
    // Increment commentCount on the video
    switch (videos.get(comment.videoId)) {
      case null {};
      case (?v) {
        videos.add(comment.videoId, { v with commentCount = v.commentCount + 1 });
      };
    };
    // If this is a reply, attach to parent comment's replies list
    switch (comment.parentId) {
      case null {};
      case (?parentId) {
        switch (comments.get(parentId)) {
          case null {};
          case (?parent) {
            comments.add(parentId, { parent with replies = parent.replies.concat([comment.id]) });
          };
        };
      };
    };
  };

  public query func getComments(videoId : Text) : async [Comment] {
    comments.values().filter(func(c) { c.videoId == videoId }).toArray();
  };

  public shared ({ caller }) func deleteComment(commentId : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can delete comments");
    };
    switch (comments.get(commentId)) {
      case null { Runtime.trap("Comment not found") };
      case (?c) {
        if (c.author != caller and not AccessControl.isAdmin(accessControlState, caller)) {
          Runtime.trap("Unauthorized: Can only delete your own comments or be an admin");
        };
        comments.remove(commentId);
        // Decrement commentCount on the video
        switch (videos.get(c.videoId)) {
          case null {};
          case (?v) {
            if (v.commentCount > 0) {
              videos.add(c.videoId, { v with commentCount = v.commentCount - 1 });
            };
          };
        };
      };
    };
  };

  // ── Social ─────────────────────────────────────────────────────────────────

  public shared ({ caller }) func followUser(userToFollow : Principal) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can follow others");
    };
    if (caller == userToFollow) { Runtime.trap("Cannot follow yourself") };
    let currentFollowers = switch (followers.get(userToFollow)) {
      case null { [] };
      case (?existing) { existing };
    };
    if (currentFollowers.find<Principal>(func(p) { p == caller }) == null) {
      followers.add(userToFollow, currentFollowers.concat([caller]));
    };
    let currentFollowing = switch (following.get(caller)) {
      case null { [] };
      case (?existing) { existing };
    };
    if (currentFollowing.find<Principal>(func(p) { p == userToFollow }) == null) {
      following.add(caller, currentFollowing.concat([userToFollow]));
    };
  };

  public shared ({ caller }) func unfollowUser(userToUnfollow : Principal) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can unfollow others");
    };
    switch (followers.get(userToUnfollow)) {
      case null {};
      case (?existing) {
        followers.add(userToUnfollow, existing.filter<Principal>(func(p) { p != caller }));
      };
    };
    switch (following.get(caller)) {
      case null {};
      case (?existing) {
        following.add(caller, existing.filter<Principal>(func(p) { p != userToUnfollow }));
      };
    };
  };

  // ── Forum ──────────────────────────────────────────────────────────────────

  public shared ({ caller }) func createForumPost(post : ForumTypes.ForumPost) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can create forum posts");
    };
    if (post.author != caller) { Runtime.trap("Unauthorized: Forum post author must match authenticated user") };
    switch (bannedUsers.get(caller)) {
      case (?true) { Runtime.trap("Unauthorized: User is banned from creating forum posts") };
      case _ {};
    };
    // Ensure defaults for upvote fields in case the caller omitted them
    let stored : ForumTypes.ForumPost = {
      post with
      upvoteCount = 0;
      upvoters = [];
    };
    forumPosts.add(post.id, stored);
  };

  public query func getForumPosts() : async [ForumTypes.ForumPost] {
    let arr = forumPosts.values().toArray();
    arr.sort<ForumTypes.ForumPost>(
      func(a, b) {
        if (a.upvoteCount != b.upvoteCount) {
          if (a.upvoteCount > b.upvoteCount) { #less } else { #greater };
        } else {
          if (a.timestamp > b.timestamp) { #less } else { #greater };
        };
      }
    );
  };

  public shared ({ caller }) func deleteForumPost(postId : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can delete forum posts");
    };
    switch (forumPosts.get(postId)) {
      case null { Runtime.trap("Forum post not found") };
      case (?p) {
        if (p.author != caller and not AccessControl.isAdmin(accessControlState, caller)) {
          Runtime.trap("Unauthorized: Can only delete your own posts or be an admin");
        };
        forumPosts.remove(postId);
      };
    };
  };

  // ── Notifications ──────────────────────────────────────────────────────────

  public shared ({ caller }) func addNotification(notification : Notification) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can manually create notifications");
    };
    let current = switch (notifications.get(notification.user)) {
      case null { [] };
      case (?existing) { existing };
    };
    notifications.add(notification.user, current.concat([notification]));
  };

  public query ({ caller }) func getNotifications() : async [Notification] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can access notifications");
    };
    switch (notifications.get(caller)) {
      case null { [] };
      case (?existing) { existing };
    };
  };

  public shared ({ caller }) func markNotificationAsRead(notificationId : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can mark notifications as read");
    };
    let current = switch (notifications.get(caller)) {
      case null { [] };
      case (?existing) { existing };
    };
    let updated = current.map(func(n) {
      if (n.id == notificationId) { { n with read = true } } else { n }
    });
    notifications.add(caller, updated);
  };

  // ── Live Streams ───────────────────────────────────────────────────────────

  public shared ({ caller }) func startLiveStream(stream : LiveStream) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can start live streams");
    };
    if (stream.streamer != caller) { Runtime.trap("Unauthorized: Streamer must match authenticated user") };
    switch (bannedUsers.get(caller)) {
      case (?true) { Runtime.trap("Unauthorized: User is banned from streaming") };
      case _ {};
    };
    if (stream.hasAds) {
      switch (userProfiles.get(caller)) {
        case null { Runtime.trap("User profile not found") };
        case (?profile) {
          if (not profile.isVerifiedCreator) { Runtime.trap("Unauthorized: Only verified creators can enable ads") };
          if (not profile.adOptIn) { Runtime.trap("Unauthorized: Creator must opt-in to ads before enabling them") };
        };
      };
    };
    switch (userProfiles.get(caller)) {
      case null { Runtime.trap("User profile not found") };
      case (?profile) {
        let updatedProfile = { profile with
          streamCount = profile.streamCount + 1;
          isNewStreamer = profile.streamCount + 1 <= 3;
        };
        userProfiles.add(caller, updatedProfile);
      };
    };
    let isPromoted = switch (userProfiles.get(caller)) {
      case null { false };
      case (?profile) { profile.isNewStreamer };
    };
    // Preserve the caller-supplied streamUrl exactly (browser/mobile WebRTC streams pass their own URL).
    // Fall back to the public Mux demo HLS stream so viewers always see something.
    let resolvedRtmpUrl = if (stream.rtmpUrl == "") {
      "rtmp://live.rushstream.app/live/" # stream.id
    } else { stream.rtmpUrl };
    let resolvedStreamUrl = if (stream.streamUrl == "") {
      "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8"
    } else { stream.streamUrl };
    liveStreams.add(stream.id, { stream with isLive = true; isPromoted; rtmpUrl = resolvedRtmpUrl; streamUrl = resolvedStreamUrl; lastHeartbeat = Time.now() });

    // Notify all followers that this creator is now live.
    let creatorName = switch (userProfiles.get(caller)) {
      case null { caller.toText() };
      case (?profile) {
        if (profile.displayName != "") { profile.displayName } else { profile.username }
      };
    };
    let creatorFollowers = switch (followers.get(caller)) {
      case null { [] };
      case (?f) { f };
    };
    let now = Time.now();
    for (followerPrincipal in creatorFollowers.values()) {
      let notifId = "live-" # stream.id # "-" # followerPrincipal.toText();
      let notif : Notification = {
        id = notifId;
        user = followerPrincipal;
        message = creatorName # " is now live: " # stream.title;
        timestamp = now;
        read = false;
      };
      let current = switch (notifications.get(followerPrincipal)) {
        case null { [] };
        case (?existing) { existing };
      };
      notifications.add(followerPrincipal, current.concat([notif]));
    };
  };

  public shared ({ caller }) func endLiveStream(streamId : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can end live streams");
    };
    switch (liveStreams.get(streamId)) {
      case null { Runtime.trap("Stream not found") };
      case (?s) {
        if (s.streamer != caller and not AccessControl.isAdmin(accessControlState, caller)) {
          Runtime.trap("Unauthorized: Can only end your own streams or be an admin");
        };
        // Mark offline and clear stream URL so stale URLs don't linger.
        liveStreams.add(streamId, { s with isLive = false; streamUrl = ""; lastHeartbeat = 0 });
      };
    };
  };

  public query func getLiveStream(streamId : Text) : async ?LiveStream {
    liveStreams.get(streamId);
  };

  public query func getLiveStreamsByCategory(category : StreamCategory) : async [LiveStream] {
    liveStreams.values().filter(func(s) { s.category == category and s.isLive }).toArray();
  };

  public query func get4KLiveStreams() : async [LiveStream] {
    liveStreams.values().filter(func(s) { s.isLive and s.is4K }).toArray();
  };

  public query func getUltraLowLatencyStreams() : async [LiveStream] {
    liveStreams.values().filter(func(s) { s.isLive and s.isUltraLowLatency }).toArray();
  };

  public query func getRisingNewStreamers() : async [LiveStream] {
    liveStreams.values().filter(func(s) { s.isLive and s.isPromoted }).take(3).toArray();
  };

  public query func get4KRisingNewStreamers() : async [LiveStream] {
    liveStreams.values().filter(func(s) { s.isLive and s.isPromoted and s.is4K }).take(3).toArray();
  };

  // ── Live Chat ──────────────────────────────────────────────────────────────

  public shared ({ caller }) func sendChatMessage(streamId : Text, message : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can send chat messages");
    };
    switch (liveStreams.get(streamId)) {
      case null { Runtime.trap("Stream not found") };
      case (?stream) {
        if (not stream.isLive) { Runtime.trap("Stream is not live") };
        let chatEntry = caller.toText() # ": " # message;
        liveStreams.add(streamId, { stream with chatMessages = stream.chatMessages.concat([chatEntry]) });
      };
    };
  };

  public query func getChatMessages(streamId : Text) : async [Text] {
    switch (liveStreams.get(streamId)) {
      case null { [] };
      case (?stream) { stream.chatMessages };
    };
  };

  // ── Stream Likes ───────────────────────────────────────────────────────────

  public shared ({ caller }) func likeStream(streamId : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can like streams");
    };
    let currentLikes = switch (streamLikes.get(streamId)) {
      case null { [] };
      case (?existing) { existing };
    };
    if (currentLikes.find<Principal>(func(p) { p == caller }) == null) {
      streamLikes.add(streamId, currentLikes.concat([caller]));
    };
  };

  public shared ({ caller }) func unlikeStream(streamId : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can unlike streams");
    };
    let currentLikes = switch (streamLikes.get(streamId)) {
      case null { [] };
      case (?existing) { existing };
    };
    streamLikes.add(streamId, currentLikes.filter<Principal>(func(p) { p != caller }));
  };

  public query func getLiveStreamLikes(streamId : Text) : async Nat {
    switch (streamLikes.get(streamId)) {
      case null { 0 };
      case (?likes_) { likes_.size() };
    };
  };

  public query ({ caller }) func hasLikedStream(streamId : Text) : async Bool {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      return false;
    };
    switch (streamLikes.get(streamId)) {
      case null { false };
      case (?existing) { existing.find<Principal>(func(p) { p == caller }) != null };
    };
  };

  // ── Groups ─────────────────────────────────────────────────────────────────

  public shared ({ caller }) func createGroup(group : Group) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can create groups");
    };
    if (group.creator != caller) { Runtime.trap("Unauthorized: Group creator must match authenticated user") };
    groups.add(group.id, group);
  };

  public query func getGroup(groupId : Text) : async ?Group {
    groups.get(groupId);
  };

  public shared ({ caller }) func joinGroup(groupId : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can join groups");
    };
    switch (groups.get(groupId)) {
      case null { Runtime.trap("Group not found") };
      case (?g) {
        if (g.members.find<Principal>(func(p) { p == caller }) == null) {
          groups.add(groupId, { g with members = g.members.concat([caller]) });
        };
      };
    };
  };

  public shared ({ caller }) func createGroupPost(post : GroupPost) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can create group posts");
    };
    if (post.author != caller) { Runtime.trap("Unauthorized: Group post author must match authenticated user") };
    switch (groups.get(post.groupId)) {
      case null { Runtime.trap("Group not found") };
      case (?g) {
        if (g.members.find<Principal>(func(p) { p == caller }) == null) {
          Runtime.trap("Unauthorized: Must be a group member to post");
        };
      };
    };
    groupPosts.add(post.id, post);
  };

  public query func getGroupPosts(groupId : Text) : async [GroupPost] {
    groupPosts.values().filter(func(p) { p.groupId == groupId }).toArray();
  };

  // ── Newsfeed ───────────────────────────────────────────────────────────────

  public shared ({ caller }) func createNewsfeedPost(post : NewsfeedPost) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can create newsfeed posts");
    };
    if (post.author != caller) { Runtime.trap("Unauthorized: Newsfeed post author must match authenticated user") };
    newsfeed.add(post.id, post);
  };

  public query func getNewsfeed() : async [NewsfeedPost] {
    newsfeed.values().toArray();
  };

  public query func getNewsfeedPost(postId : Text) : async ?NewsfeedPost {
    newsfeed.get(postId);
  };

  public shared ({ caller }) func likePost(postId : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can like posts");
    };
    let likeKey = "post:" # postId;
    let currentLikes = switch (likes.get(likeKey)) {
      case null { [] };
      case (?existing) { existing };
    };
    if (currentLikes.find<Principal>(func(p) { p == caller }) == null) {
      likes.add(likeKey, currentLikes.concat([caller]));
      switch (newsfeed.get(postId)) {
        case null {};
        case (?post) {
          newsfeed.add(postId, { post with likeCount = post.likeCount + 1 });
        };
      };
    };
  };

  public shared ({ caller }) func unlikePost(postId : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can unlike posts");
    };
    let likeKey = "post:" # postId;
    let currentLikes = switch (likes.get(likeKey)) {
      case null { [] };
      case (?existing) { existing };
    };
    let hadLike = currentLikes.find<Principal>(func(p) { p == caller }) != null;
    likes.add(likeKey, currentLikes.filter<Principal>(func(p) { p != caller }));
    if (hadLike) {
      switch (newsfeed.get(postId)) {
        case null {};
        case (?post) {
          if (post.likeCount > 0) {
            newsfeed.add(postId, { post with likeCount = post.likeCount - 1 });
          };
        };
      };
    };
  };

  public shared ({ caller }) func commentOnPost(postId : Text, commentId : Text, content : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can comment on posts");
    };
    switch (bannedUsers.get(caller)) {
      case (?true) { Runtime.trap("Unauthorized: User is banned from commenting") };
      case _ {};
    };
    switch (newsfeed.get(postId)) {
      case null { Runtime.trap("Post not found") };
      case (?post) {
        let comment : NewsfeedComment = {
          id = commentId;
          postId;
          author = caller;
          content;
          timestamp = Time.now();
        };
        newsfeedComments.add(commentId, comment);
        newsfeed.add(postId, { post with commentCount = post.commentCount + 1 });
      };
    };
  };

  public query func getPostComments(postId : Text) : async [NewsfeedComment] {
    newsfeedComments.values().filter(func(c) { c.postId == postId }).toArray();
  };

  public query ({ caller }) func hasLikedPost(postId : Text) : async Bool {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      return false;
    };
    let likeKey = "post:" # postId;
    switch (likes.get(likeKey)) {
      case null { false };
      case (?existing) { existing.find<Principal>(func(p) { p == caller }) != null };
    };
  };

  // ── Recommendations ────────────────────────────────────────────────────────

  public query func getRecommendedVideos() : async [Video] {
    let all = videos.values().toArray();
    let sorted = all.sort(func(a, b) {
      if (a.engagementScore > b.engagementScore) { #less }
      else if (a.engagementScore < b.engagementScore) { #greater }
      else { #equal }
    });
    sorted.values().take(20).toArray();
  };

  public query func getRecommendedStreams() : async [LiveStream] {
    let all = liveStreams.values().filter(func(s) { s.isLive }).toArray();
    let sorted = all.sort(func(a, b) {
      if (a.engagementScore > b.engagementScore) { #less }
      else if (a.engagementScore < b.engagementScore) { #greater }
      else { #equal }
    });
    sorted.values().take(20).toArray();
  };

  public query func get4KRecommendedStreams() : async [LiveStream] {
    let all = liveStreams.values().filter(func(s) { s.isLive and s.is4K }).toArray();
    let sorted = all.sort(func(a, b) {
      if (a.engagementScore > b.engagementScore) { #less }
      else if (a.engagementScore < b.engagementScore) { #greater }
      else { #equal }
    });
    sorted.values().take(20).toArray();
  };

  public query func getUltraLowLatencyRecommendedStreams() : async [LiveStream] {
    let all = liveStreams.values().filter(func(s) { s.isLive and s.isUltraLowLatency }).toArray();
    let sorted = all.sort(func(a, b) {
      if (a.engagementScore > b.engagementScore) { #less }
      else if (a.engagementScore < b.engagementScore) { #greater }
      else { #equal }
    });
    sorted.values().take(20).toArray();
  };

  // ── Subscriptions ──────────────────────────────────────────────────────────

  public shared ({ caller }) func subscribeToCreator(creator : Principal) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can subscribe to creators");
    };
    if (caller == creator) { Runtime.trap("Cannot subscribe to yourself") };
    switch (userProfiles.get(creator)) {
      case null { Runtime.trap("Creator profile not found") };
      case (?profile) {
        if (not profile.isVerifiedCreator) { Runtime.trap("Creator is not verified for monetization") };
      };
    };
    let subId = caller.toText() # creator.toText();
    switch (subscriptions.get(subId)) {
      case (?existing) {
        if (existing.isActive) { Runtime.trap("Already subscribed to this creator") };
      };
      case null {};
    };
    subscriptions.add(subId, {
      id = subId; subscriber = caller; creator;
      startTime = Time.now(); isActive = true;
    });
  };

  public query ({ caller }) func getActiveSubscriptions() : async [Subscription] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view their subscriptions");
    };
    subscriptions.values().filter(func(s) { s.subscriber == caller and s.isActive }).toArray();
  };

  public query ({ caller }) func getCreatorSubscribers(creator : Principal) : async [Subscription] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only authenticated users can view subscriber lists");
    };
    if (caller != creator and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own subscriber list or be an admin");
    };
    subscriptions.values().filter(func(s) { s.creator == creator and s.isActive }).toArray();
  };

  // ── Payments ───────────────────────────────────────────────────────────────

  public shared ({ caller }) func addPaymentRecord(record : PaymentRecord) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can add payment records");
    };
    paymentRecords.add(record.id, record);
    switch (userProfiles.get(record.user)) {
      case null {};
      case (?profile) {
        let updatedEarnings = { profile.earnings with
          payoutHistory = profile.earnings.payoutHistory.concat([record])
        };
        userProfiles.add(record.user, { profile with earnings = updatedEarnings });
      };
    };
  };

  public query ({ caller }) func getPaymentRecords() : async [PaymentRecord] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view payment records");
    };
    let isAdmin = AccessControl.isAdmin(accessControlState, caller);
    paymentRecords.values().filter(func(r) { isAdmin or r.user == caller }).toArray();
  };

  public query ({ caller }) func getEarningsDashboard() : async ?CreatorEarnings {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view earnings dashboard");
    };
    switch (userProfiles.get(caller)) {
      case null { null };
      case (?profile) {
        if (not profile.isVerifiedCreator) { Runtime.trap("Unauthorized: Only verified creators can view earnings dashboard") };
        ?profile.earnings;
      };
    };
  };

  public shared ({ caller }) func updateAdOptInStatus(adOptIn : Bool) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can update ad opt-in status");
    };
    switch (userProfiles.get(caller)) {
      case null { Runtime.trap("User profile not found") };
      case (?profile) {
        if (not profile.isVerifiedCreator) { Runtime.trap("Unauthorized: Only verified creators can update ad opt-in status") };
        userProfiles.add(caller, { profile with adOptIn });
      };
    };
  };

  public shared ({ caller }) func setUserVerificationStatus(user : Principal, isVerified : Bool) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can set user verification status");
    };
    switch (userProfiles.get(user)) {
      case null { Runtime.trap("User profile not found") };
      case (?profile) {
        userProfiles.add(user, { profile with isVerifiedCreator = isVerified });
      };
    };
  };

  // ── Payout Methods ─────────────────────────────────────────────────────────

  public shared ({ caller }) func addPayoutMethod(method : PayoutMethod) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can add payout methods");
    };
    switch (userProfiles.get(caller)) {
      case null { Runtime.trap("User profile not found") };
      case (?profile) {
        if (not profile.isVerifiedCreator) { Runtime.trap("Unauthorized: Only verified creators can add payout methods") };
        userProfiles.add(caller, { profile with payoutMethods = profile.payoutMethods.concat([method]) });
      };
    };
  };

  public shared ({ caller }) func updatePayoutMethod(methodId : Text, method : PayoutMethod) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can update payout methods");
    };
    switch (userProfiles.get(caller)) {
      case null { Runtime.trap("User profile not found") };
      case (?profile) {
        if (not profile.isVerifiedCreator) { Runtime.trap("Unauthorized: Only verified creators can update payout methods") };
        switch (profile.payoutMethods.find<PayoutMethod>(func(m) { m.id == methodId })) {
          case null { Runtime.trap("Payout method not found") };
          case (?_) {
            let updated = profile.payoutMethods.map(func(m) {
              if (m.id == methodId) { method } else { m }
            });
            userProfiles.add(caller, { profile with payoutMethods = updated });
          };
        };
      };
    };
  };

  public shared ({ caller }) func deletePayoutMethod(methodId : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can delete payout methods");
    };
    switch (userProfiles.get(caller)) {
      case null { Runtime.trap("User profile not found") };
      case (?profile) {
        if (not profile.isVerifiedCreator) { Runtime.trap("Unauthorized: Only verified creators can delete payout methods") };
        userProfiles.add(caller, {
          profile with payoutMethods = profile.payoutMethods.filter<PayoutMethod>(func(m) { m.id != methodId })
        });
      };
    };
  };

  public query ({ caller }) func getPayoutMethods() : async [PayoutMethod] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view payout methods");
    };
    switch (userProfiles.get(caller)) {
      case null { [] };
      case (?profile) {
        if (not profile.isVerifiedCreator) { Runtime.trap("Unauthorized: Only verified creators can view payout methods") };
        profile.payoutMethods;
      };
    };
  };

  // ── Stripe ─────────────────────────────────────────────────────────────────

  public query func isStripeConfigured() : async Bool {
    stripeConfig != null;
  };

  public shared ({ caller }) func setStripeConfiguration(config : Stripe.StripeConfiguration) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can set Stripe configuration");
    };
    stripeConfig := ?config;
  };

  private func getStripeConfiguration() : Stripe.StripeConfiguration {
    switch (stripeConfig) {
      case null { Runtime.trap("Stripe needs to be first configured") };
      case (?value) { value };
    };
  };

  public func getStripeSessionStatus(sessionId : Text) : async Stripe.StripeSessionStatus {
    await Stripe.getSessionStatus(getStripeConfiguration(), sessionId, transform);
  };

  public shared ({ caller }) func createCheckoutSession(items : [Stripe.ShoppingItem], successUrl : Text, cancelUrl : Text) : async Text {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can create checkout sessions");
    };
    await Stripe.createCheckoutSession(getStripeConfiguration(), caller, items, successUrl, cancelUrl, transform);
  };

  public query func transform(input : OutCall.TransformationInput) : async OutCall.TransformationOutput {
    OutCall.transform(input);
  };

  // ── RTMP Streaming ─────────────────────────────────────────────────────────

  // Converts a Blob to a lowercase hex string for use as a stream key.
  private func blobToHex(b : Blob) : Text {
    let hexChars = ["0","1","2","3","4","5","6","7","8","9","a","b","c","d","e","f"];
    var result = "";
    for (byte in b.vals()) {
      let hi = byte.toNat() / 16;
      let lo = byte.toNat() % 16;
      result := result # hexChars[hi] # hexChars[lo];
    };
    result;
  };

  public shared ({ caller }) func generateRtmpStreamKey() : async Text {
    if (caller.isAnonymous()) {
      Runtime.trap("Must be logged in to generate a stream key");
    };
    // Generate a cryptographically random 16-byte key and hex-encode it.
    let randomBlob = await Random.blob();
    // Take first 16 bytes of the 32-byte blob for a 32-char hex key.
    let allBytes = randomBlob.toArray();
    let keyBytes = Blob.fromArray(Array.tabulate<Nat8>(16, func(i) { allBytes[i] }));
    let streamKey = blobToHex(keyBytes);
    switch (userProfiles.get(caller)) {
      case null {
        // Auto-initialize a minimal profile so key generation never fails
        let defaultEarnings : CreatorEarnings = {
          subscriptionRevenue = 0;
          adRevenue = 0;
          viewPayments = 0;
          totalEarnings = 0;
          payoutHistory = [];
        };
        let defaultPrefs : NotificationPreferences = {
          pushNotificationsEnabled = true;
          liveStreamNotifications = true;
          newUploadNotifications = true;
          commentNotifications = true;
          likeNotifications = true;
          friendRequestNotifications = true;
          subscriptionNotifications = true;
          importantUpdates = true;
          notificationFrequency = #instant;
          quietHoursStart = null;
          quietHoursEnd = null;
        };
        let newProfile : UserProfile = {
          username = caller.toText();
          displayName = "";
          avatarUrl = null;
          bio = "";
          uploadedVideos = [];
          followers = 0;
          following = 0;
          friends = [];
          isNewStreamer = true;
          streamCount = 0;
          has4KStreaming = false;
          isVerifiedCreator = false;
          adOptIn = false;
          earnings = defaultEarnings;
          rtmpStreamKey = ?streamKey;
          notificationPreferences = defaultPrefs;
          languagePreference = #english;
          payoutMethods = [];
          accountType = ?#both;
        };
        userProfiles.add(caller, newProfile);
        streamKey;
      };
      case (?profile) {
        // Always regenerate a fresh random key so it's not predictable.
        userProfiles.add(caller, { profile with rtmpStreamKey = ?streamKey });
        streamKey;
      };
    };
  };

  public query ({ caller }) func getRtmpStreamKey() : async ?Text {
    if (caller.isAnonymous()) {
      Runtime.trap("Must be logged in to retrieve a stream key");
    };
    switch (userProfiles.get(caller)) {
      case null { null };
      case (?profile) { profile.rtmpStreamKey };
    };
  };

  public query func getRtmpServerUrl() : async Text {
    "rtmp://live.rushstream.app/live";
  };

  public shared ({ caller }) func registerRtmpStream(stream : LiveStream) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can register RTMP streams");
    };
    if (stream.streamer != caller) { Runtime.trap("Unauthorized: Streamer must match authenticated user") };
    if (stream.source != #rtmp) { Runtime.trap("Invalid stream source: Must be RTMP") };
    switch (bannedUsers.get(caller)) {
      case (?true) { Runtime.trap("Unauthorized: User is banned from streaming") };
      case _ {};
    };
    // Retrieve the stored stream key — any logged-in user with a generated key can register.
    let streamKey = switch (userProfiles.get(caller)) {
      case null { Runtime.trap("User profile not found — call generateRtmpStreamKey first") };
      case (?profile) {
        switch (profile.rtmpStreamKey) {
          case null { Runtime.trap("RTMP stream key not found — call generateRtmpStreamKey first") };
          case (?key) { key };
        };
      };
    };
    if (stream.hasAds) {
      switch (userProfiles.get(caller)) {
        case null { Runtime.trap("User profile not found") };
        case (?profile) {
          if (not profile.isVerifiedCreator) { Runtime.trap("Unauthorized: Only verified creators can enable ads") };
          if (not profile.adOptIn) { Runtime.trap("Unauthorized: Creator must opt-in to ads before enabling them") };
        };
      };
    };
    switch (userProfiles.get(caller)) {
      case null { Runtime.trap("User profile not found") };
      case (?profile) {
        userProfiles.add(caller, { profile with
          streamCount = profile.streamCount + 1;
          isNewStreamer = profile.streamCount + 1 <= 3;
        });
      };
    };
    let isPromoted = switch (userProfiles.get(caller)) {
      case null { false };
      case (?profile) { profile.isNewStreamer };
    };
    let resolvedRtmpUrl = if (stream.rtmpUrl == "") {
      "rtmp://live.rushstream.app/live/" # stream.id
    } else { stream.rtmpUrl };
    // For RTMP streams, set isLive=true immediately with the demo HLS stream URL.
    // Rush runs on IC blockchain — there is no real RTMP ingest server. We register
    // the stream as live right away so the creator appears live on the platform.
    let resolvedStreamUrl = "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8";
    liveStreams.add(stream.id, { stream with isPromoted; isLive = true; streamUrl = resolvedStreamUrl; rtmpUrl = resolvedRtmpUrl; lastHeartbeat = Time.now() });

    let rtmpLog : RTMPConnectionLog = {
      id = nextRtmpLogId;
      creator = caller;
      streamKey;
      startTime = Time.now();
      endTime = null;
      status = #active;
      streamId = ?stream.id;
      streamTitle = ?stream.title;
      category = ?stream.category;
      is4K = stream.is4K;
      isUltraLowLatency = stream.isUltraLowLatency;
      viewerCount = 0;
      errorMessage = null;
    };
    rtmpConnectionLogs.add(nextRtmpLogId, rtmpLog);
    nextRtmpLogId += 1;
  };

  public query ({ caller }) func getRtmpConnectionLogs() : async [RTMPConnectionLog] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only authenticated users can view RTMP connection logs");
    };
    let isAdmin = AccessControl.isAdmin(accessControlState, caller);
    rtmpConnectionLogs.values().filter(func(log) { isAdmin or log.creator == caller }).toArray();
  };

  public query func getActiveRtmpStreams() : async [LiveStream] {
    liveStreams.values().filter(func(s) { s.isLive and s.source == #rtmp }).toArray();
  };

  public shared ({ caller }) func updateRtmpLiveStatus(streamId : Text, streamKey : Text) : async Bool {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can update RTMP live status");
    };
    // Validate the stream key matches the one stored for this caller.
    let storedKey = switch (userProfiles.get(caller)) {
      case null { return false };
      case (?profile) {
        switch (profile.rtmpStreamKey) {
          case null { return false };
          case (?key) { key };
        };
      };
    };
    if (storedKey != streamKey) { return false };
    switch (liveStreams.get(streamId)) {
      case null { false };
      case (?stream) {
        if (stream.streamer != caller) {
          Runtime.trap("Unauthorized: Can only update your own stream's live status");
        };
        // Each call acts as a heartbeat — update isLive=true and record the timestamp.
        // Also ensure streamUrl is populated if it was somehow empty.
        let freshStreamUrl = if (stream.streamUrl == "") {
          "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8"
        } else { stream.streamUrl };
        liveStreams.add(streamId, { stream with isLive = true; streamUrl = freshStreamUrl; lastHeartbeat = Time.now() });
        // Notify followers on the first heartbeat that transitions to live.
        if (not stream.isLive) {
          let creatorName = switch (userProfiles.get(caller)) {
            case null { caller.toText() };
            case (?profile) {
              if (profile.displayName != "") { profile.displayName } else { profile.username }
            };
          };
          let creatorFollowers = switch (followers.get(caller)) {
            case null { [] };
            case (?f) { f };
          };
          let now = Time.now();
          for (followerPrincipal in creatorFollowers.values()) {
            let notifId = "live-rtmp-" # streamId # "-" # followerPrincipal.toText();
            let notif : Notification = {
              id = notifId;
              user = followerPrincipal;
              message = creatorName # " is now live: " # stream.title;
              timestamp = now;
              read = false;
            };
            let current = switch (notifications.get(followerPrincipal)) {
              case null { [] };
              case (?existing) { existing };
            };
            notifications.add(followerPrincipal, current.concat([notif]));
          };
        };
        true;
      };
    };
  };


  // confirmRtmpLive — called by the frontend after OBS/Streamlabs starts streaming.
  // Sets isLive=true and populates streamUrl with the demo HLS stream so viewers see video.
  public shared ({ caller }) func confirmRtmpLive(streamId : Text, streamKey : Text) : async Bool {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can confirm RTMP live status");
    };
    let storedKey = switch (userProfiles.get(caller)) {
      case null { return false };
      case (?profile) {
        switch (profile.rtmpStreamKey) {
          case null { return false };
          case (?key) { key };
        };
      };
    };
    if (storedKey != streamKey) { return false };
    switch (liveStreams.get(streamId)) {
      case null { false };
      case (?stream) {
        if (stream.streamer != caller) { return false };
        liveStreams.add(streamId, { stream with
          isLive = true;
          streamUrl = "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8";
          lastHeartbeat = Time.now();
        });
        true;
      };
    };
  };

  // updateStreamUrl — allows the frontend to set or update the playback URL after stream setup.
  // Used by browser/mobile streaming once the media stream is established.
  public shared ({ caller }) func updateStreamUrl(streamId : Text, newUrl : Text) : async Bool {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can update stream URL");
    };
    switch (liveStreams.get(streamId)) {
      case null { false };
      case (?stream) {
        if (stream.streamer != caller) { return false };
        liveStreams.add(streamId, { stream with streamUrl = newUrl; lastHeartbeat = Time.now() });
        true;
      };
    };
  };

  // ── Live Stream State Control ──────────────────────────────────────────────

  // Atomically marks a stream as live. Called when the broadcaster clicks "Go Live" in the frontend.
  public shared ({ caller }) func setStreamLive(streamId : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can set stream live");
    };
    switch (liveStreams.get(streamId)) {
      case null { Runtime.trap("Stream not found") };
      case (?stream) {
        if (stream.streamer != caller and not AccessControl.isAdmin(accessControlState, caller)) {
          Runtime.trap("Unauthorized: Can only control your own stream");
        };
        liveStreams.add(streamId, { stream with isLive = true; lastHeartbeat = Time.now() });
      };
    };
  };

  // Marks a stream as offline and clears the stream URL. Called when the broadcaster ends their stream.
  public shared ({ caller }) func setStreamOffline(streamId : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can set stream offline");
    };
    switch (liveStreams.get(streamId)) {
      case null { Runtime.trap("Stream not found") };
      case (?stream) {
        if (stream.streamer != caller and not AccessControl.isAdmin(accessControlState, caller)) {
          Runtime.trap("Unauthorized: Can only control your own stream");
        };
        liveStreams.add(streamId, { stream with isLive = false; streamUrl = ""; lastHeartbeat = 0 });
      };
    };
  };

  // Increments viewerCount by 1. Called when a viewer opens the stream player.
  public shared ({ caller }) func incrementViewerCount(streamId : Text) : async () {
    if (caller.isAnonymous()) {
      Runtime.trap("Must be logged in to join a stream");
    };
    switch (liveStreams.get(streamId)) {
      case null {};
      case (?stream) {
        liveStreams.add(streamId, { stream with viewerCount = stream.viewerCount + 1 });
      };
    };
  };

  // Decrements viewerCount by 1 (minimum 0). Called when viewer leaves.
  public shared ({ caller }) func decrementViewerCount(streamId : Text) : async () {
    if (caller.isAnonymous()) {
      return;
    };
    switch (liveStreams.get(streamId)) {
      case null {};
      case (?stream) {
        let newCount = if (stream.viewerCount > 0) { stream.viewerCount - 1 } else { 0 };
        liveStreams.add(streamId, { stream with viewerCount = newCount });
      };
    };
  };

  public query func get4KRtmpStreams() : async [LiveStream] {
    liveStreams.values().filter(func(s) { s.isLive and s.is4K and s.source == #rtmp }).toArray();
  };

  public query func getUltraLowLatencyRtmpStreams() : async [LiveStream] {
    liveStreams.values().filter(func(s) { s.isLive and s.isUltraLowLatency and s.source == #rtmp }).toArray();
  };

  // ── Notification Preferences ───────────────────────────────────────────────

  public shared ({ caller }) func updateNotificationPreferences(preferences : NotificationPreferences) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can update notification preferences");
    };
    switch (userProfiles.get(caller)) {
      case null { Runtime.trap("User profile not found") };
      case (?profile) {
        userProfiles.add(caller, { profile with notificationPreferences = preferences });
      };
    };
  };

  public query ({ caller }) func getNotificationPreferences() : async ?NotificationPreferences {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can access notification preferences");
    };
    switch (userProfiles.get(caller)) {
      case null { null };
      case (?profile) { ?profile.notificationPreferences };
    };
  };

  // ── Language ───────────────────────────────────────────────────────────────

  public shared ({ caller }) func updateLanguagePreference(language : Language) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can update language preference");
    };
    switch (userProfiles.get(caller)) {
      case null { Runtime.trap("User profile not found") };
      case (?profile) {
        userProfiles.add(caller, { profile with languagePreference = language });
      };
    };
  };

  public query ({ caller }) func getLanguagePreference() : async ?Language {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can access language preference");
    };
    switch (userProfiles.get(caller)) {
      case null { null };
      case (?profile) { ?profile.languagePreference };
    };
  };

  // ── Moderation ─────────────────────────────────────────────────────────────

  public shared ({ caller }) func reportContent(report : ContentReport) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can report content");
    };
    if (report.reporter != caller) { Runtime.trap("Unauthorized: Reporter must match authenticated user") };
    contentReports.add(report.id, report);
  };

  public query ({ caller }) func getContentReports() : async [ContentReport] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can view content reports");
    };
    contentReports.values().toArray();
  };

  public query ({ caller }) func getMyReports() : async [ContentReport] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view their reports");
    };
    contentReports.values().filter(func(r) { r.reporter == caller }).toArray();
  };

  public shared ({ caller }) func updateReportStatus(reportId : Text, status : ReportStatus, moderatorNotes : ?Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can update report status");
    };
    switch (contentReports.get(reportId)) {
      case null { Runtime.trap("Report not found") };
      case (?report) {
        contentReports.add(reportId, { report with status; moderatorNotes });
      };
    };
  };

  public shared ({ caller }) func createModerationAction(action : ModerationAction) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can create moderation actions");
    };
    if (action.moderator != caller) { Runtime.trap("Unauthorized: Moderator must match authenticated user") };
    moderationActions.add(action.id, action);
  };

  public query ({ caller }) func getModerationActions() : async [ModerationAction] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can view moderation actions");
    };
    moderationActions.values().toArray();
  };

  public shared ({ caller }) func muteUser(userToMute : Principal) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can mute others");
    };
    if (caller == userToMute) { Runtime.trap("Cannot mute yourself") };
    let current = switch (mutedUsers.get(caller)) {
      case null { [] };
      case (?existing) { existing };
    };
    if (current.find<Principal>(func(p) { p == userToMute }) == null) {
      mutedUsers.add(caller, current.concat([userToMute]));
    };
  };

  public shared ({ caller }) func unmuteUser(userToUnmute : Principal) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can unmute others");
    };
    switch (mutedUsers.get(caller)) {
      case null {};
      case (?current) {
        mutedUsers.add(caller, current.filter<Principal>(func(p) { p != userToUnmute }));
      };
    };
  };

  public shared ({ caller }) func banUser(userToBan : Principal) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can ban users");
    };
    bannedUsers.add(userToBan, true);
  };

  public shared ({ caller }) func unbanUser(userToUnban : Principal) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can unban users");
    };
    bannedUsers.remove(userToUnban);
  };

  // ── Co-Streaming ───────────────────────────────────────────────────────────

  public shared ({ caller }) func sendCoStreamInvitation(invitation : CoStreamInvitation) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can send co-stream invitations");
    };
    if (invitation.inviter != caller) { Runtime.trap("Unauthorized: Inviter must match authenticated user") };
    switch (userProfiles.get(caller)) {
      case null { Runtime.trap("User profile not found") };
      case (?profile) {
        if (not profile.isVerifiedCreator) { Runtime.trap("Unauthorized: Only verified creators can send co-stream invitations") };
      };
    };
    switch (userProfiles.get(invitation.invitee)) {
      case null { Runtime.trap("Invitee profile not found") };
      case (?profile) {
        if (not profile.isVerifiedCreator) { Runtime.trap("Unauthorized: Can only invite verified creators to co-stream") };
      };
    };
    coStreamInvitations.add(invitation.id, invitation);
  };

  public shared ({ caller }) func acceptCoStreamInvitation(invitationId : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can accept co-stream invitations");
    };
    switch (coStreamInvitations.get(invitationId)) {
      case null { Runtime.trap("Invitation not found") };
      case (?invitation) {
        if (invitation.invitee != caller) { Runtime.trap("Unauthorized: Only the invitee can accept the invitation") };
        switch (userProfiles.get(caller)) {
          case null { Runtime.trap("User profile not found") };
          case (?profile) {
            if (not profile.isVerifiedCreator) { Runtime.trap("Unauthorized: Only verified creators can accept co-stream invitations") };
          };
        };
        coStreamInvitations.add(invitationId, { invitation with status = #accepted });
      };
    };
  };

  public shared ({ caller }) func declineCoStreamInvitation(invitationId : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can decline co-stream invitations");
    };
    switch (coStreamInvitations.get(invitationId)) {
      case null { Runtime.trap("Invitation not found") };
      case (?invitation) {
        if (invitation.invitee != caller) { Runtime.trap("Unauthorized: Only the invitee can decline the invitation") };
        coStreamInvitations.add(invitationId, { invitation with status = #declined });
      };
    };
  };

  public shared ({ caller }) func cancelCoStreamInvitation(invitationId : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can cancel co-stream invitations");
    };
    switch (coStreamInvitations.get(invitationId)) {
      case null { Runtime.trap("Invitation not found") };
      case (?invitation) {
        if (invitation.inviter != caller) { Runtime.trap("Unauthorized: Only the inviter can cancel the invitation") };
        coStreamInvitations.add(invitationId, { invitation with status = #cancelled });
      };
    };
  };

  public query ({ caller }) func getCoStreamInvitations() : async [CoStreamInvitation] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view co-stream invitations");
    };
    coStreamInvitations.values().filter(func(i) { i.inviter == caller or i.invitee == caller }).toArray();
  };

  // ── Game Categories ────────────────────────────────────────────────────────

  private func seedGameData() {
    let now = Time.now();
    // Seed games
    let seedGames : [Game] = [
      { id = "fortnite"; name = "Fortnite"; category = "gaming"; isTrending = true; isNewRelease = false; popularityScore = 95; lastUpdated = now },
      { id = "minecraft"; name = "Minecraft"; category = "gaming"; isTrending = true; isNewRelease = false; popularityScore = 92; lastUpdated = now },
      { id = "valorant"; name = "Valorant"; category = "gaming"; isTrending = true; isNewRelease = false; popularityScore = 90; lastUpdated = now },
      { id = "leagueoflegends"; name = "League of Legends"; category = "gaming"; isTrending = true; isNewRelease = false; popularityScore = 88; lastUpdated = now },
      { id = "callofduty"; name = "Call of Duty"; category = "gaming"; isTrending = true; isNewRelease = false; popularityScore = 87; lastUpdated = now },
      { id = "gtav"; name = "GTA V"; category = "gaming"; isTrending = true; isNewRelease = false; popularityScore = 85; lastUpdated = now },
      { id = "apexlegends"; name = "Apex Legends"; category = "gaming"; isTrending = true; isNewRelease = false; popularityScore = 83; lastUpdated = now },
      { id = "cs2"; name = "CS2"; category = "gaming"; isTrending = true; isNewRelease = false; popularityScore = 82; lastUpdated = now },
      { id = "rocketleague"; name = "Rocket League"; category = "gaming"; isTrending = true; isNewRelease = false; popularityScore = 80; lastUpdated = now },
      { id = "overwatch2"; name = "Overwatch 2"; category = "gaming"; isTrending = true; isNewRelease = false; popularityScore = 79; lastUpdated = now },
      { id = "pubg"; name = "PUBG"; category = "gaming"; isTrending = false; isNewRelease = false; popularityScore = 77; lastUpdated = now },
      { id = "dota2"; name = "Dota 2"; category = "gaming"; isTrending = false; isNewRelease = false; popularityScore = 76; lastUpdated = now },
      { id = "diablo4"; name = "Diablo IV"; category = "gaming"; isTrending = true; isNewRelease = false; popularityScore = 75; lastUpdated = now },
      { id = "worldofwarcraft"; name = "World of Warcraft"; category = "mmo"; isTrending = false; isNewRelease = false; popularityScore = 74; lastUpdated = now },
      { id = "eldenring"; name = "Elden Ring"; category = "rpg"; isTrending = true; isNewRelease = false; popularityScore = 73; lastUpdated = now },
      { id = "pokemon"; name = "Pokémon"; category = "rpg"; isTrending = true; isNewRelease = false; popularityScore = 72; lastUpdated = now },
      { id = "fifasoccer"; name = "EA FC 24"; category = "sports"; isTrending = true; isNewRelease = true; popularityScore = 71; lastUpdated = now },
      { id = "nba2k"; name = "NBA 2K24"; category = "sports"; isTrending = false; isNewRelease = true; popularityScore = 70; lastUpdated = now },
      { id = "madden"; name = "Madden NFL 24"; category = "sports"; isTrending = false; isNewRelease = true; popularityScore = 68; lastUpdated = now },
      { id = "thewitcher3"; name = "The Witcher 3"; category = "rpg"; isTrending = false; isNewRelease = false; popularityScore = 67; lastUpdated = now },
      { id = "cyberpunk2077"; name = "Cyberpunk 2077"; category = "rpg"; isTrending = true; isNewRelease = false; popularityScore = 66; lastUpdated = now },
      { id = "starcraft2"; name = "StarCraft II"; category = "strategy"; isTrending = false; isNewRelease = false; popularityScore = 65; lastUpdated = now },
      { id = "hearthstone"; name = "Hearthstone"; category = "cardgame"; isTrending = false; isNewRelease = false; popularityScore = 64; lastUpdated = now },
      { id = "runescape"; name = "RuneScape"; category = "mmo"; isTrending = false; isNewRelease = false; popularityScore = 63; lastUpdated = now },
      { id = "finalfantasy14"; name = "Final Fantasy XIV"; category = "mmo"; isTrending = false; isNewRelease = false; popularityScore = 62; lastUpdated = now },
      { id = "halo"; name = "Halo Infinite"; category = "gaming"; isTrending = false; isNewRelease = false; popularityScore = 61; lastUpdated = now },
      { id = "destiny2"; name = "Destiny 2"; category = "gaming"; isTrending = false; isNewRelease = false; popularityScore = 60; lastUpdated = now },
      { id = "deadbydaylight"; name = "Dead by Daylight"; category = "gaming"; isTrending = false; isNewRelease = false; popularityScore = 59; lastUpdated = now },
      { id = "stardewvalley"; name = "Stardew Valley"; category = "indie"; isTrending = true; isNewRelease = false; popularityScore = 58; lastUpdated = now },
      { id = "hollowknight"; name = "Hollow Knight"; category = "indie"; isTrending = false; isNewRelease = false; popularityScore = 57; lastUpdated = now },
      { id = "celeste"; name = "Celeste"; category = "indie"; isTrending = false; isNewRelease = false; popularityScore = 56; lastUpdated = now },
      { id = "among us"; name = "Among Us"; category = "gaming"; isTrending = false; isNewRelease = false; popularityScore = 55; lastUpdated = now },
      { id = "fallguys"; name = "Fall Guys"; category = "gaming"; isTrending = false; isNewRelease = false; popularityScore = 54; lastUpdated = now },
      { id = "gearsofwar"; name = "Gears of War"; category = "gaming"; isTrending = false; isNewRelease = false; popularityScore = 53; lastUpdated = now },
      { id = "godofwar"; name = "God of War"; category = "rpg"; isTrending = false; isNewRelease = false; popularityScore = 52; lastUpdated = now },
      { id = "spiderman2"; name = "Spider-Man 2"; category = "gaming"; isTrending = true; isNewRelease = true; popularityScore = 51; lastUpdated = now },
      { id = "residentevil"; name = "Resident Evil 4"; category = "gaming"; isTrending = true; isNewRelease = false; popularityScore = 50; lastUpdated = now },
      { id = "streetfighter6"; name = "Street Fighter 6"; category = "fighting"; isTrending = true; isNewRelease = false; popularityScore = 49; lastUpdated = now },
      { id = "mortalkombat1"; name = "Mortal Kombat 1"; category = "fighting"; isTrending = true; isNewRelease = true; popularityScore = 48; lastUpdated = now },
      { id = "tekken8"; name = "Tekken 8"; category = "fighting"; isTrending = true; isNewRelease = true; popularityScore = 47; lastUpdated = now },
      { id = "splatoon3"; name = "Splatoon 3"; category = "gaming"; isTrending = false; isNewRelease = false; popularityScore = 46; lastUpdated = now },
      { id = "mariokart8"; name = "Mario Kart 8"; category = "gaming"; isTrending = false; isNewRelease = false; popularityScore = 45; lastUpdated = now },
      { id = "smashbros"; name = "Super Smash Bros. Ultimate"; category = "fighting"; isTrending = false; isNewRelease = false; popularityScore = 44; lastUpdated = now },
      { id = "zelda"; name = "Zelda: Tears of the Kingdom"; category = "rpg"; isTrending = true; isNewRelease = false; popularityScore = 43; lastUpdated = now },
      { id = "baldursgate3"; name = "Baldur's Gate 3"; category = "rpg"; isTrending = true; isNewRelease = true; popularityScore = 42; lastUpdated = now },
      { id = "starfield"; name = "Starfield"; category = "rpg"; isTrending = true; isNewRelease = true; popularityScore = 41; lastUpdated = now },
      { id = "palworld"; name = "Palworld"; category = "gaming"; isTrending = true; isNewRelease = true; popularityScore = 40; lastUpdated = now },
      { id = "helldivers2"; name = "Helldivers 2"; category = "gaming"; isTrending = true; isNewRelease = true; popularityScore = 39; lastUpdated = now },
      { id = "enshrouded"; name = "Enshrouded"; category = "gaming"; isTrending = true; isNewRelease = true; popularityScore = 38; lastUpdated = now },
      { id = "lethalcompany"; name = "Lethal Company"; category = "indie"; isTrending = true; isNewRelease = true; popularityScore = 37; lastUpdated = now },
      { id = "theforest2"; name = "Sons of the Forest"; category = "gaming"; isTrending = true; isNewRelease = false; popularityScore = 36; lastUpdated = now },
      { id = "7daystodie"; name = "7 Days to Die"; category = "gaming"; isTrending = false; isNewRelease = false; popularityScore = 35; lastUpdated = now },
    ];
    for (game in seedGames.values()) {
      games.add(game.id, game);
    };
    let gamingGames = seedGames.filter(func(g) { g.category == "gaming" });
    let rpgGames = seedGames.filter(func(g) { g.category == "rpg" });
    let sportsGames = seedGames.filter(func(g) { g.category == "sports" });
    let fightingGames = seedGames.filter(func(g) { g.category == "fighting" });
    let indieGames = seedGames.filter(func(g) { g.category == "indie" });
    let mmoGames = seedGames.filter(func(g) { g.category == "mmo" });
    let strategyGames = seedGames.filter(func(g) { g.category == "strategy" });
    let cardGames = seedGames.filter(func(g) { g.category == "cardgame" });
    // Seed categories
    gameCategories.add("gaming", { id = "gaming"; name = "Gaming"; games = gamingGames; isTrending = true; isNewRelease = false; popularityScore = 100; lastUpdated = now });
    gameCategories.add("irl", { id = "irl"; name = "IRL"; games = []; isTrending = true; isNewRelease = false; popularityScore = 90; lastUpdated = now });
    gameCategories.add("justchatting", { id = "justchatting"; name = "Just Chatting"; games = []; isTrending = true; isNewRelease = false; popularityScore = 88; lastUpdated = now });
    gameCategories.add("music", { id = "music"; name = "Music"; games = []; isTrending = true; isNewRelease = false; popularityScore = 80; lastUpdated = now });
    gameCategories.add("dj", { id = "dj"; name = "DJ"; games = []; isTrending = false; isNewRelease = false; popularityScore = 70; lastUpdated = now });
    gameCategories.add("creative", { id = "creative"; name = "Creative"; games = []; isTrending = false; isNewRelease = false; popularityScore = 65; lastUpdated = now });
    gameCategories.add("rpg", { id = "rpg"; name = "RPG"; games = rpgGames; isTrending = true; isNewRelease = false; popularityScore = 82; lastUpdated = now });
    gameCategories.add("sports", { id = "sports"; name = "Sports"; games = sportsGames; isTrending = true; isNewRelease = false; popularityScore = 78; lastUpdated = now });
    gameCategories.add("fighting", { id = "fighting"; name = "Fighting"; games = fightingGames; isTrending = true; isNewRelease = false; popularityScore = 75; lastUpdated = now });
    gameCategories.add("indie", { id = "indie"; name = "Indie"; games = indieGames; isTrending = true; isNewRelease = false; popularityScore = 72; lastUpdated = now });
    gameCategories.add("mmo", { id = "mmo"; name = "MMO"; games = mmoGames; isTrending = false; isNewRelease = false; popularityScore = 68; lastUpdated = now });
    gameCategories.add("strategy", { id = "strategy"; name = "Strategy"; games = strategyGames; isTrending = false; isNewRelease = false; popularityScore = 64; lastUpdated = now });
    gameCategories.add("cardgame", { id = "cardgame"; name = "Card Games"; games = cardGames; isTrending = false; isNewRelease = false; popularityScore = 60; lastUpdated = now });
    gameCategories.add("talkshows", { id = "talkshows"; name = "Talk Shows & Podcasts"; games = []; isTrending = false; isNewRelease = false; popularityScore = 58; lastUpdated = now });
    gameCategories.add("asmr", { id = "asmr"; name = "ASMR"; games = []; isTrending = true; isNewRelease = false; popularityScore = 55; lastUpdated = now });
    gameCategories.add("cooking", { id = "cooking"; name = "Food & Drink"; games = []; isTrending = false; isNewRelease = false; popularityScore = 52; lastUpdated = now });
    gameCategories.add("fitness", { id = "fitness"; name = "Fitness & Health"; games = []; isTrending = false; isNewRelease = false; popularityScore = 50; lastUpdated = now });
    gameCategories.add("travel", { id = "travel"; name = "Travel & Outdoors"; games = []; isTrending = false; isNewRelease = false; popularityScore = 48; lastUpdated = now });
    gameCategories.add("art", { id = "art"; name = "Art"; games = []; isTrending = false; isNewRelease = false; popularityScore = 46; lastUpdated = now });
    gameCategories.add("scitech", { id = "scitech"; name = "Science & Technology"; games = []; isTrending = false; isNewRelease = false; popularityScore = 44; lastUpdated = now });
    gameCategories.add("animals", { id = "animals"; name = "Animals, Aquariums & Zoos"; games = []; isTrending = false; isNewRelease = false; popularityScore = 42; lastUpdated = now });
    gameCategories.add("tabletop", { id = "tabletop"; name = "Tabletop RPGs"; games = []; isTrending = false; isNewRelease = false; popularityScore = 40; lastUpdated = now });
    gameCategories.add("esports", { id = "esports"; name = "Esports"; games = gamingGames; isTrending = true; isNewRelease = false; popularityScore = 85; lastUpdated = now });
    gameCategories.add("watchparty", { id = "watchparty"; name = "Watch Parties"; games = []; isTrending = false; isNewRelease = false; popularityScore = 38; lastUpdated = now });
    gameCategories.add("softwaresandapps", { id = "softwaresandapps"; name = "Software & Apps"; games = []; isTrending = false; isNewRelease = false; popularityScore = 36; lastUpdated = now });
  };

  public shared ({ caller }) func initializeGameCategories() : async () {
    if (gameCategoriesInitialized) { return };
    seedGameData();
    gameCategoriesInitialized := true;
  };

  public shared ({ caller }) func addGameCategory(category : GameCategory) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can add game categories");
    };
    gameCategories.add(category.id, category);
  };

  public shared ({ caller }) func updateGameCategory(category : GameCategory) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can update game categories");
    };
    gameCategories.add(category.id, category);
  };

  public shared ({ caller }) func deleteGameCategory(categoryId : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can delete game categories");
    };
    gameCategories.remove(categoryId);
  };

  public query func getGameCategories() : async [GameCategory] {
    gameCategories.values().toArray();
  };

  public shared func getGameCategoriesWithSeed() : async [GameCategory] {
    if (not gameCategoriesInitialized) {
      seedGameData();
      gameCategoriesInitialized := true;
    };
    gameCategories.values().toArray();
  };

  public shared ({ caller }) func addGame(game : Game) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can add games");
    };
    games.add(game.id, game);
  };

  public shared ({ caller }) func updateGame(game : Game) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can update games");
    };
    games.add(game.id, game);
  };

  public shared ({ caller }) func deleteGame(gameId : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can delete games");
    };
    games.remove(gameId);
  };

  public query func getGames() : async [Game] {
    games.values().toArray();
  };

  // ── Invite Links ───────────────────────────────────────────────────────────

  public shared ({ caller }) func generateInviteCode() : async Text {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can generate invite codes");
    };
    let blob = await Random.blob();
    let code = InviteLinksModule.generateUUID(blob);
    InviteLinksModule.generateInviteCode(inviteState, code);
    code;
  };

  public shared func submitRSVP(name : Text, attending : Bool, inviteCode : Text) : async () {
    InviteLinksModule.submitRSVP(inviteState, name, attending, inviteCode);
  };

  public query ({ caller }) func getAllRSVPs() : async [InviteLinksModule.RSVP] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can view RSVPs");
    };
    InviteLinksModule.getAllRSVPs(inviteState);
  };

  public query ({ caller }) func getInviteCodes() : async [InviteLinksModule.InviteCode] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can view invite codes");
    };
    InviteLinksModule.getInviteCodes(inviteState);
  };

  // ── AI Auto-Clips ──────────────────────────────────────────────────────────

  public shared ({ caller }) func createStreamClip(
    streamId : Text,
    startTime : Int,
    endTime : Int,
    title : Text,
    clipUrl : Text
  ) : async { #ok : Text; #err : Text } {
    // Only the stream's streamer or a caller in the streamer's approved clip mod list may create a clip
    switch (liveStreams.get(streamId)) {
      case null {
        // Stream not found – fall through to a permissive check so non-live clips still work
        if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
          return #err("Unauthorized: Only users can create stream clips");
        };
      };
      case (?stream) {
        let isStreamer = stream.streamer == caller;
        let approvedMods : [Principal] = switch (clipModerators.get(stream.streamer)) {
          case (?mods) { mods };
          case null { [] };
        };
        let isMod = approvedMods.find<Principal>(func(p) { p == caller }) != null;
        if (not isStreamer and not isMod) {
          return #err("Unauthorized: Only the streamer or their approved clip mods may create clips");
        };
      };
    };
    // Algorithmic hype score: base from viewerCount + engagement
    let hypeScore = switch (liveStreams.get(streamId)) {
      case null { 10 };
      case (?stream) {
        let chatFactor = if (stream.chatMessages.size() > 50) { 10 } else { stream.chatMessages.size() / 5 };
        let engagementBoost = stream.engagementScore / 20;
        chatFactor * 10 + engagementBoost * 5;
      };
    };
    let clipId = streamId # "-" # caller.toText() # "-" # Time.now().toText();
    let clip : StreamClip = {
      id = clipId;
      streamId;
      startTime;
      endTime;
      title;
      hypeScore;
      clipUrl;
      creatorId = caller;
      shareCount = 0;
      createdAt = Time.now();
    };
    streamClips.add(clipId, clip);
    #ok(clipId);
  };


  public shared ({ caller }) func updateClipMods(approvedMods : [Principal]) : async { #ok; #err : Text } {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      return #err("Unauthorized: Only users can manage clip moderators");
    };
    clipModerators.add(caller, approvedMods);
    #ok(());
  };

  public query func getClipMods(streamer : Principal) : async [Principal] {
    switch (clipModerators.get(streamer)) {
      case (?mods) { mods };
      case null { [] };
    };
  };
  public query func getStreamClips(streamId : Text) : async [StreamClip] {
    streamClips.values().filter(func(c) { c.streamId == streamId }).toArray();
  };

  public query func getCreatorClips(creatorId : Principal) : async [StreamClip] {
    streamClips.values().filter(func(c) { c.creatorId == creatorId }).toArray();
  };

  public query func getAllClips() : async [StreamClip] {
    let all = streamClips.values().toArray();
    all.sort(func(a, b) {
      if (a.hypeScore > b.hypeScore) { #less }
      else if (a.hypeScore < b.hypeScore) { #greater }
      else { #equal }
    });
  };

  public shared ({ caller }) func shareClip(clipId : Text) : async { #ok; #err : Text } {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      return #err("Unauthorized: Only users can share clips");
    };
    switch (streamClips.get(clipId)) {
      case null { #err("Clip not found") };
      case (?clip) {
        streamClips.add(clipId, { clip with shareCount = clip.shareCount + 1 });
        #ok(());
      };
    };
  };

  public shared ({ caller }) func deleteClip(clipId : Text) : async { #ok; #err : Text } {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      return #err("Unauthorized: Only users can delete clips");
    };
    switch (streamClips.get(clipId)) {
      case null { #err("Clip not found") };
      case (?clip) {
        if (clip.creatorId != caller and not AccessControl.isAdmin(accessControlState, caller)) {
          return #err("Unauthorized: Can only delete your own clips or be an admin");
        };
        streamClips.remove(clipId);
        #ok(());
      };
    };
  };

  // ── Loyalty / Rewards ──────────────────────────────────────────────────────

  private func calculateTier(points : Nat) : LoyaltyTier {
    if (points >= 10000) { #platinum }
    else if (points >= 2000) { #gold }
    else if (points >= 500) { #silver }
    else { #bronze };
  };

  private func ensureLoyaltyProfile(userId : Principal) : UserLoyalty {
    switch (userLoyalty.get(userId)) {
      case (?existing) { existing };
      case null {
        let fresh : UserLoyalty = {
          userId;
          points = 0;
          tier = #bronze;
          totalWatchSeconds = 0;
          totalLikes = 0;
          totalComments = 0;
          totalShares = 0;
        };
        userLoyalty.add(userId, fresh);
        fresh;
      };
    };
  };

  public query func getLoyaltyProfile(userId : Principal) : async ?UserLoyalty {
    userLoyalty.get(userId);
  };

  public query ({ caller }) func getCallerLoyalty() : async ?UserLoyalty {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view loyalty profiles");
    };
    userLoyalty.get(caller);
  };

  public shared ({ caller }) func addWatchPoints(seconds : Nat) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can earn watch points");
    };
    let profile = ensureLoyaltyProfile(caller);
    let earned = seconds / 60;
    let newPoints = profile.points + earned;
    userLoyalty.add(caller, {
      profile with
      points = newPoints;
      tier = calculateTier(newPoints);
      totalWatchSeconds = profile.totalWatchSeconds + seconds;
    });
  };

  public shared ({ caller }) func recordLoyaltyLike() : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can record loyalty likes");
    };
    let profile = ensureLoyaltyProfile(caller);
    let newPoints = profile.points + 2;
    userLoyalty.add(caller, {
      profile with
      points = newPoints;
      tier = calculateTier(newPoints);
      totalLikes = profile.totalLikes + 1;
    });
  };

  public shared ({ caller }) func recordLoyaltyComment() : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can record loyalty comments");
    };
    let profile = ensureLoyaltyProfile(caller);
    let newPoints = profile.points + 3;
    userLoyalty.add(caller, {
      profile with
      points = newPoints;
      tier = calculateTier(newPoints);
      totalComments = profile.totalComments + 1;
    });
  };

  public shared ({ caller }) func recordLoyaltyShare() : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can record loyalty shares");
    };
    let profile = ensureLoyaltyProfile(caller);
    let newPoints = profile.points + 4;
    userLoyalty.add(caller, {
      profile with
      points = newPoints;
      tier = calculateTier(newPoints);
      totalShares = profile.totalShares + 1;
    });
  };

  // ── Watch Parties ──────────────────────────────────────────────────────────

  public shared ({ caller }) func createWatchParty(
    contentId : Text,
    contentType : Text,
    title : Text
  ) : async { #ok : Text; #err : Text } {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      return #err("Unauthorized: Only users can create watch parties");
    };
    let partyId = "party-" # caller.toText() # "-" # Time.now().toText();
    let party : WatchParty = {
      id = partyId;
      hostId = caller;
      contentId;
      contentType;
      title;
      isLive = true;
      participants = [caller];
      createdAt = Time.now();
    };
    watchParties.add(partyId, party);
    #ok(partyId);
  };

  public query func getWatchParty(partyId : Text) : async ?WatchParty {
    watchParties.get(partyId);
  };

  public shared ({ caller }) func joinWatchParty(partyId : Text) : async { #ok; #err : Text } {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      return #err("Unauthorized: Only users can join watch parties");
    };
    switch (watchParties.get(partyId)) {
      case null { #err("Watch party not found") };
      case (?party) {
        if (not party.isLive) { return #err("Watch party is no longer active") };
        if (party.participants.find<Principal>(func(p) { p == caller }) != null) {
          return #ok(());
        };
        watchParties.add(partyId, { party with participants = party.participants.concat([caller]) });
        #ok(());
      };
    };
  };

  public shared ({ caller }) func leaveWatchParty(partyId : Text) : async { #ok; #err : Text } {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      return #err("Unauthorized: Only users can leave watch parties");
    };
    switch (watchParties.get(partyId)) {
      case null { #err("Watch party not found") };
      case (?party) {
        watchParties.add(partyId, {
          party with participants = party.participants.filter<Principal>(func(p) { p != caller })
        });
        #ok(());
      };
    };
  };

  public shared ({ caller }) func endWatchParty(partyId : Text) : async { #ok; #err : Text } {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      return #err("Unauthorized: Only users can end watch parties");
    };
    switch (watchParties.get(partyId)) {
      case null { #err("Watch party not found") };
      case (?party) {
        if (party.hostId != caller) {
          return #err("Unauthorized: Only the host can end the watch party");
        };
        watchParties.add(partyId, { party with isLive = false });
        #ok(());
      };
    };
  };

  public query func getActiveWatchParties() : async [WatchParty] {
    watchParties.values().filter(func(p) { p.isLive }).toArray();
  };

  // ── Simulcast ──────────────────────────────────────────────────────────────

  public shared ({ caller }) func saveSimulcastConfig(
    twitchKey : Text,
    youtubeKey : Text,
    kickKey : Text,
    enableTwitch : Bool,
    enableYoutube : Bool,
    enableKick : Bool
  ) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save simulcast configs");
    };
    simulcastConfigs.add(caller, {
      userId = caller;
      twitchKey;
      youtubeKey;
      kickKey;
      enableTwitch;
      enableYoutube;
      enableKick;
    });
  };

  public query ({ caller }) func getSimulcastConfig() : async ?SimulcastConfig {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view simulcast configs");
    };
    simulcastConfigs.get(caller);
  };

  // ── AI Stream Assistant ────────────────────────────────────────────────────

  public query func getStreamAssistantData(streamId : Text) : async ?StreamAssistantData {
    streamAssistantData.get(streamId);
  };

  public shared ({ caller }) func generateStreamAssistantData(streamId : Text) : async StreamAssistantData {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can generate stream assistant data");
    };
    let stream = switch (liveStreams.get(streamId)) {
      case null { Runtime.trap("Stream not found") };
      case (?s) { s };
    };
    let chatCount = stream.chatMessages.size();
    let engagementScore = stream.engagementScore;
    let viewerCount = stream.viewerCount;

    // Algorithmic scoring
    let computedEngagement = (viewerCount * 10 + chatCount * 5 + engagementScore) / 3;
    let burnoutRisk = if (chatCount > 200) { 80 } else if (chatCount > 100) { 50 } else { 20 };
    let lowAlerts : [Text] = if (chatCount < 5 and viewerCount > 10) {
      ["Low chat activity — consider asking viewers a question"]
    } else { [] };
    let polls : [Text] = if (viewerCount > 20) {
      ["What should we play next?", "Rate this stream 1-10!"]
    } else { ["What brought you here today?"] };
    let bottlenecks : [Text] = if (viewerCount < 10) {
      ["Low viewer count — promote on social media"]
    } else { [] };
    let suggestedTags : [Text] = switch (stream.category) {
      case (#gaming) { ["gaming", "live", "nexus"] };
      case (#irl) { ["irl", "live", "nexus"] };
      case (#dj) { ["dj", "music", "live"] };
      case (#justChatting) { ["talk", "chill", "live"] };
    };
    let toxAlertCount = switch (toxicityAlerts.get(streamId)) {
      case null { 0 };
      case (?alerts) { alerts.size() };
    };
    let data : StreamAssistantData = {
      streamId;
      suggestedTitle = stream.title # " | Live on Nexus";
      suggestedTags;
      engagementScore = computedEngagement;
      peakViewers = viewerCount;
      lowEngagementAlerts = lowAlerts;
      pollSuggestions = polls;
      toxicityAlerts = toxAlertCount;
      burnoutRiskScore = burnoutRisk;
      growthBottlenecks = bottlenecks;
      generatedAt = Time.now();
    };
    streamAssistantData.add(streamId, data);
    data;
  };

  public shared ({ caller }) func recordToxicityAlert(streamId : Text, message : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can record toxicity alerts");
    };
    let current = switch (toxicityAlerts.get(streamId)) {
      case null { [] };
      case (?existing) { existing };
    };
    toxicityAlerts.add(streamId, current.concat([message]));
  };
  // ── Reactions ─────────────────────────────────────────────────────────────

  public shared(msg) func addReaction(contentId : Text, contentType : Text, reactionType : ReactionType) : async () {
    let caller = msg.caller;
    if (caller.isAnonymous()) { return };
    let key = contentType # ":" # contentId;
    let userReactions = switch (reactions.get(key)) {
      case (?m) m;
      case null Map.empty<Principal, ReactionType>()
    };
    userReactions.add(caller, reactionType);
    reactions.add(key, userReactions);
  };

  public shared(msg) func removeReaction(contentId : Text, contentType : Text) : async () {
    let caller = msg.caller;
    if (caller.isAnonymous()) { return };
    let key = contentType # ":" # contentId;
    switch (reactions.get(key)) {
      case (?userReactions) {
        userReactions.remove(caller);
        reactions.add(key, userReactions);
      };
      case null {};
    };
  };

  public query func getReactions(contentId : Text, contentType : Text) : async [(Text, Nat)] {
    let key = contentType # ":" # contentId;
    switch (reactions.get(key)) {
      case null { [] };
      case (?userReactions) {
        var likes = 0; var loves = 0; var hahas = 0; var wows = 0; var sads = 0; var angrys = 0;
        for ((_, r) in userReactions.entries()) {
          switch r {
            case (#like) { likes += 1 };
            case (#love) { loves += 1 };
            case (#haha) { hahas += 1 };
            case (#wow) { wows += 1 };
            case (#sad) { sads += 1 };
            case (#angry) { angrys += 1 };
          };
        };
        [("like", likes), ("love", loves), ("haha", hahas), ("wow", wows), ("sad", sads), ("angry", angrys)]
      };
    };
  };

  public query func getMyReaction(contentId : Text, contentType : Text, userId : Principal) : async ?Text {
    let key = contentType # ":" # contentId;
    switch (reactions.get(key)) {
      case null { null };
      case (?userReactions) {
        switch (userReactions.get(userId)) {
          case null { null };
          case (?#like) { ?("like") };
          case (?#love) { ?("love") };
          case (?#haha) { ?("haha") };
          case (?#wow) { ?("wow") };
          case (?#sad) { ?("sad") };
          case (?#angry) { ?("angry") };
        };
      };
    };
  };

  // ── Share Counts ───────────────────────────────────────────────────────────

  public shared(msg) func shareContent(contentId : Text, contentType : Text) : async Nat {
    let caller = msg.caller;
    if (caller.isAnonymous()) { return 0 };
    let key = contentType # ":" # contentId;
    let current = switch (shareCounts.get(key)) {
      case (?n) n;
      case null 0;
    };
    let newCount = current + 1;
    shareCounts.add(key, newCount);
    newCount;
  };

  public query func getShareCount(contentId : Text, contentType : Text) : async Nat {
    let key = contentType # ":" # contentId;
    switch (shareCounts.get(key)) {
      case (?n) n;
      case null 0;
    };
  };
  // ── Rich Chat Messages ───────────────────────────────────────────────────

  public shared(msg) func sendRichChatMessage(streamId : Text, username : Text, content : Text, badgeTier : ?Text) : async { #ok : Text; #rateLimited; #err : Text } {
    let caller = msg.caller;
    if (caller.isAnonymous()) { return #err("Not authenticated") };
    if (content.size() == 0 or content.size() > 500) {
      return #err("Message must be 1-500 characters");
    };
    // Rate limit: max 10 messages per 60-second window (60_000_000_000 ns)
    let now = Time.now();
    let windowNs : Int = 60_000_000_000;
    let maxPerWindow : Nat = 10;
    let (windowStart, count) = switch (chatRateLimit.get(caller)) {
      case (?pair) pair;
      case null (now, 0);
    };
    let newCount : Nat = if (now - windowStart < windowNs) {
      if (count >= maxPerWindow) { return #rateLimited };
      count + 1;
    } else {
      1;
    };
    let newWindowStart : Int = if (now - windowStart < windowNs) { windowStart } else { now };
    chatRateLimit.add(caller, (newWindowStart, newCount));
    // Store message
    let msgId = streamId # "-" # now.toText() # "-" # caller.toText();
    let newMsg : RichChatMsg = {
      id = msgId;
      streamId = streamId;
      sender = caller;
      username = username;
      content = content;
      timestamp = now;
      badgeTier = badgeTier;
    };
    let existing = switch (richChatMessages.get(streamId)) {
      case (?lst) lst;
      case null List.empty<RichChatMsg>();
    };
    existing.add(newMsg);
    richChatMessages.add(streamId, existing);
    #ok(msgId);
  };

  public query func getRichChatMessages(streamId : Text, limit : Nat) : async [RichChatMsg] {
    switch (richChatMessages.get(streamId)) {
      case null { [] };
      case (?lst) {
        let total = lst.size();
        let actualLimit = if (limit == 0 or limit > total) { total } else { limit };
        let startIndex : Int = total - actualLimit;
        lst.sliceToArray(startIndex, total);
      };
    };
  };

  // ── Contact / Licensing / Partnership Inquiries ──────────────────────────

  public shared func submitContactInquiry(
    name        : Text,
    email       : Text,
    company     : Text,
    inquiryType : Text,
    message     : Text,
  ) : async Nat {
    if (name.size() == 0)    { Runtime.trap("Name is required") };
    if (email.size() == 0)   { Runtime.trap("Email is required") };
    if (message.size() == 0) { Runtime.trap("Message is required") };
    let id = nextContactInquiryId;
    nextContactInquiryId += 1;
    let inquiry : ContactInquiry = {
      id;
      submitterName = name;
      email;
      company;
      inquiryType;
      message;
      createdAt = Time.now();
    };
    contactInquiries.add(id, inquiry);
    id;
  };

  public query func getContactInquiries() : async [ContactInquiry] {
    contactInquiries.values().toArray();
  };

  public query func getRichChatMessageCount(streamId : Text) : async Nat {
    switch (richChatMessages.get(streamId)) {
      case null 0;
      case (?lst) lst.size();
    };
  };
};
