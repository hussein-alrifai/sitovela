import {z} from "zod";
import {authText} from "./auth";
import {plans} from "./catalog";
export const previewDraftLimit=3;
export const memberRoles=["business_admin","content_editor","employee","store_manager"] as const;
export const workspaceRoles=["owner",...memberRoles] as const;
export const planIds=["essential","professional","business"] as const;
export const roleSchema=z.enum(memberRoles);
export type MemberRole=z.infer<typeof roleSchema>;
const code=z.string().regex(/^[0-9a-f]{64}$/);
const email=z.email().max(254).transform(v=>v.toLowerCase());
export const workspaceRequestSchema=z.discriminatedUnion("operation",[
 z.object({operation:z.literal("create_workspace"),name:authText(120)}).strict(),
 z.object({operation:z.literal("create_website"),workspaceId:z.uuid(),requestId:z.uuid(),name:authText(120),defaultLocale:z.enum(["it","en"])}).strict(),
 z.object({operation:z.literal("invite_member"),workspaceId:z.uuid(),email,role:roleSchema}).strict(),
 z.object({operation:z.literal("accept_invitation"),code}).strict(),
 z.object({operation:z.literal("manage_member"),workspaceId:z.uuid(),userId:z.uuid(),role:z.enum([...memberRoles,"remove"])}).strict(),
 z.object({operation:z.literal("revoke_invitation"),workspaceId:z.uuid(),invitationId:z.uuid()}).strict()
]);
export type WorkspaceRequest=z.infer<typeof workspaceRequestSchema>;
const timestamp=z.string().refine(value=>Number.isFinite(Date.parse(value)));
export const workspaceRowSchema=z.object({id:z.uuid(),name:authText(120),created_at:timestamp}).strict();
export const websiteRowSchema=z.object({id:z.uuid(),workspace_id:z.uuid(),name:authText(120),default_locale:z.enum(["it","en"]),state:z.literal("draft"),created_at:timestamp}).strict();
const limits=z.object({pages:z.number().int().positive(),site_languages:z.number().int().positive(),storage_mb:z.number().int().positive(),team_members:z.number().int().positive(),booking:z.boolean(),commerce:z.boolean(),product_limit:z.number().int().nonnegative()}).strict();
export const accessWorkspaceSchema=workspaceRowSchema.extend({role:z.enum(workspaceRoles),plan_id:z.enum(planIds),limits,team_used:z.number().int().min(1).max(5),pending_count:z.number().int().min(0).max(4),can_create:z.boolean(),can_manage:z.boolean(),content_access:z.boolean(),booking_access:z.boolean(),commerce_access:z.boolean(),websites:websiteRowSchema.array().max(previewDraftLimit),members:z.object({user_id:z.uuid(),email:z.string().max(254),role:roleSchema}).strict().array().max(4),invitations:z.object({id:z.uuid(),email,role:roleSchema,expires_at:timestamp}).strict().array().max(4)});
export const accessSnapshotSchema=z.object({workspaces:accessWorkspaceSchema.array().max(11),aal2:z.boolean(),platform_role:z.enum(["super_admin","support"]).nullable(),platform_privileged:z.boolean()}).strict().superRefine((data,ctx)=>{
 const bad=(message:string)=>ctx.addIssue({code:"custom",message});
 if(data.platform_privileged!==Boolean(data.platform_role&&data.aal2))bad("platform assurance mismatch");
 if(new Set(data.workspaces.map(w=>w.id)).size!==data.workspaces.length||data.workspaces.filter(w=>w.role==="owner").length>1)bad("workspace mismatch");
 for(const w of data.workspaces){
  const plan=plans.find(p=>p.id===w.plan_id)!;
  if(w.limits.pages!==plan.pages||w.limits.site_languages!==plan.siteLanguages||w.limits.storage_mb!==plan.storageMb||w.limits.team_members!==plan.teamMembers||w.limits.booking!==plan.booking||w.limits.commerce!==plan.commerce||w.limits.product_limit!==plan.productLimit)bad("plan mismatch");
  if(w.can_manage!==(data.aal2&&w.role==="owner")||w.can_create!==(w.role==="owner"||(w.role==="business_admin"&&data.aal2))||w.content_access!==["owner","business_admin","content_editor"].includes(w.role)||w.booking_access!==(plan.booking&&["owner","business_admin","employee"].includes(w.role))||w.commerce_access!==(plan.commerce&&["owner","business_admin","store_manager"].includes(w.role)))bad("permission mismatch");
  if(w.websites.some(s=>s.workspace_id!==w.id)||(!w.content_access&&w.websites.length)||(!w.can_manage&&(w.members.length||w.invitations.length))||w.team_used+w.pending_count>w.limits.team_members)bad("scope mismatch");
 }
});
export type AccessWorkspace=z.infer<typeof accessWorkspaceSchema>;
export type WorkspaceSnapshot={kind:"disabled"|"unavailable"}|({kind:"ready"}&z.infer<typeof accessSnapshotSchema>);
export const workspaceResults=["workspace_created","website_created","invitation_created","invitation_accepted","member_updated","invitation_revoked","invalid","forbidden","not_authenticated","unavailable","disabled","limit"] as const;
export type WorkspaceResult=typeof workspaceResults[number];
