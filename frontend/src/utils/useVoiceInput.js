import { useState, useCallback, useRef } from "react";

const LANG_MAP = {
  en: "en-IN",
  te: "te-IN",
  hi: "hi-IN",
  kn: "kn-IN",
  ta: "ta-IN",
  ml: "ml-IN",
  mr: "mr-IN",
  gu: "gu-IN",
  bn: "bn-IN",
  pa: "pa-IN",
  or: "or-IN",
  as: "as-IN",
  ur: "ur-PK",
};

/**
 * useVoiceInput — Reliable speech-to-text hook for Rythu Sethu
 *
 * Usage:
 *   const { listening, activeField, interim, startListening, stopListening } = useVoiceInput(lang);
 *
 *   startListening((transcript) => {
 *     setMyField(transcript);          // transcript is always a plain string
 *   }, { fieldId: "myField", append: false });
 *
 * Options:
 *   fieldId  – string ID to track which field is active (shown in `activeField`)
 *   append   – if true, new transcript is appended to previous value (requires getValue function)
 *   getValue – function () => string, used when append = true to get current field value
 */
export function useVoiceInput(lang = "en") {
  const [listening, setListening]       = useState(false);
  const [activeField, setActiveField]   = useState(null);
  const [interim, setInterim]           = useState("");
  const recognitionRef                  = useRef(null);
  const onResultRef                     = useRef(null);
  const optionsRef                      = useRef({});

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try { recognitionRef.current.abort(); } catch (_) {}
      recognitionRef.current = null;
    }
    setListening(false);
    setActiveField(null);
    setInterim("");
  }, []);

  /**
   * startListening(onResult, options)
   *
   * onResult(transcript: string) — called with the final recognized text
   *
   * options.fieldId  – string, identifies which field is being filled
   * options.append   – boolean, if true the transcript is appended (caller handles it)
   * options.getValue – () => string, returns current value for appending
   */
  const startListening = useCallback(
    (onResult, options = {}) => {
      const SpeechRecognition =
        window.SpeechRecognition || window.webkitSpeechRecognition;

      if (!SpeechRecognition) {
        alert(
          "🎤 Speech recognition is not supported in this browser.\nPlease use Google Chrome or Microsoft Edge."
        );
        return;
      }

      // Stop any existing recognition first
      if (recognitionRef.current) {
        try { recognitionRef.current.abort(); } catch (_) {}
        recognitionRef.current = null;
      }

      const fieldId = options.fieldId || "default";
      onResultRef.current = onResult;
      optionsRef.current  = options;

      setActiveField(fieldId);
      setInterim("");

      const recognition = new SpeechRecognition();
      recognition.lang              = LANG_MAP[lang] || "en-IN";
      recognition.interimResults    = true;
      recognition.continuous        = false;
      recognition.maxAlternatives   = 3;

      recognitionRef.current = recognition;

      recognition.onstart = () => {
        setListening(true);
        setInterim("");
      };

      recognition.onend = () => {
        setListening(false);
        setActiveField(null);
        setInterim("");
        recognitionRef.current = null;
      };

      recognition.onerror = (e) => {
        setListening(false);
        setActiveField(null);
        setInterim("");
        recognitionRef.current = null;

        if (e.error === "not-allowed" || e.error === "permission-denied") {
          alert(
            "🎤 Microphone access was denied.\n\nTo enable it:\n1. Click the 🔒 lock icon in the browser address bar\n2. Set Microphone to 'Allow'\n3. Reload the page"
          );
        } else if (e.error === "no-speech") {
          // Silently ignore — user didn't speak
        } else if (e.error === "network") {
          alert("🌐 Network error. Speech recognition requires an internet connection.");
        } else if (e.error !== "aborted") {
          console.warn("Speech recognition error:", e.error);
        }
      };

      recognition.onresult = (e) => {
        let finalTranscript   = "";
        let interimTranscript = "";

        for (let i = e.resultIndex; i < e.results.length; i++) {
          const transcript = e.results[i][0].transcript;
          if (e.results[i].isFinal) {
            finalTranscript += transcript;
          } else {
            interimTranscript += transcript;
          }
        }

        // Show interim text while user is still speaking
        if (interimTranscript) {
          setInterim(interimTranscript);
        }

        // When speech is final — call the result handler
        if (finalTranscript) {
          const trimmed = finalTranscript.trim();

          if (onResultRef.current) {
            if (optionsRef.current.append && typeof optionsRef.current.getValue === "function") {
              // Append mode: get current value and append the transcript
              const currentVal = optionsRef.current.getValue() || "";
              const separator  = currentVal && !currentVal.endsWith(" ") ? " " : "";
              onResultRef.current(currentVal + separator + trimmed);
            } else {
              // Replace mode (default): just call with the transcript
              onResultRef.current(trimmed);
            }
          }

          setInterim("");
          setListening(false);
          setActiveField(null);
        }
      };

      try {
        recognition.start();
      } catch (err) {
        console.warn("Failed to start speech recognition:", err);
        setListening(false);
        setActiveField(null);
        recognitionRef.current = null;
      }
    },
    [lang]
  );

  return { listening, activeField, interim, startListening, stopListening };
}
