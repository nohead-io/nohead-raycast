import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { accessToken, apiFetch, authorize } from "./auth"

interface Saved {
  accessToken: string
  refreshToken?: string
  expiresIn?: number
  updatedAt: Date
}

// Raycast's token store, in memory.
const oauth = vi.hoisted(() => ({
  saved: undefined as Saved | undefined,
  authorize: vi.fn(),
}))

vi.mock("@raycast/api", () => ({
  environment: { isDevelopment: false },
  Cache: class {
    private values = new Map<string, string>()
    get = (key: string) => this.values.get(key)
    set = (key: string, value: string) => void this.values.set(key, value)
    clear = () => this.values.clear()
  },
  OAuth: {
    clientIdMetadataDocument: "https://raycast.test/client.json",
    RedirectMethod: { ClientIdMetadataDocument: "cimd" },
    PKCEClient: class {
      getTokens = async () => oauth.saved
      setTokens = async (body: { access_token: string; refresh_token?: string; expires_in?: number }) => {
        oauth.saved = {
          accessToken: body.access_token,
          refreshToken: body.refresh_token,
          expiresIn: body.expires_in,
          updatedAt: new Date(),
        }
      }
      removeTokens = async () => {
        oauth.saved = undefined
      }
      authorizationRequest = async () => ({ redirectURI: "r", clientId: "c", codeVerifier: "v" })
      authorize = oauth.authorize
    },
  },
}))

const fetchMock = vi.fn()

function answer(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } })
}

// The tests' own clock.
const NOW = new Date("2026-06-01T12:00:00Z")
const fresh = () => ({ accessToken: "old", refreshToken: "refresh", expiresIn: 3600, updatedAt: NOW })
const expiring = () => ({
  accessToken: "old",
  refreshToken: "refresh",
  expiresIn: 3600,
  updatedAt: new Date(NOW.getTime() - 3600_000),
})

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] })
  vi.setSystemTime(NOW)
  oauth.saved = undefined
  fetchMock.mockReset()
  oauth.authorize.mockReset().mockResolvedValue({ authorizationCode: "code" })
  vi.stubGlobal("fetch", fetchMock)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe("accessToken", () => {
  it("returns a token that isn't expiring without a request", async () => {
    oauth.saved = fresh()
    await expect(accessToken()).resolves.toBe("old")
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("sends one refresh for two calls at once", async () => {
    oauth.saved = expiring()
    fetchMock.mockImplementation(async () =>
      answer(200, { access_token: "new", refresh_token: "r2", expires_in: 3600 })
    )
    await expect(Promise.all([accessToken(), accessToken()])).resolves.toEqual(["new", "new"])
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it.each([
    [
      "a refused grant",
      400,
      { error: "invalid_grant", error_description: "The provided authorization grant is invalid" },
      false,
      /open the command again to sign in/,
    ],
    ["a refused client", 401, { error: "invalid_client" }, false, "(401)"],
    ["a 400 without an OAuth error", 400, null, true, "(400)"],
    ["an outage", 503, null, true, "(503)"],
    ["a rate limit", 429, { error: "slow_down" }, true, "(429)"],
  ])("on %s, throws, keeping the tokens unless refused", async (_, status, body, kept, message) => {
    oauth.saved = expiring()
    fetchMock.mockResolvedValue(answer(status, body))
    await expect(accessToken()).rejects.toThrow(message)
    expect(oauth.saved !== undefined).toBe(kept)
  })
})

describe("authorize", () => {
  it.each([
    ["a refusal", 400, { error: "invalid_grant" }, true],
    ["an outage", 503, null, false],
  ])("after %s, opens the browser only if refused", async (_, status, body, browser) => {
    oauth.saved = expiring()
    fetchMock
      .mockResolvedValueOnce(answer(status, body))
      .mockResolvedValueOnce(answer(200, { access_token: "signed-in" }))
    const result = authorize()
    if (browser) await expect(result).resolves.toBe("signed-in")
    else await expect(result).rejects.toThrow()
    expect(oauth.authorize).toHaveBeenCalledTimes(browser ? 1 : 0)
  })
})

describe("apiFetch", () => {
  const request = (token: string) =>
    apiFetch("https://api.test/v1/me", { headers: { Authorization: `Bearer ${token}` } })

  it.each([
    ["a 401 for the saved token", 401, "old", false],
    ["a 401 for a token a refresh replaced", 401, "older", true],
    ["a 403", 403, "old", true],
    ["a success", 200, "old", true],
  ])("after %s, keeps the tokens only if they may still work", async (_, status, token, kept) => {
    oauth.saved = fresh()
    fetchMock.mockResolvedValue(answer(status, {}))
    await expect(request(token)).resolves.toHaveProperty("status", status)
    expect(oauth.saved !== undefined).toBe(kept)
  })
})
