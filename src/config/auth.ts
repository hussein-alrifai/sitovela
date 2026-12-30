import {z} from "zod";
export const authPages=["login","register","verify-email","forgot-password","reset-password"] as const;
export type AuthPage=typeof authPages[number];
export const authCookieName="sitovela-auth-v1";
export const authCookiePrefix=(name:string)=>name===authCookieName||name.startsWith(authCookieName+".")||name===authCookieName+"-code-verifier"||name.startsWith(authCookieName+"-code-verifier.");
export const authText=(max:number)=>z.string().trim().min(1).max(max).refine(v=>!/[\u0000-\u001f\u007f]/u.test(v));
const email=z.string().trim().max(254).email().transform(v=>v.toLowerCase());
const password=z.string().min(12).max(72).refine(v=>new TextEncoder().encode(v).byteLength<=72&&!/[\u0000-\u001f\u007f]/u.test(v));
const loginPassword=z.string().min(1).max(256).refine(v=>!/[\u0000-\u001f\u007f]/u.test(v));
const otp=z.string().regex(/^\d{6}$/);
const profile={name:authText(100),business:authText(120)};
const base={locale:z.enum(["it","en"])};
export const authRequestSchema=z.discriminatedUnion("operation",[
 z.object({...base,operation:z.literal("login"),email,password:loginPassword}).strict(),
 z.object({...base,operation:z.literal("register"),email,password,confirmation:password,...profile,acknowledged:z.literal(true)}).strict(),
 z.object({...base,operation:z.literal("verify"),email,code:otp}).strict(),
 z.object({...base,operation:z.literal("resend"),email}).strict(),
 z.object({...base,operation:z.literal("forgot"),email}).strict(),
 z.object({...base,operation:z.literal("reset"),email,code:otp,mfaCode:otp.optional(),password,confirmation:password}).strict(),
 z.object({...base,operation:z.literal("profile"),...profile}).strict(),
 z.object({...base,operation:z.literal("logout")}).strict()
]).superRefine((value,ctx)=>{
 if((value.operation==="register"||value.operation==="reset")&&value.password!==value.confirmation)ctx.addIssue({code:"custom",message:"Passwords must match",path:["confirmation"]});
});
export type AuthRequest=z.infer<typeof authRequestSchema>;
export type AuthOperation=AuthRequest["operation"];
export const authResultKeys=["signed_in","check_email","password_changed","password_changed_local","profile_saved","signed_out","signed_out_local","invalid","invalid_credentials","invalid_code","recovery_mfa_required","recovery_mfa_invalid","recovery_mfa_unsupported","recovery_failed","recovery_password_rejected","not_authenticated","rate_limited","unavailable","forbidden","demo","configuration","registration_closed"] as const;
export type AuthResult=typeof authResultKeys[number];
export const profileDisplay=(value:unknown,max:number)=>{
 const parsed=authText(max).safeParse(value);return parsed.success?parsed.data:"";
};
