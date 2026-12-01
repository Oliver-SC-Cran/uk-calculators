// Turns what someone typed into a field into a number, or a plain message
// saying what to enter instead. Used by every calculator page, so bad input is
// never quietly treated as zero.

import { parseIsoDate } from './dates.js'

const plain = (value) => value.toLocaleString('en-GB', { maximumFractionDigits: 2 })

/**
 * The most any amount of money can be: £1 billion. It is only there to catch
 * typing mistakes and to keep results a length the page can show. It is not a
 * rule from gov.uk.
 */
export const MAX_MONEY = 1_000_000_000

/**
 * "Enter a number between 0 and 100." or "Enter a whole number that is 0 or
 * more." An amount of money gets "Enter an amount between £0 and £1 billion.", or
 * names its own lower limit: "Enter an amount between £0 and £200."
 */
function rangeMessage({ min, max, whole, money }) {
  if (max === MAX_MONEY) return `Enter an amount between £${plain(min)} and £1 billion.`
  if (money) return `Enter an amount between £${plain(min)} and £${plain(max)}.`
  const kind = whole ? 'a whole number' : 'a number'
  if (Number.isFinite(max)) return `Enter ${kind} between ${plain(min)} and ${plain(max)}.`
  return `Enter ${kind} that is ${plain(min)} or more.`
}

/**
 * Reads a number from text. Commas, spaces, a leading £ and a trailing % are
 * allowed, so "£35,000" and "5%" both work.
 *
 * Returns { value, error }. error is null when the text is usable. value is
 * 0 when it is not, or when an optional field is left blank.
 *
 * name is used when a field that is needed is blank: "Enter your salary."
 */
export function parseNumber(
  text,
  {
    name = 'a number',
    min = 0,
    max = Infinity,
    optional = false,
    whole = false,
    money = false,
  } = {},
) {
  const typed = String(text ?? '').trim()
  if (typed === '') {
    return optional ? { value: 0, error: null } : { value: 0, error: `Enter ${name}.` }
  }

  const cleaned = typed.replace(/[\s,]/g, '').replace(/^£/, '').replace(/%$/, '')

  // Digits with at most one decimal point. A minus sign is read, so that a
  // negative number gets the range message and not a vague one.
  const isNumber = /^[-−]?(\d+\.?\d*|\.\d+)$/.test(cleaned)
  const value = isNumber ? Number(cleaned.replace('−', '-')) : NaN

  const usable =
    Number.isFinite(value) && value >= min && value <= max && (!whole || Number.isInteger(value))
  return usable
    ? { value, error: null }
    : { value: 0, error: rangeMessage({ min, max, whole, money }) }
}

// The oldest age any field accepts. It is only there to catch typing mistakes.
// It is not a rule from gov.uk.
export const MAX_AGE = 120

// Rules for the kinds of number the calculators ask for, to spread into a
// field's rules beside its label: { label: 'Your age', ...WHOLE_YEARS }.
/**
 * An amount in pounds and pence, from £0 to £1 billion (MAX_MONEY). A field
 * with a lower limit of its own spreads MONEY and sets max, and its message
 * names that limit: "Enter an amount between £0 and £200."
 */
export const MONEY = { min: 0, max: MAX_MONEY, money: true }
/** A percentage from 0 to 100. A trailing % is allowed. */
export const PERCENTAGE = { min: 0, max: 100 }
/** An age, or full years of service, in whole years. */
export const WHOLE_YEARS = { min: 0, max: MAX_AGE, whole: true }
/** A distance in miles, 0 or more. Part of a mile is allowed. */
export const MILES = { min: 0 }
/** A rate in pence per mile, such as 45 for 45p, 0 or more. */
export const PENCE_PER_MILE = { min: 0 }

/**
 * Reads a date from a date field. A date field gives 'YYYY-MM-DD' text, or ''
 * when it is blank or the date is not finished.
 *
 * Returns { value, error }. value is the 'YYYY-MM-DD' text when it is a real
 * date, and null otherwise. A field that is needed asks for the date by name
 * whether it is blank or not a real date: "Enter the date the baby is due."
 */
export function parseDate(text, { name = 'a date', optional = false } = {}) {
  const typed = String(text ?? '').trim()
  if (typed === '' && optional) return { value: null, error: null }
  if (parseIsoDate(typed) === null) return { value: null, error: `Enter ${name}.` }
  return { value: typed, error: null }
}
