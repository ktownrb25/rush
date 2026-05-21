import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import type { Principal } from "@icp-sdk/core/principal";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, MessageSquare, Send, Trash2 } from "lucide-react";
import { useState } from "react";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useDeleteConversation,
  useGetConversation,
  useGetInbox,
  useMarkConversationRead,
  useSendDirectMessage,
} from "../hooks/useQueries";

function formatRelativeTime(timestamp: bigint): string {
  const ms = Number(timestamp) / 1_000_000;
  const diff = Date.now() - ms;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function formatTimestamp(timestamp: bigint): string {
  const ms = Number(timestamp) / 1_000_000;
  return new Date(ms).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getInitials(principal: Principal | string): string {
  const str = typeof principal === "string" ? principal : principal.toString();
  return str.slice(0, 2).toUpperCase();
}

function AvatarInitials({
  principal,
  size = "md",
}: { principal: Principal | string; size?: "sm" | "md" }) {
  const initials = getInitials(principal);
  const sz = size === "sm" ? "h-8 w-8 text-xs" : "h-10 w-10 text-sm";
  return (
    <div
      className={`${sz} rounded-full bg-primary/20 border border-primary/40 flex items-center justify-center font-bold text-primary shrink-0`}
    >
      {initials}
    </div>
  );
}

function ThreadView({
  withUser,
  username,
  onBack,
}: {
  withUser: Principal;
  username: string;
  onBack: () => void;
}) {
  const [message, setMessage] = useState("");
  const { data: messages, isLoading } = useGetConversation(withUser);
  const sendDM = useSendDirectMessage();
  const markRead = useMarkConversationRead();
  const { identity } = useInternetIdentity();

  // Mark as read on open
  useState(() => {
    markRead.mutate(withUser);
  });

  const handleSend = () => {
    const text = message.trim();
    if (!text) return;
    sendDM.mutate({ recipient: withUser, content: text });
    setMessage("");
  };

  const myPrincipal = identity?.getPrincipal().toString();

  return (
    <div className="flex flex-col h-full" data-ocid="messages.thread_panel">
      {/* Thread header */}
      <div className="flex items-center gap-3 p-4 border-b border-border/40 bg-card">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onBack}
          data-ocid="messages.thread_back_button"
          className="shrink-0"
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <AvatarInitials principal={withUser} size="sm" />
        <div className="flex-1 min-w-0">
          <p className="font-semibold truncate">{username}</p>
          <p className="text-xs text-muted-foreground truncate">
            {withUser.toString().slice(0, 20)}…
          </p>
        </div>
      </div>

      {/* Messages */}
      <div
        className="flex-1 overflow-y-auto p-4 space-y-3"
        data-ocid="messages.thread_list"
      >
        {isLoading ? (
          ["a", "b", "c", "d"].map((k) => (
            <div key={`skeleton-thread-${k}`} className="flex gap-2">
              <Skeleton className="h-8 w-8 rounded-full shrink-0" />
              <Skeleton className="h-10 w-48 rounded-2xl" />
            </div>
          ))
        ) : !messages?.length ? (
          <div
            className="flex flex-col items-center justify-center h-full text-center py-12"
            data-ocid="messages.thread_empty_state"
          >
            <MessageSquare className="h-10 w-10 text-muted-foreground mb-3" />
            <p className="text-muted-foreground text-sm">
              No messages yet. Say hello!
            </p>
          </div>
        ) : (
          [...messages].reverse().map((msg, i) => {
            const isMine = msg.sender.toString() === myPrincipal;
            return (
              <div
                key={msg.id}
                className={`flex gap-2 items-end ${isMine ? "flex-row-reverse" : ""}`}
                data-ocid={`messages.message_item.${i + 1}`}
              >
                {!isMine && <AvatarInitials principal={msg.sender} size="sm" />}
                <div
                  className={`max-w-[75%] flex flex-col gap-1 ${isMine ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`px-4 py-2 rounded-2xl text-sm break-words ${
                      isMine
                        ? "bg-primary text-primary-foreground rounded-br-sm"
                        : "bg-muted text-foreground rounded-bl-sm"
                    }`}
                  >
                    {msg.content}
                  </div>
                  <span className="text-[10px] text-muted-foreground">
                    {formatTimestamp(msg.timestamp)}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Input bar */}
      <div className="p-4 border-t border-border/40 bg-card">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex gap-2"
        >
          <Input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Send a message…"
            className="flex-1"
            data-ocid="messages.send_input"
            disabled={sendDM.isPending}
          />
          <Button
            type="submit"
            size="icon"
            disabled={!message.trim() || sendDM.isPending}
            data-ocid="messages.send_button"
            className="shrink-0"
          >
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}

export default function MessagesPage() {
  const [activeThread, setActiveThread] = useState<{
    withUser: Principal;
    username: string;
  } | null>(null);
  const { data: inbox, isLoading } = useGetInbox();
  const deleteConv = useDeleteConversation();

  if (activeThread) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <ThreadView
          withUser={activeThread.withUser}
          username={activeThread.username}
          onBack={() => setActiveThread(null)}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background" data-ocid="messages.page">
      <div className="max-w-2xl mx-auto px-4 py-6">
        {/* Page header */}
        <div className="flex items-center gap-3 mb-6">
          <MessageSquare className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-bold font-display">Messages</h1>
        </div>

        {/* Conversation list */}
        {isLoading ? (
          <div className="space-y-3" data-ocid="messages.inbox_loading_state">
            {["a", "b", "c", "d", "e"].map((k) => (
              <div
                key={`skeleton-inbox-${k}`}
                className="flex items-center gap-3 p-4 rounded-xl bg-card border border-border/40"
              >
                <Skeleton className="h-10 w-10 rounded-full shrink-0" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-48" />
                </div>
              </div>
            ))}
          </div>
        ) : !inbox?.length ? (
          <div
            className="flex flex-col items-center justify-center py-20 text-center"
            data-ocid="messages.inbox_empty_state"
          >
            <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <MessageSquare className="h-8 w-8 text-primary" />
            </div>
            <h2 className="text-xl font-semibold mb-2">No messages yet</h2>
            <p className="text-muted-foreground text-sm mb-4">
              Start a conversation by visiting someone's profile.
            </p>
            <Button
              asChild
              variant="default"
              data-ocid="messages.explore_button"
            >
              <Link to="/explore">Find Creators</Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-2" data-ocid="messages.inbox_list">
            {inbox.map((conv, i) => (
              <button
                type="button"
                key={conv.otherUser.toString()}
                className="group flex items-center gap-3 p-4 rounded-xl bg-card border border-border/40 hover:border-primary/40 transition-colors cursor-pointer w-full text-left"
                onClick={() =>
                  setActiveThread({
                    withUser: conv.otherUser,
                    username: conv.otherUsername,
                  })
                }
                data-ocid={`messages.conversation_item.${i + 1}`}
              >
                <div className="relative shrink-0">
                  <AvatarInitials principal={conv.otherUser} />
                  {Number(conv.unreadCount) > 0 && (
                    <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center">
                      {Number(conv.unreadCount) > 9
                        ? "9+"
                        : Number(conv.unreadCount)}
                    </span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p
                      className={`font-semibold truncate ${Number(conv.unreadCount) > 0 ? "text-foreground" : "text-muted-foreground"}`}
                    >
                      {conv.otherUsername}
                    </p>
                    <span className="text-xs text-muted-foreground shrink-0">
                      {formatRelativeTime(conv.lastTimestamp)}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground truncate">
                    {conv.lastMessage}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteConv.mutate(conv.otherUser);
                  }}
                  data-ocid={`messages.delete_button.${i + 1}`}
                  aria-label="Delete conversation"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
