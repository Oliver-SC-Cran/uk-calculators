// The component file for each path in src/routes.js, under src/pages/. Each
// one is built to its own JavaScript file, so a page only loads its own code
// (see src/pageLoader.js). Every path in routes.js needs a file here, and so does
// the 404 page. src/routes.test.js checks both.

export const pageFiles = {
  '/': 'Home',
  '/salary-calculator': 'SalaryCalculator',
  '/pay-rise-calculator': 'PayRiseCalculator',
  '/self-employed-tax-calculator': 'SelfEmployedTaxCalculator',
  '/mileage-allowance-calculator': 'MileageAllowanceCalculator',
  '/redundancy-calculator': 'RedundancyCalculator',
  '/isa-calculator': 'ISACalculator',
  '/lifetime-isa-calculator': 'LifetimeIsaCalculator',
  '/help-to-buy-isa-calculator': 'HelpToBuyIsaCalculator',
  '/savings-interest-tax-calculator': 'SavingsTaxCalculator',
  '/compound-interest-calculator': 'CompoundInterestCalculator',
  '/pension-calculator': 'PensionCalculator',
  '/mortgage-overpayment-calculator': 'MortgageOverpaymentCalculator',
  '/stamp-duty-calculator': 'StampDutyCalculator',
  '/maternity-pay-calculator': 'MaternityPayCalculator',
  '/child-benefit-calculator': 'ChildBenefitCalculator',
  '/minimum-wage-calculator': 'MinimumWageCalculator',
  '/student-loan-calculator': 'StudentLoanCalculator',
  '/guides': 'guides/Guides',
  '/guides/100k-tax-trap': 'guides/TaxTrap',
  '/guides/overpay-mortgage-or-save': 'guides/OverpayOrSave',
  '/guides/how-to-read-your-payslip': 'guides/Payslip',
  '/guides/cash-isa-changes-april-2027': 'guides/CashIsaChanges',
  '/guides/budget-2026': 'guides/Budget2026',
  '/guides/first-time-buyer-isa-vs-lifetime-isa': 'guides/FirstTimeBuyerIsa',
  '/about': 'About',
  '/how-we-check': 'HowWeCheck',
  '/contact': 'Contact',
  '/privacy': 'Privacy',
  '/cookies': 'Cookies',
  '/terms': 'Terms',
  '/404': 'NotFound',
}
