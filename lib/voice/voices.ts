/**
 * Makes sense of the voices a device happens to have. Every browser and OS
 * ships different ones under different names, so nothing here relies on a
 * particular voice existing.
 */
export type VoiceOption = { id: string; label: string; voice: SpeechSynthesisVoice };
export const AUTO_VOICE = "auto";

// Sound-effect voices on Apple devices that can't carry a sentence.
const NOVELTY = /^(albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|good news|hysterical|jester|organ|pipe organ|superstar|trinoids|whisper|wobble|zarvox)\b/i;

const REGIONS: Record<string, string> = {
  US: "US", GB: "UK", AU: "Australia", IE: "Ireland", IN: "India", ZA: "South Africa", CA: "Canada",
  NZ: "New Zealand", SG: "Singapore", KE: "Kenya", NG: "Nigeria", PH: "Philippines", HK: "Hong Kong", TZ: "Tanzania",
};

const quality = (v: SpeechSynthesisVoice) =>
  /premium|siri/i.test(v.name + v.voiceURI) ? 3 : /enhanced|natural|neural/i.test(v.name + v.voiceURI) ? 2 : /compact/i.test(v.voiceURI) ? 0 : 1;

function shortName(name: string) {
  return name
    .replace(/^(microsoft|google|android)\s+/i, "")
    .replace(/\s+online\b/i, "")
    .replace(/\s+-\s+english.*$/i, "")
    .replace(/\s*\((natural|enhanced|premium|compact|english.*)\)+/gi, "")
    .trim();
}

/** English voices on this device, best quality of each, without look-alikes. */
export function listVoices(all: SpeechSynthesisVoice[]): VoiceOption[] {
  const byLabel = new Map<string, VoiceOption>();
  for (const voice of all) {
    const [language, region = ""] = voice.lang.replace("_", "-").split("-");
    if (language.toLowerCase() !== "en" || NOVELTY.test(voice.name)) continue;
    const place = REGIONS[region.toUpperCase()] ?? region;
    const name = shortName(voice.name);
    const label = place && !/english|kingdom|states/i.test(name) ? `${name} (${place})` : name;
    const known = byLabel.get(label);
    if (!known || quality(voice) > quality(known.voice)) byLabel.set(label, { id: voice.voiceURI || voice.name, label, voice });
  }
  return [...byLabel.values()].sort((a, b) => a.label.localeCompare(b.label));
}

/**
 * Gives every character a different voice while the device has enough of them.
 * Characters whose preferred kinds of voice are missing take what's left over;
 * pitch and speed still tell them apart if two have to share.
 */
export function castVoices(cast: { id: string; voices: string[] }[], options: VoiceOption[]): Record<string, VoiceOption | undefined> {
  const result: Record<string, VoiceOption | undefined> = {};
  const free = [...options];
  const claim = (id: string, index: number) => { result[id] = free.splice(index, 1)[0]; };
  // "male" must not match inside "female".
  const matches = (wanted: string, label: string) => new RegExp(`(^|[^a-z])${wanted}([^a-z]|$)`, "i").test(label);
  for (const { id, voices } of cast) {
    for (const wanted of voices) {
      const index = free.findIndex((o) => matches(wanted, `${o.voice.name} ${o.label}`));
      if (index >= 0) { claim(id, index); break; }
    }
  }
  cast.forEach(({ id }, i) => {
    if (result[id]) return;
    if (free.length) claim(id, 0);
    else if (options.length) result[id] = options[i % options.length];
  });
  return result;
}
