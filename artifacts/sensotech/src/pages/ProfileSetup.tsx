import { useState, type FormEvent } from "react";
import { useUser } from "@clerk/react";
import { t, type Language } from "@/lib/translations";

interface Profile {
  name: string;
  mobile: string;
  address: string;
}

interface ProfileSetupProps {
  onComplete: (profile: Profile) => void;
  lang: Language;
  initialProfile?: Profile;
}

function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

function isValidIndianMobile(value: string): boolean {
  return /^[6-9]\d{9}$/.test(value);
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return "Unable to save your profile. Please try again.";
}

export default function ProfileSetup({ onComplete, lang, initialProfile }: ProfileSetupProps) {
  const { user } = useUser();
  const [name, setName] = useState(initialProfile?.name ?? "");
  const [mobile, setMobile] = useState(
    initialProfile?.mobile.replace(/^\+91/, "") ?? "",
  );
  const [address, setAddress] = useState(initialProfile?.address ?? "");
  const [error, setError] = useState("");
  const [isBusy, setIsBusy] = useState(false);

  const saveProfile = async (normalizedMobile: string) => {
    if (!user) {
      throw new Error("Your account is still loading. Please try again.");
    }

    await user.updateMetadata({
      unsafeMetadata: {
        sensotechProfile: {
          name: name.trim(),
          mobile: normalizedMobile,
          address: address.trim() || "Akola, Maharashtra",
          profileCompleted: true,
          mobileVerified: false,
          verificationMethod: "not-verified",
        },
      },
    });

    onComplete({
      name: name.trim(),
      mobile: normalizedMobile,
      address: address.trim() || "Akola, Maharashtra",
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    const normalizedDigits = digitsOnly(mobile);
    if (!name.trim()) {
      setError("Please enter your full name.");
      return;
    }
    if (!isValidIndianMobile(normalizedDigits)) {
      setError("Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.");
      return;
    }

    const normalizedMobile = `+91${normalizedDigits}`;
    setIsBusy(true);

    try {
      await saveProfile(normalizedMobile);
    } catch (saveError: unknown) {
      setError(getErrorMessage(saveError));
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div
      className="sens-onboarding-screen sens-profile-setup relative min-h-screen flex flex-col items-center justify-center px-4 py-10"
      style={{ background: "var(--surface-page)" }}
    >
      <div className="relative z-10 w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-3">
            <span className="text-2xl font-semibold whitespace-nowrap" style={{ color: "var(--text-1)" }}>
              SENSOTECH
            </span>
          </div>
          <h2 className="text-2xl font-medium text-white mb-1">{t(lang, "profileSetup")}</h2>
          <p className="text-white/50 text-sm">{t(lang, "profileSubtitle")}</p>
        </div>

        <div className="rounded-2xl p-6" style={{ background: "var(--surface-card)", border: "1px solid var(--hairline)" }}>
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div>
              <label className="text-white/70 text-sm font-medium mb-2 block">
                {t(lang, "fullName")}
              </label>
              <input
                type="text"
                className="form-input"
                placeholder={t(lang, "namePlaceholder")}
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
              />
            </div>
            <div>
              <label className="text-white/70 text-sm font-medium mb-2 block">
                {t(lang, "mobileNumber")}
              </label>
              <input
                type="tel"
                inputMode="numeric"
                className="form-input"
                placeholder="10-digit mobile number"
                value={mobile}
                maxLength={10}
                onChange={(event) => setMobile(digitsOnly(event.target.value))}
                required
              />
              <p className="text-white/35 text-xs mt-1">India mobile numbers must contain exactly 10 digits.</p>
            </div>
            <div>
              <label className="text-white/70 text-sm font-medium mb-2 block">
                {t(lang, "address")}
              </label>
              <input
                type="text"
                className="form-input"
                placeholder="Akola, Maharashtra"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
              />
            </div>
            <div>
              <label className="text-white/70 text-sm font-medium mb-2 block">
                {t(lang, "serialNumber")}
              </label>
              <div className="relative">
                <input type="text" className="form-input" value="001" disabled />
                <div
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs px-2 py-0.5 rounded-full"
                  style={{ background: "var(--surface-raised)", color: "#4cc38a" }}
                >
                  {t(lang, "serialAuto")}
                </div>
              </div>
              <p className="text-white/30 text-xs mt-1">{t(lang, "serialNote")}</p>
            </div>
            {error && <p className="text-red-300 text-sm">{error}</p>}
            <button
              type="submit"
              disabled={isBusy}
              className="w-full h-12 rounded-[10px] font-medium text-base mt-2 transition-colors active:scale-[0.98] hover:brightness-110 disabled:opacity-60"
              style={{ background: "var(--accent-solid)", color: "#0f0f10" }}
            >
              {isBusy ? "Saving profile..." : t(lang, "startSmartFarming")}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}  );
}