export const dynamic="force-dynamic";
// The proxy internally rewrites valid published aliases to their home page.
// If the alias was not resolved, fail closed; never redirect to a UUID.
export async function GET(){return new Response("Not found",{status:404,headers:{"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer"}})}
