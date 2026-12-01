// Checks on the rates tables. Run with: npm test
//
// Every rates file is a table keyed by tax year. These tests make sure that
// adding a new year to one file and forgetting another fails, and that the
// calculators give the same answer for the current year whether or not it is
// passed. The expected values are [own working]: they come from the tables.

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { calculateISAAllowance } from '../isa.js'
import { calculateIncomeTax, calculateNationalInsurance, calculateTakeHome } from '../incomeTax.js'
import { projectLifetimeIsa } from '../lifetimeIsa.js'
import { checkMinimumWage } from '../minimumWage.js'
import { calculateMaternityPay, calculatePaternityPay } from '../parentalPay.js'
import { calculatePayRise } from '../payRise.js'
import { calculateRedundancyPay } from '../redundancy.js'
import { calculateSelfEmployedTax } from '../selfEmployed.js'
import { calculateSharedOwnershipStampDuty, calculateStampDuty } from '../stampDuty.js'
import { calculateStudentLoanRepayment } from '../studentLoans.js'
import { GROWTH_RATES } from './growth.js'
import { INCOME_TAX_RATES } from './incomeTax.js'
import { ISA_RATES } from './isa.js'
import { MILEAGE_RATES } from './mileage.js'
import { MINIMUM_WAGE_RATES } from './minimumWage.js'
import { MORTGAGE_RATES } from './mortgage.js'
import { PARENTAL_PAY_RATES } from './parentalPay.js'
import { PENSION_RATES } from './pensions.js'
import { REDUNDANCY_RATES } from './redundancy.js'
import { SELF_EMPLOYED_RATES } from './selfEmployed.js'
import { STAMP_DUTY_RATES } from './stampDuty.js'
import { STUDENT_LOAN_RATES } from './studentLoans.js'
import {
  ANNOUNCED_TAX_YEARS,
  CURRENT_TAX_YEAR,
  forTaxYear,
  NEXT_TAX_YEAR,
  TAX_YEARS,
} from './taxYear.js'

const tables = {
  GROWTH_RATES,
  INCOME_TAX_RATES,
  ISA_RATES,
  MILEAGE_RATES,
  MINIMUM_WAGE_RATES,
  MORTGAGE_RATES,
  PARENTAL_PAY_RATES,
  PENSION_RATES,
  REDUNDANCY_RATES,
  SELF_EMPLOYED_RATES,
  STAMP_DUTY_RATES,
  STUDENT_LOAN_RATES,
}

test('rates: every table has an entry for every tax year, and no others [own working]', () => {
  // A table may also have an entry for a year whose figures are only partly
  // announced, but only one listed in ANNOUNCED_TAX_YEARS.
  const years = Object.keys(TAX_YEARS)
  for (const [name, table] of Object.entries(tables)) {
    const ownYears = Object.keys(table).filter((year) => !(year in ANNOUNCED_TAX_YEARS))
    assert.deepEqual(ownYears, years, `${name} does not have the same tax years`)
  }
})

test('rates: an announced year comes after the current one and holds only announced figures [own working]', () => {
  for (const year of Object.keys(ANNOUNCED_TAX_YEARS)) {
    assert.ok(!(year in TAX_YEARS), `${year} is in both lists`)
    assert.ok(year > CURRENT_TAX_YEAR, `${year} is not after ${CURRENT_TAX_YEAR}`)
  }
  assert.ok(NEXT_TAX_YEAR in ANNOUNCED_TAX_YEARS)
  // Budget 2026 published the 2027/28 income tax bands, savings figures,
  // National Insurance and Child Benefit, and nothing else this site uses
  // (no Scottish or Welsh rates). The High Income Child Benefit Charge is
  // there too, as the law sets it with no end date. Each part has the same
  // fields as the current year's, apart from the payroll limit, which is not a
  // Budget figure, and the monthly National Insurance thresholds, which Annex A
  // does not give.
  const announced = INCOME_TAX_RATES[NEXT_TAX_YEAR]
  const current = INCOME_TAX_RATES[CURRENT_TAX_YEAR]
  assert.deepEqual(Object.keys(announced), [
    'incomeTax',
    'savingsTax',
    'nationalInsurance',
    'childBenefit',
    'childBenefitCharge',
  ])
  assert.deepEqual(announced.childBenefitCharge, current.childBenefitCharge)
  const currentIncomeTax = Object.keys(current.incomeTax).filter(
    (key) => key !== 'maxShareOfPayTaken',
  )
  assert.deepEqual(Object.keys(announced.incomeTax), currentIncomeTax)
  assert.deepEqual(Object.keys(announced.savingsTax), Object.keys(current.savingsTax))
  assert.deepEqual(Object.keys(announced.nationalInsurance), Object.keys(current.nationalInsurance))
  assert.deepEqual(Object.keys(announced.nationalInsurance.byPayPeriod), ['weekly'])
  assert.deepEqual(
    Object.keys(announced.nationalInsurance.byPayPeriod.weekly),
    Object.keys(current.nationalInsurance.byPayPeriod.weekly),
  )
  assert.deepEqual(Object.keys(announced.childBenefit), Object.keys(current.childBenefit))
  // Mileage rates for 2027/28 are known in full: the car and van rates were
  // announced, and the others are set in law from 2026/27 onwards.
  const mileageNext = MILEAGE_RATES[NEXT_TAX_YEAR]
  const mileageNow = MILEAGE_RATES[CURRENT_TAX_YEAR]
  assert.deepEqual(Object.keys(mileageNext), Object.keys(mileageNow))
  for (const kind of Object.keys(mileageNow)) {
    assert.deepEqual(Object.keys(mileageNext[kind]), Object.keys(mileageNow[kind]), kind)
  }
  const withNextYear = ['INCOME_TAX_RATES', 'MILEAGE_RATES']
  for (const [name, table] of Object.entries(tables)) {
    if (!withNextYear.includes(name)) {
      assert.ok(!(NEXT_TAX_YEAR in table), `${name} has ${NEXT_TAX_YEAR}`)
    }
  }
})

