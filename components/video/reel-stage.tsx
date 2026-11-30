"use client";

import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  SquarePlay,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import Image from "next/image";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from "react";
import type { ReelData } from "@/lib/cms/reels";
import { formatViews } from "@/lib/reels";
import { cn } from "@/lib/utils";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
/** Pixels of sideways movement before a press counts as a drag, and before a drag changes card. */
const DRAG_START = 8;
const SWIPE = 40;
/** Phones: one large reel at a time, played on the card with sound. */
const PHONE = "(max-width: 767.98px)";
/** Pixels per millisecond at which a short swipe on a phone still changes card. */
const FLICK = 0.4;

/** "blocked": the browser refused sound until the visitor taps or swipes. */
type Sound = "on" | "off" | "blocked";

function subscribeTo(media: string) {
  return (onChange: () => void) => {
    const query = window.matchMedia(media);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  };
}

const subscribeToMotion = subscribeTo(REDUCED_MOTION);
const subscribeToPhone = subscribeTo(PHONE);
const isPhone = () => window.matchMedia(PHONE).matches;

function subscribeToVisibility(onChange: () => void) {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

/** No silent autoplay for reduced-motion or data-saver visitors, nor in the server HTML. */
function canAutoplay() {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
  return !window.matchMedia(REDUCED_MOTION).matches && !connection?.saveData;
}

const wrap = (value: number, count: number) => ((value % count) + count) % count;

/** Signed distance from the centre card, taking the short way round the loop. */
function offsetFrom(index: number, active: number, count: number) {
  const half = Math.floor(count / 2);
  return wrap(index - active + half, count) - half;
}

/** Placement of a card `d` steps from centre stage (fractions while it is being dragged). */
function stageStyle(d: number): CSSProperties {
  const distance = Math.min(Math.abs(d), 3);
  const side = Math.sign(d);
  const near = Math.min(distance, 1);
  const far = Math.max(distance - 1, 0);
  const x = side * (near + far * 0.82);
  const y = distance * distance * 3.5;
  const rotate = side * Math.min(distance, 2.5) * 10;
  const scale = 1 - near * 0.16 - far * 0.14;
  return {
    // --tilt, --shrink and --gap come from the stage: a fan on wide screens, flat slides on phones.
    transform: `translate3d(calc((var(--card-w) * var(--spread) + var(--gap)) * ${x}), calc(${y}% * var(--tilt)), 0) rotate(calc(${rotate}deg * var(--tilt))) scale(calc(1 - ${1 - scale} * var(--shrink)))`,
    opacity: Math.min(1, 3 - distance),
    visibility: distance < 3 ? "visible" : "hidden",
    zIndex: 30 - Math.round(distance * 10),
    "--shade": near * 0.45 + Math.min(far, 1) * 0.2,
  } as CSSProperties;
}

const TOGGLE =
  "flex h-12 w-12 items-center justify-center rounded-full border border-hairline-light text-paper transition-colors hover:border-paper";

const ARROW =
  "flex h-12 w-12 items-center justify-center rounded-full bg-accent-deep text-white transition-transform duration-300 hover:scale-105 active:scale-95";

/**
 * Looping 9:16 reels with one card on centre stage.
 * - Move with the arrows, a swipe or drag, a sideways trackpad scroll, or by picking a side card.
 * - Only the centre card plays; its neighbours preload so the next one starts at once.
 *   Nothing downloads until the section is nearly on screen.
 * - Wide screens: the others fan out behind; the card plays a short silent preview and selecting
 *   it opens the full video with sound in a native <dialog>.
 * - Phones: one large card plays the full video with sound; tapping it pauses.
 */
export function ReelStage({ items }: { items: ReelData[] }) {
  const count = items.length;
  const stageRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const press = useRef<{ id: number; x: number; y: number; at: number; moved: boolean } | null>(null);
  const dragged = useRef(false);
  const autoplay = useSyncExternalStore(subscribeToMotion, canAutoplay, () => false);
  const phone = useSyncExternalStore(subscribeToPhone, isPhone, () => false);
  const hidden = useSyncExternalStore(subscribeToVisibility, () => document.hidden, () => false);
  const [armed, setArmed] = useState(false);
  const [visible, setVisible] = useState(0);
  const [sound, setSound] = useState<Sound>("on");
  const [position, setPosition] = useState({ active: 0, previous: 0 });
  const [drag, setDrag] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  // On a phone a pause belongs to one visit: moving to another reel plays it.
  const [held, setHeld] = useState<object | null>(null);
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const { active, previous } = position;
  const current = items[active] ?? items[0];
  /** Phones play on the card itself; without autoplay they use the dialog like wide screens. */
  const inline = phone && autoplay;
  const stopped = inline ? held === position : paused;
  // Sound needs most of the card on screen; the silent preview can start earlier.
  const inView = visible >= (phone ? 0.6 : 0.34);

  const togglePause = () => setHeld((value) => (value === position ? null : position));

  const goTo = useCallback(
    (index: number) =>
      setPosition((now) => {
        const next = wrap(index, count);
        return next === now.active ? now : { active: next, previous: now.active };
      }),
    [count]
  );
  const step = useCallback(
    (direction: 1 | -1) =>
      setPosition((now) => {
        const next = wrap(now.active + direction, count);
        return next === now.active ? now : { active: next, previous: now.active };
      }),
    [count]
  );

  /**
   * Turns sound on. Must run inside a tap or swipe: playing every video once during the
   * gesture is what lets iOS play the later ones with sound.
   */
  function enableSound() {
    setSound("on");
    cardRefs.current.forEach((card, index) => {
      const video = card?.querySelector("video");
      if (!video) return;
      video.muted = false;
      if (!video.getAttribute("src")) video.load();
      else if (index === active && !stopped) video.play().catch(() => {});
      else if (video.paused) {
        video.play().catch(() => {});
        video.pause();
      }
    });
  }

  /** The visitor's first tap or swipe on a phone lifts the browser's block on sound. */
  function unblockSound() {
    if (inline && sound === "blocked") enableSound();
  }

  function move(direction: 1 | -1) {
    unblockSound();
    step(direction);
  }

  /** True when a card went round the back of the loop: it must not slide across the stage. */
  const jumped = (index: number) =>
    Math.abs(offsetFrom(index, active, count) - offsetFrom(index, previous, count)) > count / 2;

  // A card that jumped to the other side fades in there instead.
  useEffect(() => {
    if (window.matchMedia(REDUCED_MOTION).matches) return;
    cardRefs.current.forEach((card, index) => {
      const travel =
        offsetFrom(index, position.active, count) - offsetFrom(index, position.previous, count);
      if (Math.abs(travel) > count / 2) {
        card?.parentElement?.animate({ opacity: [0, 1] }, { duration: 700, easing: "ease-out" });
      }
    });
  }, [position, count]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof IntersectionObserver === "undefined") return;
    const soon = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setArmed(true);
        soon.disconnect();
      },
      { rootMargin: "700px 0px" }
    );
    const view = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting ? entry.intersectionRatio : 0),
      { threshold: [0, 0.35, 0.6] }
    );
    soon.observe(stage);
    view.observe(stage);
    return () => {
      soon.disconnect();
      view.disconnect();
    };
  }, []);

  // Sideways scrolling moves one card per gesture. Vertical scrolling stays with the page.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let travel = 0;
    let locked = false;
    let quiet = 0;
    const onWheel = (event: WheelEvent) => {
      const sideways = event.shiftKey && !event.deltaX ? event.deltaY : event.deltaX;
      if (!event.shiftKey && Math.abs(sideways) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      window.clearTimeout(quiet);
      quiet = window.setTimeout(() => {
        travel = 0;
        locked = false;
      }, 180);
      if (locked) return;
      travel += event.deltaMode === 1 ? sideways * 20 : sideways;
      if (Math.abs(travel) < 50) return;
      locked = true;
      step(travel > 0 ? 1 : -1);
    };
    stage.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      window.clearTimeout(quiet);
      stage.removeEventListener("wheel", onWheel);
    };
  }, [step]);

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || count < 2) return;
    dragged.current = false;
    const { pointerId: id, clientX: x, clientY: y, timeStamp: at } = event;
    press.current = { id, x, y, at, moved: false };
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const start = press.current;
    if (!start || start.id !== event.pointerId) return;
    if (event.buttons === 0) {
      press.current = null; // released outside the stage
      return;
    }
    const dx = event.clientX - start.x;
    if (!start.moved) {
      if (Math.abs(dx) < DRAG_START || Math.abs(dx) < Math.abs(event.clientY - start.y)) return;
      start.moved = true;
      dragged.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    const width = cardRefs.current[active]?.offsetWidth || 280;
    setDrag(Math.max(-1, Math.min(1, dx / width)));
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    const start = press.current;
    press.current = null;
    if (!start?.moved) return;
    setDrag(null);
    if (event.type !== "pointerup") return;
    const dx = event.clientX - start.x;
    const flicked =
      phone && Math.abs(dx) >= SWIPE / 2 && Math.abs(dx) / (event.timeStamp - start.at) >= FLICK;
    if (flicked || Math.abs(dx) >= SWIPE) move(dx < 0 ? 1 : -1);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const next = wrap(active + (event.key === "ArrowRight" ? 1 : -1), count);
    goTo(next);
    cardRefs.current[next]?.focus({ preventScroll: true });
  }

  function select(index: number, event: MouseEvent) {
    if (event.detail > 0 && dragged.current) return; // the end of a drag, not a tap
    if (index !== active) {
      unblockSound();
      goTo(index);
      cardRefs.current[index]?.focus({ preventScroll: true });
    } else if (!inline) setOpenIndex(index);
    else if (sound === "blocked") {
      setHeld(null);
      enableSound();
    } else togglePause();
  }

  /** The stage follows the player, so closing it leaves the last watched reel in the centre. */
  function onPlayerChange(index: number | null) {
    setOpenIndex(index);
    if (index === null) cardRefs.current[active]?.focus({ preventScroll: true });
    else goTo(index);
  }

  return (
    <div data-anim="up" className="mt-10 md:mt-14">
      <div
        ref={stageRef}
        role="group"
        aria-roledescription="carousel"
        aria-label="Reels"
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        className={cn(
          "touch-pan-y select-none overflow-clip pb-3 pt-3 md:pb-12",
          // Phones: as large as a 9:16 card can be with the header and controls on screen.
          "[--card-w:min(100vw_-_40px,(100svh_-_10rem)*9/16)] [--gap:8px] [--shrink:0] [--spread:1] [--tilt:0]",
          "md:[--card-w:min(66vw,320px,40svh)] md:[--gap:0px] md:[--shrink:1] md:[--spread:0.84] md:[--tilt:1] lg:[--spread:1.06]",
          drag === null ? "cursor-grab" : "cursor-grabbing"
        )}
      >
        <ul className="grid justify-items-center">
          {items.map((reel, index) => {
            const offset = offsetFrom(index, active, count);
            const centre = offset === 0;
            const load = autoplay && armed && Math.abs(offset) <= 1;
            return (
              <li
                key={reel.id}
                style={stageStyle(offset + (drag ?? 0))}
                className={cn(
                  "w-[var(--card-w)] [grid-area:1/1] max-md:will-change-transform",
                  drag === null &&
                    !jumped(index) &&
                    "transition-[transform,opacity,visibility,z-index] duration-[450ms] ease-[var(--ease-out)] md:duration-[600ms]"
                )}
              >
                <ReelCard
                  reel={reel}
                  centre={centre}
                  load={load}
                  armed={armed && Math.abs(offset) <= 2}
                  play={load && centre && inView && !stopped && openIndex === null && !(phone && hidden)}
                  inline={inline}
                  stopped={stopped}
                  sound={sound}
                  // The next reel buffers fully; the others only fetch enough to start.
                  eager={!inline || offset === 0 || offset === 1}
                  onSoundBlocked={() => setSound("blocked")}
                  buttonRef={(node) => {
                    cardRefs.current[index] = node;
                  }}
                  onClick={(event) => select(index, event)}
                />
              </li>
            );
          })}
        </ul>
      </div>

      <div className="mt-2 flex items-center justify-center gap-3 md:gap-4">
        {inline ? (
          <button
            type="button"
            onClick={() => (sound === "on" ? setSound("off") : enableSound())}
            aria-label={sound === "on" ? "Mute reels" : "Turn sound on"}
            className={TOGGLE}
          >
            {sound === "on" ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
        ) : autoplay ? (
          // Balances the pause button so the arrows stay centred.
          <span aria-hidden="true" className="w-12" />
        ) : null}
        {count > 1 ? (
          <>
            <button type="button" onClick={() => move(-1)} aria-label="Previous reel" className={ARROW}>
              <ChevronLeft size={22} />
            </button>
            <p aria-hidden="true" className="min-w-14 text-center font-heading font-bold tabular-nums">
              {items.indexOf(current) + 1} / {count}
            </p>
            <button type="button" onClick={() => move(1)} aria-label="Next reel" className={ARROW}>
              <ChevronRight size={22} />
            </button>
          </>
        ) : null}
        {inline ? (
          // Phones pause by tapping the video; this space keeps the arrows clear of the
          // floating chat button.
          <span aria-hidden="true" className="w-12" />
        ) : autoplay ? (
          <button
            type="button"
            onClick={() => setPaused((value) => !value)}
            aria-label={paused ? "Play video previews" : "Pause video previews"}
            className={TOGGLE}
          >
            {paused ? <Play size={18} /> : <Pause size={18} />}
          </button>
        ) : null}
      </div>
      <p aria-live="polite" className="sr-only">
        Reel {items.indexOf(current) + 1} of {count}: {current.title}, {current.brand}
      </p>

      <ReelPlayer items={items} index={openIndex} onChange={onPlayerChange} />
    </div>
  );
}

