import { afterEach, describe, expect, it, vi } from "vitest";
import { api, del, post, put, uploadImage } from "@/lib/api";

const respond = (status: number, body?: unknown) =>
  vi.spyOn(globalThis, "fetch").mockImplementation(async () => new Response(status === 204 ? null : JSON.stringify(body ?? {}), { status, headers: { "Content-Type": "application/json" } }));

afterEach(() => vi.restoreAllMocks());

describe("api()", () => {
  it("calls /api<path> on the same site with the login cookie", async () => {
    const f = respond(200, { ok: 1 });
    expect(await api("/public/site")).toEqual({ ok: 1 });
    const [url, init] = f.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/public/site");
    expect(init.credentials).toBe("include");
    expect((init.headers as Record<string, string>)["Content-Type"]).toBe("application/json");
  });

  it("204 gives undefined (no body to parse)", async () => {
    respond(204);
    expect(await del("/admin/products/1")).toBeUndefined();
  });

  it("post / put send JSON with the right method", async () => {
    const f = respond(200, {});
    await post("/x", { a: 1 });
    await put("/y", { b: 2 });
    const [first, second] = f.mock.calls as [string, RequestInit][];
    expect(first[1].method).toBe("POST");
    expect(first[1].body).toBe('{"a":1}');
    expect(second[1].method).toBe("PUT");
  });

  it("shows the server's message when it is a plain sentence", async () => {
    respond(400, { detail: "Current password is wrong" });
    await expect(api("/x")).rejects.toThrow("Current password is wrong");
  });

  it("turns FastAPI validation errors into one readable sentence", async () => {
    respond(422, { detail: [
      { loc: ["body", "price"], msg: "Input should be greater than 0" },
      { loc: ["body", "discount_price"], msg: "Value error, Discounted price must be lower" },
    ] });
    await expect(api("/x")).rejects.toThrow("price: Input should be greater than 0. discount price: Discounted price must be lower");
  });

  it("falls back to the status code when the error has no usable body", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("<html>oops</html>", { status: 502 }));
    await expect(api("/x")).rejects.toThrow("Request failed (502)");
  });

  it("a validation error without a field name still reads well", async () => {
    respond(422, { detail: [{ msg: "Field required" }] });
    await expect(api("/x")).rejects.toThrow("Field required");
  });
});

describe("uploadImage()", () => {
  const file = new File(["x"], "a.png", { type: "image/png" });

  it("returns the address of the stored picture", async () => {
    const f = respond(200, { url: "https://res.cloudinary.com/a.webp" });
    expect(await uploadImage(file, "products")).toBe("https://res.cloudinary.com/a.webp");
    const [url, init] = f.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/admin/upload?folder=products");
    expect(init.body).toBeInstanceOf(FormData);
  });

  it("reports the server's complaint", async () => {
    respond(413, { detail: "Image is too big. Maximum is 8 MB." });
    await expect(uploadImage(file, "products")).rejects.toThrow("Image is too big");
  });

  it("encodes the folder name", async () => {
    const f = respond(200, { url: "u" });
    await uploadImage(file, "a b/c");
    expect((f.mock.calls[0] as [string])[0]).toBe("/api/admin/upload?folder=a%20b%2Fc");
  });
});
