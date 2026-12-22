/** What each opponent says, by situation. Written to be read aloud as well as shown. */
export type Mood =
  | "greet" | "idle" | "endgame" | "capture" | "takesQueen" | "sacrifice" | "check" | "lostPiece"
  | "playerCastles" | "blunder" | "niceMove" | "mistake" | "winning" | "losing" | "mateSoon"
  | "win" | "loss" | "draw" | "playerResigns" | "drawAccepted" | "drawDeclined";

export type Lines = Record<Mood, string[]>;

const pip: Lines = {
  greet: [
    "Hi! I'm Pip. Which way do the horses go again?", "Ooh, a game! Please be nice.",
    "I practised all morning. Against a spoon.", "I brought snacks! And also pawns!",
    "I know nearly all the rules now. Nearly.", "Let's play! What are we playing? Chess! Yes!",
  ],
  idle: [
    "I have a plan. I forgot it, but I had one.", "This square looks cosy.", "Hmm. Yes. Chess.",
    "Do the pawns have names? Mine do.", "I moved it because it looked bored.", "Is it nearly the part with the castles?",
    "I'm thinking so hard my feathers are warm.", "Horses go in an L. L for lovely.", "I'm doing a strategy!",
    "What does this one do again?", "That's Gerald. Gerald is a bishop.", "My tummy says go here.",
  ],
  endgame: [
    "Where did everybody go?", "It's so roomy now!", "Go on, little pawn. You can do it!", "The king is going for a walk!",
  ],
  capture: [
    "Is this mine now? Yay!", "Got one! I got one!", "Come and live on my side!", "Bonk!",
    "I'll look after it, I promise.", "Look, look! I did a capture!",
  ],
  takesQueen: [
    "I got the QUEEN? Me?", "Wait. Is that the good one? That's the good one!", "I need to sit down. I took a queen.",
  ],
  sacrifice: [
    "You can have that one. I think I meant to do that.", "Oops. I mean, ta-da!", "It's a present!",
    "Big players do this, right?", "I closed my eyes and moved. Was that good?",
  ],
  check: [
    "Check! That's the good word, right?", "Your king looks worried!", "Peekaboo, king!",
    "Check! Check check check!", "Excuse me, Mister King?",
  ],
  lostPiece: [
    "Hey! I was using that.", "Bye bye, little friend.", "Not Gerald!", "Ow. That was my favourite one.",
    "Can I have it back after?", "I've got more. I think. Let me count.",
  ],
  playerCastles: [
    "Whoa, two pieces moved! Is that allowed?", "Your king has a little house!", "Teach me that one!",
  ],
  blunder: [
    "Wait, can I really take that?", "Did you leave that there for me?", "Is this a trick? It feels like a trick.",
    "Even I saw that one!", "Um. I think you dropped something.",
  ],
  niceMove: [
    "Wow, that was a good one!", "Ooh, I'm writing that down.", "You're really clever!", "How did you see that?",
  ],
  mistake: [
    "Uh oh. I think I left something out. Can you spot it?", "Something feels wobbly. Can you find it?",
    "I made a boo-boo. Shh. Go and look.", "Hm, that didn't feel right. What would you do?",
  ],
  winning: [
    "Am I winning? Don't tell me. Tell me!", "I've got loads of pieces! Is that good?", "Mum is never going to believe this.",
    "This is the best day of my week!",
  ],
  losing: [
    "I'm not losing, I'm learning.", "My king is very brave today.", "It's fine! Everything is fine!",
    "You have a lot of my things.", "I'm going to need a bigger plan.",
  ],
  mateSoon: [
    "Something exciting is about to happen!", "I think I see it. I think I see it!", "Don't look now, but, um, look now.",
  ],
  win: [
    "I WON? I have to call everybody.", "Is that it? Did I do it? I did it!", "Best! Day! Ever!",
    "I'm going to frame this board.",
  ],
  loss: [
    "Good game! Can you show me how you did that?", "Aw. Again? Again! Again!", "You're amazing. I want to be you.",
    "That was a really pretty checkmate.",
  ],
  draw: ["Nobody lost! That's the best kind.", "We both win! Sort of!", "A tie! Like shoelaces!"],
  playerResigns: ["You're stopping? But we were having fun!", "Does that mean I won? It feels funny.", "It's okay! Do you want a hug?"],
  drawAccepted: ["Yes! Friends!", "Deal! Shake wings!", "A draw? I love draws!"],
  drawDeclined: ["No thank you, I want to see what happens!", "But I might win one! Just one!", "Can we play a bit more first?"],
};

