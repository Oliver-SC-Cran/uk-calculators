import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import CalculatorLayout from '../components/CalculatorLayout'
import { CheckboxField, NumberField, RadioField, SelectField } from '../components/Fields'
import { FieldRow, InputCard, InputSection, MoreOptions } from '../components/InputCard'
import Notice from '../components/Notice'
import ResultCard from '../components/ResultCard'
import {
  checkboxInput,
  choiceInput,
  numberInput,
  problemWith,
  useCalculatorState,
} from '../components/useCalculatorState'
import ChildBenefitGuide from '../guides/ChildBenefitGuide'
import { grossedUp } from '../lib/adjustedNetIncome'
import { calculateChildBenefit } from '../lib/childBenefit'
import { formatDate, formatDeduction, formatGBP, formatGBPPence, percent } from '../lib/format'
import {
  CHILD_BENEFIT_CHARGE,
  CHILD_BENEFIT_CHARGE_PAYMENT,
  CHILD_BENEFIT_CLAIM,
} from '../lib/rates/incomeTax'
import { NEXT_TAX_YEAR, TAX_YEAR } from '../lib/rates/taxYear'
import { MONEY } from '../lib/validation'

// Change this by hand whenever the calculator's figures or rules change.
const LAST_UPDATED = '2026-12-01'

const YEARS = [
  [TAX_YEAR, TAX_YEAR, '6 April 2026 to 5 April 2027'],
  [NEXT_TAX_YEAR, NEXT_TAX_YEAR, 'From 6 April 2027, rates provisional'],
]

const PENSION_TYPES = [
  ['salarySacrifice', 'Salary sacrifice'],
  ['netPay', 'Taken from pay before tax (net pay arrangement)'],
  ['reliefAtSource', 'Relief at source, or paid in yourself'],
]
const pensionName = (type) => PENSION_TYPES.find(([value]) => value === type)[1]

const MAX_CHILDREN = 20
const CHILDREN = { min: 1, max: MAX_CHILDREN, whole: true }
const optionalMoney = { ...MONEY, optional: true, grouped: true }

