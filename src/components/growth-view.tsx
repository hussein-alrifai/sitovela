"use client";
import {useEffect,useRef} from "react";
export function GrowthView({site,origin,page}:{site:string;origin:string;page:string}){
 const last=useRef("");
 useEffect(()=>{const key=site+":"+page;if(last.current===key||location.origin!==origin)return;last.current=key;void fetch("/api/public-growth",{method:"POST",credentials:"omit",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"view",site}),cache:"no-store",keepalive:true}).catch(()=>{})},[site,origin,page]);
 return null;
}
