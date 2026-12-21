import {boundedBytes} from "./builder-intake";
export type JsonInput={ok:true;data:unknown}|{ok:false;status:400|413|415};
export async function readStrictJson(request:Request,limit:number):Promise<JsonInput>{
 if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type")??""))return {ok:false,status:415};
 if(Number(request.headers.get("content-length"))>limit)return {ok:false,status:413};
 try{return {ok:true,data:JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(await boundedBytes(request,limit)))}}catch{return {ok:false,status:400}}
}
