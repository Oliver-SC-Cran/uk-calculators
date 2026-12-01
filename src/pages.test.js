// Renders calculator pages with figures already in them, and reads the HTML.
// Run with: npm test
//
// The tests in src/lib/ call the calculations directly. These go through the
// page, which is where tax code D1 with Scotland chosen once gave "£NaN": the
// page picks the rates from the code and the "Where you live" answer before
// it calls the calculation. Expected values are [own working].
//
// Pages are JSX, so Vite loads them, the way the dev server does.
import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import { createServer } from 'vite'
import { REGIONS } from './components/choices.js'
import { formatGBP } from './lib/format.js'
import { readTaxCode, taxRatesFor } from './lib/readTaxCode.js'
import { calculateTakeHomePay } from './lib/takeHome.js'

const root = fileURLToPath(new URL('..', import.meta.url))

let vite
let renderPage
before(async () => {
  vite = await createServer({
    root,
    appType: 'custom',
    logLevel: 'error',
    server: { middlewareMode: true, ws: false, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  })
  const { StartingLink } = await vite.ssrLoadModule('/src/components/useCalculatorState.js')
  /** The HTML of a page in src/pages/, started from the # part of a share link. */
  renderPage = async (file, path, link) => {
    const { default: Page } = await vite.ssrLoadModule(`/src/pages/${file}.jsx`)
    return renderToString(
      createElement(
        StaticRouter,
        { location: path },
        createElement(StartingLink.Provider, { value: link }, createElement(Page)),
      ),
    )
  }
})
after(() => vite?.close())

// Every code that taxes all pay at one rate, or with no tax-free pay, and an
// emergency form of some. gov.uk lists them on "What your tax code means".
const ONE_RATE_CODES = [
  'BR',
  'D0',
  'D1',
  'NT',
  '0T',
  'SBR',
  'SD0',
  'SD1',
  'SD2',
  'SD3',
  'S0T',
  'CBR',
  'CD0',
  'CD1',
  'C0T',
  'D1 W1',
  '0T M1',
  'SD1 X',
]

// What must never be on a page, whatever is entered.
const NOT_A_FIGURE = /NaN|undefined|Infinity/

const PAGES = [
  { file: 'SalaryCalculator', path: '/salary-calculator', pay: 'pay' },
  { file: 'PayRiseCalculator', path: '/pay-rise-calculator', pay: 'currentSalary' },
]

for (const { file, path, pay } of PAGES) {
  test(`${path} [own working] shows only figures for every one-rate tax code in every region`, async () => {
    for (const region of Object.keys(REGIONS)) {
      for (const code of ONE_RATE_CODES) {
        for (const amount of [0, 60000, 250000]) {
          const link = `#${new URLSearchParams({ [pay]: amount, region, taxCode: code })}`
          const html = await renderPage(file, path, link)
          const label = `${path}${link}`
          // The page did start from the link, and could read the code.
          assert.ok(html.includes(`value="${code}"`), `${label} does not show the tax code`)
          assert.ok(!html.includes('Enter a tax code such as'), `${label} could not read the code`)
          const found = NOT_A_FIGURE.exec(html)
          assert.equal(
            found,
            null,
            `${label} shows "${found?.[0]}": ${html.slice(Math.max(0, (found?.index ?? 0) - 120), (found?.index ?? 0) + 60)}`,
          )
        }
      }
    }
  })
}

test('/salary-calculator [own working] shows the take-home pay the calculation gives', async () => {
  for (const region of Object.keys(REGIONS)) {
    for (const code of ONE_RATE_CODES) {
      const taxCode = readTaxCode(code).value
      const expected = calculateTakeHomePay({
        pay: 60000,
        taxCode,
        ...taxRatesFor(taxCode, region),
      })
      const link = `#${new URLSearchParams({ pay: 60000, region, taxCode: code })}`
      const html = await renderPage('SalaryCalculator', '/salary-calculator', link)
      assert.ok(
        html.includes(formatGBP(expected.takeHomeAnnual)),
        `${link} does not show ${formatGBP(expected.takeHomeAnnual)} a year`,
      )
    }
  }
})

test('/help-to-buy-isa-calculator [own working] shows only figures for every choice that changes the rules', async () => {
  // Where the home is, a Lifetime ISA, still paying in, and buying before and
  // after each deadline, with balances either side of the smallest and largest
  // bonus. The built page works from the day the calculator was last updated
  // (1 December 2026), so the expected figures are fixed.
  for (const where of ['outside', 'london']) {
    for (const lisa of ['no', 'yes']) {
      for (const paying of ['yes', 'no']) {
        for (const [buyMonth, buyYear] of [
          ['12', 2026],
          ['11', 2029],
          ['01', 2030],
          ['12', 2030],
          ['06', 2026],
        ]) {
          for (const [balance, price] of [
            [0, ''],
            [1599.99, 250000],
            [12000, 450000],
            [1_000_000_000, 1_000_000_000],
          ]) {
            const link = `#${new URLSearchParams({ balance, paying, amount: 200, rate: 4, buyMonth, buyYear, price, where, lisa })}`
            const html = await renderPage(
              'HelpToBuyIsaCalculator',
              '/help-to-buy-isa-calculator',
              link,
            )
            const found = NOT_A_FIGURE.exec(html)
            assert.equal(
              found,
              null,
              `${link} shows "${found?.[0]}": ${html.slice(Math.max(0, (found?.index ?? 0) - 120), (found?.index ?? 0) + 60)}`,
            )
            if (buyYear === 2026 && buyMonth === '06') {
              assert.ok(html.includes('Enter a month from December 2026 on.'), `${link} no prompt`)
            }
          }
        }
      }
    }
  }
})

test('/help-to-buy-isa-calculator [own working] shows the bonus the calculation gives', async () => {
  const link = '#balance=4000&paying=no&rate=0&buyMonth=12&buyYear=2026&price=250000'
  const html = await renderPage('HelpToBuyIsaCalculator', '/help-to-buy-isa-calculator', link)
  // gov.uk's example: £4,000 of savings gets £1,000, £5,000 in all.
  assert.ok(html.includes('£1,000.00'), 'no £1,000.00 bonus')
  assert.ok(html.includes('£5,000.00'), 'no £5,000.00 total')
  // More than £200 a month is not allowed, with the message every money field uses.
  const over = await renderPage(
    'HelpToBuyIsaCalculator',
    '/help-to-buy-isa-calculator',
    '#amount=250',
  )
  assert.ok(over.includes('Enter an amount between £0 and £200.'), 'no message for £250 a month')
})

test('/child-benefit-calculator [own working] shows only figures for every choice that changes the rules', async () => {
  // Each tax year, with and without a partner, each kind of pension and who
  // gets the Child Benefit, with incomes either side of each step of the taper,
  // equal incomes, and blank or unusable answers.
  const incomes = [
    ['0', '0'],
    ['60199', '60199'],
    ['60200', '35000'],
    ['70000', '70000'],
    ['66000', '79999'],
    ['1000000000', ''],
    ['-5', 'abc'],
  ]
  for (const taxYear of ['2026/27', '2027/28']) {
    for (const hasPartner of ['true', 'false']) {
      for (const pensionType of ['salarySacrifice', 'netPay', 'reliefAtSource']) {
        for (const claimant of ['you', 'partner']) {
          for (const [income, partnerIncome] of incomes) {
            for (const children of ['1', '3', '20', '0']) {
              const link = `#${new URLSearchParams({ taxYear, children, income, pension: 4000, pensionType, giftAid: 250, hasPartner, partnerIncome, partnerPensionType: pensionType, claimant })}`
              const html = await renderPage(
                'ChildBenefitCalculator',
                '/child-benefit-calculator',
                link,
              )
              const found = NOT_A_FIGURE.exec(html)
              assert.equal(
                found,
                null,
                `${link} shows "${found?.[0]}": ${html.slice(Math.max(0, (found?.index ?? 0) - 120), (found?.index ?? 0) + 60)}`,
              )
            }
          }
        }
      }
    }
  }
})

test('/child-benefit-calculator [own working] shows the charge the calculation gives', async () => {
  // Two children in 2026/27 and £70,000: 50% of £2,382 is £1,191, and
  // £2,382.35 less that is kept.
  const link = '#children=2&income=70000&hasPartner=false'
  const html = await renderPage('ChildBenefitCalculator', '/child-benefit-calculator', link)
  assert.ok(html.includes('£1,191'), 'no £1,191 charge')
  assert.ok(html.includes('£1,191.35'), 'no £1,191.35 kept')
  assert.ok(html.includes('53 weeks'), 'no 53 weeks')
  // 2027/28 has 52 weeks and says its rates are provisional.
  const next = await renderPage(
    'ChildBenefitCalculator',
    '/child-benefit-calculator',
    '#taxYear=2027%2F28&children=1&income=0',
  )
  assert.ok(next.includes('52 weeks'), 'no 52 weeks in 2027/28')
  assert.ok(next.includes('£1,456.00'), 'no £1,456.00 in 2027/28')
  assert.ok(next.includes('provisional'), 'no provisional note in 2027/28')
  // No children is not allowed, with a plain message.
  const none = await renderPage(
    'ChildBenefitCalculator',
    '/child-benefit-calculator',
    '#children=0',
  )
  assert.ok(none.includes('Enter a whole number between 1 and 20.'), 'no message for 0 children')
})

test('pages [own working] a page with no link renders as it is built', async () => {
  // The starting figures are the ones the built HTML holds.
  const html = await renderPage('SalaryCalculator', '/salary-calculator', null)
  assert.equal(NOT_A_FIGURE.exec(html), null)
  assert.ok(html.includes('value="35,000"'))
})
