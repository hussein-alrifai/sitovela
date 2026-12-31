import type { Locale } from "./routing";
export const businessTimeZone="Europe/Rome";
export const regionalLocale:Record<Locale,string>={it:"it-IT",en:"en-IE"};
export function formatCurrency(cents:number,locale:Locale):string{
 if(!Number.isSafeInteger(cents))throw new RangeError("Amount must be safe integer cents");
 return new Intl.NumberFormat(regionalLocale[locale],{style:"currency",currency:"EUR",minimumFractionDigits:cents%100===0?0:2,maximumFractionDigits:2}).format(cents/100);
}
export function formatNumber(value:number,locale:Locale,options?:Intl.NumberFormatOptions):string{
 if(!Number.isFinite(value))throw new RangeError("Number must be finite");
 return new Intl.NumberFormat(regionalLocale[locale],options).format(value);
}
/** Date-only values are calendar dates, not instants. Avoid timezone drift. */
export function formatCalendarDate(value:string,locale:Locale):string{
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value))throw new RangeError("Expected YYYY-MM-DD");
 const date=new Date(value+"T00:00:00Z");
 if(!Number.isFinite(date.valueOf())||date.toISOString().slice(0,10)!==value)throw new RangeError("Invalid calendar date");
 return new Intl.DateTimeFormat(regionalLocale[locale],{dateStyle:"long",timeZone:"UTC"}).format(date);
}
/** Instants must contain a UTC offset or Z. Business times are rendered for Italy. */
export function formatBusinessDateTime(value:string,locale:Locale):string{
 if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,6})?)?(Z|[+-]\d{2}:\d{2})$/.test(value))throw new RangeError("Expected timestamp with timezone");
 // Reject normalized impossible dates before parsing the instant.
 formatCalendarDate(value.slice(0,10),locale);
 const date=new Date(value);
 if(!Number.isFinite(date.valueOf()))throw new RangeError("Invalid timestamp");
 return new Intl.DateTimeFormat(regionalLocale[locale],{dateStyle:"medium",timeStyle:"short",timeZone:businessTimeZone}).format(date);
}
/** A malformed remote timestamp must never take down the surrounding screen. */
export function displayBusinessDateTime(value:string,locale:Locale):string{
 try{return formatBusinessDateTime(value,locale)}catch{return "—"}
}
export function formatStorageMb(megabytes:number,locale:Locale):string{
 if(!Number.isSafeInteger(megabytes)||megabytes<0)throw new RangeError("Expected nonnegative integer MB");
 return megabytes>=1000?`${formatNumber(megabytes/1000,locale,{maximumFractionDigits:3})} GB`:`${formatNumber(megabytes,locale)} MB`;
}
