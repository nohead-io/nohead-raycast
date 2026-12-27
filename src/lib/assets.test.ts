import type { Asset } from "@nohead/sdk"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  accepts,
  assetMarkdown,
  assetSize,
  awaitsPreview,
  choosable,
  dimensions,
  formatBytes,
  formatLength,
  previewMarkdown,
  resizedUrl,
  resizeWidths,
  thumbnailUrl,
} from "./assets"

function asset(overrides: Partial<Asset>): Asset {
  return {
    id: "ast_1",
    object: "asset",
    project_id: "prj_1",
    filename: "harbour.jpg",
    alt: null,
    content_type: "image/jpeg",
    byte_size: 1000,
    width: 1000,
    height: 600,
    status: "ready",
    deleted_at: null,
    purge_after: null,
    image_url: null,
    preview_url: null,
    file_url: null,
    media_url: null,
    poster_url: null,
    ...overrides,
  } as Asset
}

const image = asset({
  image_url: "https://images.nohead.io/_/plain/x/harbour.jpg",
  alt: "The [old] harbour",
})
const pdf = asset({
  filename: "menu.pdf",
  content_type: "application/pdf",
  width: null,
  file_url: "https://files.nohead.io/x/menu.pdf",
})

const media = (content_type: string, overrides: Partial<Asset> = {}) =>
  asset({ filename: "saw", content_type, media_url: "https://media.nohead.io/x/saw", ...overrides })
const video = media("video/mp4", {
  poster_url: "https://images.nohead.io/plain/x/posters/saw",
  preview_url: "https://images.nohead.io/pr:preview/plain/x/posters/saw",
})

describe("assetMarkdown", () => {
  it.each([
    [image, "![The old harbour](https://images.nohead.io/_/plain/x/harbour.jpg)"],
    [pdf, "[menu.pdf](https://files.nohead.io/x/menu.pdf)"],
    [media("video/mp4", { alt: "Planing a board" }), "![Planing a board](https://media.nohead.io/x/saw)"],
    [media("video/x-m4v"), "![saw](https://media.nohead.io/x/saw)"],
    [media("video/quicktime"), "![saw](https://media.nohead.io/x/saw)"],
    [media("video/webm"), "![saw](https://media.nohead.io/x/saw)"],
    // Not ones that rich text shows.
    [media("video/3gpp"), "[saw](https://media.nohead.io/x/saw)"],
    [media("audio/mpeg"), "[saw](https://media.nohead.io/x/saw)"],
    [asset({}), null],
  ])("%#", (a, markdown) => {
    expect(assetMarkdown(a)).toBe(markdown)
  })
})

describe("previewMarkdown", () => {
  it("shows an image resized, never past its own width", () => {
    expect(previewMarkdown(image)).toMatch(/^!\[The old harbour\]\(https:\/\/images\.nohead\.io\/.*1000.*\)$/)
  })

  it.each([
    [
      asset({ ...pdf, preview_url: "https://images.nohead.io/_/p/menu.jpg" }),
      "![menu.pdf](https://images.nohead.io/_/p/menu.jpg)",
    ],
    [pdf, "# menu.pdf"],
    // A video's poster, never past its own width, once it has one.
    [
      asset({ ...video, width: 1920, height: 1080 }),
      "![saw](https://images.nohead.io/rs:fit:1600:0/plain/x/posters/saw@webp)",
    ],
    [video, "![saw](https://images.nohead.io/rs:fit:1000:0/plain/x/posters/saw@webp)"],
    [media("video/mp4"), "# saw"],
  ])("%#", (a, markdown) => {
    expect(previewMarkdown(a)).toBe(markdown)
  })
})

it("resizedUrl never asks for more than the image's width, and none for a file", () => {
  expect(resizedUrl(image, 400)).toContain("400")
  expect(resizedUrl(image, 1600)).toContain("1000")
  expect(resizedUrl(image, 1600)).not.toContain("1600")
  expect(resizedUrl(pdf, 400)).toBeNull()
})

it.each([
  ["all for a wide image", asset({ image_url: "x", width: 3000 }), [400, 800, 1200, 1600]],
  ["up to a narrow image's own width", image, [400, 800, 1000]],
  ["all when the width is unknown", asset({ image_url: "x", width: null }), [400, 800, 1200, 1600]],
  ["none for a file", pdf, []],
])("resizeWidths offers %s", (_, a, widths) => {
  expect(resizeWidths(a)).toEqual(widths)
})

