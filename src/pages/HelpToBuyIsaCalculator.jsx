import { useMemo, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import CalculatorLayout from '../components/CalculatorLayout'
import { Chips, NumberField, SelectField } from '../components/Fields'
import { FieldRow, InputCard, InputSection } from '../components/InputCard'
import Notice from '../components/Notice'
import ResultCard from '../components/ResultCard'
import TableScroll from '../components/TableScroll'
import {
  choiceInput,
  numberInput,
  problemWith,
  useCalculatorState,
} from '../components/useCalculatorState'
import HelpToBuyIsaGuide from '../guides/HelpToBuyIsaGuide'
import { formatGBP, formatGBPPence, formatMonthYear, percent } from '../lib/format'
import {
  balanceForMostBonus,
  balanceForSmallestBonus,
  projectHelpToBuyIsa,
} from '../lib/helpToBuyIsa'
import { HELP_TO_BUY_ISA, ISA, LIFETIME_ISA_REFORM } from '../lib/rates/isa'
import { MONEY, PERCENTAGE } from '../lib/validation'

// Change this by hand whenever the calculator's figures or rules change.
const LAST_UPDATED = '2026-12-01'

// Quick picks for what is paid in each month. They are common amounts, not
// advice. The last is the most the scheme allows.
const AMOUNTS = [50, 100, 150, HELP_TO_BUY_ISA.monthlyLimit].map((value) => [
  value,
  formatGBP(value),
])

const MONTHS = Array.from({ length: 12 }, (_, index) => String(index + 1).padStart(2, '0'))

// Today as 'YYYY-MM-DD', in the visitor's own time zone.
function today() {
  const now = new Date()
  const pad = (number) => String(number).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

// For useSyncExternalStore: today's date does not need watching while the page is open.
const neverChanges = () => () => {}

const yesOrNo = (yes) => (yes ? 'Yes' : 'No')

export default function HelpToBuyIsaCalculator() {
  const { monthlyLimit, bonusRate, minBonus, maxBonus, propertyCap, propertyCapLondon } =
    HELP_TO_BUY_ISA
  const { paymentsUntil, bonusClaimBy, lastBuyingMonth, claimWithinMonthsOfClosing } =
    HELP_TO_BUY_ISA
  const ftb = LIFETIME_ISA_REFORM.firstTimeBuyerIsa

  // The date can only be read in the browser. The built page works the
  // figures out from the day the calculator was last updated, as an example,
  // and React fills in today once it has loaded.
  const todayInBrowser = useSyncExternalStore(neverChanges, today, () => LAST_UPDATED)

  const state = useCalculatorState(
    {
      balance: numberInput('5,000', {
        label: 'Balance now',
        name: 'the balance now',
        ...MONEY,
        grouped: true,
      }),
      paying: choiceInput('yes', ['yes', 'no']),
      amount: numberInput('200', {
        label: 'What you pay in each month',
        name: 'what you pay in each month',
        ...MONEY,
        max: monthlyLimit,
      }),
      rate: numberInput('3', {
        label: 'Interest rate',
        name: 'the interest rate',
        ...PERCENTAGE,
        optional: true,
      }),
      buyMonth: choiceInput('11', MONTHS),
      buyYear: numberInput('2029', {
        label: 'Year you buy',
        name: 'the year you buy',
        min: 2015,
        max: 2100,
        whole: true,
      }),
      price: numberInput('200,000', {
        label: 'Price of the home',
        name: 'the price of the home',
        ...MONEY,
        optional: true,
        grouped: true,
      }),
      where: choiceInput('outside', ['outside', 'london']),
      lisa: choiceInput('no', ['no', 'yes']),
    },
    { sharedLinks: true },
  )
  const { balance, amount, rate, buyYear, price } = state
  const stillPaying = state.paying.value === 'yes'
  const inLondon = state.where.value === 'london'
  const hasLifetimeIsa = state.lisa.value === 'yes'
  const buyMonth = `${buyYear.valid ? buyYear.value : 2029}-${state.buyMonth.value}`

  const problem = problemWith(balance, ...(stillPaying ? [amount] : []), rate, buyYear, price)

  const result = useMemo(
    () =>
      projectHelpToBuyIsa({
        today: todayInBrowser,
        currentBalance: balance.value,
        monthlyPayment: amount.value,
        stillPaying,
        ratePercent: rate.value,
        buyMonth,
        homePrice: price.value,
        inLondon,
      }),
    [
      todayInBrowser,
      balance.value,
      amount.value,
      stillPaying,
      rate.value,
      buyMonth,
      price.value,
      inLondon,
    ],
  )

  const thisMonth = todayInBrowser.slice(0, 7)
  const prompt =
    problem ?? (result.inPast ? `Enter a month from ${formatMonthYear(thisMonth)} on.` : null)
  const shows = !prompt
  const where = inLondon ? 'in London' : 'outside London'
  const smallest = balanceForSmallestBonus()
  const most = balanceForMostBonus()

  // Warnings about what was entered, and notes on the result.
  const notices = []
  if (shows && result.tooLate) {
    notices.push(
      <Notice key="too-late" warning>
        The bonus must be claimed by {bonusClaimBy}, so buying in {formatMonthYear(buyMonth)} is too
        late for it. These figures show no bonus. HM Treasury says Help to Buy ISAs are due to close
        on that date, and has not said what happens to the money still in them.
      </Notice>,
    )
  }
  if (shows && result.overPriceCap) {
    notices.push(
      <Notice key="over-cap" warning>
        The home costs more than {formatGBP(result.priceCap)}, the most a home {where} can cost for
        the bonus. These figures show no bonus.
        {!inLondon && ` In London the limit is ${formatGBP(propertyCapLondon)}.`}
      </Notice>,
    )
  }
  if (shows && result.underMinimum && !result.tooLate && !result.overPriceCap) {
    notices.push(
      <Notice key="under-minimum" warning>
        The closing balance is {formatGBPPence(result.shortOfMinimum)} under {formatGBP(smallest)},
        the smallest balance that gets a bonus ({formatGBP(minBonus)}). These figures show no bonus.
      </Notice>,
    )
  }
  if (shows && result.paymentsEnded) {
    notices.push(
      <Notice key="payments-ended">
        Paying in ends on {paymentsUntil}, so the figures have no payments after then. They assume
        the account keeps earning interest until you buy.
      </Notice>,
    )
  }
  notices.push(
    <Notice key="dates">
      Key dates, checked on {HELP_TO_BUY_ISA.checkedOn}: paying in ends on {paymentsUntil}. Your
      conveyancer applies for the bonus within {claimWithinMonthsOfClosing} months of you closing
      the account, and it must be claimed by {bonusClaimBy}. From {ftb.from} to{' '}
      {ftb.helpToBuyTransfersUntil}, HM Treasury says you will be able to move the whole balance
      into the new First Time Buyer ISA, outside its {formatGBP(ftb.yearlyLimit)} yearly limit, for
      a home up to {formatGBP(ftb.propertyCap)}. It has not confirmed what happens to the Help to
      Buy ISA bonus when you do, or whether the money moved in counts towards the new account&apos;s
      bonus. Our guide{' '}
      <Link to="/guides/first-time-buyer-isa-vs-lifetime-isa">
        First Time Buyer ISA vs Lifetime ISA
      </Link>{' '}
      explains the new account.
    </Notice>,
  )

  const priceStatus = !result.priceChecked
    ? 'Not checked'
    : result.overPriceCap
      ? 'No, over the limit'
      : 'Yes'
  const lisaPriceStatus = !result.priceChecked
    ? 'Not checked'
    : price.value > ISA.lisaPropertyCap
      ? `Over the limit: a ${percent(ISA.lisaOverCapChargeRate)} charge`
      : 'Yes'

  return (
    <CalculatorLayout
      title="Help to Buy ISA calculator: bonus, price limits and deadlines"
      lede={`What your Help to Buy ISA could hold when you buy, with the ${percent(bonusRate)} government bonus of up to ${formatGBP(maxBonus)}. Paying in ends on ${paymentsUntil} and the bonus must be claimed by ${bonusClaimBy}.`}
      updated={LAST_UPDATED}
      inputs={
        <>
          <InputCard>
            <InputSection title="Your account">
              <FieldRow>
                <NumberField
                  id="balance"
                  hint="What is in it now, with this month's payment and interest so far."
                  before="£"
                  decimal
                  field={balance}
                />
                <NumberField
                  id="rate"
                  hint="The account's yearly rate (AER). Leave it blank for no interest."
                  after="%"
                  decimal
                  optional
                  field={rate}
                />
              </FieldRow>
              <FieldRow>
                <SelectField
                  id="paying"
                  label="Are you still paying in?"
                  value={state.paying.value}
                  onChange={state.paying.set}
                >
                  <option value="yes">Yes, each month</option>
                  <option value="no">No</option>
                </SelectField>
                {stillPaying && (
                  <NumberField
                    id="amount"
                    hint={`Up to ${formatGBP(monthlyLimit)} a month, until ${paymentsUntil}.`}
                    before="£"
                    after="a month"
                    decimal
                    field={amount}
                    below={
                      <Chips
                        label="Common monthly amounts"
                        options={AMOUNTS}
                        current={amount.text}
                        onPick={amount.setText}
                      />
                    }
                  />
                )}
              </FieldRow>
            </InputSection>

            <InputSection title="Your purchase">
              <FieldRow tight>
                <SelectField
                  id="buy-month"
                  label="Month you buy"
                  value={state.buyMonth.value}
                  onChange={state.buyMonth.set}
                >
                  {MONTHS.map((month) => (
                    <option key={month} value={month}>
                      {formatMonthYear(`2000-${month}`).replace(' 2000', '')}
                    </option>
                  ))}
                </SelectField>
                <NumberField id="buy-year" hint="When the purchase completes." field={buyYear} />
              </FieldRow>
              <FieldRow>
                <NumberField
                  id="price"
                  hint="Leave it blank to skip the price check."
                  before="£"
                  decimal
                  optional
                  field={price}
                />
                <SelectField
                  id="where"
                  label="Where the home is"
                  hint="gov.uk does not say exactly what counts as London."
                  value={state.where.value}
                  onChange={state.where.set}
                >
                  <option value="outside">Outside London</option>
                  <option value="london">In London</option>
                </SelectField>
              </FieldRow>
            </InputSection>

            <InputSection title="Other accounts">
              <FieldRow>
                <SelectField
                  id="lisa"
                  label="Do you also have a Lifetime ISA?"
                  value={state.lisa.value}
                  onChange={state.lisa.set}
                >
                  <option value="no">No</option>
                  <option value="yes">Yes</option>
                </SelectField>
              </FieldRow>
            </InputSection>
          </InputCard>

          <Notice>
            The figures assume the balance you enter has this month&apos;s payment in it, and that
            each payment goes in at the start of a month. Payments stop the month before you buy,
            because the account is closed to get the closing letter your conveyancer needs. The
            interest rate stays the same, and interest is added each month. The Help to Buy ISA
            works the same across the UK.
          </Notice>
        </>
      }
      result={
        <ResultCard
          label={`If you buy in ${formatMonthYear(buyMonth)}`}
          figures={[
            { value: formatGBPPence(result.towardsHome), per: 'towards your home' },
            { value: formatGBPPence(result.bonus), per: 'government bonus' },
          ]}
          prompt={prompt}
          shareLink={state.shareLink}
        >
          <p className="result-card__line">
            {result.payments > 0 ? (
              <>
                After {result.payments} monthly {result.payments === 1 ? 'payment' : 'payments'} of{' '}
                {formatGBPPence(result.payment)}, the last in{' '}
                {formatMonthYear(result.lastPaidMonth)}.
              </>
            ) : (
              <>With no more payments in.</>
            )}
          </p>
          <table className="result-table result-table--total">
            <tbody>
              <tr>
                <th scope="row">Balance now</th>
                <td>{formatGBPPence(result.currentBalance)}</td>
              </tr>
              <tr>
                <th scope="row">You pay in</th>
                <td>{formatGBPPence(result.paidIn)}</td>
              </tr>
              <tr>
                <th scope="row">Interest</th>
                <td>{formatGBPPence(result.interest)}</td>
              </tr>
              <tr>
                <th scope="row">Closing balance</th>
                <td>{formatGBPPence(result.closingBalance)}</td>
              </tr>
              <tr>
                <th scope="row">Government bonus</th>
                <td>{formatGBPPence(result.bonus)}</td>
              </tr>
              <tr>
                <th scope="row">Towards your home</th>
                <td>{formatGBPPence(result.towardsHome)}</td>
              </tr>
            </tbody>
          </table>
          <p className="result-card__line">
            The bonus is {percent(bonusRate)} of the closing balance, interest included, worked out
            to the penny. How it is rounded has not been published, so the figure your provider or
            the scheme gives may differ slightly. gov.uk says the bonus goes towards completing your
            purchase, and not towards costs such as your solicitor&apos;s fees.
          </p>

          <section className="result-card__section" aria-labelledby="qualify-heading">
            <h3 id="qualify-heading">Does it get the bonus?</h3>
            <table className="result-table result-table--wrap">
              <tbody>
                <tr>
                  <th scope="row">
                    A closing balance of at least {formatGBP(smallest)}, for a {formatGBP(minBonus)}{' '}
                    bonus
                  </th>
                  <td>
                    {result.underMinimum
                      ? `No, ${formatGBPPence(result.shortOfMinimum)} short`
                      : 'Yes'}
                  </td>
                </tr>
                <tr>
                  <th scope="row">
                    A home {where} that costs up to {formatGBP(result.priceCap)}
                  </th>
                  <td>{priceStatus}</td>
                </tr>
                <tr>
                  <th scope="row">Buying by {formatMonthYear(lastBuyingMonth)}</th>
                  <td>{result.tooLate ? 'No, too late' : 'Yes'}</td>
                </tr>
                <tr>
                  <th scope="row">
                    The most bonus, {formatGBP(maxBonus)}, on a balance of {formatGBP(most)}
                  </th>
                  <td>{yesOrNo(result.closingBalance >= most)}</td>
                </tr>
              </tbody>
            </table>
            {result.overMostBonusBalance > 0 && result.qualifies && (
              <p className="result-card__line">
                {formatGBPPence(result.overMostBonusBalance)} of the closing balance is over{' '}
                {formatGBP(most)} and gets no bonus. It still goes towards your home.
              </p>
            )}
          </section>

          {hasLifetimeIsa && (
            <section className="result-card__section" aria-labelledby="lisa-heading">
              <h3 id="lisa-heading">With a Lifetime ISA as well</h3>
              <TableScroll label="The Help to Buy ISA and the Lifetime ISA side by side">
                <table className="data-table data-table--plain">
                  <thead>
                    <tr>
                      <th scope="col">Rule</th>
                      <th scope="col">Help to Buy ISA</th>
                      <th scope="col">Lifetime ISA</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th scope="row">Most the home can cost</th>
                      <td>
                        {formatGBP(propertyCap)}, or {formatGBP(propertyCapLondon)} in London
                      </td>
                      <td>
                        {formatGBP(ISA.lisaPropertyCap)} anywhere. Above it, a{' '}
                        {percent(ISA.lisaOverCapChargeRate)} charge
                      </td>
                    </tr>
                    <tr>
                      <th scope="row">This home is within it</th>
                      <td>{priceStatus}</td>
                      <td>{lisaPriceStatus}</td>
                    </tr>
                    <tr>
                      <th scope="row">Bonus</th>
                      <td>
                        {percent(bonusRate)} of the closing balance, up to {formatGBP(maxBonus)} in
                        all
                      </td>
                      <td>
                        {percent(ISA.lisaBonusRate)} of what you pay in, up to{' '}
                        {formatGBP(ISA.lisaLimit * ISA.lisaBonusRate)} a year
                      </td>
                    </tr>
                    <tr>
                      <th scope="row">When the bonus is paid</th>
                      <td>When you buy, claimed by your conveyancer</td>
                      <td>As you pay in</td>
                    </tr>
                    <tr>
                      <th scope="row">Paying in</th>
                      <td>
                        Up to {formatGBP(monthlyLimit)} a month, until {paymentsUntil}
                      </td>
                      <td>
                        Up to {formatGBP(ISA.lisaLimit)} a year, until you are{' '}
                        {ISA.lisaMaxContributionAge}
                      </td>
                    </tr>
                    <tr>
                      <th scope="row">Other rules</th>
                      <td>The home must be the only one you own, and where you intend to live</td>
                      <td>
                        You buy with a mortgage, at least {ISA.lisaMonthsBeforePurchase} months
                        after your first payment in
                      </td>
                    </tr>
                  </tbody>
                </table>
              </TableScroll>
              <p className="result-card__line">
                You can only use the bonus from one of them to buy your home. You can move money
                from a Help to Buy ISA into a Lifetime ISA, where it counts towards the{' '}
                {formatGBP(ISA.lisaLimit)} you can pay in that year. Moving money the other way has
                the {percent(ISA.lisaWithdrawalChargeRate)} withdrawal charge. The{' '}
                <Link to="/lifetime-isa-calculator">Lifetime ISA calculator</Link> projects a
                Lifetime ISA.
              </p>
            </section>
          )}
        </ResultCard>
      }
      notices={notices}
      working={shows ? result.working : null}
      guide={<HelpToBuyIsaGuide />}
      guides={['/guides/first-time-buyer-isa-vs-lifetime-isa']}
      related={[
        '/lifetime-isa-calculator',
        '/isa-calculator',
        '/stamp-duty-calculator',
        '/mortgage-overpayment-calculator',
      ]}
    />
  )
}
