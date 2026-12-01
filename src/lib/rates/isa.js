// ISA and Lifetime ISA rules, from gov.uk's ISA and Lifetime ISA guides.
// Re-check every April, then add the new tax year below the last one.
// Sources: https://www.gov.uk/individual-savings-accounts
//          https://www.gov.uk/lifetime-isa

import { forTaxYear } from './taxYear.js'

export const ISA_RATES = {
  '2026/27': {
    overallAllowance: 20000, // combined limit across Cash, Stocks & Shares and LISA
    minAge: 18, // you must be 18 or over to open an ISA
    lisaLimit: 4000, // counts within the overall allowance, not on top of it
    lisaBonusRate: 0.25,
    lisaMinOpenAge: 18,
    lisaMaxOpenAge: 40, // must open a LISA before your 40th birthday
    lisaMaxContributionAge: 50, // existing LISA holders can keep contributing until 50
    lisaAccessAge: 60, // withdrawals are free of the charge from this age
    lisaWithdrawalChargeRate: 0.25, // on withdrawals that are not for a first home or after 60
    lisaPropertyCap: 450000, // most a first home can cost without a charge
    // From 29 October 2026, money taken out to buy a first home that costs more
    // than lisaPropertyCap, and meets the other rules, has this lower charge.
    // It takes back the bonus and leaves what was paid in. Checked on gov.uk on
    // 29 October 2026 (https://www.gov.uk/lifetime-isa/withdrawing-money-from-your-lifetime-isa).
    lisaOverCapChargeRate: 0.2,
    lisaOverCapChargeFrom: '29 October 2026',
    lisaMonthsBeforePurchase: 12, // months between first payment in and buying
    lisaTerminalIllnessMonths: 12, // no charge if terminally ill with less than this to live
  },
}

// The current tax year's figures, for page copy and guides.
export const ISA = forTaxYear(ISA_RATES)

// Not a rate, so not kept by tax year: the cut to the cash ISA limit that was
// announced at Budget 2025 and scrapped at Budget 2026, for the guide that
// explains what happened. The limit stays at the overall allowance for
// everyone. The cut and the three rules planned with it (no transfers into
// cash ISAs from a stocks and shares or innovative finance ISA under 65, the
// money market fund rule, and the charge on interest from cash in a stocks and
// shares or innovative finance ISA, at the savings basic rate) were all in the
// Individual Savings Account (Amendment) (No. 2) Regulations 2026. The
// Individual Savings Account (Amendment and Revocation) Regulations 2026
// revoke them in full (regulation 12). The rest of those new regulations is
// about how ISA providers report to HMRC, and brings in none of the four.
// HMRC's impact note on them was not on gov.uk on 1 December 2026.
// Sources: https://www.gov.uk/government/publications/budget-2026-overview-of-tax-legislation-and-rates-ootlar/budget-2026-overview-of-tax-legislation-and-rates-ootlar (paragraph 2.5)
//          https://www.gov.uk/government/publications/budget-2026-document/budget-2026-html
//          https://www.gov.uk/government/publications/reduction-in-the-cash-individual-savings-account-isa-limit
//          https://www.legislation.gov.uk/uksi/2026/1018/made (regulations 6, 9, 13 and 15)
//          https://www.legislation.gov.uk/uksi/2026/1218/made
export const CASH_ISA_CUT_SCRAPPED = {
  checkedOn: '1 December 2026',
  announced: 'November 2025', // at the Autumn Budget 2025
  // The regulations for the cut.
  regulations: {
    name: 'Individual Savings Account (Amendment) (No. 2) Regulations 2026',
    number: 'SI 2026/1018',
    url: 'https://www.legislation.gov.uk/uksi/2026/1018/made',
    made: '10 September 2026',
    laid: '14 September 2026',
  },
  wouldHaveStarted: '6 April 2027',
  plannedCashLimit: 12000, // for people under the age below
  plannedFullAllowanceAge: 65, // from the tax year you turn this age
  // HMRC's note gave 22%: the regulations set it at the savings basic rate,
  // which was to be 22% from 6 April 2027 when they were made.
  plannedCashInterestChargeRate: 0.22,
  scrapped: '28 October 2026', // at Budget 2026
  newRegulationsDue: 'November 2026', // what the government said at Budget 2026
  // The regulations that revoke them.
  revocation: {
    name: 'Individual Savings Account (Amendment and Revocation) Regulations 2026',
    number: 'SI 2026/1218',
    url: 'https://www.legislation.gov.uk/uksi/2026/1218/made',
    made: '18 November 2026',
    laid: '19 November 2026',
    inForce: '6 April 2027',
  },
}

