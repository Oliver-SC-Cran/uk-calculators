// Adjusted net income: the figure HMRC uses for the High Income Child Benefit
// Charge and the Personal Allowance taper. gov.uk's "Personal Allowances:
// adjusted net income" (updated 30 May 2025) works it out as taxable income,
// less pension contributions paid gross, less £1.25 for each £1 of Gift Aid
// and of pension contributions that had basic rate relief taken off already
// (relief at source). gov.uk's Child Benefit tax calculator asks for salary
// "with pension contributions under net pay arrangements deducted" (read on
// 1 December 2026), and salary sacrifice lowers the pay itself, so both of
// those come off as they are.
//
// This gives the same adjusted net income as the take-home pay calculator
// (calculateTakeHomePay, through pensionContributions in pensions.js), which a
// test in childBenefit.test.js checks for each kind of pension. It is a
// separate function because it takes what someone pays into a relief at
// source pension, not the total with HMRC's top-up, and because it works for
// 2027/28, which has no minimum wage rates yet for the salary sacrifice check.

import { atLeastZero } from './numbers.js'
import { INCOME_TAX_RATES } from './rates/incomeTax.js'
import { forTaxYear } from './rates/taxYear.js'
import { add, part, subtract, total } from './working.js'

/**
 * What HMRC counts for an amount paid with basic rate relief already given:
 * £1 of Gift Aid, or £1 paid into a relief at source pension, counts as
 * £1.25 while the basic rate is 20%.
 */
export function grossedUp(amount, taxYear) {
  const { basicRate } = forTaxYear(INCOME_TAX_RATES, taxYear).incomeTax
  return amount / (1 - basicRate)
}

/**
 * One person's adjusted net income for a year. income is their pay before tax
 * and before any workplace pension comes off, plus their other taxable income.
 * pension is what they pay in a year: for salary sacrifice the pay given up,
 * for a net pay arrangement what comes off their pay, and for relief at
 * source (including a personal pension) what they pay from their own money.
 * giftAid is what they gave. Nothing can take it below zero.
 */
export function adjustedNetIncome({
  income,
  pension = 0,
  pensionType = 'salarySacrifice',
  giftAid = 0,
  taxYear,
  title = 'Your adjusted net income',
}) {
  const gross = atLeastZero(income)
  const paid = atLeastZero(pension)
  const pensionCounts = pensionType === 'reliefAtSource' ? grossedUp(paid, taxYear) : paid
  const pensionOff = Math.min(gross, pensionCounts)
  const giftAidOff = Math.min(gross - pensionOff, grossedUp(atLeastZero(giftAid), taxYear))
  const result = gross - pensionOff - giftAidOff
  const grossesUp = giftAidOff > 0 || (pensionType === 'reliefAtSource' && pensionOff > 0)
  return {
    income: gross,
    pensionOff,
    giftAidOff,
    adjustedNetIncome: result,
    working: part(
      title,
      [
        add('Income before tax', gross, { unit: 'gbpPence' }),
        pensionOff > 0 &&
          subtract(
            pensionType === 'reliefAtSource'
              ? 'Pension contributions, with the basic rate relief added'
              : 'Pension contributions',
            pensionOff,
            { unit: 'gbpPence' },
          ),
        giftAidOff > 0 &&
          subtract('Gift Aid donations, with the basic rate relief added', giftAidOff, {
            unit: 'gbpPence',
          }),
      ],
      total('Adjusted net income', result, { unit: 'gbpPence' }),
      grossesUp
        ? `Gift Aid and pension contributions paid with basic rate relief count at £${grossedUp(1, taxYear).toFixed(2)} for every £1 paid.`
        : undefined,
    ),
  }
}
