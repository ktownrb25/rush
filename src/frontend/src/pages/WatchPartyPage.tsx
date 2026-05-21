import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useParams } from "@tanstack/react-router";
import {
  Circle,
  LogOut,
  Play,
  Plus,
  Radio,
  Send,
  Users,
  Video,
  XCircle,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { WatchParty } from "../backend";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useCreateWatchParty,
  useEndWatchParty,
  useGetActiveWatchParties,
  useGetWatchParty,
  useJoinWatchParty,
  useLeaveWatchParty,
} from "../hooks/useQueries";

// ─── Shared helpers ────────────────────────────────────────────────────────

function contentTypeBadge(type: string) {
  return type === "live" ? (
    <Badge className="bg-destructive text-destructive-foreground text-xs px-2 py-0.5">
      <Radio className="h-3 w-3 mr-1" /> Live Stream
    </Badge>
  ) : (
    <Badge variant="secondary" className="text-xs px-2 py-0.5">
      <Video className="h-3 w-3 mr-1" /> VOD
    </Badge>
  );
}

// ─── Participant avatar ──────────────────────────────────────────────────────

function ParticipantAvatar({ name }: { name: string }) {
  const initials = name.slice(0, 2).toUpperCase();
  return (
    <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-xs font-bold shrink-0">
      {initials}
    </div>
  );
}

// ─── Party Chat ──────────────────────────────────────────────────────────────

interface ChatMessage {
  id: number;
  user: string;
  text: string;
  ts: number;
}

const DEMO_PARTICIPANTS = ["StreamFan", "NexusUser", "Watcher99", "VidLover"];

function PartyChat({ partyId }: { partyId: string }) {
  const { identity } = useInternetIdentity();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 1,
      user: "StreamFan",
      text: "Let's gooo! Party time 🎉",
      ts: Date.now() - 60000,
    },
    {
      id: 2,
      user: "NexusUser",
      text: "This content is 🔥",
      ts: Date.now() - 30000,
    },
  ]);
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(3);

  // Simulate occasional incoming messages
  useEffect(() => {
    if (!partyId) return;
    const timer = setInterval(() => {
      const demos = [
        "Anyone else watching?",
        "Amazing!",
        "LOL",
        "Great stream!",
        "Synced perfectly 🎯",
      ];
      const rand = Math.random();
      if (rand > 0.6) {
        setMessages((prev) => [
          ...prev,
          {
            id: nextId.current++,
            user: DEMO_PARTICIPANTS[
              Math.floor(Math.random() * DEMO_PARTICIPANTS.length)
            ],
            text: demos[Math.floor(Math.random() * demos.length)],
            ts: Date.now(),
          },
        ]);
      }
    }, 8000);
    return () => clearInterval(timer);
  }, [partyId]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  });

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!identity) {
      toast.error("Please login to chat");
      return;
    }
    const text = input.trim();
    if (!text) return;
    setMessages((prev) => [
      ...prev,
      { id: nextId.current++, user: "You", text, ts: Date.now() },
    ]);
    setInput("");
  };

  return (
    <div className="flex flex-col h-full">
      <ScrollArea className="flex-1 px-3" ref={scrollRef}>
        <div className="space-y-2 py-3">
          {messages.map((m) => (
            <div key={m.id} className="text-sm">
              <span
                className={`font-semibold mr-1 ${m.user === "You" ? "text-accent" : "text-primary"}`}
              >
                {m.user}:
              </span>
              <span className="text-foreground">{m.text}</span>
            </div>
          ))}
        </div>
      </ScrollArea>
      {identity ? (
        <form onSubmit={handleSend} className="p-3 border-t border-border">
          <div className="flex gap-2">
            <Input
              placeholder="Say something..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={300}
              className="flex-1 text-sm"
              data-ocid="watch-party.chat_input"
            />
            <Button
              type="submit"
              size="icon"
              disabled={!input.trim()}
              data-ocid="watch-party.chat_send_button"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </form>
      ) : (
        <div className="p-3 border-t border-border bg-muted/50 text-center">
          <p className="text-xs text-muted-foreground">
            Login to participate in chat
          </p>
        </div>
      )}
    </div>
  );
}

