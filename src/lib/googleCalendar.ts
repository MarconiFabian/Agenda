import { Compromisso } from '../types';

const CALENDAR_API_BASE = 'https://www.googleapis.com/calendar/v3';

export interface GoogleCalendarEvent {
  id: string;
  summary: string;
  description?: string;
  location?: string;
  start: {
    dateTime?: string;
    date?: string;
  };
  end: {
    dateTime?: string;
    date?: string;
  };
  htmlLink?: string;
}

/**
 * Creates or updates an event on the user's Google Calendar.
 */
export async function syncToGoogleCalendar(
  compromisso: Compromisso,
  accessToken: string
): Promise<string> {
  const eventData = {
    summary: `[Corporativo] ${compromisso.titulo}`,
    description: `Visibilidade: ${compromisso.visibilidade.toUpperCase()}\nPrioridade: ${compromisso.prioridade.toUpperCase()}\nCriado por: ${compromisso.criado_por_nome}\n\n${compromisso.descricao}`,
    location: compromisso.local,
    start: {
      dateTime: `${compromisso.data}T${compromisso.hora_inicio}:00`,
      timeZone: 'America/Sao_Paulo',
    },
    end: {
      dateTime: `${compromisso.data}T${compromisso.hora_fim}:00`,
      timeZone: 'America/Sao_Paulo',
    },
    attendees: compromisso.destinatarios.map(d => ({
      email: d.usuario_id.includes('@') ? d.usuario_id : `${d.usuario_id}@empresa.com`,
      displayName: d.usuario_nome,
    })),
  };

  const hasEventId = !!compromisso.google_event_id;
  const url = hasEventId
    ? `${CALENDAR_API_BASE}/calendars/primary/events/${compromisso.google_event_id}`
    : `${CALENDAR_API_BASE}/calendars/primary/events`;

  const response = await fetch(url, {
    method: hasEventId ? 'PUT' : 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(eventData),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Google Calendar Sync Error: ${response.statusText} - ${errText}`);
  }

  const result = await response.json();
  return result.id;
}

/**
 * Removes an event from the user's Google Calendar.
 */
export async function deleteFromGoogleCalendar(
  googleEventId: string,
  accessToken: string
): Promise<void> {
  const url = `${CALENDAR_API_BASE}/calendars/primary/events/${googleEventId}`;
  const response = await fetch(url, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok && response.status !== 404) {
    const errText = await response.text();
    throw new Error(`Google Calendar Delete Error: ${response.statusText} - ${errText}`);
  }
}

/**
 * Lists upcoming events from the user's Google Calendar.
 */
export async function listGoogleCalendarEvents(
  accessToken: string,
  timeMin: string = new Date().toISOString()
): Promise<GoogleCalendarEvent[]> {
  const url = `${CALENDAR_API_BASE}/calendars/primary/events?timeMin=${encodeURIComponent(timeMin)}&maxResults=50&orderBy=startTime&singleEvents=true`;
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Google Calendar List Error: ${response.statusText} - ${errText}`);
  }

  const result = await response.json();
  return result.items || [];
}
