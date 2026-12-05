// What the AI tools share: signing in, the projects they reach and what the
// sign-in and the person's role allow there, and records as they report them.
import type { Asset, Collection, NoheadRecord } from "@nohead/sdk"
import { assetUrl } from "./assets"
import { authorize, rememberRoles } from "./auth"
import { recordTitle } from "./fields"
import {
  listOrganizations,
  listProjects,
  nohead,
  type Organization,
  type Project,
} from "./nohead"

/** A tool may be the first use of Nohead: it signs in, as a command would. */
export const signIn = () => authorize()

/** The projects Raycast may use, keeping what the role allows in each. */
export async function reachable(): Promise<{
  projects: Project[]
  organizations: Organization[]
}> {
  await signIn()
  const [projects, organizations] = await Promise.all([
    listProjects(),
    listOrganizations(),
  ])
  rememberRoles(organizations)
  return { projects, organizations }
}

/** Every collection of a project. */
export async function collectionsOf(projectId: string): Promise<Collection[]> {
  const all: Collection[] = []
  for await (const collection of nohead(projectId).collections.list())
    all.push(collection)
  return all
}

/** A record as the tools report it: what it is, where, and its link. */
export function recordSummary(
  record: NoheadRecord,
  collection: Collection | undefined
) {
  return {
    id: record.id,
    title: recordTitle(collection?.fields, record),
    collection: collection?.name,
    collection_id: record.collection_id,
    published: Boolean(record.published_at),
    updated_at: record.updated_at,
    editor_url: record.editor_url,
  }
}

/** An asset as the tools report it: an asset field takes its `id`. */
export function assetSummary(asset: Asset) {
  return {
    id: asset.id,
    filename: asset.filename,
    alt: asset.alt,
    content_type: asset.content_type,
    url: assetUrl(asset),
    width: asset.width,
    height: asset.height,
  }
}
