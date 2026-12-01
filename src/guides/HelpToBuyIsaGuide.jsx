import { Link } from 'react-router-dom'
import CalculatorGuide from '../components/CalculatorGuide'
import Source from '../components/Source'
import { formatGBP as gbp, percent } from '../lib/format'
import { balanceForMostBonus, balanceForSmallestBonus, bonusOn } from '../lib/helpToBuyIsa'
import { HELP_TO_BUY_ISA, ISA, LIFETIME_ISA_REFORM } from '../lib/rates/isa'

// Change this by hand whenever the wording or the figures in this guide change.
const LAST_UPDATED = '2026-12-01'

export default function HelpToBuyIsaGuide() {
  const htb = HELP_TO_BUY_ISA
  const ftb = LIFETIME_ISA_REFORM.firstTimeBuyerIsa
  const smallest = balanceForSmallestBonus()
  const most = balanceForMostBonus()
  // An example: £4,000 in the account, then £200 a month for 24 months, with no interest.
  const exampleBalance = 4000 + 24 * htb.monthlyLimit
  const exampleBonus = bonusOn(exampleBalance)

  return (
    <CalculatorGuide heading="How the Help to Buy ISA bonus works" updated={LAST_UPDATED}>
      <p>
        Help to Buy ISAs closed to new savers on {htb.closedToNewSavers}. If you opened one before
        then, you can keep paying in and use it towards your first home. The government adds{' '}
        {percent(htb.bonusRate)} to what is in the account when you buy, up to {gbp(htb.maxBonus)}.
      </p>

      <h3>How the bonus is worked out</h3>
      <p>
        You can pay in up to {gbp(htb.monthlyLimit)} each month. When the account was opened you
        could also pay in an extra {gbp(htb.firstMonthExtra)}. The bonus is {percent(htb.bonusRate)}{' '}
        of the balance when you close the account to buy, and HM Treasury&apos;s scheme outline says
        it applies to the interest as well as to what you paid in.
      </p>
      <ul>
        <li>
          The smallest bonus is {gbp(htb.minBonus)}, on a balance of {gbp(smallest)}. Below that
          there is no bonus.
        </li>
        <li>
          The most is {gbp(htb.maxBonus)}, on a balance of {gbp(most)}. Anything over that still
          goes towards your home but gets no bonus.
        </li>
        <li>
          With {gbp(exampleBalance)} in the account when you buy, the bonus is {gbp(exampleBonus)},
          and {gbp(exampleBalance + exampleBonus)} goes towards your home.
        </li>
      </ul>
      <p>
        If you buy with someone who also has a Help to Buy ISA, you both get the bonus. The
        calculator works out one account, so for two, work out each one on its own. How the bonus is
        rounded to the penny has not been published, so the figure you are paid may differ slightly
        from the calculator&apos;s.
      </p>

      <h3>The home you buy</h3>
      <p>
        The home must cost {gbp(htb.propertyCap)} or less, or {gbp(htb.propertyCapLondon)} or less
        in London. It must be the only home you own, and where you intend to live. gov.uk does not
        say exactly what counts as London, so if the home is near the edge, ask your conveyancer.
      </p>

      <h3>Claiming the bonus</h3>
      <p>
        Your solicitor or conveyancer applies for the bonus, not you. You ask your bank or building
        society to close the account and send a closing letter, which your conveyancer needs. gov.uk
        says the bonus must be applied for within {htb.claimWithinMonthsOfClosing} months of closing
        the account, and that it goes towards completing your purchase, not towards costs such as
        your solicitor&apos;s fees. You do not have to pay it back. gov.uk&apos;s guidance from 2016
        says that if your purchase falls through, your provider can reopen the account when it is
        told the purchase failed.
      </p>

      <h3>The deadlines, and missing them</h3>
      <ul>
        <li>
          You can pay in until {htb.paymentsUntil}. After that the account takes no more payments.
        </li>
        <li>
          The bonus must be claimed by {htb.bonusClaimBy}. A purchase after that gets no bonus, and
          the calculator shows none for a purchase after November 2030.
        </li>
        <li>
          HM Treasury says Help to Buy ISAs are due to close on {htb.bonusClaimBy}. It has not said
          what happens to money still in an account then.
        </li>
      </ul>

      <h3>If you also have a Lifetime ISA</h3>
      <p>
        You can have both and pay into both in the same year, but you can only use the government
        bonus from one of them to buy your home. You can move money from a Help to Buy ISA into a
        Lifetime ISA, where it counts towards the {gbp(ISA.lisaLimit)} you can pay into a Lifetime
        ISA that year. Moving money from a Lifetime ISA into a Help to Buy ISA has the{' '}
        {percent(ISA.lisaWithdrawalChargeRate)} withdrawal charge.
      </p>
      <p>The rules that differ most are these.</p>
      <ul>
        <li>
          Price: the Lifetime ISA limit is {gbp(ISA.lisaPropertyCap)} everywhere. A home that costs
          more has a {percent(ISA.lisaOverCapChargeRate)} charge, which takes back the bonus.
        </li>
        <li>
          Bonus: the Lifetime ISA adds {percent(ISA.lisaBonusRate)} of what you pay in, up to{' '}
          {gbp(ISA.lisaLimit * ISA.lisaBonusRate)} a year, with no {gbp(htb.maxBonus)} limit in all.
        </li>
        <li>
          Other rules: with a Lifetime ISA you must buy with a mortgage, at least{' '}
          {ISA.lisaMonthsBeforePurchase} months after your first payment in.
        </li>
      </ul>
      <p>
        The calculator shows these side by side when you say you have a Lifetime ISA. The{' '}
        <Link to="/lifetime-isa-calculator">Lifetime ISA calculator</Link> projects a Lifetime ISA.
      </p>

      <h3>Moving it into a First Time Buyer ISA</h3>
      <p>
        From {ftb.from}, the First Time Buyer ISA replaces the Lifetime ISA for new savers. HM
        Treasury says you will be able to move the whole of a Help to Buy ISA into one from{' '}
        {ftb.from} to {ftb.helpToBuyTransfersUntil}, without it counting towards the new
        account&apos;s {gbp(ftb.yearlyLimit)} yearly limit. Its bonus is {percent(ftb.bonusRate)} of
        the final balance, up to {gbp(ftb.bonusCap)}, for a home up to {gbp(ftb.propertyCap)}{' '}
        anywhere, once the account has been held for {ftb.monthsHeld} months.
      </p>
      <p>
        HM Treasury has not confirmed what happens to the Help to Buy ISA bonus when you move it,
        whether the money moved in counts towards the new account&apos;s bonus, or whether time in
        the Help to Buy ISA counts towards those {ftb.monthsHeld} months. Our guide{' '}
        <Link to="/guides/first-time-buyer-isa-vs-lifetime-isa">
          First Time Buyer ISA vs Lifetime ISA
        </Link>{' '}
        has more on the new account.
      </p>

      <h2>Questions</h2>
      <h3>Can I still open a Help to Buy ISA?</h3>
      <p>No. They closed to new savers on {htb.closedToNewSavers}.</p>

      <h3>Does the interest count towards the bonus?</h3>
      <p>
        Yes. The bonus is worked out on the closing balance, which includes the interest, up to{' '}
        {gbp(most)}.
      </p>
      <h3>Can I use the bonus for stamp duty?</h3>
      <p>
        No. gov.uk says it goes towards completing your purchase, not towards other costs. The{' '}
        <Link to="/stamp-duty-calculator">stamp duty calculator</Link> works out the tax on the
        home.
      </p>

      <h2>Where these figures come from</h2>
      <p>
        The limits, the price caps and the example table are from{' '}
        <Source href="https://www.gov.uk/help-to-buy-isa">Help to Buy ISA</Source> on gov.uk, and
        the exact dates from section 3.4 of HM Treasury&apos;s{' '}
        <Source href="https://www.gov.uk/government/statistics/annual-savings-statistics-2026/annual-savings-statistics-background-and-methodology">
          annual savings statistics
        </Source>
        . The smallest bonus, the interest and the extra first payment are from HM Treasury&apos;s{' '}
        <Source href="https://www.gov.uk/government/publications/help-to-buy-isa">
          scheme outline
        </Source>
        , and claiming from gov.uk&apos;s{' '}
        <Source href="https://www.gov.uk/government/news/help-to-buy-isa-6-things-you-might-not-know">
          Help to Buy ISA story
        </Source>{' '}
        and HMRC&apos;s{' '}
        <Source href="https://www.gov.uk/government/publications/conveyancers-lifetime-isa-technical-guidance/conveyancers-lifetime-isa-technical-guidance">
          guidance for conveyancers
        </Source>
        . The Lifetime ISA rules are from{' '}
        <Source href="https://www.gov.uk/lifetime-isa/withdrawing-money-from-your-lifetime-isa">
          Lifetime ISA
        </Source>{' '}
        and HMRC&apos;s{' '}
        <Source href="https://www.gov.uk/guidance/transfer-lifetime-isas-between-managers">
          guidance on Lifetime ISA transfers
        </Source>
        , and the First Time Buyer ISA from HM Treasury&apos;s{' '}
        <Source href="https://www.gov.uk/government/consultations/first-time-buyer-isa-consultation">
          response to the consultation
        </Source>
        . All were checked on {htb.checkedOn}.
      </p>
    </CalculatorGuide>
  )
}
