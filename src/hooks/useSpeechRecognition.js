import { useCallback, useEffect, useRef, useState } from "react";

// Wraps the browser's SpeechRecognition (webkitSpeechRecognition) API.
// Malayalam recognition (ml-IN) support varies by browser/OS — Chrome on
// Android/desktop generally supports it best. Falls back gracefully by
// exposing `supported: false` so the UI can show a text input instead.
export default function useSpeechRecognition(language = "ml-IN") {
  const [transcript, setTranscript] = useState("");
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(true);
  const [error, setError] = useState("");
  const recognitionRef = useRef(null);
  const resolveRef = useRef(null);
  const transcriptRef = useRef("");

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setSupported(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognitionRef.current = recognition;

    recognition.onresult = (event) => {
      let currentTranscript = "";
      for (let i = 0; i < event.results.length; i++) {
        currentTranscript += event.results[i][0].transcript;
      }
      transcriptRef.current = currentTranscript;
      setTranscript(currentTranscript);
    };

    recognition.onend = () => {
      setListening(false);
      if (resolveRef.current) {
        resolveRef.current(transcriptRef.current);
        resolveRef.current = null;
      }
    };

    recognition.onerror = (event) => {
      setError(event.error || "unknown");
      setListening(false);
      if (resolveRef.current) {
        resolveRef.current(transcriptRef.current);
        resolveRef.current = null;
      }
    };

    return () => {
      recognition.onresult = null;
      recognition.onend = null;
      recognition.onerror = null;
    };
  }, []);

  useEffect(() => {
    if (recognitionRef.current) {
      recognitionRef.current.lang = language;
    }
  }, [language]);

  // Returns a promise that resolves once recognition ends, with the
  // transcript captured. Callers can `await startListening()`.
  const startListening = useCallback(() => {
    return new Promise((resolve) => {
      if (!recognitionRef.current) {
        resolve("");
        return;
      }
      setError("");
      transcriptRef.current = "";
      setTranscript("");
      resolveRef.current = resolve;
      try {
        recognitionRef.current.start();
        setListening(true);
      } catch {
        setError("start-failed");
        resolveRef.current = null;
        resolve("");
      }
    });
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current && listening) {
      recognitionRef.current.stop();
    }
  }, [listening]);

  return { transcript, listening, supported, error, startListening, stopListening };
}
