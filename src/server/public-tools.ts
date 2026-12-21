import "server-only";
import {publicTestActionsOpen} from "./preview-controls";
import {getAuthSettings} from "./auth-settings";
import {operationsEnabled} from "./operations-settings";
import {builderOptions,validStorageKey} from "./builder-settings";
import {publicSiteClient} from "./builder-clients";
import {z} from "zod";
import {uid} from "@/config/site-builder";
const payload=z.object({booking:z.boolean(),catalog:z.boolean(),slots:z.array(z.object({id:uid,start_at:z.string(),end_at:z.string(),service:z.string(),staff:z.string()})).max(100),products:z.array(z.object({name:z.string(),description:z.string(),price_cents:z.number().int().min(0),available:z.boolean()})).max(100)}).strict();
export async function readPublicTools(site:string){
 const auth=getAuthSettings();if(auth.mode!=="live"||!operationsEnabled(auth)||!builderOptions(auth).publish||!uid.safeParse(site).success)return null;
 try{const r=await publicSiteClient(auth).rpc("sitovela_public_tools",{s:site});const v=payload.safeParse(r.data);if(r.error||!v.success)return null;return {...v.data,booking:v.data.booking&&publicTestActionsOpen()&&process.env.PUBLIC_BOOKING_MODE==="test"&&validStorageKey(process.env.SUPABASE_SERVICE_ROLE_KEY??"")}}catch{return null}
}
