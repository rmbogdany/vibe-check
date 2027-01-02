/**
 * Who a rate limit counts. One IPv6 connection gets a whole /64 block (the first
 * four groups), so counting single addresses would let it dodge the limit.
 */
export function visitorKey(ip: string) {
  if (!ip.includes(':')) return ip
  const [start = [], end = []] = ip
    .split('::')
    .map((part) => part.split(':').filter(Boolean))
  const missing = Math.max(0, 8 - start.length - end.length)
  const groups = [...start, ...Array<string>(missing).fill('0'), ...end]
  return groups.slice(0, 4).join(':')
}
