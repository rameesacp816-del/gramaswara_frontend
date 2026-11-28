import { useCallback, useEffect, useRef, useState } from "react";
import api from "../api/axios";

// Wraps window.speechSynthesis to speak AI prompts aloud, with an
// automatic cloud-voice fallback for when the device has no installed
// Malayalam voice (the most common cause of "Malayalam voice not
// supported" -- most Windows/Android browsers ship English voices only).
//
// engine:
//  - "auto"    (default) use the native browser voice when a matching one
//               exists; otherwise fetch audio from the server's /api/tts
//               cloud-voice fallback.
//  - "browser" always use the native browser voice, even if no exact
//               match exists (browser will use its default voice).
//  - "cloud"   always use the server's cloud-voice fallback.
//  - "off"     don't speak at all (text-only, e.g. in a quiet room).
//
// Returns a promise that resolves once speaking finishes, so the voice
// conversation flow can `await speak(...)` before listening for a reply.
export default function useSpeechSynthesis(engine = "auto", rate = 0.95) {
  const [speaking, setSpeaking] = useState(false);
  const [voices, setVoices] = useState([]);
  const [usingCloudVoice, setUsingCloudVoice] = useState(false);
  const [cloudVoiceFailed, setCloudVoiceFailed] = useState(false);
  const supported = typeof window !== "undefined" && "speechSynthesis" in window;
  const audioRef = useRef(null);

  useEffect(() => {
    if (!supported) return;

    const updateVoices = () => setVoices(window.speechSynthesis.getVoices());
    updateVoices();
    window.speechSynthesis.addEventListener("voiceschanged", updateVoices);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", updateVoices);
  }, [supported]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const hasVoiceFor = useCallback(
    (lang) => {
      const requested = lang.toLowerCase();
      const base = requested.split("-")[0];
      return voices.some((v) => {
        const vLang = v.lang.toLowerCase();
        return vLang === requested || vLang.startsWith(`${base}-`) || vLang === base;
      });
    },
    [voices]
  );

  const hasMalayalamVoice = hasVoiceFor("ml-IN");

  const speakWithBrowser = useCallback(
    (text, lang) => {
      return new Promise((resolve) => {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = lang;
        const requested = lang.toLowerCase();
        const voice =
          voices.find((v) => v.lang.toLowerCase() === requested) ||
          voices.find((v) => v.lang.toLowerCase().startsWith(`${requested.split("-")[0]}-`));
        if (voice) utterance.voice = voice;
        utterance.rate = rate;
        utterance.onstart = () => setSpeaking(true);
        utterance.onend = () => {
          setSpeaking(false);
          resolve();
        };
        utterance.onerror = () => {
          setSpeaking(false);
          resolve();
        };
        window.speechSynthesis.speak(utterance);
      });
    },
    [voices, rate]
  );

  const speakWithCloud = useCallback((text, lang) => {
    return new Promise((resolve) => {
      const url = `${api.defaults.baseURL}/tts?lang=${encodeURIComponent(lang)}&text=${encodeURIComponent(
        text
      )}`;
      const audio = new Audio(url);
      audioRef.current = audio;
      setUsingCloudVoice(true);
      audio.onplay = () => setSpeaking(true);
      const finish = (failed) => {
        setSpeaking(false);
        setUsingCloudVoice(false);
        setCloudVoiceFailed(!!failed);
        audioRef.current = null;
        resolve();
      };
      audio.onended = () => finish(false);
      audio.onerror = () => finish(true);
      audio.play().catch(() => finish(true));
    });
  }, []);

  const speak = useCallback(
    async (text, lang = "ml-IN") => {
      if (!text) return;
      if (engine === "off") return;

      const wantsBrowser =
        engine === "browser" || (engine === "auto" && supported && hasVoiceFor(lang));

      if (wantsBrowser && supported) {
        await speakWithBrowser(text, lang);
        return;
      }

      // "auto" with no matching browser voice, or explicit "cloud" mode:
      // use the server's cloud-voice fallback so Malayalam (or any other
      // language without a locally-installed voice) still gets spoken.
      await speakWithCloud(text, lang);
    },
    [engine, supported, hasVoiceFor, speakWithBrowser, speakWithCloud]
  );

  const cancel = useCallback(() => {
    if (supported) window.speechSynthesis.cancel();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setSpeaking(false);
    setUsingCloudVoice(false);
  }, [supported]);

  return {
    speak,
    cancel,
    speaking,
    supported,
    hasMalayalamVoice,
    usingCloudVoice,
    cloudVoiceFailed,
  };
}