// ─── Watch Party Room ────────────────────────────────────────────────────────

function WatchPartyRoom({ partyId }: { partyId: string }) {
  const { identity } = useInternetIdentity();
  const { data: party, isLoading } = useGetWatchParty(partyId);
  const leaveParty = useLeaveWatchParty();
  const endParty = useEndWatchParty();
  const joinParty = useJoinWatchParty();

  const callerPrincipal = identity?.getPrincipal().toText() ?? "";
  const isHost = party ? party.hostId.toString() === callerPrincipal : false;

  const handleLeave = async () => {
    try {
      await leaveParty.mutateAsync(partyId);
      toast.success("Left the watch party");
      window.location.assign("/watch-party/listing");
    } catch {
      toast.error("Failed to leave party");
    }
  };

  const handleEnd = async () => {
    try {
      await endParty.mutateAsync(partyId);
      toast.success("Watch party ended");
      window.location.assign("/watch-party/listing");
    } catch {
      toast.error("Failed to end party");
    }
  };

  const handleJoin = async () => {
    try {
      await joinParty.mutateAsync(partyId);
      toast.success("Joined the watch party!");
    } catch {
      toast.error("Failed to join party");
    }
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-4" data-ocid="watch-party.loading_state">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!party) {
    return (
      <div
        className="flex flex-col items-center justify-center min-h-[40vh] gap-4"
        data-ocid="watch-party.error_state"
      >
        <XCircle className="h-12 w-12 text-muted-foreground" />
        <p className="text-muted-foreground text-lg">Watch party not found.</p>
        <Button
          variant="secondary"
          onClick={() => {
            window.location.assign("/watch-party/listing");
          }}
        >
          Browse Parties
        </Button>
      </div>
    );
  }

  const participantCount = party.participants.length;
  const shortHost = `${party.hostId.toString().slice(0, 8)}...`;

  return (
    <div
      className="flex flex-col gap-4 p-4 md:p-6"
      data-ocid="watch-party.room"
    >
      {/* Room Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl font-bold text-foreground truncate max-w-xs">
              {party.title}
            </h1>
            {contentTypeBadge(party.contentType)}
            <Badge className="bg-secondary/20 text-secondary border border-secondary/30 text-xs">
              <Circle className="h-2 w-2 mr-1 fill-current text-emerald-500" />
              Synced
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Host:{" "}
            <span className="text-foreground font-medium">{shortHost}</span> ·{" "}
            <Users className="inline h-3 w-3" /> {participantCount} watching
          </p>
        </div>
        <div className="flex gap-2 shrink-0">
          {!identity && (
            <Button
              variant="default"
              onClick={handleJoin}
              data-ocid="watch-party.join_button"
            >
              Join Party
            </Button>
          )}
          {isHost ? (
            <Button
              variant="destructive"
              onClick={handleEnd}
              disabled={endParty.isPending}
              data-ocid="watch-party.end_party_button"
            >
              <XCircle className="h-4 w-4 mr-1" /> End Party
            </Button>
          ) : (
            <Button
              variant="outline"
              onClick={handleLeave}
              disabled={leaveParty.isPending}
              data-ocid="watch-party.leave_button"
            >
              <LogOut className="h-4 w-4 mr-1" /> Leave
            </Button>
          )}
        </div>
      </div>

      {/* Main layout: video + chat */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Video player area */}
        <div className="lg:col-span-2 flex flex-col gap-4">
          <div className="relative w-full aspect-video rounded-xl bg-muted/60 border border-border flex items-center justify-center overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-secondary/10" />
            <div className="flex flex-col items-center gap-3 z-10">
              <div className="w-16 h-16 rounded-full bg-primary/20 border border-primary/40 flex items-center justify-center">
                <Play className="h-8 w-8 text-primary fill-primary" />
              </div>
              <p className="text-sm font-medium text-foreground">
                ▶ Content Playing
              </p>
              <p className="text-xs text-muted-foreground">
                Content ID: {party.contentId}
              </p>
            </div>
            {/* Synced badge overlay */}
            <div className="absolute top-3 right-3 flex items-center gap-1.5 bg-card/80 backdrop-blur rounded-full px-3 py-1 text-xs border border-border">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-foreground font-medium">Synced</span>
            </div>
          </div>

          {/* Participants list */}
          <Card>
            <CardHeader className="pb-2 pt-4 px-4">
              <CardTitle className="text-sm flex items-center gap-2">
                <Users className="h-4 w-4 text-primary" />
                Participants ({participantCount})
              </CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <div className="flex flex-wrap gap-2">
                {party.participants.length > 0 ? (
                  party.participants.map((p, i) => {
                    const name = p.toString().slice(0, 6);
                    const participantKey = `participant-${p.toString()}-${i}`;
                    return (
                      <div
                        key={participantKey}
                        className="flex items-center gap-1.5 bg-muted/60 rounded-full px-2 py-1 text-xs"
                        data-ocid={`watch-party.participant.${i + 1}`}
                      >
                        <ParticipantAvatar name={name} />
                        <span className="text-foreground truncate max-w-[80px]">
                          {name}...
                        </span>
                        {p.toString() === party.hostId.toString() && (
                          <Badge className="text-[10px] px-1 py-0 bg-primary/20 text-primary border-primary/30">
                            Host
                          </Badge>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No participants yet
                  </p>
                )}
                {/* Demo participants for visual richness */}
                {DEMO_PARTICIPANTS.slice(
                  0,
                  Math.min(3, 4 - participantCount),
                ).map((name) => (
                  <div
                    key={`demo-${name}`}
                    className="flex items-center gap-1.5 bg-muted/60 rounded-full px-2 py-1 text-xs"
                  >
                    <ParticipantAvatar name={name} />
                    <span className="text-muted-foreground">{name}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Chat panel */}
        <Card className="flex flex-col h-[480px] lg:h-auto">
          <CardHeader className="pb-2 pt-4 px-4 border-b border-border">
            <CardTitle className="text-sm flex items-center gap-2">
              <Radio className="h-4 w-4 text-primary" />
              Party Chat
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 p-0 flex flex-col overflow-hidden">
            <PartyChat partyId={partyId} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ─── Create Party Modal ──────────────────────────────────────────────────────

function CreatePartyModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const createParty = useCreateWatchParty();
  const [title, setTitle] = useState("");
  const [contentId, setContentId] = useState("");
  const [contentType, setContentType] = useState<"vod" | "live">("vod");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !contentId.trim()) {
      toast.error("Please fill in all fields");
      return;
    }
    try {
      const result = await createParty.mutateAsync({
        contentId: contentId.trim(),
        contentType,
        title: title.trim(),
      });
      if ("ok" in result) {
        toast.success("Watch party created!");
        onClose();
        setTitle("");
        setContentId("");
        setContentType("vod");
      } else {
        toast.error(`Failed: ${result.err}`);
      }
    } catch {
      toast.error("Failed to create watch party");
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent
        className="sm:max-w-md"
        data-ocid="watch-party.create_dialog"
      >
        <DialogHeader>
          <DialogTitle>Create Watch Party</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <Label htmlFor="wp-title">Party Title</Label>
            <Input
              id="wp-title"
              placeholder="e.g. Friday Night Stream Party"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={80}
              data-ocid="watch-party.title_input"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="wp-content-id">Content ID</Label>
            <Input
              id="wp-content-id"
              placeholder="Stream or video ID"
              value={contentId}
              onChange={(e) => setContentId(e.target.value)}
              data-ocid="watch-party.content_id_input"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Content Type</Label>
            <Select
              value={contentType}
              onValueChange={(v) => setContentType(v as "vod" | "live")}
            >
              <SelectTrigger data-ocid="watch-party.content_type_select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="vod">VOD</SelectItem>
                <SelectItem value="live">Live Stream</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={onClose}
              data-ocid="watch-party.create_cancel_button"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1"
              disabled={createParty.isPending}
              data-ocid="watch-party.create_submit_button"
            >
              {createParty.isPending ? "Creating..." : "Create Party"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── Party Card ──────────────────────────────────────────────────────────────

function PartyCard({ party, index }: { party: WatchParty; index: number }) {
  const joinParty = useJoinWatchParty();
  const shortHost = `${party.hostId.toString().slice(0, 8)}...`;

  const handleJoin = async () => {
    try {
      const result = await joinParty.mutateAsync(party.id);
      if ("ok" in result) {
        toast.success("Joined the party!");
        window.location.assign(`/watch-party/${party.id}`);
      } else {
        toast.error(`Couldn't join: ${result.err}`);
      }
    } catch {
      toast.error("Failed to join party");
    }
  };

  return (
    <Card
      className="flex flex-col hover:shadow-md transition-shadow duration-200 border-border"
      data-ocid={`watch-party.item.${index}`}
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-base leading-snug line-clamp-2">
            {party.title}
          </CardTitle>
          {contentTypeBadge(party.contentType)}
        </div>
        <p className="text-xs text-muted-foreground">
          Host: <span className="text-foreground">{shortHost}</span>
        </p>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col justify-between gap-4">
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <span className="flex items-center gap-1">
            <Users className="h-3.5 w-3.5" />
            {party.participants.length} watching
          </span>
          {party.isLive && (
            <span className="flex items-center gap-1 text-destructive font-medium">
              <Radio className="h-3.5 w-3.5" /> Live
            </span>
          )}
        </div>
        <Button
          className="w-full"
          onClick={handleJoin}
          disabled={joinParty.isPending}
          data-ocid={`watch-party.join_button.${index}`}
        >
          Join Party
        </Button>
      </CardContent>
    </Card>
  );
}

// ─── Listing Page ────────────────────────────────────────────────────────────

function WatchPartyListing() {
  const [showCreate, setShowCreate] = useState(false);
  const { data: parties, isLoading } = useGetActiveWatchParties();

  return (
    <div
      className="max-w-5xl mx-auto px-4 py-6 space-y-6"
      data-ocid="watch-party.listing_page"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Watch Parties</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Watch together with friends — synced and social
          </p>
        </div>
        <Button
          onClick={() => setShowCreate(true)}
          data-ocid="watch-party.create_party_button"
        >
          <Plus className="h-4 w-4 mr-2" /> Create Watch Party
        </Button>
      </div>

      {/* Grid */}
      {isLoading ? (
        <div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
          data-ocid="watch-party.loading_state"
        >
          {[1, 2, 3].map((i) => (
            <Card key={i} className="p-4 space-y-3">
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-9 w-full" />
            </Card>
          ))}
        </div>
      ) : parties && parties.length > 0 ? (
        <div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
          data-ocid="watch-party.list"
        >
          {parties.map((party, i) => (
            <PartyCard key={party.id} party={party} index={i + 1} />
          ))}
        </div>
      ) : (
        <div
          className="flex flex-col items-center justify-center py-20 gap-4 text-center"
          data-ocid="watch-party.empty_state"
        >
          <div className="w-16 h-16 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
            <Play className="h-7 w-7 text-primary" />
          </div>
          <div>
            <p className="text-lg font-semibold text-foreground">
              No active parties
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              Be the first to start a watch party!
            </p>
          </div>
          <Button
            onClick={() => setShowCreate(true)}
            data-ocid="watch-party.empty_create_button"
          >
            <Plus className="h-4 w-4 mr-2" /> Create Watch Party
          </Button>
        </div>
      )}

      <CreatePartyModal
        open={showCreate}
        onClose={() => setShowCreate(false)}
      />
    </div>
  );
}

// ─── Page Root ───────────────────────────────────────────────────────────────

export default function WatchPartyPage() {
  // partyId param — may be "listing" (pseudo) or a real party ID
  const params = useParams({ strict: false }) as { partyId?: string };
  const partyId = params.partyId;

  if (!partyId || partyId === "listing") {
    return <WatchPartyListing />;
  }

  return <WatchPartyRoom partyId={partyId} />;
}