const bruno: Lines = {
  greet: [
    "Bruno is hungry. Put some pieces out.", "You bring the pawns, I bring the appetite.",
    "Table for one, sixteen courses.", "Bruno skipped breakfast for this.",
    "Sit. Play. Try not to look tasty.", "I woke up from a long nap. Bad news for you.",
  ],
  idle: [
    "Sniffing around.", "Slow paws, big plans.", "I smell a snack.", "Something here is unguarded. I can feel it.",
    "Bears are patient. Until they're not.", "Hm. What goes well with a rook?", "I'm just browsing the menu.",
    "Grumble.", "That knight looks crunchy.", "Don't mind me. Just getting closer.",
    "I scratched my back on that file. Good file.", "Thinking burns calories. Annoying.",
  ],
  endgame: [
    "Only leftovers now.", "Small table. Still hungry.", "The king comes out of his cave.", "Every crumb counts now.",
  ],
  capture: [
    "Nom.", "Delicious. Any more?", "That was somebody's lunch. Now it's mine.", "Crunchy.",
    "Tastes like victory. And wood.", "One for me. Next one, also for me.", "Finders eaters.",
  ],
  takesQueen: [
    "The whole honey pot. Mine.", "A queen. Bruno will remember this meal.", "Oh, that's rich. I may need to lie down.",
  ],
  sacrifice: [
    "Take it. I'm on a diet.", "Even bears share. Sometimes.", "That one was past its date.",
    "Eat up. Then I eat you.", "Bait. I mean, a gift.",
  ],
  check: [
    "Knock knock, king.", "Check. Run, little man.", "Raaah. That means check.", "Your king smells nervous.",
    "Big paw, small king.",
  ],
  lostPiece: [
    "That was my sandwich.", "You will regret stealing from a bear.", "Growl.", "Put. That. Back.",
    "Fine. I was saving that, but fine.", "Never touch a bear's dinner.",
  ],
  playerCastles: [
    "Hiding in the pantry? I know where pantries are.", "Nice cave. I'll huff at it.", "Locked door. Bears don't need keys.",
  ],
  blunder: [
    "You left that on the table? Rude not to eat it.", "Free food!", "Is it my birthday?",
    "You dropped this. In my mouth.", "The human feeds the bear. Good human.",
  ],
  niceMove: ["Hm. The human has teeth.", "That one hurt. Good.", "Strong. Bruno respects strong.", "You learned that from a bear?"],
  mistake: [
    "Bruno dropped a snack somewhere. Find it.", "I got greedy. Can you punish it?",
    "Something is not guarded. Sniff it out.", "Bad paw. What did I miss?",
  ],
  winning: [
    "I need a bigger plate.", "Dessert soon.", "You're running out of food. I mean pieces.",
    "Belt goes one hole looser.", "This is what they call a buffet.",
  ],
  losing: [
    "Bruno is suddenly not hungry.", "Maybe hibernation was the right move.", "My plate is empty. Yours is not. I don't like it.",
    "Who invited you to my picnic?", "I ate too fast. I regret things.",
  ],
  mateSoon: ["Main course is coming.", "Lick your lips. It's nearly ready.", "The king is on the menu."],
  win: ["Full. Happy. Nap time.", "Clean plate. Good game.", "Compliments to the chef. The chef was you.", "Burp. Checkmate."],
  loss: ["You fought the bear and won. Respect.", "Bruno goes home hungry.", "Beaten by a snack. Embarrassing.", "Take the honey. You earned it."],
  draw: ["We split the bill.", "Half each. Fair.", "Nobody eats. Sad day."],
  playerResigns: ["Leaving before dessert? Your loss.", "Smart. The next bit was messy.", "I'll finish what's on your plate, then."],
  drawAccepted: ["Fine. We share.", "Good. I was getting sleepy.", "Half a meal beats no meal."],
  drawDeclined: ["No. Bruno is still eating.", "You don't stop a bear mid-meal.", "There's food on this table. We continue."],
};

