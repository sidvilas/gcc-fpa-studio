// Plain-language reference content shown in the app and written into the deck.

export const MODEL_INFO: { what: string; fits: string; watch: string }[] = [
  { what: 'You set up your own legal entity, hire your own people and run the centre yourself.', fits: 'Long-term, strategic work, IP-heavy engineering, firms that want full control and can wait 12 to 24 months.', watch: 'Highest upfront spend and management load. First hires take months, and you carry all hiring and compliance risk.' },
  { what: 'A partner builds and runs the centre for a set period, then you take it over for a pre-agreed price.', fits: 'First-time builders who want speed and lower day-one risk, but want to own the centre in the end.', watch: 'Fix the transfer price in the contract at signing. A second set-up cost can appear at handover if it is left open.' },
  { what: 'You own the entity from day one. A partner helps with set-up, hiring and compliance for a short, fixed period.', fits: 'Companies that know their target model but lack local know-how. Common for mid-sized centres.', watch: 'You still carry the hiring and operating risk once the partner steps back.' },
  { what: 'You and a local partner share ownership, cost and control, often with a buy-out later.', fits: 'Strategic partnerships, regulated sectors or markets where a local partner adds access or credibility.', watch: 'Slow to agree and costly to unwind. Governance and exit terms matter more than the cost model.' },
  { what: 'A vendor delivers the work from its own facilities for a fee. You own no entity and no people.', fits: 'Routine, process-led work such as customer care or transaction processing, and teams that need to start quickly.', watch: 'Lowest control and a vendor margin on top of cost. Switching later is hard and the knowledge sits with the vendor.' },
  { what: 'You keep strategic and engineering work in your own centre and give routine, process-led work to a vendor.', fits: 'Mixed scope: a captive core for IP-heavy teams and a vendor for high-volume work.', watch: 'Two operating models to govern. Interfaces between the captive and the vendor need clear ownership.' },
  { what: 'A provider supplies a ready-made platform, serviced seats and an employer of record. You direct the team.', fits: 'Small teams (under 150), pilots and testing a new location before committing capital.', watch: 'Per-seat premium and limited scale. Moving to your own entity later means a transfer of people.' },
];

export const FUNCTION_INFO: Record<string, { moves: string; why: string; watch: string }> = {
  cs: { moves: 'Voice, chat and email support, order care, back-office service requests.', why: 'High volume, shift-based and process-led. Savings come mostly from lower wages and 24-hour coverage.', watch: 'Attrition is the main cost lever. Night-shift transport and language skills drive the cost per seat.' },
  fa: { moves: 'Accounts payable and receivable, record to report, reconciliations, reporting, tax and treasury support.', why: 'Standard processes with strong control frameworks. It is the most common first function to move.', watch: 'Controls and audit trail. Keep a small onshore team for judgement-heavy work.' },
  hr: { moves: 'Payroll, benefits administration, onboarding, HR helpdesk, talent operations.', why: 'Rules-based work with a clear service model. Pairs well with finance in a shared services centre.', watch: 'Data privacy and local labour law knowledge.' },
  pr: { moves: 'Sourcing support, purchase orders, supplier onboarding, spend analytics.', why: 'Transaction-heavy with room for analytics-led savings on the spend it manages.', watch: 'Category expertise tends to stay onshore.' },
  ito: { moves: 'Service desk, infrastructure and cloud operations, monitoring, end-user support, DevOps.', why: 'Round-the-clock operations where a follow-the-sun model reduces cost and gives night coverage.', watch: 'Security access and incident response ownership.' },
  app: { moves: 'Application build and maintenance, testing, enterprise platforms such as ERP and CRM.', why: 'Large talent pools. Value comes from capacity and speed as well as cost.', watch: 'Senior talent is scarce and expensive. Plan the pyramid carefully.' },
  eng: { moves: 'Product engineering, embedded systems, R&D, platform and design work.', why: 'The reason is capability and speed more than cost. Savings are real but smaller than in operations.', watch: 'IP protection, engineering leadership and long ramp times.' },
  dat: { moves: 'Data engineering, analytics, machine learning and AI delivery.', why: 'Scarce skills, strong local ecosystems and growing demand.', watch: 'Salary inflation is the highest here. Cloud and compute cost rises with scale.' },
  cyb: { moves: 'Security operations, monitoring, vulnerability management, identity and access.', why: 'Needs 24-hour cover. Offshore monitoring is common while architecture stays onshore.', watch: 'Regulatory limits on where data and security operations may sit.' },
};

