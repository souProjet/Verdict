"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { MicIcon, MicActiveIcon, SendIcon, RefreshIcon, SpeakerIcon } from "./Icons";

interface Message {
  role: "user" | "assistant";
  content: string;
  isDecision?: boolean;
}

type Stage = "idle" | "input" | "thinking" | "question" | "verdict";

// Haptic feedback utility
const haptic = {
  light: () => {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(10);
    }
  },
  medium: () => {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(25);
    }
  },
  success: () => {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate([30, 50, 30, 50, 100]);
    }
  },
  error: () => {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate([100, 50, 100]);
    }
  },
};

// OpenAI Text-to-speech utility
const speakWithOpenAI = async (
  text: string, 
  audioRef: React.RefObject<HTMLAudioElement | null>,
  onStart?: () => void,
  onEnd?: () => void
) => {
  try {
    if (onStart) onStart();
    
    const response = await fetch("/api/speak", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });

    if (!response.ok) throw new Error("TTS failed");

    const audioBlob = await response.blob();
    const audioUrl = URL.createObjectURL(audioBlob);
    
    if (audioRef.current) {
      audioRef.current.src = audioUrl;
      audioRef.current.onended = () => {
        URL.revokeObjectURL(audioUrl);
        if (onEnd) onEnd();
      };
      audioRef.current.onerror = () => {
        URL.revokeObjectURL(audioUrl);
        if (onEnd) onEnd();
      };
      await audioRef.current.play();
    }
  } catch (error) {
    console.error("Erreur TTS:", error);
    if (onEnd) onEnd();
  }
};

