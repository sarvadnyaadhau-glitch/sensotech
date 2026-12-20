import { type Language } from "@/lib/translations";

interface LanguageSelectProps {
  onSelect: (lang: Language) => void;
}

const languages: { code: Language; native: string; label: string }[] = [
  { code: "en", native: "English", label: "English" },
  { code: "mr", native: "मराठी", label: "Marathi" },
  { code: "hi", native: "हिंदी", label: "Hindi" },
  { code: "ta" as Language, native: "தமிழ்", label: "Tamil" },
  { code: "te" as Language, native: "తెలుగు", label: "Telugu" },
  { code: "kn" as Language, native: "ಕನ್ನಡ", label: "Kannada" },
  { code: "gu" as Language, native: "ગુજરાતી", label: "Gujarati" },
  { code: "pa" as Language, native: "ਪੰਜਾਬੀ", label: "Punjabi" },
];

export default function LanguageSelect({ onSelect }: LanguageSelectProps) {
  const handleSelect = (code: string) => {
    const lang: Language = (["en", "mr", "hi"].includes(code) ? code : "en") as Language;
    onSelect(lang);
  };

  return (
    <div
      className="sens-onboarding-screen sens-language-select relative min-h-screen flex flex-col items-center justify-center px-4 py-10"
      style={{ background: "var(--surface-page)" }}
    >
      <div className="relative z-10 w-full max-w-md">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-3">
            <span className="text-xl font-semibold whitespace-nowrap" style={{ color: "var(--text-1)" }}>
              SENSOTECH
            </span>
          </div>
          <h2 className="text-3xl font-medium text-white mb-2">Choose your language</h2>
          <p className="text-white/60 text-sm">अपनी भाषा चुनें · भाषा निवडा</p>
        </div>

        <div className="rounded-2xl p-5" style={{ background: "var(--surface-card)", border: "1px solid var(--hairline)" }}>
          <div className="grid grid-cols-2 gap-3">
            {languages.map((lang) => (
              <button
                key={lang.code}
                onClick={() => handleSelect(lang.code)}
                className="lang-btn rounded-xl py-5 px-4 flex flex-col items-center gap-1 text-center"
              >
                <span className="text-2xl font-medium text-white">{lang.native}</span>
                <span className="text-white/50 text-xs">{lang.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}  );
}
