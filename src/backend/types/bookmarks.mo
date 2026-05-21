import Map "mo:core/Map";
import Set "mo:core/Set";

module {
  /// Opaque map: caller Principal → Set of bookmarked videoIds
  public type BookmarkStore = Map.Map<Principal, Set.Set<Text>>;
};
