import assert from "node:assert/strict";
import { test } from "node:test";
import { characters } from "../lib/chess/characters.ts";
import { linesFor } from "../lib/chess/lines.ts";
import { castVoices, listVoices } from "../lib/voice/voices.ts";

const make = (rows: [name: string, lang: string, uri?: string][]) =>
  rows.map(([name, lang, voiceURI = name]) => ({ name, lang, voiceURI, localService: true, default: false })) as SpeechSynthesisVoice[];

const devices: Record<string, SpeechSynthesisVoice[]> = {
  iPhone: make([
    ["Samantha", "en-US"], ["Daniel", "en-GB"], ["Karen", "en-AU"], ["Moira", "en-IE"], ["Rishi", "en-IN"], ["Tessa", "en-ZA"],
    ["Daniel (Enhanced)", "en-GB", "com.apple.voice.enhanced.en-GB.Daniel"], ["Monica", "es-ES"], ["Bubbles", "en-US"], ["Zarvox", "en-US"],
    ["Eddy", "en-US", "eloquence.en-US.Eddy"], ["Eddy", "en-GB", "eloquence.en-GB.Eddy"], ["Eddy", "de-DE", "eloquence.de-DE.Eddy"],
  ]),
  "Chrome on Windows": make([
    ["Microsoft David - English (United States)", "en-US"], ["Microsoft Zira - English (United States)", "en-US"], ["Microsoft Mark - English (United States)", "en-US"],
    ["Google US English", "en-US"], ["Google UK English Female", "en-GB"], ["Google UK English Male", "en-GB"], ["Google Deutsch", "de-DE"],
  ]),
  Edge: make([
    ["Microsoft Ana Online (Natural) - English (United States)", "en-US"], ["Microsoft Ryan Online (Natural) - English (United Kingdom)", "en-GB"],
    ["Microsoft Sonia Online (Natural) - English (United Kingdom)", "en-GB"], ["Microsoft Prabhat Online (Natural) - English (India)", "en-IN"],
    ["Microsoft Christopher Online (Natural) - English (United States)", "en-US"],
  ]),
  "unknown browser": make([["Voice A", "en_US"], ["Voice B", "en_GB"], ["Voice C", "en"], ["Voice D", "en-CA"], ["Voice E", "en-NZ"]]),
};

for (const [device, voices] of Object.entries(devices))
  test(`every character sounds different on ${device}`, () => {
    const options = listVoices(voices);
    const cast = castVoices(characters, options);
    assert.equal(new Set(characters.map((c) => cast[c.id]?.id)).size, 5);
    assert.equal(new Set(options.map((o) => o.label)).size, options.length);
  });

test("lists only real English voices, keeping the best version of each", () => {
  const options = listVoices(devices.iPhone);
  assert.deepEqual(options.map((o) => o.label), [
    "Daniel (UK)", "Eddy (UK)", "Eddy (US)", "Karen (Australia)", "Moira (Ireland)", "Rishi (India)", "Samantha (US)", "Tessa (South Africa)",
  ]);
  assert.match(options[0].id, /enhanced/);
});

test("copes with few voices or none", () => {
  const two = castVoices(characters, listVoices(make([["English United States", "en_US"], ["English United Kingdom", "en_GB"]])));
  assert.ok(characters.every((c) => two[c.id]));
  assert.equal(castVoices(characters, []).pip, undefined);
});

test("every character has several distinct lines for every situation", () => {
  const all = Object.values(linesFor).flatMap((lines) => Object.values(lines).flat());
  assert.equal(new Set(all).size, all.length, "a line is used twice");
  for (const lines of Object.values(linesFor)) for (const options of Object.values(lines)) assert.ok(options.length >= 3);
  console.log(`${all.length} lines`);
});
