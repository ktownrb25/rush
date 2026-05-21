import List "mo:core/List";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";
import FriendTypes "../types/friends";

module {
  public type FriendRequestStore = FriendTypes.FriendRequestStore;
  public type FriendStore = FriendTypes.FriendStore;
  public type FriendRequest = FriendTypes.FriendRequest;
  public type FriendInfo = FriendTypes.FriendInfo;
  public type FriendStatus = FriendTypes.FriendStatus;

  /// Add a pending friend request from `caller` to `toUser`.
  /// Traps if caller == toUser. Silently deduplicates if a request already exists.
  public func sendFriendRequest(
    requestStore : FriendRequestStore,
    caller : Principal,
    toUser : Principal,
    callerUsername : Text,
    callerAvatarUrl : Text,
    now : Int,
  ) : () {
    if (Principal.equal(caller, toUser)) {
      Runtime.trap("Cannot send a friend request to yourself");
    };
    let existing : List.List<FriendRequest> = switch (requestStore.get(toUser)) {
      case null { List.empty<FriendRequest>() };
      case (?list) { list };
    };
    // Deduplicate: only store one pending request per (caller → toUser) pair
    let alreadySent = existing.any(func(req : FriendRequest) : Bool {
      Principal.equal(req.from, caller)
    });
    if (not alreadySent) {
      let req : FriendRequest = {
        from = caller;
        timestamp = now;
        fromUsername = callerUsername;
        fromAvatarUrl = callerAvatarUrl;
      };
      existing.add(req);
      requestStore.add(toUser, existing);
    };
  };

  /// Move the pending incoming request from `fromUser` into both users' friend lists.
  /// Traps if no such pending request exists.
  public func acceptFriendRequest(
    requestStore : FriendRequestStore,
    friendStore : FriendStore,
    caller : Principal,
    fromUser : Principal,
  ) : () {
    let pendingList : List.List<FriendRequest> = switch (requestStore.get(caller)) {
      case null { Runtime.trap("No friend request from this user") };
      case (?list) { list };
    };
    let requestExists = pendingList.any(func(req : FriendRequest) : Bool {
      Principal.equal(req.from, fromUser)
    });
    if (not requestExists) {
      Runtime.trap("No friend request from this user");
    };
    // Remove the accepted request from the pending list
    let remaining = pendingList.filter(func(req : FriendRequest) : Bool {
      not Principal.equal(req.from, fromUser)
    });
    requestStore.add(caller, remaining);

    // Add to caller's friends
    let callerFriends : List.List<Principal> = switch (friendStore.get(caller)) {
      case null { List.empty<Principal>() };
      case (?list) { list };
    };
    let alreadyFriendsCaller = callerFriends.any(func(p : Principal) : Bool {
      Principal.equal(p, fromUser)
    });
    if (not alreadyFriendsCaller) {
      callerFriends.add(fromUser);
      friendStore.add(caller, callerFriends);
    };

    // Add to fromUser's friends (bidirectional)
    let fromUserFriends : List.List<Principal> = switch (friendStore.get(fromUser)) {
      case null { List.empty<Principal>() };
      case (?list) { list };
    };
    let alreadyFriendsFrom = fromUserFriends.any(func(p : Principal) : Bool {
      Principal.equal(p, caller)
    });
    if (not alreadyFriendsFrom) {
      fromUserFriends.add(caller);
      friendStore.add(fromUser, fromUserFriends);
    };
  };

  /// Remove the pending incoming request from `fromUser` without adding to friends.
  /// No-op if request does not exist.
  public func declineFriendRequest(
    requestStore : FriendRequestStore,
    caller : Principal,
    fromUser : Principal,
  ) : () {
    switch (requestStore.get(caller)) {
      case null {};
      case (?pendingList) {
        let remaining = pendingList.filter(func(req : FriendRequest) : Bool {
          not Principal.equal(req.from, fromUser)
        });
        requestStore.add(caller, remaining);
      };
    };
  };

  /// Remove `user` from `caller`'s friend list and `caller` from `user`'s friend list.
  /// No-op if they are not currently friends.
  public func removeFriend(
    friendStore : FriendStore,
    caller : Principal,
    user : Principal,
  ) : () {
    // Remove user from caller's list
    switch (friendStore.get(caller)) {
      case null {};
      case (?callerFriends) {
        let updated = callerFriends.filter(func(p : Principal) : Bool {
          not Principal.equal(p, user)
        });
        friendStore.add(caller, updated);
      };
    };
    // Remove caller from user's list
    switch (friendStore.get(user)) {
      case null {};
      case (?userFriends) {
        let updated = userFriends.filter(func(p : Principal) : Bool {
          not Principal.equal(p, caller)
        });
        friendStore.add(user, updated);
      };
    };
  };

  /// Return all pending incoming FriendRequests for `caller`.
  public func getFriendRequests(
    requestStore : FriendRequestStore,
    caller : Principal,
  ) : [FriendRequest] {
    switch (requestStore.get(caller)) {
      case null { [] };
      case (?list) { list.toArray() };
    };
  };

  /// Return FriendInfo for every confirmed friend of `caller`.
  /// `profileLookup` resolves a Principal to (username, avatarUrl, displayName, lastActivity).
  /// Friends whose profiles cannot be found are omitted from the result.
  public func getFriendsList(
    friendStore : FriendStore,
    caller : Principal,
    profileLookup : Principal -> ?(Text, Text, Text, Int),
  ) : [FriendInfo] {
    let friendPrincipals : List.List<Principal> = switch (friendStore.get(caller)) {
      case null { return [] };
      case (?list) { list };
    };
    let result = List.empty<FriendInfo>();
    for (p in friendPrincipals.values()) {
      switch (profileLookup(p)) {
        case null {};
        case (?(username, avatarUrl, displayName, lastActivity)) {
          result.add({
            principal = p;
            username;
            avatarUrl;
            lastActivity;
            displayName;
          });
        };
      };
    };
    result.toArray();
  };

  /// Return the FriendStatus between `caller` and `user`.
  public func getFriendStatus(
    requestStore : FriendRequestStore,
    friendStore : FriendStore,
    caller : Principal,
    user : Principal,
  ) : FriendStatus {
    // Check confirmed friendship
    switch (friendStore.get(caller)) {
      case (?callerFriends) {
        if (callerFriends.any(func(p : Principal) : Bool { Principal.equal(p, user) })) {
          return #friends;
        };
      };
      case null {};
    };
    // Check outgoing: caller sent request to user (request in user's pending list)
    switch (requestStore.get(user)) {
      case (?userPending) {
        if (userPending.any(func(req : FriendRequest) : Bool { Principal.equal(req.from, caller) })) {
          return #pendingOutgoing;
        };
      };
      case null {};
    };
    // Check incoming: user sent request to caller (request in caller's pending list)
    switch (requestStore.get(caller)) {
      case (?callerPending) {
        if (callerPending.any(func(req : FriendRequest) : Bool { Principal.equal(req.from, user) })) {
          return #pendingIncoming;
        };
      };
      case null {};
    };
    #none;
  };
};
