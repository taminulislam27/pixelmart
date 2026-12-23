import { BadgeCheck } from "lucide-react";

export default function VerifiedBadge() {
  return (
    <span title="Verified seller" className="inline-flex items-center gap-1 text-xs font-semibold text-success">
      <BadgeCheck size={14} aria-hidden /> Verified
    </span>
  );
}
