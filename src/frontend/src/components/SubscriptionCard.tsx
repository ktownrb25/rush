import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { Principal } from "@icp-sdk/core/principal";
import { BadgeCheck, Check, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import { useSubscribeToCreator } from "../hooks/useQueries";

interface SubscriptionCardProps {
  creatorPrincipal: Principal;
  creatorName: string;
}

export default function SubscriptionCard({
  creatorPrincipal,
  creatorName,
}: SubscriptionCardProps) {
  const { identity } = useInternetIdentity();
  const subscribe = useSubscribeToCreator();
  const [isSubscribing, setIsSubscribing] = useState(false);

  const handleSubscribe = async () => {
    if (!identity) {
      toast.error("Please login to subscribe");
      return;
    }

    setIsSubscribing(true);
    try {
      await subscribe.mutateAsync(creatorPrincipal);
      toast.success(`Subscribed to ${creatorName}!`);
    } catch (error: any) {
      if (error.message?.includes("Already subscribed")) {
        toast.error("You are already subscribed to this creator");
      } else if (error.message?.includes("not verified")) {
        toast.error("This creator is not verified for monetization");
      } else {
        toast.error("Failed to subscribe. Please try again.");
      }
    } finally {
      setIsSubscribing(false);
    }
  };

  return (
    <Card className="relative overflow-hidden hover:shadow-lg transition-shadow">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Support Creator</span>
          <img
            src="/assets/generated/subscription-icon-transparent.dim_64x64.png"
            alt="Subscription"
            className="h-6 w-6"
          />
        </CardTitle>
        <CardDescription>Subscribe to support {creatorName}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-3xl font-bold">
          $3.99
          <span className="text-sm text-muted-foreground font-normal">
            /month
          </span>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-semibold">Benefits:</p>
          <ul className="space-y-2">
            <li className="flex items-start gap-2 text-sm">
              <Check className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
              <span>Support your favorite creator</span>
            </li>
            <li className="flex items-start gap-2 text-sm">
              <Check className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
              <span>Exclusive subscriber badge</span>
            </li>
            <li className="flex items-start gap-2 text-sm">
              <Check className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
              <span>Help creators earn 98% of subscription</span>
            </li>
          </ul>
        </div>

        <div className="p-3 bg-muted/50 rounded-lg text-xs text-muted-foreground">
          <div className="flex items-center gap-1 mb-1">
            <BadgeCheck className="h-3 w-3" />
            <span className="font-semibold">Revenue Split:</span>
          </div>
          <div className="space-y-0.5">
            <div>Creator receives: $3.91 (98%)</div>
            <div>Platform fee: $0.08 (2%)</div>
          </div>
        </div>

        <Button
          onClick={handleSubscribe}
          disabled={isSubscribing || subscribe.isPending}
          className="w-full gap-2"
        >
          {isSubscribing || subscribe.isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Subscribing...
            </>
          ) : (
            "Subscribe for $3.99/mo"
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
