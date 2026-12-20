import sharp from "sharp";
import {createHash} from "node:crypto";
import {maxUploadBytes,maxMediaBytes} from "../config/site-builder";
export const imageTypes=["image/jpeg","image/png","image/webp"] as const;
const formats:Record<string,string>={"image/jpeg":"jpeg","image/png":"png","image/webp":"webp"};
export async function normalizeMediaImage(data:Uint8Array,mime:string){
 if(data.byteLength<1||data.byteLength>maxUploadBytes||!(mime in formats))throw new Error("unsupported image");
 const image=sharp(data,{limitInputPixels:25_000_000,failOn:"error",animated:false});
 const meta=await image.metadata();
 if(meta.format!==formats[mime]||!meta.width||!meta.height||meta.width*meta.height>25_000_000||(meta.pages??1)>1)throw new Error("invalid image");
 // Decode and re-encode. No metadata, original file, SVG or arbitrary markup is stored.
 const {data:bytes,info}=await image.rotate().resize({width:2400,height:2400,fit:"inside",withoutEnlargement:true}).webp({quality:82}).toBuffer({resolveWithObject:true});
 if(bytes.byteLength>maxMediaBytes||!info.width||!info.height)throw new Error("image too large");
 return {bytes,width:info.width,height:info.height,sha256:createHash("sha256").update(bytes).digest("hex")};
}
