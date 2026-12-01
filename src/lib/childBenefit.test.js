// Tests for the Child Benefit calculator (childBenefit.js) and adjusted net
// income (adjustedNetIncome.js). Run with: npm test
//
// Each test name says where its expected values came from:
//   [gov.uk]      gov.uk's Child Benefit tax calculator, run on 1 December 2026
//                 with made-up figures (whole tax year, 2026 to 2027), or a
//                 worked example on gov.uk, checked that day
//   [own working] worked out by hand from ITEPA 2003 s681B to s681H
//
// The law rounds the Child Benefit for the year down to the pound before the
// percentage is taken (s681C(3)). gov.uk's calculator takes the percentage of
// the Child Benefit with its pence, so on some incomes it gives £1 more. Those
// incomes are tested as [own working], with gov.uk's figure in the comment.
//
// https://www.gov.uk/child-benefit-tax-calculator
// https://www.gov.uk/guidance/adjusted-net-income
// https://www.legislation.gov.uk/ukpga/2003/1/part/10/chapter/8

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { adjustedNetIncome, grossedUp } from './adjustedNetIncome.js'
import {
  calculateChildBenefit,
  childBenefitForYear,
  childBenefitWeeks,
  highIncomeChildBenefitCharge,
} from './childBenefit.js'
import { calculateTakeHomePay } from './takeHome.js'

const near = (actual, expected, message) =>
  assert.ok(
    Math.abs(actual - expected) < 0.005,
    `${message ?? ''} got ${actual}, expected ${expected}`,
  )

const NOW = '2026/27'
const NEXT = '2027/28'

// One person with this adjusted net income, no partner, in 2026/27.
const single = (income, children = 1, taxYear = NOW) =>
  calculateChildBenefit({ children, you: { income }, taxYear })

test('child benefit [own working] 2026/27 has 53 weeks that start on a Monday, 2027/28 has 52', () => {
  // 6 April 2026 and 5 April 2027 are both Mondays. 2027/28 runs from Monday
  // 12 April 2027 to Monday 3 April 2028.
  assert.equal(childBenefitWeeks(NOW), 53)
  assert.equal(childBenefitWeeks(NEXT), 52)
  // A check against counting the days one by one.
  for (const year of [2024, 2025, 2026, 2027, 2028, 2029, 2030, 2031, 2032]) {
    let mondays = 0
    for (let time = Date.UTC(year, 3, 6); time <= Date.UTC(year + 1, 3, 5); time += 86400000) {
      if (new Date(time).getUTCDay() === 1) mondays += 1
    }
    const taxYear = `${year}/${String((year + 1) % 100).padStart(2, '0')}`
    assert.equal(childBenefitWeeks(taxYear), mondays, taxYear)
  }
})

test('child benefit [gov.uk] Child Benefit for the year in 2026/27', () => {
  // gov.uk's calculator: "The child benefit received is £1,433.65" for one
  // child, £2,382.35 for two, £3,331.05 for three and £19,458.95 for twenty.
  for (const [children, expected] of [
    [1, 1433.65],
    [2, 2382.35],
    [3, 3331.05],
    [20, 19458.95],
  ]) {
    near(childBenefitForYear({ children, taxYear: NOW }).total, expected, `${children}`)
  }
  const one = childBenefitForYear({ children: 1, taxYear: NOW })
  assert.equal(one.weeks, 53)
  near(one.eachWeek, 27.05)
  near(childBenefitForYear({ children: 3, taxYear: NOW }).eachWeek, 62.85)
})

test('child benefit [own working] Child Benefit for the year in 2027/28', () => {
  // 52 weeks at the 2027/28 rates in Annex A, £28.00 and £18.55, which
  // HMRC's rates page marks provisional.
  near(childBenefitForYear({ children: 1, taxYear: NEXT }).total, 1456)
  near(childBenefitForYear({ children: 2, taxYear: NEXT }).total, 2420.6)
  near(childBenefitForYear({ children: 3, taxYear: NEXT }).total, 3385.2)
  near(childBenefitForYear({ children: 2, taxYear: NEXT }).eachWeek, 46.55)
})

