import {z} from "zod";
import {planIds} from "./workspaces";
export const adminSections=["overview","customers","workspaces","websites","leads","audit"] as const;
export type AdminSection=typeof adminSections[number];
export const leadStatuses=["new","contacted","quoted","closed"] as const;
export const adminGateSchema=z.enum(["allowed","step_up","denied"]);
const id=z.uuid(),stamp=z.string().refine(v=>Number.isFinite(Date.parse(v))),count=z.number().int().nonnegative(),plan=z.enum(planIds),status=z.enum(leadStatuses),locale=z.enum(["it","en"]);
const reason=z.string().trim().min(5).max(160).regex(/^[^\x00-\x1f\x7f]+$/);
const query=z.string().trim().max(120).regex(/^[^\x00-\x1f\x7f]*$/);
export const adminRequestSchema=z.discriminatedUnion("operation",[
 z.object({operation:z.literal("read"),section:z.enum(adminSections),query,page:z.number().int().min(0).max(400),anchor:stamp.nullable()}).strict(),
 z.object({operation:z.literal("change_plan"),id,expected:plan,plan,reason}).strict(),
 z.object({operation:z.literal("change_lead"),id,expected:status,status,reason}).strict()
]);
export type AdminRequest=z.infer<typeof adminRequestSchema>;
const summary=z.object({customers:count,verified_customers:count,workspaces:count,websites:count,leads:count.nullable(),essential:count,professional:count,business:count}).strict();
const customer=z.object({id,email:z.string().max(254),verified:z.boolean(),created_at:stamp.nullable(),platform_role:z.enum(["super_admin","support"]).nullable(),owned_workspaces:count}).strict();
const workspace=z.object({id,name:z.string().max(120),plan_id:plan,created_at:stamp,owner_email:z.string().max(254).nullable(),reserved_seats:count,drafts:count}).strict();
const website=z.object({id,name:z.string().max(120),state:z.literal("draft"),default_locale:locale,created_at:stamp,workspace_name:z.string().max(120),workspace_id:id}).strict();
const lead=z.object({reference:id,kind:z.enum(["contact","demo","quote"]),locale,name:z.string().max(100),email:z.string().max(254),business:z.string().max(120),phone:z.string().max(35),message:z.string().max(2000),created_at:stamp,status,notification_state:z.enum(["not_configured","pending","accepted","failed"])}).strict();
const audit=z.object({id,actor_id:id,event:z.enum(["read","plan_changed","lead_status_changed"]),scope:z.enum(adminSections),target_id:id.nullable(),before_state:z.string().max(30).nullable(),after_state:z.string().max(30).nullable(),reason:reason.nullable(),created_at:stamp}).strict();
const base={available:z.boolean(),page:z.number().int().min(0).max(400),more:z.boolean(),anchor:stamp};
export const adminReadSchema=z.discriminatedUnion("section",[
 z.object({...base,section:z.literal("overview"),summary,rows:z.tuple([])}).strict(),
 z.object({...base,section:z.literal("customers"),summary:z.null(),rows:customer.array().max(25)}).strict(),
 z.object({...base,section:z.literal("workspaces"),summary:z.null(),rows:workspace.array().max(25)}).strict(),
 z.object({...base,section:z.literal("websites"),summary:z.null(),rows:website.array().max(25)}).strict(),
 z.object({...base,section:z.literal("leads"),summary:z.null(),rows:lead.array().max(25)}).strict(),
 z.object({...base,section:z.literal("audit"),summary:z.null(),rows:audit.array().max(25)}).strict()
]);
export type AdminRead=z.infer<typeof adminReadSchema>;
export const adminResultSchema=z.discriminatedUnion("status",[
 z.object({status:z.literal("ok"),data:adminReadSchema}).strict(),z.object({status:z.literal("saved")}).strict(),
 z.object({status:z.enum(["disabled","forbidden","not_authenticated","invalid","conflict","limit","unavailable"])}).strict()
]);
export type AdminResult=z.infer<typeof adminResultSchema>;
