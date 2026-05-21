import Principal "mo:core/Principal";

module {
  public type VideoType = {
    #short;
    #long;
  };

  public type WatchHistoryEntry = {
    videoId : Text;
    watchedAt : Int;
    title : Text;
    thumbnailUrl : Text;
    videoType : VideoType;
    objectStorageId : ?Text;
  };

  public type StreamStats = {
    liveNow : Nat;
    totalViewers : Nat;
    allTimePeak : Nat;
  };

  public type FeaturedCreator = {
    principal : Principal;
    username : Text;
    avatarUrl : Text;
    followerCount : Nat;
    engagementScore : Nat;
    isLive : Bool;
    viewerCount : Nat;
  };
};
