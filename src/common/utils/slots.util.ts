export interface AvailabilityRule {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

export interface Slot {
  startTime: string;
  endTime: string;
}

const toMinutes = (time: string) => {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

const toTime = (total: number) =>
  `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;

export function getDayOfWeek(date: string) {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}

export function generateSlots(
  availability: AvailabilityRule[],
  slotDuration: number,
  date: string,
): Slot[] {
  const dayOfWeek = getDayOfWeek(date);
  if (Number.isNaN(dayOfWeek)) return [];

  const slots: Slot[] = [];
  for (const rule of availability.filter((item) => item.dayOfWeek === dayOfWeek)) {
    const end = toMinutes(rule.endTime);
    for (let start = toMinutes(rule.startTime); start + slotDuration <= end; start += slotDuration) {
      slots.push({ startTime: toTime(start), endTime: toTime(start + slotDuration) });
    }
  }
  return slots.sort((a, b) => a.startTime.localeCompare(b.startTime));
}