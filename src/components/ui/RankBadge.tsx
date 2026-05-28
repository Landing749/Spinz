import { getRankFromMMR } from "@/lib/ranking";

type Size = "sm" | "md" | "lg" | "xl";

interface Props {
  mmr:  number;
  size?: Size;
  className?: string;
}

export default function RankBadge({ mmr, size = "sm", className = "" }: Props) {
  const rank = getRankFromMMR(mmr);
  return (
    <span
      className={`rank-badge rank-badge-${size} ${className}`}
      style={{
        color:       rank.color,
        borderColor: rank.color,
        background:  rank.glow,
        // expose as CSS var so box-shadow utility can pick it up
        ["--rank-glow" as string]: rank.glow,
      }}
    >
      {rank.name}
    </span>
  );
}
