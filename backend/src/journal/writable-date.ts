import { isFutureDate, isIsoDate, type IsoDate } from '../dates';
import { JournalError } from '../errors';

export function assertWritableDate(date: string, timeZone: string): asserts date is IsoDate {
  if (!isIsoDate(date)) throw new JournalError('invalid_date', 'That isn’t a valid date.');
  if (isFutureDate(date, timeZone)) {
    throw new JournalError(
      'future_date',
      'That page hasn’t happened yet — you can only write up to today.',
    );
  }
}
