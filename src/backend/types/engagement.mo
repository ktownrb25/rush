import Map "mo:core/Map";
import List "mo:core/List";
import Principal "mo:core/Principal";

module {
  /// Per-viewer engagement record for a single live stream.
  public type ViewerEngagement = {
    streamId     : Text;
    viewer       : Principal;
    username     : Text;
    watchSeconds : Nat;
    interactions : Nat;
    score        : Nat;   // watchSeconds*2 + interactions*10
  };

  /// A custom emote uploaded by a group moderator/creator.
  public type GroupEmote = {
    id          : Text;
    groupId     : Text;
    name        : Text;
    storageId   : Text;
    uploadedBy  : Principal;
    timestamp   : Int;
  };

  /// A custom badge that can be assigned to group members.
  public type GroupBadge = {
    id          : Text;
    groupId     : Text;
    name        : Text;
    description : Text;
    storageId   : Text;
    assignedTo  : [Principal];
    uploadedBy  : Principal;
    timestamp   : Int;
  };

  /// stream id → (viewer Principal → ViewerEngagement)
  public type ViewerEngagementStore = Map.Map<Text, Map.Map<Principal, ViewerEngagement>>;

  /// group id → list of GroupEmotes
  public type GroupEmoteStore = Map.Map<Text, List.List<GroupEmote>>;

  /// group id → list of GroupBadges
  public type GroupBadgeStore = Map.Map<Text, List.List<GroupBadge>>;
};
