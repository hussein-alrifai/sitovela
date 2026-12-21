import {getAuthSettings,type AuthSettings} from "./auth-settings";
import {adminEnabled} from "./admin-intake";
import {releaseEnabled} from "./release-settings";
import {builderOptions,validStorageKey} from "./builder-settings";
import {workspaceEnabled} from "./workspace-intake";
import {operationsEnabled,stripeSettings} from "./operations-settings";
import {growthEnabled,checkoutEnabled,analyticsEnabled,connectSettings} from "./growth-settings";
import {getIntakeSettings} from "./lead-settings";
import {registrationOpen,publicTestActionsOpen} from "./preview-controls";
import type {Diagnostics} from "../config/qa";
export function qaEnabled(auth:AuthSettings,env:Record<string,string|undefined>=process.env){return adminEnabled(auth,env)&&releaseEnabled(auth,env)}
export {qaBuild} from "./qa-build";
export function deploymentDiagnostics(env:Record<string,string|undefined>=process.env):Diagnostics{
 const auth=getAuthSettings(env),builder=builderOptions(auth,env),lead=getIntakeSettings(env),actions=publicTestActionsOpen(env);
 const rows:Diagnostics=[];
 function flag(id:string,name:string,ready:boolean){
  const v=env[name];rows.push({id,state:ready?"configured":!v||v==="demo"||v==="off"?"off":"incomplete"});
 }
 rows.push({id:"auth",state:auth.mode==="live"?"configured":auth.mode==="demo"?"off":"incomplete"});
 rows.push({id:"registration",state:registrationOpen(env)?"configured":env.REGISTRATION_MODE==="closed"?"paused":"incomplete"});
 rows.push({id:"public_actions",state:actions?"configured":env.PUBLIC_TEST_ACTIONS==="paused"?"paused":"incomplete"});
 flag("workspace","WORKSPACE_MODE",workspaceEnabled(auth,env));
 flag("admin","ADMIN_MODE",adminEnabled(auth,env));
 flag("builder","BUILDER_MODE",builder.enabled);
 flag("publish","PUBLISH_MODE",builder.publish);
 flag("media","MEDIA_MODE",builder.media);
 flag("operations","OPERATIONS_MODE",operationsEnabled(auth,env));
 flag("growth","GROWTH_MODE",growthEnabled(auth,env));
 flag("release","RELEASE_MODE",releaseEnabled(auth,env));
 rows.push({id:"leads",state:lead.mode==="live"&&validStorageKey(env.SUPABASE_SERVICE_ROLE_KEY??"")&&(auth.mode!=="live"||lead.origin===auth.origin)?"configured":lead.mode==="demo"?"off":"incomplete"});
 flag("billing","BILLING_MODE",operationsEnabled(auth,env)&&!!stripeSettings(env));
 flag("connect","CONNECT_MODE",growthEnabled(auth,env)&&!!connectSettings(env));
 const book=operationsEnabled(auth,env)&&builder.publish&&validStorageKey(env.SUPABASE_SERVICE_ROLE_KEY??"")&&env.PUBLIC_BOOKING_MODE==="test";
 flag("booking","PUBLIC_BOOKING_MODE",book&&actions);
 flag("checkout","PUBLIC_CHECKOUT_MODE",checkoutEnabled(auth,env));
 flag("analytics","ANALYTICS_MODE",analyticsEnabled(auth,env));
 if(!actions)for(const d of rows)if(["booking","checkout","analytics"].includes(d.id)&&d.state==="incomplete"&&(env.PUBLIC_TEST_ACTIONS==="paused"))d.state="paused";
 flag("domain","CUSTOM_DOMAIN_ROUTING",auth.mode==="live"&&builder.publish&&env.CUSTOM_DOMAIN_ROUTING==="live");
 rows.push({id:"email_delivery",state:auth.mode==="live"?"unknown":"off"},{id:"hosting_protection",state:"unknown"},{id:"legal_notice",state:env.LEGAL_TEST_NOTICE_REVIEWED==="true"&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(env.LEGAL_CONTACT_EMAIL??"")?"configured":env.LEGAL_TEST_NOTICE_REVIEWED==="true"?"incomplete":"off"});
 return rows;
}
