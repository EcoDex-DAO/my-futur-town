import { describe, expect, it } from "vitest";
import { ROUNDABOUT_EXAMPLE_KEY, defaultProfile, newRoundabout, readRoundabout, roundaboutKey, saveRoundabout, outgoing, sumPercent, movementOutgoing, movementStatus, captureEstimate, captureTotal, captureRateValid, calculateCaptureSizing, calculateCaptureModes, defaultParkingSizing, defaultParkingDesign } from "./roundabout";

describe("giratoire fictif", () => {
  it("propose des hypothèses sans inventer la surface d'une zone inconnue", () => {
    expect(defaultParkingSizing(null)).toEqual({ coefficient: "0.5", areaPerLevel: "", areaPerSpace: "25", levelHeight: "3", design: defaultParkingDesign() });
    expect(defaultParkingSizing(1000).areaPerLevel).toBe("800");
    expect(defaultParkingSizing(NaN).areaPerLevel).toBe("");
    expect(readRoundabout(JSON.stringify(newRoundabout())).parkingSizing).toBeUndefined();
  });
  it("réserve la rampe et les accès et distingue les places adaptées sans modifier les anciens calculs", () => {
    const model = newRoundabout();
    model.branches.forEach((b) => { b.volume = "100"; b.capture = { rate: "10", source: "hypothèse" }; });
    const design = defaultParkingDesign();
    model.parkingSizing = { coefficient: "0.5", areaPerLevel: "250", areaPerSpace: "25", levelHeight: "3", design };
    expect(calculateCaptureSizing(model)).toEqual({ spaces: 15, ordinary: 14, pmr: 1, levels: 4, height: 12, rampLength: 20, rampArea: 70, error: null });
    design.pmrPercent = "";
    expect(calculateCaptureSizing(model).levels).toBeNull();
    design.pmrPercent = "2";
    design.rampSlope = "0";
    expect(calculateCaptureSizing(model).error).not.toBeNull();
    design.rampSlope = "15";
    design.accessArea = "180";
    expect(calculateCaptureSizing(model).error).toContain("rampe et les accès");
    design.accessArea = "250";
    expect(calculateCaptureSizing(model).error).toContain("surface d’accès");
    design.accessArea = "50";
    design.pmrArea = "20";
    expect(calculateCaptureSizing(model).error).not.toBeNull();
    design.pmrArea = "33";
    model.parkingSizing.coefficient = "0.1";
    expect(calculateCaptureSizing(model).levels).toBe(1);
    model.parkingSizing.coefficient = "0";
    expect(calculateCaptureSizing(model).height).toBe(0);
    expect(readRoundabout(JSON.stringify(model)).parkingSizing?.design).toEqual(model.parkingSizing.design);
    const old = { ...model.parkingSizing, design: undefined };
    model.parkingSizing = old;
    expect(readRoundabout(JSON.stringify(model)).parkingSizing?.design).toBeUndefined();
  });
  it("répartit les personnes estimées sans inventer les parts inconnues", () => {
    const model = newRoundabout();
    model.branches.forEach((b) => { b.volume = "100"; b.capture = { rate: "10", source: "hypothèse" }; });
    model.captureModes = { peoplePerCar: "1.5", bus: "40", bike: "20", walking: "" };
    expect(calculateCaptureModes(model)).toEqual({ people: 45, bus: 18, bike: 9, walking: null, remaining: null, error: null });
    model.captureModes.walking = "10";
    expect(calculateCaptureModes(model).remaining).toBe(13.5);
    expect(readRoundabout(JSON.stringify(model)).captureModes).toEqual(model.captureModes);
    model.captureModes.walking = "50";
    expect(calculateCaptureModes(model).error).not.toBeNull();
    expect(() => readRoundabout(JSON.stringify({ ...model, captureModes: { bus: "40" } }))).toThrow();
  });
  it("dimensionne le parking avec des hypothèses explicites et arrondit les niveaux", () => {
    const model = newRoundabout();
    model.branches.forEach((b) => { b.volume = "100"; b.capture = { rate: "10", source: "hypothèse" }; });
    expect(calculateCaptureSizing(model).spaces).toBeNull();
    model.parkingSizing = { coefficient: "0.5", areaPerLevel: "100", areaPerSpace: "25", levelHeight: "3" };
    expect(calculateCaptureSizing(model)).toEqual({ spaces: 15, levels: 4, height: 12, error: null });
    expect(readRoundabout(JSON.stringify(model)).parkingSizing).toEqual(model.parkingSizing);
    model.parkingSizing.coefficient = "0";
    expect(calculateCaptureSizing(model)).toEqual({ spaces: 0, levels: 0, height: 0, error: null });
    model.parkingSizing.coefficient = "-1";
    expect(calculateCaptureSizing(model).error).not.toBeNull();
    model.parkingSizing.coefficient = "1";
    model.parkingSizing.areaPerLevel = "1";
    expect(calculateCaptureSizing(model).error).not.toBeNull();
    model.branches[0].capture = undefined;
    model.parkingSizing.areaPerLevel = "100";
    expect(calculateCaptureSizing(model).spaces).toBeNull();
    expect(() => readRoundabout(JSON.stringify({ ...model, parkingSizing: { coefficient: 2 } }))).toThrow();
  });
  it("estime la captation par branche et conserve les inconnues", () => {
    const model = newRoundabout();
    const [a, b, c] = model.branches;
    a.volume = "1000"; a.capture = { rate: "5", source: "hypothèse" };
    b.volume = "0"; b.capture = { rate: "0", source: "" };
    c.volume = "100";
    expect(captureEstimate(a)).toBe(50);
    expect(captureEstimate(b)).toBe(0);
    expect(captureTotal(model)).toBeNull();
    c.capture = { rate: "12.5", source: "test" };
    expect(captureTotal(model)).toBe(62.5);
    c.capture.rate = "101";
    expect(captureRateValid(c.capture.rate)).toBe(false);
    expect(captureTotal(model)).toBeNull();
    expect(captureRateValid("-1")).toBe(false);
    expect(captureRateValid("0")).toBe(true);
    const restored = readRoundabout(JSON.stringify(model));
    expect(restored.branches[0].capture).toEqual({ rate: "5", source: "hypothèse" });
    expect(() => readRoundabout(JSON.stringify({ ...model, branches: [{ ...a, capture: { rate: 5 } }, b, c] }))).toThrow();
    expect(readRoundabout(JSON.stringify(newRoundabout())).branches[0].capture).toBeUndefined();
  });
  it("sépare les mouvements des anciennes destinations et conserve les soldes inconnus", () => {
    const model = newRoundabout();
    const [a, b, c] = model.branches;
    a.volume = "100"; b.volume = "200"; c.volume = "0";
    a.destinations = { [b.id]: "99" };
    a.movements = { [b.id]: "33.3", [c.id]: "66.7" };
    b.movements = { [a.id]: "40", [c.id]: "60" };
    expect(movementOutgoing(model, b.id)).toBeCloseTo(33.3);
    expect(movementOutgoing(model, c.id)).toBeCloseTo(186.7);
    b.movements[c.id] = "";
    expect(movementOutgoing(model, c.id)).toBeNull();
    expect(movementStatus(b, model.branches)).toBe("valid");
    b.movements[c.id] = "61";
    expect(movementStatus(b, model.branches)).toBe("invalid");
    expect(movementOutgoing(model, c.id)).toBeNull();
    const restored = readRoundabout(JSON.stringify(model));
    expect(restored.branches[0].destinations[b.id]).toBe("99");
    expect(restored.branches[0].movements?.[b.id]).toBe("33.3");
  });
  it("reprend les anciens profils et enregistre indépendamment un profil de mouvement partiel", () => {
    const old = newRoundabout();
    const [a, b] = old.branches;
    a.users.travail = "42";
    a.destinations[b.id] = "17";
    a.profiles.travail.lundi[0] = "9";
    const legacy = JSON.stringify(old);
    const restored = readRoundabout(legacy);
    restored.branches[0].movementProfiles = { [b.id]: { shares: ["1", ...Array(11).fill("")], source: "hypothèse" } };
    const saved = readRoundabout(JSON.stringify(restored));
    expect(saved.branches[0].users.travail).toBe("42");
    expect(saved.branches[0].destinations[b.id]).toBe("17");
    expect(saved.branches[0].profiles.travail.lundi[0]).toBe("9");
    expect(saved.branches[0].movementProfiles?.[b.id].shares[1]).toBe("");
    expect(sumPercent(saved.branches[0].movementProfiles![b.id].shares)).toBe("unknown");
    expect(() => readRoundabout(JSON.stringify({ ...saved, branches: [{ ...saved.branches[0], movementProfiles: { [b.id]: { shares: ["1"], source: "hypothèse" } } }, ...saved.branches.slice(1)] }))).toThrow();
  });
  it("propose des profils exploratoires par tranche de deux heures totalisant 100 %", () => {
    for (const day of ["lundi", "samedi", "dimanche"] as const) {
      const p = defaultProfile(day);
      expect(p).toHaveLength(12);
      expect(p.reduce((a, b) => a + Number(b), 0)).toBeCloseTo(100);
    }
  });
  it("garde les profils de chaque jour, branche et usager indépendants", () => {
    const model = newRoundabout();
    model.branches[0].profiles.travail.lundi[0] = "99";
    expect(model.branches[0].profiles.travail.mardi[0]).not.toBe("99");
    expect(model.branches[0].profiles.transit.lundi[0]).not.toBe("99");
    expect(model.branches[1].profiles.travail.lundi[0]).not.toBe("99");
  });
  it("garde les parts incomplètes inconnues, refuse les parts invalides", () => {
    expect(sumPercent(["50", ""])).toBe("unknown");
    expect(sumPercent(["50", "49"])).toBe("invalid");
    expect(sumPercent(["50", "50"])).toBe("valid");
    expect(sumPercent(["-1", "101"])).toBe("invalid");
  });
  it("calcule les sorties sans compter deux fois ni supposer un croisement usager-destination", () => {
    const model = newRoundabout();
    const [a, b, c] = model.branches;
    model.initialOccupancy = "50";
    a.volume = "100"; b.volume = "200"; c.volume = "0";
    a.destinations = { [b.id]: "30", [c.id]: "20", parking: "50", unknown: "0" };
    b.destinations = { [a.id]: "50", [c.id]: "20", parking: "30", unknown: "0" };
    c.destinations = { [a.id]: "0", [b.id]: "0", parking: "100", unknown: "0" };
    expect(outgoing(model, b.id)).toBe(30); // Direct movement only; parking departures are not included.
    expect(outgoing(model, a.id)).toBe(100);
    b.destinations = { [a.id]: "50", [c.id]: "20", parking: "20", unknown: "10" };
    expect(outgoing(model, a.id)).toBeNull();
    b.destinations.unknown = "";
    expect(outgoing(model, a.id)).toBeNull();
  });
  it("conserve les autres clés et refuse les conflits", () => {
    const values = new Map([["projet", "ancien"]]);
    const storage: Storage = { get length() { return values.size; }, getItem: (key) => values.get(key) ?? null, setItem: (key, value) => { values.set(key, value); }, removeItem: (key) => { values.delete(key); }, clear: () => values.clear(), key: (index) => [...values.keys()][index] ?? null };
    const model = newRoundabout();
    const raw = saveRoundabout(storage, "roundabout:p", null, model);
    expect(readRoundabout(raw)).toEqual(model);
    expect(values.get("projet")).toBe("ancien");
    expect(() => saveRoundabout(storage, "roundabout:p", null, model)).toThrow("Conflit");
    expect(values.get("roundabout:p")).toBe(raw);
    model.branches[0].id = "parking";
    expect(() => readRoundabout(JSON.stringify(model))).toThrow();
  });
  it("isole l’exemple de tous les identifiants de projet et remonte les erreurs de stockage", () => {
    expect(ROUNDABOUT_EXAMPLE_KEY).not.toBe(roundaboutKey(""));
    expect(ROUNDABOUT_EXAMPLE_KEY).not.toBe(roundaboutKey("example"));
    const storage: Storage = { length: 0, clear: () => {}, getItem: () => null, key: () => null, removeItem: () => {}, setItem: () => { throw Error("quota"); } };
    expect(() => saveRoundabout(storage, ROUNDABOUT_EXAMPLE_KEY, null, newRoundabout())).toThrow("quota");
    storage.getItem = () => { throw Error("lecture"); };
    expect(() => saveRoundabout(storage, ROUNDABOUT_EXAMPLE_KEY, null, newRoundabout())).toThrow("lecture");
    expect(() => readRoundabout("données incompatibles")).toThrow();
  });
});
