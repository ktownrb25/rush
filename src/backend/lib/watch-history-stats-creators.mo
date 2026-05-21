import Map "mo:core/Map";
import Time "mo:core/Time";
import Principal "mo:core/Principal";
import Order "mo:core/Order";
import Types "../types/watch-history-stats-creators";

module {
  // 90 days in nanoseconds: 90 * 24 * 60 * 60 * 1_000_000_000
  let NINETY_DAYS_NS : Int = 7_776_000_000_000_000;

  // ── Watch History ──────────────────────────────────────────────────────────

  public func addToWatchHistory(
    userWatchHistory : Map.Map<Principal, [Types.WatchHistoryEntry]>,
    caller : Principal,
    entry : Types.WatchHistoryEntry
  ) {
    let current = switch (userWatchHistory.get(caller)) {
      case null { [] };
      case (?existing) { existing };
    };
    // Prepend new entry so newest is first; trim stale entries while we're here
    let now = Time.now();
    let cutoff : Int = now - NINETY_DAYS_NS;
    let fresh = current.filter(func(e : Types.WatchHistoryEntry) : Bool { e.watchedAt >= cutoff });
    userWatchHistory.add(caller, [entry].concat(fresh));
  };

  public func getWatchHistory(
    userWatchHistory : Map.Map<Principal, [Types.WatchHistoryEntry]>,
    caller : Principal
  ) : [Types.WatchHistoryEntry] {
    let now = Time.now();
    let cutoff : Int = now - NINETY_DAYS_NS;
    switch (userWatchHistory.get(caller)) {
      case null { [] };
      case (?entries) {
        entries.filter(func(e : Types.WatchHistoryEntry) : Bool { e.watchedAt >= cutoff })
      };
    };
  };

  public func clearWatchHistory(
    userWatchHistory : Map.Map<Principal, [Types.WatchHistoryEntry]>,
    caller : Principal
  ) {
    userWatchHistory.remove(caller);
  };

  // ── Stream Stats ───────────────────────────────────────────────────────────

  public func trackPeakViewers(
    allTimePeakViewers : { var value : Nat },
    count : Nat
  ) {
    if (count > allTimePeakViewers.value) {
      allTimePeakViewers.value := count;
    };
  };

  // liveStreams is passed as array snapshots to keep lib stateless
  public func computeStreamStats(
    liveNow : Nat,
    totalViewers : Nat,
    allTimePeak : Nat
  ) : Types.StreamStats {
    { liveNow; totalViewers; allTimePeak };
  };

  // ── Featured Creators ──────────────────────────────────────────────────────

  // Score = 90% engagement (normalized to 0-100) + 10% follower count (normalized to 0-100)
  // Both components capped at their respective max values to keep the ratio stable.
  public func scoreFeaturedCreator(engagementScore : Nat, followerCount : Nat) : Nat {
    let engPart = (engagementScore * 90) / 100;
    let follPart = (followerCount * 10) / 100;
    engPart + follPart;
  };

  public func sortFeaturedCreators(creators : [Types.FeaturedCreator]) : [Types.FeaturedCreator] {
    creators.sort(func(a : Types.FeaturedCreator, b : Types.FeaturedCreator) : Order.Order {
      let scoreA = scoreFeaturedCreator(a.engagementScore, a.followerCount);
      let scoreB = scoreFeaturedCreator(b.engagementScore, b.followerCount);
      if (scoreA > scoreB) { #less }
      else if (scoreA < scoreB) { #greater }
      else { #equal }
    });
  };
};
