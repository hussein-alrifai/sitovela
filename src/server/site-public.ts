import "server-only";
import {getAuthSettings} from "./auth-settings";
import {builderOptions} from "./builder-settings";
import {publicSiteClient} from "./builder-clients";
import {validPublishedDocument} from "./builder-intake";
import {resolvePublishedAlias} from "./site-alias";
import {uid} from "../config/site-builder";
export async function readPublishedSite(site:string){
 const settings=getAuthSettings();if(settings.mode!=="live"||!builderOptions(settings).publish||!uid.safeParse(site).success)return null;
 try{const r=await publicSiteClient(settings).rpc("sitovela_site_public",{p_site:site});return r.error?null:validPublishedDocument(r.data)}catch{return null}
}

// Resolve the public address without ever using it as a tenant or media ID.
export async function readPublishedAddress(address:string){
 const target=uid.safeParse(address).success?{site:address}:await resolvePublishedAlias(address);
 if(!target)return null;
 const doc=await readPublishedSite(target.site);
 return doc?{site:target.site,address,doc}:null;
}
