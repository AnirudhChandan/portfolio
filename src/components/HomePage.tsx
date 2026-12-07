"use client";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import Contact from "@/components/Contact";
import Experience from "@/components/Experience";
import RecruiterCard from "@/components/RecruiterCard";
import Services from "@/components/Services";
import SourceNote from "@/components/SourceNote";
import Testimonials from "@/components/Testimonials";
import Work from "@/components/Work";
import WritingTeaser from "@/components/WritingTeaser";
import { audiences, type Audience } from "@/lib/audience";
import { EMAIL, PHONE, WHATSAPP_URL } from "@/lib/contact";
import type { SourceId } from "@/lib/sources";
import { track } from "@/lib/track";

// Every number here is on the résumé or in portfolio-in/FACTS.md; src/lib/sources.ts says where.
const proof: { n: string; l: string; src: SourceId }[] = [
  { n: "2,300+", l: "clinics on a platform I build for", src: "clinics" },
  { n: "15.6s → 2.4s", l: "one ERP list page, after my fix", src: "nPlusOne" },
  { n: "0 → 1,435", l: "automated tests on that ERP, as team lead", src: "tests" },
];

// What the work above says about how I work; each line points at its proof.
const habits = [
  {
    h: "I measure before I change anything.",
    p: "On the ERP I audited 53 endpoints first and found 39 N+1 problems, then fixed the worst. One page went from 15.6 s to 2.4 s.",
    proof: { label: "ERP case study", href: "/work/construction-erp" },
  },
  {
    h: "I leave it tested.",
    p: "1,435 tests on the ERP where there were none, six CI/CD pipelines, and 20 scripted test conversations for the AI agent.",
    proof: { label: "AI agent case study", href: "/work/lead-reply-agent" },
  },
  {
    h: "I stay after launch.",
    p: "I installed the Max Estates dashboard myself and have supported it since September 2026. RIMC got a written handover and runs its system on its own server.",
    proof: { label: "CCTV case study", href: "/work/max-estates" },
  },
  {
    h: "I say what isn't done.",
    p: "Every project here is labelled live, preview or prototype, and each case study says what is still open.",
    proof: { label: "Gate-pass case study", href: "/work/gate-pass" },
  },
];

