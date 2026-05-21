import Principal "mo:core/Principal";
import Map "mo:core/Map";
import Time "mo:core/Time";

module {
  /// Category variant for forum posts.
  public type ForumCategory = {
    #featureSuggestion;
    #issueReport;
    #generalDiscussion;
  };

  /// Extended ForumPost with category and upvote fields.
  public type ForumPost = {
    id : Text;
    author : Principal;
    title : Text;
    content : Text;
    timestamp : Time.Time;
    replies : [Text];
    category : ForumCategory;
    upvoteCount : Nat;
    upvoters : [Principal];
  };

  /// Result type for upvote operations.
  public type UpvoteResult = {
    #ok : { upvoteCount : Nat; upvoted : Bool };
    #err : Text;
  };

  /// Store alias for forum posts.
  public type ForumPostStore = Map.Map<Text, ForumPost>;
};