test('rates: savings rates match the main rates in 2026/27 and are 4 points higher in 2027/28 [gov.uk]', () => {
  // Budget 2026 overview of tax legislation and rates, Annex A, checked on
  // 30 October 2026: savings basic, higher and additional rates of 20%, 40%
  // and 45% in 2026 to 2027, and 24%, 44% and 49% in 2027 to 2028.
  const { incomeTax, savingsTax } = INCOME_TAX_RATES['2026/27']
  assert.deepEqual(savingsTax.rates, {
    basic: incomeTax.basicRate,
    higher: incomeTax.higherRate,
    additional: incomeTax.additionalRate,
  })
  assert.deepEqual(INCOME_TAX_RATES['2027/28'].savingsTax.rates, {
    basic: 0.24,
    higher: 0.44,
    additional: 0.49,
  })
})

test('rates: Child Benefit a week in 2026/27 and 2027/28 [gov.uk]', () => {
  // Budget 2026 overview of tax legislation and rates, Annex A (updated
  // 5 November 2026), "Child Benefit (£ per week)", checked on 1 December
  // 2026: eldest or only child £27.05 and £28.00, other children £17.90 and
  // £18.55.
  assert.deepEqual(INCOME_TAX_RATES['2026/27'].childBenefit, {
    eldestOrOnlyChild: 27.05,
    otherChildren: 17.9,
  })
  assert.deepEqual(INCOME_TAX_RATES['2027/28'].childBenefit, {
    eldestOrOnlyChild: 28,
    otherChildren: 18.55,
  })
})

test('rates: the High Income Child Benefit Charge threshold and taper [gov.uk]', () => {
  // gov.uk's High Income Child Benefit Charge overview and ITEPA 2003 s681C on
  // legislation.gov.uk, both read on 1 December 2026: "1% of your Child Benefit
  // for every £200 you earn over £60,000", and all of it over £80,000 (L is
  // £60,000 and X is £200 in s681C(2)).
  for (const year of ['2026/27', '2027/28']) {
    const charge = INCOME_TAX_RATES[year].childBenefitCharge
    assert.deepEqual(charge, { threshold: 60000, taperStep: 200, fullyRepaidAt: 80000 }, year)
    assert.equal(charge.threshold + 100 * charge.taperStep, charge.fullyRepaidAt, year)
  }
})

test('rates: employee National Insurance in 2026/27 and 2027/28 [gov.uk]', () => {
  // Annex A (updated 5 November 2026), "Employee and employer Class 1 rates
  // and thresholds (£ per week)" and the primary rates, checked on 1 December
  // 2026: LEL £129 and £133, PT £242 and £242, UEL £967 and £967, 8% and 2% in
  // both years. The yearly primary threshold stays aligned with the £12,570
  // Personal Allowance and the upper earnings limit with the £50,270 higher
  // rate threshold until 5 April 2031 (the policy paper on maintaining the
  // thresholds, 26 November 2025).
  const now = INCOME_TAX_RATES['2026/27'].nationalInsurance
  const next = INCOME_TAX_RATES['2027/28'].nationalInsurance
  assert.deepEqual(now.byPayPeriod.weekly, {
    lowerEarningsLimit: 129,
    primaryThreshold: 242,
    upperEarningsLimit: 967,
  })
  assert.deepEqual(next.byPayPeriod.weekly, {
    lowerEarningsLimit: 133,
    primaryThreshold: 242,
    upperEarningsLimit: 967,
  })
  for (const year of [now, next]) {
    assert.deepEqual(
      [year.primaryThreshold, year.upperEarningsLimit, year.mainRate, year.upperRate],
      [12570, 50270, 0.08, 0.02],
    )
  }
  assert.equal(next.primaryThreshold, INCOME_TAX_RATES['2027/28'].incomeTax.personalAllowance)
  assert.equal(next.upperEarningsLimit, INCOME_TAX_RATES['2027/28'].incomeTax.basicRateLimit)
  // The mileage calculator's note says the 2027/28 figures are the same as
  // 2026/27's for every yearly threshold and rate.
  for (const key of ['primaryThreshold', 'upperEarningsLimit', 'mainRate', 'upperRate']) {
    assert.equal(next[key], now[key], key)
  }
  // The weekly lower earnings limit is the one statutory parental pay uses.
  assert.equal(
    now.byPayPeriod.weekly.lowerEarningsLimit,
    PARENTAL_PAY_RATES['2026/27'].lowerEarningsLimit,
  )
})

