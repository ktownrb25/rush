import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Bell, Globe, Settings } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  Language,
  NotificationFrequency,
  type NotificationPreferences,
} from "../backend";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useGetCallerUserProfile,
  useUpdateLanguagePreference,
  useUpdateNotificationPreferences,
} from "../hooks/useQueries";

export default function SettingsPage() {
  const { identity } = useInternetIdentity();
  const { data: profile } = useGetCallerUserProfile();
  const updateNotificationPrefs = useUpdateNotificationPreferences();
  const updateLanguage = useUpdateLanguagePreference();

  const [notificationPrefs, setNotificationPrefs] =
    useState<NotificationPreferences>(
      profile?.notificationPreferences || {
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
    );

  const [language, setLanguage] = useState<Language>(
    profile?.languagePreference || Language.english,
  );

  if (!identity) {
    return (
      <div className="container py-8 text-center">
        <Settings className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold mb-2">Login Required</h2>
        <p className="text-muted-foreground">Please login to access settings</p>
      </div>
    );
  }

  const handleSaveNotifications = async () => {
    try {
      await updateNotificationPrefs.mutateAsync(notificationPrefs);
      toast.success("Notification preferences saved");
    } catch (_error) {
      toast.error("Failed to save notification preferences");
    }
  };

  const handleSaveLanguage = async () => {
    try {
      await updateLanguage.mutateAsync(language);
      toast.success("Language preference saved");
    } catch (_error) {
      toast.error("Failed to save language preference");
    }
  };

  return (
    <div className="container py-8 max-w-4xl">
      <div className="flex items-center gap-3 mb-8">
        <Settings className="h-8 w-8" />
        <h1 className="text-4xl font-bold">Settings</h1>
      </div>

      <Tabs defaultValue="notifications">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="notifications" className="gap-2">
            <Bell className="h-4 w-4" />
            Notifications
          </TabsTrigger>
          <TabsTrigger value="language" className="gap-2">
            <Globe className="h-4 w-4" />
            Language
          </TabsTrigger>
        </TabsList>

        <TabsContent value="notifications" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <img
                  src="/assets/generated/push-notification-icon-transparent.dim_64x64.png"
                  alt="Notifications"
                  className="h-8 w-8"
                />
                <div>
                  <CardTitle>Push Notifications</CardTitle>
                  <CardDescription>
                    Manage your notification preferences for mobile and desktop
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label
                    htmlFor="push-enabled"
                    className="text-base font-semibold"
                  >
                    Enable Push Notifications
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Receive notifications on your devices
                  </p>
                </div>
                <Switch
                  id="push-enabled"
                  checked={notificationPrefs.pushNotificationsEnabled}
                  onCheckedChange={(checked) =>
                    setNotificationPrefs({
                      ...notificationPrefs,
                      pushNotificationsEnabled: checked,
                    })
                  }
                />
              </div>

              <div className="pt-4 border-t space-y-4">
                <h3 className="font-semibold">Notification Types</h3>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="live-notif">
                      Live Stream Notifications
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      When followed creators go live
                    </p>
                  </div>
                  <Switch
                    id="live-notif"
                    checked={notificationPrefs.liveStreamNotifications}
                    onCheckedChange={(checked) =>
                      setNotificationPrefs({
                        ...notificationPrefs,
                        liveStreamNotifications: checked,
                      })
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="upload-notif">
                      New Upload Notifications
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      When followed creators upload videos
                    </p>
                  </div>
                  <Switch
                    id="upload-notif"
                    checked={notificationPrefs.newUploadNotifications}
                    onCheckedChange={(checked) =>
                      setNotificationPrefs({
                        ...notificationPrefs,
                        newUploadNotifications: checked,
                      })
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="comment-notif">Comment Notifications</Label>
                    <p className="text-sm text-muted-foreground">
                      When someone comments on your content
                    </p>
                  </div>
                  <Switch
                    id="comment-notif"
                    checked={notificationPrefs.commentNotifications}
                    onCheckedChange={(checked) =>
                      setNotificationPrefs({
                        ...notificationPrefs,
                        commentNotifications: checked,
                      })
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="like-notif">Like Notifications</Label>
                    <p className="text-sm text-muted-foreground">
                      When someone likes your content
                    </p>
                  </div>
                  <Switch
                    id="like-notif"
                    checked={notificationPrefs.likeNotifications}
                    onCheckedChange={(checked) =>
                      setNotificationPrefs({
                        ...notificationPrefs,
                        likeNotifications: checked,
                      })
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="friend-notif">
                      Friend Request Notifications
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      When you receive friend requests
                    </p>
                  </div>
                  <Switch
                    id="friend-notif"
                    checked={notificationPrefs.friendRequestNotifications}
                    onCheckedChange={(checked) =>
                      setNotificationPrefs({
                        ...notificationPrefs,
                        friendRequestNotifications: checked,
                      })
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="sub-notif">
                      Subscription Notifications
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      When someone subscribes to you
                    </p>
                  </div>
                  <Switch
                    id="sub-notif"
                    checked={notificationPrefs.subscriptionNotifications}
                    onCheckedChange={(checked) =>
                      setNotificationPrefs({
                        ...notificationPrefs,
                        subscriptionNotifications: checked,
                      })
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="important-notif">Important Updates</Label>
                    <p className="text-sm text-muted-foreground">
                      Platform announcements and important news
                    </p>
                  </div>
                  <Switch
                    id="important-notif"
                    checked={notificationPrefs.importantUpdates}
                    onCheckedChange={(checked) =>
                      setNotificationPrefs({
                        ...notificationPrefs,
                        importantUpdates: checked,
                      })
                    }
                  />
                </div>
              </div>

              <div className="pt-4 border-t space-y-4">
                <h3 className="font-semibold">Notification Frequency</h3>
                <Select
                  value={notificationPrefs.notificationFrequency}
                  onValueChange={(value) =>
                    setNotificationPrefs({
                      ...notificationPrefs,
                      notificationFrequency: value as NotificationFrequency,
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NotificationFrequency.instant}>
                      Instant
                    </SelectItem>
                    <SelectItem value={NotificationFrequency.dailyDigest}>
                      Daily Digest
                    </SelectItem>
                    <SelectItem value={NotificationFrequency.weekly}>
                      Weekly Summary
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="pt-4 border-t space-y-4">
                <h3 className="font-semibold">Quiet Hours</h3>
                <p className="text-sm text-muted-foreground">
                  Set hours when you don't want to receive notifications
                </p>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="quiet-start">Start Time (Hour)</Label>
                    <Input
                      id="quiet-start"
                      type="number"
                      min="0"
                      max="23"
                      placeholder="22"
                      value={
                        notificationPrefs.quietHoursStart
                          ? Number(notificationPrefs.quietHoursStart)
                          : ""
                      }
                      onChange={(e) =>
                        setNotificationPrefs({
                          ...notificationPrefs,
                          quietHoursStart: e.target.value
                            ? BigInt(e.target.value)
                            : undefined,
                        })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="quiet-end">End Time (Hour)</Label>
                    <Input
                      id="quiet-end"
                      type="number"
                      min="0"
                      max="23"
                      placeholder="8"
                      value={
                        notificationPrefs.quietHoursEnd
                          ? Number(notificationPrefs.quietHoursEnd)
                          : ""
                      }
                      onChange={(e) =>
                        setNotificationPrefs({
                          ...notificationPrefs,
                          quietHoursEnd: e.target.value
                            ? BigInt(e.target.value)
                            : undefined,
                        })
                      }
                    />
                  </div>
                </div>
              </div>

              <Button
                onClick={handleSaveNotifications}
                disabled={updateNotificationPrefs.isPending}
                className="w-full"
              >
                {updateNotificationPrefs.isPending
                  ? "Saving..."
                  : "Save Notification Preferences"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="language" className="space-y-6 mt-6">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <img
                  src="/assets/generated/language-icon-transparent.dim_64x64.png"
                  alt="Language"
                  className="h-8 w-8"
                />
                <div>
                  <CardTitle>Language Preference</CardTitle>
                  <CardDescription>
                    Choose your preferred language for the platform interface
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <Label htmlFor="language-select">Interface Language</Label>
                <Select
                  value={language}
                  onValueChange={(value) => setLanguage(value as Language)}
                >
                  <SelectTrigger id="language-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={Language.english}>English</SelectItem>
                    <SelectItem value={Language.spanish}>
                      Español (Spanish)
                    </SelectItem>
                    <SelectItem value={Language.french}>
                      Français (French)
                    </SelectItem>
                    <SelectItem value={Language.german}>
                      Deutsch (German)
                    </SelectItem>
                    <SelectItem value={Language.portuguese}>
                      Português (Portuguese)
                    </SelectItem>
                    <SelectItem value={Language.japanese}>
                      日本語 (Japanese)
                    </SelectItem>
                    <SelectItem value={Language.korean}>
                      한국어 (Korean)
                    </SelectItem>
                    <SelectItem value={Language.chinese}>
                      中文 (Chinese)
                    </SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-sm text-muted-foreground">
                  This will change the language of menus, buttons, and system
                  text. User-generated content will remain in its original
                  language.
                </p>
              </div>

              <Button
                onClick={handleSaveLanguage}
                disabled={updateLanguage.isPending}
                className="w-full"
              >
                {updateLanguage.isPending
                  ? "Saving..."
                  : "Save Language Preference"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
