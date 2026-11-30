/**
 * Astro Raj — automated Vedic chart calculation.
 *
 * Astronomy:  astronomy-engine (MIT; algorithms validated against NASA JPL Horizons, ~1 arc-minute)
 *             → apparent geocentric positions, true ecliptic of date.
 * Zodiac:     sidereal, Lahiri (Chitrapaksha) ayanamsa — J2000 value 23.8570° advanced by IAU general precession.
 * Nodes:      mean lunar node (Meeus, Astronomical Algorithms ch. 47); Ketu = Rahu + 180°.
 * Ascendant:  from apparent sidereal time, mean obliquity and geographic latitude (standard spherical astronomy).
 * Houses:     whole-sign (Parashari).  Divisional: D9 Navamsa.  Dasha: Vimshottari from Moon nakshatra.
 *
 * This is an AUTOMATED calculation. It is not an interpretation; Guruji reviews every chart personally.
 */
import * as A from "astronomy-engine";

export const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"] as const;
export const SIGNS_SA = ["Mesha", "Vrishabha", "Mithuna", "Karka", "Simha", "Kanya", "Tula", "Vrischika", "Dhanu", "Makara", "Kumbha", "Meena"] as const;
export const NAKSHATRAS = [
  "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya", "Ashlesha", "Magha", "Purva Phalguni",
  "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha", "Mula", "Purva Ashadha", "Uttara Ashadha",
  "Shravana", "Dhanishta", "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati",
] as const;
const DASHA_ORDER = ["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"] as const;
const DASHA_YEARS: Record<(typeof DASHA_ORDER)[number], number> = { Ketu: 7, Venus: 20, Sun: 6, Moon: 10, Mars: 7, Rahu: 18, Jupiter: 16, Saturn: 19, Mercury: 17 };

export type GrahaName = "Sun" | "Moon" | "Mars" | "Mercury" | "Jupiter" | "Venus" | "Saturn" | "Rahu" | "Ketu";
export const GRAHA_ABBR: Record<GrahaName | "Lagna", string> = { Lagna: "As", Sun: "Su", Moon: "Mo", Mars: "Ma", Mercury: "Me", Jupiter: "Ju", Venus: "Ve", Saturn: "Sa", Rahu: "Ra", Ketu: "Ke" };

export type Position = {
  name: GrahaName | "Lagna";
  longitude: number;          // sidereal 0–360
  sign: number;               // 0–11
  degreeInSign: number;
  nakshatra: number;          // 0–26
  pada: number;               // 1–4
  retrograde: boolean;
  house: number;              // 1–12, whole sign from Lagna
  navamsaSign: number;        // 0–11 (D9)
};

export type ChartInput = { date: string; time: string; timeZone: string; latitude: number; longitude: number };
export type ChartResult = {
  input: ChartInput;
  utc: string;
  ayanamsa: number;
  positions: Position[];
  lagnaSign: number;
  moonNakshatra: { index: number; name: string; pada: number; lord: string };
  dasha: { lord: string; start: string; end: string }[];
  currentDasha?: { lord: string; start: string; end: string };
};

const norm = (x: number) => ((x % 360) + 360) % 360;
const rad = Math.PI / 180;

/** Local wall-clock time in an IANA zone → UTC Date (handles historical DST/offsets via ICU tz data). */
export function zonedTimeToUtc(date: string, time: string, timeZone: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  const offsetAt = (ts: number) => {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" })
        .formatToParts(new Date(ts)).filter((p) => p.type !== "literal").map((p) => [p.type, Number(p.value)]),
    );
    return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second) - ts;
  };
  let ts = guess - offsetAt(guess);
  ts = guess - offsetAt(ts); // second pass settles DST boundaries
  return new Date(ts);
}

/** Julian centuries since J2000 (TT approximated by UT; ΔT effect on ayanamsa is negligible). */
const centuries = (t: A.AstroTime) => t.tt / 36525;

/** Lahiri (Chitrapaksha) ayanamsa in degrees. */
export function lahiriAyanamsa(t: A.AstroTime): number {
  const T = centuries(t);
  return 23.857 + (5028.796195 * T + 1.1054348 * T * T) / 3600;
}

/** Mean obliquity of the ecliptic (IAU 2006), degrees. */
function meanObliquity(t: A.AstroTime): number {
  const T = centuries(t);
  return (84381.406 - 46.836769 * T - 0.0001831 * T * T + 0.0020034 * T ** 3) / 3600;
}

/** Tropical (of date) geocentric apparent ecliptic longitude. */
function tropicalLongitude(body: A.Body, t: A.AstroTime): number {
  if (body === A.Body.Moon) return norm(A.EclipticGeoMoon(t).lon);
  const vec = A.GeoVector(body, t, true);
  return norm(A.SphereFromVector(A.RotateVector(A.Rotation_EQJ_ECT(t), vec)).lon);
}

