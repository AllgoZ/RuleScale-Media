import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/container";
import { getPolicies } from "@/lib/cms/shop";
import { SITE_URL } from "@/lib/constants";

export const revalidate = 900;

type Props = { params: Promise<{ slug: string }> };

async function findPolicy(params: Props["params"]) {
  const { slug } = await params;
  return (await getPolicies()).find((policy) => policy.slug === slug);
}

export async function generateStaticParams() {
  const policies = await getPolicies();
  return policies.map((policy) => ({ slug: policy.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const policy = await findPolicy(params);
  if (!policy) return {};
  return { title: policy.title, alternates: { canonical: `${SITE_URL}/policies/${policy.slug}` } };
}

export default async function PolicyPage({ params }: Props) {
  const policy = await findPolicy(params);
  if (!policy) notFound();

  return (
    <main className="section min-h-[70vh]">
      <Container>
        <div className="max-w-2xl">
          <h1 className="text-section text-balance">{policy.title}</h1>
          {policy.text.split(/\n\s*\n/).map((block, index) =>
            block.startsWith("## ") ? (
              <h2 key={index} className="mt-10 font-heading text-lg font-bold">
                {block.slice(3)}
              </h2>
            ) : (
              <p key={index} className="mt-4 whitespace-pre-line">
                {block}
              </p>
            )
          )}
        </div>
      </Container>
    </main>
  );
}
