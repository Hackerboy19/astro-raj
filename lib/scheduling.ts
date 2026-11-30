/**
 * Booking rules derived from the published FAQ:
 *  - Normal consultations are scheduled within 7–15 days (regular calendar queue).
 *  - Urgent consultations are conducted within 24 hours.
 *  - Consultation timings: Monday–Sunday, 9:00 AM – 8:00 PM IST.
 * Slots are expressed in IST; the UI also shows the visitor's local time.
 */
export const IST = "Asia/Kolkata";
export const SLOT_TIMES = Array.from({ length: 22 }, (_, i) => {
  const mins = 9 * 60 + i * 30; // 09:00 … 19:30 (last session ends by 20:00)
  return `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
});

/** Today's date in IST as YYYY-MM-DD. */
export function istToday(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: IST, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}
export function addDays(iso: string, n: number) {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
/** UTC instant of an IST wall-clock slot (IST has no DST: fixed +05:30). */
export const istSlotToDate = (date: string, time: string) => new Date(`${date}T${time}:00+05:30`);

export function allowedDates(urgency: "normal" | "urgent" | "offline", now = new Date()) {
  const today = istToday(now);
  if (urgency === "urgent") return [today, addDays(today, 1)];
  if (urgency === "offline") return Array.from({ length: 30 }, (_, i) => addDays(today, i + 2));
  return Array.from({ length: 9 }, (_, i) => addDays(today, 7 + i)); // day 7 … day 15
}

/** Slots on a date that are still bookable (urgent: ≥ 2h lead time and within 24h). */
export function openSlots(date: string, urgency: "normal" | "urgent" | "offline", taken: string[] = [], now = new Date()) {
  return SLOT_TIMES.filter((t) => {
    if (taken.includes(t)) return false;
    const at = istSlotToDate(date, t).getTime();
    if (at < now.getTime() + 2 * 3600_000) return false;
    if (urgency === "urgent" && at > now.getTime() + 24 * 3600_000) return false;
    return true;
  });
}

export function isSlotAllowed(date: string, time: string, urgency: "normal" | "urgent" | "offline", now = new Date()) {
  return allowedDates(urgency, now).includes(date) && openSlots(date, urgency, [], now).includes(time);
}

export const localTimeLabel = (date: string, time: string, tz: string) =>
  new Intl.DateTimeFormat("en-IN", { timeZone: tz, weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(istSlotToDate(date, time));
