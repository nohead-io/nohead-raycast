import { expect, it, vi } from "vitest"
import { oneAtATime } from "./use-busy"

function setUp() {
  const busy: boolean[] = []
  return { busy, once: oneAtATime((value) => busy.push(value)) }
}

it("runs work once at a time, and again once it's done", async () => {
  const { busy, once } = setUp()
  let finish: (value: string) => void = () => {}
  const work = vi.fn(() => new Promise<string>((resolve) => (finish = resolve)))

  const running = once(work)
  await expect(once(work)).resolves.toBeUndefined()
  expect(work).toHaveBeenCalledTimes(1)
  expect(busy).toEqual([true])

  finish("saved")
  await expect(running).resolves.toBe("saved")
  expect(busy).toEqual([true, false])
  await expect(once(async () => "again")).resolves.toBe("again")
})

it("runs again after work that failed", async () => {
  const { busy, once } = setUp()
  await expect(once(() => Promise.reject(new Error("No connection")))).rejects.toThrow("No connection")
  expect(busy).toEqual([true, false])
  await expect(once(async () => "saved")).resolves.toBe("saved")
})

it("isn't busy for work with nothing to wait for", async () => {
  const { busy, once } = setUp()
  await expect(once(() => undefined)).resolves.toBeUndefined()
  expect(busy).toEqual([])
})
