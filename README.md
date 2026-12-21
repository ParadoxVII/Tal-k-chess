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
