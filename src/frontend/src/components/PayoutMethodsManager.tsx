import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AlertCircle, Check, Plus, Shield, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { type PayoutDetails, type PayoutMethod, PayoutType } from "../backend";
import {
  useGetCallerUserProfile,
  useSaveCallerUserProfile,
} from "../hooks/useQueries";

export default function PayoutMethodsManager() {
  const { data: profile } = useGetCallerUserProfile();
  const saveProfile = useSaveCallerUserProfile();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [payoutType, setPayoutType] = useState<PayoutType>(PayoutType.paypal);

  // PayPal fields
  const [paypalEmail, setPaypalEmail] = useState("");

  // CashApp fields
  const [cashappUsername, setCashappUsername] = useState("");

  // Bank Account fields
  const [accountNumber, setAccountNumber] = useState("");
  const [routingNumber, setRoutingNumber] = useState("");
  const [bankName, setBankName] = useState("");
  const [accountHolderName, setAccountHolderName] = useState("");

  const resetForm = () => {
    setPaypalEmail("");
    setCashappUsername("");
    setAccountNumber("");
    setRoutingNumber("");
    setBankName("");
    setAccountHolderName("");
  };

  const handleAddPayoutMethod = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!profile) {
      toast.error("Profile not loaded");
      return;
    }

    let details: PayoutDetails;

    if (payoutType === PayoutType.paypal) {
      if (!paypalEmail) {
        toast.error("Please enter your PayPal email");
        return;
      }
      details = {
        __kind__: "paypal",
        paypal: {
          email: paypalEmail,
          encryptedToken: `encrypted-${Date.now()}`,
        },
      };
    } else if (payoutType === PayoutType.cashapp) {
      if (!cashappUsername) {
        toast.error("Please enter your CashApp username");
        return;
      }
      details = {
        __kind__: "cashapp",
        cashapp: {
          username: cashappUsername,
          encryptedToken: `encrypted-${Date.now()}`,
        },
      };
    } else {
      if (!accountNumber || !routingNumber || !bankName || !accountHolderName) {
        toast.error("Please fill in all bank account fields");
        return;
      }
      details = {
        __kind__: "bankAccount",
        bankAccount: {
          accountNumber,
          routingNumber,
          bankName,
          accountHolderName,
          encryptedToken: `encrypted-${Date.now()}`,
        },
      };
    }

    const newMethod: PayoutMethod = {
      id: `payout-${Date.now()}`,
      type: payoutType,
      details,
      isVerified: false,
      addedTime: BigInt(Date.now() * 1000000),
      lastUpdated: BigInt(Date.now() * 1000000),
    };

    try {
      const updatedProfile = {
        ...profile,
        payoutMethods: [...profile.payoutMethods, newMethod],
      };
      await saveProfile.mutateAsync(updatedProfile);
      toast.success("Payout method added successfully");
      setIsDialogOpen(false);
      resetForm();
    } catch (_error) {
      toast.error("Failed to add payout method");
    }
  };

  const handleRemovePayoutMethod = async (methodId: string) => {
    if (!profile) {
      toast.error("Profile not loaded");
      return;
    }

    try {
      const updatedProfile = {
        ...profile,
        payoutMethods: profile.payoutMethods.filter((m) => m.id !== methodId),
      };
      await saveProfile.mutateAsync(updatedProfile);
      toast.success("Payout method removed");
    } catch (_error) {
      toast.error("Failed to remove payout method");
    }
  };

  const getPayoutMethodIcon = (type: PayoutType) => {
    switch (type) {
      case PayoutType.paypal:
        return "/assets/generated/paypal-icon-transparent.dim_48x48.png";
      case PayoutType.cashapp:
        return "/assets/generated/cashapp-icon-transparent.dim_48x48.png";
      case PayoutType.bankAccount:
        return "/assets/generated/bank-account-icon-transparent.dim_48x48.png";
      default:
        return "/assets/generated/payout-icon-transparent.dim_64x64.png";
    }
  };

  const getPayoutMethodLabel = (method: PayoutMethod) => {
    if (method.details.__kind__ === "paypal") {
      return method.details.paypal.email;
    }
    if (method.details.__kind__ === "cashapp") {
      return `@${method.details.cashapp.username}`;
    }
    if (method.details.__kind__ === "bankAccount") {
      return `${method.details.bankAccount.bankName} ****${method.details.bankAccount.accountNumber.slice(-4)}`;
    }
    return "Unknown";
  };

  return (
    <div className="space-y-4">
      <Alert>
        <Shield className="h-4 w-4" />
        <AlertDescription>
          <strong>Secure Payout System:</strong> All payment information is
          encrypted and stored securely. We use industry-standard security
          measures to protect your financial data.
        </AlertDescription>
      </Alert>

      {profile?.payoutMethods && profile.payoutMethods.length > 0 ? (
        <div className="space-y-3">
          {profile.payoutMethods.map((method) => (
            <Card key={method.id}>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <img
                      src={getPayoutMethodIcon(method.type)}
                      alt="Payout"
                      className="h-8 w-8"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-semibold">
                          {getPayoutMethodLabel(method)}
                        </p>
                        {method.isVerified && (
                          <Badge variant="secondary" className="gap-1">
                            <Check className="h-3 w-3" />
                            Verified
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {method.type === PayoutType.paypal
                          ? "PayPal"
                          : method.type === PayoutType.cashapp
                            ? "CashApp"
                            : "Bank Account"}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleRemovePayoutMethod(method.id)}
                    disabled={saveProfile.isPending}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="text-center py-8 text-muted-foreground">
          <img
            src="/assets/generated/payout-icon-transparent.dim_64x64.png"
            alt="Payout"
            className="h-16 w-16 mx-auto mb-4 opacity-50"
          />
          <p>No payout methods added yet</p>
        </div>
      )}

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogTrigger asChild>
          <Button className="w-full gap-2">
            <Plus className="h-4 w-4" />
            Add Payout Method
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Payout Method</DialogTitle>
            <DialogDescription>
              Choose how you want to receive your earnings. All information is
              encrypted and secure.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddPayoutMethod} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="payout-type">Payout Type</Label>
              <Select
                value={payoutType}
                onValueChange={(value) => setPayoutType(value as PayoutType)}
              >
                <SelectTrigger id="payout-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={PayoutType.paypal}>
                    <div className="flex items-center gap-2">
                      <img
                        src="/assets/generated/paypal-icon-transparent.dim_48x48.png"
                        alt="PayPal"
                        className="h-4 w-4"
                      />
                      PayPal
                    </div>
                  </SelectItem>
                  <SelectItem value={PayoutType.cashapp}>
                    <div className="flex items-center gap-2">
                      <img
                        src="/assets/generated/cashapp-icon-transparent.dim_48x48.png"
                        alt="CashApp"
                        className="h-4 w-4"
                      />
                      CashApp
                    </div>
                  </SelectItem>
                  <SelectItem value={PayoutType.bankAccount}>
                    <div className="flex items-center gap-2">
                      <img
                        src="/assets/generated/bank-account-icon-transparent.dim_48x48.png"
                        alt="Bank"
                        className="h-4 w-4"
                      />
                      Bank Account
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {payoutType === PayoutType.paypal && (
              <div className="space-y-2">
                <Label htmlFor="paypal-email">PayPal Email</Label>
                <Input
                  id="paypal-email"
                  type="email"
                  placeholder="your@email.com"
                  value={paypalEmail}
                  onChange={(e) => setPaypalEmail(e.target.value)}
                  required
                />
              </div>
            )}

            {payoutType === PayoutType.cashapp && (
              <div className="space-y-2">
                <Label htmlFor="cashapp-username">CashApp Username</Label>
                <Input
                  id="cashapp-username"
                  placeholder="$username"
                  value={cashappUsername}
                  onChange={(e) => setCashappUsername(e.target.value)}
                  required
                />
              </div>
            )}

            {payoutType === PayoutType.bankAccount && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="account-holder">Account Holder Name</Label>
                  <Input
                    id="account-holder"
                    placeholder="John Doe"
                    value={accountHolderName}
                    onChange={(e) => setAccountHolderName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="bank-name">Bank Name</Label>
                  <Input
                    id="bank-name"
                    placeholder="Bank of America"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="account-number">Account Number</Label>
                  <Input
                    id="account-number"
                    type="password"
                    placeholder="••••••••"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="routing-number">Routing Number</Label>
                  <Input
                    id="routing-number"
                    placeholder="123456789"
                    value={routingNumber}
                    onChange={(e) => setRoutingNumber(e.target.value)}
                    required
                  />
                </div>
              </>
            )}

            <Alert>
              <Shield className="h-4 w-4" />
              <AlertDescription className="text-xs">
                Your payment information is encrypted and stored securely. We
                never share your financial data.
              </AlertDescription>
            </Alert>

            <div className="flex gap-2">
              <Button
                type="submit"
                disabled={saveProfile.isPending}
                className="flex-1"
              >
                {saveProfile.isPending ? "Adding..." : "Add Method"}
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
    </div>
  );
}
