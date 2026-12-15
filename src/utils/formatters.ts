export function formatDateTime(epochMs: number): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(epochMs));
}

export function formatSlotRange(startMs: number, endMs: number): string {
  const datePart = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(new Date(startMs));

  const timeFmt = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });

  return `${datePart} · ${timeFmt.format(new Date(startMs))} – ${timeFmt.format(new Date(endMs))}`;
}

export function formatTimeOnly(epochMs: number): string {
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(epochMs));
}

export function formatRelativeTime(targetMs: number, nowMs: number = Date.now()): string {
  const diffMs = targetMs - nowMs;
  const absMins = Math.round(Math.abs(diffMs) / 60000);

  if (absMins < 1) {
    return 'just now';
  }
  if (absMins < 60) {
    return diffMs >= 0 ? `in ${absMins}m` : `${absMins}m ago`;
  }
  const hours = Math.floor(absMins / 60);
  const mins = absMins % 60;
  if (hours < 24) {
    const label = mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
    return diffMs >= 0 ? `in ${label}` : `${label} ago`;
  }
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  const label = remHours > 0 ? `${days}d ${remHours}h` : `${days}d`;
  return diffMs >= 0 ? `in ${label}` : `${label} ago`;
}

export function formatToDateTimeLocalInput(epochMs: number): string {
  const d = new Date(epochMs);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatAverageRating(ratingSum: number, ratingCount: number): string {
  if (ratingCount === 0) return 'New';
  return (ratingSum / ratingCount).toFixed(1);
}
