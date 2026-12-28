"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { shopInputClass } from "@/components/shop/buy-box";
import { Button } from "@/components/ui/button";
import { formatBytes, type LibraryOrder } from "@/lib/shop";

async function loadOrders() {
  const response = await fetch("/api/shop/library", { cache: "no-store" });
  if (!response.ok) throw new Error();
  return ((await response.json()) as { orders: LibraryOrder[] }).orders;
}

function Purchase({ order }: { order: LibraryOrder }) {
  const [copied, setCopied] = useState(false);
  const message = `My RuleScale Media access ID for ${order.productName}: ${order.accessId}. Open it at ${
    typeof window === "undefined" ? "" : window.location.origin
  }/shop/access`;

  return (
    <li className="rounded-md bg-white p-6 md:p-8">
      <h2 className="font-heading text-2xl font-bold tracking-tight">{order.productName}</h2>
      <p className="mt-4 text-sm text-ink-soft">Your access ID. Keep it to open these files on another device.</p>
      <p className="mt-1 select-all font-heading text-3xl font-extrabold tracking-wide">{order.accessId}</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Button
          variant="ghost"
          onClick={() => {
            navigator.clipboard.writeText(order.accessId).then(() => setCopied(true));
          }}
        >
          {copied ? "Copied" : "Copy ID"}
        </Button>
        <Button asChild variant="ghost">
          <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer">
            Save to WhatsApp
          </a>
        </Button>
      </div>
      <ul className="mt-8 flex flex-col gap-3">
        {order.files.map((file) => (
          <li key={file.id} className="flex flex-wrap items-center justify-between gap-3">
            <span>
              {file.label}
              <span className="ml-2 text-sm text-ink-soft">
                {file.type}
                {file.size ? `, ${formatBytes(file.size)}` : ""}
              </span>
            </span>
            <Button asChild variant="primary">
              <a href={`/api/shop/download?order=${encodeURIComponent(order.accessId)}&file=${encodeURIComponent(file.id)}`}>
                Download<span className="sr-only"> {file.label}</span>
              </a>
            </Button>
          </li>
        ))}
      </ul>
    </li>
  );
}

/** Purchases remembered on this device, and the phone + ID form for any other device. */
export function AccessPanel() {
  const [orders, setOrders] = useState<LibraryOrder[] | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(
    () =>
      loadOrders()
        .then(setOrders)
        .catch(() => {
          setOrders([]);
          setNotice("Could not load your purchases. Refresh the page to try again.");
        }),
    []
  );

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    loadOrders()
      .then((found) => {
        setOrders(found);
        if (query.get("download") === "failed") setNotice("That download did not start. Please try again.");
        else if (query.get("payment") && !found.length) {
          setNotice("We could not confirm the payment yet. If money was taken, refresh in a few minutes or message us.");
        }
      })
      .catch(() => {
        setOrders([]);
        setNotice("Could not load your purchases. Refresh the page to try again.");
      });
  }, []);

  async function unlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/shop/access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: data.get("phone"), accessId: data.get("accessId") }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error);
      form.reset();
      setNotice(null);
      await refresh();
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-12 grid gap-12 md:mt-16 lg:grid-cols-12 lg:gap-x-8">
      <div className="lg:col-span-7 lg:col-start-1 lg:row-start-1" aria-live="polite">
        {notice ? <p className="mb-6 text-accent-deep">{notice}</p> : null}
        {orders === null ? (
          <p className="text-ink-soft">Loading your purchases…</p>
        ) : orders.length ? (
          <ul className="flex flex-col gap-6">
            {orders.map((order) => (
              <Purchase key={order.accessId} order={order} />
            ))}
          </ul>
        ) : (
          <p className="text-ink-soft">No purchases are saved on this device. Use your number and ID.</p>
        )}
      </div>

      <form onSubmit={unlock} className="flex flex-col gap-4 self-start lg:col-span-4 lg:col-start-9 lg:row-start-1">
        <h2 className="font-heading text-lg font-bold">Bought on another device?</h2>
        <label className="flex flex-col gap-2 text-sm font-semibold">
          Mobile number
          <input name="phone" type="tel" inputMode="numeric" required autoComplete="tel" className={shopInputClass} />
        </label>
        <label className="flex flex-col gap-2 text-sm font-semibold">
          Access ID
          <input name="accessId" required placeholder="RS-7K4M-9QXD" autoCapitalize="characters" autoComplete="off" className={shopInputClass} />
        </label>
        {error ? (
          <p role="alert" className="text-sm text-accent-deep">
            {error}
          </p>
        ) : null}
        <Button type="submit" disabled={busy}>
          {busy ? "Checking…" : "Open my files"}
        </Button>
      </form>
    </div>
  );
}
