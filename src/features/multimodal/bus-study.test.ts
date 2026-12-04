import { describe, expect, it } from "vitest";
import { capturedBusDemandByPeriod, estimateBusReinforcement, compareBusSchedule } from "./bus-study";
import { newRoundabout } from "./roundabout";

describe("étude de desserte", () => {
  it("calcule la moyenne horaire par tranche sans inventer les profils manquants", () => {
    const model = newRoundabout();
    model.captureModes = { peoplePerCar: "2", bus: "50", bike: "", walking: "" };
    model.branches.forEach((branch) => { branch.volume = "100"; branch.capture = { rate: "10", source: "hypothèse" }; });
    for (const branch of model.branches) {
      const targets = model.branches.filter((target) => target.id !== branch.id);
      branch.movements = { [targets[0].id]: "100", [targets[1].id]: "0" };
      branch.movementProfiles = { [targets[0].id]: { source: "hypothèse", shares: ["40", "60", ...Array(10).fill("0")] } };
    }
    expect(capturedBusDemandByPeriod(model)?.slice(0, 3)).toEqual([6, 9, 0]);
    expect(capturedBusDemandByPeriod(model)!.reduce((sum, value) => sum + value * 2, 0)).toBe(30);
    model.branches[0].movementProfiles![model.branches[1].id].shares[0] = "";
    expect(capturedBusDemandByPeriod(model)).toBeNull();
    model.branches[0].capture!.rate = "0";
    expect(capturedBusDemandByPeriod(model)?.slice(0, 2)).toEqual([4, 6]);
    model.branches[1].movements![model.branches[0].id] = "50";
    expect(capturedBusDemandByPeriod(model)).toBeNull();
  });

  it("distingue renforts et véhicules, inconnus, zéro et données invalides", () => {
    const inputs = { parkingPassengersPerHour: 60, additionalFraction: 0.5, baselinePassengersPerHour: 100, existingDeparturesPerHour: 2, usefulCapacity: 50, cycleMinutes: 90 };
    expect(estimateBusReinforcement(inputs)).toEqual({ departures: 1, vehicles: 2, error: null });
    expect(estimateBusReinforcement({ ...inputs, parkingPassengersPerHour: null }).departures).toBeNull();
    expect(estimateBusReinforcement({ ...inputs, baselinePassengersPerHour: 0, parkingPassengersPerHour: 0 }).vehicles).toBe(0);
    expect(estimateBusReinforcement({ ...inputs, usefulCapacity: 0 }).error).not.toBeNull();
    expect(estimateBusReinforcement({ ...inputs, additionalFraction: 1.1 }).error).not.toBeNull();
    expect(estimateBusReinforcement({ ...inputs, existingDeparturesPerHour: 1.5 }).error).not.toBeNull();
    expect(estimateBusReinforcement({ ...inputs, cycleMinutes: -1 }).error).not.toBeNull();
    expect(estimateBusReinforcement({ ...inputs, additionalFraction: 0 }).departures).toBe(0);
  });
});

describe("comparaison de cadence", () => {
  it("sépare les lacunes de cadence, la capacité inconnue et les cycles", () => {
    expect(compareBusSchedule(0, 30, [0, 60], 100, null, 50, 90)).toMatchObject({ missing: [30, 90], count: null, vehicles: null, maxGap: 60 });
    expect(compareBusSchedule(0, 30, [0, 60], 100, 0, 50, 90)).toMatchObject({ missing: [30, 90], count: 2, vehicles: 2 });
    expect(compareBusSchedule(0, 30, [], 0, 0, 50, 30)).toMatchObject({ count: 4, vehicles: 1 });
    expect(compareBusSchedule(0, 0, [], 0, 0, 50, 30)).toBeNull();
  });
});
