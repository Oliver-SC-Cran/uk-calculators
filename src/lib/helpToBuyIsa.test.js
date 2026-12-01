// Tests for the Help to Buy ISA calculator. Run with: npm test
//
// Each test name says where its expected values came from:
//   [gov.uk]      gov.uk's Help to Buy ISA page (its example table, the monthly
//                 limit and the price limits), and HM Treasury's scheme outline on
//                 gov.uk (£50 of bonus for every £200 saved), checked on 1 December 2026
//   [own working] worked out by hand from those rules
//
// https://www.gov.uk/help-to-buy-isa
// https://www.gov.uk/government/publications/help-to-buy-isa

import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  balanceForMostBonus,
  balanceForSmallestBonus,
  bonusOn,
  projectHelpToBuyIsa,
} from './helpToBuyIsa.js'
import { HELP_TO_BUY_ISA } from './rates/isa.js'

const near = (actual, expected, message) =>
  assert.ok(
    Math.abs(actual - expected) < 0.005,
    `${message ?? ''} got ${actual}, expected ${expected}`,
  )

const TODAY = '2026-12-01'
// Buying this month, so the balance is what is in the account now.
const now = (settings) =>
  projectHelpToBuyIsa({ today: TODAY, buyMonth: '2026-12', homePrice: 200000, ...settings })
const later = (settings) =>
  projectHelpToBuyIsa({ today: TODAY, buyMonth: '2027-12', homePrice: 200000, ...settings })

test("Help to Buy ISA [gov.uk] every row of gov.uk's example table", () => {
  // "Your savings | Government payment | Total"
  for (const [savings, payment, sum] of [
    [1600, 400, 2000], // "£1,600 (minimum)"
    [4000, 1000, 5000],
    [12000, 3000, 15000], // "£12,000 (maximum)"
  ]) {
    const result = now({ currentBalance: savings })
    assert.equal(result.closingBalance, savings)
    assert.equal(result.bonus, payment, `bonus on ${savings}`)
    assert.equal(result.towardsHome, sum, `total on ${savings}`)
  }
  assert.equal(balanceForSmallestBonus(), 1600)
  assert.equal(balanceForMostBonus(), 12000)
})

test('Help to Buy ISA [gov.uk] £50 of bonus for every £200 saved, up to £3,000', () => {
  // HM Treasury's scheme outline: "for every £200 saved, the government will be
  // contributing a bonus of £50", capped at £3,000 on £12,000.
  for (const count of [8, 9, 20, 60]) {
    assert.equal(bonusOn(count * 200), count * 50, `${count} payments of £200`)
  }
  assert.equal(bonusOn(61 * 200), 3000)
})

test('Help to Buy ISA [gov.uk] up to £200 a month', () => {
  // "You can pay in up to £200 each month." More is held to £200.
  const result = later({ monthlyPayment: 250 })
  assert.equal(result.payment, 200)
  assert.equal(result.paidIn, 11 * 200)
})

test('Help to Buy ISA [gov.uk] the price limits, outside and in London', () => {
  // "a purchase price of up to £250,000 (or up to £450,000 in London)"
  const at = (homePrice, inLondon) => now({ currentBalance: 4000, homePrice, inLondon })
  assert.equal(at(250000, false).bonus, 1000)
  assert.equal(at(250000.01, false).bonus, 0)
  assert.equal(at(250000.01, false).overPriceCap, true)
  assert.equal(at(450000, true).bonus, 1000)
  assert.equal(at(450000.01, true).bonus, 0)
  assert.equal(at(300000, true).bonus, 1000)
  assert.equal(at(300000, false).bonus, 0)
  // A price left blank is not checked.
  assert.equal(at(0, false).priceChecked, false)
  assert.equal(at(0, false).bonus, 1000)
})

test('Help to Buy ISA [own working] the smallest and the largest bonus', () => {
  const just = now({ currentBalance: 1599.99 })
  assert.equal(just.bonus, 0)
  assert.equal(just.underMinimum, true)
  near(just.shortOfMinimum, 0.01)
  assert.equal(just.towardsHome, 1599.99)

  assert.equal(now({ currentBalance: 1600 }).bonus, 400)
  assert.equal(now({ currentBalance: 11999.99 }).bonus, 3000) // £2,999.9975 to the penny
  assert.equal(now({ currentBalance: 11999.96 }).bonus, 2999.99)

  const over = now({ currentBalance: 12000.01 })
  assert.equal(over.bonus, 3000)
  near(over.overMostBonusBalance, 0.01)

  const huge = now({ currentBalance: 1_000_000_000 })
  assert.equal(huge.bonus, 3000)
  assert.equal(huge.cappedAtMost, true)
  assert.equal(huge.towardsHome, 1_000_003_000)
})

