import {getIntakeSettings} from "@/server/lead-settings";
import {handleLead} from "@/server/lead-intake";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function POST(request:Request){return handleLead(request,getIntakeSettings())}
