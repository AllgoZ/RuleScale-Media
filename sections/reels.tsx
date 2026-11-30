import { Container } from "@/components/ui/container";
import { Reveal } from "@/components/ui/reveal";
import { ReelStage } from "@/components/video/reel-stage";
import type { ReelData } from "@/lib/cms/reels";
import { REELS_COPY } from "@/lib/home-copy";

/** Homepage reels stage. Managed in /admin → Reels; renders only when a reel is visible. */
export function Reels({ items }: { items: ReelData[] }) {
  if (!items.length) return null;

  return (
    // Phones: a menu jump skips the top padding, so enough of the video is on screen to play.
    <section
      id="reels"
      aria-labelledby="reels-heading"
      className="section on-ink overflow-hidden max-md:-scroll-mt-20"
    >
      <Container>
        <Reveal className="mx-auto max-w-xl text-center">
          <p className="eyebrow">{REELS_COPY.eyebrow}</p>
          <h2 id="reels-heading" className="text-section mt-3">
            {REELS_COPY.heading}
          </h2>
          <p className="text-lead mt-4">{REELS_COPY.lead}</p>
        </Reveal>
      </Container>
      {/* Full width so the side cards can run off the screen edges. */}
      <ReelStage items={items} />
    </section>
  );
}
