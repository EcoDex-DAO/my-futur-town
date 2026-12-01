import { describe, expect, it } from "vitest";
import { calculateTrafficMinutes, initialTrafficProfiles, TRAFFIC_DAYS } from "./traffic-profile";

describe("profil de trafic exploratoire", () => {
  it("conserve le volume sur les 1 440 minutes de chaque jour", () => {
    const profiles = initialTrafficProfiles();
    for (const day of TRAFFIC_DAYS) {
      const result = calculateTrafficMinutes(1234.5, profiles[day]);
      expect(result.status).toBe("valid");
      if (result.status !== "valid") throw Error();
      expect(result.minutes).toHaveLength(1440);
      expect(result.minutes.reduce((sum, value) => sum + value, 0)).toBeCloseTo(1234.5, 8);
    }
  });
  it("ne partage pas les tableaux entre jours ou initialisations", () => {
    const profiles = initialTrafficProfiles();
    profiles.lundi[0] = 10;
    expect(profiles.mardi[0]).toBe(4);
    expect(initialTrafficProfiles().lundi[0]).toBe(4);
  });
  it("distingue zéro, volume inconnu et données invalides", () => {
    const profile = initialTrafficProfiles().lundi;
    expect(calculateTrafficMinutes(null, profile)).toEqual({ status: "unknown" });
    const zero = calculateTrafficMinutes(0, profile);
    expect(zero.status).toBe("valid");
    if (zero.status === "valid") expect(zero.minutes.every((value) => value === 0)).toBe(true);
    expect(calculateTrafficMinutes(-1, profile)).toEqual({ status: "invalid", reason: "volume" });
    expect(calculateTrafficMinutes(100, [4, 22, 17, 20, 25, 11])).toEqual({ status: "invalid", reason: "profile" });
    expect(calculateTrafficMinutes(null, [NaN])).toEqual({ status: "invalid", reason: "profile" });
  });
});
