import type { Collection, NoheadRecord } from "@nohead/sdk"
import { Detail, useNavigation } from "@raycast/api"
import { useCachedPromise } from "@raycast/utils"
import { nohead, type Project } from "../lib/nohead"
import { expandable, namesOf, recordPreview } from "../lib/preview"
import { RecordActions } from "./record-actions"
import { RecordMetadata } from "./record-metadata"

/**
 * A record to read: shown at once from the list, then loaded afresh with
 * what its relation and asset fields point at, to name them.
 */
export function RecordPreview(props: {
  project: Project
  record: NoheadRecord
  collection?: Collection
  collections: Collection[]
  onChange: () => void
}) {
  const { pop } = useNavigation()
  const { project, collection, collections } = props
  const projectId = project.id
  const {
    data: record,
    isLoading,
    revalidate,
  } = useCachedPromise(
    async (projectId: string, id: string, expand: string[]) =>
      nohead(projectId).records.get(id, { rich_text: "markdown", expand }),
    [
      projectId,
      props.record.id,
      expandable(collection?.fields ?? [], collections),
    ],
    { initialData: props.record, keepPreviousData: true }
  )
  const { markdown, labels } = recordPreview(
    collection?.fields ?? [],
    record,
    namesOf(record, collections)
  )

  return (
    <Detail
      isLoading={isLoading}
      navigationTitle={
        collection ? `${project.name} / ${collection.name}` : project.name
      }
      markdown={markdown}
      metadata={<RecordMetadata record={record} labels={labels} />}
      actions={
        <RecordActions
          project={project}
          record={record}
          collection={collection}
          collections={collections}
          inPreview
          onChange={() => {
            revalidate()
            props.onChange()
          }}
          onDeleted={() => {
            pop()
            props.onChange()
          }}
        />
      }
    />
  )
}
