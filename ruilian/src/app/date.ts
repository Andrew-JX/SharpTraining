import dayjs from 'dayjs';

export function todayStr() {
  return dayjs().format('YYYY-MM-DD');
}

export function nowIso() {
  return new Date().toISOString();
}

export function isValidDay(d: string) {
  return dayjs(d, 'YYYY-MM-DD', true).isValid();
}

export function formatDayLabel(d: string) {
  if (!isValidDay(d)) return d;
  const x = dayjs(d, 'YYYY-MM-DD');
  const w = ['日', '一', '二', '三', '四', '五', '六'][x.day()];
  return `${x.format('MM-DD')} 周${w}`;
}

export function monthStart(d: string) {
  const x = dayjs(d, 'YYYY-MM-DD');
  return x.startOf('month');
}

export function monthDays(d: string) {
  const start = monthStart(d);
  const end = start.endOf('month');
  const days: string[] = [];
  for (let cur = start; cur.isBefore(end) || cur.isSame(end, 'day'); cur = cur.add(1, 'day')) {
    days.push(cur.format('YYYY-MM-DD'));
  }
  return days;
}

export function addDays(d: string, n: number) {
  return dayjs(d, 'YYYY-MM-DD').add(n, 'day').format('YYYY-MM-DD');
}
