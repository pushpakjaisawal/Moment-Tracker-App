// Simplified logic to find gaps between meetings
export function findGaps(events: any[], workDayStart: Date, workDayEnd: Date) {
  let gaps = [];
  let lastEnd = workDayStart;

  events.forEach(event => {
    let eventStart = new Date(event.start.dateTime);
    if (eventStart > lastEnd) {
      gaps.push({ start: lastEnd, end: eventStart });
    }
    lastEnd = new Date(event.end.dateTime);
  });

  if (lastEnd < workDayEnd) {
    gaps.push({ start: lastEnd, end: workDayEnd });
  }
  return gaps; // Returns free time slots
}