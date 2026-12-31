import {getAuthSettings,type AuthSettings} from "./auth-settings";
import {operationsEnabled} from "./operations-settings";
import {builderOptions,validStorageKey} from "./builder-settings";
import {publicTestActionsOpen} from "./preview-controls";
import {publicSiteClient} from "./builder-clients";
export function enquiryEnabled(auth:AuthSettings,env:Record<string,string|undefined>=process.env){return operationsEnabled(auth,env)&&builderOptions(auth,env).publish&&publicTestActionsOpen(env)&&env.PUBLIC_ENQUIRY_MODE==="test"&&validStorageKey(env.SUPABASE_SERVICE_ROLE_KEY??"")}
export async function publishedEnquiry(site:string){const auth=getAuthSettings();if(auth.mode!=="live"||!enquiryEnabled(auth))return false;try{const r=await publicSiteClient(auth).rpc("sitovela_enquiry_enabled",{s:site});return !r.error&&r.data===true}catch{return false}}
