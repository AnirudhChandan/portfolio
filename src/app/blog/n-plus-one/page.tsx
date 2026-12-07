import type { Metadata } from "next";
import { ArticleLayout, Section, Lead, Code } from "@/components/BlogUI";

export const metadata: Metadata = {
  title: "One lazy loop, 175 queries, 15.6 seconds",
  description:
    "One page took 15.6 seconds to load. It wasn't a slow query. It was 175 fast ones. A short story about the N+1 problem and counting your round trips.",
  openGraph: {
    type: "article",
    title: "One lazy loop, 175 queries, 15.6 seconds",
    description: "It wasn't a slow query. It was 175 fast ones. A short story about the N+1 problem.",
  },
};

export default function NPlusOne() {
  return (
    <ArticleLayout slug="n-plus-one">
      <Lead>
        <p>
          A page took 15.6 seconds to load. Not the first load, not a cold cache. Every single time.
          Someone opened a ticket that just said &ldquo;the list page is broken,&rdquo; which is how
          users report &ldquo;slow.&rdquo;
        </p>
      </Lead>

      <Section title="The wrong first guess">
        <p>
          I did the obvious thing and blamed a query. Opened the slow query log expecting one monster
          SELECT with a missing index. It wasn&apos;t there. Every query was fast, single-digit
          milliseconds, all of them. That&apos;s the tell, and it took me longer than I&apos;d like to
          admit to actually see it: the problem wasn&apos;t a slow query. It was 175 fast ones.
        </p>
        <p>
          175 queries for one page load. One to fetch the list, then one more per row to load its
          relations, in a loop. The classic N+1. And the ORM made it invisible, because{" "}
          <code>item.owner.name</code> looks like reading a property. It isn&apos;t. It&apos;s a round
          trip to the database, and I&apos;d hidden most of them inside a single{" "}
          <code>.map()</code>.
        </p>
        <Code>{`const items = await repo.findAll();                 // 1 query
for (const item of items) {
  item.owner = await ownerRepo.find(item.ownerId);  // +1 query each
}                                                   // N rows → N + 1 queries`}</Code>
      </Section>

      <Section title="The unsatisfying fix">
        <p>
          The fix isn&apos;t clever, which is the annoying part. Fetch the relations in one shot. A join,
          an <code>IN (...)</code>, or the ORM&apos;s eager-load. A handful of queries instead of one per row.
        </p>
        <Code>{`const items = await repo.findAll({ include: ["owner"] }); // 1 query, joined`}</Code>
        <p>
          175 queries became 12, and the page went from 15.6s to 2.4s. I&apos;ll be honest, 2.4s still
          isn&apos;t fast. But the bulk of the win was simply not talking to the database once per row
          to render one page.
        </p>
        <p>
          Then I went looking. I audited 53 list endpoints and found the same shape in 39 of them.
          Same lazy loop, different nouns.
        </p>
      </Section>

      <Section title="The habit that would&apos;ve caught all of it">
        <p>
          Count your queries per request and put the number in your logs. That&apos;s it. An endpoint
          that fires 175 queries will never be fast no matter how good each one is, and you can&apos;t
          fix a number you never look at. Once that count was in front of us, the bad endpoints
          basically raised their own hands.
        </p>
        <p className="text-slate-400">
          The database is rarely slow. The number of times you talk to it usually is.
        </p>
      </Section>
    </ArticleLayout>
  );
}
