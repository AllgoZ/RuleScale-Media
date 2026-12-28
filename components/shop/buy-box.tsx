"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { SHOP_COPY } from "@/lib/home-copy";
import type { LibraryOrder } from "@/lib/shop";

export const shopInputClass =
  "w-full rounded-md border border-ink/30 bg-paper-2 px-4 py-3 text-base text-ink placeholder:text-ink-soft focus:border-ink";

type Checkout = {
  keyId: string;
  razorpayOrderId: string;
  amount: number;
  productName: string;
  name: string;
  phone: string;
};

type RazorpayWindow = Window & {
  Razorpay?: new (options: Record<string, unknown>) => {
    open: () => void;
    on: (event: string, listener: () => void) => void;
  };
};

function loadCheckout() {
  return new Promise<void>((resolve, reject) => {
    if ((window as RazorpayWindow).Razorpay) return resolve();
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      reject(new Error("Could not load the payment window. Check your connection."));
    };
    document.body.appendChild(script);
  });
}

async function owns(slug: string) {
  const response = await fetch("/api/shop/library", { cache: "no-store" });
  const data = (await response.json()) as { orders?: LibraryOrder[] };
  return Boolean(data.orders?.some((order) => order.productSlug === slug));
}

/** Lets a buyer finish on WhatsApp when online payment does not work for them. */
function WhatsAppFallback({ href, prominent = false }: { href: string; prominent?: boolean }) {
  if (prominent) {
    return (
      <Button asChild variant="ghost" className="w-full">
        <a href={href} target="_blank" rel="noopener noreferrer">
          {SHOP_COPY.payOnWhatsApp}
        </a>
      </Button>
    );
  }
  return (
    <p className="mt-3 text-center text-sm text-ink-soft">
      {SHOP_COPY.payTrouble}{" "}
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-11 items-center font-semibold text-accent-deep underline underline-offset-4"
      >
        {SHOP_COPY.payOnWhatsApp}
      </a>
    </p>
  );
}

/** The buy button on a product page, or the way to the files for someone who already owns it. */
export function BuyBox({ slug, canBuy, enquiryUrl }: { slug: string; canBuy: boolean; enquiryUrl: string }) {
  const router = useRouter();
  const [owned, setOwned] = useState(false);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [payFailed, setPayFailed] = useState(false);

  useEffect(() => {
    owns(slug).then(setOwned).catch(() => {});
  }, [slug]);

  async function pay(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    setPayFailed(false);
    try {
      const response = await fetch("/api/shop/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, name: form.get("name"), phone: form.get("phone") }),
      });
      const checkout = (await response.json()) as Checkout & { error?: string };
      if (!response.ok) throw new Error(checkout.error);
      await loadCheckout();

      const Razorpay = (window as RazorpayWindow).Razorpay!;
      // Popups often fail inside social apps' browsers, so those use a full-page redirect.
      const inApp = /Instagram|FBAN|FBAV|Line\//i.test(navigator.userAgent);
      const razorpay = new Razorpay({
        key: checkout.keyId,
        order_id: checkout.razorpayOrderId,
        amount: checkout.amount,
        currency: "INR",
        name: "RuleScale Media",
        description: checkout.productName,
        prefill: { name: checkout.name, contact: `+91${checkout.phone}` },
        theme: { color: "#d1260b" },
        ...(inApp ? { callback_url: `${window.location.origin}/api/shop/verify`, redirect: true } : {}),
        handler: async (result: Record<string, string>) => {
          await fetch("/api/shop/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(result),
          }).catch(() => {});
          // The access page re-checks with Razorpay if the confirmation above failed.
          router.push("/shop/access");
        },
        modal: {
          ondismiss: () => {
            setBusy(false);
            owns(slug).then(setOwned).catch(() => {});
          },
        },
      });
      razorpay.on("payment.failed", () => setPayFailed(true));
      razorpay.open();
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "Could not start the payment.");
      setPayFailed(true);
      setBusy(false);
    }
  }

  if (owned) {
    return (
      <Button asChild variant="accent" className="mt-6 w-full">
        <Link href="/shop/access">{SHOP_COPY.download}</Link>
      </Button>
    );
  }

  if (!canBuy) {
    return (
      <Button asChild className="mt-6 w-full">
        <a href={enquiryUrl} target="_blank" rel="noopener noreferrer">
          {SHOP_COPY.enquire}
        </a>
      </Button>
    );
  }

  if (!open) {
    return (
      <>
        <Button variant="accent" className="mt-6 w-full" onClick={() => setOpen(true)}>
          {SHOP_COPY.buy}
        </Button>
        <WhatsAppFallback href={enquiryUrl} />
      </>
    );
  }

  return (
    <form onSubmit={pay} className="mt-6 flex flex-col gap-4">
      <label className="flex flex-col gap-2 text-sm font-semibold">
        Name
        <input name="name" required minLength={2} maxLength={80} autoComplete="name" autoFocus className={shopInputClass} />
      </label>
      <label className="flex flex-col gap-2 text-sm font-semibold">
        Mobile number
        <input name="phone" type="tel" inputMode="numeric" required autoComplete="tel" className={shopInputClass} />
      </label>
      {error ? (
        <p role="alert" className="text-sm text-accent-deep">
          {error}
        </p>
      ) : null}
      <Button type="submit" variant="accent" disabled={busy}>
        {busy ? "Please wait…" : SHOP_COPY.pay}
      </Button>
      <p className="text-sm text-ink-soft">{SHOP_COPY.payNote}</p>
      <WhatsAppFallback href={enquiryUrl} prominent={payFailed} />
    </form>
  );
}
