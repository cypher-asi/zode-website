/** Next can normalize the request URL's loopback address to localhost. Compare
 * the browser's Origin against the actual HTTP authority, including its port. */
export function sameDeckOrigin(request: Request): boolean {
  const url = new URL(request.url);
  const host = request.headers.get("host") ?? url.host;
  return request.headers.get("origin") === `${url.protocol}//${host.toLowerCase()}`;
}
