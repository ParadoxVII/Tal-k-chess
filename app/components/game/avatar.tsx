import type { Character, Mood } from "@/lib/chess/characters";

const happy: Mood[] = ["capture", "winning", "win", "blunder", "mateSoon", "sacrifice"];
const sad: Mood[] = ["lostPiece", "losing", "loss"];

const features: Record<string, React.ReactNode> = {
  pip: (
    <>
      <path d="M50 14c-3-8 4-11 3-3 5-6 9 0 1 5z" fill="#c9821b" />
      <circle cx="50" cy="54" r="36" fill="#ffd65c" />
      <circle cx="27" cy="64" r="6" fill="#ffab73" opacity=".8" />
      <circle cx="73" cy="64" r="6" fill="#ffab73" opacity=".8" />
      <path d="M43 60h14l-7 8z" fill="#f28a2e" />
    </>
  ),
  bruno: (
    <>
      <circle cx="22" cy="26" r="12" fill="#8a5229" /><circle cx="78" cy="26" r="12" fill="#8a5229" />
      <circle cx="22" cy="26" r="6" fill="#d9a878" /><circle cx="78" cy="26" r="6" fill="#d9a878" />
      <circle cx="50" cy="54" r="36" fill="#a8683a" />
      <ellipse cx="50" cy="68" rx="18" ry="14" fill="#e6c09a" />
      <ellipse cx="50" cy="61" rx="6" ry="4" fill="#3b2314" />
    </>
  ),
  ada: (
    <>
      <path d="M16 18l22 10H62l22-10-6 30H22z" fill="#38608f" />
      <circle cx="50" cy="54" r="35" fill="#4b7bb8" />
      <circle cx="36" cy="48" r="14" fill="#e9f1fb" stroke="#f0c24b" strokeWidth="3" />
      <circle cx="64" cy="48" r="14" fill="#e9f1fb" stroke="#f0c24b" strokeWidth="3" />
      <path d="M45 60h10l-5 9z" fill="#f0a13a" />
    </>
  ),
  vex: (
    <>
      <path d="M50 14c26 0 36 20 34 40S68 90 50 90 18 74 16 54 24 14 50 14z" fill="#2f9e62" />
      <path d="M50 14l9 14-9 12-9-12zM24 34l8 8-4 10-8-6zM76 34l-8 8 4 10 8-6z" fill="#1d7446" />
      <path d="M50 80v12m0 0l-5 6m5-6l5 6" stroke="#e8413c" strokeWidth="3" fill="none" className="avatar-tongue" />
    </>
  ),
  ember: (
    <>
      <path className="avatar-flame" d="M50 2c6 14 22 18 28 36 8 26-4 54-28 54S14 64 22 38c3-9 9-12 11-20 6 4 8 8 9 13 5-8 9-16 8-29z" fill="#e4572e" />
      <path className="avatar-flame slow" d="M51 26c4 10 17 16 19 32 2 18-7 30-20 30S29 76 31 60c1-9 7-12 9-19 4 3 5 5 6 8 3-6 6-13 5-23z" fill="#ffb238" />
    </>
  ),
};

/** A small animated face. The mouth and brows follow the mood; the eyes blink and glance at the board. */
export function Avatar({ character, mood, thinking, size = 72 }: {
  character: Character; mood: Mood; thinking?: boolean; size?: number;
}) {
  const eyeY = character.id === "ember" ? 58 : 48;
  const mouthY = character.id === "ember" ? 72 : character.id === "vex" ? 68 : 74;
  const curve = happy.includes(mood) ? 9 : sad.includes(mood) ? -7 : 4;
  const sly = character.id === "vex" || character.id === "ember";
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={character.name}
      className={thinking ? "avatar avatar-thinking" : "avatar"}>
      {features[character.id]}
      <g className="avatar-eyes" fill="#1c1a18" style={{ transformOrigin: `50px ${eyeY}px` }}>
        <circle cx="36" cy={eyeY} r="5" /><circle cx="64" cy={eyeY} r="5" />
        <circle cx="38" cy={eyeY - 2} r="1.7" fill="#fff" /><circle cx="66" cy={eyeY - 2} r="1.7" fill="#fff" />
      </g>
      {sly && (
        <path d={`M27 ${eyeY - 11}l15 5M73 ${eyeY - 11}l-15 5`} stroke="#1c1a18" strokeWidth="3.5" strokeLinecap="round" />
      )}
      <path d={`M40 ${mouthY}q10 ${curve} 20 0`} stroke="#1c1a18" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  );
}
