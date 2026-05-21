import Map "mo:core/Map";
import List "mo:core/List";
import Principal "mo:core/Principal";
import EngagementTypes "../types/engagement";
import Order "mo:core/Order";

module {
  public type ViewerEngagement      = EngagementTypes.ViewerEngagement;
  public type GroupEmote            = EngagementTypes.GroupEmote;
  public type GroupBadge            = EngagementTypes.GroupBadge;
  public type ViewerEngagementStore = EngagementTypes.ViewerEngagementStore;
  public type GroupEmoteStore       = EngagementTypes.GroupEmoteStore;
  public type GroupBadgeStore       = EngagementTypes.GroupBadgeStore;

  // ── Viewer engagement ──────────────────────────────────────────────────────

  /// Upsert a viewer's engagement for a stream.
  /// score = watchSeconds*2 + interactions*10
  public func recordEngagement(
    store          : ViewerEngagementStore,
    streamId       : Text,
    viewer         : Principal,
    username       : Text,
    addSeconds     : Nat,
    addInteractions : Nat,
  ) : ViewerEngagementStore {
    let streamMap : Map.Map<Principal, ViewerEngagement> = switch (store.get(streamId)) {
      case null { Map.empty<Principal, ViewerEngagement>() };
      case (?m) { m };
    };
    let existing : ViewerEngagement = switch (streamMap.get(viewer)) {
      case null {
        { streamId; viewer; username; watchSeconds = 0; interactions = 0; score = 0 };
      };
      case (?e) { e };
    };
    let newSeconds     = existing.watchSeconds + addSeconds;
    let newInteractions = existing.interactions + addInteractions;
    let newScore       = newSeconds * 2 + newInteractions * 10;
    streamMap.add(viewer, {
      existing with
      username     = username;
      watchSeconds = newSeconds;
      interactions = newInteractions;
      score        = newScore;
    });
    store.add(streamId, streamMap);
    store;
  };

  /// Return the top-5 viewers by score (descending) for a stream.
  public func getLeaderboard(
    store    : ViewerEngagementStore,
    streamId : Text,
  ) : [ViewerEngagement] {
    let all : [ViewerEngagement] = switch (store.get(streamId)) {
      case null { [] };
      case (?m) { m.values().toArray() };
    };
    let sorted = all.sort(func(a : ViewerEngagement, b : ViewerEngagement) : Order.Order {
      if (b.score > a.score) { #less }
      else if (b.score < a.score) { #greater }
      else { #equal }
    });
    if (sorted.size() <= 5) { sorted } else {
      sorted.sliceToArray(0, 5);
    };
  };

  // ── Group emotes ───────────────────────────────────────────────────────────

  /// Upload an emote to a group (max 10 per group).
  public func uploadEmote(
    store     : GroupEmoteStore,
    groupId   : Text,
    emote     : GroupEmote,
    maxEmotes : Nat,
  ) : { #ok : GroupEmoteStore; #err : Text } {
    let list : List.List<GroupEmote> = switch (store.get(groupId)) {
      case null { List.empty<GroupEmote>() };
      case (?l) { l };
    };
    if (list.size() >= maxEmotes) {
      return #err("Maximum of " # debug_show(maxEmotes) # " emotes per group reached");
    };
    list.add(emote);
    store.add(groupId, list);
    #ok(store);
  };

  /// Delete an emote by id from a group.
  public func deleteEmote(
    store   : GroupEmoteStore,
    groupId : Text,
    emoteId : Text,
  ) : GroupEmoteStore {
    switch (store.get(groupId)) {
      case null {};
      case (?list) {
        let kept = list.filter(func(e : GroupEmote) : Bool { e.id != emoteId });
        store.add(groupId, kept);
      };
    };
    store;
  };

  /// Get all emotes for a group.
  public func getEmotes(
    store   : GroupEmoteStore,
    groupId : Text,
  ) : [GroupEmote] {
    switch (store.get(groupId)) {
      case null    { [] };
      case (?list) { list.toArray() };
    };
  };

  // ── Group badges ───────────────────────────────────────────────────────────

  /// Upload a badge to a group (max 5 per group).
  public func uploadBadge(
    store     : GroupBadgeStore,
    groupId   : Text,
    badge     : GroupBadge,
    maxBadges : Nat,
  ) : { #ok : GroupBadgeStore; #err : Text } {
    let list : List.List<GroupBadge> = switch (store.get(groupId)) {
      case null { List.empty<GroupBadge>() };
      case (?l) { l };
    };
    if (list.size() >= maxBadges) {
      return #err("Maximum of " # debug_show(maxBadges) # " badges per group reached");
    };
    list.add(badge);
    store.add(groupId, list);
    #ok(store);
  };

  /// Delete a badge by id from a group.
  public func deleteBadge(
    store   : GroupBadgeStore,
    groupId : Text,
    badgeId : Text,
  ) : GroupBadgeStore {
    switch (store.get(groupId)) {
      case null {};
      case (?list) {
        let kept = list.filter(func(b : GroupBadge) : Bool { b.id != badgeId });
        store.add(groupId, kept);
      };
    };
    store;
  };

  /// Get all badges for a group.
  public func getBadges(
    store   : GroupBadgeStore,
    groupId : Text,
  ) : [GroupBadge] {
    switch (store.get(groupId)) {
      case null    { [] };
      case (?list) { list.toArray() };
    };
  };

  /// Assign a badge to a member (idempotent).
  public func assignBadge(
    store   : GroupBadgeStore,
    groupId : Text,
    badgeId : Text,
    member  : Principal,
  ) : { #ok : GroupBadgeStore; #err : Text } {
    switch (store.get(groupId)) {
      case null { #err("Group has no badges") };
      case (?list) {
        switch (list.find(func(b : GroupBadge) : Bool { b.id == badgeId })) {
          case null { #err("Badge not found") };
          case (?_) {
            list.mapInPlace(func(b : GroupBadge) : GroupBadge {
              if (b.id == badgeId) {
                let assigned = b.assignedTo;
                // Only add if not already assigned.
                let alreadyHas = assigned.find(func(p : Principal) : Bool { p == member });
                switch (alreadyHas) {
                  case (?_) { b };
                  case null {
                    { b with assignedTo = assigned.concat([member]) };
                  };
                };
              } else { b };
            });
            store.add(groupId, list);
            #ok(store);
          };
        };
      };
    };
  };

  /// Get all badges assigned to a specific member in a group.
  public func getMemberBadges(
    store   : GroupBadgeStore,
    groupId : Text,
    member  : Principal,
  ) : [GroupBadge] {
    switch (store.get(groupId)) {
      case null    { [] };
      case (?list) {
        list.filter(func(b : GroupBadge) : Bool {
          b.assignedTo.find(func(p : Principal) : Bool { p == member }) != null
        }).toArray();
      };
    };
  };
};
