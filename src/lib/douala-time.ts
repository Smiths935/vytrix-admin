/** Cameroon is UTC+1 all year. Staff enter Douala times, wherever their computer is. */
const OFFSET_MS = 60 * 60 * 1000;

/** API date to the value of a `datetime-local` input. */
export function toDoualaInput(iso: string) {
  return new Date(new Date(iso).getTime() + OFFSET_MS).toISOString().slice(0, 16);
}

/** Value of a `datetime-local` input to an API date. */
export function fromDoualaInput(value: string) {
  return new Date(`${value}:00+01:00`).toISOString();
}
