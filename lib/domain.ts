/** Host of a URL without `www.`, for showing where a link goes. */
export const domain = (url: string) => new URL(url).host.replace(/^www\./, '')
