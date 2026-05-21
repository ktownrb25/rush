import AccessControl "mo:caffeineai-authorization/access-control";
import Text "mo:core/Text";
import Time "mo:core/Time";
import Principal "mo:core/Principal";
import GroupTypes "../types/groups";
import GroupLib "../lib/groups";

/// GroupsMixin — all enhanced group-management public endpoints.
///
/// State injected:
///   groupsV2        — Map<Text, GroupV2>
///   groupPostsV2    — Map<Text, GroupPostV2>
///   groupComments   — Map<Text, GroupComment>
///   accessControlState — AccessControl state (for caller auth check)
mixin (
  groupsV2      : GroupTypes.GroupV2Store,
  groupPostsV2  : GroupTypes.GroupPostV2Store,
  groupComments : GroupTypes.GroupCommentStore,
  accessControlState : AccessControl.AccessControlState
) {

  // ── Create / update group ──────────────────────────────────────────────────

  /// Create an enhanced group (V2). Accepts optional game metadata.
  public shared ({ caller }) func createGroupV2(
    id          : Text,
    name        : Text,
    description : Text,
    gameId      : Text,
    gameName    : Text,
    gameCover   : Text,
    gameSource  : Text          // "igdb" | "rawg" | ""
  ) : async { #ok : Text; #err : Text } {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      return #err("Unauthorized: must be logged in");
    };
    if (groupsV2.containsKey(id)) {
      return #err("Group id already exists");
    };
    let game : ?GroupTypes.GroupGame = if (gameId == "") {
      null
    } else {
      let src : GroupTypes.GameSource = if (gameSource == "rawg") { #rawg } else { #igdb };
      ?{ gameId; gameName; gameCover; gameSource = src }
    };
    let group : GroupTypes.GroupV2 = {
      id;
      name;
      description;
      creator       = caller;
      members       = [caller];
      posts         = [];
      moderators    = [];
      bannedMembers = [];
      createdAt     = Time.now();
      game;
    };
    groupsV2.add(id, group);
    #ok(id)
  };

  /// Update group name / description — only creator or moderators.
  public shared ({ caller }) func updateGroup(
    groupId     : Text,
    name        : Text,
    description : Text
  ) : async { #ok; #err : Text } {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      return #err("Unauthorized: must be logged in");
    };
    switch (groupsV2.get(groupId)) {
      case null { #err("Group not found") };
      case (?g) {
        if (not GroupLib.isModeratorOrCreator(g, caller)) {
          return #err("Unauthorized: only creator or moderators can update the group");
        };
        groupsV2.add(groupId, { g with name; description });
        #ok(())
      };
    }
  };

  // ── Membership ──────────────────────────────────────────────────────────────

  /// Leave a group. The creator cannot leave (they must delete it).
  public shared ({ caller }) func leaveGroup(groupId : Text) : async { #ok; #err : Text } {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      return #err("Unauthorized: must be logged in");
    };
    switch (groupsV2.get(groupId)) {
      case null { #err("Group not found") };
      case (?g) {
        if (g.creator == caller) {
          return #err("Creator cannot leave the group; transfer ownership first");
        };
        groupsV2.add(groupId, GroupLib.removeMember(g, caller));
        #ok(())
      };
    }
  };

  /// Kick a member — creator or moderators only.
  public shared ({ caller }) func kickMember(
    groupId : Text,
    member  : Principal
  ) : async { #ok; #err : Text } {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      return #err("Unauthorized: must be logged in");
    };
    switch (groupsV2.get(groupId)) {
      case null { #err("Group not found") };
      case (?g) {
        if (not GroupLib.isModeratorOrCreator(g, caller)) {
          return #err("Unauthorized: only creator or moderators can kick members");
        };
        if (member == g.creator) {
          return #err("Cannot kick the group creator");
        };
        groupsV2.add(groupId, GroupLib.removeMember(g, member));
        #ok(())
      };
    }
  };

  /// Ban a member — creator or moderators only; removes from members and blocks re-join.
  public shared ({ caller }) func banMember(
    groupId : Text,
    member  : Principal
  ) : async { #ok; #err : Text } {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      return #err("Unauthorized: must be logged in");
    };
    switch (groupsV2.get(groupId)) {
      case null { #err("Group not found") };
      case (?g) {
        if (not GroupLib.isModeratorOrCreator(g, caller)) {
          return #err("Unauthorized: only creator or moderators can ban members");
        };
        if (member == g.creator) {
          return #err("Cannot ban the group creator");
        };
        groupsV2.add(groupId, GroupLib.banMember(g, member));
        #ok(())
      };
    }
  };

  /// Promote a member to moderator — creator only.
  public shared ({ caller }) func promoteModerator(
    groupId : Text,
    member  : Principal
  ) : async { #ok; #err : Text } {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      return #err("Unauthorized: must be logged in");
    };
    switch (groupsV2.get(groupId)) {
      case null { #err("Group not found") };
      case (?g) {
        if (g.creator != caller) {
          return #err("Unauthorized: only the creator can promote moderators");
        };
        if (not GroupLib.isMember(g, member)) {
          return #err("User is not a group member");
        };
        groupsV2.add(groupId, GroupLib.promoteMod(g, member));
        #ok(())
      };
    }
  };

  /// Demote a moderator — creator only.
  public shared ({ caller }) func demoteModerator(
    groupId : Text,
    member  : Principal
  ) : async { #ok; #err : Text } {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      return #err("Unauthorized: must be logged in");
    };
    switch (groupsV2.get(groupId)) {
      case null { #err("Group not found") };
      case (?g) {
        if (g.creator != caller) {
          return #err("Unauthorized: only the creator can demote moderators");
        };
        groupsV2.add(groupId, GroupLib.demoteMod(g, member));
        #ok(())
      };
    }
  };

  /// Join a V2 group — checks ban list first.
  public shared ({ caller }) func joinGroupV2(groupId : Text) : async { #ok; #err : Text } {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      return #err("Unauthorized: must be logged in");
    };
    switch (groupsV2.get(groupId)) {
      case null { #err("Group not found") };
      case (?g) {
        if (GroupLib.isBanned(g, caller)) {
          return #err("You are banned from this group");
        };
        groupsV2.add(groupId, GroupLib.addMember(g, caller));
        #ok(())
      };
    }
  };

  // ── Posts (V2) ──────────────────────────────────────────────────────────────

  /// Create a V2 group post. Caller must be a member.
  public shared ({ caller }) func createGroupPostV2(
    postId  : Text,
    groupId : Text,
    content : Text
  ) : async { #ok; #err : Text } {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      return #err("Unauthorized: must be logged in");
    };
    switch (groupsV2.get(groupId)) {
      case null { #err("Group not found") };
      case (?g) {
        if (not GroupLib.isMember(g, caller)) {
          return #err("Must be a group member to post");
        };
        if (GroupLib.isBanned(g, caller)) {
          return #err("You are banned from this group");
        };
        let post : GroupTypes.GroupPostV2 = {
          id           = postId;
          groupId;
          author       = caller;
          content;
          timestamp    = Time.now();
          likeCount    = 0;
          likedBy      = [];
          commentCount = 0;
        };
        groupPostsV2.add(postId, post);
        // Track post id in group
        groupsV2.add(groupId, { g with posts = g.posts.concat([postId]) });
        #ok(())
      };
    }
  };

  /// Like / unlike a group post (toggle).
  public shared ({ caller }) func likeGroupPost(
    groupId : Text,
    postId  : Text
  ) : async { #ok; #err : Text } {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      return #err("Unauthorized: must be logged in");
    };
    // Verify group membership
    switch (groupsV2.get(groupId)) {
      case null { return #err("Group not found") };
      case (?g) {
        if (not GroupLib.isMember(g, caller)) {
          return #err("Must be a group member to like posts");
        };
      };
    };
    switch (groupPostsV2.get(postId)) {
      case null { #err("Post not found") };
      case (?post) {
        groupPostsV2.add(postId, GroupLib.toggleLike(post, caller));
        #ok(())
      };
    }
  };

  // ── Comments ────────────────────────────────────────────────────────────────

  /// Add a comment to a group post.
  public shared ({ caller }) func addGroupComment(
    groupId : Text,
    postId  : Text,
    content : Text
  ) : async { #ok; #err : Text } {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      return #err("Unauthorized: must be logged in");
    };
    switch (groupsV2.get(groupId)) {
      case null { return #err("Group not found") };
      case (?g) {
        if (not GroupLib.isMember(g, caller)) {
          return #err("Must be a group member to comment");
        };
        if (GroupLib.isBanned(g, caller)) {
          return #err("You are banned from this group");
        };
      };
    };
    switch (groupPostsV2.get(postId)) {
      case null { return #err("Post not found") };
      case (?post) {
        let commentId = "gc-" # postId # "-" # caller.toText() # "-" # Time.now().toText();
        let comment : GroupTypes.GroupComment = {
          id        = commentId;
          groupId;
          postId;
          author    = caller;
          content;
          timestamp = Time.now();
        };
        groupComments.add(commentId, comment);
        groupPostsV2.add(postId, { post with commentCount = post.commentCount + 1 });
        #ok(())
      };
    }
  };

  /// Get all comments for a post.
  public query func getGroupComments(postId : Text) : async [GroupTypes.GroupComment] {
    groupComments.values().filter(func(c : GroupTypes.GroupComment) : Bool {
      c.postId == postId
    }).toArray()
  };

  // ── Queries ──────────────────────────────────────────────────────────────────

  /// Get a V2 group by id.
  public query func getGroupV2(groupId : Text) : async ?GroupTypes.GroupV2 {
    groupsV2.get(groupId)
  };

  /// Get all V2 groups.
  public query func getAllGroupsV2() : async [GroupTypes.GroupV2] {
    groupsV2.values().toArray()
  };

  /// Get paginated members of a group.
  public query func getGroupMembers(
    groupId : Text,
    offset  : Nat,
    limit   : Nat
  ) : async [Principal] {
    switch (groupsV2.get(groupId)) {
      case null { [] };
      case (?g) { GroupLib.paginate(g.members, offset, limit) };
    }
  };

  /// Get paginated V2 posts for a group, newest first.
  public query func getGroupPostsPaginated(
    groupId : Text,
    offset  : Nat,
    limit   : Nat
  ) : async [GroupTypes.GroupPostV2] {
    let all = groupPostsV2.values()
      .filter(func(p : GroupTypes.GroupPostV2) : Bool { p.groupId == groupId })
      .toArray();
    let sorted = all.sort(func(a, b) {
      if (a.timestamp > b.timestamp) { #less }
      else if (a.timestamp < b.timestamp) { #greater }
      else { #equal }
    });
    GroupLib.paginate(sorted, offset, limit)
  };

  /// Get all V2 posts for a group (unsorted).
  public query func getGroupPostsV2(groupId : Text) : async [GroupTypes.GroupPostV2] {
    groupPostsV2.values()
      .filter(func(p : GroupTypes.GroupPostV2) : Bool { p.groupId == groupId })
      .toArray()
  };

  /// Full-text search across name and description (case-insensitive).
  public query func searchGroups(q : Text) : async [GroupTypes.GroupV2] {
    groupsV2.values()
      .filter(func(g : GroupTypes.GroupV2) : Bool { GroupLib.matchesQuery(g, q) })
      .toArray()
  };

  /// Get all groups linked to a given game id.
  public query func getGroupsByGame(gameId : Text) : async [GroupTypes.GroupV2] {
    groupsV2.values().filter(func(g : GroupTypes.GroupV2) : Bool {
      switch (g.game) {
        case null { false };
        case (?game) { game.gameId == gameId };
      }
    }).toArray()
  };
};
