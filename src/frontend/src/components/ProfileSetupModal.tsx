import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Eye, Video, Zap } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  AccountType,
  Language,
  NotificationFrequency,
  type UserProfile,
} from "../backend";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useGetCallerUserProfile,
  useSaveCallerUserProfile,
} from "../hooks/useQueries";

export default function ProfileSetupModal() {
  const { identity } = useInternetIdentity();
  const {
    data: userProfile,
    isLoading: profileLoading,
    isFetched,
  } = useGetCallerUserProfile();
  const saveProfile = useSaveCallerUserProfile();

  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [accountType, setAccountType] = useState<
    "creator" | "viewer" | "both" | null
  >(null);

  const isAuthenticated = !!identity;
  const showProfileSetup =
    isAuthenticated && !profileLoading && isFetched && userProfile === null;

  useEffect(() => {
    if (userProfile) {
      setUsername(userProfile.username);
      setDisplayName(userProfile.displayName);
      setBio(userProfile.bio);
    }
  }, [userProfile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !displayName.trim()) {
      toast.error("Username and display name are required");
      return;
    }
    if (!accountType) {
      toast.error("Please select how you'll use Rush");
      return;
    }

    const profilePayload: UserProfile = {
      username: username.trim(),
      displayName: displayName.trim(),
      bio: bio.trim(),
      avatarUrl: "/assets/generated/default-avatar.dim_200x200.png",
      uploadedVideos: [],
      followers: BigInt(0),
      following: BigInt(0),
      friends: [],
      isNewStreamer: true,
      streamCount: BigInt(0),
      has4KStreaming: false,
      isVerifiedCreator: true,
      adOptIn: false,
      earnings: {
        subscriptionRevenue: BigInt(0),
        adRevenue: BigInt(0),
        viewPayments: BigInt(0),
        totalEarnings: BigInt(0),
        payoutHistory: [],
      },
      notificationPreferences: {
        pushNotificationsEnabled: true,
        liveStreamNotifications: true,
        newUploadNotifications: true,
        commentNotifications: true,
        likeNotifications: true,
        friendRequestNotifications: true,
        subscriptionNotifications: true,
        importantUpdates: true,
        notificationFrequency: NotificationFrequency.instant,
        quietHoursStart: undefined,
        quietHoursEnd: undefined,
      },
      languagePreference: Language.english,
      payoutMethods: [],
      rtmpStreamKey: undefined,
      accountType:
        accountType === "creator"
          ? AccountType.creator
          : accountType === "viewer"
            ? AccountType.viewer
            : AccountType.both,
    };

    try {
      await saveProfile.mutateAsync(profilePayload);
      toast.success("Profile created successfully!");
    } catch (error) {
      toast.error("Failed to create profile");
      console.error(error);
    }
  };

  const options: Array<{
    value: "creator" | "viewer" | "both";
    label: string;
    description: string;
    icon: React.ReactNode;
  }> = [
    {
      value: "creator",
      label: "Creator",
      description: "Stream live, upload videos, and monetize your content",
      icon: <Video className="h-6 w-6" />,
    },
    {
      value: "viewer",
      label: "Viewer",
      description: "Watch content, browse social feeds, and follow creators",
      icon: <Eye className="h-6 w-6" />,
    },
    {
      value: "both",
      label: "Both",
      description: "Full access to all Rush features — create and consume",
      icon: <Zap className="h-6 w-6" />,
    },
  ];

  return (
    <Dialog open={showProfileSetup}>
      <DialogContent
        className="sm:max-w-lg"
        onInteractOutside={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>Welcome to RUSH!</DialogTitle>
          <DialogDescription>
            Let's set up your profile to get started.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="username">Username</Label>
            <Input
              id="username"
              placeholder="Enter your username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              data-ocid="profile.username_input"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="displayName">Display Name</Label>
            <Input
              id="displayName"
              placeholder="Enter your display name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              required
              data-ocid="profile.displayname_input"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="bio">Bio (Optional)</Label>
            <Textarea
              id="bio"
              placeholder="Tell us about yourself"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={3}
              data-ocid="profile.bio_input"
            />
          </div>

          <div className="space-y-3">
            <Label className="text-base font-semibold">
              How will you use Rush?
            </Label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {options.map((opt) => {
                const isSelected = accountType === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setAccountType(opt.value)}
                    data-ocid={`profile.accounttype_${opt.value}_button`}
                    className={[
                      "relative flex flex-col items-center gap-2 rounded-xl border-2 p-4 text-center transition-all duration-200",
                      "bg-card/60 hover:bg-card",
                      isSelected
                        ? "border-primary bg-primary/10 neon-glow-orange"
                        : "border-border hover:border-primary/50",
                    ].join(" ")}
                  >
                    <div
                      className={[
                        "flex h-10 w-10 items-center justify-center rounded-full transition-colors",
                        isSelected
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground",
                      ].join(" ")}
                    >
                      {opt.icon}
                    </div>
                    <div className="space-y-1">
                      <p
                        className={[
                          "text-sm font-bold",
                          isSelected ? "text-primary" : "text-foreground",
                        ].join(" ")}
                      >
                        {opt.label}
                      </p>
                      <p className="text-xs leading-snug text-muted-foreground">
                        {opt.description}
                      </p>
                    </div>
                    {isSelected && (
                      <div className="absolute right-2 top-2 h-3 w-3 rounded-full bg-primary neon-glow-orange" />
                    )}
                  </button>
                );
              })}
            </div>
            {!accountType && (
              <p className="text-xs text-destructive">
                Please select an account type to continue
              </p>
            )}
          </div>

          <Button
            type="submit"
            className="w-full"
            disabled={saveProfile.isPending}
            data-ocid="profile.submit_button"
          >
            {saveProfile.isPending ? "Creating Profile..." : "Create Profile"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
