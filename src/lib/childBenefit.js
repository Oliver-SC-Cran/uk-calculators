// The Child Benefit calculator: Child Benefit for a tax year, and the High
// Income Child Benefit Charge on it (Income Tax (Earnings and Pensions) Act
// 2003, Part 10 Chapter 8, read on legislation.gov.uk on 1 December 2026).
//
// - Child Benefit counts for each week that starts on a Monday in the tax year
//   (s681H(3)), so 2026/27 has 53 weeks and 2027/28 has 52. gov.uk's Child
//   Benefit tax calculator agrees for 2026/27: £1,433.65 for one child.
// - The charge falls on the partner with the higher adjusted net income
//   (s681B). With equal incomes it falls on the one who gets the Child Benefit:
//   condition A makes them liable unless a partner's income "exceeds" theirs,
//   and condition B needs the other partner's income to exceed the claimant's.
// - It is (adjusted net income - £60,000) / £200 per cent of the Child
//   Benefit, at most 100% (s681C(2)). The Child Benefit for the year, the
//   percentage and the charge are each rounded down to a whole number
//   (s681C(3)). gov.uk's calculator does not round the Child Benefit down
//   first, so on some incomes it gives £1 more (£430 at £66,000 for one child
//   in 2026/27, where the law gives £429). The tests record where.
//
// It assumes the whole tax year: the same children and, if there is one, the
// same partner throughout, and the Child Benefit paid (not opted out of).

import { adjustedNetIncome } from './adjustedNetIncome.js'
import { DAY } from './dates.js'
import { atLeastZero } from './numbers.js'
import { INCOME_TAX_RATES } from './rates/incomeTax.js'
import { forTaxYear } from './rates/taxYear.js'
import { add, info, part, subtract, total } from './working.js'

const WEEK = 7 * DAY
const toPence = (value) => Math.round(value * 100) / 100
// Whole numbers after a division, without a stored 0.9999... dropping a step.
const wholeDown = (value) => Math.floor(value + 1e-9)

/**
 * How many weeks that start on a Monday fall in a tax year ('2026/27'),
 * from 6 April to 5 April. 2026/27 has 53, because 6 April 2026 and
 * 5 April 2027 are both Mondays.
 */
export function childBenefitWeeks(taxYear) {
  const year = Number(taxYear.slice(0, 4))
  const start = Date.UTC(year, 3, 6)
  const end = Date.UTC(year + 1, 3, 5)
  const firstMonday = start + ((8 - new Date(start).getUTCDay()) % 7) * DAY
  return Math.floor((end - firstMonday) / WEEK) + 1
}

/** Child Benefit for a whole tax year, for a number of children. */
export function childBenefitForYear({ children, taxYear }) {
  const rates = forTaxYear(INCOME_TAX_RATES, taxYear).childBenefit
  const count = Math.floor(atLeastZero(children))
  const weeks = childBenefitWeeks(taxYear)
  const otherChildren = Math.max(0, count - 1)
  const eachWeek =
    count > 0 ? toPence(rates.eldestOrOnlyChild + otherChildren * rates.otherChildren) : 0
  const eldest = count > 0 ? toPence(weeks * rates.eldestOrOnlyChild) : 0
  const others = toPence(weeks * otherChildren * rates.otherChildren)
  return {
    children: count,
    weeks,
    otherChildren,
    rates,
    eachWeek,
    eldest,
    others,
    total: toPence(eldest + others),
  }
}

/**
 * The charge on one person's adjusted net income, for Child Benefit of
 * benefit for the year. percentage is a whole number from 0 to 100.
 */
export function highIncomeChildBenefitCharge({ adjustedNetIncome: income, benefit, taxYear }) {
  const { threshold, taperStep } = forTaxYear(INCOME_TAX_RATES, taxYear).childBenefitCharge
  const over = Math.max(0, atLeastZero(income) - threshold)
  const percentage = Math.min(100, wholeDown(over / taperStep))
  const benefitInPounds = wholeDown(atLeastZero(benefit))
  const charge = wholeDown((percentage * benefitInPounds) / 100)
  return { over, percentage, benefitInPounds, charge }
}

