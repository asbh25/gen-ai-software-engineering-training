import { afterEach, expect, it, vi } from "vitest";
import { request } from "./http";
afterEach(() => vi.unstubAllGlobals());
it("sends JSON and reads API data", async () => {
  const fetch = vi.fn().mockResolvedValue({
    status: 201,
    ok: true,
    json: async () => ({ id: "a" }),
  });
  vi.stubGlobal("fetch", fetch);
  expect(await request("/tickets", "POST", { subject: "Help" })).toEqual({
    id: "a",
  });
  expect(fetch.mock.calls[0][1].headers).toEqual({
    "Content-Type": "application/json",
  });
});
it("uploads FormData without forcing a boundary header", async () => {
  const fetch = vi.fn().mockResolvedValue({
    status: 200,
    ok: true,
    json: async () => ({ total: 1 }),
  });
  vi.stubGlobal("fetch", fetch);
  const data = new FormData();
  await request("/tickets/import", "POST", data);
  expect(fetch.mock.calls[0][1]).toEqual({ method: "POST", body: data });
});
it("handles GET and bodyless DELETE", async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce({ status: 200, ok: true, json: async () => [] })
    .mockResolvedValueOnce({ status: 204 });
  vi.stubGlobal("fetch", fetch);
  expect(await request("/tickets")).toEqual([]);
  expect(await request("/tickets/a", "DELETE")).toBeUndefined();
});
it("reports field errors and plain errors", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce({
        status: 400,
        ok: false,
        json: async () => ({ error: "Invalid", fields: { email: "bad" } }),
      })
      .mockResolvedValueOnce({
        status: 500,
        ok: false,
        json: async () => ({ error: "Unavailable" }),
      }),
  );
  await expect(request("/tickets")).rejects.toThrow("Invalid · email: bad");
  await expect(request("/tickets")).rejects.toThrow("Unavailable");
});
it("propagates transport failures", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Offline")));
  await expect(request("/tickets")).rejects.toThrow("Offline");
});
