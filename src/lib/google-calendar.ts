import { google } from 'googleapis'

export async function getCalendarEvents(accessToken: string) {
  // 🚀 MVP FALLBACK: Bypass Google if token is missing or MOCK_CALENDAR is true
  if (!accessToken || process.env.MOCK_CALENDAR === 'true') {
    console.log('⚠️ Bypassing Google Calendar: Using Mock Data');
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Mock Schedule: A meeting from 10-11 AM, and another from 1-2 PM
    const e1Start = new Date(today); e1Start.setHours(10, 0, 0, 0);
    const e1End = new Date(today); e1End.setHours(11, 0, 0, 0);
    const e2Start = new Date(today); e2Start.setHours(13, 0, 0, 0);
    const e2End = new Date(today); e2End.setHours(14, 0, 0, 0);

    return [
      { start: { dateTime: e1Start.toISOString() }, end: { dateTime: e1End.toISOString() } },
      { start: { dateTime: e2Start.toISOString() }, end: { dateTime: e2End.toISOString() } },
    ];
  }

  // 🗓️ REAL GOOGLE CALENDAR API
  const auth = new google.auth.OAuth2()
  auth.setCredentials({ access_token: accessToken })
  const calendar = google.calendar({ version: 'v3', auth })

  const now = new Date().toISOString()
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()

  try {
    const response = await calendar.events.list({
      calendarId: 'primary',
      timeMin: now,
      timeMax: tomorrow,
      singleEvents: true,
      orderBy: 'startTime',
    })
    return response.data.items || []
  } catch (error) {
    console.error('Google Calendar API Error:', error)
    return [] // Graceful degradation: If Google fails, return empty array instead of crashing
  }
}

export interface TimeGap {
  start: Date
  end: Date
  durationMins: number
}

export function findWhiteSpace(events: any[], workDayStart: Date, workDayEnd: Date): TimeGap[] {
  const sortedEvents = events
    .map(e => ({ 
      start: new Date(e.start?.dateTime || e.start?.date!), 
      end: new Date(e.end?.dateTime || e.end?.date!) 
    }))
    .sort((a, b) => a.start.getTime() - b.start.getTime())

  const gaps: TimeGap[] = []
  let cursor = workDayStart

  for (const event of sortedEvents) {
    if (event.start > cursor) {
      const durationMins = (event.start.getTime() - cursor.getTime()) / 60000
      if (durationMins >= 15) {
        gaps.push({ start: new Date(cursor), end: new Date(event.start), durationMins })
      }
    }
    if (event.end > cursor) {
      cursor = event.end
    }
  }

  if (workDayEnd > cursor) {
    const durationMins = (workDayEnd.getTime() - cursor.getTime()) / 60000
    if (durationMins >= 15) {
      gaps.push({ start: new Date(cursor), end: new Date(workDayEnd), durationMins })
    }
  }

  return gaps
}