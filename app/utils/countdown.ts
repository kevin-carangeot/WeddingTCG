export function formatCountdown(
  stock: number,
  next: number,
  now: number,
): string {
  const seconds = stock === 5 ? 0 : Math.max(0, Math.ceil((next - now) / 1000))
  return [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
    .map((n) => String(n).padStart(2, '0'))
    .join(':')
}
