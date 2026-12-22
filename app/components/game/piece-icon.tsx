/**
 * Chess pieces drawn as SVG. Unicode chess characters depend on the system
 * font, and some systems show the pawn as an emoji that ignores its colour.
 */
const shapes: Record<string, { body: React.ReactNode; detail?: string }> = {
  p: {
    body: (
      <path d="M22.5 7.5a6 6 0 0 1 4 10.4l2 2.6h-3c.6 4.8 2.4 8.2 5.5 11.5H14c3.100-3.300 4.900-6.700 5.500-11.500h-3l2-2.600a6 6 0 0 1 4-10.400zM11.500 39.500v-4c0-2 1.500-3.500 3.500-3.500h15c2 0 3.500 1.500 3.500 3.500v4z" />
    ),
  },
  r: {
    body: (
      <path d="M11 7h5.500v3.500h3.500V7h5v3.500h3.500V7H34v8.500L30.500 19v12.500H14.500V19L11 15.500zM9.500 39.500v-4c0-2 1.500-4 3.500-4h19c2 0 3.500 2 3.500 4v4z" />
    ),
    detail: "M14.500 19h16M14.500 28.500h16",
  },
  n: {
    body: (
      <path d="M16.500 5.500l4 3.500c10 .5 15.500 8.500 14 22.500h-20c-.5-6 5-8.500 6.500-13.500-2.500.5-4 3-6.500 4.500-1.500 1-4.500 1-5.500-1-.8-1.500 0-3 1-4.500l5-7zM9.500 39.500v-4c0-2 1.500-4 3.500-4h19.500c2 0 3.500 2 3.500 4v4z" />
    ),
    detail: "M18.200 13.200h.1M27 13c3 3.500 4.300 8 4.200 14",
  },
  b: {
    body: (
      <path d="M22.500 3.500a3 3 0 0 1 1.800 5.400c5.500 3.600 8.700 8.600 8.700 13.600 0 3.500-1.700 6.500-4.500 9h-12c-2.800-2.500-4.500-5.500-4.500-9 0-5 3.200-10 8.700-13.600a3 3 0 0 1 1.800-5.400zM9.500 39.500v-3.500c0-2.500 1.500-4.500 4-4.500h18c2.500 0 4 2 4 4.500v3.500z" />
    ),
    detail: "M22.500 15.500v8M18.500 19.500h8",
  },
  q: {
    body: (
      <>
        <path d="M6.500 13.500l6 18h20l6-18-8 8.500-1.800-13-6.200 12-6.200-12-1.800 13zM10 39.500v-4c0-2 1.500-4 3.500-4h18c2 0 3.500 2 3.500 4v4z" />
        <circle cx="6.500" cy="12" r="2.600" /><circle cx="16.300" cy="7.500" r="2.600" />
        <circle cx="28.700" cy="7.500" r="2.600" /><circle cx="38.500" cy="12" r="2.600" />
      </>
    ),
    detail: "M13 27.500h19",
  },
  k: {
    body: (
      <path d="M20.700 3h3.600v3.200h3.200v3.500h-3.200v4.500c4-3.500 12.700-2.700 13.700 4 .8 5.500-4.500 9-5.500 13.300h-20c-1-4.300-6.300-7.800-5.500-13.300 1-6.700 9.700-7.500 13.700-4V9.700h-3.200V6.200h3.200zM10 39.500v-4c0-2 1.500-4 3.500-4h18c2 0 3.500 2 3.500 4v4z" />
    ),
    detail: "M22.500 17v11M13.500 27.500h18",
  },
};

type PieceIconProps = { type: string; fill?: string; stroke?: string; detail?: string; className?: string };

export function PieceIcon({ type, fill = "currentColor", stroke = "none", detail, className }: PieceIconProps) {
  const shape = shapes[type];
  return (
    <svg viewBox="0 0 45 45" className={className} aria-hidden strokeLinejoin="round" strokeLinecap="round">
      <g fill={fill} stroke={stroke} strokeWidth="1.6">{shape.body}</g>
      {detail && shape.detail && (
        <path d={shape.detail} fill="none" stroke={detail} strokeWidth={type === "n" ? 2.2 : 1.7} />
      )}
    </svg>
  );
}

/** Colours for a piece of the given side, taken from the board theme. */
export function pieceColors(color: "w" | "b", pieces: { light: string; dark: string }) {
  return color === "w"
    ? { fill: pieces.light, stroke: "#1c2622", detail: "#1c2622" }
    : { fill: pieces.dark, stroke: "#0d1210", detail: "rgba(255,255,255,.6)" };
}
