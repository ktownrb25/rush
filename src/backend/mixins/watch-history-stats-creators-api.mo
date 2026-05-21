import Map "mo:core/Map";
import Time "mo:core/Time";
import Principal "mo:core/Principal";
import AccessControl "mo:caffeineai-authorization/access-control";
import Types "../types/watch-history-stats-creators";
import Lib "../lib/watch-history-stats-creators";

// State injected from main.mo:
//   userWatchHistory  : Map.Map<Principal, [Types.WatchHistoryEntry]>
//   allTimePeakViewers : { var value : Nat }
//   liveStreams        : Map.Map<Text, LiveStream>    (passed as opaque Any via type-erased accessor)
//   userProfiles       : Map.Map<Principal, UserProfile>
//   followers          : Map.Map<Principal, [Principal]>
//   likes              : Map.Map<Text, [Principal]>
//   comments           : Map.Map<Text, Comment>
//   userLoyalty        : Map.Map<Principal, UserLoyalty>
//   accessControlState : AccessControl state

mixin (
  userWatchHistory : Map.Map<Principal, [Types.WatchHistoryEntry]>,
  allTimePeakViewers : { var value : Nat },
  getLiveNowCount : () -> Nat,
  getTotalViewers : () -> Nat,
  getCreatorInfo : (Principal) -> ?(Text, ?Text, Nat, Nat, Bool, Nat),
  getAllCreatorPrincipals : () -> [Principal],
  accessControlState : AccessControl.AccessControlState
) {

  // ── Watch History ──────────────────────────────────────────────────────────

  public shared ({ caller }) func addToWatchHistory(
    videoId : Text,
    title : Text,
    thumbnailUrl : Text,
    videoType : Types.VideoType,
    objectStorageId : ?Text
  ) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      return; // Silently skip for unauthenticated — no trap so UI doesn't break
    };
    let entry : Types.WatchHistoryEntry = {
      videoId;
      watchedAt = Time.now();
      title;
      thumbnailUrl;
      videoType;
      objectStorageId;
    };
    Lib.addToWatchHistory(userWatchHistory, caller, entry);
  };

  public query ({ caller }) func getWatchHistory() : async [Types.WatchHistoryEntry] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      return [];
    };
    Lib.getWatchHistory(userWatchHistory, caller);
  };

  public shared ({ caller }) func clearWatchHistory() : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      return;
    };
    Lib.clearWatchHistory(userWatchHistory, caller);
  };

  // ── Stream Stats ───────────────────────────────────────────────────────────

  public shared ({ caller }) func trackPeakViewers(count : Nat) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      return;
    };
    Lib.trackPeakViewers(allTimePeakViewers, count);
  };

  public query func getStreamStats() : async Types.StreamStats {
    let liveNow = getLiveNowCount();
    let totalViewers = getTotalViewers();
    Lib.computeStreamStats(liveNow, totalViewers, allTimePeakViewers.value);
  };

  // ── Featured Creators ──────────────────────────────────────────────────────

  public query func getFeaturedCreators() : async [Types.FeaturedCreator] {
    let principals = getAllCreatorPrincipals();
    let creators : [Types.FeaturedCreator] = principals.filterMap<Principal, Types.FeaturedCreator>(
      func(p : Principal) : ?Types.FeaturedCreator {
        switch (getCreatorInfo(p)) {
          case null { null };
          case (?(username, avatarUrl, followerCount, engagementScore, isLive, viewerCount)) {
            ?{
              principal = p;
              username;
              avatarUrl = switch (avatarUrl) { case (?url) url; case null "" };
              followerCount;
              engagementScore;
              isLive;
              viewerCount;
            };
          };
        };
      }
    );
    let sorted = Lib.sortFeaturedCreators(creators);
    sorted.values().take(25).toArray();
  };
};
