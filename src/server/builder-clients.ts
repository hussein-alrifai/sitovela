import "server-only";
import {createClient} from "@supabase/supabase-js";
import type {LiveAuth} from "./auth-settings";
import {validStorageKey} from "./builder-settings";
const uncached:typeof fetch=(input,init)=>fetch(input,{...init,cache:"no-store",signal:init?.signal??AbortSignal.timeout(12000)});
export function publicSiteClient(settings:LiveAuth){return createClient(settings.url,settings.key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},global:{fetch:uncached}})}
export function storageServiceClient(settings:LiveAuth){
 const key=process.env.SUPABASE_SERVICE_ROLE_KEY??"";
 if(!validStorageKey(key))throw new Error("media unavailable");
 return createClient(settings.url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},global:{fetch:uncached}});
}
