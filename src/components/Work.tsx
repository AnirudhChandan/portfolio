"use client";

import Image from "next/image";
import Link from "next/link";
import { also, featured, others } from "@/lib/work";
import RequestBeat from "@/components/RequestBeat";
import { track } from "@/lib/track";

export default function Work() {
  const image = featured.image;
  const opened = (title: string) => () => track("case_study_open", { title });

  return (
    <section id="work" className="max-w-4xl mx-auto w-full px-5 md:px-8 scroll-mt-28">
      <h2 className="font-display font-bold text-3xl md:text-4xl text-slate-50 tracking-tight mb-8">Work</h2>

      <Link href={`/work/${featured.slug}`} onClick={opened(featured.title)} className="group block">
        {image && (
          <Image
            src={image.src}
            alt={image.alt}
            width={image.width}
            height={image.height}
            className="rounded-xl border border-white/[0.07]"
            sizes="(min-width: 896px) 52rem, 100vw"
          />
        )}
        <h3 className="font-display font-bold text-2xl text-slate-50 tracking-tight mt-5 group-hover:text-teal-400 transition-colors">
          {featured.title}
        </h3>
        <p className="text-slate-300 leading-relaxed mt-1">{featured.short}</p>
        <p className="text-sm text-slate-500 mt-2">{featured.context}</p>
      </Link>

      <ul className="divide-y divide-white/[0.07] border-y border-white/[0.07] mt-10">
        {others.map((w) => (
          <li key={w.slug}>
            {/* A plain <a>, not Link: only a full page load gets the cross-document view transition that grows
                the little drawing into the case study's header (same view-transition-name there). */}
            <a href={`/work/${w.slug}`} onClick={opened(w.title)} className="group flex items-center gap-5 py-5">
              <div className="min-w-0 flex-1">
                <h3 className="font-display font-bold text-lg text-slate-100 group-hover:text-teal-400 transition-colors">{w.title}</h3>
                <p className="text-slate-400 leading-relaxed mt-1">{w.short}</p>
              </div>
              <span
                aria-hidden
                className="h-14 w-8 shrink-0 bg-teal-400/40 group-hover:bg-teal-400/70 transition-colors"
                style={{ mask: `url(/blueprints/${w.slug}-thumb.svg) center / contain no-repeat`, viewTransitionName: `bp-${w.slug}` }}
              />
            </a>
          </li>
        ))}
      </ul>

      <RequestBeat />

      <p className="text-slate-400 mt-6">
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
