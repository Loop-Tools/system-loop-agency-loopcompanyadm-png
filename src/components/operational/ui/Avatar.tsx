"use client";
import { AVATAR_COLORS } from "../constants";

function getAvatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

interface AvatarProps {
  name: string;
  avatar?: string | null;
  size?: number;
  className?: string;
}

export function Avatar({ name, avatar, size = 28, className = "" }: AvatarProps) {
  const initials = name.split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase();
  const bg = getAvatarColor(name);
  const style = { width: size, height: size, fontSize: Math.round(size * 0.38) };

  if (avatar) {
    return (
      <img src={avatar} alt={name} title={name}
        className={`rounded-full object-cover flex-shrink-0 ${className}`}
        style={style} />
    );
  }
  return (
    <div title={name}
      className={`rounded-full flex items-center justify-center text-white font-semibold flex-shrink-0 select-none ${className}`}
      style={{ ...style, background: bg }}>
      {initials}
    </div>
  );
}

interface AvatarStackProps {
  people: { id: string; name: string; avatar?: string | null }[];
  size?: number;
  max?: number;
}

export function AvatarStack({ people, size = 28, max = 3 }: AvatarStackProps) {
  if (!people || people.length === 0) {
    return (
      <div className="rounded-full border-2 border-dashed flex items-center justify-center flex-shrink-0"
        style={{ borderColor: "#C5C7D0", color: "#C5C7D0", width: size, height: size }}>
        <span style={{ fontSize: 14 }}>+</span>
      </div>
    );
  }

  const visible = people.slice(0, max);
  const extra = people.length - visible.length;

  return (
    <div className="flex items-center" style={{ marginLeft: visible.length > 1 ? 4 : 0 }}>
      {visible.map((p, i) => (
        <Avatar key={p.id} name={p.name} avatar={p.avatar} size={size}
          className={i > 0 ? "-ml-2" : ""} />
      ))}
      {extra > 0 && (
        <div className="rounded-full flex items-center justify-center text-white text-xs font-semibold -ml-2 flex-shrink-0"
          style={{ width: size, height: size, background: "#C5C7D0", fontSize: 10 }}>
          +{extra}
        </div>
      )}
    </div>
  );
}