test('child benefit [gov.uk] no charge up to £60,199, one child', () => {
  // gov.uk: "There is no tax charge if your income is below £60,200" for
  // £0, £60,000 and £60,199.
  for (const income of [0, 60000, 60199]) {
    const r = single(income)
    assert.equal(r.charge, 0, `${income}`)
    near(r.kept, 1433.65, `${income}`)
  }
  assert.equal(single(60000).overThreshold, false)
  // Over £60,000 the charge applies, but 1% is not reached until £60,200.
  assert.equal(single(60199).overThreshold, true)
  assert.equal(single(60199).percentage, 0)
})

test('child benefit [gov.uk] the charge for one child where the law and gov.uk agree', () => {
  // gov.uk's estimated tax charge to pay, for one child in 2026 to 2027.
  for (const [income, percentage, charge] of [
    [60200, 1, 14],
    [60400, 2, 28],
    [70000, 50, 716],
    [80000, 100, 1433],
    [85000, 100, 1433],
    [1000000, 100, 1433],
  ]) {
    const r = single(income)
    assert.equal(r.percentage, percentage, `${income}`)
    assert.equal(r.charge, charge, `${income}`)
  }
})

test('child benefit [gov.uk] the charge for two, three and twenty children where they agree', () => {
  for (const [children, income, charge] of [
    [2, 70000, 1191],
    [2, 79999, 2358],
    [2, 80000, 2382],
    [3, 61000, 166],
    [3, 70000, 1665],
    [3, 79999, 3297],
  ]) {
    assert.equal(single(income, children).charge, charge, `${children} at ${income}`)
  }
})

test('child benefit [own working] where the law gives £1 less than gov.uk', () => {
  // s681C(3) rounds the Child Benefit for the year down to £1,433 (one child)
  // or £19,458 (twenty) before the percentage is taken. gov.uk's calculator
  // takes the percentage of £1,433.65 or £19,458.95 and rounds that down,
  // giving £430, £1,075, £1,419 and £19,264.
  for (const [children, income, percentage, charge] of [
    [1, 66000, 30, 429], // 30% of £1,433 is £429.90
    [1, 75100, 75, 1074], // 75% of £1,433 is £1,074.75
    [1, 79999, 99, 1418], // 99% of £1,433 is £1,418.67
    [20, 79999, 99, 19263], // 99% of £19,458 is £19,263.42
  ]) {
    const r = single(income, children)
    assert.equal(r.benefitInPounds, Math.floor(r.benefit.total))
    assert.equal(r.percentage, percentage, `${children} at ${income}`)
    assert.equal(r.charge, charge, `${children} at ${income}`)
  }
})

test('child benefit [own working] the boundaries of the taper', () => {
  // A penny under each step stays on the step below.
  assert.equal(single(60199.99).percentage, 0)
  assert.equal(single(60200).percentage, 1)
  assert.equal(single(79999.99).percentage, 99)
  assert.equal(single(80000).percentage, 100)
  assert.equal(single(80000.01).percentage, 100)
  // From £80,000 the charge is the whole Child Benefit in pounds, and the
  // pence are kept.
  near(single(80000).kept, 0.65)
  near(single(5_000_000).kept, 0.65)
  // Every step: 1% for every whole £200, rounded down to the pound.
  for (let step = 0; step <= 100; step += 1) {
    const r = single(60000 + step * 200)
    assert.equal(r.percentage, step)
    assert.equal(r.charge, Math.floor((step * 1433) / 100), `step ${step}`)
  }
  // The threshold and the point the charge takes all of it.
  const r = single(70000)
  assert.equal(r.threshold, 60000)
  assert.equal(r.firstChargedAt, 60200)
  assert.equal(r.fullyRepaidAt, 80000)
})

