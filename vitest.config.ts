import { defineConfig } from "vitest/config"

export default defineConfig({
  test: {
    // A test that asserts nothing fails.
    expect: { requireAssertions: true },
    // The tests' own time zone, behind UTC, where a date read as midnight
    // UTC would show the day before.
    env: { TZ: "America/New_York" },
  },
})
