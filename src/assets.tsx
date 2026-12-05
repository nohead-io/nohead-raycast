import { withAccessToken } from "@raycast/utils"
import { Assets } from "./components/assets"
import { ProjectsOr } from "./components/projects"
import { authorize } from "./lib/auth"

/** A project's assets: the only one's, or the one you pick. */
function SearchAssets() {
  return (
    <ProjectsOr actionTitle="Show Assets">
      {(project, root) => <Assets project={project} root={root} />}
    </ProjectsOr>
  )
}

export default withAccessToken({ authorize })(SearchAssets)