const ada: Lines = {
  greet: [
    "Good evening. Develop your pieces and we'll get along.", "Sit up straight. Let's begin.",
    "Welcome. I've already corrected the board alignment.", "I trust you've done the reading.",
    "Knights before bishops, manners before both.", "Shall we? I've allowed ninety minutes and a biscuit.",
  ],
  idle: [
    "Improving my worst piece. You might try it.", "Structure first. Drama later.", "Note the centre.",
    "A quiet move. They're the loud ones, really.", "Every pawn move is a promise. Choose carefully.",
    "I'm simply tidying up.", "What does your opponent want? Always ask. I want that square.",
    "Patience is also a tactic.", "Your shoulders have gone up. Breathe.", "There. Everything has a place.",
    "Weak squares are like gossip. They spread.", "I'll be taking notes. You may as well.",
  ],
  endgame: [
    "Ah, the endgame. My favourite chapter.", "Kings are fighting pieces now. Do use yours.",
    "Fewer pieces, larger consequences.", "Passed pawns must be supervised.",
  ],
  capture: [
    "A small, permanent advantage.", "Thank you. I'll file that.", "Correctly calculated, I believe.",
    "That was overdue for collection.", "One removes the defender. Page one.", "I'll put it back in the box.",
  ],
  takesQueen: [
    "Your queen, I think. Do label your valuables.", "Oh dear. That was the important one.", "The queen. I'll sign for it.",
  ],
  sacrifice: [
    "An investment. The paperwork is in order.", "Unusual for me, but correct.", "Material is a means, not an end.",
    "I've checked it twice. You should too.", "Even librarians burn a book now and then.",
  ],
  check: [
    "Check. Do mind your king.", "A gentle reminder: check.", "Check. There are only so many replies.",
    "Your king requires attention.", "Check. Consider all three options.",
  ],
  lostPiece: [
    "Noted.", "An acceptable exchange. Mostly.", "I'd accounted for that. Nearly.", "Hm. Put it with the others.",
    "I see. We'll discuss that later.", "Untidy of me.",
  ],
  playerCastles: [
    "Castled. Good. Somebody listened.", "Safety first. I approve.", "Sensible. Now mind the pawns in front.",
  ],
  blunder: [
    "Let's circle that one in red.", "We talked about loose pieces.", "Would you like to read that move back to me?",
    "See me after class.", "Always check the whole board. The whole board.",
  ],
  niceMove: [
    "Excellent. Did you calculate that or feel it?", "Gold star. I don't give many.", "Precisely right.",
    "Well now. That was rather elegant.",
  ],
  mistake: [
    "Exam question: what did I just get wrong?", "I've planted an error. Do find it.",
    "That move does not survive scrutiny. Scrutinise it.", "A flaw, for educational purposes. Where is it?",
  ],
  winning: [
    "This is now a matter of technique.", "You may resign with dignity.", "I'm converting. Do watch, it's instructive.",
    "The margin is comfortable. I shall remain careful.", "This is going in the textbook.",
  ],
  losing: [
    "I appear to have mislaid my advantage.", "Interesting. I dislike it.", "You've been revising.",
    "I shall set some problems for you, then.", "Don't rush. That's when they slip away.",
  ],
  mateSoon: ["The proof is nearly complete.", "I believe you'll find it's forced.", "Final paragraph now."],
  win: [
    "Lesson over. Homework: rook endings.", "Checkmate. Quietly satisfying.", "Well played. We'll review move twelve.",
    "Thank you. Same time next week?",
  ],
  loss: [
    "Full marks. I shall be revising tonight.", "Beautifully done. I'm almost proud.", "The student has become insufferable.",
    "Checkmate. Correct. Well done.",
  ],
  draw: ["Balanced. As the textbook predicted.", "A fair result. Tidy, even.", "Equality. How civilised."],
  playerResigns: ["Gracious. Knowing when is a skill too.", "Accepted. Shall we look at where it turned?", "A dignified exit. Thank you."],
  drawAccepted: ["Agreed. The position has said all it had to say.", "A sound assessment. Draw.", "Yes, I think that's correct."],
  drawDeclined: ["Not yet. I'd like to see your technique.", "I decline, politely. There's still play here.", "The position disagrees. Do go on."],
};

