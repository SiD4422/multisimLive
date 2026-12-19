/** Returns true only on hosts backed by Vercel Web Analytics (`/_vercel/insights`). */
export function isVercelAnalyticsHost(hostname: string): boolean {
  const host = hostname.trim().toLowerCase();
  return host === 'www.nodesimapp.com' || host === 'nodesimapp.com' || host.endsWith('.vercel.app');
}