test('rates: mileage rates for 2026/27 and 2027/28 [gov.uk]', () => {
  // EIM31240 (2026-2027 onwards: 55p then 25p, 24p, 20p), EIM31405 (5p a
  // passenger) and the Budget 2026 overview of tax legislation and rates,
  // paragraph 2.7 (25p to 35p above 10,000 miles from 6 April 2027), checked
  // on 30 October 2026.
  assert.deepEqual(MILEAGE_RATES['2026/27'], {
    carOrVan: { firstMiles: 10000, firstMilesRate: 0.55, laterMilesRate: 0.25 },
    motorcycle: { rate: 0.24 },
    bicycle: { rate: 0.2 },
    passenger: { rate: 0.05 },
  })
  assert.deepEqual(MILEAGE_RATES['2027/28'], {
    carOrVan: { firstMiles: 10000, firstMilesRate: 0.55, laterMilesRate: 0.35 },
    motorcycle: { rate: 0.24 },
    bicycle: { rate: 0.2 },
    passenger: { rate: 0.05 },
  })
})

test('rates: tax years are written 2026/27 and the current one is listed [own working]', () => {
  for (const year of Object.keys(TAX_YEARS)) {
    assert.match(year, /^\d{4}\/\d{2}$/)
    const [start, end] = year.split('/').map(Number)
    assert.equal((start + 1) % 100, end, `${year} is not one year`)
  }
  assert.ok(CURRENT_TAX_YEAR in TAX_YEARS)
})

test('rates: asking for a tax year with no figures fails, rather than using the wrong ones [own working]', () => {
  assert.throws(
    () => forTaxYear(INCOME_TAX_RATES, '2019/20'),
    /no figures for the 2019\/20 tax year/,
  )
  assert.throws(() => calculateTakeHome(35000, { taxYear: '2019/20' }), /2019\/20/)
})

test('rates: each calculator gives the same answer with the current tax year passed [own working]', () => {
  const taxYear = CURRENT_TAX_YEAR
  const same = (withYear, without) => assert.deepEqual(withYear, without)
  same(
    calculateIncomeTax(60000, { scottish: true, taxYear }),
    calculateIncomeTax(60000, { scottish: true }),
  )
  same(calculateNationalInsurance(60000, { taxYear }), calculateNationalInsurance(60000))
  same(calculateTakeHome(110000, { taxYear }), calculateTakeHome(110000))
  same(
    calculateStudentLoanRepayment({
      grossAnnual: 40000,
      plan: 'plan2',
      hasPostgraduateLoan: true,
      taxYear,
    }),
    calculateStudentLoanRepayment({ grossAnnual: 40000, plan: 'plan2', hasPostgraduateLoan: true }),
  )
  same(
    calculateISAAllowance({ cashISA: 5000, stocksISA: 5000, lisa: 4000, age: 28, taxYear }),
    calculateISAAllowance({ cashISA: 5000, stocksISA: 5000, lisa: 4000, age: 28 }),
  )
  same(
    checkMinimumWage({ age: 22, hourlyRate: 11.5, isApprentice: false, taxYear }),
    checkMinimumWage({ age: 22, hourlyRate: 11.5, isApprentice: false }),
  )
  same(
    calculateRedundancyPay({ age: 45, yearsOfService: 10, weeklyPay: 600, taxYear }),
    calculateRedundancyPay({ age: 45, yearsOfService: 10, weeklyPay: 600 }),
  )
  same(calculateStampDuty({ price: 300000, taxYear }), calculateStampDuty({ price: 300000 }))
  const sharedOwnership = { marketValue: 400000, sharePercent: 40, leaseYears: 990 }
  same(
    calculateSharedOwnershipStampDuty({ ...sharedOwnership, taxYear }),
    calculateSharedOwnershipStampDuty(sharedOwnership),
  )
  same(
    calculateSelfEmployedTax({ income: 35000, expenses: 5000, employmentIncome: 20000, taxYear }),
    calculateSelfEmployedTax({ income: 35000, expenses: 5000, employmentIncome: 20000 }),
  )
  same(
    calculatePayRise({ currentSalary: 45000, newSalary: 55000, pensionPercent: 5, taxYear }),
    calculatePayRise({ currentSalary: 45000, newSalary: 55000, pensionPercent: 5 }),
  )
  same(
    projectLifetimeIsa({ age: 30, contribution: 200, growthPercent: 4, purchaseAge: 35, taxYear }),
    projectLifetimeIsa({ age: 30, contribution: 200, growthPercent: 4, purchaseAge: 35 }),
  )
  const maternity = { dueDate: '2027-03-01', averageWeeklyEarnings: 600, workedContinuously: true }
  same(calculateMaternityPay({ ...maternity, taxYear }), calculateMaternityPay(maternity))
  same(calculatePaternityPay({ ...maternity, taxYear }), calculatePaternityPay(maternity))
})
