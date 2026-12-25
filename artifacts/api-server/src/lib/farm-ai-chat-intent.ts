const greetingPattern = /^(?:hi(?: there)?|hello(?: there)?|hey(?: there)?|good (?:morning|afternoon|evening)|namaste|namaskar|नमस्ते|नमस्कार|हाय|हॅलो|हेलो)[\s.!?।👋\uFE0F]*$/iu;
const marketSourcePattern = /\b(?:mandi|apmc|msamb|agmarknet|e-?nam)\b/iu;
const marketPricePattern = /\b(?:market|wholesale|crop|commodity|cotton|soya?bean)\s+(?:prices?|rates?)\b|\b(?:prices?|rates?)\s+of\s+(?:cotton|soya?bean)\b|\b(?:bazaar|bajar|kapas|kapus|soya?bean)\s+(?:(?:ka|ke|cha|che)\s+)?(?:bhaav|bhav)\b/iu;
const nativeMarketPricePattern = /मंडी|मण्डी|बाज़ार भाव|बाजार भाव|बाजारभाव|बाजार दर|बाज़ार दर|कापसाचा भाव|कपास का भाव|सोयाबीनचा भाव|सोयाबीन का भाव/u;

export function getFarmAiGreeting(question: string, language: unknown): string | undefined {
  if (!greetingPattern.test(question.trim())) return;
  if (language === "hi") return "नमस्ते! मैं खेती में आपकी कैसे मदद कर सकता हूँ?";
  if (language === "mr") return "नमस्कार! मी तुमच्या शेतीसाठी कशी मदत करू शकतो?";
  return "Hi! How can I help with your farm today?";
}

export function asksAboutMarketPrices(question: string): boolean {
  return marketSourcePattern.test(question) || marketPricePattern.test(question) || nativeMarketPricePattern.test(question);
}
