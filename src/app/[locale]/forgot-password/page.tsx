import {AuthPage,authMetadata} from "@/components/auth-page";
export const dynamic="force-dynamic";
type Props={params:Promise<{locale:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>};
export async function generateMetadata({params}:Props){const {locale}=await params;return authMetadata(locale,"forgot-password")}
export default async function Page({params,searchParams}:Props){const {locale}=await params;const query=await searchParams;return <AuthPage locale={locale} page="forgot-password" required={query.reason==="account"}/>}
