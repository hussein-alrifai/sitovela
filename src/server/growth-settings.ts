import {publicTestActionsOpen} from "./preview-controls";
import type {AuthSettings} from "./auth-settings";
import {operationsEnabled} from "./operations-settings";
import {builderOptions,validStorageKey} from "./builder-settings";
export const growthEnabled=(auth:AuthSettings,env:Record<string,string|undefined>=process.env)=>operationsEnabled(auth,env)&&env.GROWTH_MODE==="live";
export const publicGrowthEnabled=(auth:AuthSettings,env:Record<string,string|undefined>=process.env)=>growthEnabled(auth,env)&&builderOptions(auth,env).publish;
export const checkoutEnabled=(auth:AuthSettings,env:Record<string,string|undefined>=process.env)=>publicTestActionsOpen(env)&&publicGrowthEnabled(auth,env)&&env.PUBLIC_CHECKOUT_MODE==="test"&&validStorageKey(env.SUPABASE_SERVICE_ROLE_KEY??"");
export const analyticsEnabled=(auth:AuthSettings,env:Record<string,string|undefined>=process.env)=>publicTestActionsOpen(env)&&publicGrowthEnabled(auth,env)&&env.ANALYTICS_MODE==="aggregate"&&validStorageKey(env.SUPABASE_SERVICE_ROLE_KEY??"");
export function connectSettings(env:Record<string,string|undefined>=process.env){const key=env.STRIPE_CONNECT_TEST_KEY??"";return env.CONNECT_MODE==="test"&&/^sk_test_[A-Za-z0-9_]+$/.test(key)&&validStorageKey(env.SUPABASE_SERVICE_ROLE_KEY??"")?{key}:null}
