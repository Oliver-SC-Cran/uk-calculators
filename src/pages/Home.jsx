import { Link } from 'react-router-dom'
import { HELP_TO_BUY_ISA, ISA } from '../lib/rates/isa'
import { NEXT_TAX_YEAR_START, TAX_YEAR } from '../lib/rates/taxYear'
import { percent } from '../lib/format'
import { guides, routes } from '../routes'

// Every calculator, in the three groups shown on the homepage. Names come from
// src/routes.js, so they match the page headings and the related links.
const groups = [
  {
    title: 'Pay and tax',
    calculators: [
      {
        path: '/salary-calculator',
        description: 'Your pay after income tax and National Insurance.',
      },
      {
        path: '/pay-rise-calculator',
        description: 'How much of a rise you keep after tax, student loan and pension.',
      },
      {
        path: '/self-employed-tax-calculator',
        description: 'Tax and National Insurance on your profit, and what to set aside.',
      },
      {
        path: '/student-loan-calculator',
        description: 'Your monthly repayment from your plan and salary.',
      },
      {
        path: '/mileage-allowance-calculator',
        description: 'Tax relief on business miles in your own car, van, motorcycle or bike.',
      },
    ],
  },
  {
    title: 'Work and family',
    calculators: [
      {
        path: '/maternity-pay-calculator',
        description: 'Statutory pay, whether you qualify and your key dates.',
      },
      {
        path: '/child-benefit-calculator',
        description:
          'Your Child Benefit and how much the High Income Child Benefit Charge takes back.',
      },
      {
        path: '/redundancy-calculator',
        description: 'The legal minimum from your age, service and weekly pay.',
      },
      {
        path: '/minimum-wage-calculator',
        description: 'Check your hourly pay against the legal minimum for your age.',
      },
    ],
  },
  {
    title: 'Property and savings',
    calculators: [
      {
        path: '/stamp-duty-calculator',
        description:
          'Stamp duty on a home in England or Northern Ireland, including shared ownership.',
      },
      {
        path: '/mortgage-overpayment-calculator',
        description: 'How much sooner you could pay off your mortgage, and the interest saved.',
      },
      {
        path: '/isa-calculator',
        description: `Your allowance left for ${TAX_YEAR} and your Lifetime ISA bonus.`,
      },
      {
        path: '/lifetime-isa-calculator',
        description: `What the ${percent(ISA.lisaBonusRate)} bonus and growth could add up to, for a first home or later life.`,
      },
      {
        path: '/help-to-buy-isa-calculator',
        description: `Your ${percent(HELP_TO_BUY_ISA.bonusRate)} bonus when you buy, the price limits and the deadlines.`,
      },
      {
        path: '/compound-interest-calculator',
        description: 'What savings or investments could grow to, after charges and inflation.',
      },
      {
        path: '/pension-calculator',
        description:
          'What your workplace pension could grow to, and what it costs after tax relief.',
      },
      {
        path: '/savings-interest-tax-calculator',
        description: `Tax on your savings interest in ${TAX_YEAR}, and from ${NEXT_TAX_YEAR_START} when the rates go up.`,
      },
    ],
  },
]

const nameOf = (path) => routes.find((route) => route.path === path).name

export default function Home() {
  return (
    <>
      <section className="hero">
        <div className="wrap hero__inner">
          <h1>Your money, worked out.</h1>
          <p className="hero__lede">
            Free UK calculators for pay, tax, property and family. Updated for {TAX_YEAR}, with tax
            rates from gov.uk.
          </p>
          <div className="hero__actions">
            <Link to="/salary-calculator" className="button">
              Work out my take-home pay
            </Link>
            <a href="#calculators">See all calculators</a>
          </div>
        </div>
      </section>

      <section className="wrap section" aria-labelledby="calculators">
        <h2 id="calculators" tabIndex={-1}>
          All calculators
        </h2>
        {groups.map(({ title, calculators }) => (
          <div className="group" key={title}>
            <h3 className="group__title">{title}</h3>
            <ul className="tiles">
              {calculators.map(({ path, description }) => (
                <li key={path}>
                  <Link to={path} className="tile">
                    <span className="tile__name">{nameOf(path)}</span>
                    <span className="tile__desc">{description}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className="wrap section section--after" aria-labelledby="guides-heading">
        <h2 id="guides-heading">Guides</h2>
        <ul className="tiles">
          {guides.map(({ path, guide, summary }) => (
            <li key={path}>
              <Link to={path} className="tile">
                <span className="tile__name">{guide}</span>
                <span className="tile__desc">{summary}</span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="back-link">
          <Link to="/guides">See all guides</Link>
        </p>
      </section>
    </>
  )
}
