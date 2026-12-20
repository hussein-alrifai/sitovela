import {z} from "zod";
import {authText} from "./auth";
export const previewDraftLimit=3;
export const workspaceRequestSchema=z.discriminatedUnion("operation",[
 z.object({operation:z.literal("create_workspace"),name:authText(120)}).strict(),
 z.object({operation:z.literal("create_website"),workspaceId:z.uuid(),requestId:z.uuid(),name:authText(120),defaultLocale:z.enum(["it","en"])}).strict()
]);
export type WorkspaceRequest=z.infer<typeof workspaceRequestSchema>;
const timestamp=z.string().refine(value=>Number.isFinite(Date.parse(value)));
export const workspaceRowSchema=z.object({id:z.uuid(),name:authText(120),created_at:timestamp}).strict();
export const websiteRowSchema=z.object({id:z.uuid(),workspace_id:z.uuid(),name:authText(120),default_locale:z.enum(["it","en"]),state:z.literal("draft"),created_at:timestamp}).strict();
export type WorkspaceRow=z.infer<typeof workspaceRowSchema>;
export type WebsiteRow=z.infer<typeof websiteRowSchema>;
export type WorkspaceSnapshot={kind:"disabled"|"unavailable"}|{kind:"ready";workspace:WorkspaceRow|null;websites:WebsiteRow[]};
export const workspaceResults=["workspace_created","website_created","invalid","forbidden","not_authenticated","unavailable","disabled","limit"] as const;
export type WorkspaceResult=typeof workspaceResults[number];
