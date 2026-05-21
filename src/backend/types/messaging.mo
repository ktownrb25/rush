import Map "mo:core/Map";
import List "mo:core/List";
import Principal "mo:core/Principal";

module {
  /// A single direct message between two users.
  public type DirectMessage = {
    id        : Text;
    sender    : Principal;
    recipient : Principal;
    content   : Text;
    timestamp : Int;
    isRead    : Bool;
  };

  /// Summary of a conversation shown in the inbox.
  public type ConversationSummary = {
    otherUser     : Principal;
    otherUsername : Text;
    lastMessage   : Text;
    unreadCount   : Nat;
    lastTimestamp : Int;
  };

  /// Opaque store: conversation key (sorted pair of principals) → List of messages.
  public type DirectMessageStore = Map.Map<Text, List.List<DirectMessage>>;
};
