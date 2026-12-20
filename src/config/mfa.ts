import {z} from "zod";
export const mfaRequestSchema=z.discriminatedUnion("operation",[
 z.object({operation:z.literal("list")}).strict(),z.object({operation:z.literal("enroll")}).strict(),
 z.object({operation:z.literal("verify"),factorId:z.uuid(),code:z.string().regex(/^\d{6}$/)}).strict()
]);
export type MfaRequest=z.infer<typeof mfaRequestSchema>;
export const mfaResponseSchema=z.discriminatedUnion("status",[
 z.object({status:z.literal("factors"),factors:z.array(z.object({id:z.uuid()}).strict()).max(10),otherVerified:z.boolean()}).strict(),
 z.object({status:z.literal("enrolled"),factorId:z.uuid(),secret:z.string().regex(/^[A-Z2-7]{16,128}={0,6}$/i)}).strict(),
 z.object({status:z.enum(["verified","invalid","forbidden","unavailable","not_authenticated","disabled"])}).strict()
]);
export type MfaResponse=z.infer<typeof mfaResponseSchema>;
