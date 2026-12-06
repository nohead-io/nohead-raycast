import { beforeEach, describe, expect, it, vi } from "vitest"
import createRecord from "./create-record"
import deleteRecord from "./delete-record"
import publishRecord from "./publish-record"
import unpublishRecord from "./unpublish-record"
import updateRecord from "./update-record"

const records = vi.hoisted(() => ({
  create: vi.fn(),
  update: vi.fn(),
  publish: vi.fn(),
  unpublish: vi.fn(),
  delete: vi.fn(),
  get: vi.fn(),
}))

vi.mock("@raycast/api", () => ({ Action: { Style: {} } }))
vi.mock("../lib/nohead", () => ({ nohead: () => ({ records }) }))
vi.mock("../lib/tools", () => ({
  projectAllowing: async () => undefined,
  collectionsOf: async () => {
    throw new Error("The collections didn't load")
  },
  recordSummary: () => ({}),
  recordToConfirm: async () => ({}),
}))

const record = { projectId: "prj_1", recordId: "rec_1" }

describe("a write tool whose collections don't load", () => {
  beforeEach(() => vi.clearAllMocks())

  it.each([
    [
      "create-record",
      () =>
        createRecord({
          projectId: "prj_1",
          collectionId: "col_1",
          data: '{"title":"Hello"}',
        }),
    ],
    ["update-record", () => updateRecord({ ...record, revision: 3, data: '{"title":"Hello"}' })],
    ["publish-record", () => publishRecord(record)],
    ["unpublish-record", () => unpublishRecord(record)],
    ["delete-record", () => deleteRecord(record)],
  ])("%s fails before changing anything", async (_, run) => {
    await expect(run()).rejects.toThrow()
    for (const write of Object.values(records)) expect(write).not.toHaveBeenCalled()
  })
})
