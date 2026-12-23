import type { CSSProperties } from "react";

/** The magnet holding an object on the door (fridge.css). */
export function Magnet({ color }: { color?: string }) {
  return <span className="fridge-magnet fridge-magnet-pin" style={color ? ({ "--magnet": color } as CSSProperties) : undefined} aria-hidden />;
}
