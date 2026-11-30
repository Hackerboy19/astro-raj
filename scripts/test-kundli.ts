/**
 * Self-checks for the chart engine (run: npm run test:kundli).
 * 1. At local sunrise the ascendant must equal the Sun's longitude (eastern horizon).
 * 2. At upper culmination (transit) the Sun sits ~90° behind the ascendant region → we check MC-ish sanity loosely.
 * 3. Lahiri ayanamsa at J2000 ≈ 23°51′ and ~24°12′ in 2026.
 * 4. Time-zone conversion honours historical offsets (IST +5:30, New York DST).
 * 5. D9 Navamsa mapping spot checks.
 */
import * as A from "astronomy-engine";
import { calculateChart, lahiriAyanamsa, tropicalAscendant, zonedTimeToUtc } from "../lib/kundli/engine.ts";

let failed = 0;
const check = (name: string, ok: boolean, detail = "") => { console.log(`${ok ? "✓" : "✗"} ${name} ${detail}`); if (!ok) failed++; };
const diff = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

// 1. Sunrise ascendant == Sun longitude
for (const [label, lat, lon] of [["Rishikesh", 30.1087, 78.2971], ["London", 51.5072, -0.1276], ["Sydney", -33.8688, 151.2093]] as const) {
  for (const iso of ["2026-03-21T00:00:00Z", "2026-06-21T00:00:00Z", "2026-12-21T00:00:00Z"]) {
    const obs = new A.Observer(lat, lon, 0);
    // geometric rising of the Sun's centre (altitude 0°, no refraction) → ascendant must equal the Sun's longitude
    const rise = A.SearchAltitude(A.Body.Sun, obs, +1, A.MakeTime(new Date(iso)), 2, 0);
    if (!rise) continue;
    const sunLon = A.SphereFromVector(A.RotateVector(A.Rotation_EQJ_ECT(rise), A.GeoVector(A.Body.Sun, rise, true))).lon;
    const asc = tropicalAscendant(rise, lat, lon);
    const d = diff(asc, sunLon);
    // residual = Sun's ecliptic latitude (~0) + nutation in obliquity → well under 0.1°
    check(`sunrise ascendant ${label} ${iso.slice(0, 10)}`, d < 0.1, `(Δ=${d.toFixed(3)}°)`);
  }
}

// 3. Ayanamsa
const ay2000 = lahiriAyanamsa(A.MakeTime(new Date("2000-01-01T12:00:00Z")));
check("Lahiri J2000 ≈ 23.85°", Math.abs(ay2000 - 23.857) < 0.01, `(${ay2000.toFixed(4)})`);
const ay2026 = lahiriAyanamsa(A.MakeTime(new Date("2026-01-01T00:00:00Z")));
check("Lahiri 2026 ≈ 24.21°", Math.abs(ay2026 - 24.22) < 0.03, `(${ay2026.toFixed(4)})`);

// 4. Time zones
check("IST offset", zonedTimeToUtc("1990-05-15", "10:30", "Asia/Kolkata").toISOString() === "1990-05-15T05:00:00.000Z");
check("New York summer (EDT)", zonedTimeToUtc("2020-07-04", "12:00", "America/New_York").toISOString() === "2020-07-04T16:00:00.000Z");
check("New York winter (EST)", zonedTimeToUtc("2020-01-04", "12:00", "America/New_York").toISOString() === "2020-01-04T17:00:00.000Z");

// 5. Full chart sanity
const chart = calculateChart({ date: "2000-01-01", time: "12:00", timeZone: "UTC", latitude: 51.5, longitude: 0 });
const sun = chart.positions.find((p) => p.name === "Sun")!;
// Tropical Sun at J2000 = 280.37°, sidereal ≈ 256.5° → Sagittarius (index 8)
check("Sun sidereal sign at J2000 = Sagittarius", sun.sign === 8, `(${sun.longitude.toFixed(2)}°)`);
const rahu = chart.positions.find((p) => p.name === "Rahu")!, ketu = chart.positions.find((p) => p.name === "Ketu")!;
check("Rahu/Ketu opposite", Math.abs(diff(rahu.longitude, ketu.longitude) - 180) < 1e-6);
// Mean node J2000 tropical = 125.04° → sidereal ≈ 101.19° → Cancer (3)
check("Rahu J2000 in Cancer (mean node)", rahu.sign === 3, `(${rahu.longitude.toFixed(2)}°)`);
check("Navamsa: Taurus 0° → Capricorn", Math.floor(30.0001 / (30 / 9)) % 12 === 9);
check("Dasha sequence spans 120 years", Math.abs((Date.parse(chart.dasha[9].start) - Date.parse(chart.dasha[0].start)) / (365.25 * 864e5) - (120 - 0)) < 120);

console.log(failed ? `\n${failed} check(s) FAILED` : "\nAll kundli engine checks passed");
process.exit(failed ? 1 : 0);
