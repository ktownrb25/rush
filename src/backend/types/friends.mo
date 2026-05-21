import Map "mo:core/Map";
import List "mo:core/List";

module {
  /// Relationship status between the caller and another user.
  public type FriendStatus = {
    #none;
    #pendingOutgoing;
    #pendingIncoming;
    #friends;
  };

  /// An incoming friend request as seen by the recipient.
  public type FriendRequest = {
    from : Principal;
    timestamp : Int;
    fromUsername : Text;
    fromAvatarUrl : Text;
  };

  /// A confirmed friend entry with profile info and last-activity timestamp.
  public type FriendInfo = {
    principal : Principal;
    username : Text;
    avatarUrl : Text;
    lastActivity : Int;
    displayName : Text;
  };

  /// Opaque map: recipient Principal → List of pending FriendRequests from others.
  public type FriendRequestStore = Map.Map<Principal, List.List<FriendRequest>>;

  /// Opaque map: user Principal → List of confirmed friend Principals.
  public type FriendStore = Map.Map<Principal, List.List<Principal>>;
};