function ReelCard({
  reel,
  centre,
  load,
  armed,
  play,
  inline,
  stopped,
  sound,
  eager,
  onSoundBlocked,
  buttonRef,
  onClick,
}: {
  reel: ReelData;
  centre: boolean;
  load: boolean;
  armed: boolean;
  play: boolean;
  /** Phone playback: the full video with sound, controlled from the card. */
  inline: boolean;
  stopped: boolean;
  sound: Sound;
  eager: boolean;
  onSoundBlocked: () => void;
  buttonRef: (node: HTMLButtonElement | null) => void;
  onClick: (event: MouseEvent) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [wanted, setWanted] = useState(false);
  const [fullFailed, setFullFailed] = useState(false);
  // Once requested, keep the file: removing it would download it again on the next visit.
  if (load && !wanted) setWanted(true);
  // The preview has no audio, so phones use the full file (or the upload if it is not ready).
  const file = !inline ? reel.previewUrl : fullFailed ? reel.videoUrl : reel.fullUrl;
  // Without a poster the video's own first frame is the cover.
  const src = wanted || (armed && !reel.posterUrl) ? file : undefined;
  const muted = !inline || sound !== "on";
  // Held in a ref so that a new callback does not restart playback.
  const blockedRef = useRef(onSoundBlocked);
  useEffect(() => {
    blockedRef.current = onSoundBlocked;
  });

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;
    video.muted = muted; // React does not always set this in time for autoplay
    if (!play) {
      video.pause();
      return;
    }
    video.play().catch((error: DOMException) => {
      if (error.name !== "NotAllowedError" || video.muted) return;
      // Sound refused: carry on silently and ask for a tap.
      video.muted = true;
      blockedRef.current();
      video.play().catch(() => {});
    });
  }, [src, play, muted]);

  // Each visit to centre stage starts again from the cover frame.
  useEffect(() => {
    const video = videoRef.current;
    if (video && !centre && video.currentTime > 0) video.currentTime = 0;
  }, [centre]);

  const views = reel.views === null ? null : formatViews(reel.views);
  let action = "Watch";
  if (inline) action = sound === "blocked" ? "Turn sound on for" : stopped ? "Play" : "Pause";

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={onClick}
      tabIndex={centre ? 0 : -1}
      aria-label={
        centre
          ? `${action} ${reel.title}, ${reel.brand}${views ? `, ${views} views` : ""}`
          : `Show ${reel.title}, ${reel.brand}`
      }
      className="group relative block aspect-[9/16] w-full overflow-hidden rounded-2xl bg-ink text-left shadow-[0_18px_40px_rgba(0,0,0,0.45)] focus-visible:!rounded-2xl focus-visible:![outline-offset:-4px]"
    >
      {reel.posterUrl ? (
        <Image
          src={reel.posterUrl}
          alt=""
          fill
          draggable={false}
          sizes="(min-width: 640px) 320px, 66vw"
          className="object-cover"
        />
      ) : null}
      <video
        ref={videoRef}
        src={src}
        muted={muted}
        loop
        playsInline
        preload={eager ? "auto" : "metadata"}
        disablePictureInPicture
        aria-hidden="true"
        onPlaying={() => setPlaying(true)}
        onError={() => {
          setPlaying(false);
          if (inline) setFullFailed(true);
        }}
        className={cn(
          "pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-300",
          !reel.posterUrl || (centre && playing) ? "opacity-100" : "opacity-0"
        )}
      />
      <span
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-ink/90 to-transparent"
      />
      <span aria-hidden="true" className="absolute inset-0 bg-ink opacity-[var(--shade)] transition-opacity duration-500" />
      {/* Top-left: brand watermarks usually sit top-right. */}
      <span aria-hidden="true" className="absolute left-3 top-3 text-white drop-shadow-md">
        <SquarePlay size={22} />
      </span>
      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4">
        <span className="min-w-0 text-white">
          <span className="block truncate text-[11px] font-semibold uppercase tracking-[0.12em] text-white/80">
            {reel.brand}
          </span>
          <span
            className={cn(
              "mt-1 line-clamp-2 font-heading text-base font-bold leading-snug transition-opacity duration-300",
              !centre && "opacity-0"
            )}
          >
            {reel.title}
          </span>
          {views ? (
            <span className="mt-2 flex items-center gap-2 font-heading text-lg font-bold leading-none">
              <Play size={14} fill="currentColor" />
              {views}
            </span>
          ) : null}
        </span>
        {inline ? null : (
          <span
            className={cn(
              "flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent-deep text-white transition-opacity duration-300",
              !centre && "opacity-0"
            )}
          >
            <ArrowRight
              size={18}
              className="transition-transform duration-300 group-hover:translate-x-0.5"
            />
          </span>
        )}
      </span>
      {inline && centre && sound === "blocked" ? (
        <span
          aria-hidden="true"
          className="absolute left-1/2 top-1/2 flex min-h-12 -translate-x-1/2 -translate-y-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-accent-deep px-5 font-heading text-sm font-bold text-white shadow-lift"
        >
          <VolumeX size={18} />
          Tap for sound
        </span>
      ) : inline && centre && stopped ? (
        <span
          aria-hidden="true"
          className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-ink/70 text-white"
        >
          <Play size={26} fill="currentColor" className="translate-x-0.5" />
        </span>
      ) : null}
    </button>
  );
}

