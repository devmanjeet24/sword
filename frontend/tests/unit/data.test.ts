import { afterEach, describe, expect, it, vi } from "vitest";
import { getAbout, getCategory, getHome, getPolicy, getProduct, getProducts, getSite } from "@/lib/data";
import { emptySite } from "@/lib/site";

const reply = (status: number, body: unknown = {}) => vi.spyOn(globalThis, "fetch").mockImplementation(async () => new Response(JSON.stringify(body), { status }));
afterEach(() => vi.restoreAllMocks());

describe("data loading for the public site", () => {
  it("asks the backend fresh every time (no caching) so admin edits show at once", async () => {
    const f = reply(200, { ok: 1 });
    await getHome();
    expect(f.mock.calls[0][1]).toMatchObject({ cache: "no-store" });
    expect(String(f.mock.calls[0][0])).toMatch(/\/api\/public\/home$/);
  });

  it("a missing page (404) is null, not an error", async () => {
    reply(404);
    expect(await getProduct("nope")).toBeNull();
    expect(await getCategory("nope")).toBeNull();
    expect(await getAbout("about")).toBeNull();
    expect(await getPolicy("terms")).toBeNull();
  });

  it("a server error throws (so the page shows an error instead of wrong content)", async () => {
    reply(500);
    await expect(getHome()).rejects.toThrow(/500/);
  });

  it("getSite never throws: when the backend is down the site still renders, empty", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("connection refused"));
    expect(await getSite()).toEqual(emptySite);
  });

  it("getSite falls back to the empty shop on a 404 or 500", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    reply(404);
    expect(await getSite()).toEqual(emptySite);
    reply(500);
    expect(await getSite()).toEqual(emptySite);
  });

  it("getSite returns the real data when all is well", async () => {
    reply(200, { ...emptySite, store: { ...emptySite.store, name: "Real Shop" } });
    expect((await getSite()).store.name).toBe("Real Shop");
  });

  it("Next.js's own 'wait for the request' signal is passed through, not swallowed", async () => {
    const signal = Object.assign(new Error("hanging"), { digest: "HANGING_PROMISE_REJECTION" });
    vi.spyOn(globalThis, "fetch").mockRejectedValue(signal);
    await expect(getSite()).rejects.toBe(signal);
  });

  it("getProducts: list for a category, empty list on 404, and the category is encoded", async () => {
    const f = reply(200, [{ id: 1 }]);
    expect(await getProducts("swords & more")).toEqual([{ id: 1 }]);
    expect(String(f.mock.calls[0][0])).toContain("/products?category=swords%20%26%20more");
    reply(404);
    expect(await getProducts()).toEqual([]);
  });

  it("slugs are encoded so they cannot change the request path", async () => {
    const f = reply(200, {});
    await getProduct("../admin");
    expect(String(f.mock.calls[0][0])).toContain("/products/..%2Fadmin");
  });
});