it.each([
  ["a square of an image", image, "https://images.nohead.io/_/rs:fill:64:64/g:sm/plain/x/harbour.jpg@webp"],
  ["a square of a video's poster", video, "https://images.nohead.io/rs:fill:64:64/g:sm/plain/x/posters/saw@webp"],
  [
    "the preview of another file",
    asset({ ...pdf, preview_url: "https://images.nohead.io/_/p/menu.jpg" }),
    "https://images.nohead.io/_/p/menu.jpg",
  ],
  ["nothing without one", pdf, null],
])("thumbnailUrl is %s", (_, a, url) => {
  expect(thumbnailUrl(a)).toBe(url)
})

it.each([
  ["an image's", asset({ width: 3000, height: 2000 }), { width: 3000, height: 2000 }],
  ["a video's", media("video/mp4", { width: 1080, height: 1920 }), { width: 1080, height: 1920 }],
  ["none for a video as large as a poster gets", media("video/mp4", { width: 2000, height: 1125 }), null],
  ["none for a tall one", media("video/mp4", { width: 1125, height: 2000 }), null],
  ["none for a file", pdf, null],
])("dimensions are %s", (_, a, size) => {
  expect(dimensions(a)).toEqual(size)
})

describe("awaitsPreview", () => {
  afterEach(() => vi.useRealTimers())

  const uploaded_at = "2026-10-28T10:00:00Z"
  it.each<[string, Asset, boolean]>([
    ["a new video without its preview", media("video/mp4", { uploaded_at }), true],
    ["one that has it", asset({ ...video, uploaded_at }), false],
    ["one that never got it", media("video/mp4", { uploaded_at: "2026-10-28T09:59:00Z" }), false],
    ["one from a clock hours ahead", media("video/mp4", { uploaded_at: "2026-10-28T13:00:00Z" }), false],
    ["a video that isn't served", media("video/mp4", { uploaded_at, media_url: null }), false],
    ["other files", media("audio/mpeg", { uploaded_at }), false],
  ])("%s", (_, a, awaited) => {
    vi.useFakeTimers({ now: new Date("2026-10-28T10:00:30Z") })
    expect(awaitsPreview([image, a])).toBe(awaited)
  })
})

it.each([
  [512, "512 B"],
  [2048, "2.0 KB"],
  [15 * 1024 * 1024, "15 MB"],
])("formatBytes(%i) is %s", (bytes, text) => {
  expect(formatBytes(bytes)).toBe(text)
})

it.each([
  [82_300, "1:22"],
  [59_600, "1:00"],
  [3_723_000, "1:02:03"],
  [1, "0:01"],
])("formatLength(%i) is %s", (ms, text) => {
  expect(formatLength(ms)).toBe(text)
})

it.each([
  ["a video's length and size", asset({ ...video, byte_size: 9_542_042, duration_ms: 64_000 }), "1:04 · 9.1 MB"],
  ["a file's size", asset({ byte_size: 2048, duration_ms: null }), "2.0 KB"],
])("assetSize is %s", (_, a, text) => {
  expect(assetSize(a)).toBe(text)
})

describe("accepts", () => {
  it.each<[string[] | undefined, string, boolean]>([
    [undefined, "application/pdf", true],
    [[], "application/pdf", true],
    [["image/*"], "image/png", true],
    [["image/*"], "video/mp4", false],
    [["image/*"], "images/png", false],
    [["application/pdf"], "application/pdf", true],
    [["application/pdf"], "application/pdfx", false],
    [["image/png", "video/*"], "video/webm", true],
  ])("%j takes %s: %s", (types, contentType, expected) => {
    expect(accepts(types, contentType)).toBe(expected)
  })
})

describe("choosable", () => {
  it.each<[string, Partial<Asset>, string[] | undefined, boolean]>([
    ["an uploaded image, for any file", {}, undefined, true],
    ["an uploaded image, for images", {}, ["image/*"], true],
    ["an uploaded image, for PDFs", {}, ["application/pdf"], false],
    ["a pending upload", { status: "pending" }, ["image/*"], false],
    ["a failed upload", { status: "failed" }, undefined, false],
  ])("%s", (_, overrides, types, expected) => {
    expect(choosable(asset(overrides), types)).toBe(expected)
  })
})
