import Map "mo:core/Map";
import Set "mo:core/Set";
import Principal "mo:core/Principal";
import AccessControl "mo:caffeineai-authorization/access-control";
import BookmarkTypes "../types/bookmarks";

/// Exposes the public bookmark API as a mixin.
///
/// Injected state:
///   bookmarkStore      — Principal → Set<Text> of bookmarked videoIds
///   accessControlState — authorization state from MixinAuthorization
mixin (
  bookmarkStore : BookmarkTypes.BookmarkStore,
  accessControlState : AccessControl.AccessControlState,
) {

  /// Add a videoId to the caller's bookmark set (idempotent).
  public shared ({ caller }) func addBookmark(videoId : Text) : async { #ok; #err : Text } {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      return #err("Unauthorized: Only users can add bookmarks");
    };
    let userBookmarks = switch (bookmarkStore.get(caller)) {
      case null { Set.empty<Text>() };
      case (?s) { s };
    };
    userBookmarks.add(videoId);
    bookmarkStore.add(caller, userBookmarks);
    #ok;
  };

  /// Remove a videoId from the caller's bookmark set.
  public shared ({ caller }) func removeBookmark(videoId : Text) : async { #ok; #err : Text } {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      return #err("Unauthorized: Only users can remove bookmarks");
    };
    switch (bookmarkStore.get(caller)) {
      case null { #ok };
      case (?s) {
        s.remove(videoId);
        bookmarkStore.add(caller, s);
        #ok;
      };
    };
  };

  /// Return all videoIds the caller has bookmarked.
  /// The frontend resolves each id to a full Video using getVideo().
  public query ({ caller }) func getBookmarkedVideoIds() : async [Text] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      return [];
    };
    switch (bookmarkStore.get(caller)) {
      case null { [] };
      case (?s) { s.toArray() };
    };
  };

  /// Check whether the caller has bookmarked a specific video.
  public query ({ caller }) func isBookmarked(videoId : Text) : async Bool {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      return false;
    };
    switch (bookmarkStore.get(caller)) {
      case null { false };
      case (?s) { s.contains(videoId) };
    };
  };
};
