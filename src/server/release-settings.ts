import type {AuthSettings} from "./auth-settings";
import {workspaceEnabled} from "./workspace-intake";
export function releaseEnabled(auth:AuthSettings,env:Record<string,string|undefined>=process.env){return workspaceEnabled(auth,env)&&env.RELEASE_MODE==="live"}
