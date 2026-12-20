import { getRequestConfig } from "next-intl/server";
import { defaultLocale, isLocale } from "./routing";
import { businessTimeZone } from "./format";
import { messageLoaders } from "./messages";
export default getRequestConfig(async ({requestLocale}) => {
  const requested = await requestLocale;
  const locale = isLocale(requested) ? requested : defaultLocale;
  return {locale,timeZone:businessTimeZone,messages:(await messageLoaders[locale]()).default};
});