/** Native <dialog>: focus trap, Escape to close. */
function ReelPlayer({
  items,
  index,
  onChange,
}: {
  items: ReelData[];
  index: number | null;
  onChange: (index: number | null) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const active = index === null ? null : items[index];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !active) return;
    if (!dialog.open) dialog.showModal();
    document.documentElement.classList.add("modal-open");
    return () => document.documentElement.classList.remove("modal-open");
  }, [active]);

  const close = () => dialogRef.current?.close();
  const step = (direction: 1 | -1) => {
    if (index !== null) onChange((index + direction + items.length) % items.length);
  };
  const arrow =
    "absolute top-1/2 z-10 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-paper/90 text-ink hover:bg-white md:flex";

  return (
    <dialog
      ref={dialogRef}
      aria-label={active ? `Video: ${active.title}` : "Video player"}
      onClose={() => onChange(null)}
      onKeyDown={(event) => {
        if (event.target instanceof HTMLVideoElement) return; // arrows seek the video
        if (event.key === "ArrowRight") step(1);
        if (event.key === "ArrowLeft") step(-1);
      }}
      className="m-auto h-dvh max-h-none w-screen max-w-none bg-transparent p-0 text-paper backdrop:bg-ink/95"
    >
      {active ? (
        <div
          className="on-ink relative flex h-full w-full items-center justify-center !bg-transparent px-4"
          onClick={(event) => event.target === event.currentTarget && close()}
        >
          <button
            type="button"
            onClick={close}
            aria-label="Close video"
            className="absolute right-4 top-4 z-10 flex h-12 w-12 items-center justify-center rounded-full bg-paper text-ink hover:bg-white"
          >
            <X size={22} />
          </button>
          {items.length > 1 ? (
            <>
              <button type="button" onClick={() => step(-1)} aria-label="Previous video" className={cn(arrow, "left-3 lg:left-8")}>
                <ChevronLeft size={22} />
              </button>
              <button type="button" onClick={() => step(1)} aria-label="Next video" className={cn(arrow, "right-3 lg:right-8")}>
                <ChevronRight size={22} />
              </button>
            </>
          ) : null}
          <figure className="flex max-h-full flex-col items-center gap-3 py-16">
            <FullVideo key={active.id} reel={active} />
            <figcaption className="text-center">
              <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-paper/70">
                {active.brand}
              </span>
              <span className="block font-heading text-base font-bold">{active.title}</span>
            </figcaption>
          </figure>
        </div>
      ) : null}
    </dialog>
  );
}

function FullVideo({ reel }: { reel: ReelData }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState(reel.fullUrl);
  const [landscape, setLandscape] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.play().catch((error: DOMException) => {
      // Some browsers refuse sound without a fresh tap: start muted, controls can unmute.
      if (error.name !== "NotAllowedError") return;
      video.muted = true;
      video.play().catch(() => {});
    });
  }, [src]);

  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl bg-black",
        landscape
          ? "aspect-video w-[min(92vw,1100px)] md:w-[min(100vw-10rem,1100px)]"
          : "aspect-[9/16] h-[min(76dvh,780px)] max-w-[92vw]"
      )}
    >
      <video
        ref={videoRef}
        src={src}
        poster={landscape ? undefined : (reel.posterUrl ?? undefined)}
        controls
        playsInline
        onLoadedMetadata={(event) =>
          setLandscape(event.currentTarget.videoWidth > event.currentTarget.videoHeight)
        }
        // If the optimised file is not ready yet, fall back to the original upload.
        onError={() => setSrc(reel.videoUrl)}
        className="h-full w-full object-contain"
      />
    </div>
  );
}
