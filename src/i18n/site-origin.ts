/** Optional build-time origin. Do not infer a production domain from untrusted Host headers. */
export function parseSiteOrigin(input:string|undefined):string|undefined {
 const value=input?.trim();
 if(!value)return undefined;
 let url:URL;
 try{url=new URL(value);}catch{throw new Error("SITE_ORIGIN must be an absolute http(s) origin");}
 if(!["https:","http:"].includes(url.protocol)||url.username||url.password||url.pathname!=="/"||url.search||url.hash)
  throw new Error("SITE_ORIGIN must be an absolute http(s) origin without a path, query, credentials or hash");
 return url.origin;
}
