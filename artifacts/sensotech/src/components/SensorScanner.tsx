import { useEffect, useRef, useState } from "react";
import { ScanQrCode, Images, X } from "lucide-react";
import { createPortal } from "react-dom";
import type { Language } from "@/lib/translations";

type Props = { lang: Language; pair: (code: string) => Promise<string> };
export default function SensorScanner({ lang, pair }: Props) {
  const [open, setOpen] = useState(false);
  const label =
    lang === "hi"
      ? "QR स्कैन करें"
      : lang === "mr"
        ? "QR स्कॅन करा"
        : "Scan QR";
  return (
    <>
      <button
        type="button"
        aria-label={label}
        onClick={() => setOpen(true)}
        className="flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-green-400/40 bg-green-400/10 px-3 text-xs font-semibold text-green-200"
      >
        <ScanQrCode size={21} />
        {label}
      </button>
      {open &&
        createPortal(
          <Scanner lang={lang} pair={pair} close={() => setOpen(false)} />,
          document.body,
        )}
    </>
  );
}

function Scanner({ lang, pair, close }: Props & { close: () => void }) {
  const tr = (en: string, hi: string, mr: string) =>
    lang === "hi" ? hi : lang === "mr" ? mr : en;
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [attempt, retry] = useState(0);
  const processFile = useRef<(file: File) => void>(() => {});
  useEffect(() => {
    const modal = dialog.current!;
    modal.showModal();
    const player = video.current!;
    let active = true,
      locked = false,
      stream: MediaStream | undefined,
      timer: number;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    const stop = () => {
      window.clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
    };
    const invalid = tr(
      "Use the original SENSOTECH QR.",
      "सही SENSOTECH QR चुनें।",
      "मूळ SENSOTECH QR निवडा.",
    );
    async function decode(
      source: HTMLImageElement | HTMLVideoElement,
      w: number,
      h: number,
    ) {
      const { default: jsQR } = await import("jsqr");
      if (!active) return;
      const scale = Math.min(1, 1000 / Math.max(w, h));
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
      const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
      return jsQR(image.data, image.width, image.height)?.data.trim();
    }
    async function connect(code: string) {
      if (!active) return;
      stop();
      setBusy(true);
      setMessage(tr("Connecting…", "जोड़ रहे हैं…", "जोडत आहे…"));
      try {
        const result = await pair(code);
        if (!active) return;
        if (result === "ok") {
          close();
          return;
        }
        setMessage(
          result === "denied"
            ? tr(
                "Invalid QR or already linked to another farm.",
                "QR गलत है या दूसरे खेत से जुड़ा है।",
                "QR चुकीचा आहे किंवा दुसऱ्या शेताशी जोडला आहे.",
              )
            : invalid,
        );
      } catch {
        setMessage(
          tr(
            "Connection failed. Retry.",
            "फिर कोशिश करें।",
            "पुन्हा प्रयत्न करा.",
          ),
        );
      } finally {
        if (active) setBusy(false);
      }
    }
    processFile.current = async (file) => {
      locked = true;
      stop();
      setBusy(true);
      const image = new Image(),
        url = URL.createObjectURL(file);
      try {
        image.src = url;
        await image.decode();
        const code = await decode(
          image,
          image.naturalWidth,
          image.naturalHeight,
        );
        if (code) await connect(code);
        else if (active) setMessage(invalid);
      } catch {
        if (active) setMessage(invalid);
      } finally {
        URL.revokeObjectURL(url);
        if (active) setBusy(false);
      }
    };
    async function scan() {
      if (!active || locked) return;
      try {
        const code =
          player.videoWidth &&
          (await decode(player, player.videoWidth, player.videoHeight));
        if (!active || locked) return;
        if (code) {
          locked = true;
          await connect(code);
          return;
        }
        timer = window.setTimeout(scan, 300);
      } catch {
        stop();
        if (active) setMessage(invalid);
      }
    }
    async function start() {
      setMessage("");
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
        if (!active || locked) {
          stop();
          return;
        }
        player.srcObject = stream;
        await player.play();
        void scan();
      } catch {
        stop();
        if (active && !locked)
          setMessage(
            tr(
              "Allow camera access or choose a photo.",
              "कैमरा अनुमति दें या फोटो चुनें।",
              "कॅमेऱ्याला परवानगी द्या किंवा फोटो निवडा.",
            ),
          );
      }
    }
    void start();
    return () => {
      active = false;
      stop();
      player.srcObject = null;
      modal.close();
    };
  }, [attempt]);
  return (
    <dialog
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
      aria-label="Sensor QR"
      className="m-auto w-[92vw] max-w-sm rounded-3xl bg-[#10251d] p-5 text-white backdrop:bg-black/80"
    >
      <div className="mb-4 flex items-center justify-between">
        <strong>
          {tr("Scan sensor QR", "सेंसर QR स्कैन करें", "सेन्सर QR स्कॅन करा")}
        </strong>
        <button
          disabled={busy}
          onClick={close}
          aria-label="Close"
          className="p-2"
        >
          <X />
        </button>
      </div>
      <video
        muted
        playsInline
        ref={video}
        className="aspect-square w-full rounded-2xl bg-black object-cover"
      />
      <p role="status" className="my-3 text-sm text-green-100">
        {message}
      </p>
      <input
        id="sensor-photo"
        className="sr-only"
        type="file"
        accept="image/*"
        disabled={busy}
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) processFile.current(f);
        }}
      />
      <label
        htmlFor="sensor-photo"
        className="flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-green-300 p-3 font-semibold text-green-950"
      >
        <Images size={20} />
        {tr("Choose from gallery", "गैलरी से चुनें", "गॅलरीतून निवडा")}
      </label>
      {message && !busy && (
        <button className="mt-2 w-full p-3" onClick={() => retry((n) => n + 1)}>
          {tr("Retry camera", "कैमरा फिर खोलें", "कॅमेरा पुन्हा उघडा")}
        </button>
      )}
    </dialog>
  );
}
