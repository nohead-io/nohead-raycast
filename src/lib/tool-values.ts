import { ValidationError, type Field, type RecordData } from "@nohead/sdk"
import { liveFields } from "./fields"

/** How long a value runs in a list of records or a confirmation. */
const SHORT = 300

/**
 * A field as the AI needs it to read and write records: what its values
 * are and the rules they meet.
 */
export function describeField(field: Field) {
  const c = field.configuration as Record<string, unknown>
  const rules = Object.fromEntries(
    [
      "options",
      "format",
      "unique",
      "include_time",
      "target_collection_id",
      "accepted_types",
      "min",
      "max",
      "min_length",
      "max_length",
    ]
      .filter((key) => c[key] !== undefined && c[key] !== null)
      .map((key) => [key, c[key]])
  )
  return {
    key: field.key,
    name: field.name,
    type: field.type,
    multiple: field.multiple,
    required: field.required,
    description: (c.description as string | undefined) ?? undefined,
    ...rules,
  }
}

/** The fields of a collection still in use, described. */
export const describeFields = (fields: Field[]) =>
  liveFields(fields).map(describeField)

/** Record data written by the AI as a JSON object, keyed by field key. */
export function parseData(text: string | undefined): RecordData {
  if (text === undefined || text.trim() === "") return {}
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error("`data` must be a JSON object keyed by field key.")
  }
  if (typeof data !== "object" || data === null || Array.isArray(data))
    throw new Error("`data` must be a JSON object keyed by field key.")
  return data as RecordData
}

/** A value cut to a line or two, for a list or a confirmation. */
export function shorten(value: unknown, length = SHORT): string {
  const text =
    value === null || value === undefined
      ? "—"
      : typeof value === "string"
        ? value
        : Array.isArray(value) && value.every((v) => typeof v !== "object")
          ? value.join(", ")
          : JSON.stringify(value)
  return text.length > length ? `${text.slice(0, length - 1)}…` : text
}

/** A record's data with long values cut, as a list carries many. */
export function shortData(data: RecordData): Record<string, string> {
  return Object.fromEntries(
    Object.entries(data).map(([key, value]) => [key, shorten(value)])
  )
}

/**
 * An API error the AI can act on: a refused value names its field, so it
 * can correct it and try again.
 */
export function explain(error: unknown): Error {
  if (error instanceof ValidationError) {
    const fields = Object.entries(error.fieldErrors)
      .map(([key, message]) => `${key}: ${message}`)
      .join("; ")
    return new Error(fields ? `${error.message} (${fields})` : error.message)
  }
  return error instanceof Error ? error : new Error(String(error))
}
