import { expect, it } from "vitest"
import { dateTime } from "./format"

// The locale is the machine's, so these match what any locale writes: the
// day, the year and the hour, in the tests' time zone (New York).

it("dateTime writes a timestamp to the minute, in the person's time", () => {
  const text = dateTime("2026-11-09T19:10:14Z")
  expect(text).toMatch(/\b9\b/)
  expect(text).toMatch(/\b2026\b/)
  expect(text).toMatch(/\b(14|2):10\b/)
  expect(text).not.toMatch(/:14\b/)
})
