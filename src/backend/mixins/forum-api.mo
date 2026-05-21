import AccessControl "mo:caffeineai-authorization/access-control";
import Types "../types/forum";
import Lib "../lib/forum";

// State injected from main.mo:
//   forumPosts         : Types.ForumPostStore
//   accessControlState : AccessControl.AccessControlState

mixin (
  forumPosts : Types.ForumPostStore,
  accessControlState : AccessControl.AccessControlState
) {

  // ── Upvote ─────────────────────────────────────────────────────────────────

  /// Toggle upvote on a forum post — adds vote if not yet voted, removes if already voted.
  public shared ({ caller }) func upvoteForumPost(
    postId : Text
  ) : async Types.UpvoteResult {
    Lib.toggleUpvote(forumPosts, postId, caller);
  };

  /// Explicitly remove the caller's upvote from a forum post.
  public shared ({ caller }) func removeUpvoteForumPost(
    postId : Text
  ) : async Types.UpvoteResult {
    Lib.removeUpvote(forumPosts, postId, caller);
  };

  // ── Category Query ─────────────────────────────────────────────────────────

  /// Return all forum posts belonging to the given category.
  public query func getForumPostsByCategory(
    category : Types.ForumCategory
  ) : async [Types.ForumPost] {
    Lib.getByCategory(forumPosts, category);
  };
};
