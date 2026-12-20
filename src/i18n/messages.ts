import type { Locale } from "./routing";
export type Messages=typeof import("../messages/en.json");
export const messageLoaders:Record<Locale,()=>Promise<{default:Messages}>>={
 it:()=>import("../messages/it.json"),en:()=>import("../messages/en.json")
};
/** Send only strings needed by global interactive components; server pages keep the complete dictionary. */
export function globalClientMessages(messages:Messages){
 const {nav,theme}=messages;
 const services=Object.fromEntries(Object.entries(messages.public.services).map(([id,value])=>[id,{name:value.name,short:value.short}]));
 const solutions=Object.fromEntries(Object.entries(messages.public.solutions).map(([id,value])=>[id,{name:value.name}]));
 return {nav,theme,public:{services,solutions}};
}
