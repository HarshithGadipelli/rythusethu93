import { BASE_URL } from '../api/api';
import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Mic, MicOff, X, Sparkles, Send, Loader2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useLocation } from "react-router-dom";
import { useLang } from "../context/LangContext";

export default function AIAssistant() {
  const { user } = useAuth();
  const { lang, t } = useLang();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const recognitionRef = useRef(null);
  const messagesEndRef = useRef(null);
  const silenceTimerRef = useRef(null);
  const [voicePersona, setVoicePersona] = useState({ pitch: 1, rate: 0.9, lang: "en-IN" });

  useEffect(() => {
    // Pick a random male/female persona for this session
    setVoicePersona({
      pitch: Math.random() > 0.5 ? 1.2 : 0.8,
      rate: 0.9,
    });
  }, []);

  const speak = (text, autoListenAfter = false) => {
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text.replace(/[#*`_]/g, ''));
      const localeMap = { en: "en-IN", te: "te-IN", hi: "hi-IN", kn: "kn-IN", ta: "ta-IN", mr: "mr-IN", bn: "bn-IN", gu: "gu-IN", pa: "pa-IN", ml: "ml-IN", ur: "ur-IN" };
      const targetLang = localeMap[lang] || "en-IN";
      utterance.lang = targetLang;
      utterance.pitch = voicePersona.pitch;
      utterance.rate = voicePersona.rate;

      const voices = window.speechSynthesis.getVoices();
      const regionalVoice = voices.find(v => v.lang === targetLang) || voices.find(v => v.lang.includes(lang));
      if (regionalVoice) {
        utterance.voice = regionalVoice;
      }
      
      utterance.onend = () => {
        if (autoListenAfter || text.includes("?")) {
          setTimeout(() => {
            if (!isListening) toggleListen();
          }, 500);
        }
      };
      
      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.warn("Speech synthesis failed", e);
    }
  };

  // Ambient Noise for assistant
  useEffect(() => {
    let ctx, oscillator, gainNode;
    if (isOpen) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        if (ctx.state === "suspended") ctx.resume();
        oscillator = ctx.createOscillator();
        gainNode = ctx.createGain();
        oscillator.type = "sine";
        oscillator.frequency.value = 432; // Calming frequency
        gainNode.gain.value = 0.01; // Very quiet
        oscillator.connect(gainNode);
        gainNode.connect(ctx.destination);
        oscillator.start();
      } catch (e) {}
    }
    return () => {
      if (oscillator) {
        try { oscillator.stop(); ctx.close(); } catch(e){}
      }
    };
  }, [isOpen]);

  // Auto-scroll chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Welcome message based on role
  useEffect(() => {
    if (isOpen && messages.length === 0 && user) {
      let welcomeMsg = `Hi ${user.name?.split(' ')[0]}! I'm your AI Assistant. `;
      
      // Role-specific tips
      const farmerTips = [
        "Daily Tip: Keep your soil moisture balanced during the early growth of rice.",
        "Daily Tip: Use organic compost to boost your trust score on the marketplace.",
        "Daily Tip: Make sure to upload clear photos of your farm to verify your listings."
      ];
      const customerTips = [
        "Nutritional Tip: Fresh tomatoes are rich in lycopene, great for heart health!",
        "Did you know? Buying directly from verified farmers ensures 100% pesticide-free produce.",
        "Shopping Tip: Group buying with friends can unlock festival discounts!"
      ];
      const agentTips = [
        "Delivery Tip: Take the shortest route between Zone A and B to maximize fuel efficiency and earn bonus points.",
        "Safety Tip: Always verify the crop condition with a quick photo at pickup.",
        "Efficiency Tip: Consolidate orders in the same village to save time."
      ];
      const adminTips = [
        "Management Tip: Monitor delivery zones with high traffic to assign extra agents.",
        "Security Tip: Keep an eye on user strikes and investigate misleading photos promptly.",
        "Platform Tip: High trust scores correlate directly with increased sales volume."
      ];

      let tip = "";
      if (user.role === "farmer") {
        tip = farmerTips[Math.floor(Math.random() * farmerTips.length)];
        welcomeMsg += "Tell me what crop you'd like to list today. (e.g., 'I want to sell 50kg of tomatoes').";
      } else if (user.role === "agent") {
        tip = agentTips[Math.floor(Math.random() * agentTips.length)];
        welcomeMsg += "Ready for your deliveries today?";
      } else if (user.role === "admin") {
        tip = adminTips[Math.floor(Math.random() * adminTips.length)];
        welcomeMsg += "How can I help you manage the platform today?";
      } else {
        tip = customerTips[Math.floor(Math.random() * customerTips.length)];
        welcomeMsg += "What fresh produce are you looking for today? (e.g., 'Show me fresh organic apples').";
      }

      setMessages([
        { role: "assistant", text: tip, logId: "tip" },
        { role: "assistant", text: welcomeMsg, logId: null }
      ]);
      speak(`${tip} ... ${welcomeMsg}`);
    }
  }, [isOpen, user, location.pathname, messages.length]);

  if (!user) return null; // Only show if logged in

  const initSpeechRecognition = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Speech recognition is not supported in this browser.");
      return null;
    }
    const recognition = new SpeechRecognition();
    recognition.continuous = true; // Listen continuously
    recognition.interimResults = true;
    
    // Map lang context to speech locale
    const localeMap = { en: "en-IN", te: "te-IN", hi: "hi-IN", kn: "kn-IN", ta: "ta-IN", mr: "mr-IN", bn: "bn-IN", gu: "gu-IN", pa: "pa-IN", ml: "ml-IN", ur: "ur-IN" };
    recognition.lang = localeMap[lang] || "en-IN";

    recognition.onstart = () => {
      // Start 15-second silence timer
      resetSilenceTimer();
    };

    recognition.onresult = (event) => {
      resetSilenceTimer(); // reset silence timeout since user is speaking
      let current = "";
      let finalResult = "";
      
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalResult += event.results[i][0].transcript;
        } else {
          current += event.results[i][0].transcript;
        }
      }
      
      setTranscript(prev => finalResult ? finalResult : current);
      
      // If the user finished a sentence, process it immediately
      if (finalResult.trim()) {
        clearTimeout(silenceTimerRef.current);
        recognition.stop();
        handleProcessText(finalResult.trim());
      }
    };

    recognition.onerror = (event) => {
      console.error("Speech recognition error", event.error);
      if (event.error !== 'no-speech') {
        setIsListening(false);
        clearTimeout(silenceTimerRef.current);
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      clearTimeout(silenceTimerRef.current);
      // Fallback process if stopped and transcript exists
      setTranscript(t => {
        if (t.trim()) handleProcessText(t.trim());
        return t;
      });
    };

    return recognition;
  };

  const resetSilenceTimer = () => {
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    silenceTimerRef.current = setTimeout(() => {
      // Silence detected! 
      if (recognitionRef.current) {
        recognitionRef.current.stop();
        setIsListening(false);
      }
      
      // Find the last assistant message and repeat it
      setMessages(prev => {
        const lastMsg = [...prev].reverse().find(m => m.role === 'assistant');
        if (lastMsg) {
          // Speak it again and restart listening automatically
          speak("I didn't catch that. " + lastMsg.text, true);
        }
        return prev;
      });
    }, 12000); // 12 seconds of silence triggers a repeat
  };

  const toggleListen = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      setTranscript("");
      const recognition = initSpeechRecognition();
      if (recognition) {
        recognitionRef.current = recognition;
        recognition.start();
        setIsListening(true);
      }
    }
  };

  const handleProcessText = async (textToProcess) => {
    if (!textToProcess) return;
    
    // Add user message
    setMessages(prev => [...prev, { role: "user", text: textToProcess }]);
    setTranscript("");
    setLoading(true);

    // Determine context based on URL
    let contextStr = "general";
    if (location.pathname.includes("/farmer")) contextStr = "omnipresent_farmer";
    else if (location.pathname.includes("/marketplace")) contextStr = "marketplace_search";

    try {
      if (contextStr !== "general") {
        const parseRes = await fetch("http://localhost:5000/api/ai/parse", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: textToProcess, context: contextStr })
        });
        const parseData = await parseRes.json();
        
        if (parseData.data) {
          const { intent, targetTab, aiAnswer, reply } = parseData.data;

          // 1. Omnipresent: Handle Navigation
          if (intent === "navigate_tab" && targetTab) {
            window.dispatchEvent(new CustomEvent("ai_navigate", { detail: { targetTab } }));
            let navReply = `Taking you to the ${targetTab} tab.`;
            setMessages(prev => [...prev, { role: "assistant", text: navReply, logId: null }]);
            speak(navReply);
            setLoading(false);
            return;
          }
          
          // 2. Omnipresent: Handle Add Crop (Start Wizard)
          if (intent === "add_crop") {
            window.dispatchEvent(new CustomEvent("ai_start_wizard"));
            let startReply = "Sure! Let me start the crop listing wizard for you. What crop do you want to list?";
            setMessages(prev => [...prev, { role: "assistant", text: startReply, logId: null }]);
            speak(startReply);
            // Auto listen immediately for the crop name
            setTimeout(() => { if (!isListening) toggleListen(); }, 3500);
            setLoading(false);
            return;
          }

          // 3. Omnipresent: Handle Farming Doubts
          if (intent === "farming_doubt" && aiAnswer) {
            setMessages(prev => [...prev, { role: "assistant", text: aiAnswer, logId: null }]);
            speak(aiAnswer);
            setLoading(false);
            return;
          }

          // Legacy / Fallback Conversational replies
          if (reply) {
            setMessages(prev => [...prev, { role: "assistant", text: reply, logId: null }]);
            speak(reply);
            if (reply.includes("?")) {
              setTimeout(() => { if (!isListening) toggleListen(); }, 2500);
            }
            setLoading(false);
            return;
          }
          
          // Legacy Marketplace autofill
          if (contextStr === "marketplace_search") {
            window.dispatchEvent(new CustomEvent("ai_autofill", { 
              detail: { context: contextStr, parsedData: parseData.data } 
            }));
            let mReply = `Searching the marketplace for: ${parseData.data.searchQuery || parseData.data.category || 'crops'}`;
            setMessages(prev => [...prev, { role: "assistant", text: mReply, logId: null }]);
            speak(mReply);
            setLoading(false);
            return;
          }
        }
      }

      // If no actionable intent or it's a general question, use the RAG Chat endpoint
      const chatRes = await fetch(`${BASE_URL}/api/ai/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: textToProcess, role: user.role, userId: user._id })
      });
      const chatData = await chatRes.json();
      
      if (chatData.response) {
        setMessages(prev => [...prev, { role: "assistant", text: chatData.response, logId: chatData.logId }]);
        speak(chatData.response);
      } else {
        const errorMsg = "I couldn't quite understand that. Could you try rephrasing?";
        setMessages(prev => [...prev, { role: "assistant", text: errorMsg }]);
        speak(errorMsg);
      }
    } catch (error) {
      console.error(error);
      const errMsg = "Oops, my connection to the AI engine failed. Please try again.";
      setMessages(prev => [...prev, { role: "assistant", text: errMsg }]);
      speak(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleRate = async (logId, score) => {
    if (!logId) return;
    try {
      await fetch(`${BASE_URL}/api/ai/rate/${logId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ score })
      });
      // Visually update the message to show it was rated
      setMessages(prev => prev.map(m => m.logId === logId ? { ...m, rated: score } : m));
    } catch (e) {
      console.error("Failed to rate AI");
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && transcript.trim() && !isListening) {
      handleProcessText(transcript.trim());
    }
  };

  return (
    <>
      {/* Floating Action Button */}
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsOpen(true)}
        style={{
          position: "fixed", bottom: "30px", right: "30px", zIndex: 9999,
          width: "60px", height: "60px", borderRadius: "50%",
          background: "linear-gradient(135deg, var(--green-mid), var(--green-deep))",
          color: "white", border: "none", boxShadow: "0 10px 25px rgba(22, 163, 74, 0.4)",
          display: isOpen ? "none" : "flex", alignItems: "center", justifyContent: "center",
          cursor: "pointer"
        }}
      >
        <Sparkles size={28} />
      </motion.button>

      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            style={{
              position: "fixed", bottom: "30px", right: "30px", zIndex: 10000,
              width: "350px", height: "500px", background: "white",
              borderRadius: "24px", boxShadow: "0 15px 40px rgba(0,0,0,0.15)",
              display: "flex", flexDirection: "column", overflow: "hidden",
              border: "1px solid rgba(22, 163, 74, 0.1)"
            }}
          >
            {/* Header */}
            <div style={{ background: "linear-gradient(135deg, var(--green-mid), var(--green-deep))", padding: "1rem 1.25rem", display: "flex", justifyContent: "space-between", alignItems: "center", color: "white" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <Sparkles size={20} />
                <span style={{ fontWeight: 700, fontFamily: "Outfit, sans-serif", fontSize: "1.1rem" }}>Rythu AI Assistant</span>
              </div>
              <button onClick={() => setIsOpen(false)} style={{ background: "transparent", border: "none", color: "white", cursor: "pointer", display: "flex" }}>
                <X size={20} />
              </button>
            </div>

            {/* Chat Area */}
            <div style={{ flex: 1, overflowY: "auto", padding: "1.25rem", display: "flex", flexDirection: "column", gap: "1rem", background: "#f8fafc" }}>
              {messages.map((msg, i) => (
                <div key={i} style={{ display: "flex", justifyContent: msg.role === "user" ? "flex-end" : "flex-start" }}>
                  <div style={{
                    maxWidth: "80%", padding: "0.75rem 1rem", borderRadius: "16px",
                    background: msg.role === "user" ? "var(--green-mid)" : "white",
                    color: msg.role === "user" ? "white" : "var(--text-dark)",
                    boxShadow: msg.role === "user" ? "none" : "0 2px 10px rgba(0,0,0,0.03)",
                    border: msg.role === "user" ? "none" : "1px solid #e2e8f0",
                    borderBottomRightRadius: msg.role === "user" ? "4px" : "16px",
                    borderBottomLeftRadius: msg.role === "assistant" ? "4px" : "16px",
                    fontSize: "0.9rem", lineHeight: 1.5,
                    display: "flex", flexDirection: "column", gap: "0.5rem"
                  }}>
                    <span>{msg.text}</span>
                    {msg.role === "assistant" && msg.logId && !msg.rated && (
                      <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.25rem", borderTop: "1px solid #e2e8f0", paddingTop: "0.5rem" }}>
                        <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Helpful?</span>
                        <button onClick={() => handleRate(msg.logId, 5)} style={{ background: "none", border: "none", cursor: "pointer", fontSize: "0.85rem" }}>👍</button>
                        <button onClick={() => handleRate(msg.logId, 1)} style={{ background: "none", border: "none", cursor: "pointer", fontSize: "0.85rem" }}>👎</button>
                      </div>
                    )}
                    {msg.role === "assistant" && msg.rated && (
                      <span style={{ fontSize: "0.75rem", color: "var(--green-light)", marginTop: "0.25rem" }}>Thanks for the feedback!</span>
                    )}
                  </div>
                </div>
              ))}
              {loading && (
                <div style={{ display: "flex", justifyContent: "flex-start" }}>
                  <div style={{ background: "white", padding: "0.75rem 1rem", borderRadius: "16px", borderBottomLeftRadius: "4px", border: "1px solid #e2e8f0", display: "flex", alignItems: "center", gap: "0.5rem", color: "var(--green-mid)" }}>
                    <Loader2 size={16} className="lucide-spin" style={{ animation: "spin 2s linear infinite" }} /> Thinking...
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div style={{ padding: "1rem", background: "white", borderTop: "1px solid #e2e8f0", display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <button 
                onClick={toggleListen}
                style={{
                  width: "40px", height: "40px", borderRadius: "50%", flexShrink: 0,
                  background: isListening ? "#fee2e2" : "#f1f5f9",
                  color: isListening ? "#ef4444" : "var(--text-mid)",
                  border: "none", display: "flex", alignItems: "center", justifyContent: "center",
                  cursor: "pointer", transition: "all 0.2s"
                }}
              >
                {isListening ? <MicOff size={20} /> : <Mic size={20} />}
              </button>
              
              <input 
                type="text" 
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={isListening ? "Listening..." : "Type or speak..."}
                style={{
                  flex: 1, padding: "0.6rem 1rem", borderRadius: "100px",
                  border: "1px solid #e2e8f0", outline: "none", fontSize: "0.9rem",
                  background: isListening ? "#f8fafc" : "white"
                }}
                disabled={isListening}
              />
              
              <button 
                onClick={() => handleProcessText(transcript.trim())}
                disabled={!transcript.trim() || isListening}
                style={{
                  width: "40px", height: "40px", borderRadius: "50%", flexShrink: 0,
                  background: transcript.trim() && !isListening ? "var(--green-mid)" : "#f1f5f9",
                  color: transcript.trim() && !isListening ? "white" : "#cbd5e1",
                  border: "none", display: "flex", alignItems: "center", justifyContent: "center",
                  cursor: "pointer", transition: "all 0.2s"
                }}
              >
                <Send size={18} />
              </button>
            </div>
            
            {/* Spinning keyframes added inline for Loader2 */}
            <style>{`
              @keyframes spin { 100% { transform: rotate(360deg); } }
            `}</style>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

