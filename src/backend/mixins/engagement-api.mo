import Map "mo:core/Map";
import List "mo:core/List";
import Time "mo:core/Time";
import Text "mo:core/Text";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";
import AccessControl "mo:caffeineai-authorization/access-control";
import EngagementTypes "../types/engagement";
import EngagementLib "../lib/engagement";
import Int "mo:core/Int";

mixin (
  viewerEngagementStore : EngagementTypes.ViewerEngagementStore,
  groupEmoteStore       : EngagementTypes.GroupEmoteStore,
  groupBadgeStore       : EngagementTypes.GroupBadgeStore,
  accessControlState    : AccessControl.AccessControlState,
) {

  // ── Helpers ────────────────────────────────────────────────────────────────

  private func requireEngagementUser(caller : Principal) {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: login required");
    };
  };

  private func genId(prefix : Text, caller : Principal, now : Int) : Text {
    prefix # "-" # caller.toText() # "-" # now.toText();
  };

  // ── Viewer engagement ──────────────────────────────────────────────────────

  public shared ({ caller }) func recordViewerEngagement(
    streamId     : Text,
    watchSeconds : Nat,
    interactions : Nat,
  ) : async () {
    requireEngagementUser(caller);
    ignore EngagementLib.recordEngagement(
      viewerEngagementStore,
      streamId,
      caller,
      caller.toText(),   // username placeholder — frontend can override
      watchSeconds,
      interactions,
    );
  };

  public query func getStreamLeaderboard(
    streamId : Text,
  ) : async [EngagementTypes.ViewerEngagement] {
    EngagementLib.getLeaderboard(viewerEngagementStore, streamId);
  };

  // ── Group emotes ───────────────────────────────────────────────────────────

  public shared ({ caller }) func uploadGroupEmote(
    groupId   : Text,
    name      : Text,
    storageId : Text,
  ) : async { #ok : EngagementTypes.GroupEmote; #err : Text } {
    requireEngagementUser(caller);
    let now = Time.now();
    let emote : EngagementTypes.GroupEmote = {
      id         = genId("emote", caller, now);
      groupId    = groupId;
      name       = name;
      storageId  = storageId;
      uploadedBy = caller;
      timestamp  = now;
    };
    switch (EngagementLib.uploadEmote(groupEmoteStore, groupId, emote, 10)) {
      case (#err(e)) { #err(e) };
      case (#ok(_))  { #ok(emote) };
    };
  };

  public shared ({ caller }) func deleteGroupEmote(
    groupId : Text,
    emoteId : Text,
  ) : async { #ok; #err : Text } {
    requireEngagementUser(caller);
    ignore EngagementLib.deleteEmote(groupEmoteStore, groupId, emoteId);
    #ok;
  };

  public query func getGroupEmotes(
    groupId : Text,
  ) : async [EngagementTypes.GroupEmote] {
    EngagementLib.getEmotes(groupEmoteStore, groupId);
  };

  // ── Group badges ───────────────────────────────────────────────────────────

  public shared ({ caller }) func uploadGroupBadge(
    groupId     : Text,
    name        : Text,
    description : Text,
    storageId   : Text,
  ) : async { #ok : EngagementTypes.GroupBadge; #err : Text } {
    requireEngagementUser(caller);
    let now = Time.now();
    let badge : EngagementTypes.GroupBadge = {
      id          = genId("badge", caller, now);
      groupId     = groupId;
      name        = name;
      description = description;
      storageId   = storageId;
      assignedTo  = [];
      uploadedBy  = caller;
      timestamp   = now;
    };
    switch (EngagementLib.uploadBadge(groupBadgeStore, groupId, badge, 5)) {
      case (#err(e)) { #err(e) };
      case (#ok(_))  { #ok(badge) };
    };
  };

  public shared ({ caller }) func deleteGroupBadge(
    groupId : Text,
    badgeId : Text,
  ) : async { #ok; #err : Text } {
    requireEngagementUser(caller);
    ignore EngagementLib.deleteBadge(groupBadgeStore, groupId, badgeId);
    #ok;
  };

  public query func getGroupBadges(
    groupId : Text,
  ) : async [EngagementTypes.GroupBadge] {
    EngagementLib.getBadges(groupBadgeStore, groupId);
  };

  public shared ({ caller }) func assignGroupBadge(
    groupId         : Text,
    badgeId         : Text,
    memberPrincipal : Principal,
  ) : async { #ok; #err : Text } {
    requireEngagementUser(caller);
    switch (EngagementLib.assignBadge(groupBadgeStore, groupId, badgeId, memberPrincipal)) {
      case (#err(e)) { #err(e) };
      case (#ok(_))  { #ok };
    };
  };

  public query func getMemberBadges(
    groupId         : Text,
    memberPrincipal : Principal,
  ) : async [EngagementTypes.GroupBadge] {
    EngagementLib.getMemberBadges(groupBadgeStore, groupId, memberPrincipal);
  };
};
