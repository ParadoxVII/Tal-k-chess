"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { characters, type Character } from "@/lib/chess/characters";
import { AUTO_VOICE, castVoices, listVoices, type VoiceOption } from "@/lib/voice/voices";

const synth = () => (typeof window === "undefined" ? undefined : window.speechSynthesis);

export function useVoiceOutput() {
  const [voices, setVoices] = useState<VoiceOption[]>([]);

  // Voices arrive late in most browsers, and Safari doesn't always announce them.
  useEffect(() => {
    const speech = synth();
    if (!speech) return;
    let tries = 0;
    const refresh = () => {
      const found = listVoices(speech.getVoices());
      setVoices((known) =>
        known.length === found.length && known.every((v, i) => v.id === found[i].id) ? known : found);
      return found.length > 0;
    };
    const timer = setInterval(() => { if (refresh() || ++tries > 20) clearInterval(timer); }, 250);
    speech.addEventListener?.("voiceschanged", refresh);
    return () => {
      clearInterval(timer);
      speech.removeEventListener?.("voiceschanged", refresh);
    };
  }, []);

  // iOS only allows speech after a tap has produced some, so use the first tap for a silent one.
  useEffect(() => {
    const unlock = () => {
      const silent = new SpeechSynthesisUtterance(" ");
      silent.volume = 0;
      synth()?.speak(silent);
    };
    if (!synth()) return;
    window.addEventListener("click", unlock, { once: true });
    return () => window.removeEventListener("click", unlock);
  }, []);

  const cast = useMemo(() => castVoices(characters, voices), [voices]);

  const voiceFor = useCallback(
    (character: Character, choice: string) =>
      (choice === AUTO_VOICE ? undefined : voices.find((v) => v.id === choice)) ?? cast[character.id],
    [cast, voices],
  );

  const speak = useCallback(
    (text: string, character: Character, choice: string) => {
      const speech = synth();
      if (!speech) return;
      speech.cancel();
      speech.resume();
      const utterance = new SpeechSynthesisUtterance(text);
      const voice = voiceFor(character, choice)?.voice;
      if (voice) utterance.voice = voice;
      // Safari ignores the chosen voice when its language doesn't match the utterance's.
      utterance.lang = voice?.lang.replace("_", "-") ?? "en-US";
      utterance.rate = character.speech.rate;
      utterance.pitch = character.speech.pitch;
      speech.speak(utterance);
    },
    [voiceFor],
  );

  return { speak, voices, voiceFor };
}
