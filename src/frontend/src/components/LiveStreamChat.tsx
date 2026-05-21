import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MessageSquare, Send, Users } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { RichChatMsg } from "../backend";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useGetCallerUserProfile,
  useGetRichChatMessages,
  useSendRichChatMessage,
} from "../hooks/useQueries";
import { getTierIcon } from "../utils/loyaltyUtils";

interface LiveStreamChatProps {
  streamId: string;
}

/** Deterministic tier from username hash — simulates per-user loyalty badge */
function simulatedTierForUser(username: string): string {
  let hash = 0;
  for (let i = 0; i < username.length; i++) {
    hash = (hash * 31 + username.charCodeAt(i)) >>> 0;
  }
  const v = hash % 100;
  if (v < 5) return "platinum";
  if (v < 20) return "gold";
  if (v < 45) return "silver";
  return "bronze";
}

export default function LiveStreamChat({ streamId }: LiveStreamChatProps) {
  const { identity } = useInternetIdentity();
  const { data: messages = [], isLoading } = useGetRichChatMessages(streamId);
  const sendRichChatMessage = useSendRichChatMessage();
  const { data: callerProfile } = useGetCallerUserProfile();
  const username =
    callerProfile?.displayName ?? callerProfile?.username ?? "Anonymous";
  const [chatMessage, setChatMessage] = useState("");
  const [rateLimited, setRateLimited] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const prevMsgCountRef = useRef(0);

  // Scroll to bottom whenever new messages arrive
  useLayoutEffect(() => {
    if (!scrollRef.current) return;
    if (messages.length !== prevMsgCountRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      prevMsgCountRef.current = messages.length;
    }
  }, [messages]);

  // Initial scroll on mount
  useLayoutEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setChatMessage(e.target.value);
    setIsTyping(true);
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => setIsTyping(false), 1500);
  };

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    };
  }, []);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identity) {
      toast.error("Please login to chat");
      return;
    }
    const trimmed = chatMessage.trim();
    if (!trimmed) return;
    if (trimmed.length > 500) {
      toast.error("Message too long (max 500 characters)");
      return;
    }
    try {
      const result = await sendRichChatMessage.mutateAsync({
        streamId,
        username,
        content: trimmed,
        badgeTier: null,
      });
      if (result.__kind__ === "rateLimited") {
        setRateLimited(true);
        setTimeout(() => setRateLimited(false), 2000);
      } else if (result.__kind__ === "err") {
        toast.error(result.err || "Failed to send message");
      } else {
        setChatMessage("");
        setIsTyping(false);
      }
    } catch (err) {
      console.error("Chat error:", err);
      toast.error("Failed to send message — please try again");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (chatMessage.trim() && !rateLimited) {
        handleSendMessage(e as unknown as React.FormEvent);
      }
    }
  };

  return (
    <Card className="h-full flex flex-col min-h-[500px] max-h-[600px]">
      <CardHeader className="pb-2 shrink-0">
        <CardTitle className="flex items-center justify-between text-base">
          <span className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-[#FF6B00]" />
            Live Chat
          </span>
          <span className="flex items-center gap-1 text-xs text-muted-foreground font-normal">
            <Users className="h-3 w-3" />
            {messages.length} messages
          </span>
        </CardTitle>
      </CardHeader>
      {rateLimited && (
        <div className="px-3 py-1 text-xs text-[#FF6B00] text-center animate-pulse bg-[#FF6B00]/10">
          Slow down — you're sending too fast!
        </div>
      )}

      <CardContent className="flex-1 flex flex-col p-0 overflow-hidden">
        {/* Message list */}
        <ScrollArea className="flex-1 px-3" ref={scrollRef}>
          <div className="space-y-2.5 py-3" data-ocid="chat.messages_list">
            {isLoading ? (
              <div className="space-y-2 py-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="flex gap-2 items-start">
                    <div className="h-3 w-16 rounded bg-muted animate-pulse" />
                    <div className="h-3 flex-1 rounded bg-muted/60 animate-pulse" />
                  </div>
                ))}
              </div>
            ) : messages.length > 0 ? (
              (messages as RichChatMsg[]).map((msg, idx) => {
                const tier =
                  msg.badgeTier ?? simulatedTierForUser(msg.username);
                const badge = getTierIcon(tier);
                const msgKey = `${msg.id}-${idx}`;
                return (
                  <div
                    key={msgKey}
                    className="text-sm leading-snug"
                    data-ocid={`chat.message.${idx + 1}`}
                  >
                    <span
                      className="font-semibold text-[#FF6B00] mr-1 inline-flex items-center gap-0.5 shrink-0"
                      title={`${tier.charAt(0).toUpperCase()}${tier.slice(1)} member`}
                    >
                      <span className="text-xs leading-none">{badge}</span>
                      {msg.username}:
                    </span>
                    {msg.badgeTier && (
                      <span className="text-xs bg-[#FF6B00]/20 text-[#FF6B00] rounded px-1 mr-1">
                        {msg.badgeTier}
                      </span>
                    )}
                    <span className="text-foreground break-words">
                      {msg.content}
                    </span>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-10" data-ocid="chat.empty_state">
                <MessageSquare className="h-8 w-8 text-muted-foreground/30 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No messages yet</p>
                <p className="text-xs text-muted-foreground/60 mt-0.5">
                  Be the first to say something!
                </p>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Typing indicator */}
        <div className="h-4 px-3 flex items-center">
          {isTyping && identity && (
            <span className="text-xs text-muted-foreground animate-pulse">
              You are typing…
            </span>
          )}
        </div>

        {/* Input area */}
        {identity ? (
          <form
            onSubmit={handleSendMessage}
            className="px-3 pb-3 pt-1 border-t shrink-0"
          >
            <div className="flex gap-2">
              <Input
                placeholder="Send a message…"
                value={chatMessage}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                disabled={sendRichChatMessage.isPending || rateLimited}
                maxLength={500}
                className="flex-1 h-9 text-sm"
                autoComplete="off"
                data-ocid="chat.input"
              />
              <Button
                type="submit"
                size="icon"
                className="h-9 w-9 shrink-0 bg-[#FF6B00] hover:bg-[#FF6B00]/90"
                disabled={
                  sendRichChatMessage.isPending ||
                  !chatMessage.trim() ||
                  rateLimited
                }
                aria-label="Send message"
                data-ocid="chat.send_button"
              >
                <Send className="h-3.5 w-3.5" />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-1 text-right">
              {chatMessage.length}/500
            </p>
          </form>
        ) : (
          <div className="px-3 pb-3 pt-2 border-t bg-muted/30 text-center shrink-0">
            <p className="text-sm text-muted-foreground">
              <button
                type="button"
                className="text-[#FF6B00] hover:underline font-medium"
                onClick={() => toast.info("Please log in to join the chat")}
              >
                Log in
              </button>{" "}
              to join the conversation
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
