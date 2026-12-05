import { ValidationError, type Field } from "@nohead/sdk"
import { describe, expect, it } from "vitest"
import { describeField, explain, parseData, shorten } from "./tool-values"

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
