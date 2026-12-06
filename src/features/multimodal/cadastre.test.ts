import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchCadastre } from "./cadastre";

const bounds = { west: 6.12, south: 45.89, east: 6.13, north: 45.90 };
const geometry = { type: "Polygon", coordinates: [[[6.12, 45.89], [6.13, 45.89], [6.13, 45.9], [6.12, 45.89]]] };
const parcel = (id: string) => ({ type: "Feature", geometry, properties: { idu: id } });
afterEach(() => vi.unstubAllGlobals());

describe("cadastre de la zone affichée", () => {
  it("charge toutes les pages et conserve les géométries entières", async () => {
    const first = Array.from({ length: 1000 }, (_, i) => parcel(`id-${i}`));
    const fetchMock = vi.fn().mockResolvedValueOnce({ ok: true, json: async () => ({ type: "FeatureCollection", features: first, numberMatched: 1001 }) }).mockResolvedValueOnce({ ok: true, json: async () => ({ type: "FeatureCollection", features: [parcel("last")], numberMatched: 1001 }) });
    vi.stubGlobal("fetch", fetchMock);
    const result = await fetchCadastre(bounds, new AbortController().signal);
    expect(result.features).toHaveLength(1001);
    expect(result.features[1000]).toEqual({ type: "Feature", geometry, properties: { id: "last" } });
    expect(new URL(fetchMock.mock.calls[1][0]).searchParams.get("_start")).toBe("1000");
  });
  it("refuse une réponse tronquée et signale les erreurs", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({ type: "FeatureCollection", features: [], numberMatched: 5001 }) }));
    await expect(fetchCadastre(bounds, new AbortController().signal)).rejects.toThrow("Zoomez davantage");
    await expect(fetchCadastre({ ...bounds, west: 7 }, new AbortController().signal)).rejects.toThrow("Zone invalide");
  });
});
