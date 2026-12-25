const enhancedVoice = /\b(?:natural|neural|enhanced|premium)\b/i;

export function selectPlaybackVoice(
  voices: readonly SpeechSynthesisVoice[],
  locale: string,
): SpeechSynthesisVoice | undefined {
  const requestedLocale = locale.toLowerCase();
  const language = requestedLocale.split("-")[0];
  const matchingVoices = voices.filter((voice) => voice.lang.toLowerCase().split("-")[0] === language);
  const regionalVoices = matchingVoices.filter((voice) => voice.lang.toLowerCase() === requestedLocale);
  const availableVoices = regionalVoices.length ? regionalVoices : matchingVoices;

  return availableVoices.find((voice) => enhancedVoice.test(voice.name))
    ?? availableVoices.find((voice) => voice.default)
    ?? availableVoices[0];
}

export function prepareSpokenAnswer(text: string, language: string): string {
  const brand = { hi: "सेंसोटेक", mr: "सेंसोटेक", en: "Sensotech" };
  const assistant = { hi: "सेंसोटेक ए आई", mr: "सेंसोटेक ए आय", en: "Sensotech AI" };
  const code = language === "hi" || language === "mr" ? language : "en";

  return text
    .replace(/\[([^\]\n]+)\]\(https?:\/\/[^\s)]+\)/gi, "$1")
    .replace(/https?:\/\/[^\s<>]+/gi, "")
    .replace(/\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier}|\u200D\p{Extended_Pictographic})*/gu, "")
    .replace(/\*\*|__|`/g, "")
    .replace(/\bsensotech ai\b/gi, assistant[code])
    .replace(/\bsensotech\b/gi, brand[code])
    .split(/\r?\n/)
    .map((line) => line.trim().replace(/^(?:#{1,6}|[-*•]|\d+[.)])\s+/u, "").trim())
    .filter(Boolean)
    .reduce((spoken, line) => {
      if (!spoken) return line;
      return /[.!?।:;,]$/u.test(spoken) ? `${spoken} ${line}` : `${spoken}. ${line}`;
    }, "");
}
