import { useRef, useState } from "react"

/**
 * Runs a form's work once at a time: a second ⌘↵ while it runs does nothing,
 * rather than save or upload again. `busy` is for the form's loading bar.
 */
export function useBusy() {
  const running = useRef(false)
  const [busy, setBusy] = useState(false)

  /**
   * What the work gives, or undefined when it didn't run. Work that returns
   * nothing had nothing to wait for, and the form never shows as busy.
   */
  async function run<T>(work: () => Promise<T> | undefined): Promise<T | undefined> {
    if (running.current) return undefined
    const pending = work()
    if (!pending) return undefined
    running.current = true
    setBusy(true)
    try {
      return await pending
    } finally {
      running.current = false
      setBusy(false)
    }
  }

  return [busy, run] as const
}