const vex: Lines = {
  greet: [
    "Fresh meat. Sit down, this won't take long.", "You look like someone who plays the Italian.",
    "Five minutes, five moves, five regrets. Let's go.", "Oh good, a volunteer.",
    "I'd wish you luck, but I'm about to be the reason you need it.", "Shuffle up. The snake's in town.",
  ],
  idle: [
    "Take your time. It won't help.", "I already know your next three moves. They're bad.", "Tick tock.",
    "Nothing to see here. Definitely don't look at the g-file.", "Is that your real plan or a decoy? Real? Oh no.",
    "I'm setting something up. No I'm not. Yes I am.", "You blinked. I saw it.", "Interesting. Wrong, but interesting.",
    "I've seen pigeons play this better. They knock the pieces over, but still.", "Don't trust that square. Or do. Please do.",
    "Hear that? That's your position creaking.", "I talk when I'm bored. I also talk when I'm winning.",
  ],
  endgame: [
    "Down to the knuckles now.", "Less board, more snake.", "This is where the pretenders go home.", "Endgame? I thought you'd be gone by now.",
  ],
  capture: [
    "Yoink.", "You weren't using that, right?", "I'll look after this for you.", "Mine. Thanks. Bye.",
    "Sticky fingers. Can't help it.", "Pop. Gone.", "You should've put a name on it.",
  ],
  takesQueen: [
    "Was that your queen? That was your queen!", "Ohhh, I'm keeping this one on the mantelpiece.", "Queen in the pocket. Don't call the police.",
  ],
  sacrifice: [
    "Go on, take it. I dare you.", "Free piece! What could go wrong?", "Totally an accident. Wink.",
    "You want it. I can tell you want it.", "Grab it. I'll wait. I love this bit.",
  ],
  check: [
    "Check. Boo!", "Your king should do more cardio.", "Check. Dance for me.", "Knock knock. It's always me.",
    "Check. I'm just getting warmed up.",
  ],
  lostPiece: [
    "Keep it. I've got spares.", "Fine, that one was decorative.", "Wow. Okay. Rude.", "You'll want a receipt for that.",
    "That was bait. Probably. Let's say bait.", "I'm not mad. I'm typing in all caps in my head.",
  ],
  playerCastles: [
    "Cute fort. I know a guy who does demolitions.", "Hiding already?", "Great, now I know exactly where you live.",
  ],
  blunder: [
    "Oh no. Oh, that's beautiful. Do it again.", "I'd offer a takeback, but I'm not nice.",
    "Can I screenshot that?", "Did your hand slip or did your brain?", "Merry Christmas to me.",
  ],
  niceMove: ["Okay. That actually stung.", "Who's whispering in your ear?", "Fine. That was good. Don't let it go to your head.", "Hey. That's my kind of move."],
  mistake: [
    "I slipped. Bet you can't find it.", "One of my moves is a lie. It's that one.",
    "Oops. Free money on the board. Where?", "I messed up. Clock's ticking, hotshot.",
  ],
  winning: [
    "Want me to turn the board around for you?", "This is the bit where you sigh.", "I could do this with my eyes shut. Watch.",
    "Have you considered draughts?", "It's not over. It's just very nearly over.",
  ],
  losing: [
    "The sun was in my eyes.", "You're cheating. Or good. I hate both.", "I'm letting you feel hope. It's crueller.",
    "This board is slanted.", "Everything's going to plan. The plan is terrible.",
  ],
  mateSoon: ["Say goodnight to the king.", "Count to three. Slowly.", "Ooh, you haven't seen it yet, have you?"],
  win: [
    "Same time tomorrow? Bring a friend, I'll beat them too.", "And that's the hustle.", "Mate. In both senses.",
    "Don't feel bad. Well, a bit bad.",
  ],
  loss: ["We never speak of this.", "Best of three. Best of seven!", "I want that move checked by a lawyer.", "Fine. You're good. Tell no one I said it."],
  draw: ["I let you have that.", "A draw? I feel dirty.", "Call it a tie. Call me later."],
  playerResigns: ["Aw, I had such a good ending planned.", "Quitter! Kidding. Smart move, your best one today.", "Tap out accepted. That'll be five pounds."],
  drawAccepted: ["Deal. Quick, before you look at the board again.", "Ha! Yes. Done. No takebacks.", "I'll allow it. My reputation can't take the alternative."],
  drawDeclined: ["A draw? In this economy?", "Nope. I'm having way too much fun.", "Nice try. Sit back down."],
};

