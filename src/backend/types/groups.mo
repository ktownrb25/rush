import Map "mo:core/Map";
import Time "mo:core/Time";

module {
  /// Game info attached to a group (from IGDB or RAWG).
  public type GameSource = {
    #igdb;
    #rawg;
  };

  public type GroupGame = {
    gameId   : Text;
    gameName : Text;
    gameCover : Text;
    gameSource : GameSource;
  };

  /// Enhanced Group (V2) — extends the original Group with moderation fields.
  public type GroupV2 = {
    id          : Text;
    name        : Text;
    description : Text;
    creator     : Principal;
    members     : [Principal];
    posts       : [Text];
    moderators  : [Principal];
    bannedMembers : [Principal];
    createdAt   : Time.Time;
    game        : ?GroupGame;
  };

  /// Enhanced GroupPost (V2) — extends the original GroupPost with engagement.
  public type GroupPostV2 = {
    id           : Text;
    groupId      : Text;
    author       : Principal;
    content      : Text;
    timestamp    : Time.Time;
    likeCount    : Nat;
    likedBy      : [Principal];
    commentCount : Nat;
  };

  /// Comment on a group post.
  public type GroupComment = {
    id        : Text;
    groupId   : Text;
    postId    : Text;
    author    : Principal;
    content   : Text;
    timestamp : Time.Time;
  };

  // ── Opaque store types ──────────────────────────────────────────────────────

  public type GroupV2Store = Map.Map<Text, GroupV2>;
  public type GroupPostV2Store = Map.Map<Text, GroupPostV2>;
  public type GroupCommentStore = Map.Map<Text, GroupComment>;
};
