import {createHash} from "node:crypto";
import {qaVersion} from "../config/qa";
// New deployment of the same commit is a new validation target, including environment-only redeploys.
export function qaBuild(env:Record<string,string|undefined>=process.env){
 const commit=env.VERCEL_GIT_COMMIT_SHA??"",deployment=env.VERCEL_DEPLOYMENT_ID??"";
 return /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(commit)&&/^dpl_[A-Za-z0-9]{8,100}$/.test(deployment)
  ?createHash("sha256").update(qaVersion+"|"+commit+"|"+deployment).digest("hex"):"local-0.60";
}
