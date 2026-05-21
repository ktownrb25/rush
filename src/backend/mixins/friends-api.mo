import AccessControl "mo:caffeineai-authorization/access-control";
import Runtime "mo:core/Runtime";
import Time "mo:core/Time";
import FriendTypes "../types/friends";
import FriendLib "../lib/friends";

/// Exposes the public friends API as a mixin.
///
/// Injected state:
///   friendRequestStore — recipient Principal → pending FriendRequests
///   friendStore        — user Principal → confirmed friend Principals
///   accessControlState — authorization state from MixinAuthorization
///   profileLookup      — closure to resolve a Principal to profile data
mixin (
  friendRequestStore : FriendTypes.FriendRequestStore,
  friendStore : FriendTypes.FriendStore,
  accessControlState : AccessControl.AccessControlState,
  profileLookup : Principal -> ?(Text, Text, Text, Int),
) {

  /// Send a friend request from the caller to `toUser`.
  public shared ({ caller }) func sendFriendRequest(toUser : Principal) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can send friend requests");
    };
    if (caller == toUser) { Runtime.trap("Cannot send a friend request to yourself") };
    // Resolve caller's profile info for the request record
    let (callerUsername, callerAvatarUrl) = switch (profileLookup(caller)) {
      case null { ("Unknown", "") };
      case (?(username, avatarUrl, _, _)) { (username, avatarUrl) };
    };
    FriendLib.sendFriendRequest(
      friendRequestStore,
      caller,
      toUser,
      callerUsername,
      callerAvatarUrl,
      Time.now(),
    );
  };

  /// Accept an incoming friend request from `fromUser`.
  public shared ({ caller }) func acceptFriendRequest(fromUser : Principal) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can accept friend requests");
    };
    FriendLib.acceptFriendRequest(friendRequestStore, friendStore, caller, fromUser);
  };

  /// Decline an incoming friend request from `fromUser`.
  public shared ({ caller }) func declineFriendRequest(fromUser : Principal) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can decline friend requests");
    };
    FriendLib.declineFriendRequest(friendRequestStore, caller, fromUser);
  };

  /// Remove a confirmed friend.
  public shared ({ caller }) func removeFriend(user : Principal) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can remove friends");
    };
    FriendLib.removeFriend(friendStore, caller, user);
  };

  /// Return all pending incoming friend requests for the caller.
  public query ({ caller }) func getFriendRequests() : async [FriendTypes.FriendRequest] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view friend requests");
    };
    FriendLib.getFriendRequests(friendRequestStore, caller);
  };

  /// Return all confirmed friends of the caller with profile info.
  public query ({ caller }) func getFriendsList() : async [FriendTypes.FriendInfo] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view their friends list");
    };
    FriendLib.getFriendsList(friendStore, caller, profileLookup);
  };

  /// Return the relationship status between the caller and `user`.
  public query ({ caller }) func getFriendStatus(user : Principal) : async FriendTypes.FriendStatus {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      return #none;
    };
    FriendLib.getFriendStatus(friendRequestStore, friendStore, caller, user);
  };
};
