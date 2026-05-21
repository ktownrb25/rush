import Text "mo:core/Text";
import Principal "mo:core/Principal";
import GroupTypes "../types/groups";

module {
  // ── Helpers ─────────────────────────────────────────────────────────────────

  /// Returns true if `p` is the creator of the group.
  public func isCreator(group : GroupTypes.GroupV2, p : Principal) : Bool {
    group.creator == p
  };

  /// Returns true if `p` is a moderator (but not the creator).
  public func isModerator(group : GroupTypes.GroupV2, p : Principal) : Bool {
    group.moderators.find(func(m : Principal) : Bool { m == p }) != null
  };

  /// Returns true if `p` has at least moderator-level access (creator or mod).
  public func isModeratorOrCreator(group : GroupTypes.GroupV2, p : Principal) : Bool {
    isCreator(group, p) or isModerator(group, p)
  };

  /// Returns true if `p` is a member of the group.
  public func isMember(group : GroupTypes.GroupV2, p : Principal) : Bool {
    group.members.find(func(m : Principal) : Bool { m == p }) != null
  };

  /// Returns true if `p` is banned from the group.
  public func isBanned(group : GroupTypes.GroupV2, p : Principal) : Bool {
    group.bannedMembers.find(func(m : Principal) : Bool { m == p }) != null
  };

  // ── Member management ────────────────────────────────────────────────────────

  /// Add member — caller must not be banned; idempotent.
  public func addMember(group : GroupTypes.GroupV2, p : Principal) : GroupTypes.GroupV2 {
    if (isMember(group, p)) { return group };
    { group with members = group.members.concat([p]) }
  };

  /// Remove member — also removes from moderators if present.
  public func removeMember(group : GroupTypes.GroupV2, p : Principal) : GroupTypes.GroupV2 {
    {
      group with
      members    = group.members.filter(func(m : Principal) : Bool { m != p });
      moderators = group.moderators.filter(func(m : Principal) : Bool { m != p });
    }
  };

  /// Ban a member — removes from members + mods, adds to bannedMembers.
  public func banMember(group : GroupTypes.GroupV2, p : Principal) : GroupTypes.GroupV2 {
    let withoutMember = removeMember(group, p);
    if (isBanned(group, p)) { return withoutMember };
    { withoutMember with bannedMembers = withoutMember.bannedMembers.concat([p]) }
  };

  /// Promote a member to moderator — idempotent, member must already exist.
  public func promoteMod(group : GroupTypes.GroupV2, p : Principal) : GroupTypes.GroupV2 {
    if (isModerator(group, p)) { return group };
    { group with moderators = group.moderators.concat([p]) }
  };

  /// Demote a moderator — removes from moderators list.
  public func demoteMod(group : GroupTypes.GroupV2, p : Principal) : GroupTypes.GroupV2 {
    { group with moderators = group.moderators.filter(func(m : Principal) : Bool { m != p }) }
  };

  // ── Post helpers ─────────────────────────────────────────────────────────────

  /// Toggle like on a post for `caller`. Returns updated post.
  public func toggleLike(post : GroupTypes.GroupPostV2, caller : Principal) : GroupTypes.GroupPostV2 {
    let alreadyLiked = post.likedBy.find(func(p : Principal) : Bool { p == caller }) != null;
    if (alreadyLiked) {
      {
        post with
        likedBy   = post.likedBy.filter(func(p : Principal) : Bool { p != caller });
        likeCount = if (post.likeCount > 0) { post.likeCount - 1 } else { 0 };
      }
    } else {
      {
        post with
        likedBy   = post.likedBy.concat([caller]);
        likeCount = post.likeCount + 1;
      }
    }
  };

  // ── Search ───────────────────────────────────────────────────────────────────

  /// Case-insensitive substring match against name or description.
  public func matchesQuery(group : GroupTypes.GroupV2, q : Text) : Bool {
    let lower = q.toLower();
    group.name.toLower().contains(#text (lower)) or
    group.description.toLower().contains(#text (lower))
  };

  // ── Pagination helper ────────────────────────────────────────────────────────

  /// Slice an immutable array from `offset`, at most `limit` items.
  public func paginate<T>(arr : [T], offset : Nat, limit : Nat) : [T] {
    let total = arr.size();
    if (offset >= total) { return [] };
    let endExcl = if (offset + limit > total) { total } else { offset + limit };
    arr.sliceToArray(offset.toInt(), endExcl.toInt())
  };
};
