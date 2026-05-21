import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Principal } from "@icp-sdk/core/principal";
import { Check, UserPlus, Users, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { type CoStreamInvitation, InvitationStatus } from "../backend";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useAcceptCoStreamInvitation,
  useCancelCoStreamInvitation,
  useDeclineCoStreamInvitation,
  useGetCoStreamInvitations,
  useSendCoStreamInvitation,
} from "../hooks/useQueries";

interface CoStreamManagerProps {
  streamId: string;
  isStreamer: boolean;
}

export default function CoStreamManager({
  streamId,
  isStreamer,
}: CoStreamManagerProps) {
  const { identity } = useInternetIdentity();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [inviteePrincipal, setInviteePrincipal] = useState("");
  const { data: invitations } = useGetCoStreamInvitations();
  const sendInvitation = useSendCoStreamInvitation();
  const acceptInvitation = useAcceptCoStreamInvitation();
  const declineInvitation = useDeclineCoStreamInvitation();
  const cancelInvitation = useCancelCoStreamInvitation();

  const streamInvitations =
    invitations?.filter((inv) => inv.streamId === streamId) || [];

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!identity) {
      toast.error("Please login to send invitations");
      return;
    }

    try {
      const principal = Principal.fromText(inviteePrincipal);
      const invitation: CoStreamInvitation = {
        id: `costream-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        inviter: identity.getPrincipal(),
        invitee: principal,
        streamId,
        status: InvitationStatus.pending,
        timestamp: BigInt(Date.now() * 1000000),
      };
      await sendInvitation.mutateAsync(invitation);
      toast.success("Co-stream invitation sent");
      setIsDialogOpen(false);
      setInviteePrincipal("");
    } catch (_error) {
      toast.error("Failed to send invitation. Please check the principal ID.");
    }
  };

  const handleAccept = async (invitationId: string) => {
    try {
      await acceptInvitation.mutateAsync(invitationId);
      toast.success("Co-stream invitation accepted");
    } catch (_error) {
      toast.error("Failed to accept invitation");
    }
  };

  const handleDecline = async (invitationId: string) => {
    try {
      await declineInvitation.mutateAsync(invitationId);
      toast.success("Co-stream invitation declined");
    } catch (_error) {
      toast.error("Failed to decline invitation");
    }
  };

  const handleCancel = async (invitationId: string) => {
    try {
      await cancelInvitation.mutateAsync(invitationId);
      toast.success("Co-stream invitation cancelled");
    } catch (_error) {
      toast.error("Failed to cancel invitation");
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <img
              src="/assets/generated/co-stream-icon-transparent.dim_64x64.png"
              alt="Co-Stream"
              className="h-6 w-6"
            />
            Co-Streaming
          </CardTitle>
          {isStreamer && (
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm" className="gap-2">
                  <UserPlus className="h-4 w-4" />
                  Invite Co-Host
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Invite Co-Host</DialogTitle>
                  <DialogDescription>
                    Invite another verified creator to co-host this stream with
                    you
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleInvite} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="invitee">Creator Principal ID</Label>
                    <Input
                      id="invitee"
                      placeholder="Enter principal ID..."
                      value={inviteePrincipal}
                      onChange={(e) => setInviteePrincipal(e.target.value)}
                      required
                    />
                    <p className="text-xs text-muted-foreground">
                      The creator must be a verified creator to accept co-stream
                      invitations
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      type="submit"
                      disabled={sendInvitation.isPending}
                      className="flex-1"
                    >
                      {sendInvitation.isPending
                        ? "Sending..."
                        : "Send Invitation"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsDialogOpen(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {streamInvitations.length > 0 ? (
          streamInvitations.map((invitation) => (
            <div
              key={invitation.id}
              className="flex items-center justify-between p-3 border rounded-lg"
            >
              <div className="flex items-center gap-3">
                <Users className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">
                    {invitation.invitee.toString().slice(0, 12)}...
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(
                      Number(invitation.timestamp) / 1000000,
                    ).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {invitation.status === InvitationStatus.pending &&
                  (isStreamer ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleCancel(invitation.id)}
                      disabled={cancelInvitation.isPending}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  ) : (
                    <>
                      <Button
                        size="sm"
                        variant="default"
                        onClick={() => handleAccept(invitation.id)}
                        disabled={acceptInvitation.isPending}
                      >
                        <Check className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDecline(invitation.id)}
                        disabled={declineInvitation.isPending}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </>
                  ))}
                <Badge
                  variant={
                    invitation.status === InvitationStatus.accepted
                      ? "default"
                      : invitation.status === InvitationStatus.pending
                        ? "secondary"
                        : "outline"
                  }
                >
                  {invitation.status}
                </Badge>
              </div>
            </div>
          ))
        ) : (
          <Alert>
            <Users className="h-4 w-4" />
            <AlertDescription>
              {isStreamer
                ? "No co-hosts invited yet. Invite verified creators to co-host this stream!"
                : "No co-stream invitations for this stream."}
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}
