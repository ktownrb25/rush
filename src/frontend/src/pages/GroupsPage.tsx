import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useNavigate } from "@tanstack/react-router";
import { Gamepad2, Loader2, Plus, Search, Users, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import type { GroupV2 } from "../backend";

type AnyResult =
  | { __kind__: "ok"; ok: unknown }
  | { __kind__: "err"; err: string };
function isErr(r: AnyResult): r is { __kind__: "err"; err: string } {
  return r.__kind__ === "err";
}
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useCreateGroupV2,
  useGetAllGroupsV2,
  useJoinGroupV2,
  useLeaveGroup,
} from "../hooks/useQueries";

// ── Curated game list ─────────────────────────────────────────────────────────
interface CuratedGame {
  id: string;
  name: string;
  cover: string;
  source: "igdb" | "rawg";
  genre: string;
}

const CURATED_GAMES: CuratedGame[] = [
  {
    id: "1942",
    name: "Grand Theft Auto V",
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/co1tgl.webp",
    source: "igdb",
    genre: "Action",
  },
  {
    id: "1020",
    name: "Minecraft",
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/co49x5.webp",
    source: "igdb",
    genre: "Sandbox",
  },
  {
    id: "7346",
    name: "Fortnite",
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/co3wk8.webp",
    source: "igdb",
    genre: "Battle Royale",
  },
  {
    id: "11133",
    name: "Call of Duty: Warzone",
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/co5vmg.webp",
    source: "igdb",
    genre: "FPS",
  },
  {
    id: "121",
    name: "League of Legends",
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/co49wj.webp",
    source: "igdb",
    genre: "MOBA",
  },
  {
    id: "2522",
    name: "Dota 2",
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/co20oe.webp",
    source: "igdb",
    genre: "MOBA",
  },
  {
    id: "9222",
    name: "Valorant",
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/co4lod.webp",
    source: "igdb",
    genre: "FPS",
  },
  {
    id: "76882",
    name: "Counter-Strike 2",
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/co6907.webp",
    source: "igdb",
    genre: "FPS",
  },
  {
    id: "6036",
    name: "Overwatch 2",
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/co5s5v.webp",
    source: "igdb",
    genre: "FPS",
  },
  {
    id: "136581",
    name: "Apex Legends",
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/co1wkb.webp",
    source: "igdb",
    genre: "Battle Royale",
  },
  {
    id: "18702",
    name: "Elden Ring",
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/co4jni.webp",
    source: "igdb",
    genre: "RPG",
  },
  {
    id: "19240",
    name: "Cyberpunk 2077",
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/co4laj.webp",
    source: "igdb",
    genre: "RPG",
  },
  {
    id: "113112",
    name: "Hogwarts Legacy",
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/co5wtf.webp",
    source: "igdb",
    genre: "RPG",
  },
  {
    id: "238943",
    name: "Baldur's Gate 3",
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/co6grd.webp",
    source: "igdb",
    genre: "RPG",
  },
  {
    id: "7359",
    name: "Rocket League",
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/co3wk1.webp",
    source: "igdb",
    genre: "Sports",
  },
  {
    id: "11198",
    name: "FIFA 24",
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/co6n9r.webp",
    source: "rawg",
    genre: "Sports",
  },
  {
    id: "3498",
    name: "God of War",
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/co1tmu.webp",
    source: "igdb",
    genre: "Action",
  },
  {
    id: "28603",
    name: "Red Dead Redemption 2",
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/co1q1f.webp",
    source: "igdb",
    genre: "Action",
  },
  {
    id: "14593",
    name: "The Witcher 3",
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/co1wyy.webp",
    source: "igdb",
    genre: "RPG",
  },
  {
    id: "3447",
    name: "Stardew Valley",
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/co1sct.webp",
    source: "rawg",
    genre: "Simulation",
  },
  {
    id: "2396",
    name: "Terraria",
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/co5sld.webp",
    source: "rawg",
    genre: "Sandbox",
  },
  {
    id: "10213",
    name: "Among Us",
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/co2gj7.webp",
    source: "rawg",
    genre: "Social",
  },
  {
    id: "13536",
    name: "PUBG: Battlegrounds",
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/co6923.webp",
    source: "rawg",
    genre: "Battle Royale",
  },
  {
    id: "32",
    name: "Destiny 2",
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/co5s58.webp",
    source: "igdb",
    genre: "FPS",
  },
  {
    id: "5679",
    name: "World of Warcraft",
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/co1xcn.webp",
    source: "igdb",
    genre: "MMORPG",
  },
  {
    id: "1971",
    name: "Final Fantasy XIV",
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/co4ee3.webp",
    source: "igdb",
    genre: "MMORPG",
  },
  {
    id: "21975",
    name: "Sea of Thieves",
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/co1rrn.webp",
    source: "rawg",
    genre: "Adventure",
  },
  {
    id: "4200",
    name: "Hollow Knight",
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/co1rgi.webp",
    source: "rawg",
    genre: "Indie",
  },
  {
    id: "41494",
    name: "Hades",
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/co3p3d.webp",
    source: "rawg",
    genre: "Roguelike",
  },
  {
    id: "14593",
    name: "Celeste",
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/co1mhb.webp",
    source: "rawg",
    genre: "Indie",
  },
  {
    id: "57287",
    name: "It Takes Two",
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/co3lfm.webp",
    source: "igdb",
    genre: "Co-op",
  },
  {
    id: "119388",
    name: "Resident Evil Village",
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/co3jth.webp",
    source: "igdb",
    genre: "Horror",
  },
  {
    id: "3070",
    name: "Battlefield 2042",
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/co3q7b.webp",
    source: "rawg",
    genre: "FPS",
  },
  {
    id: "11355",
    name: "Genshin Impact",
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/co4kh1.webp",
    source: "rawg",
    genre: "RPG",
  },
  {
    id: "433",
    name: "Diablo IV",
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/co63np.webp",
    source: "igdb",
    genre: "RPG",
  },
  {
    id: "17000",
    name: "Escape from Tarkov",
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/co5voi.webp",
    source: "rawg",
    genre: "FPS",
  },
  {
    id: "99999",
    name: "Path of Exile",
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/co20kp.webp",
    source: "rawg",
    genre: "RPG",
  },
  {
    id: "10030",
    name: "Rainbow Six Siege",
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/co1wkc.webp",
    source: "igdb",
    genre: "Tactical",
  },
  {
    id: "11140",
    name: "Rust",
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/co5vlq.webp",
    source: "rawg",
    genre: "Survival",
  },
  {
    id: "9",
    name: "ARK: Survival Evolved",
    cover: "https://images.igdb.com/igdb/image/upload/t_cover_big/co1n2c.webp",
    source: "rawg",
    genre: "Survival",
  },
];

