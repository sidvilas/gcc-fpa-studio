// Facts used by the assessment. Each carries source ids (see sources.ts). Nothing here is invented:
// where no public source ranks something, the value is marked 'judgement' and the app says so.

export interface CityFact {
  name: string; // must match the India city names in the cost library
  units?: number; // GCC units, FY26E (S2)
  talentShare?: number; // share of India's installed GCC talent (S3)
  rentInr?: number; // Grade A office rent, INR per sq ft per month
  rentYear?: string;
  rentSrc?: string;
  incentive: 0 | 1 | 2 | 3; // judgement: 0 none documented, 3 several documented instruments
  incentiveNote: string;
  fit: { eng: number; data: number; neutral: number }; // 0 to 100, judgement from S31 and S6
  note: string;
  src: string[];
}

export const CITY_FACTS: CityFact[] = [
  { name: 'Bengaluru', units: 1080, talentShare: 0.34, rentInr: 100.6, rentYear: '2026', rentSrc: 'S14', incentive: 1,
    incentiveNote: 'Karnataka GCC Policy 2024 to 2029. The richest support (rent assistance up to Rs 2 crore, 50 percent) is for sites beyond Bengaluru; the core city gets property tax reimbursement of 30 percent for three years.',
    fit: { eng: 100, data: 100, neutral: 60 }, note: 'Deepest engineering, AI and data talent. Highest competition for the same people.', src: ['S2', 'S3', 'S14', 'S18', 'S19', 'S31'] },
  { name: 'Hyderabad', units: 515, talentShare: 0.14, rentInr: 72, rentYear: '2025', rentSrc: 'S15', incentive: 2,
    incentiveNote: 'Telangana runs state ICT incentives; confirm current capital, rental and payroll terms with the state agency.',
    fit: { eng: 90, data: 90, neutral: 60 }, note: 'Fastest-growing hub: HFS reports it passed Bengaluru in 2025 for new setups.', src: ['S2', 'S3', 'S15', 'S37', 'S31'] },
  { name: 'Pune', talentShare: 0.13, rentInr: 80, rentYear: '2025', rentSrc: 'S15', incentive: 3,
    incentiveNote: 'Maharashtra GCC Policy 2025: 20 percent capital subsidy or 10 to 20 percent rental subsidy for five years, payroll subsidy up to Rs 5 crore a year, 5 percent interest subsidy on term loans.',
    fit: { eng: 90, data: 70, neutral: 60 }, note: 'Strong engineering and embedded base; cost and attrition run below Bengaluru in vendor surveys.', src: ['S3', 'S15', 'S20', 'S30', 'S31'] },
  { name: 'Chennai', rentInr: 72, rentYear: '2025', rentSrc: 'S15', incentive: 2,
    incentiveNote: 'Tamil Nadu payroll subsidy for jobs paying over Rs 1 lakh a month (30, 20, 10 percent over three years, state budget 2024-25). Confirm it is still open.',
    fit: { eng: 70, data: 55, neutral: 60 }, note: 'Anchors manufacturing, BFSI and embedded work. GCC office leasing fell 13 percent in the first nine months of 2026 (JLL).', src: ['S15', 'S16', 'S22', 'S30', 'S31'] },
  { name: 'Delhi NCR (Gurugram, Noida)', units: 490, rentInr: 105, rentYear: '2026', rentSrc: 'S14', incentive: 3,
    incentiveNote: 'Haryana GCC Policy 2025 and Invest UP: land subsidy of 30 to 50 percent, capital subsidy up to Rs 250 million, payroll and EPF reimbursement.',
    fit: { eng: 60, data: 50, neutral: 60 }, note: 'Large corporate base; GCC leasing fell 17 percent in the first nine months of 2026 (JLL).', src: ['S2', 'S14', 'S16', 'S21'] },
  { name: 'Mumbai', rentInr: 125, rentYear: '2026', rentSrc: 'S14', incentive: 3,
    incentiveNote: 'Maharashtra GCC Policy 2025 applies (see Pune). Mumbai is the highest-rent office market in the Knight Frank set.',
    fit: { eng: 40, data: 50, neutral: 60 }, note: 'Best for finance and risk-facing teams that sit close to banks and regulators.', src: ['S14', 'S20'] },
  { name: 'Tier-2 (Coimbatore, Kochi, Ahmedabad)', rentInr: 44, rentYear: '2025 (Ahmedabad)', rentSrc: 'S14', incentive: 3,
    incentiveNote: 'Karnataka Beyond Bengaluru, Gujarat and Madhya Pradesh GCC policies, and Tamil Nadu support smaller cities with the strongest packages.',
    fit: { eng: 40, data: 40, neutral: 60 }, note: 'Vendor surveys put cost 25 to 30 percent below Bengaluru with attrition of 12 to 15 percent. Smaller specialist pools.', src: ['S17', 'S18', 'S30', 'S14'] },
];

