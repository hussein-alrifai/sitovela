import "server-only";
import {getAuthSettings} from "./auth-settings";
import {builderOptions} from "./builder-settings";
import {publicSiteClient} from "./builder-clients";
import {uid} from "../config/site-builder";
import {z} from "zod";

export async function resolvePublishedAlias(alias:string){
 const auth=getAuthSettings();
 if(auth.mode!=="live"||!builderOptions(auth).publish||uid.safeParse(alias).success||alias.length<3||alias.length>48||!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(alias))return null;
 try{
  const r=await publicSiteClient(auth).rpc("sitovela_site_alias_resolve",{a:alias});
  const v=z.object({site:uid,locale:z.enum(["it","en"])}).safeParse(r.data);
  return r.error||!v.success?null:v.data;
 }catch{return null}
}
