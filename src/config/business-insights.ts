export type DailyMetric={website_id:string;day:string;views:number};
export function dailySeries(records:DailyMetric[],site:string,days:7|30,today=new Date()){
 const end=new Date(Date.UTC(today.getUTCFullYear(),today.getUTCMonth(),today.getUTCDate()));
 const dates=Array.from({length:days},(_,i)=>new Date(+end-(days-1-i)*86400000).toISOString().slice(0,10));
 const totals=new Map(dates.map(d=>[d,0]));
 for(const r of records)if((site==="all"||r.website_id===site)&&totals.has(r.day)&&Number.isSafeInteger(r.views)&&r.views>=0)totals.set(r.day,totals.get(r.day)!+r.views);
 return dates.map(day=>({day,views:totals.get(day)!}));
}
export const pendingCheckoutStates=["checkout_pending","checkout_created"] as const;
export function checkoutChoice(state:string,currentPlan:string,currentPeriod:string,plan:string,period:string){
 if(!state||state==="cancelled")return "new";
 if((pendingCheckoutStates as readonly string[]).includes(state)&&currentPlan===plan&&currentPeriod===period)return "resume";
 return "blocked";
}
