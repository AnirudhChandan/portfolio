"use client";

import Image from "next/image";
import Link from "next/link";
import { also, proof, type CaseStudy } from "@/lib/work";
import { track } from "@/lib/track";

export default function Work() {
  return (
    <section id="work" className="max-w-4xl mx-auto w-full px-5 md:px-8 scroll-mt-28">
      <h2 className="font-display font-bold text-3xl md:text-4xl text-slate-50 tracking-tight mb-8">Work</h2>

      <div className="grid md:grid-cols-2 gap-x-8 gap-y-14">
        {proof.map((w) => (
          <Card key={w.slug} w={w} />
        ))}
      </div>

      <p className="text-slate-400 mt-14">
        Also:{" "}
        {also.map((w) => (
          <span key={w.slug}>
            <Link href={`/work/${w.slug}`} className="text-teal-400 hover:text-teal-300">{w.title}</Link>
            {", "}
          </span>
        ))}
        and <Link href="/lab" className="text-teal-400 hover:text-teal-300">live demos in the Lab</Link>.
      </p>
    </section>
  );
}

function Card({ w }: { w: CaseStudy }) {
  const opened = () => track("case_study_open", { title: w.title });
  const live = w.status === "Live" || w.status === "Live demo";
  return (
    <article>
      {w.image ? (
        <div className="relative aspect-[16/10] overflow-hidden rounded-xl border border-white/[0.07] bg-slate-900">
          <Image src={w.image.src} alt={w.image.alt} fill className="object-cover object-top" sizes="(min-width: 768px) 26rem, 100vw" />
        </div>
      ) : (
        <dl className="aspect-[16/10] rounded-xl border border-white/[0.07] bg-slate-900 grid content-center gap-4 px-6">
          {w.stats?.map((s) => (
            <div key={s.l}>
              <dt className="font-display font-bold text-2xl text-slate-50 tracking-tight tabular-nums">{s.n}</dt>
              <dd className="text-sm text-slate-400">{s.l}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-2.5 py-0.5 text-xs font-semibold text-slate-200">
          {live && <span aria-hidden="true" className="size-1.5 rounded-full bg-teal-400" />}
          {w.status}
        </span>
        <span className="text-slate-500">{w.context}</span>
      </div>
      <h3 className="font-display font-bold text-xl text-slate-50 tracking-tight text-pretty mt-2">
        <Link href={`/work/${w.slug}`} onClick={opened} className="hover:text-teal-400 transition-colors">
          {w.title}
        </Link>
      </h3>
      <p className="text-slate-300 leading-relaxed mt-1">{w.short}</p>

      <dl className="mt-3 space-y-1.5 text-sm leading-relaxed">
        {[
          ["Role", w.role],
          ["Result", w.result],
          ["Stack", w.tech.join(" · ")],
        ].map(([k, v]) => (
          <div key={k}>
            <dt className="inline text-slate-500">{k}: </dt>
            <dd className="inline text-slate-300">{v}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
        <Link href={`/work/${w.slug}`} onClick={opened} className="text-teal-400 hover:text-teal-300">
          Case study <span aria-hidden="true">→</span>
        </Link>
        {w.video && (
          <Link href={`/work/${w.slug}#trial`} onClick={opened} className="text-teal-400 hover:text-teal-300">
            Watch the gate trial (6 s) <span aria-hidden="true">→</span>
          </Link>
        )}
        {w.links?.map((l) => (
          <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className="text-teal-400 hover:text-teal-300">
            {l.label} <span aria-hidden="true">↗</span>
          </a>
        ))}
      </div>
    </article>
  );
}