// Not a rate, so not kept by tax year: the Help to Buy ISA, which closed to new
// savers in 2019, for the Help to Buy ISA calculator and the Lifetime ISA guide.
// Existing accounts can still be paid into, and their bonus claimed, until the
// dates below. gov.uk's Help to Buy ISA page gives these dates as months only
// ("until November 2029", "until November 2030"), and HM Treasury's savings
// statistics give the days. HM Treasury's response on the First Time Buyer ISA
// says Help to Buy ISAs are "due to close" on 1 December 2030.
//
// The bonus is 25% of the balance when the account is closed, interest
// included, and it has a minimum of £400 (HM Treasury's scheme outline,
// paragraphs 3.10 and 3.11, and gov.uk's 2016 story). gov.uk's example table
// starts at £1,600 savings and a £400 bonus. The conveyancer applies for it
// within 12 months of the account being closed (gov.uk's 2016 story, and
// HMRC's conveyancers' Lifetime ISA guidance, updated 28 October 2026). How
// the bonus is rounded is not published. gov.uk does not say what counts as
// London. All checked on 1 December 2026.
// Sources: https://www.gov.uk/help-to-buy-isa
//          https://www.gov.uk/government/statistics/annual-savings-statistics-2026/annual-savings-statistics-background-and-methodology (section 3.4)
//          https://www.gov.uk/government/publications/help-to-buy-isa (the scheme outline, March 2015)
//          https://www.gov.uk/government/news/help-to-buy-isa-6-things-you-might-not-know
//          https://www.gov.uk/government/publications/conveyancers-lifetime-isa-technical-guidance/conveyancers-lifetime-isa-technical-guidance
//          https://www.gov.uk/lifetime-isa/withdrawing-money-from-your-lifetime-isa
//          https://www.gov.uk/guidance/transfer-lifetime-isas-between-managers
export const HELP_TO_BUY_ISA = {
  checkedOn: '1 December 2026',
  closedToNewSavers: '30 November 2019',
  paymentsUntil: '30 November 2029',
  // The last month a payment can go in, for the calculator.
  lastPaymentMonth: '2029-11',
  bonusClaimBy: '1 December 2030',
  // The last month a purchase gets the bonus in the calculator: the bonus has
  // to be claimed by 1 December 2030.
  lastBuyingMonth: '2030-11',
  monthlyLimit: 200, // the most you can pay in each month
  firstMonthExtra: 1000, // more that could be paid in when the account was opened
  bonusRate: 0.25, // of the closing balance, interest included, when you buy your first home
  minBonus: 400, // so the closing balance must be at least £1,600
  maxBonus: 3000, // reached on a closing balance of £12,000
  claimWithinMonthsOfClosing: 12,
  propertyCap: 250000, // the most the home can cost
  propertyCapLondon: 450000, // the most the home can cost in London
}

// Not a rate, so not kept by tax year: the First Time Buyer ISA, which replaces
// the Lifetime ISA for new savers. Only what HM Treasury's response to the
// consultation (28 October 2026) and the Budget 2026 document confirm. Both say
// a Lifetime ISA opened before `from` carries on under the current rules, paying
// in included. Re-check gov.uk each time the ISA pages are edited.
// Sources: https://www.gov.uk/government/consultations/first-time-buyer-isa-consultation
//          https://assets.publishing.service.gov.uk/media/6ae0cc8216428df53760625c/First_Time_Buyer_ISA_Consultation_-_Government_Response.pdf
//          https://www.gov.uk/government/publications/budget-2026-document/budget-2026-html
//          ("A secure place to live", "Property taxation" and the table of policy decisions)
export const LIFETIME_ISA_REFORM = {
  checkedOn: '30 October 2026',
  responsePublished: '28 October 2026',
  consultationOpened: '22 June 2026',
  consultationClosed: '18 August 2026',
  // Paragraphs 2.3 to 2.8 and chapter 3 of the response.
  firstTimeBuyerIsa: {
    from: '6 April 2029', // the Budget's table of policy decisions, and paragraph 2.5
    yearlyLimit: 4000, // a tax year, counted in the overall ISA allowance, no lifetime limit
    bonusRate: 0.25, // on the final balance, growth included, paid when it is used for a first home
    bonusCap: 20000, // the most bonus in all
    propertyCap: 450000,
    minAge: 18, // no upper age limit
    monthsHeld: 12, // "Held account for 1 year" before the bonus can be used
    // The bonus is paid at exchange, and the purchase must complete within this
    // many days of claiming it (chapter 3).
    daysToComplete: 90,
    // "No withdrawal charge" (chapter 3). The Budget says paying the bonus only
    // for a first home avoids "the need for any withdrawal charge".
    withdrawalChargeRate: 0,
    // A Help to Buy ISA can be moved in whole, outside the yearly limit, from
    // `from` until this date, when Help to Buy ISAs are due to close (paragraph 2.5).
    helpToBuyTransfersUntil: '1 December 2030',
  },
}