test('child benefit [own working] the charge in 2027/28', () => {
  // 52 weeks: £1,456.00 for one child, £2,420.60 for two.
  assert.equal(single(70000, 1, NEXT).charge, 728)
  assert.equal(single(79999, 1, NEXT).charge, 1441) // 99% of £1,456 is £1,441.44
  assert.equal(single(80000, 1, NEXT).charge, 1456)
  near(single(80000, 1, NEXT).kept, 0)
  assert.equal(single(65000, 2, NEXT).charge, 605) // 25% of £2,420 is £605
  assert.equal(single(60199, 2, NEXT).charge, 0)
})

test('child benefit [gov.uk] Clara: pension contributions and Gift Aid lower adjusted net income', () => {
  // gov.uk's adjusted net income guidance: taxable income of £70,000,
  // pension contributions of £4,750 paid without tax relief, so net income of
  // £65,250, and £1,000 of Gift Aid, so £1,250 off: £64,000.
  const r = adjustedNetIncome({
    income: 70000,
    pension: 4750,
    pensionType: 'netPay',
    giftAid: 1000,
    taxYear: NOW,
  })
  near(r.adjustedNetIncome, 64000)
  near(r.giftAidOff, 1250)
  near(grossedUp(1, NOW), 1.25)
})

test('child benefit [gov.uk] deductions on gov.uk calculator are grossed up', () => {
  // gov.uk's calculator asks for "the amount you actually paid, not the
  // grossed-up amount" for pension contributions not paid from salary and for
  // Gift Aid, then takes off £1.25 for each £1.
  for (const [children, income, paid, ani, charge] of [
    [1, 70000, 4000, 65000, 358],
    [1, 70000, 1000, 68750, 616],
    [1, 64000, 3200, 60000, 0],
    [1, 64000, 3199, 60001.25, 0],
    [1, 85000, 4000, 80000, 1433],
    [2, 72000, 2000, 69500, 1119],
  ]) {
    for (const you of [
      { income, pension: paid, pensionType: 'reliefAtSource' },
      { income, giftAid: paid },
    ]) {
      const r = calculateChildBenefit({ children, you, taxYear: NOW })
      near(r.you.adjustedNetIncome, ani, `${income} less ${paid}`)
      assert.equal(r.charge, charge, `${income} less ${paid}`)
    }
  }
})

test('child benefit [own working] salary sacrifice and net pay come off as they are', () => {
  for (const pensionType of ['salarySacrifice', 'netPay']) {
    const r = calculateChildBenefit({
      children: 1,
      you: { income: 70000, pension: 5000, pensionType },
      taxYear: NOW,
    })
    near(r.you.adjustedNetIncome, 65000, pensionType)
    assert.equal(r.charge, 358, pensionType)
  }
})

test('child benefit [own working] adjusted net income is the same as the take-home pay calculator gives', () => {
  // The take-home calculator takes the total going into a relief at source
  // pension, with HMRC's top-up. Here it is what was paid, grossed up.
  for (const pay of [30000, 59000, 62500, 75000, 120000]) {
    for (const pensionType of ['salarySacrifice', 'netPay', 'reliefAtSource']) {
      for (const paid of [0, 1600, 4000]) {
        const intoPot = pensionType === 'reliefAtSource' ? grossedUp(paid, NOW) : paid
        const takeHome = calculateTakeHomePay({ pay, pensionType, pensionYearlyAmount: intoPot })
        const here = adjustedNetIncome({ income: pay, pension: paid, pensionType, taxYear: NOW })
        near(here.adjustedNetIncome, takeHome.adjustedNetIncome, `${pay} ${pensionType} ${paid}`)
      }
    }
  }
})