/**
 * Child Benefit and the charge for a household. you and partner are
 * { income, pension, pensionType, giftAid }, with partner null when there is
 * none. claimant ('you' or 'partner') is who gets the Child Benefit, which
 * only matters when both have the same adjusted net income.
 */
export function calculateChildBenefit({
  children,
  you,
  partner = null,
  claimant = 'you',
  taxYear,
}) {
  const rates = forTaxYear(INCOME_TAX_RATES, taxYear).childBenefitCharge
  const benefit = childBenefitForYear({ children, taxYear })
  const yours = adjustedNetIncome({ ...you, taxYear, title: 'Your adjusted net income' })
  const theirs = partner
    ? adjustedNetIncome({ ...partner, taxYear, title: "Your partner's adjusted net income" })
    : null

  // The higher income decides, and the claimant when they are the same.
  let payer = 'you'
  if (theirs) {
    if (theirs.adjustedNetIncome > yours.adjustedNetIncome) payer = 'partner'
    else if (theirs.adjustedNetIncome === yours.adjustedNetIncome) payer = claimant
  }
  const payerIncome = (payer === 'you' ? yours : theirs).adjustedNetIncome
  const charged = highIncomeChildBenefitCharge({
    adjustedNetIncome: payerIncome,
    benefit: benefit.total,
    taxYear,
  })
  const kept = toPence(benefit.total - charged.charge)
  const { threshold, taperStep, fullyRepaidAt } = rates

  const working = [
    part(
      'Child Benefit you keep',
      [
        add('Child Benefit for the year', benefit.total, { unit: 'gbpPence' }),
        subtract('High Income Child Benefit Charge', charged.charge),
      ],
      total('Child Benefit you keep', kept, { unit: 'gbpPence' }),
    ),
    part(
      'Child Benefit for the year',
      [
        add('Eldest or only child', benefit.eldest, {
          unit: 'gbpPence',
          count: benefit.weeks,
          each: benefit.rates.eldestOrOnlyChild,
        }),
        benefit.otherChildren > 0 &&
          add(
            benefit.otherChildren === 1 ? 'The other child' : 'The other children',
            benefit.others,
            {
              unit: 'gbpPence',
              count: benefit.weeks,
              each: toPence(benefit.otherChildren * benefit.rates.otherChildren),
            },
          ),
      ],
      total('Child Benefit for the year', benefit.total, { unit: 'gbpPence' }),
      `Child Benefit counts for each week that starts on a Monday in the tax year. ${taxYear} has ${benefit.weeks}.`,
    ),
    yours.working,
    theirs && theirs.working,
    part(
      'Share of the Child Benefit charged',
      [
        info(
          payer === 'you' ? 'Your adjusted net income' : "Your partner's adjusted net income",
          payerIncome,
          { unit: 'gbpPence' },
        ),
        info('Income over the threshold', charged.over, { unit: 'gbpPence' }),
      ],
      total('Share charged', charged.percentage / 100, { unit: 'percent' }),
      `The charge is 1% for every whole £${taperStep} of adjusted net income over £${threshold.toLocaleString('en-GB')}, up to 100% from £${fullyRepaidAt.toLocaleString('en-GB')}.`,
    ),
    part(
      'High Income Child Benefit Charge',
      [
        add(
          'Share charged of the Child Benefit for the year, in whole pounds',
          (charged.percentage * charged.benefitInPounds) / 100,
          { unit: 'gbpPence', rate: charged.percentage / 100, on: charged.benefitInPounds },
        ),
      ],
      total('High Income Child Benefit Charge', charged.charge, { rounding: 'down' }),
      'The law rounds the Child Benefit for the year, the share charged and the charge down to whole numbers.',
    ),
  ].filter(Boolean)

  return {
    taxYear,
    benefit,
    you: yours,
    partner: theirs,
    payer,
    payerIncome,
    // Over the threshold, so the charge applies, even when it rounds to £0.
    overThreshold: payerIncome > threshold,
    ...charged,
    kept,
    threshold,
    taperStep,
    fullyRepaidAt,
    // The lowest income with a charge of more than £0: one whole step over.
    firstChargedAt: threshold + taperStep,
    working,
  }
}