// feather and peacock are server-rendered SVG passed in from the page, so they ship no JavaScript.
export default function HomePage({
  audience = "default",
  feather,
  peacock,
}: {
  audience?: Audience;
  feather?: ReactNode;
  peacock?: ReactNode;
}) {
  const a = audiences[audience];
  const forRecruiters = audience !== "default";
  return (
    <main className="min-h-screen relative">
      <section id="home" className="max-w-4xl mx-auto px-5 md:px-8 pt-28 md:pt-40 pb-24 scroll-mt-28">
        <div className="grid lg:grid-cols-[minmax(0,1fr)_16rem] gap-12 lg:gap-16 items-center">
          <div>
            <Link
              href="/work/gate-pass"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 px-3 py-1 text-xs font-semibold text-slate-300 hover:text-teal-400 mb-6"
            >
              <span aria-hidden="true" className="size-1.5 rounded-full bg-teal-400" />
              Dec 2026: RIMC gate-pass system handed over <span aria-hidden="true">→</span>
            </Link>
            <h1 className="font-display font-bold tracking-tight text-slate-50 text-4xl sm:text-5xl leading-[1.05] mb-6">
              Anirudh Chandan
            </h1>
            <p className="font-display text-2xl text-slate-200 tracking-tight leading-snug text-balance mb-4">{a.headline}</p>
            <p className="text-lg text-slate-400 leading-relaxed mb-8">
              2.5+ years · Node.js, TypeScript, Python, PostgreSQL, Redis · Dehradun, India, open to remote and on-site
              roles.
            </p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              <a
                href={a.resume}
                target="_blank"
                onClick={() => track("resume_download", { audience, from: "hero" })}
                className="rounded-xl bg-teal-500 px-5 py-3 text-sm font-semibold text-slate-950 hover:bg-teal-400"
              >
                Download résumé (PDF)
              </a>
              <a href={`mailto:${EMAIL}`} onClick={() => track("email_click", { from: "hero" })} className="text-sm text-slate-300 hover:text-teal-400">
                {EMAIL}
              </a>
              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => track("whatsapp_click", { from: "hero" })}
                className="text-sm text-slate-300 hover:text-teal-400 whitespace-nowrap"
              >
                WhatsApp {PHONE}
              </a>
            </div>
          </div>

          <div className="relative max-w-64 w-full mx-auto lg:mx-0 hidden lg:block">
            {feather}
            <div className="relative aspect-[4/5] rounded-3xl overflow-hidden border border-white/[0.07] bg-slate-900">
              <Image src="/profile.jpeg" alt="Anirudh Chandan" fill priority className="object-cover" sizes="(min-width: 1024px) 16rem, 16rem" />
            </div>
          </div>
        </div>

        <dl className="grid sm:grid-cols-3 gap-6 mt-12 pt-8 border-t border-white/[0.07]">
          {proof.map((p) => (
            <div key={p.l}>
              <dt className="font-display font-bold text-2xl text-slate-50 tracking-tight tabular-nums">{p.n}</dt>
              <dd className="text-sm text-slate-400 leading-snug mt-1">
                <SourceNote id={p.src}>{p.l}</SourceNote>
              </dd>
            </div>
          ))}
        </dl>
        <p className="text-sm text-slate-500 mt-6">
          Built software for Docplix, Genpact, ProjAuto, RIMC Dehradun and Max Estates. Click any dotted line above to see where that number comes from.
        </p>
      </section>

      <div className="flex flex-col gap-24 md:gap-32 pb-24">
        {forRecruiters && <RecruiterCard audience={audience} />}
        <Work />
        <section id="how-i-work" className="max-w-4xl mx-auto w-full px-5 md:px-8 scroll-mt-28">
          <h2 className="font-display font-bold text-3xl md:text-4xl text-slate-50 tracking-tight mb-8">How I work</h2>
          <ul className="grid sm:grid-cols-2 gap-x-8 gap-y-8">
            {habits.map((x) => (
              <li key={x.h}>
                <h3 className="font-display font-bold text-lg text-slate-100">{x.h}</h3>
                <p className="text-slate-400 leading-relaxed mt-1">{x.p}</p>
                <Link href={x.proof.href} className="inline-block mt-2 text-sm font-semibold text-teal-400 hover:text-teal-300">
                  {x.proof.label} <span aria-hidden="true">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <Testimonials />
        <Experience />
        {!forRecruiters && <Services />}
        <WritingTeaser />
        <Contact />
      </div>

      {peacock && <div className="max-w-4xl mx-auto px-5 md:px-8 flex justify-end">{peacock}</div>}
      <footer className="max-w-4xl mx-auto px-5 md:px-8 py-10 border-t border-white/[0.07] flex flex-col md:flex-row items-center justify-between gap-4 text-slate-500 text-sm">
        <span>© 2026 Anirudh Chandan</span>
        <nav className="flex flex-wrap justify-center items-center gap-x-6 gap-y-2">
          <a href="https://github.com/AnirudhChandan" target="_blank" rel="noopener noreferrer" className="hover:text-teal-400">GitHub</a>
          <a href="https://www.linkedin.com/in/anirudh-chandan/" target="_blank" rel="noopener noreferrer" className="hover:text-teal-400">LinkedIn</a>
          <a href="https://leetcode.com/u/crytondre/" target="_blank" rel="noopener noreferrer" className="hover:text-teal-400">LeetCode</a>
          <a href="https://github.com/AnirudhChandan/portfolio" target="_blank" rel="noopener noreferrer" className="hover:text-teal-400">This site&apos;s code</a>
          <a href="/now" className="hover:text-teal-400">Now</a>
          <a href="/checklist" className="hover:text-teal-400">Hiring a developer?</a>
        </nav>
      </footer>
    </main>
  );
}