// Benchmarks and rules of thumb. 'kind' tells the reader how firm each one is.
export const BENCH = {
  mpe: { // minimum practical scale for an own centre
    small: 50, viable: 100, strong: 200,
    note: 'Centres under about 100 people carry roughly 40 percent higher cost per head than an equivalent provider arrangement; above about 200 the own centre is usually cheaper per head.',
    src: ['S29'], kind: 'vendor claim, directional',
  },
  breakevenYears: { lo: 3, hi: 5, note: 'Reported break-even for an own centre is three to five years. This model computes its own payback; the benchmark is a cross-check only.', src: ['S29'] },
  setupMonths: { small: [4, 6], mid: [6, 9], large: [9, 12], note: 'Planning range from first decision to operational: 4 to 6 months under 50 people, 6 to 9 months for 50 to 200, 9 to 12 or more above 200.', src: ['S28', 'S4'] },
  hiring: {
    captiveFirstHireWeeks: [16, 24], captiveTo100Months: [12, 18], botFirstHireWeeks: [8, 16], botTo100Months: [8, 12],
    note: 'Own-entity centres take 16 to 24 weeks to the first hire and 12 to 18 months to reach 100 people; partner-led centres take 8 to 16 weeks and 8 to 12 months.', src: ['S27'],
  },
  entityWeeks: { lo: 3, hi: 6, note: 'A private limited company or LLP can be incorporated in about 3 to 6 weeks through the MCA portal.', src: ['S11'] },
  tp: { threshold: 2000, margin: 0.155, oldThreshold: 300, oldRange: [0.17, 0.24], effective: '1 April 2026', years: 5,
    note: 'From 1 April 2026 the safe harbour for IT, ITES, KPO and contract R&D covers transactions up to Rs 2,000 crore a year at 15.5 percent on operating cost, with five-year certainty. Earlier it was Rs 300 crore at margins of 17 to 24 percent.', src: ['S7', 'S8', 'S9'] },
  talent: {
    replacementShare: 0.40, over45days: 0.58, aiShortfall: [0.25, 0.40], gccPremium: [0.12, 0.20], aiPremium: [0.30, 0.40], attritionEY: 0.09, tier1OnlyHire: 0.60,
    note: '40 percent of planned GCC hiring is replacement; 58 percent of GCCs take more than 45 days to fill critical roles; shortfall in AI, data science and platform engineering is 25 to 40 percent; GCC pay runs 12 to 20 percent above IT services, with AI and ML roles a further 30 to 40 percent on top.',
    src: ['S23', 'S24', 'S26', 'S5', 'S25'],
  },
  pool: { india: 2.36e6, note: 'India GCCs employ 2.36 million people across 2,117 centres (FY26).', src: ['S1'] },
  leadership: { note: 'Fewer than one in ten senior roles in India GCCs is held by a local, so many centres are still foreign-led. Hire staff engineers, platform leads and managers early: delaying them is a common reason centres stall past 100 people.', src: ['S25', 'S5'] },
  labour: { date: '21 November 2025', note: 'The four Labour Codes took effect on 21 November 2025. Wages (basic plus dearness allowance) must be at least 50 percent of pay, which raises the base for PF, gratuity and bonus. Fixed-term staff qualify for gratuity after one year. Central and state rules were still being notified.', src: ['S33', 'S7'] },
  ai: { note: 'AI coding assistants are reported to lift developer productivity by 30 to 40 percent, and 30 to 35 percent of remaining roles are expected to change. Plan headcount and skills for this.', src: ['S34'] },
  standalone: { note: 'A standalone GCC can lose some of its modelled savings to the realities of time zones, dual running and duplicated overheads. Compare it with a hybrid before committing.', src: ['S35'] },
  assisted: { note: 'About half of the roughly 600 new GCCs launched in 2024 were set up or assisted by providers, often through build-operate-transfer or hybrid models.', src: ['S32'] },
  bot: { transferMonths: [18, 36], note: 'Build-operate-transfer centres usually transfer to the parent after 18 to 36 months.', src: ['S38', 'S36'] },
};

export const ENTITY_STEPS: { step: string; detail: string; src: string[] }[] = [
  { step: 'Choose the structure and agree the FDI route', detail: 'FEMA and the FDI policy govern foreign investment. A wholly owned subsidiary is the most common GCC structure; confirm the sector is open under the automatic route.', src: ['S10', 'S12'] },
  { step: 'Incorporate through the MCA portal', detail: 'Director identification numbers and digital signatures for directors, name approval and incorporation. A private company or LLP needs at least two directors or designated partners, and at least one must be resident in India.', src: ['S11', 'S12'] },
  { step: 'Register for tax and payroll', detail: 'PAN, TAN, GST, then provident fund, ESI, professional tax and shops and establishments registrations for the city.', src: ['S12'] },
  { step: 'Open the bank account and bring in capital', detail: 'Inward remittance for share capital, with the required FEMA reporting after allotment. Confirm exact forms and deadlines with your counsel.', src: ['S10'] },
  { step: 'Decide the transfer pricing model', detail: 'Most GCCs bill the parent at cost plus a markup. Choose the safe harbour, an advance pricing agreement or a regular study.', src: ['S7', 'S8'] },
  { step: 'Put intercompany and data agreements in place', detail: 'Services agreement, IP assignment, and data processing terms under India data protection law (the DPDP Act, 2023) for cross-border transfers.', src: ['S10'] },
  { step: 'Check permanent establishment risk', detail: 'Day-to-day governance must match the contracts. Parent staff directing the centre can create a taxable presence.', src: ['S7'] },
];