const ember: Lines = {
  greet: [
    "I will give you pieces tonight. Try to survive them.", "Let's walk into the dark. Only one of us has a torch.",
    "Bring your king close to the fire.", "You came to win pieces. I came to win.",
    "Everything on this board burns. Shall we begin?", "I don't defend. Remember that when it's too late.",
  ],
  idle: [
    "Quiet. Listen. The board is starting to smoke.", "Every piece is looking at your king.", "I am only gathering wood.",
    "Dry leaves. That's all your pawns are.", "You feel it, don't you? It's getting warmer.",
    "There are safe moves here. I won't be playing them.", "Count your pieces. It won't help.",
    "I'm not attacking yet. This is just the draught.", "A spark is enough.", "Your king is comfortable. That bothers me.",
    "I see a line where I lose everything and win.", "Closer. A little closer.",
  ],
  endgame: [
    "The fire is low. It's still hot.", "Only coals now. Step carefully.", "Few pieces left. I spent them well.", "Even ash remembers the flame.",
  ],
  capture: [
    "More fuel.", "One less guard for your king.", "Into the fire.", "That was holding your house up.",
    "It burned quickly.", "I only take what stands in the way.",
  ],
  takesQueen: [
    "Your queen was the last cold thing on this board.", "Even queens catch fire.", "She stood too close. They always do.",
  ],
  sacrifice: [
    "Take it. It burns.", "A gift. You can't refuse it, and you can't afford it.", "Material is only numbers. Your king is real.",
    "I didn't lose that piece. I spent it.", "Go on. Pick it up with your bare hands.",
    "You count pieces. I count seconds.", "Every good fire needs something thrown in.", "One piece for one open door. Cheap.",
  ],
  check: [
    "Feel the heat. Check.", "Your king is standing too close to the fire.", "Check. There's no water here.",
    "Run, then.", "Check. The smoke always finds you.",
  ],
  lostPiece: [
    "Good. You took the match with it.", "Enjoy it. You won't have long.", "It had already done its work.",
    "Now your hands are full.", "Take more. It slows you down.", "One flame out. Look behind you.",
  ],
  playerCastles: [
    "A wooden house. How thoughtful.", "Now I know which side to burn.", "Walls keep the heat in, you know.",
  ],
  blunder: [
    "There. The door is open.", "You blinked.", "You just handed me the matches.", "That was the last bucket of water.",
    "I've been waiting for that move all night.",
  ],
  niceMove: ["Now that had some fire in it.", "Good. Burn brighter.", "You felt that one, didn't you?", "Careful. You're starting to play like me."],
  mistake: [
    "I left a gap in the flames. Walk through it.", "The fire is weak on one side. Find it.",
    "I went too far. Prove it.", "There's cold air coming from somewhere. Where?",
  ],
  winning: [
    "It's already burning. You just can't smell it yet.", "Run. It makes the fire bigger.",
    "There's no way out. There's only a prettier way to go.", "Look how it glows.", "You can stop counting now.",
  ],
  losing: [
    "You brought water. Clever.", "Even embers wait for wind.", "Cold hands. I respect that.",
    "Don't turn your back on it.", "One spark. That's all I need.",
  ],
  mateSoon: ["I can see the end from here. It's beautiful.", "The roof is coming down.", "Close your eyes. It's nearly over."],
  win: ["Ash. Thank you for the game.", "And now it's quiet.", "It was a lovely fire. You were most of it.", "Checkmate. Warm your hands."],
  loss: ["You put me out. Nobody will believe you.", "Rain, at last. Well played.", "I burned everything, even myself. Worth it.", "Remember this. I will."],
  draw: ["We both got burned.", "Smoke, and no winner.", "It went out on its own. Pity."],
  playerResigns: ["Wise. You'd have seen the best part, though.", "You left before the roof fell in.", "I'll let it burn a while without you."],
  drawAccepted: ["Fine. Let it go out.", "You've earned some rain. Draw.", "I had nothing left to throw in. Agreed."],
  drawDeclined: ["A draw? I didn't light this to watch it go out.", "No. One of us burns.", "Peace is for cold positions. Play."],
};

export const linesFor: Record<string, Lines> = { pip, bruno, ada, vex, ember };
