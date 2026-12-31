import "server-only";
import {getAuthSettings} from "./auth-settings";
import {builderOptions} from "./builder-settings";
import {publicSiteClient} from "./builder-clients";
import {uid} from "../config/site-builder";
import {z} from "zod";
export const readableAddress=z.string().min(3).max(48).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).refine(a=>!uid.safeParse(a).success);
export async function resolvePublishedAddress(address:string){
 const auth=getAuthSettings();
 if(auth.mode!=="live"||!builderOptions(auth).publish||(!uid.safeParse(address).success&&!readableAddress.safeParse(address).success))return null;
 try{
  const r=await publicSiteClient(auth).rpc("sitovela_site_public_address",{a:address});
  const v=z.object({site:uid,locale:z.enum(["it","en"]),alias:readableAddress.nullable()}).safeParse(r.data);
  return r.error||!v.success?null:v.data;
 }catch{return null}
}
export async function resolvePublishedAlias(alias:string){
 if(!readableAddress.safeParse(alias).success)return null;
 return resolvePublishedAddress(alias);
}
