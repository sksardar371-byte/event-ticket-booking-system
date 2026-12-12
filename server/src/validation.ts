import { HttpError } from './errors.ts';

/** Input validation for events and seat counts. */
export const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];

export const positiveInt = (value: unknown, label: string, min = 1): number => {
  if (!Number.isSafeInteger(value) || (value as number) < min) {
    throw new HttpError(400, `${label} must be a whole number of at least ${min}`);
  }
  return value as number;
};

/** Validates a complete event and converts it to column values. */
export function toColumns(input: any) {
  const text = (key: string) => {
    const value = input[key];
    if (typeof value !== 'string' || !value.trim()) throw new HttpError(400, `${key} is required`);
    return value.trim();
  };
  const category = text('category');
  if (!CATEGORIES.includes(category)) throw new HttpError(400, `category must be one of ${CATEGORIES}`);
  const date = new Date(text('startsAt'));
  if (Number.isNaN(date.getTime())) throw new HttpError(400, 'startsAt must be a valid date and time');
  if (!Number.isFinite(input.price) || input.price < 0) throw new HttpError(400, 'price must be 0 or more');
  return [text('code').toUpperCase(), text('name'), text('venue'), category, date.toISOString(),
    Math.round(input.price * 100), positiveInt(input.seats, 'seats', 0)];
}

