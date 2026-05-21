import { LoyaltyTier } from "../backend";

export function getTierName(tier: LoyaltyTier | string): string {
  if (tier === LoyaltyTier.platinum || tier === "platinum") return "Platinum";
  if (tier === LoyaltyTier.gold || tier === "gold") return "Gold";
  if (tier === LoyaltyTier.silver || tier === "silver") return "Silver";
  return "Bronze";
}

export function getTierIcon(tier: LoyaltyTier | string): string {
  if (tier === LoyaltyTier.platinum || tier === "platinum") return "💎";
  if (tier === LoyaltyTier.gold || tier === "gold") return "🥇";
  if (tier === LoyaltyTier.silver || tier === "silver") return "🥈";
  return "🥉";
}

export function getTierColor(tier: LoyaltyTier | string): string {
  if (tier === LoyaltyTier.platinum || tier === "platinum") return "#E5E4E2";
  if (tier === LoyaltyTier.gold || tier === "gold") return "#FFD700";
  if (tier === LoyaltyTier.silver || tier === "silver") return "#C0C0C0";
  return "#CD7F32";
}

/** Returns the points threshold for the NEXT tier, or current if already platinum */
export function getNextTierPoints(points: number): number {
  if (points < 500) return 500;
  if (points < 2000) return 2000;
  if (points < 10000) return 10000;
  return 10000; // already max
}

/** Returns the starting threshold for the current tier */
function getCurrentTierFloor(points: number): number {
  if (points >= 10000) return 10000;
  if (points >= 2000) return 2000;
  if (points >= 500) return 500;
  return 0;
}

/** Returns 0-100 progress within the current tier toward the next */
export function getTierProgress(points: number): number {
  if (points >= 10000) return 100;
  const floor = getCurrentTierFloor(points);
  const ceiling = getNextTierPoints(points);
  if (ceiling === floor) return 100;
  return Math.min(
    100,
    Math.round(((points - floor) / (ceiling - floor)) * 100),
  );
}
