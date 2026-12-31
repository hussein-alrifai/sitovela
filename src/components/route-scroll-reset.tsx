"use client";

import {usePathname} from "next/navigation";
import {useLayoutEffect,useRef} from "react";

/**
 * Ordinary App Router route changes should start at the top, even when a page
 * renders multiple sibling elements (main and footer). Leave URL fragments,
 * query-only state changes, and browser history restoration to the browser/router.
 */
export function RouteScrollReset(){
 const pathname=usePathname();
 const lastPath=useRef(pathname);
 const historyPath=useRef<string|null>(null);
 useLayoutEffect(()=>{
  const onPopState=()=>{historyPath.current=window.location.pathname};
  window.addEventListener("popstate",onPopState,true);
  return()=>window.removeEventListener("popstate",onPopState,true);
 },[]);
 useLayoutEffect(()=>{
  if(!pathname||lastPath.current===pathname)return;
  lastPath.current=pathname;
  const restoring=historyPath.current===pathname;
  historyPath.current=null;
  if(restoring||window.location.hash)return;
  const reset=()=>window.scrollTo({top:0,left:0,behavior:"instant"});
  reset();
  // Run once more after the router and layout have committed, not on ongoing scrolls.
  const frame=window.requestAnimationFrame(()=>{
   if(window.location.pathname===pathname&&!window.location.hash)reset();
  });
  return()=>window.cancelAnimationFrame(frame);
 },[pathname]);
 return null;
}
