export type ConsumptionSummary = {
  electricity: number; // kWh
  water: number; // m3
  fuel: number; // liters
  gas: number; // m3
};

export function computeScore(c: ConsumptionSummary, employees = 25): {
  score: number;
  breakdown: { electricity: number; water: number; fuel: number; gas: number };
  grade: string;
  color: string;
} {
  // Normalize per employee monthly benchmarks (rough)
  const bench = { electricity: 300, water: 6, fuel: 40, gas: 25 };
  const per = {
    electricity: c.electricity / Math.max(employees, 1),
    water: c.water / Math.max(employees, 1),
    fuel: c.fuel / Math.max(employees, 1),
    gas: c.gas / Math.max(employees, 1),
  };
  function sub(v: number, b: number) {
    if (v === 0) return 70; // no data => neutral
    const ratio = v / b;
    // <=0.5 => 100, 1 => 60, 2 => 20, 3+ => 0
    const s = 100 - (ratio - 0.5) * 60;
    return Math.max(0, Math.min(100, Math.round(s)));
  }
  const breakdown = {
    electricity: sub(per.electricity, bench.electricity),
    water: sub(per.water, bench.water),
    fuel: sub(per.fuel, bench.fuel),
    gas: sub(per.gas, bench.gas),
  };
  const score = Math.round(
    breakdown.electricity * 0.35 +
      breakdown.water * 0.2 +
      breakdown.fuel * 0.3 +
      breakdown.gas * 0.15,
  );
  const grade =
    score >= 85 ? "Excellent" : score >= 70 ? "Good" : score >= 55 ? "Fair" : score >= 40 ? "Poor" : "Critical";
  const color =
    score >= 85 ? "text-emerald-500" : score >= 70 ? "text-green-500" : score >= 55 ? "text-yellow-500" : score >= 40 ? "text-orange-500" : "text-red-500";
  return { score, breakdown, grade, color };
}

export function estimateCarbonKg(c: ConsumptionSummary): number {
  // rough emission factors (kg CO2e)
  return c.electricity * 0.4 + c.water * 0.34 + c.fuel * 2.68 + c.gas * 1.9;
}
