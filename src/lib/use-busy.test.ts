import { beforeEach, expect, it, vi } from "vitest"
import { useBusy } from "./use-busy"

// The hook outside a component: a ref and a state that record what's set.
const shown = vi.hoisted(() => ({ busy: [] as boolean[] }))
vi.mock("react", () => ({
  useRef: <T>(current: T) => ({ current }),
  useState: <T>(initial: T) => [initial, (value: boolean) => shown.busy.push(value)],
}))

beforeEach(() => (shown.busy = []))

it("runs work once at a time, and again once it's done", async () => {
  const [, run] = useBusy()
  let finish: (value: string) => void = () => {}
  const work = vi.fn(() => new Promise<string>((resolve) => (finish = resolve)))

  const running = run(work)
  await expect(run(work)).resolves.toBeUndefined()
  expect(work).toHaveBeenCalledTimes(1)
  expect(shown.busy).toEqual([true])

  finish("saved")
  await expect(running).resolves.toBe("saved")
  expect(shown.busy).toEqual([true, false])
  await expect(run(async () => "again")).resolves.toBe("again")
})

it("runs again after work that failed", async () => {
  const [, run] = useBusy()
  await expect(run(() => Promise.reject(new Error("No connection")))).rejects.toThrow("No connection")
  expect(shown.busy).toEqual([true, false])
  await expect(run(async () => "saved")).resolves.toBe("saved")
})

it("isn't busy for work with nothing to wait for", async () => {
  const [, run] = useBusy()
  await expect(run(() => undefined)).resolves.toBeUndefined()
  expect(shown.busy).toEqual([])
})
