import Debug "mo:core/Debug";
import Map "mo:core/Map";
import Set "mo:core/Set";
import Principal "mo:core/Principal";
import BookmarkTypes "../types/bookmarks";

module {
  public type BookmarkStore = BookmarkTypes.BookmarkStore;

  /// Add a videoId to the caller's bookmark set (idempotent).
  public func addBookmark(
    store : BookmarkStore,
    caller : Principal,
    videoId : Text,
  ) : { #ok; #err : Text } {
    switch (store.get(caller)) {
      case null {
        let s = Set.empty<Text>();
        s.add(videoId);
        store.add(caller, s);
      };
      case (?s) {
        s.add(videoId);
      };
    };
    #ok;
  };

  /// Remove a videoId from the caller's bookmark set.
  /// Succeeds even if the bookmark did not exist.
  public func removeBookmark(
    store : BookmarkStore,
    caller : Principal,
    videoId : Text,
  ) : { #ok; #err : Text } {
    switch (store.get(caller)) {
      case null {};
      case (?s) { s.remove(videoId) };
    };
    #ok;
  };

  /// Return the set of videoIds bookmarked by the caller.
  public func getBookmarkedIds(
    store : BookmarkStore,
    caller : Principal,
  ) : Set.Set<Text> {
    switch (store.get(caller)) {
      case null { Set.empty<Text>() };
      case (?s) { s };
    };
  };

  /// Check whether the caller has bookmarked a given videoId.
  public func isBookmarked(
    store : BookmarkStore,
    caller : Principal,
    videoId : Text,
  ) : Bool {
    switch (store.get(caller)) {
      case null { false };
      case (?s) { s.contains(videoId) };
    };
  };
};
