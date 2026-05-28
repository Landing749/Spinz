import Image from "next/image";
import { avatarColor, initials } from "@/lib/utils";

interface Props {
  src?:      string | null;
  name:      string;
  size?:     number;
  className?: string;
  style?:    React.CSSProperties;
  onClick?:  () => void;
}

export default function Avatar({ src, name, size = 36, className = "", style, onClick }: Props) {
  const color = avatarColor(name);
  const init  = initials(name);

  if (src) {
    return (
      <Image
        src={src}
        alt={name}
        width={size}
        height={size}
        className={`rounded-full object-cover flex-shrink-0 ${className}`}
        style={{ width: size, height: size, border: "2px solid var(--b1)", ...style }}
        onClick={onClick}
        unoptimized
      />
    );
  }

  return (
    <div
      className={`rounded-full flex items-center justify-center flex-shrink-0 font-bold select-none ${className}`}
      style={{
        width:      size,
        height:     size,
        background: `${color}18`,
        border:     `2px solid ${color}44`,
        color,
        fontSize:   size * 0.36,
        fontFamily: "var(--font-display)",
        fontWeight: 800,
        cursor:     onClick ? "pointer" : "default",
        ...style,
      }}
      onClick={onClick}
    >
      {init}
    </div>
  );
}