// ── GameSelector component ────────────────────────────────────────────────────
interface GameSelectorProps {
  selected: CuratedGame | null;
  onSelect: (game: CuratedGame | null) => void;
}

function GameSelector({ selected, onSelect }: GameSelectorProps) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [debouncedQuery, setDebouncedQuery] = useState("");

  useEffect(() => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setDebouncedQuery(query), 250);
    return () => clearTimeout(debounceRef.current);
  }, [query]);

  const filtered = useMemo(() => {
    if (!debouncedQuery.trim()) return CURATED_GAMES.slice(0, 12);
    const q = debouncedQuery.toLowerCase();
    return CURATED_GAMES.filter(
      (g) =>
        g.name.toLowerCase().includes(q) || g.genre.toLowerCase().includes(q),
    ).slice(0, 12);
  }, [debouncedQuery]);

  if (selected) {
    return (
      <div className="flex items-center gap-3 p-3 rounded-lg border border-border bg-card">
        <img
          src={selected.cover}
          alt={selected.name}
          className="w-10 h-14 object-cover rounded"
          onError={(e) => {
            (e.target as HTMLImageElement).src = "/placeholder.svg";
          }}
        />
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm truncate">{selected.name}</p>
          <Badge
            className={`text-xs mt-0.5 ${selected.source === "igdb" ? "bg-blue-500/20 text-blue-400 border-blue-500/30" : "bg-green-500/20 text-green-400 border-green-500/30"}`}
            variant="outline"
          >
            {selected.source.toUpperCase()}
          </Badge>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-7 w-7 shrink-0"
          onClick={() => onSelect(null)}
          data-ocid="game_selector.clear_button"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search games (optional)..."
          className="pl-9"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          data-ocid="game_selector.search_input"
        />
      </div>
      {open && (
        <div className="border border-border rounded-lg bg-card max-h-52 overflow-y-auto">
          {filtered.length === 0 ? (
            <p className="text-sm text-muted-foreground p-3 text-center">
              No games found
            </p>
          ) : (
            filtered.map((game) => (
              <button
                key={game.id + game.name}
                type="button"
                className="w-full flex items-center gap-3 p-2 hover:bg-accent transition-colors text-left"
                onClick={() => {
                  onSelect(game);
                  setOpen(false);
                  setQuery("");
                }}
                data-ocid={`game_selector.item.${game.id}`}
              >
                <img
                  src={game.cover}
                  alt={game.name}
                  className="w-8 h-11 object-cover rounded shrink-0"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = "/placeholder.svg";
                  }}
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{game.name}</p>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-xs text-muted-foreground">
                      {game.genre}
                    </span>
                    <Badge
                      className={`text-xs py-0 ${game.source === "igdb" ? "bg-blue-500/20 text-blue-400 border-blue-500/30" : "bg-green-500/20 text-green-400 border-green-500/30"}`}
                      variant="outline"
                    >
                      {game.source.toUpperCase()}
                    </Badge>
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

// ── GroupCard component ───────────────────────────────────────────────────────
interface GroupCardProps {
  group: GroupV2;
  callerPrincipal: string | undefined;
  index: number;
  onNavigate: (id: string) => void;
}

function GroupCard({
  group,
  callerPrincipal,
  index,
  onNavigate,
}: GroupCardProps) {
  const joinMutation = useJoinGroupV2();
  const leaveMutation = useLeaveGroup();

  const memberStrings = group.members.map((m) => m.toString());
  const isMember = callerPrincipal
    ? memberStrings.includes(callerPrincipal)
    : false;
  const isBanned = callerPrincipal
    ? group.bannedMembers.map((m) => m.toString()).includes(callerPrincipal)
    : false;

  const handleJoin = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const result = await joinMutation.mutateAsync(group.id);
      if (isErr(result)) {
        toast.error(result.err);
        return;
      }
      toast.success(`Joined ${group.name}!`);
    } catch {
      toast.error("Failed to join group");
    }
  };

  const handleLeave = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm(`Leave "${group.name}"?`)) return;
    try {
      const result = await leaveMutation.mutateAsync(group.id);
      if (isErr(result)) {
        toast.error(result.err);
        return;
      }
      toast.success("Left group");
    } catch {
      toast.error("Failed to leave group");
    }
  };

  return (
    <Card
      className="hover:shadow-lg transition-all cursor-pointer border-border hover:border-primary/40 group"
      onClick={() => onNavigate(group.id)}
      data-ocid={`groups.item.${index}`}
    >
      {group.game && (
        <div className="relative h-28 overflow-hidden rounded-t-lg">
          <img
            src={group.game.gameCover}
            alt={group.game.gameName}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = "none";
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background/80 to-transparent" />
          <Badge
            className={`absolute top-2 right-2 text-xs ${
              group.game.gameSource === "igdb"
                ? "bg-blue-500/80 text-blue-100 border-blue-400/50"
                : "bg-green-500/80 text-green-100 border-green-400/50"
            }`}
            variant="outline"
          >
            {String(group.game.gameSource).toUpperCase()}
          </Badge>
        </div>
      )}
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <CardTitle className="text-base truncate">{group.name}</CardTitle>
            {group.game && (
              <div className="flex items-center gap-1 mt-1">
                <Gamepad2 className="h-3 w-3 text-primary shrink-0" />
                <span className="text-xs text-primary font-medium truncate">
                  {group.game.gameName}
                </span>
              </div>
            )}
          </div>
        </div>
        <CardDescription className="text-sm line-clamp-2">
          {group.description || "No description"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground flex items-center gap-1">
            <Users className="h-3.5 w-3.5" />
            {group.members.length} members
          </span>
          {isBanned ? (
            <Badge variant="destructive" className="text-xs">
              Banned
            </Badge>
          ) : callerPrincipal ? (
            isMember ? (
              <Button
                size="sm"
                variant="outline"
                onClick={handleLeave}
                disabled={leaveMutation.isPending}
                data-ocid={`groups.leave_button.${index}`}
              >
                {leaveMutation.isPending ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  "Joined"
                )}
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={handleJoin}
                disabled={joinMutation.isPending}
                data-ocid={`groups.join_button.${index}`}
              >
                {joinMutation.isPending ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  "Join"
                )}
              </Button>
            )
          ) : (
            <Button
              size="sm"
              variant="outline"
              data-ocid={`groups.join_button.${index}`}
            >
              Join
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

// ── Main GroupsPage ───────────────────────────────────────────────────────────
export default function GroupsPage() {
  const navigate = useNavigate();
  const { identity } = useInternetIdentity();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedGame, setSelectedGame] = useState<CuratedGame | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const { data: groupsV2 = [], isLoading } = useGetAllGroupsV2();
  const createGroupV2 = useCreateGroupV2();

  const callerPrincipal = identity?.getPrincipal().toString();

  const filteredGroups = useMemo(() => {
    if (!searchQuery.trim()) return groupsV2;
    const q = searchQuery.toLowerCase();
    return groupsV2.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        g.description.toLowerCase().includes(q) ||
        g.game?.gameName.toLowerCase().includes(q),
    );
  }, [groupsV2, searchQuery]);

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identity) {
      toast.error("Please login to create a group");
      return;
    }
    if (!name.trim()) {
      toast.error("Please enter a group name");
      return;
    }

    try {
      const result = await createGroupV2.mutateAsync({
        name: name.trim(),
        description: description.trim(),
        gameId: selectedGame?.id ?? "",
        gameName: selectedGame?.name ?? "",
        gameCover: selectedGame?.cover ?? "",
        gameSource: selectedGame?.source ?? "",
      });
      if (isErr(result)) {
        toast.error(result.err);
        return;
      }
      toast.success("Group created successfully!");
      setOpen(false);
      setName("");
      setDescription("");
      setSelectedGame(null);
      const groupId = !isErr(result) ? result.ok : "";
      if (groupId) navigate({ to: "/groups/$groupId", params: { groupId } });
    } catch (error) {
      console.error("Failed to create group:", error);
      toast.error("Failed to create group. Please try again.");
    }
  };

  return (
    <div className="container py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Users className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold">Groups</h1>
            <p className="text-muted-foreground text-sm">
              Join communities around your favorite games
            </p>
          </div>
        </div>
        {identity && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2" data-ocid="groups.create_button">
                <Plus className="h-4 w-4" />
                Create Group
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Create New Group</DialogTitle>
                <DialogDescription>
                  Build a community around a game or shared interest
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateGroup} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Group Name *</Label>
                  <Input
                    id="name"
                    placeholder="Enter group name..."
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    data-ocid="groups.create_dialog.name_input"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    placeholder="What's this group about?"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={3}
                    data-ocid="groups.create_dialog.description_input"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Game (optional)</Label>
                  <GameSelector
                    selected={selectedGame}
                    onSelect={setSelectedGame}
                  />
                </div>
                <div className="flex gap-3">
                  <Button
                    type="submit"
                    disabled={createGroupV2.isPending}
                    className="flex-1"
                    data-ocid="groups.create_dialog.submit_button"
                  >
                    {createGroupV2.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        Creating...
                      </>
                    ) : (
                      "Create Group"
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setOpen(false)}
                    data-ocid="groups.create_dialog.cancel_button"
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search groups by name or game..."
          className="pl-9"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          data-ocid="groups.search_input"
        />
      </div>

      {/* Groups grid */}
      {isLoading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {["s1", "s2", "s3", "s4", "s5", "s6"].map((k) => (
            <Skeleton key={k} className="h-48 rounded-xl" />
          ))}
        </div>
      ) : filteredGroups.length === 0 ? (
        <div className="text-center py-16" data-ocid="groups.empty_state">
          <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">
            {searchQuery ? "No groups found" : "No groups yet"}
          </h3>
          <p className="text-muted-foreground mb-4">
            {searchQuery
              ? "Try a different search term"
              : "Be the first to create a group!"}
          </p>
          {identity && !searchQuery && (
            <Button
              onClick={() => setOpen(true)}
              data-ocid="groups.empty_create_button"
            >
              <Plus className="h-4 w-4 mr-2" />
              Create the First Group
            </Button>
          )}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredGroups.map((group, i) => (
            <GroupCard
              key={group.id}
              group={group}
              callerPrincipal={callerPrincipal}
              index={i + 1}
              onNavigate={(id) =>
                navigate({ to: "/groups/$groupId", params: { groupId: id } })
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