/** Mean ascending node of the Moon (tropical), Meeus 47.7. */
function meanNode(t: A.AstroTime): number {
  const T = centuries(t);
  return norm(125.0445479 - 1934.1362891 * T + 0.0020754 * T * T + (T ** 3) / 467441 - (T ** 4) / 60616000);
}

/** Tropical ascendant from apparent sidereal time. */
export function tropicalAscendant(t: A.AstroTime, latitude: number, longitude: number): number {
  const ramc = norm(A.SiderealTime(t) * 15 + longitude) * rad;
  const eps = meanObliquity(t) * rad;
  const phi = latitude * rad;
  const asc = Math.atan2(Math.cos(ramc), -(Math.sin(ramc) * Math.cos(eps) + Math.tan(phi) * Math.sin(eps)));
  return norm(asc / rad);
}

const BODIES: [GrahaName, A.Body][] = [
  ["Sun", A.Body.Sun], ["Moon", A.Body.Moon], ["Mars", A.Body.Mars], ["Mercury", A.Body.Mercury],
  ["Jupiter", A.Body.Jupiter], ["Venus", A.Body.Venus], ["Saturn", A.Body.Saturn],
];

function describe(name: Position["name"], lon: number, lagnaSign: number, retrograde: boolean): Position {
  const sign = Math.floor(lon / 30);
  const nakSpan = 360 / 27;
  const nak = Math.floor(lon / nakSpan);
  return {
    name, longitude: lon, sign, degreeInSign: lon - sign * 30, nakshatra: nak,
    pada: Math.floor((lon - nak * nakSpan) / (nakSpan / 4)) + 1,
    retrograde, house: ((sign - lagnaSign + 12) % 12) + 1,
    navamsaSign: Math.floor(lon / (30 / 9)) % 12,
  };
}

export function calculateChart(input: ChartInput): ChartResult {
  const when = zonedTimeToUtc(input.date, input.time, input.timeZone);
  if (Number.isNaN(when.getTime())) throw new Error("Invalid birth date or time");
  const t = A.MakeTime(when);
  const tNext = A.MakeTime(new Date(when.getTime() + 86400000));
  const ayan = lahiriAyanamsa(t);
  const lagnaLon = norm(tropicalAscendant(t, input.latitude, input.longitude) - ayan);
  const lagnaSign = Math.floor(lagnaLon / 30);

  const positions: Position[] = [describe("Lagna", lagnaLon, lagnaSign, false)];
  for (const [name, body] of BODIES) {
    const lon = norm(tropicalLongitude(body, t) - ayan);
    let retro = false;
    if (name !== "Sun" && name !== "Moon") {
      const next = norm(tropicalLongitude(body, tNext) - lahiriAyanamsa(tNext));
      retro = ((next - lon + 540) % 360) - 180 < 0;
    }
    positions.push(describe(name, lon, lagnaSign, retro));
  }
  const rahu = norm(meanNode(t) - ayan);
  positions.push(describe("Rahu", rahu, lagnaSign, true));
  positions.push(describe("Ketu", norm(rahu + 180), lagnaSign, true));

  // Vimshottari Mahadasha sequence from the Moon's nakshatra
  const moon = positions.find((p) => p.name === "Moon")!;
  const nakSpan = 360 / 27;
  const lordIdx = moon.nakshatra % 9;
  const traversed = (moon.longitude - moon.nakshatra * nakSpan) / nakSpan;
  const yearMs = 365.25 * 86400000;
  const dasha: ChartResult["dasha"] = [];
  let cursor = when.getTime() - traversed * DASHA_YEARS[DASHA_ORDER[lordIdx]] * yearMs;
  for (let i = 0; i < 10; i++) {
    const lord = DASHA_ORDER[(lordIdx + i) % 9];
    const end = cursor + DASHA_YEARS[lord] * yearMs;
    dasha.push({ lord, start: new Date(cursor).toISOString(), end: new Date(end).toISOString() });
    cursor = end;
  }
  const now = Date.now();
  return {
    input, utc: when.toISOString(), ayanamsa: ayan, positions, lagnaSign,
    moonNakshatra: { index: moon.nakshatra, name: NAKSHATRAS[moon.nakshatra], pada: moon.pada, lord: DASHA_ORDER[lordIdx] },
    dasha, currentDasha: dasha.find((d) => Date.parse(d.start) <= now && now < Date.parse(d.end)),
  };
}

export const fmtDeg = (d: number) => {
  const deg = Math.floor(d);
  const min = Math.floor((d - deg) * 60);
  return `${deg}°${String(min).padStart(2, "0")}′`;
};