test('child benefit [own working] the partner with the higher adjusted net income pays', () => {
  const r = calculateChildBenefit({
    children: 2,
    you: { income: 45000 },
    partner: { income: 70000 },
    taxYear: NOW,
  })
  assert.equal(r.payer, 'partner')
  assert.equal(r.charge, 1191) // 50% of £2,382
  // The other way round.
  const swapped = calculateChildBenefit({
    children: 2,
    you: { income: 70000 },
    partner: { income: 45000 },
    taxYear: NOW,
  })
  assert.equal(swapped.payer, 'you')
  assert.equal(swapped.charge, 1191)
  // Both over the threshold: only the higher one pays, on their own income.
  const both = calculateChildBenefit({
    children: 1,
    you: { income: 65000 },
    partner: { income: 75000 },
    taxYear: NOW,
  })
  assert.equal(both.payer, 'partner')
  assert.equal(both.percentage, 75)
  assert.equal(both.charge, 1074)
})

test('child benefit [own working] a pension can change which partner pays', () => {
  // £72,000 and £68,000: a £6,000 salary sacrifice takes the first to £66,000,
  // under the other, who then pays on £68,000 (40%).
  const r = calculateChildBenefit({
    children: 1,
    you: { income: 72000, pension: 6000, pensionType: 'salarySacrifice' },
    partner: { income: 68000 },
    taxYear: NOW,
  })
  assert.equal(r.payer, 'partner')
  assert.equal(r.percentage, 40)
  assert.equal(r.charge, 573) // 40% of £1,433 is £573.20
})

test('child benefit [own working] equal incomes: the one who gets the Child Benefit pays', () => {
  for (const claimant of ['you', 'partner']) {
    const r = calculateChildBenefit({
      children: 1,
      you: { income: 70000 },
      partner: { income: 70000 },
      claimant,
      taxYear: NOW,
    })
    assert.equal(r.payer, claimant)
    assert.equal(r.charge, 716)
  }
})

test('child benefit [own working] couples both at or under the threshold pay nothing', () => {
  for (const [a, b] of [
    [60000, 60000],
    [59000, 60000],
    [30000, 0],
    [60199, 60199],
  ]) {
    const r = calculateChildBenefit({
      children: 3,
      you: { income: a },
      partner: { income: b },
      taxYear: NOW,
    })
    assert.equal(r.charge, 0, `${a} and ${b}`)
    near(r.kept, 3331.05, `${a} and ${b}`)
  }
  // Together over £120,000 makes no difference: the incomes are not added up.
  const r = calculateChildBenefit({
    children: 1,
    you: { income: 60000 },
    partner: { income: 60000 },
    taxYear: NOW,
  })
  assert.equal(r.charge, 0)
})

test('child benefit [own working] blank, negative and very large inputs', () => {
  // Blank and negative incomes, pensions and Gift Aid count as nothing.
  for (const income of [NaN, -5, 0]) {
    const r = calculateChildBenefit({
      children: 1,
      you: { income, pension: -10, giftAid: NaN },
      partner: { income: NaN },
      taxYear: NOW,
    })
    assert.equal(r.charge, 0)
    near(r.you.adjustedNetIncome, 0)
  }
  // A pension or Gift Aid bigger than the income cannot take it below zero.
  const big = adjustedNetIncome({ income: 10000, pension: 20000, giftAid: 5000, taxYear: NOW })
  near(big.adjustedNetIncome, 0)
  near(big.pensionOff, 10000)
  near(big.giftAidOff, 0)
  // £1 billion: the whole Child Benefit in pounds, and no figure that is not a number.
  const r = calculateChildBenefit({ children: 20, you: { income: 1e9 }, taxYear: NOW })
  assert.equal(r.charge, 19458)
  near(r.kept, 0.95)
  // No children gives no Child Benefit and so no charge.
  const none = single(100000, 0)
  assert.equal(none.benefit.total, 0)
  assert.equal(none.charge, 0)
})

test('child benefit [own working] a charge on its own, without a household', () => {
  const r = highIncomeChildBenefitCharge({
    adjustedNetIncome: 70000,
    benefit: 1433.65,
    taxYear: NOW,
  })
  assert.deepEqual(r, { over: 10000, percentage: 50, benefitInPounds: 1433, charge: 716 })
})
