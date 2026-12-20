import type {AuthSettings} from "./auth-settings";
import {workspaceEnabled} from "./workspace-intake";
export function validStorageKey(key:string){
 if(/^sb_secret_[A-Za-z0-9_-]+$/.test(key))return true;
 try{const p=key.split(".");return p.length===3&&!!p[2]&&JSON.parse(Buffer.from(p[1],"base64url").toString("utf8")).role==="service_role"}catch{return false}
}
export function builderOptions(auth:AuthSettings,env:Record<string,string|undefined>=process.env){
 const enabled=workspaceEnabled(auth,env)&&env.BUILDER_MODE==="live";
 return {enabled,publish:enabled&&env.PUBLISH_MODE==="live",media:enabled&&env.MEDIA_MODE==="live"&&validStorageKey(env.SUPABASE_SERVICE_ROLE_KEY??"")};
}
