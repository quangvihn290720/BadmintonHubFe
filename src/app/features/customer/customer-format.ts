/** Định dạng ngày giờ "YYYY-MM-DDTHH:mm:ss" theo giờ địa phương (backend dùng LocalDateTime giờ VN). */
export function toLocalIso(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:00`;
}

export function toDateKey(date: Date): string {
  return toLocalIso(date).slice(0, 10);
}

export function parseLocal(value: string): Date {
  const [d, t = '00:00:00'] = value.split('T');
  const [y, m, day] = d.split('-').map(Number);
  const [hh, mm, ss] = t.split(':').map(Number);
  return new Date(y, m - 1, day, hh, mm, ss || 0);
}

export function formatTime(date: Date): string {
  return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', hour12: false });
}

export function formatDate(date: Date): string {
  return date.toLocaleDateString('vi-VN', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function formatMoney(value: number): string {
  return new Intl.NumberFormat('vi-VN').format(Math.round(value)) + 'đ';
}
