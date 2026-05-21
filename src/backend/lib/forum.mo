import Map "mo:core/Map";
import Types "../types/forum";
import Array "mo:core/Array";
import Principal "mo:core/Principal";

module {
  /// Get all forum posts matching the given category.
  public func getByCategory(
    posts : Types.ForumPostStore,
    category : Types.ForumCategory
  ) : [Types.ForumPost] {
    let filtered = posts.values().filter(
      func(p : Types.ForumPost) : Bool {
        switch (p.category, category) {
          case (#featureSuggestion, #featureSuggestion) { true };
          case (#issueReport, #issueReport) { true };
          case (#generalDiscussion, #generalDiscussion) { true };
          case _ { false };
        };
      }
    ).toArray();
    // Sort by upvoteCount DESC, then timestamp DESC
    filtered.sort<Types.ForumPost>(
      func(a, b) {
        if (a.upvoteCount != b.upvoteCount) {
          // Higher upvoteCount first
          if (a.upvoteCount > b.upvoteCount) { #less } else { #greater };
        } else {
          // More recent first
          if (a.timestamp > b.timestamp) { #less } else { #greater };
        };
      }
    );
  };

  /// Toggle upvote: adds upvote if caller has not voted; removes it if they have.
  /// Returns updated upvote count and whether the caller is now upvoted.
  public func toggleUpvote(
    posts : Types.ForumPostStore,
    postId : Text,
    caller : Principal
  ) : Types.UpvoteResult {
    switch (posts.get(postId)) {
      case null { #err("Forum post not found") };
      case (?post) {
        let alreadyUpvoted = post.upvoters.find(func(p : Principal) : Bool { p == caller }) != null;
        if (alreadyUpvoted) {
          // Remove upvote
          let newUpvoters = post.upvoters.filter(
            func(p) { not Principal.equal(p, caller) }
          );
          let newCount = if (post.upvoteCount > 0) { post.upvoteCount - 1 : Nat } else { 0 : Nat };
          let updated = { post with upvoteCount = newCount; upvoters = newUpvoters };
          posts.add(postId, updated);
          #ok({ upvoteCount = newCount; upvoted = false });
        } else {
          // Add upvote
          let newUpvoters = post.upvoters.concat([caller]);
          let newCount = post.upvoteCount + 1;
          let updated = { post with upvoteCount = newCount; upvoters = newUpvoters };
          posts.add(postId, updated);
          #ok({ upvoteCount = newCount; upvoted = true });
        };
      };
    };
  };

  /// Explicitly remove an upvote from a post.
  /// Returns updated upvote count and whether the caller is now upvoted (always false on success).
  public func removeUpvote(
    posts : Types.ForumPostStore,
    postId : Text,
    caller : Principal
  ) : Types.UpvoteResult {
    switch (posts.get(postId)) {
      case null { #err("Forum post not found") };
      case (?post) {
        let newUpvoters = post.upvoters.filter(
          func(p) { not Principal.equal(p, caller) }
        );
        let wasPresent = newUpvoters.size() < post.upvoters.size();
        let newCount : Nat = if (wasPresent and post.upvoteCount > 0) { post.upvoteCount - 1 : Nat } else { post.upvoteCount };
        let updated = { post with upvoteCount = newCount; upvoters = newUpvoters };
        posts.add(postId, updated);
        #ok({ upvoteCount = newCount; upvoted = false });
      };
    };
  };
};
