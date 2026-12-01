import { Link } from 'react-router-dom'
import GuidePage from '../../components/GuidePage'
import { CASH_ISA_CUT_SCRAPPED, ISA, LIFETIME_ISA_REFORM } from '../../lib/rates/isa'
import { SELF_EMPLOYED } from '../../lib/rates/selfEmployed'
import { NEXT_TAX_YEAR_START, TAX_YEAR } from '../../lib/rates/taxYear'
import { formatGBP as gbp, percent } from '../../lib/format'
import { TAX_BANDS_AFTER_RISE } from '../../lib/overpayOrSave'
import Source from '../../components/Source'

// Change this by hand whenever the wording or the figures in this guide change.
const LAST_UPDATED = '2026-12-01'

export default function CashIsaChanges() {
  const { overallAllowance, minAge, lisaOverCapChargeRate, lisaPropertyCap } = ISA
  const plan = CASH_ISA_CUT_SCRAPPED
  const cutTo = plan.plannedCashLimit
  const fullAge = plan.plannedFullAllowanceAge
  const nextYear = SELF_EMPLOYED.nextTaxYear
  const firstTimeBuyerIsaFrom = LIFETIME_ISA_REFORM.firstTimeBuyerIsa.from
  const { regulations, revocation } = plan

  return (
    <GuidePage
      path="/guides/cash-isa-changes-april-2027"
      updated={LAST_UPDATED}
      calculators={[
        '/isa-calculator',
        '/lifetime-isa-calculator',
        '/mortgage-overpayment-calculator',
      ]}
      intro={
        <>
          The cut to the cash ISA limit planned for {plan.wouldHaveStarted} has been scrapped. At
          Budget 2026 on {plan.scrapped}, the government said the overall ISA allowance stays at{' '}
          {gbp(overallAllowance)} and you can still put all of it in cash, whatever your age.
        </>
      }
    >
      <h2>What Budget 2026 changed</h2>
      <p>
        At the Autumn Budget in {plan.announced}, the government announced that from{' '}
        {plan.wouldHaveStarted} people under {fullAge} could pay no more than {gbp(cutTo)} a year
        into cash ISAs. At Budget 2026 it decided not to go ahead. So from {plan.wouldHaveStarted}:
      </p>
      <ul>
        <li>the overall ISA allowance stays at {gbp(overallAllowance)} a year</li>
        <li>
          you can put all {gbp(overallAllowance)} into cash ISAs, as you can in {TAX_YEAR}, at any
          age from {minAge}
        </li>
      </ul>
      <p>
        The regulations for the cut ({regulations.number}) had already been laid before Parliament
        on {regulations.laid}. At Budget 2026 the government said it would lay new regulations in{' '}
        {plan.newRegulationsDue} to keep the limit at {gbp(overallAllowance)}. They are the{' '}
        <Source href={revocation.url}>{revocation.name}</Source> ({revocation.number}), made on{' '}
        {revocation.made} and laid before the House of Commons on {revocation.laid}. They come into
        force on {revocation.inForce} and revoke the regulations for the cut in full.
      </p>

      <h2>What had been planned</h2>
      <p>
        If you read about the change earlier in 2026, this is what it would have done from{' '}
        {plan.wouldHaveStarted}:
      </p>
      <ul>
        <li>
          if you were under {fullAge}, no more than {gbp(cutTo)} of your {gbp(overallAllowance)}{' '}
          could have gone into cash ISAs in a tax year. The other {gbp(overallAllowance - cutTo)}{' '}
          could only have gone into a stocks and shares ISA, an innovative finance ISA or a Lifetime
          ISA
        </li>
        <li>
          if you were {fullAge} or over, you would have kept the full {gbp(overallAllowance)} for
          cash, from the start of the tax year in which you turned {fullAge}
        </li>
      </ul>
      <p>
        HMRC gave the aim as encouraging more people to invest. Three more rules were planned to
        stop people getting round the lower limit:
      </p>
      <ul>
        <li>
          no transfers into cash ISAs from a stocks and shares or innovative finance ISA for people
          under {fullAge}
        </li>
        <li>
          a flat {percent(plan.plannedCashInterestChargeRate)} charge on interest paid on cash held
          in a stocks and shares or innovative finance ISA, paid by the ISA provider
        </li>
        <li>a rule that a stocks and shares ISA could not hold only money market funds</li>
      </ul>

      <h2>What happens to the other planned rules</h2>
      <p>
        They go too. All three were in the same regulations as the cut,{' '}
        <Source href={regulations.url}>{regulations.number}</Source>, and {revocation.number}{' '}
        revokes those regulations in full. So none of the four changes starts on{' '}
        {plan.wouldHaveStarted}:
      </p>
      <ul>
        <li>the cash limit stays at {gbp(overallAllowance)}, the whole allowance</li>
        <li>
          the age limit on transfers into a cash ISA from a stocks and shares or innovative finance
          ISA does not start
        </li>
        <li>
          the charge on interest from cash held in a stocks and shares or innovative finance ISA
          does not start
        </li>
        <li>the rule on money market funds in a stocks and shares ISA does not start</li>
      </ul>
      <p>
        The rest of {revocation.number} changes how ISA providers report to HMRC, from the 2028 to
        2029 tax year. It does not bring in any of the four rules in another form. It says an impact
        note explaining it will be published on gov.uk. I could not find one there on{' '}
        {plan.checkedOn}.
      </p>

      <h2>What it means for you</h2>
      <h3>
        You want to save {gbp(overallAllowance)} in cash in {nextYear}
      </h3>
      <p>
        You can, in one cash ISA or several, whatever your age. Nothing changes from {TAX_YEAR}.
      </p>
      <h3>You moved money into investments because of the planned limit</h3>
      <p>
        You do not have to do anything. gov.uk says you can transfer an ISA to a different type of
        ISA, and that is still true in {TAX_YEAR}. The planned limit on transfers into cash from{' '}
        {plan.wouldHaveStarted} was revoked with the cut, so the rules on moving money into a cash
        ISA stay as they are now.
      </p>
      <h3>You are saving for your first home</h3>
      <p>
        Budget 2026 also confirmed a new First Time Buyer ISA from {firstTimeBuyerIsaFrom}, which
        replaces the Lifetime ISA for new savers. And from {ISA.lisaOverCapChargeFrom}, taking money
        out of a Lifetime ISA to buy a first home that costs more than {gbp(lisaPropertyCap)} has a{' '}
        {percent(lisaOverCapChargeRate)} charge instead of {percent(ISA.lisaWithdrawalChargeRate)}.
        The <Link to="/lifetime-isa-calculator">Lifetime ISA calculator</Link> explains both.
      </p>

      <h2>Where things stand</h2>
      <ul>
        <li>{plan.announced}: the cut is announced at the Autumn Budget.</li>
        <li>
          {regulations.laid}: the regulations for the cut ({regulations.number}) are laid before
          Parliament.
        </li>
        <li>
          {plan.scrapped}: Budget 2026 scraps the cut. The limit stays at {gbp(overallAllowance)}.
        </li>
        <li>
          {revocation.laid}: new regulations ({revocation.number}), made on {revocation.made}, are
          laid. From {revocation.inForce} they revoke the cut and the three rules planned with it.
        </li>
      </ul>

      <h2>Common questions</h2>
      <h3>Is the cash ISA limit still going down to {gbp(cutTo)}?</h3>
      <p>
        No. It stays at {gbp(overallAllowance)} for everyone aged {minAge} and over, the same as the
        overall allowance.
      </p>
      <h3>Do I need to do anything?</h3>
      <p>No. You can keep paying into cash ISAs as you do now.</p>
      <h3>Is the overall ISA allowance changing?</h3>
      <p>
        No. It is {gbp(overallAllowance)} in {TAX_YEAR} and in {nextYear}.
      </p>
      <h3>Is tax on savings outside an ISA changing?</h3>
      <p>
        Yes. From {NEXT_TAX_YEAR_START}, interest above your Personal Savings Allowance is taxed at{' '}
        {percent(TAX_BANDS_AFTER_RISE.basic)}, {percent(TAX_BANDS_AFTER_RISE.higher)} or{' '}
        {percent(TAX_BANDS_AFTER_RISE.additional)}, depending on your income tax band. The
        allowances stay the same, and interest in a cash ISA is still not taxed. The guide{' '}
        <Link to="/guides/overpay-mortgage-or-save">Should I overpay my mortgage or save?</Link> has
        examples.
      </p>

      <h2>Check your allowance</h2>
      <p>
        The <Link to="/isa-calculator">ISA allowance calculator</Link> shows how much of your{' '}
        {gbp(overallAllowance)} is left across cash, stocks and shares and Lifetime ISAs. It uses
        the {TAX_YEAR} rules.
      </p>

      <h2>Where this comes from</h2>
      <p>
        From gov.uk and legislation.gov.uk, checked on {plan.checkedOn}: the{' '}
        <Source href="https://www.gov.uk/government/publications/budget-2026-document/budget-2026-html">
          Budget 2026 document
        </Source>
        , the{' '}
        <Source href="https://www.gov.uk/government/publications/budget-2026-overview-of-tax-legislation-and-rates-ootlar/budget-2026-overview-of-tax-legislation-and-rates-ootlar">
          overview of tax legislation and rates
        </Source>{' '}
        and its{' '}
        <Source href="https://www.gov.uk/government/publications/budget-2026-overview-of-tax-legislation-and-rates-ootlar/annex-a-rates-and-allowances">
          rates and allowances
        </Source>
        , HM Treasury's{' '}
        <Source href="https://www.gov.uk/government/consultations/first-time-buyer-isa-consultation">
          response on the First Time Buyer ISA
        </Source>
        , HMRC's{' '}
        <Source href="https://www.gov.uk/government/publications/reduction-in-the-cash-individual-savings-account-isa-limit">
          note on the planned reduction in the cash ISA limit
        </Source>{' '}
        (published on 17 September 2026, before Budget 2026, and still describing the cut as going
        ahead), the pages on{' '}
        <Source href="https://www.gov.uk/individual-savings-accounts">
          Individual Savings Accounts
        </Source>
        , and the regulations for the cut (
        <Source href={regulations.url}>{regulations.number}</Source>) and the ones that revoke them
        (<Source href={revocation.url}>{revocation.number}</Source>).
      </p>
    </GuidePage>
  )
}
