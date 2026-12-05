import type { Collection, NoheadRecord } from "@nohead/sdk"
import {
  Action,
  ActionPanel,
  Clipboard,
  Icon,
  Keyboard,
  showHUD,
  showToast,
  Toast,
} from "@raycast/api"
import { showFailure } from "../lib/data"
import { recordTitle } from "../lib/fields"
import { nohead, web, type Project } from "../lib/nohead"
import { collectionUrl, newRecordUrl } from "../lib/urls"
import { RecordPreview } from "./record-preview"
import { SignOutAction } from "./sign-out-action"
import { shortcut } from "../lib/shortcuts"

export function RecordActions(props: {
  project: Project
  record: NoheadRecord
  collection?: Collection
  collections: Collection[]
  onChange: () => void
  /** In the list: whether its details panel shows, and how to toggle it. */
  showingDetail?: boolean
  onToggleDetail?: () => void
  /** In Show Record, where ↵ edits. */
  inPreview?: boolean
}) {
  const { record, project, collection } = props
  const projectId = project.id
  const title = recordTitle(collection?.fields, record)

  /**
   * The record's data as JSON, read again for it: a list's records hold
   * rich text as plain text, where JSON keeps it as Markdown.
   */
  async function copyJson() {
    const toast = await showToast({
      style: Toast.Style.Animated,
      title: "Copying JSON",
    })
    try {
      const { data } = await nohead(projectId).records.get(record.id, {
        rich_text: "markdown",
      })
      await Clipboard.copy(JSON.stringify(data, null, 2))
      await showHUD("Copied to Clipboard")
    } catch (error) {
      await toast.hide()
      await showFailure("Couldn’t copy JSON", error)
    }
  }

  // Editing happens in Nohead's editor: ↵ in Show Record, ⌘↵ in the list.
  const openInNohead = (
    <Action.OpenInBrowser
      title="Open in Nohead"
      icon={Icon.Pencil}
      url={record.editor_url}
    />
  )

  return (
    <ActionPanel title={title}>
      <ActionPanel.Section>
        {props.inPreview ? (
          openInNohead
        ) : (
          <>
            <Action.Push
              title="Show Record"
              icon={Icon.Eye}
              target={
                <RecordPreview
                  project={project}
                  record={record}
                  collection={collection}
                  collections={props.collections}
                  onChange={props.onChange}
                />
              }
            />
            {openInNohead}
            {props.onToggleDetail && (
              <Action
                title={props.showingDetail ? "Hide Details" : "Show Details"}
                icon={Icon.Sidebar}
                shortcut={shortcut("d")}
                onAction={props.onToggleDetail}
              />
            )}
          </>
        )}
      </ActionPanel.Section>
      <ActionPanel.Section>
        <Action.CopyToClipboard
          title="Copy ID"
          content={record.id}
          shortcut={shortcut(".")}
        />
        <Action
          title="Copy JSON"
          icon={Icon.CopyClipboard}
          shortcut={Keyboard.Shortcut.Common.Copy}
          onAction={() => void copyJson()}
        />
        <Action.CopyToClipboard
          title="Copy Link"
          content={record.editor_url}
          shortcut={shortcut(".", "shift")}
        />
      </ActionPanel.Section>
      {collection && (
        <CollectionActions projectId={projectId} collection={collection} />
      )}
      <ActionPanel.Section>
        <Action
          title="Refresh"
          icon={Icon.ArrowClockwise}
          shortcut={Keyboard.Shortcut.Common.Refresh}
          onAction={props.onChange}
        />
        <SignOutAction />
      </ActionPanel.Section>
    </ActionPanel>
  )
}

/** A collection's own actions: a new record, and opening it in Nohead. */
export function CollectionActions(props: {
  projectId: string
  collection: Collection
  /** Whether to offer opening it in Nohead, when nothing else does. */
  withOpen?: boolean
}) {
  const { collection, projectId, withOpen = true } = props
  const newRecord = newRecordUrl(web(), projectId, collection.id)
  return (
    <ActionPanel.Section title={collection.name}>
      <Action.OpenInBrowser
        title="Create Record in Nohead"
        icon={Icon.Plus}
        shortcut={Keyboard.Shortcut.Common.New}
        url={newRecord}
      />
      {withOpen && (
        <Action.OpenInBrowser
          title="Open Collection in Nohead"
          url={collectionUrl(web(), projectId, collection.id)}
        />
      )}
    </ActionPanel.Section>
  )
}
