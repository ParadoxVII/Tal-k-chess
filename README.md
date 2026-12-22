# Tal-k-chess

Play chess by talking, against five opponents who talk back.

- **Five characters**, from Pip (just learned the rules) to Ember (gives away pieces to reach your king). Each has a face, a voice and a style.
- **An engine written from scratch** in TypeScript, running in a Web Worker. No Stockfish, no chess API.
- **Strength and style sliders**, from solid to sacrificial.
- **Training mode**: your opponent makes a deliberate mistake every few moves for you to punish, and a coach grades your own moves.

```bash
npm install
npm run dev
npm test        # move generation, tactics and training mode
npm run match   # new engine against the original one-move bot
```

## How Ember decides to sacrifice

After the normal search, the engine lists every move that offers at least 1.5 pawns of material. It searches each one again to nearly the same depth, and plays it if it scores within a small margin of the best move. The style slider sets that margin and how much the engine values attacking the king.

## How strong are they?

Measured at 0.25 seconds a move against Stockfish 11 with its strength limited. The app gives full strength up to 2 seconds. These are small samples on an engine scale, so treat them as rough; ratings on chess.com or Lichess will differ.

| Character | Opponent | Won | Drew | Lost |
| --- | --- | --- | --- | --- |
| Ember | Stockfish at 2000 | 16 | 3 | 1 |
| Ember | Stockfish at 2300 | 2 | 9 | 13 |
| Vex | Stockfish at 1700 | 15 | 3 | 6 |
| Ada | Stockfish at 1350 | 12 | 1 | 7 |
| Bruno | Stockfish at 1350 | 1 | 0 | 15 |
| Pip | Bruno | 1 | 1 | 18 |
| Pip | The original one-move bot | 20 | 0 | 0 |