export default function ChildBenefitCalculator() {
  const state = useCalculatorState(
    {
      taxYear: choiceInput(
        TAX_YEAR,
        YEARS.map(([value]) => value),
      ),
      children: numberInput('2', {
        label: 'Children you get Child Benefit for',
        name: 'the number of children',
        ...CHILDREN,
      }),
      income: numberInput('70,000', {
        label: 'Your income for the year',
        name: 'your income for the year',
        ...MONEY,
        grouped: true,
      }),
      pension: numberInput('', { label: 'Your pension contributions a year', ...optionalMoney }),
      giftAid: numberInput('', { label: 'Your Gift Aid donations a year', ...optionalMoney }),
      hasPartner: checkboxInput(true),
      partnerIncome: numberInput('35,000', {
        label: "Your partner's income for the year",
        name: "your partner's income for the year",
        ...MONEY,
        grouped: true,
      }),
      partnerPension: numberInput('', {
        label: "Your partner's pension contributions a year",
        ...optionalMoney,
      }),
      partnerGiftAid: numberInput('', {
        label: "Your partner's Gift Aid donations a year",
        ...optionalMoney,
      }),
      pensionType: choiceInput(
        'salarySacrifice',
        PENSION_TYPES.map(([value]) => value),
      ),
      partnerPensionType: choiceInput(
        'salarySacrifice',
        PENSION_TYPES.map(([value]) => value),
      ),
      claimant: choiceInput('you', ['you', 'partner']),
    },
    { sharedLinks: true },
  )
  const { children, income, pension, giftAid, partnerIncome, partnerPension, partnerGiftAid } =
    state
  const taxYear = state.taxYear.value
  const hasPartner = state.hasPartner.value
  const pensionType = state.pensionType.value
  const partnerPensionType = state.partnerPensionType.value
  const claimant = state.claimant.value

  const problem = problemWith(
    children,
    income,
    pension,
    giftAid,
    ...(hasPartner ? [partnerIncome, partnerPension, partnerGiftAid] : []),
  )

  const r = useMemo(
    () =>
      calculateChildBenefit({
        children: children.value,
        you: { income: income.value, pension: pension.value, pensionType, giftAid: giftAid.value },
        partner: hasPartner
          ? {
              income: partnerIncome.value,
              pension: partnerPension.value,
              pensionType: partnerPensionType,
              giftAid: partnerGiftAid.value,
            }
          : null,
        claimant,
        taxYear,
      }),
    [
      children.value,
      income.value,
      pension.value,
      pensionType,
      giftAid.value,
      hasPartner,
      partnerIncome.value,
      partnerPension.value,
      partnerPensionType,
      partnerGiftAid.value,
      claimant,
      taxYear,
    ],
  )

  const payerIsYou = r.payer === 'you'
  const whose = payerIsYou ? 'Your' : "Your partner's"
  const otherIncome = hasPartner ? (payerIsYou ? r.partner : r.you).adjustedNetIncome : 0
  const weeksText = `${r.benefit.weeks} weeks`

  const rows = [
    ['Child Benefit a week', formatGBPPence(r.benefit.eachWeek)],
    [`Child Benefit for the year (${weeksText})`, formatGBPPence(r.benefit.total)],
    ['Your adjusted net income', formatGBPPence(r.you.adjustedNetIncome)],
    hasPartner && [
      "Your partner's adjusted net income",
      formatGBPPence(r.partner.adjustedNetIncome),
    ],
    ['Who pays the charge', r.charge > 0 ? (payerIsYou ? 'You' : 'Your partner') : 'No one'],
    ['Share of the Child Benefit charged', percent(r.percentage / 100)],
    ['High Income Child Benefit Charge', formatDeduction(r.charge)],
  ].filter(Boolean)

  const notices = []
  if (!problem) {
    if (r.overThreshold && r.percentage > 0) {
      const toThreshold = r.payerIncome - r.threshold
      notices.push(
        <Notice key="pension">
          Pension contributions and Gift Aid lower adjusted net income.{' '}
          {payerIsYou ? 'Yours' : whose} is {formatGBPPence(toThreshold)} over{' '}
          {formatGBP(r.threshold)}, where there is no charge. It would take{' '}
          {formatGBPPence(toThreshold)} of salary sacrifice or net pay contributions to bring it
          down to {formatGBP(r.threshold)}, or {formatGBPPence(toThreshold / grossedUp(1, taxYear))}{' '}
          paid into a relief at source pension or given with Gift Aid, because those count with the
          basic rate relief added.
          {otherIncome > r.threshold &&
            ` ${payerIsYou ? "Your partner's" : 'Your'} adjusted net income is also over ${formatGBP(r.threshold)}, so once it is the higher of the two, the charge is worked out on it instead.`}{' '}
          The <Link to="/salary-calculator">take-home pay calculator</Link> shows what a pension
          contribution changes on a payslip.
        </Notice>,
      )
    }
    if (r.charge > 0) {
      notices.push(
        <Notice key="paying">
          The charge can be paid through a tax code, with HMRC&apos;s online service, by someone who
          does not need a Self Assessment tax return for another reason, up to{' '}
          {CHILD_BENEFIT_CHARGE_PAYMENT.payeBy} after the tax year. Otherwise it goes on a Self
          Assessment return, and someone who does not send one already needs to register by{' '}
          {CHILD_BENEFIT_CHARGE_PAYMENT.registerForSelfAssessmentBy} after the tax year.
        </Notice>,
      )
    }
    notices.push(
      <Notice key="opt-out">
        You can claim Child Benefit and choose not to be paid it. Then there is no charge, and the
        claim still gives National Insurance credits towards the State Pension while a child is
        under {CHILD_BENEFIT_CLAIM.nationalInsuranceCreditsChildUnder}, and your child a National
        Insurance number shortly before they turn {CHILD_BENEFIT_CLAIM.childsNumberAround}. Payments
        can be restarted at any time.
      </Notice>,
    )
    const govUkCharge = Math.floor((r.percentage * r.benefit.total) / 100 + 1e-9)
    if (govUkCharge !== r.charge) {
      notices.push(
        <Notice key="rounding">
          The law rounds the Child Benefit for the year down to the pound before the share is taken.
          gov.uk&apos;s Child Benefit tax calculator does not, so it shows {formatGBP(govUkCharge)}{' '}
          for these figures, {formatGBP(govUkCharge - r.charge)} more.
        </Notice>,
      )
    }
    if (taxYear === NEXT_TAX_YEAR) {
      notices.push(
        <Notice key="next-year">
          The {NEXT_TAX_YEAR} Child Benefit rates are from Budget 2026, and HMRC marks them
          provisional. The {formatGBP(r.threshold)} threshold and the taper are the law as it stands
          on {formatDate(LAST_UPDATED)}: no change to them has been announced.
        </Notice>,
      )
    }
  }

  const lede = `Your Child Benefit for ${TAX_YEAR} or ${NEXT_TAX_YEAR}, and how much the High Income Child Benefit Charge takes back when adjusted net income is over ${formatGBP(CHILD_BENEFIT_CHARGE.threshold)}.`

  return (
    <CalculatorLayout
      title="Child Benefit calculator"
      lede={lede}
      updated={LAST_UPDATED}
      checkedAgainst="gov.uk and legislation.gov.uk"
      inputs={
        <>
          <InputCard>
            <InputSection title="Tax year">
              <RadioField
                id="tax-year"
                label="Tax year"
                hideLabel
                value={taxYear}
                onChange={state.taxYear.set}
                options={YEARS}
              />
            </InputSection>

            <InputSection title="Your children">
              <FieldRow>
                <NumberField
                  id="children"
                  hint="Under 16, or under 20 in approved education or training."
                  size="full"
                  field={children}
                />
              </FieldRow>
            </InputSection>

            <InputSection title="Your income">
              <FieldRow>
                <NumberField
                  id="income"
                  hint="Before tax and before any pension comes off: pay, bonus, taxable benefits, savings interest, dividends, profits and rent."
                  before="£"
                  decimal
                  size="full"
                  field={income}
                />
              </FieldRow>
              <FieldRow>
                <NumberField
                  id="pension"
                  optional
                  hint={pensionHint(pensionType)}
                  before="£"
                  decimal
                  field={pension}
                />
                <NumberField
                  id="gift-aid"
                  optional
                  hint="What you gave, not what the charity claims back."
                  before="£"
                  decimal
                  field={giftAid}
                />
              </FieldRow>
            </InputSection>

            <InputSection title="Your partner">
              <CheckboxField
                id="has-partner"
                label="Partner"
                hint="Married, in a civil partnership or living together, and not permanently separated."
                checked={hasPartner}
                onChange={state.hasPartner.set}
              >
                I live with a partner
              </CheckboxField>
              {hasPartner && (
                <>
                  <FieldRow>
                    <NumberField
                      id="partner-income"
                      hint="The same kinds of income, before tax and before any pension comes off."
                      before="£"
                      decimal
                      size="full"
                      field={partnerIncome}
                    />
                  </FieldRow>
                  <FieldRow>
                    <NumberField
                      id="partner-pension"
                      optional
                      hint={pensionHint(partnerPensionType)}
                      before="£"
                      decimal
                      field={partnerPension}
                    />
                    <NumberField
                      id="partner-gift-aid"
                      optional
                      hint="What they gave, not what the charity claims back."
                      before="£"
                      decimal
                      field={partnerGiftAid}
                    />
                  </FieldRow>
                </>
              )}
            </InputSection>

            <MoreOptions
              title="Pensions and who gets the Child Benefit"
              summary={[
                pensionName(pensionType),
                hasPartner &&
                  `Child Benefit paid to ${claimant === 'you' ? 'you' : 'your partner'}`,
              ]
                .filter(Boolean)
                .join(' · ')}
            >
              <FieldRow>
                <SelectField
                  id="pension-type"
                  label="How you pay into your pension"
                  size="full"
                  value={pensionType}
                  onChange={state.pensionType.set}
                >
                  {PENSION_TYPES.map(([value, text]) => (
                    <option key={value} value={value}>
                      {text}
                    </option>
                  ))}
                </SelectField>
                {hasPartner && (
                  <SelectField
                    id="partner-pension-type"
                    label="How your partner pays into their pension"
                    size="full"
                    value={partnerPensionType}
                    onChange={state.partnerPensionType.set}
                  >
                    {PENSION_TYPES.map(([value, text]) => (
                      <option key={value} value={value}>
                        {text}
                      </option>
                    ))}
                  </SelectField>
                )}
                {hasPartner && (
                  <SelectField
                    id="claimant"
                    label="Who gets the Child Benefit"
                    hint="This only matters when you both have the same adjusted net income. Then the one who gets it pays the charge."
                    size="full"
                    value={claimant}
                    onChange={state.claimant.set}
                  >
                    <option value="you">Me</option>
                    <option value="partner">My partner</option>
                  </SelectField>
                )}
              </FieldRow>
            </MoreOptions>
          </InputCard>

          <Notice>
            This works out a whole tax year, with the same children and the same partner all year,
            and Child Benefit paid every week. The charge works the same way across the UK. It is
            based on each partner&apos;s own adjusted net income, never the two added together.
          </Notice>
        </>
      }
      result={
        <ResultCard
          label={`Child Benefit in ${taxYear}`}
          figures={[
            { value: formatGBPPence(r.kept), per: 'you keep after the charge' },
            { value: formatGBP(r.charge), per: 'High Income Child Benefit Charge' },
          ]}
          prompt={problem}
          shareLink={state.shareLink}
        >
          <table className="result-table result-table--total">
            <caption>Child Benefit and the charge</caption>
            <tbody>
              {rows.map(([label, value]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  <td>{value}</td>
                </tr>
              ))}
              <tr>
                <th scope="row">You keep</th>
                <td>{formatGBPPence(r.kept)}</td>
              </tr>
            </tbody>
          </table>
          <p className="result-card__line">{taperLine(r, whose)}</p>
        </ResultCard>
      }
      notices={notices.length > 0 ? notices : null}
      working={problem ? null : r.working}
      guide={<ChildBenefitGuide />}
      guides={['/guides/100k-tax-trap', '/guides/budget-2026']}
      related={['/salary-calculator', '/pension-calculator', '/pay-rise-calculator']}
    />
  )
}

function pensionHint(type) {
  if (type === 'reliefAtSource')
    return 'What is paid in from take-home pay or savings, before the basic rate relief is added.'
  if (type === 'netPay') return 'What comes off pay before tax.'
  return 'The pay given up for the pension.'
}

// Where the charge starts and where it takes all of the Child Benefit.
function taperLine(r, whose) {
  const start = formatGBP(r.firstChargedAt)
  const all = formatGBP(r.fullyRepaidAt)
  if (r.percentage === 0) {
    return `There is no charge while the higher adjusted net income is under ${start}. From ${all} the charge takes all of the Child Benefit, to the pound.`
  }
  if (r.percentage >= 100) {
    return `${whose} adjusted net income is ${all} or more, so the charge takes all of the Child Benefit, to the pound. It starts at ${start}.`
  }
  return `The charge started at ${start} and takes all of the Child Benefit, to the pound, from ${all}. ${whose} adjusted net income is ${formatGBPPence(r.fullyRepaidAt - r.payerIncome)} under that.`
}
