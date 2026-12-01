// The Help to Buy ISA calculator. Its rules (the monthly limit, the bonus and
// its minimum and maximum, the price caps and the deadlines) are in
// HELP_TO_BUY_ISA in rates/isa.js. The scheme is not tied to the tax year.

import { formatGBP } from './format.js'
import { atLeastZero, monthlyGrowthFor } from './numbers.js'
import { HELP_TO_BUY_ISA } from './rates/isa.js'
import { add, info, part, subtract, total } from './working.js'

// 'YYYY-MM' or 'YYYY-MM-DD' to a count of months, so months can be compared and subtracted.
const monthIndex = (text) => {
  const [year, month] = text.split('-').map(Number)
  return year * 12 + (month - 1)
}

// To the penny, with half a penny rounded up.
const toPence = (value) => Math.round(value * 100 + 1e-7) / 100

/** The closing balance that gets the smallest bonus: £400 is 25% of £1,600. */
export const balanceForSmallestBonus = () => HELP_TO_BUY_ISA.minBonus / HELP_TO_BUY_ISA.bonusRate

/** The closing balance that gets the most bonus: £3,000 is 25% of £12,000. */
export const balanceForMostBonus = () => HELP_TO_BUY_ISA.maxBonus / HELP_TO_BUY_ISA.bonusRate

/** The most the home can cost for the bonus. */
export const priceCapFor = (inLondon) =>
  inLondon ? HELP_TO_BUY_ISA.propertyCapLondon : HELP_TO_BUY_ISA.propertyCap

/**
 * The bonus on a closing balance, before the other rules (the price cap and
 * the deadline): 25% of the balance, to the penny, from £400 up to £3,000.
 * Nothing below the smallest bonus. How the scheme rounds it is not
 * published, so a provider's figure may differ slightly.
 */
export function bonusOn(closingBalance) {
  const balance = atLeastZero(closingBalance)
  if (balance < balanceForSmallestBonus()) return 0
  return Math.min(toPence(balance * HELP_TO_BUY_ISA.bonusRate), HELP_TO_BUY_ISA.maxBonus)
}

/**
 * A Help to Buy ISA from today until the month you buy your first home.
 *
 * - today is 'YYYY-MM-DD'. buyMonth is 'YYYY-MM', the month the purchase
 *   completes. Only months are counted, so the answer is the same in any time
 *   zone.
 * - currentBalance is what is in the account now, this month's payment
 *   included. monthlyPayment goes in at the start of each month from next
 *   month, while stillPaying, up to and including November 2029 (the last
 *   month for payments) and up to the month before buying, when the account
 *   is closed to get the closing letter. No more than £200 a month.
 * - ratePercent is the account's yearly interest rate (as an AER). It is
 *   applied monthly, as in the Lifetime ISA calculator, so a year's interest
 *   comes to exactly that rate, and it carries on until the month you buy.
 * - The bonus is 25% of the closing balance, interest included, from £400 (a
 *   balance of £1,600) up to £3,000 (a balance of £12,000). It is paid only
 *   when the home costs no more than the cap for where it is (£250,000, or
 *   £450,000 in London; homePrice 0 means not checked) and the purchase is no
 *   later than November 2030, as the bonus must be claimed by 1 December 2030.
 *
 * Every amount is to the penny.
 */
