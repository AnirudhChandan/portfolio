import { describe, expect, it } from "vitest";
import { anchors, frameAt, lightAt, nearestStop } from "@/lib/journey";
import { posts } from "@/lib/posts";
import { works } from "@/lib/work";
import W from "@/lib/world.json";

describe("One Request World", () => {
  it("has a building per case study and a log entry per post (re-run blender/world.py when these change)", () => {
    expect(W.counts.works).toBe(works.length);
    expect(W.counts.posts).toBe(posts.length);
  });

  it("puts each page at its stop on the journey", () => {
    expect(anchors(`/work/${works[0].slug}`)[0][1]).toBe(W.frames.work[0]);
    expect(anchors(`/work/${works.at(-1)!.slug}`)[0][1]).toBe(W.frames.work[1]);
    expect(anchors(`/blog/${posts[3].slug}`)[0][1]).toBeGreaterThan(W.frames.blog[0]);
    expect(anchors("/lab")[0][1]).toBe(W.frames.lab[0]);
    expect(anchors("/")[0]).toEqual(["top", 0]);
  });

  it("moves smoothly between anchors and holds at the ends", () => {
    const points: [number, number][] = [[100, 0], [500, 40], [900, 65]];
    expect(frameAt(points, 0)).toBe(0);
    expect(frameAt(points, 300)).toBe(20);
    expect(frameAt(points, 2000)).toBe(65);
  });

  it("sends the light down to the database, then back as the response", () => {
    expect(lightAt(0)).toEqual([0, false]);
    expect(lightAt(W.frames.lab[0])[0]).toBe(1);
    const [back, returning] = lightAt(W.frames.contact[1]);
    expect(back).toBeLessThan(0.05); // just below the browser window, where it can be seen
    expect(returning).toBe(true);
    expect(nearestStop(212)).toBe("blog");
  });
});
