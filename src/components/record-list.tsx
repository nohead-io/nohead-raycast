import type { Collection, NoheadRecord } from "@nohead/sdk"
import { ActionPanel, Color, Icon, List } from "@raycast/api"
import { useCachedPromise } from "@raycast/utils"
import { useRef, useState } from "react"
import { recordTitle } from "../lib/fields"
import { nohead, type Project } from "../lib/nohead"
import { CollectionActions, RecordActions } from "./record-actions"
import { Failure } from "./problem"

const LIMIT = 50

/**
 * A project's records, a page at a time as the list scrolls: with no
 * words, one collection's latest; otherwise a search, of one collection
 * or all of them with searchable fields.
 */
export function useRecords(
  projectId: string,
  query: string,
  options: {
    collection?: { id: string }
    /** Whether to load them at all, as the project's screen only searches. */
    execute?: boolean
  } = {}
) {
  const abortable = useRef<AbortController>(null)
  const { collection, execute = true } = options
  return useCachedPromise(
    (projectId: string, q: string, collectionId: string) =>
      async ({ cursor }: { cursor?: string }) => {
        const client = nohead(projectId)
        const request = { signal: abortable.current?.signal }
        const params = { limit: LIMIT, cursor }
        const page = !collectionId
          ? await client.search(q, params, request)
          : q
            ? await client.records.search(collectionId, q, params, request)
            : await client.records.list(
                collectionId,
                { ...params, sort: "-updated_at" },
                request
              )
        return {
          data: page.data,
          hasMore: page.meta.has_more,
          cursor: page.meta.next_cursor ?? undefined,
        }
      },
    [projectId, query.trim(), collection?.id ?? ""],
    { execute, keepPreviousData: true, abortable }
  )
}

/** One collection's records, newest first, with a search of its own. */
export function CollectionRecords(props: {
  project: Project
  collection: Collection
}) {
  const { project, collection } = props
  const projectId = project.id
  const [query, setQuery] = useState("")
  const {
    data: records = [],
    isLoading,
    error,
    revalidate,
    pagination,
  } = useRecords(projectId, query, { collection: { id: collection.id } })

  return (
    <List
      navigationTitle={project.name}
      isLoading={isLoading}
      pagination={pagination}
      searchBarPlaceholder={`Search records in ${collection.name}`}
      onSearchTextChange={setQuery}
      throttle
    >
      {error ? (
        <Failure title="Couldn’t load records" error={error} />
      ) : (
        <List.EmptyView
          icon={Icon.MagnifyingGlass}
          title={query ? "No matching records" : "No records yet"}
          actions={
            <ActionPanel>
              <CollectionActions
                projectId={projectId}
                collection={collection}
              />
            </ActionPanel>
          }
        />
      )}
      {/* Titled, as the project's screen is, so the list starts where its
          did; and saying the order, which nothing else does. */}
      <List.Section title={query.trim() ? "Records" : "Recently Updated"}>
        {records.map((record) => (
          <RecordItem
            key={record.id}
            project={project}
            record={record}
            collection={collection}
            onChange={revalidate}
          />
        ))}
      </List.Section>
    </List>
  )
}

/** A record in a list, named by its collection where records are mixed. */
export function RecordItem(props: {
  project: Project
  record: NoheadRecord
  collection?: Collection
  onChange: () => void
  showCollection?: boolean
}) {
  const { record, collection } = props
  return (
    <List.Item
      icon={Icon.Document}
      title={recordTitle(collection?.fields, record)}
      subtitle={props.showCollection ? collection?.name : undefined}
      accessories={[
        record.published_at
          ? { tag: { value: "Published", color: Color.Green } }
          : { tag: { value: "Unpublished", color: Color.SecondaryText } },
        { date: new Date(record.updated_at), tooltip: "Updated" },
      ]}
      actions={
        <RecordActions
          project={props.project}
          record={record}
          collection={collection}
          onChange={props.onChange}
        />
      }
    />
  )
}
