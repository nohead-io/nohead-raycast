import { NotFoundError } from "@nohead/sdk"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { scheduleOf } from "./nohead"

// What the API answers, through the SDK itself.
const api = vi.hoisted(() => ({ fetch: vi.fn<typeof fetch>() }))

vi.mock("@raycast/api", () => ({ environment: { isDevelopment: false } }))
vi.mock("./auth", () => ({ accessToken: async () => "token", apiFetch: api.fetch }))

function answer(status: number, body: object) {
  api.fetch.mockResolvedValue(Response.json(body, { status }))
}

const notFound = (message: string, details: object[] = []) => ({
  error: { type: "not_found", message, details, request_id: "req_1" },
})

describe("scheduleOf", () => {
  beforeEach(() => vi.clearAllMocks())

  it("gives a record's schedule", async () => {
    const schedule = {
      object: "schedule",
      record_id: "rec_1",
      publish_at: "2026-12-20T09:00:00Z",
      unpublish_at: null,
      last_error: null,
    }
    answer(200, schedule)
    await expect(scheduleOf("prj_1", "rec_1")).resolves.toEqual(schedule)
  })

  it("gives null for a record with none", async () => {
    answer(404, notFound("The record has no schedule", [{ code: "not_scheduled", message: "No schedule" }]))
    await expect(scheduleOf("prj_1", "rec_1")).resolves.toBeNull()
  })

  // Nohead answers 404 for both; only the first means "not scheduled".
  it("fails for a record that isn't there", async () => {
    answer(404, notFound("Record not found"))
    await expect(scheduleOf("prj_1", "rec_gone")).rejects.toBeInstanceOf(NotFoundError)
  })
})
