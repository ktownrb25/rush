import Time "mo:core/Time";
import Text "mo:core/Text";
import Int "mo:core/Int";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";
import AccessControl "mo:caffeineai-authorization/access-control";
import MessagingTypes "../types/messaging";
import MessagingLib "../lib/messaging";

mixin (
  dmStore        : MessagingTypes.DirectMessageStore,
  profileLookup  : Principal -> Text,
  accessControlState : AccessControl.AccessControlState,
) {

  // ── Helpers ────────────────────────────────────────────────────────────────

  private func requireUser(caller : Principal) {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: login required");
    };
  };

  private func genMsgId(caller : Principal, timestamp : Int) : Text {
    caller.toText() # "-" # timestamp.toText();
  };

  // ── Public API ─────────────────────────────────────────────────────────────

  public shared ({ caller }) func sendDirectMessage(
    recipient : Principal,
    content   : Text,
  ) : async { #ok; #err : Text } {
    requireUser(caller);
    if (content.size() == 0) {
      return #err("Message content cannot be empty");
    };
    let now = Time.now();
    let msg : MessagingTypes.DirectMessage = {
      id        = genMsgId(caller, now);
      sender    = caller;
      recipient = recipient;
      content   = content;
      timestamp = now;
      isRead    = false;
    };
    let convId = MessagingLib.convKey(caller, recipient);
    ignore MessagingLib.sendDM(dmStore, convId, msg);
    #ok;
  };

  public query ({ caller }) func getConversationWithUser(
    withUser : Principal,
  ) : async [MessagingTypes.DirectMessage] {
    requireUser(caller);
    let convId = MessagingLib.convKey(caller, withUser);
    MessagingLib.getConversation(dmStore, convId);
  };

  public query ({ caller }) func getInbox() : async [MessagingTypes.ConversationSummary] {
    requireUser(caller);
    MessagingLib.getInbox(dmStore, caller, profileLookup);
  };

  public shared ({ caller }) func markConversationRead(
    withUser : Principal,
  ) : async () {
    requireUser(caller);
    let convId = MessagingLib.convKey(caller, withUser);
    ignore MessagingLib.markRead(dmStore, convId, caller);
  };

  public query ({ caller }) func getUnreadDMCount() : async Nat {
    requireUser(caller);
    MessagingLib.getUnreadCount(dmStore, caller);
  };

  public shared ({ caller }) func deleteConversation(
    withUser : Principal,
  ) : async () {
    requireUser(caller);
    let convId = MessagingLib.convKey(caller, withUser);
    ignore MessagingLib.deleteConversation(dmStore, convId);
  };
};
