import type { Field } from "@nohead/sdk"
import { describe, expect, it } from "vitest"
import { describeField, shorten } from "./tool-values"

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
