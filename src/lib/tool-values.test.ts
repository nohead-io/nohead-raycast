import { ValidationError, type Field } from "@nohead/sdk"
import { describe, expect, it } from "vitest"
import {
  describeField,
  explain,
  nextSchedule,
  parseData,
  parseTime,
  shorten,
} from "./tool-values"

describe("parseData", () => {
  it.each<[string, string | undefined, object]>([
    [
      "an object",
      '{"title": "Hello", "tags": ["a"]}',
      { title: "Hello", tags: ["a"] },
    ],
    ["nothing, for no changes", undefined, {}],
    ["blank, for no changes", "  ", {}],
  ])("reads %s", (_, text, data) => {
    expect(parseData(text)).toEqual(data)
  })

  it.each([
    ["an array", "[1]"],
    ["null", "null"],
    ["a string", '"x"'],
    ["broken JSON", "{title:"],
  ])("refuses %s", (_, text) => {
    expect(() => parseData(text)).toThrow("JSON object keyed by field key")
  })
})

describe("shorten", () => {
  it.each<[string, unknown, number, string]>([
    ["no value", null, 20, "—"],
    ["a list of words", ["news", "timber"], 20, "news, timber"],
    ["an object", { a: 1 }, 20, '{"a":1}'],
    ["long text, cut", "abcdefghij", 5, "abcd…"],
  ])("%s", (_, value, length, text) => {
    expect(shorten(value, length)).toBe(text)
  })
})

describe("describeField", () => {
  it("gives the type's rules and leaves out the empty ones", () => {
    const field = {
      id: "fld_1",
      key: "status",
      name: "Status",
      type: "enum",
      multiple: false,
      required: true,
      position: 0,
      deleted_at: null,
      configuration: {
        options: ["draft", "done"],
        description: "Where it is.",
        min: null,
      },
    } as unknown as Field
    expect(describeField(field)).toEqual({
      key: "status",
      name: "Status",
      type: "enum",
      multiple: false,
      required: true,
      description: "Where it is.",
      options: ["draft", "done"],
    })
  })
})

describe("explain", () => {
  it("names each refused field, so the AI can correct it", () => {
    const error = new ValidationError(
      422,
      {
        error: {
          type: "validation_error",
          message: "Record validation failed",
          details: [
            { field: "title", code: "required", message: "can't be blank" },
          ],
        },
      },
      new Headers()
    )
    expect(explain(error).message).toContain("(title: can't be blank)")
  })
})

describe("parseTime", () => {
  // Read in the machine's time zone, as the person's.
  const nine = new Date(2026, 11, 8, 9, 0).toISOString()

  it.each<[string, string | undefined, string | null | undefined]>([
    ["a local time, in the person's time zone", "2026-12-08T09:00", nine],
    [
      "a time with an offset",
      "2026-12-08T09:00:00Z",
      "2026-12-08T09:00:00.000Z",
    ],
    ["none, to cancel it", "None", null],
    ["nothing, to keep it", undefined, undefined],
    ["blank, to keep it", " ", undefined],
  ])("%s", (_, text, expected) => {
    expect(parseTime(text, "publishAt")).toBe(expected)
  })

  it.each([
    ["words", "next Monday"],
    ["a date alone, which would be midnight in UTC", "2026-12-08"],
    ["a number JavaScript reads as a date", "12"],
  ])("refuses %s, naming the input", (_, text) => {
    expect(() => parseTime(text, "publishAt")).toThrow(/`publishAt`/)
  })
})

describe("nextSchedule", () => {
  const current = {
    publish_at: "2026-12-08T08:00:00.000Z",
    unpublish_at: "2026-12-20T17:00:00.000Z",
  }

  it.each([
    [
      "keeps the times not given",
      { unpublishAt: "2026-12-24T17:00:00Z" },
      { ...current, unpublish_at: "2026-12-24T17:00:00.000Z" },
    ],
    [
      "clears one given as none",
      { publishAt: "none" },
      { publish_at: null, unpublish_at: current.unpublish_at },
    ],
    [
      "clears both, to cancel it",
      { publishAt: "none", unpublishAt: "none" },
      { publish_at: null, unpublish_at: null },
    ],
  ])("%s", (_, times, expected) => {
    expect(nextSchedule(current, times)).toEqual(expected)
  })

  it("needs a time to change", () => {
    expect(() => nextSchedule(current, {})).toThrow(/`publishAt`/)
  })

  it("refuses a time to publish a published record", () => {
    expect(() =>
      nextSchedule(null, { publishAt: "2026-12-08T08:00:00Z" }, true)
    ).toThrow(/published already/)
  })

  it("unpublishes a published record, ignoring none for publishing", () => {
    expect(
      nextSchedule(
        null,
        { publishAt: "none", unpublishAt: "2026-12-20T17:00:00Z" },
        true
      )
    ).toEqual({ publish_at: null, unpublish_at: "2026-12-20T17:00:00.000Z" })
  })

  it("starts from no schedule", () => {
    expect(nextSchedule(null, { publishAt: "2026-12-08T08:00:00Z" })).toEqual({
      publish_at: "2026-12-08T08:00:00.000Z",
      unpublish_at: null,
    })
  })
})
