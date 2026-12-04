import { calculateCaptureModes, captureEstimate, sumPercent, type Roundabout } from "./roundabout";

/** Moyenne horaire par tranche de deux heures, sous hypothèse de captation uniforme par flux et heure. */
export function capturedBusDemandByPeriod(model: Roundabout): number[] | null {
  const modes = calculateCaptureModes(model);
  if (modes.error || modes.bus === null || !model.captureModes) return null;
  const peoplePerCar = Number(model.captureModes.peoplePerCar);
  const busFraction = Number(model.captureModes.bus) / 100;
  const periods = Array<number>(12).fill(0);
  for (const branch of model.branches) {
    const captured = captureEstimate(branch);
    if (captured === null) return null;
    if (captured === 0) continue;
    const targets = model.branches.filter((item) => item.id !== branch.id);
    const movements = targets.map((target) => branch.movements?.[target.id] ?? "");
    if (sumPercent(movements) !== "valid") return null;
    for (const target of targets) {
      const share = Number(branch.movements![target.id]);
      if (share === 0) continue;
      const profile = branch.movementProfiles?.[target.id];
      if (!profile || profile.shares.length !== 12 || sumPercent(profile.shares) !== "valid") return null;
      profile.shares.forEach((value, index) => {
        periods[index] += captured * share / 100 * Number(value) / 100 * peoplePerCar * busFraction / 2;
      });
    }
  }
  return periods.every(Number.isFinite) ? periods : null;
}

export type BusCapacityInputs = {
  parkingPassengersPerHour: number | null;
  additionalFraction: number | null;
  baselinePassengersPerHour: number | null;
  existingDeparturesPerHour: number | null;
  usefulCapacity: number | null;
  cycleMinutes: number | null;
};

/** Un seul sens, tronçon et créneau : estimation, sans affectation individuelle de véhicules. */
export function estimateBusReinforcement(input: BusCapacityInputs): { departures: number | null; vehicles: number | null; error: string | null } {
  const values = Object.values(input);
  if (values.some((value) => value !== null && (!Number.isFinite(value) || value < 0)) ||
      (input.additionalFraction !== null && input.additionalFraction > 1) ||
      (input.existingDeparturesPerHour !== null && !Number.isSafeInteger(input.existingDeparturesPerHour)) ||
      input.usefulCapacity === 0 || input.cycleMinutes === 0) return { departures: null, vehicles: null, error: "Vérifiez les hypothèses : valeurs positives, part comprise entre 0 et 100 %, départs entiers et capacité et durée strictement positives." };
  if (values.some((value) => value === null)) return { departures: null, vehicles: null, error: null };
  const demand = input.baselinePassengersPerHour! + input.parkingPassengersPerHour! * input.additionalFraction!;
  const deficit = Math.max(0, demand - input.existingDeparturesPerHour! * input.usefulCapacity!);
  const departures = Math.ceil(deficit / input.usefulCapacity!);
  const vehicles = Math.ceil(departures * input.cycleMinutes! / 60);
  if (!Number.isFinite(demand) || !Number.isSafeInteger(departures) || !Number.isSafeInteger(vehicles)) return { departures: null, vehicles: null, error: "Le résultat dépasse les limites du calcul." };
  return { departures, vehicles, error: null };
}
