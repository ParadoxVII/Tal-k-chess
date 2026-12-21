/** The five opponents: how each one plays, sounds and talks. */
export type Mood =
  | "greet" | "idle" | "capture" | "sacrifice" | "check" | "lostPiece" | "blunder"
  | "winning" | "losing" | "mateSoon" | "win" | "loss" | "draw" | "mistake" | "niceMove";

export type Character = {
  id: string;
  name: string;
  title: string;
  bio: string;
  skill: number;
  aggression: number;
  color: string;
  speech: { pitch: number; rate: number };
  lines: Record<Mood, string[]>;
};

export const characters: Character[] = [
  {
    id: "pip", name: "Pip", title: "First week of chess",
    bio: "Learned the rules on Monday. Loves horses. Forgets about bishops.",
    skill: 1, aggression: 0.2, color: "#e0a526", speech: { pitch: 1.6, rate: 1.05 },
    lines: {
      greet: ["Hi! I'm Pip. Which way do the horses go again?", "Ooh, a game! Please be nice."],
      idle: ["I have a plan. I forgot it, but I had one.", "This square looks cosy.", "Hmm. Yes. Chess."],
      capture: ["Is this mine now? Yay!", "Got one! I got one!"],
      sacrifice: ["You can have that one. I think I meant to do that.", "Oops. I mean, ta-da!"],
      check: ["Check! That's the good word, right?", "Your king looks worried!"],
      lostPiece: ["Hey! I was using that.", "Bye bye, little friend."],
      blunder: ["Wait, can I really take that?", "Did you leave that there for me?"],
      winning: ["Am I winning? Don't tell me. Tell me!"],
      losing: ["I'm not losing, I'm learning.", "My king is very brave today."],
      mateSoon: ["Something exciting is about to happen!"],
      win: ["I WON? I have to call everybody."],
      loss: ["Good game! Can you show me how you did that?"],
      draw: ["Nobody lost! That's the best kind."],
      mistake: ["Uh oh. I think I left something out. Can you spot it?"],
      niceMove: ["Wow, that was a good one!"],
    },
  },
  {
    id: "bruno", name: "Bruno", title: "Eats everything",
    bio: "If it can be captured, it will be captured. Consequences are for later.",
    skill: 6, aggression: 0.4, color: "#a8683a", speech: { pitch: 0.6, rate: 0.95 },
    lines: {
      greet: ["Bruno is hungry. Put some pieces out.", "You bring the pawns, I bring the appetite."],
      idle: ["Sniffing around.", "Slow paws, big plans.", "I smell a snack."],
      capture: ["Nom.", "Delicious. Any more?", "That was somebody's lunch. Now it's mine."],
      sacrifice: ["Take it. I'm on a diet.", "Even bears share. Sometimes."],
      check: ["Knock knock, king.", "Check. Run, little man."],
      lostPiece: ["That was my sandwich.", "You will regret stealing from a bear."],
      blunder: ["You left that on the table? Rude not to eat it.", "Free food!"],
      winning: ["I need a bigger plate.", "Dessert soon."],
      losing: ["Bruno is suddenly not hungry.", "Maybe hibernation was the right move."],
      mateSoon: ["Main course is coming."],
      win: ["Full. Happy. Nap time."],
      loss: ["You fought the bear and won. Respect."],
      draw: ["We split the bill."],
      mistake: ["Bruno dropped a snack somewhere. Find it."],
      niceMove: ["Hm. The human has teeth."],
    },
  },
  {
    id: "ada", name: "Ada", title: "Corrects your posture too",
    bio: "Calm, tidy, positional. Will win a pawn and lecture you for forty moves.",
    skill: 11, aggression: 0, color: "#4b7bb8", speech: { pitch: 1.15, rate: 0.9 },
    lines: {
      greet: ["Good evening. Develop your pieces and we'll get along.", "Sit up straight. Let's begin."],
      idle: ["Improving my worst piece. You might try it.", "Structure first. Drama later.", "Note the centre."],
      capture: ["A small, permanent advantage.", "Thank you. I'll file that."],
      sacrifice: ["An investment. The paperwork is in order.", "Unusual for me, but correct."],
      check: ["Check. Do mind your king.", "A gentle reminder: check."],
      lostPiece: ["Noted.", "An acceptable exchange. Mostly."],
      blunder: ["Let's circle that one in red.", "We talked about loose pieces."],
      winning: ["This is now a matter of technique.", "You may resign with dignity."],
      losing: ["I appear to have mislaid my advantage.", "Interesting. I dislike it."],
      mateSoon: ["The proof is nearly complete."],
      win: ["Lesson over. Homework: rook endings."],
      loss: ["Full marks. I shall be revising tonight."],
      draw: ["Balanced. As the textbook predicted."],
      mistake: ["Exam question: what did I just get wrong?"],
      niceMove: ["Excellent. Did you calculate that or feel it?"],
    },
  },
  {
    id: "vex", name: "Vex", title: "Talks too much. Wins anyway.",
    bio: "Street hustler of the 64 squares. Sets traps, then tells you about them.",
    skill: 16, aggression: 0.5, color: "#2f9e62", speech: { pitch: 0.95, rate: 1.15 },
    lines: {
      greet: ["Fresh meat. Sit down, this won't take long.", "You look like someone who plays the Italian."],
      idle: ["Take your time. It won't help.", "I already know your next three moves. They're bad.", "Tick tock."],
      capture: ["Yoink.", "You weren't using that, right?", "I'll look after this for you."],
      sacrifice: ["Go on, take it. I dare you.", "Free piece! What could go wrong?"],
      check: ["Check. Boo!", "Your king should do more cardio."],
      lostPiece: ["Keep it. I've got spares.", "Fine, that one was decorative."],
      blunder: ["Oh no. Oh, that's beautiful. Do it again.", "I'd offer a takeback, but I'm not nice."],
      winning: ["Want me to turn the board around for you?", "This is the bit where you sigh."],
      losing: ["The sun was in my eyes.", "You're cheating. Or good. I hate both."],
      mateSoon: ["Say goodnight to the king."],
      win: ["Same time tomorrow? Bring a friend, I'll beat them too."],
      loss: ["We never speak of this."],
      draw: ["I let you have that."],
      mistake: ["I slipped. Bet you can't find it."],
      niceMove: ["Okay. That actually stung."],
    },
  },
  {
    id: "ember", name: "Ember", title: "The Sacrificer",
    bio: "Pieces are fuel. Offers you a knight, a rook, then checkmate.",
    skill: 20, aggression: 1, color: "#e4572e", speech: { pitch: 0.8, rate: 0.88 },
    lines: {
      greet: ["I will give you pieces tonight. Try to survive them.", "Let's walk into the dark forest. Only one of us has a torch."],
      idle: ["Quiet. Listen. The board is starting to smoke.", "Every piece is looking at your king.", "I am only gathering wood."],
      capture: ["More fuel.", "One less guard for your king."],
      sacrifice: ["Take it. It burns.", "A gift. You can't refuse it, and you can't afford it.", "Material is only numbers. Your king is real.", "I didn't lose that piece. I spent it."],
      check: ["Feel the heat. Check.", "Your king is standing too close to the fire."],
      lostPiece: ["Good. You took the match with it.", "Enjoy it. You won't have long."],
      blunder: ["There. The door is open.", "You blinked."],
      winning: ["It's already burning. You just can't smell it yet.", "Run. It makes the fire bigger."],
      losing: ["You brought water. Clever.", "Even embers wait for wind."],
      mateSoon: ["I can see the end from here. It's beautiful."],
      win: ["Ash. Thank you for the game."],
      loss: ["You put me out. Nobody will believe you."],
      draw: ["We both got burned."],
      mistake: ["I left a gap in the flames. Walk through it."],
      niceMove: ["Now that had some fire in it."],
    },
  },
];

export const characterById = (id: string) => characters.find((c) => c.id === id) ?? characters[4];

/** Picks a line, avoiding the one that was just said. */
export function pickLine(character: Character, mood: Mood, last?: string): string {
  const options = character.lines[mood];
  const fresh = options.filter((line) => line !== last);
  const pool = fresh.length ? fresh : options;
  return pool[Math.floor(Math.random() * pool.length)];
}
