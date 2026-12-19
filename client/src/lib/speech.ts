export function isSpeechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function stopSpeaking(): void {
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore synth cancel errors on restricted mobile WebViews
  }
}

export function speakText(text: string, onEnd?: () => void): boolean {
  if (!isSpeechSupported()) return false;
  const cleaned = text.replace(/[\u{1F300}-\u{1FAFF}]/gu, "").trim();
  if (!cleaned) return false;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(cleaned);
    utter.rate = 0.98;
    utter.pitch = 1.02;
    utter.lang = "en-US";
    if (onEnd) {
      utter.onend = onEnd;
      utter.onerror = onEnd;
    }
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    onEnd?.();
    return false;
  }
}
