// As the Nohead web app writes dates: a medium date, a short time, in the
// person's locale.
const moment = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
})

/** "Nov 9, 2026, 14:10": a timestamp, in the person's time. */
export function dateTime(iso: string): string {
  return moment.format(new Date(iso))
}
