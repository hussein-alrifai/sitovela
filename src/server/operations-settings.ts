import type {AuthSettings} from "./auth-settings";
import {builderOptions} from "./builder-settings";
import {validStorageKey} from "./builder-settings";
export function operationsEnabled(auth:AuthSettings,env:Record<string,string|undefined>=process.env){return builderOptions(auth,env).enabled&&env.OPERATIONS_MODE==="live"}
export function stripeSettings(env:Record<string,string|undefined>=process.env){
 const key=env.STRIPE_SECRET_KEY??"",hook=env.STRIPE_WEBHOOK_SECRET??"";
 if(env.BILLING_MODE!=="test"||!/^sk_test_[A-Za-z0-9_]+$/.test(key)||!/^whsec_[A-Za-z0-9_]+$/.test(hook)||!validStorageKey(env.SUPABASE_SERVICE_ROLE_KEY??""))return null;
 return {key,hook};
}