export const COUNTRY_NOTES: Record<string, { title: string; points: string[] }> = {
  IN: {
    title: 'India',
    points: [
      'Corporate tax is about 25.17% for companies that do not claim older incentives. The model applies this to the centre profit (the transfer pricing markup).',
      'Transfer pricing: most centres bill the parent cost plus a markup. A safe harbour rate has existed for IT and related services, and the rules were revised from 1 April 2026. Confirm the current margin with a tax adviser.',
      'Permanent establishment risk: decisions made by the centre must match the contract form, otherwise the parent can be treated as taxable in India.',
      'Labour: provident fund, gratuity and insurance sit in the benefits line. New Labour Codes change some definitions of wages and overtime.',
      'State policies in several states offer capital or payroll support for GCCs. The incentive input is off by default.',
      'Talent: the deepest pool for technology, finance and operations. Attrition is the main cost risk, and Tier-2 cities cost 25 to 50% less.',
    ],
  },
  AE: {
    title: 'UAE',
    points: [
      'Federal corporate tax is 9% above AED 375,000 of profit. A Qualifying Free Zone Person can pay 0% on qualifying income if it has real substance and meets the activity tests. The free-zone cities in the library assume this. Confirm with a tax adviser.',
      'Pillar Two: large multinational groups may face a 15% minimum tax. Switch it on in the global assumptions to see the effect.',
      'No personal income tax. Salaries are all-in packages, with medical insurance and an end-of-service gratuity that builds with years of service.',
      'Costs: each hire needs a visa, medical and Emirates ID. A free-zone licence costs from roughly AED 12,500 a year, and premium zones such as DMCC and DIFC cost more.',
      'Rent is higher in DIFC and Downtown, and lower in the northern emirates.',
      'Talent: smaller local pool, so many hires are expatriates. The UAE suits regional hubs, senior roles and finance, and less often high-volume operations.',
    ],
  },
};

export const LIMITS: string[] = [
  'It is a planning model. It does not replace vendor quotes, a signed lease or a tax opinion.',
  'Salary, rent and benefit levels are indicative market ranges. Replace them with your own data before a decision.',
  'It does not model income tax on employees, withholding tax, GST or VAT, customs, or the tax treatment of each local incentive in detail.',
  'It does not decide the legal structure (subsidiary, branch, free-zone entity) or confirm permanent establishment or transfer pricing outcomes.',
  'It uses annual periods. Monthly hiring plans, seasonality and working-capital timing are not modelled.',
  'It treats hiring plans as given. It does not test whether the talent market can supply the people in the time assumed.',
  'Productivity is captured by one ratio (centre FTE per onshore FTE). Quality, service levels and customer impact are not priced.',
  'It does not price business disruption, loss of institutional knowledge, reputational risk or geopolitical risk.',
  'Each operating model is a set of editable parameters. Real contracts vary, so treat the model ranking as a starting point for negotiation.',
  'The currency view converts at fixed rates. It does not forecast exchange rates beyond the depreciation input.',
  'Optimisation levers are assumptions of share by year. They are not tied to a specific automation or vendor plan.',
  'The Excel file recalculates the selected case. The comparison, sensitivity and scenario tables are values from the app engine at the time of export.',
];

export const KPI_GOVERNANCE: { k: string; why: string }[] = [
  { k: 'Cost per FTE by function', why: 'The core unit cost. Track against the plan every quarter.' },
  { k: 'Attrition and time to fill', why: 'Each leaver costs recruiting plus lost productivity and slows the ramp.' },
  { k: 'Seat utilisation', why: 'Unused seats are the fastest facilities saving.' },
  { k: 'Transfer pricing margin vs policy', why: 'Keeps the centre within the agreed arm\'s length range.' },
  { k: 'Dual running months left', why: 'The largest one-time cost and the easiest to let slip.' },
  { k: 'Automation delivered vs plan', why: 'The biggest lever in years 3 to 5 needs an owner and a date.' },
  { k: 'Currency and wage inflation vs budget', why: 'Both can erase a year of savings.' },
];

export const LINE_GROUPS: { title: string; items: [string, string][] }[] = [
  { title: 'People', items: [['salT', 'Salaries'], ['bonus', 'Bonus'], ['benef', 'Benefits and statutory'], ['pyrSave', 'Less: pyramid lever'], ['t2Save', 'Less: lower-cost location lever'], ['attrCost', 'Attrition replacement'], ['recruit', 'Recruiting new roles'], ['training', 'Training'], ['onboard', 'Onboarding and visas']] },
  { title: 'Facilities', items: [['rent', 'Rent and common area'], ['util', 'Power and utilities'], ['house', 'Housekeeping and security'], ['land', 'Landscaping and grounds'], ['cafe', 'Cafeteria and pantry'], ['trans', 'Employee transport']] },
  { title: 'Technology', items: [['device', 'End-user devices'], ['software', 'Software and licences'], ['cloud', 'Cloud and compute'], ['network', 'Network and security']] },
  { title: 'Management and admin', items: [['lead', 'Site leadership'], ['ga', 'Audit, compliance, insurance'], ['overrun', 'Scenario overrun']] },
  { title: 'Provider and transfer fees', items: [['fee', 'Provider markup'], ['capRec', 'Provider capex recovery'], ['xfer', 'Transfer or buy-out fee'], ['otProv', 'Build or transition fee']] },
  { title: 'One-time setup and transition', items: [['otEntity', 'Entity and legal setup'], ['otFit', 'Office fit-out'], ['otIt', 'IT and network setup'], ['otKt', 'Knowledge transfer'], ['otDual', 'Dual running'], ['otSev', 'Severance onshore'], ['otRet', 'Retention bonuses'], ['otPmo', 'Programme office'], ['otCont', 'Contingency'], ['delayCost', 'Work kept onshore during ramp-up']] },
  { title: 'Tax', items: [['tpTax', 'Group tax effect of transfer pricing']] },
];

