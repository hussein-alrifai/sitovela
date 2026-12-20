import "server-only";
import {getAuthSettings} from "./auth-settings";
import {builderOptions} from "./builder-settings";
import {publicSiteClient} from "./builder-clients";
import {validPublishedDocument} from "./builder-intake";
import {uid} from "../config/site-builder";
export async function readPublishedSite(site:string){
 const settings=getAuthSettings();if(settings.mode!=="live"||!builderOptions(settings).publish||!uid.safeParse(site).success)return null;
 try{const r=await publicSiteClient(settings).rpc("sitovela_site_public",{p_site:site});return r.error?null:validPublishedDocument(r.data)}catch{return null}
}
