import { WHATSAPP_ICON_PATH, WHATSAPP_URL } from "@/lib/contact";

/** Floating WhatsApp shortcut. Small, bottom-right, clear of page content. */
export function WhatsAppButton() {
  return (
    <a
      href={WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      className="fixed bottom-5 right-5 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lift transition-transform duration-200 hover:scale-105 sm:h-14 sm:w-14"
    >
      <svg viewBox="0 0 32 32" width={26} height={26} fill="currentColor" aria-hidden="true">
        <path d={WHATSAPP_ICON_PATH} />
      </svg>
    </a>
  );
}