export default function DecisionOrb() {
  const [stage, setStage] = useState<Stage>("idle");
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState("");
  const [currentQuestion, setCurrentQuestion] = useState("");
  const [displayedText, setDisplayedText] = useState("");
  const [verdict, setVerdict] = useState<{ answer: string; reason: string } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [questionCount, setQuestionCount] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioPlayerRef = useRef<HTMLAudioElement>(null);

  // Announce for screen readers
  const announce = useCallback((message: string) => {
    const el = document.getElementById("sr-announcer");
    if (el) el.textContent = message;
  }, []);

  // Typewriter effect
  const typeText = useCallback((text: string, onComplete?: () => void) => {
    setDisplayedText("");
    setIsTyping(true);
    let index = 0;
    
    const interval = setInterval(() => {
      if (index < text.length) {
        setDisplayedText(text.slice(0, index + 1));
        index++;
      } else {
        clearInterval(interval);
        setIsTyping(false);
        if (onComplete) onComplete();
      }
    }, 20);
    
    return () => clearInterval(interval);
  }, []);

  // Start Whisper recording
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
        } 
      });
      
      const mimeType = MediaRecorder.isTypeSupported("audio/webm") 
        ? "audio/webm" 
        : "audio/mp4";
      
      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      audioChunksRef.current = [];
      
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };
      
      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
        stream.getTracks().forEach(track => track.stop());
        await transcribeAudio(audioBlob);
      };
      
      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start();
      setIsRecording(true);
      haptic.light();
      announce("Enregistrement démarré");
      
    } catch (error) {
      console.error("Erreur micro:", error);
      haptic.error();
      announce("Erreur d'accès au microphone");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      haptic.medium();
    }
  };

  const toggleRecording = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const transcribeAudio = async (audioBlob: Blob) => {
    try {
      const formData = new FormData();
      formData.append("audio", audioBlob, "recording.webm");
      
      const response = await fetch("/api/transcribe", {
        method: "POST",
        body: formData,
      });
      
      const data = await response.json();
      
      if (data.text) {
        setInputText((prev) => prev + (prev ? " " : "") + data.text);
        haptic.success();
      }
    } catch (error) {
      console.error("Erreur transcription:", error);
      haptic.error();
    }
  };

  const handleOrbClick = () => {
    if (stage === "idle") {
      haptic.medium();
      setStage("input");
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  // Send message (non-streaming for stability)
  const sendMessage = async (text: string, forceDecision = false) => {
    if (!text.trim() || isLoading) return;

    stopRecording();
    haptic.light();

    const userMessage: Message = { role: "user", content: text };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInputText("");
    setIsLoading(true);
    setDisplayedText("");
    setStage("thinking");

    try {
      const response = await fetch("/api/decision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: newMessages.map((m) => ({ role: m.role, content: m.content })),
          stage: forceDecision || questionCount >= 3 ? "decision" : "clarification",
          stream: false, // Disable streaming for stability
        }),
      });

      const data = await response.json();

      if (data.error) {
        setCurrentQuestion("Une erreur s'est produite. Réessaie.");
        haptic.error();
        setStage("question");
        return;
      }

      const assistantMessage: Message = {
        role: "assistant",
        content: data.response,
        isDecision: data.isDecision,
      };
      setMessages([...newMessages, assistantMessage]);
      setQuestionCount(data.questionCount);

      if (data.isDecision) {
        const match = data.response.match(/^DÉCISION:\s*(Oui|Non)\.\s*([\s\S]*)/i);
        if (match) {
          setVerdict({ answer: match[1], reason: match[2].trim() });
        } else {
          setVerdict({ answer: "Oui", reason: data.response });
        }
        haptic.success();
        setStage("verdict");
        announce(`Verdict: ${match?.[1] || "Oui"}`);
      } else {
        const question = data.response.replace(/^QUESTION:\s*/i, "");
        setCurrentQuestion(question);
        haptic.medium();
        setStage("question");
        // Start typewriter effect
        typeText(question);
        announce("Nouvelle question");
      }
    } catch (error) {
      console.error("Erreur:", error);
      setCurrentQuestion("Une erreur s'est produite. Réessaie.");
      haptic.error();
      setStage("question");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(inputText);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(inputText);
    }
  };

  const requestVerdict = () => {
    haptic.light();
    sendMessage("Donne-moi ta décision maintenant.", true);
  };

  const reset = () => {
    haptic.medium();
    setStage("idle");
    setMessages([]);
    setInputText("");
    setCurrentQuestion("");
    setDisplayedText("");
    setVerdict(null);
    setQuestionCount(0);
    announce("Nouvelle session");
  };

  const speakVerdict = () => {
    if (verdict && !isSpeaking) {
      haptic.light();
      speakWithOpenAI(
        `${verdict.answer}. ${verdict.reason}`,
        audioPlayerRef,
        () => setIsSpeaking(true),
        () => setIsSpeaking(false)
      );
    }
  };

  const speakQuestion = () => {
    if (!isSpeaking) {
      haptic.light();
      speakWithOpenAI(
        currentQuestion,
        audioPlayerRef,
        () => setIsSpeaking(true),
        () => setIsSpeaking(false)
      );
    }
  };
  
  const stopSpeaking = () => {
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      audioPlayerRef.current.currentTime = 0;
      setIsSpeaking(false);
    }
  };

  const isYes = verdict?.answer.toLowerCase() === "oui";

  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current && isRecording) {
        mediaRecorderRef.current.stop();
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [isRecording]);

  return (
    <div 
      className="flex flex-col items-center justify-center h-full px-6"
      role="application"
      aria-label="Verdict - Assistant décisionnel"
    >
      {/* Screen reader announcer */}
      <div id="sr-announcer" role="status" aria-live="polite" className="sr-only" />
      
      {/* Hidden audio player for TTS */}
      <audio ref={audioPlayerRef} className="hidden" />

      <div className="relative flex flex-col items-center">
        
        {/* The Orb */}
        <button
          onClick={handleOrbClick}
          disabled={stage !== "idle"}
          className={`relative transition-all duration-500 ease-out ${
            stage === "idle" ? "cursor-pointer hover:scale-105 focus:scale-105" : "cursor-default"
          }`}
          aria-label={stage === "idle" ? "Cliquer pour commencer" : `État: ${stage}`}
        >
          {/* Glow effects */}
          {stage !== "verdict" && (
            <div aria-hidden="true">
              <div className={`absolute inset-0 rounded-full bg-[#8b5cf6]/20 blur-xl scale-150 transition-all duration-700 ${
                stage === "thinking" ? "animate-pulse scale-[1.8]" : "animate-orb-breathe"
              }`} />
              <div className={`absolute inset-0 rounded-full bg-[#8b5cf6]/10 blur-2xl scale-[2] ${
                stage === "thinking" ? "animate-pulse" : ""
              }`} />
            </div>
          )}

          {/* Verdict orb */}
          {stage === "verdict" && verdict && (
            <div 
              className={`w-40 h-40 md:w-52 md:h-52 rounded-full flex items-center justify-center transition-all duration-700 ${
                isYes 
                  ? "bg-gradient-to-br from-[#10b981] to-[#059669] animate-verdict-yes" 
                  : "bg-gradient-to-br from-[#f43f5e] to-[#e11d48] animate-verdict-no"
              }`}
              role="status"
              aria-live="assertive"
            >
              <span className="text-5xl md:text-6xl font-extrabold text-white tracking-tight">
                {verdict.answer}
              </span>
            </div>
          )}

          {/* Normal orb */}
          {stage !== "verdict" && (
            <div 
              className={`w-40 h-40 md:w-52 md:h-52 rounded-full bg-gradient-to-br from-[#8b5cf6] to-[#6d28d9] flex items-center justify-center transition-all duration-500 ${
                stage === "thinking" ? "scale-95" : "animate-orb-pulse"
              }`}
            >
              {stage === "idle" && (
                <div className="text-center animate-fade-in-scale">
                  <div className="w-8 h-8 mx-auto mb-2 rounded-full border-2 border-white/50" />
                  <span className="text-white/80 text-sm font-medium">Touche</span>
                </div>
              )}
              
              {stage === "thinking" && (
                <div className="flex gap-2" role="status" aria-label="Réflexion en cours">
                  <div className="w-3 h-3 bg-white rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                  <div className="w-3 h-3 bg-white rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                  <div className="w-3 h-3 bg-white rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                </div>
              )}

              {(stage === "input" || stage === "question") && (
                <div className="w-6 h-6 rounded-full bg-white/90 animate-fade-in-scale" />
              )}
            </div>
          )}
        </button>

        {/* Content */}
        <div className="mt-8 md:mt-12 w-full max-w-md">
          
          {/* Idle */}
          {stage === "idle" && (
            <p className="text-center text-[#71717a] text-sm md:text-base animate-float-up">
              Décris ton dilemme
            </p>
          )}

          {/* Thinking */}
          {stage === "thinking" && (
            <p className="text-center text-[#71717a] text-sm animate-float-up">
              Je réfléchis...
            </p>
          )}

          {/* Input */}
          {stage === "input" && (
            <form onSubmit={handleSubmit} className="animate-float-up">
              <div className={`relative group transition-all duration-300 ${isFocused ? "scale-[1.02]" : ""}`}>
                <div 
                  className={`absolute -inset-1 rounded-3xl bg-gradient-to-r from-[#8b5cf6] via-[#a78bfa] to-[#8b5cf6] opacity-0 blur-lg transition-opacity duration-300 ${
                    isFocused ? "opacity-40" : "group-hover:opacity-20"
                  }`} 
                  aria-hidden="true"
                />
                
                <div className="relative bg-[#18181b] rounded-3xl overflow-hidden border border-white/[0.08]">
                  <label htmlFor="dilemma-input" className="sr-only">Décris ton dilemme</label>
                  <textarea
                    id="dilemma-input"
                    ref={inputRef}
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyDown={handleKeyDown}
                    onFocus={() => setIsFocused(true)}
                    onBlur={() => setIsFocused(false)}
                    placeholder="Je dois décider si..."
                    rows={2}
                    className="w-full bg-transparent text-white/90 placeholder-white/30 resize-none focus:outline-none text-base md:text-lg p-5 pb-16 leading-relaxed"
                    style={{ minHeight: "100px", maxHeight: "160px" }}
                  />
                  
                  <div className="absolute bottom-0 left-0 right-0 flex justify-between items-center p-3 bg-gradient-to-t from-[#18181b] via-[#18181b] to-transparent">
                    <button
                      type="button"
                      onClick={toggleRecording}
                      aria-label={isRecording ? "Arrêter" : "Dicter"}
                      className={`relative w-11 h-11 rounded-2xl flex items-center justify-center transition-all duration-300 ${
                        isRecording 
                          ? "bg-[#f43f5e] text-white animate-recording" 
                          : "bg-white/[0.06] text-white/40 hover:bg-white/[0.1] hover:text-white/70"
                      }`}
                    >
                      {isRecording ? <MicActiveIcon size={20} /> : <MicIcon size={20} />}
                    </button>
                    
                    <button
                      type="submit"
                      disabled={!inputText.trim()}
                      aria-label="Envoyer"
                      className={`h-11 px-6 rounded-2xl font-semibold text-sm flex items-center gap-2.5 transition-all duration-300 ${
                        inputText.trim()
                          ? "bg-gradient-to-r from-[#8b5cf6] to-[#7c3aed] text-white shadow-lg shadow-[#8b5cf6]/25 hover:scale-105 active:scale-95"
                          : "bg-white/[0.04] text-white/20 cursor-not-allowed"
                      }`}
                    >
                      <span>Envoyer</span>
                      <SendIcon size={16} />
                    </button>
                  </div>
                </div>
              </div>
            </form>
          )}

          {/* Question */}
          {stage === "question" && (
            <div className="animate-float-up space-y-5">
              <div className="relative">
                <div className="absolute -inset-1 rounded-3xl bg-gradient-to-r from-[#8b5cf6]/20 to-[#a78bfa]/20 blur-xl" aria-hidden="true" />
                <div className="relative bg-[#18181b] rounded-3xl p-6 border border-white/[0.08]">
                  <p className="text-white/90 text-base md:text-lg leading-relaxed min-h-[1.5em]">
                    {displayedText || currentQuestion}
                    {isTyping && <span className="inline-block w-0.5 h-5 bg-[#8b5cf6] ml-1 animate-pulse" />}
                  </p>
                  <button
                    onClick={isSpeaking ? stopSpeaking : speakQuestion}
                    aria-label={isSpeaking ? "Arrêter" : "Écouter"}
                    className={`mt-3 transition-colors ${isSpeaking ? "text-[#8b5cf6] animate-pulse" : "text-white/40 hover:text-white/70"}`}
                  >
                    <SpeakerIcon size={18} />
                  </button>
                </div>
              </div>
              
              <form onSubmit={handleSubmit}>
                <div className={`relative group transition-all duration-300 ${isFocused ? "scale-[1.02]" : ""}`}>
                  <div 
                    className={`absolute -inset-1 rounded-3xl bg-gradient-to-r from-[#8b5cf6] via-[#a78bfa] to-[#8b5cf6] opacity-0 blur-lg transition-opacity duration-300 ${
                      isFocused ? "opacity-40" : "group-hover:opacity-20"
                    }`}
                    aria-hidden="true"
                  />
                  
                  <div className="relative bg-[#18181b] rounded-3xl overflow-hidden border border-white/[0.08]">
                    <label htmlFor="answer-input" className="sr-only">Ta réponse</label>
                    <textarea
                      id="answer-input"
                      value={inputText}
                      onChange={(e) => setInputText(e.target.value)}
                      onKeyDown={handleKeyDown}
                      onFocus={() => setIsFocused(true)}
                      onBlur={() => setIsFocused(false)}
                      placeholder="Ta réponse..."
                      rows={1}
                      className="w-full bg-transparent text-white/90 placeholder-white/30 resize-none focus:outline-none text-base p-5 pb-16 leading-relaxed"
                      style={{ minHeight: "80px", maxHeight: "120px" }}
                    />
                    
                    <div className="absolute bottom-0 left-0 right-0 flex justify-between items-center p-3 bg-gradient-to-t from-[#18181b] via-[#18181b] to-transparent">
                      <button
                        type="button"
                        onClick={toggleRecording}
                        aria-label={isRecording ? "Arrêter" : "Dicter"}
                        className={`relative w-11 h-11 rounded-2xl flex items-center justify-center transition-all duration-300 ${
                          isRecording 
                            ? "bg-[#f43f5e] text-white animate-recording" 
                            : "bg-white/[0.06] text-white/40 hover:bg-white/[0.1] hover:text-white/70"
                        }`}
                      >
                        {isRecording ? <MicActiveIcon size={20} /> : <MicIcon size={20} />}
                      </button>
                      
                      <div className="flex gap-2">
                        {questionCount > 0 && (
                          <button
                            type="button"
                            onClick={requestVerdict}
                            aria-label="Obtenir le verdict"
                            className="h-11 px-5 rounded-2xl bg-white/[0.06] text-white/50 font-medium text-sm hover:bg-white/[0.1] hover:text-white/80 transition-all duration-300"
                          >
                            Verdict
                          </button>
                        )}
                        <button
                          type="submit"
                          disabled={!inputText.trim()}
                          aria-label="Envoyer"
                          className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-all duration-300 ${
                            inputText.trim()
                              ? "bg-gradient-to-r from-[#8b5cf6] to-[#7c3aed] text-white shadow-lg shadow-[#8b5cf6]/25 hover:scale-105 active:scale-95"
                              : "bg-white/[0.04] text-white/20 cursor-not-allowed"
                          }`}
                        >
                          <SendIcon size={18} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </form>

              <nav className="flex justify-center gap-3 pt-2" aria-label="Progression">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className={`w-2 h-2 rounded-full transition-all duration-500 ${
                      i <= questionCount 
                        ? "bg-[#8b5cf6] shadow-lg shadow-[#8b5cf6]/50" 
                        : "bg-white/10"
                    }`}
                  />
                ))}
              </nav>
            </div>
          )}

          {/* Verdict */}
          {stage === "verdict" && verdict && (
            <div className="animate-float-up text-center">
              <p className="text-white/60 text-base md:text-lg leading-relaxed mb-8 max-w-sm mx-auto">
                {verdict.reason}
              </p>
              
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <button
                  onClick={isSpeaking ? stopSpeaking : speakVerdict}
                  aria-label={isSpeaking ? "Arrêter" : "Écouter le verdict"}
                  className="group relative h-12 px-6 rounded-2xl font-semibold text-sm flex items-center gap-2 mx-auto sm:mx-0 transition-all duration-300 hover:scale-105 active:scale-95"
                >
                  <div className={`absolute inset-0 rounded-2xl transition-colors ${
                    isSpeaking ? "bg-[#8b5cf6]/30" : "bg-white/[0.06] group-hover:bg-white/[0.1]"
                  }`} />
                  <SpeakerIcon size={18} className={`relative ${isSpeaking ? "text-[#8b5cf6] animate-pulse" : "text-white/70 group-hover:text-white"}`} />
                  <span className={`relative ${isSpeaking ? "text-[#8b5cf6]" : "text-white/70 group-hover:text-white"}`}>
                    {isSpeaking ? "Arrêter" : "Écouter"}
                  </span>
                </button>
                
                <button
                  onClick={reset}
                  aria-label="Nouveau dilemme"
                  className="group relative h-12 px-6 rounded-2xl font-semibold text-sm flex items-center gap-2 mx-auto sm:mx-0 transition-all duration-300 hover:scale-105 active:scale-95"
                >
                  <div className="absolute inset-0 rounded-2xl bg-white/[0.06] group-hover:bg-white/[0.1] transition-colors" />
                  <RefreshIcon size={18} className="relative text-white/70 group-hover:text-white" />
                  <span className="relative text-white/70 group-hover:text-white">Nouveau</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <footer className="absolute bottom-6 left-1/2 -translate-x-1/2">
        <span className="text-white/10 text-xs font-medium tracking-widest uppercase">
          Verdict
        </span>
      </footer>
    </div>
  );
}