export function projectHelpToBuyIsa({
  today,
  currentBalance = 0,
  monthlyPayment = 0,
  stillPaying = true,
  ratePercent = 0,
  buyMonth,
  homePrice = 0,
  inLondon = false,
}) {
  const { monthlyLimit, lastPaymentMonth, lastBuyingMonth, bonusRate, maxBonus } = HELP_TO_BUY_ISA

  const now = monthIndex(today)
  const buying = monthIndex(buyMonth)
  const inPast = buying < now
  const months = Math.max(0, buying - now)
  const already = atLeastZero(currentBalance)
  const payment = stillPaying ? Math.min(atLeastZero(monthlyPayment), monthlyLimit) : 0
  const growth = monthlyGrowthFor(ratePercent)
  const lastPayment = monthIndex(lastPaymentMonth)

  let balance = already
  let paidIn = 0
  let payments = 0
  let lastPaidMonth = null
  // Month k is k months after this one. Each month's interest is added at its
  // end, so a payment at the start of a month earns interest for it.
  for (let k = 1; k <= months; k += 1) {
    balance *= 1 + growth
    const month = now + k
    if (k < months && month <= lastPayment && payment > 0) {
      balance += payment
      paidIn += payment
      payments += 1
      lastPaidMonth = month
    }
  }

  const closingBalance = toPence(balance)
  const interest = closingBalance - already - paidIn
  const priceCap = priceCapFor(inLondon)
  const price = atLeastZero(homePrice)
  const priceChecked = price > 0
  const overPriceCap = priceChecked && price > priceCap
  const tooLate = buying > monthIndex(lastBuyingMonth)
  const smallest = balanceForSmallestBonus()
  const underMinimum = closingBalance < smallest
  const uncappedBonus = toPence(closingBalance * bonusRate)
  const qualifies = !inPast && !overPriceCap && !tooLate && !underMinimum
  const bonus = qualifies ? bonusOn(closingBalance) : 0
  const cappedAtMost = qualifies && uncappedBonus > maxBonus
  const towardsHome = closingBalance + bonus

  // The reason the bonus is not paid, if it is not, for the working's note.
  const noBonusBecause =
    (tooLate && `The bonus must be claimed by ${HELP_TO_BUY_ISA.bonusClaimBy}.`) ||
    (overPriceCap && `The bonus is only paid on a home that costs no more than the limit.`) ||
    (underMinimum && `No bonus is paid on a closing balance under ${formatGBP(smallest)}.`) ||
    null

  const asMonth = (index) =>
    index === null ? null : `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`

  return {
    inPast,
    months,
    payments,
    payment,
    lastPaidMonth: asMonth(lastPaidMonth),
    // Payments were stopped by the end of paying in, not by the purchase.
    paymentsEnded: payment > 0 && buying - 1 > lastPayment,
    currentBalance: already,
    paidIn,
    interest,
    closingBalance,
    priceCap,
    priceChecked,
    overPriceCap,
    tooLate,
    underMinimum,
    shortOfMinimum: underMinimum ? smallest - closingBalance : 0,
    overMostBonusBalance: atLeastZero(closingBalance - balanceForMostBonus()),
    cappedAtMost,
    qualifies,
    bonus,
    towardsHome,
    working: [
      part(
        'Towards your home',
        [
          add('Balance now', already, { unit: 'gbpPence' }),
          payments > 0 &&
            add('You pay in', paidIn, { unit: 'gbpPence', count: payments, each: payment }),
          add('Interest', interest, { unit: 'gbpPence' }),
          add('Government bonus', bonus, { unit: 'gbpPence' }),
        ],
        total('Towards your home', towardsHome, { unit: 'gbpPence' }),
      ),
      part(
        'Government bonus',
        [
          info('Closing balance', closingBalance, { unit: 'gbpPence' }),
          qualifies &&
            add('Bonus on the closing balance', uncappedBonus, {
              unit: 'gbpPence',
              rate: bonusRate,
              on: closingBalance,
            }),
          cappedAtMost &&
            subtract('Over the most bonus', uncappedBonus - maxBonus, { unit: 'gbpPence' }),
        ],
        total('Government bonus', bonus, { unit: 'gbpPence' }),
        noBonusBecause ??
          `The bonus is ${bonusRate * 100}% of the closing balance, from ${formatGBP(HELP_TO_BUY_ISA.minBonus)} up to ${formatGBP(maxBonus)}. How it is rounded is not published, so the figure you are paid may differ slightly.`,
      ),
    ],
  }
}