test('Help to Buy ISA [own working] the bonus is to the penny, with half a penny rounded up', () => {
  assert.equal(bonusOn(1600.02), 400.01) // £400.005
  assert.equal(bonusOn(1600.01), 400) // £400.0025
  assert.equal(bonusOn(1600.03), 400.01) // £400.0075
})

test('Help to Buy ISA [own working] payments stop after November 2029', () => {
  const buying = (buyMonth) =>
    projectHelpToBuyIsa({ today: TODAY, buyMonth, currentBalance: 1000, monthlyPayment: 200 })
  // January 2027 to October 2029, the month before buying.
  const november = buying('2029-11')
  assert.equal(november.payments, 34)
  assert.equal(november.lastPaidMonth, '2029-10')
  assert.equal(november.paymentsEnded, false)
  // January 2027 to November 2029, the last month for payments.
  const december = buying('2029-12')
  assert.equal(december.payments, 35)
  assert.equal(december.lastPaidMonth, HELP_TO_BUY_ISA.lastPaymentMonth)
  assert.equal(december.paymentsEnded, false)
  const january = buying('2030-01')
  assert.equal(january.payments, 35)
  assert.equal(january.paymentsEnded, true)
  assert.equal(january.closingBalance, 1000 + 35 * 200)
})

test('Help to Buy ISA [own working] no bonus after November 2030', () => {
  const buying = (buyMonth) => projectHelpToBuyIsa({ today: TODAY, buyMonth, currentBalance: 5000 })
  assert.equal(buying(HELP_TO_BUY_ISA.lastBuyingMonth).bonus, 1250)
  assert.equal(buying('2030-11').tooLate, false)
  const december = buying('2030-12')
  assert.equal(december.tooLate, true)
  assert.equal(december.bonus, 0)
  assert.equal(december.towardsHome, 5000)
  assert.equal(buying('2035-06').bonus, 0)
})

test('Help to Buy ISA [own working] buying this month, next month, or in the past', () => {
  const thisMonth = now({ currentBalance: 3000, monthlyPayment: 200, ratePercent: 5 })
  assert.equal(thisMonth.months, 0)
  assert.equal(thisMonth.payments, 0)
  assert.equal(thisMonth.closingBalance, 3000)

  const next = projectHelpToBuyIsa({
    today: '2026-12-31',
    buyMonth: '2027-01',
    currentBalance: 3000,
    monthlyPayment: 200,
    ratePercent: 5,
  })
  // A month's interest and no payment: the account closes before you buy.
  assert.equal(next.payments, 0)
  near(next.closingBalance, 3000 * 1.05 ** (1 / 12))

  const past = projectHelpToBuyIsa({ today: TODAY, buyMonth: '2026-11', currentBalance: 3000 })
  assert.equal(past.inPast, true)
  assert.equal(past.bonus, 0)
})

test('Help to Buy ISA [own working] a year of interest comes to the rate entered', () => {
  const result = later({ currentBalance: 10000, ratePercent: 3 })
  assert.equal(result.closingBalance, 10300)
  near(result.interest, 300)
  assert.equal(result.bonus, 2575)
})

test('Help to Buy ISA [own working] the balance matches the savings formula', () => {
  // B(1 + g)^n plus payments at the start of months 1 to p, each growing to the
  // end of month n: P(1 + g)^(n - p)((1 + g)^p - 1) / g.
  for (const [balance, payment, rate, buyMonth] of [
    [0, 200, 4, '2029-06'],
    [2500, 150, 2.5, '2030-03'],
    [8000, 200, 6, '2028-01'],
    [1234.56, 75.5, 1, '2030-11'],
  ]) {
    const result = projectHelpToBuyIsa({
      today: TODAY,
      buyMonth,
      currentBalance: balance,
      monthlyPayment: payment,
      ratePercent: rate,
    })
    const g = (1 + rate / 100) ** (1 / 12) - 1
    const n = result.months
    const p = result.payments
    const expected =
      balance * (1 + g) ** n + (payment * (1 + g) ** (n - p) * ((1 + g) ** p - 1)) / g
    near(result.closingBalance, expected, `${balance} ${payment} ${rate} ${buyMonth}`)
    near(result.interest, result.closingBalance - balance - p * payment)
  }
})

test('Help to Buy ISA [own working] not paying in, zero and odd inputs', () => {
  const stopped = later({ currentBalance: 2000, monthlyPayment: 200, stillPaying: false })
  assert.equal(stopped.payments, 0)
  assert.equal(stopped.closingBalance, 2000)

  const empty = later({})
  assert.equal(empty.closingBalance, 0)
  assert.equal(empty.bonus, 0)
  assert.equal(empty.towardsHome, 0)

  for (const odd of [NaN, -500, undefined]) {
    const result = later({ currentBalance: odd, monthlyPayment: odd, ratePercent: odd })
    for (const value of [result.closingBalance, result.interest, result.bonus]) {
      assert.ok(Number.isFinite(value), `${odd} gave ${value}`)
    }
    assert.equal(result.closingBalance, 0)
  }
})
