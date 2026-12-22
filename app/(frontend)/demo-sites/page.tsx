import type { Metadata } from "next";
import Image from "next/image";
import { Container } from "@/components/ui/container";
import { getDemoSites } from "@/lib/cms/demo-sites";
import { transformImage } from "@/lib/cloudinary";
import { TEMPLATES_COPY } from "@/lib/home-copy";

// Not indexed, like the demos it lists: they carry prospective clients' names.
export const metadata: Metadata = {
  title: TEMPLATES_COPY.title,
  description: TEMPLATES_COPY.lead,
  robots: { index: false, follow: false },
};

const MOVE = "transition-[translate,transform] duration-500 ease-[var(--ease-out)] motion-reduce:transition-none";

export default async function TemplatesPage() {
  const demos = await getDemoSites();

  return (
    <main className="section min-h-[70vh]">
      <Container>
        <div className="max-w-3xl">
          <h1 className="text-editorial text-balance">{TEMPLATES_COPY.title}</h1>
          <p className="text-lead mt-6 max-w-xl">{TEMPLATES_COPY.lead}</p>
        </div>

        {demos.length ? (
          <ul className="mt-12 grid gap-x-8 gap-y-14 sm:grid-cols-2 md:mt-16 lg:grid-cols-3">
            {demos.map((demo) => (
              <li key={demo.slug}>
                {/* A plain link: the demo is served by a route handler, not a page. */}
                <a href={`/demo-sites/${demo.slug}`} className="group block">
                  <span aria-hidden="true" className="relative block aspect-[4/3] [perspective:900px]">
                    <span className="absolute left-0 top-0 h-[14%] w-[44%] rounded-t-md bg-ink" />
                    <span className="absolute inset-x-0 bottom-0 top-[10%] rounded-md rounded-tl-none bg-ink" />
                    <span
                      className={`absolute inset-x-[7%] bottom-[10%] top-[17%] overflow-hidden rounded-[3px] bg-white group-hover:-translate-y-[18%] group-focus-visible:-translate-y-[18%] ${MOVE}`}
                    >
                      {demo.wireframeUrl ? (
                        <Image
                          src={transformImage(demo.wireframeUrl, { width: 800, height: 600 })}
                          alt=""
                          fill
                          sizes="(min-width: 1024px) 360px, (min-width: 640px) 45vw, 90vw"
                          className="object-cover object-top"
                        />
                      ) : (
                        <span className="block p-4 font-heading text-lg font-bold text-ink">{demo.name}</span>
                      )}
                    </span>
                    <span
                      className={`absolute inset-x-0 bottom-0 h-[62%] origin-bottom rounded-md bg-accent group-hover:[transform:rotateX(-32deg)] group-focus-visible:[transform:rotateX(-32deg)] ${MOVE}`}
                    />
                  </span>
                  <span className="mt-4 block font-heading text-xl font-bold tracking-tight">{demo.name}</span>
                  <span className="mt-1 flex min-h-11 items-center text-sm font-semibold text-accent-deep">
                    {TEMPLATES_COPY.open}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-12 text-ink-soft md:mt-16">{TEMPLATES_COPY.empty}</p>
        )}
      </Container>
    </main>
  );
}
