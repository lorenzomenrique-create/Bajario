export const localDate = (utc: string) => new Intl.DateTimeFormat('es-ES', {
  timeZone: 'Atlantic/Canary', dateStyle: 'medium', timeStyle: 'short',
}).format(new Date(utc));
