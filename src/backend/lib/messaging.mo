import Map "mo:core/Map";
import List "mo:core/List";
import Text "mo:core/Text";
import Principal "mo:core/Principal";
import Int "mo:core/Int";
import MessagingTypes "../types/messaging";
import Array "mo:core/Array";

module {
  public type DirectMessage      = MessagingTypes.DirectMessage;
  public type ConversationSummary = MessagingTypes.ConversationSummary;
  public type DirectMessageStore = MessagingTypes.DirectMessageStore;

  // ── Helpers ────────────────────────────────────────────────────────────────

  /// Build a stable conversation key from two principals (lexicographic order).
  public func convKey(a : Principal, b : Principal) : Text {
    let ta = a.toText();
    let tb = b.toText();
    if (ta < tb) { ta # ":" # tb } else { tb # ":" # ta };
  };

  // ── Domain functions ───────────────────────────────────────────────────────

  /// Append a message to the conversation and return the updated store.
  public func sendDM(
    store  : DirectMessageStore,
    convId : Text,
    msg    : DirectMessage,
  ) : DirectMessageStore {
    switch (store.get(convId)) {
      case null {
        let msgs = List.empty<DirectMessage>();
        msgs.add(msg);
        store.add(convId, msgs);
      };
      case (?msgs) {
        msgs.add(msg);
      };
    };
    store;
  };

  /// Return all messages in a conversation as an immutable array.
  public func getConversation(
    store  : DirectMessageStore,
    convId : Text,
  ) : [DirectMessage] {
    switch (store.get(convId)) {
      case null    { [] };
      case (?msgs) { msgs.toArray() };
    };
  };

  /// Build inbox summaries for `caller` from all conversations it participates in.
  /// `profileLookup` maps a Principal to its username (returns "" when unknown).
  public func getInbox(
    store         : DirectMessageStore,
    caller        : Principal,
    profileLookup : Principal -> Text,
  ) : [ConversationSummary] {
    let results = List.empty<ConversationSummary>();
    for ((convId, msgs) in store.entries()) {
      // Only include conversations that involve the caller.
      let parts = convId.split(#char ':');
      let partsArr = parts.toArray();
      if (partsArr.size() == 2) {
        let aText = partsArr[0];
        let bText = partsArr[1];
        let callerText = caller.toText();
        if (aText == callerText or bText == callerText) {
          let otherText = if (aText == callerText) { bText } else { aText };
          let otherUser = Principal.fromText(otherText);
          var lastMsg = "";
          var lastTs  : Int = 0;
          var unread  : Nat = 0;
          msgs.forEach(func(m : DirectMessage) {
            if (Int.greater(m.timestamp, lastTs)) {
              lastTs  := m.timestamp;
              lastMsg := m.content;
            };
            if (not m.isRead and m.recipient == caller) {
              unread += 1;
            };
          });
          results.add({
            otherUser     = otherUser;
            otherUsername = profileLookup(otherUser);
            lastMessage   = lastMsg;
            unreadCount   = unread;
            lastTimestamp = lastTs;
          });
        };
      };
    };
    // Sort by most recent first.
    let arr = results.toArray();
    arr.sort<ConversationSummary>(func(a, b) {
      Int.compare(b.lastTimestamp, a.lastTimestamp)
    });
  };

  /// Mark all messages in `convId` as read for `reader`.
  public func markRead(
    store  : DirectMessageStore,
    convId : Text,
    reader : Principal,
  ) : DirectMessageStore {
    switch (store.get(convId)) {
      case null {};
      case (?msgs) {
        msgs.mapInPlace(func(m : DirectMessage) : DirectMessage {
          if (m.recipient == reader and not m.isRead) {
            { m with isRead = true };
          } else {
            m;
          };
        });
      };
    };
    store;
  };

  /// Count all unread messages addressed to `caller` across all conversations.
  public func getUnreadCount(
    store  : DirectMessageStore,
    caller : Principal,
  ) : Nat {
    var total : Nat = 0;
    for ((_convId, msgs) in store.entries()) {
      msgs.forEach(func(m : DirectMessage) {
        if (m.recipient == caller and not m.isRead) {
          total += 1;
        };
      });
    };
    total;
  };

  /// Remove a conversation from the store entirely.
  public func deleteConversation(
    store  : DirectMessageStore,
    convId : Text,
  ) : DirectMessageStore {
    store.remove(convId);
    store;
  };
};
