import { Link } from 'react-router-dom'
import CalculatorGuide from '../components/CalculatorGuide'
import Source from '../components/Source'
import { calculateChildBenefit } from '../lib/childBenefit'
import { formatGBP as gbp, formatGBPPence as pence } from '../lib/format'
import {
  CHILD_BENEFIT,
  CHILD_BENEFIT_CHARGE,
  CHILD_BENEFIT_CHARGE_HOUSEHOLD_REFORM,
  CHILD_BENEFIT_CHARGE_OFFSET,
  CHILD_BENEFIT_CHARGE_PAYMENT,
  CHILD_BENEFIT_CLAIM,
  NEXT_YEAR_CHILD_BENEFIT,
} from '../lib/rates/incomeTax'
import { MINIMUM_PENSION_AGE_RISE } from '../lib/rates/pensions'
import { NEXT_TAX_YEAR, TAX_YEAR } from '../lib/rates/taxYear'
import { calculateTakeHomePay } from '../lib/takeHome'

// Change this by hand whenever the wording or the figures in this guide change.
const LAST_UPDATED = '2026-12-01'

export default function ChildBenefitGuide() {
  const { threshold, taperStep, fullyRepaidAt } = CHILD_BENEFIT_CHARGE

  // Two children, £70,000 of adjusted net income and a partner on £35,000.
  const salary = 70000
  const example = calculateChildBenefit({
    children: 2,
    you: { income: salary },
    partner: { income: 35000 },
    taxYear: TAX_YEAR,
  })
  // The same household with enough salary sacrifice to reach the threshold.
  const sacrifice = salary - threshold
  const withPension = calculateChildBenefit({
    children: 2,
    you: { income: salary, pension: sacrifice, pensionType: 'salarySacrifice' },
    partner: { income: 35000 },
    taxYear: TAX_YEAR,
  })
  const takeHomeGivenUp =
    calculateTakeHomePay({ pay: salary }).takeHomeAnnual -
    calculateTakeHomePay({ pay: salary, pensionYearlyAmount: sacrifice }).takeHomeAnnual
  // Where the law's rounding and gov.uk's calculator differ by £1.
  const rounding = calculateChildBenefit({ children: 1, you: { income: 66000 }, taxYear: TAX_YEAR })
  const next = calculateChildBenefit({ children: 1, you: { income: 0 }, taxYear: NEXT_TAX_YEAR })

  return (
    <CalculatorGuide heading="How Child Benefit and the charge work" updated={LAST_UPDATED}>
      <p>
        Child Benefit is paid to whoever is responsible for a child under 16, or under 20 in
        approved education or training. In {TAX_YEAR} it is {pence(CHILD_BENEFIT.eldestOrOnlyChild)}{' '}
        a week for the eldest or only child and {pence(CHILD_BENEFIT.otherChildren)} a week for each
        other child. It is usually paid every 4 weeks.
      </p>
      <p>
        For the charge, Child Benefit counts for each week that starts on a Monday in the tax year.
        {` ${TAX_YEAR}`} starts and ends on a Monday, so it has {example.benefit.weeks} weeks: one
        child gets {pence(example.benefit.eldest)} for the year, which is the figure gov.uk&apos;s
        Child Benefit tax calculator gives. In {NEXT_TAX_YEAR} the rates are{' '}
        {pence(NEXT_YEAR_CHILD_BENEFIT.eldestOrOnlyChild)} and{' '}
        {pence(NEXT_YEAR_CHILD_BENEFIT.otherChildren)}, which HMRC marks provisional, over{' '}
        {next.benefit.weeks} weeks: {pence(next.benefit.total)} for one child.
      </p>

      <h3>How the High Income Child Benefit Charge works</h3>
      <p>
        If your adjusted net income is over {gbp(threshold)}, you pay back 1% of the Child Benefit
        for every whole {gbp(taperStep)} over it. From {gbp(fullyRepaidAt)} you pay back all of it.
        The charge is income tax, so it is paid to HMRC, not taken off the Child Benefit.
      </p>
      <p>
        The law rounds three things down to whole numbers: the Child Benefit for the year (to the
        pound), the percentage, and the charge (to the pound). So the charge starts at{' '}
        {gbp(threshold + taperStep)}, not just over {gbp(threshold)}, and at {gbp(fullyRepaidAt)}{' '}
        the pence of Child Benefit are kept. gov.uk&apos;s calculator does not round the Child
        Benefit down first, so it can show £1 more. With one child and {gbp(66000)} in {TAX_YEAR},
        the law gives {rounding.percentage}% of {gbp(rounding.benefitInPounds)}, which is{' '}
        {gbp(rounding.charge)}, and gov.uk&apos;s calculator shows{' '}
        {gbp(Math.floor((rounding.percentage * rounding.benefit.total) / 100))}. This calculator
        follows the law.
      </p>
      <p>
        For example, with two children and adjusted net income of {gbp(salary)}, the Child Benefit
        for {TAX_YEAR} is {pence(example.benefit.total)}. {gbp(salary)} is {gbp(salary - threshold)}{' '}
        over the threshold, so the charge is {example.percentage}% of {gbp(example.benefitInPounds)}
        : {gbp(example.charge)}. The family keeps {pence(example.kept)}.
      </p>

      <h3>What adjusted net income is</h3>
      <p>
        Adjusted net income is your taxable income before your Personal Allowance: pay, bonuses,
        taxable benefits, self-employed profit, rent, savings interest and dividends. Then some
        things come off. A salary sacrifice lowers your pay itself. A pension paid through a net pay
        arrangement comes off as it is. Gift Aid and pension contributions paid with basic rate
        relief already added (relief at source, and most personal pensions) come off at £1.25 for
        every £1 you paid. gov.uk&apos;s example: Clara has taxable income of £70,000, pays £4,750
        into a pension without tax relief and gives £1,000 with Gift Aid, so her adjusted net income
        is £64,000.
      </p>

      <h3>Couples</h3>
      <p>
        If you live with a partner (married, in a civil partnership or living together, and not
        permanently separated), the charge falls on whichever of you has the higher adjusted net
        income, even if the other one gets the Child Benefit. Your incomes are never added together:
        if you are both on {gbp(threshold)} or less, there is no charge. If your incomes are exactly
        the same, the law puts the charge on the one who gets the Child Benefit.
      </p>
      <p>
        {CHILD_BENEFIT_CHARGE_HOUSEHOLD_REFORM.proposedAt} announced a move to basing the charge on
        household income. At {CHILD_BENEFIT_CHARGE_HOUSEHOLD_REFORM.droppedAt} the government said
        it would not go ahead with it, and Budget 2026 did not mention it.
      </p>

      <h3>Pension contributions and the charge</h3>
      <p>
        Because pension contributions lower adjusted net income, they can lower the charge. In the
        example above, a salary sacrifice of {gbp(sacrifice)} would bring adjusted net income to{' '}
        {gbp(withPension.you.adjustedNetIncome)}, so there would be no charge and the family would
        keep all {pence(withPension.kept)}. The pension would get {gbp(sacrifice)}, and take-home
        pay would fall by {gbp(takeHomeGivenUp)}, because the sacrifice also saves income tax and
        National Insurance. Money in a pension can usually only be taken from age{' '}
        {MINIMUM_PENSION_AGE_RISE.now} ({MINIMUM_PENSION_AGE_RISE.to} from{' '}
        {MINIMUM_PENSION_AGE_RISE.from}). Whether that suits you depends on your own circumstances.
        The <Link to="/salary-calculator">take-home pay calculator</Link> and the{' '}
        <Link to="/pension-calculator">workplace pension calculator</Link> show what a contribution
        changes.
      </p>

      <h3>Choosing not to be paid</h3>
      <p>
        You can claim Child Benefit and opt out of the payments. You then have no charge to pay from
        the date payments stop. The claim still counts: it gives National Insurance credits towards
        the State Pension while your child is under{' '}
        {CHILD_BENEFIT_CLAIM.nationalInsuranceCreditsChildUnder}, and your child gets a National
        Insurance number shortly before they turn {CHILD_BENEFIT_CLAIM.childsNumberAround}. You can
        restart payments at any time if you still qualify.
      </p>

      <h3>How the charge is paid</h3>
      <p>
        If you are employed and do not need a Self Assessment tax return for another reason, you can
        pay the charge through your tax code with HMRC&apos;s online service, for the current or
        previous tax year, up to {CHILD_BENEFIT_CHARGE_PAYMENT.payeBy} after the tax year. Otherwise
        it goes on a Self Assessment return. If you do not send one already, you need to register by{' '}
        {CHILD_BENEFIT_CHARGE_PAYMENT.registerForSelfAssessmentBy} after the tax year the charge is
        for.
      </p>
      <p>
        Budget 2026 announced that, once {CHILD_BENEFIT_CHARGE_OFFSET.law} becomes law, Child
        Benefit that was overpaid will be offset against charge payments made on that overpayment,
        going back to when the charge began in {CHILD_BENEFIT_CHARGE_OFFSET.backTo}. How HMRC will
        do this has not been published yet.
      </p>

      <h3>What this calculator assumes</h3>
      <p>
        It works out a whole tax year, with the same children and the same partner all year, and
        Child Benefit paid every week. If a child was born, a partner moved in or payments stopped
        during the year, the charge is worked out only for the weeks that applied, and gov.uk&apos;s
        calculator can take those dates. The charge works the same way across the UK.
      </p>

      <p>
        Sources, checked on 1 December 2026: gov.uk&apos;s{' '}
        <Source href="https://www.gov.uk/child-benefit-tax-charge">
          High Income Child Benefit Charge
        </Source>
        , <Source href="https://www.gov.uk/child-benefit">Child Benefit</Source>,{' '}
        <Source href="https://www.gov.uk/guidance/adjusted-net-income">adjusted net income</Source>{' '}
        and{' '}
        <Source href="https://www.gov.uk/child-benefit-tax-calculator">
          Child Benefit tax calculator
        </Source>
        , HMRC&apos;s{' '}
        <Source href="https://www.gov.uk/government/publications/rates-and-allowances-tax-credits-child-benefit-and-guardians-allowance/tax-credits-child-benefit-and-guardians-allowance">
          Child Benefit rates
        </Source>
        , the rates in{' '}
        <Source href="https://www.gov.uk/government/publications/budget-2026-overview-of-tax-legislation-and-rates-ootlar/annex-a-rates-and-allowances">
          Budget 2026&apos;s overview of tax legislation and rates
        </Source>{' '}
        and its paragraph 1.88 on overpayments, paragraph 2.15 of{' '}
        <Source href="https://www.gov.uk/government/publications/autumn-budget-2024-overview-of-tax-legislation-and-rates-ootlar/autumn-budget-2024-overview-of-tax-legislation-and-rates-ootlar">
          Autumn Budget 2024&apos;s overview
        </Source>
        , and the charge itself in{' '}
        <Source href="https://www.legislation.gov.uk/ukpga/2003/1/part/10/chapter/8">
          the Income Tax (Earnings and Pensions) Act 2003, sections 681B to 681H
        </Source>
        .
      </p>
    </CalculatorGuide>
  )
}
