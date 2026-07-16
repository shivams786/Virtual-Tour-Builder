import { afterEach, describe, expect, it, vi } from "vitest";
import { apiRequest, tokenStore } from "@/api/client";

describe("apiRequest", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    tokenStore.clear();
  });

  it("refreshes an expired access token and retries the protected request", async () => {
    tokenStore.set("expired-access", "usable-refresh");
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ detail: "token expired" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      }),
    ).mockResolvedValueOnce(
      new Response(JSON.stringify({ access: "fresh-access", refresh: "fresh-refresh" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    ).mockResolvedValueOnce(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const result = await apiRequest<{ ok: boolean }>("/auth/me/", { auth: true });

    expect(result.ok).toBe(true);
    expect(tokenStore.getAccess()).toBe("fresh-access");
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(fetchMock.mock.calls[2][1]?.headers).toEqual(expect.any(Headers));
  });
});
