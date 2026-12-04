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


/** Grille indicative : une course existante couvre au plus un départ souhaité. */
export function compareBusSchedule(start: number, interval: number, existing: number[], passengers: number | null, freeSeats: number | null, reinforcementSeats: number | null, cycle: number | null) {
  if (![start, interval, ...existing].every(Number.isFinite) || interval < 1 || interval > 120 || [passengers, freeSeats, reinforcementSeats, cycle].some((v) => v !== null && (!Number.isFinite(v) || v < 0)) || reinforcementSeats === 0 || cycle === 0) return null;
  const end = start + 120;
  const available = existing.filter((time) => time >= start && time < end).sort((a, b) => a - b);
  const remaining = [...available];
  const missing: number[] = [];
  for (let time = start; time < end; time += interval) {
    const index = remaining.findIndex((value) => Math.abs(value - time) <= interval / 2);
    if (index < 0) missing.push(time); else remaining.splice(index, 1);
  }
  const capacityMissing = passengers === null || freeSeats === null || reinforcementSeats === null ? null : Math.max(0, Math.ceil((passengers - freeSeats) / reinforcementSeats));
  const count = capacityMissing === null ? null : Math.max(missing.length, capacityMissing);
  if (count !== null && (!Number.isSafeInteger(count) || count > 10000)) return null;
  const departures = count === null ? null : [...missing, ...Array.from({ length: count - missing.length }, (_, i) => start + (i + 0.5) * 120 / (count - missing.length))].sort((a, b) => a - b);
  const vehicles = departures === null || cycle === null ? null : departures.reduce((max, time) => Math.max(max, departures.filter((other) => other <= time && other > time - cycle).length), 0);
  const points = [start, ...available, end];
  return { missing, count, vehicles, maxGap: Math.max(...points.slice(1).map((value, i) => value - points[i])) };
}
