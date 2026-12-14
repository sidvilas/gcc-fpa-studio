// Source register. Every fact in data.ts points to one of these. 'tier' says how much weight to give it:
// primary = government, regulator, law or advisory firm, or a named research body; secondary = trade press or
// a vendor's own research; vendor = a provider's marketing page (treat as a claim, not a measurement).
export type Tier = 'primary' | 'secondary' | 'vendor';
export interface Source { id: string; publisher: string; title: string; url: string; tier: Tier }

export const SOURCES: Source[] = [
  { id: 'S1', publisher: 'Nasscom and Zinnov', title: 'GCC Landscape in India 2026 (GCC Value Orbit)', url: 'https://zinnov.com/centers-of-excellence/zinnov-nasscom-india-gcc-landscape-2026-report/', tier: 'primary' },
  { id: 'S2', publisher: 'Zinnov', title: 'Five reasons Bengaluru is the top choice for your next GCC (city unit counts, FY26E)', url: 'https://zinnov.com/centers-of-excellence/5-reasons-why-bengaluru-is-top-choice-for-your-next-gcc-setup-blog/', tier: 'primary' },
  { id: 'S3', publisher: 'Zinnov', title: 'Installed GCC talent share by city (Nasscom-Zinnov 2026)', url: 'https://zinnov.com/?p=82738', tier: 'primary' },
  { id: 'S4', publisher: 'Zinnov', title: 'How to set up a GCC in India: a four-phase approach', url: 'https://zinnov.com/centers-of-excellence/how-to-set-up-a-gcc-in-india-a-four-phase-approach-blog/', tier: 'primary' },
  { id: 'S5', publisher: 'Zinnov', title: 'What no one tells you about GCC setups that struggle by year 3', url: 'https://zinnov.com/centers-of-excellence/what-no-one-tells-you-about-gcc-setups-that-struggle-by-year-3-blog/', tier: 'primary' },
  { id: 'S6', publisher: 'Zinnov', title: 'What no one tells you about picking the right GCC location', url: 'https://zinnov.com/centers-of-excellence/what-no-one-tells-you-about-picking-the-right-gcc-location-blog/', tier: 'primary' },
  { id: 'S7', publisher: 'Grant Thornton Bharat', title: 'India GCC tax and regulatory updates (transfer pricing safe harbour, PE, state policies, Labour Codes)', url: 'https://www.grantthornton.in/insights/newsletter/india-gcc-tax-regulatory-updates/', tier: 'primary' },
  { id: 'S8', publisher: 'KPMG', title: 'India: draft rules amending transfer pricing safe harbor regime', url: 'https://kpmg.com/us/en/taxnewsflash/news/2026/02/tnf-india-draft-rules-amending-transfer-pricing-safe-harbor-regime.html', tier: 'primary' },
  { id: 'S9', publisher: 'Deloitte India', title: 'Safe harbour commitment to GCCs (margins of 17 to 24 percent before the 2026 reset)', url: 'https://www2.deloitte.com/content/dam/Deloitte/in/Documents/tax/in-tax-safe-harbour-commitment-to-GCCs-noexp.pdf', tier: 'primary' },
  { id: 'S10', publisher: 'King, Stubb and Kasiva (Legal 500)', title: 'Setting up a GCC in India: legal and regulatory framework', url: 'https://www.legal500.com/developments/thought-leadership/setting-up-a-global-capability-centre-gcc-in-india-legal-and-regulatory-framework/', tier: 'primary' },
  { id: 'S11', publisher: 'Mondaq (IMC Group)', title: 'India market entry in 2026: subsidiary, branch office or LLP for GCC operations', url: 'https://www.mondaq.com/india/corporate-and-company-law/1775832/india-market-entry-in-2026-choosing-between-a-subsidiary-branch-office-and-llp-for-gcc-operations', tier: 'secondary' },
  { id: 'S12', publisher: 'Vistra', title: 'India Entry Guide 2026', url: 'https://www.vistra.com/insights/india-entry-guide-2026', tier: 'secondary' },
  { id: 'S13', publisher: 'Bar and Bench', title: 'Global Capability Centres in India (branch and liaison offices)', url: 'https://www.barandbench.com/amp/story/view-point/global-capability-centres-in-india', tier: 'secondary' },
  { id: 'S14', publisher: 'Knight Frank India via Business Today', title: 'Office rents cross Rs 100 per sq ft in Bengaluru and Delhi NCR (2026)', url: 'https://www.businesstoday.in/personal-finance/real-estate/story/bengaluru-delhi-ncr-mumbai-office-space-rents-cross-rs-100sq-ft-as-leasing-slows-526711-2026-04-21', tier: 'primary' },
  { id: 'S15', publisher: 'Business Standard', title: 'Commercial rentals rise in top Indian cities (2025 city rents)', url: 'https://www.business-standard.com/industry/news/commercial-rentals-rise-in-top-indian-cities-amid-global-uncertainty-125052300857_1.html', tier: 'secondary' },
  { id: 'S16', publisher: 'JLL India', title: 'India office leasing 9M 2026, GCC share of leasing', url: 'https://www.jll.com/en-in/newsroom/indias-office-gross-leasing-hits-a-record', tier: 'primary' },
  { id: 'S17', publisher: 'JLL India', title: 'Beyond metros: the tier-II emergence and India multi-hub GCC model', url: 'https://www.jll.com/en-in/insights/beyond-metros-the-tier-two-emergence', tier: 'primary' },
  { id: 'S18', publisher: 'Cushman and Wakefield', title: 'Karnataka GCC policy', url: 'https://www.cushmanwakefield.com/en/india/insights/karnatakas-gcc-policy', tier: 'primary' },
  { id: 'S19', publisher: 'Deloitte India', title: 'Karnataka GCC policy tax alert', url: 'https://www2.deloitte.com/content/dam/Deloitte/in/Documents/tax/Tax%20Alerts/in-deloitte-tax-alert-karnataka-gcc-policy-new-chapter-for-gcc-sector-paving-way-for-growth-jobs-statewide-prosperity-noexp.pdf', tier: 'primary' },
  { id: 'S20', publisher: 'EY India', title: 'Key tax incentives in Maharashtra GCC Policy 2025', url: 'https://www.ey.com/en_in/media/podcasts/india-state-incentives/2025/11/overview-of-key-tax-incentives-in-maharashtra-s-gcc-policy-2025', tier: 'primary' },
  { id: 'S21', publisher: 'Law.asia', title: 'Indian states race to become GCC powerhouses (Haryana, Uttar Pradesh, Tamil Nadu)', url: 'https://law.asia/?p=676444', tier: 'secondary' },
  { id: 'S22', publisher: 'Communications Today', title: 'Tamil Nadu payroll subsidy for high-paying GCC jobs (state budget 2024-25)', url: 'https://www.communicationstoday.co.in/?p=276469', tier: 'secondary' },
  { id: 'S23', publisher: 'Taggd with CII and JLL', title: 'Cracking the Growth Code for GCCs in India (via People Matters)', url: 'https://www.peoplematters.in/article/leadership/48percent-of-indias-gccs-set-to-expand-workforce-amid-market-evolution-taggd-gcc-report-43058', tier: 'secondary' },
  { id: 'S24', publisher: 'Ceipal with People Matters', title: 'GCC Talentscope India 2026: hiring challenges', url: 'https://www.ceipal.com/resources/gcc-hiring-challenges-in-india', tier: 'secondary' },
  { id: 'S25', publisher: 'EY India', title: 'GCC Pulse Survey 2025 (via MIT Sloan Management Review India)', url: 'https://www.mitsloanme.com/?p=9983', tier: 'primary' },
  { id: 'S26', publisher: 'Analytics India Magazine', title: 'GCCs living on borrowed force (Quess IT Staffing: lateral hiring, 25 to 40 percent AI talent shortfall)', url: 'https://analyticsindiamag.com/gcc/gccs-living-on-borrowed-force-but-for-how-long', tier: 'secondary' },
  { id: 'S27', publisher: 'Beacon Filing', title: 'GCC build-out timeline: board approval to first 100 employees', url: 'https://beaconfiling.com/blog/gcc-build-out-timeline-board-to-100-employees', tier: 'vendor' },
  { id: 'S28', publisher: 'eSparkInfo', title: 'GCC setup timeline by size', url: 'https://www.esparkinfo.com/global-capability-center/gcc-setup-timeline', tier: 'vendor' },
  { id: 'S29', publisher: 'Opsio citing Everest Group and McKinsey', title: 'GCC vs IT outsourcing in India', url: 'https://opsiocloud.com/in/blogs/gcc-vs-it-outsourcing-india/', tier: 'vendor' },
  { id: 'S30', publisher: 'Wisemonk', title: 'India GCC hubs: cost against Bengaluru and attrition by city tier', url: 'https://www.wisemonk.io/blogs/gcc-hubs-in-india.md', tier: 'vendor' },
  { id: 'S31', publisher: 'Wisemonk', title: 'How to choose your India GCC city by function and cost', url: 'https://www.wisemonk.io/blogs/india-gcc-city-by-function', tier: 'vendor' },
  { id: 'S32', publisher: 'Everest Group', title: 'Rise of holistic GCC set-up solutions (about half of 2024 new GCCs provider-assisted)', url: 'https://www.everestgrp.com/?p=146967', tier: 'primary' },
  { id: 'S33', publisher: 'DLA Piper and KPMG', title: 'India Labour Codes in force from 21 November 2025', url: 'https://knowledge.dlapiper.com/dlapiperknowledge/globalemploymentlatestdevelopments/2025/government-of-india-notifies-the-labour-codes-ushers-a-new-era-of-compliances', tier: 'primary' },
  { id: 'S34', publisher: 'KPMG', title: 'What happens when AI fulfils the promise your GCC was built on', url: 'https://kpmg.com/in/en/blogs/2026/05/what-happens-when-ai-fulfils-the-promise-your-gcc-was-built-on.html', tier: 'primary' },
  { id: 'S35', publisher: 'KPMG', title: 'GCC-only strategy: hidden risks', url: 'https://kpmg.com/us/en/articles/2026/gcc-only-strategy-hidden-risks.html', tier: 'primary' },
  { id: 'S36', publisher: 'Gartner', title: 'Execution approach for CIOs: setting up a GCC using the build-operate-transfer life cycle (abstract)', url: 'https://www.gartner.com/en/documents/7621429', tier: 'primary' },
  { id: 'S37', publisher: 'HFS Research', title: 'Build AI in Indian GCC talent (Hyderabad vs Bengaluru setups, 2025)', url: 'https://www.hfsresearch.com/research/build-ai-indian-gcc-talent/', tier: 'primary' },
  { id: 'S38', publisher: 'Medium (BOT GCC model vs GCC-as-a-service)', title: 'BOT transfer after 18 to 36 months', url: 'https://medium.com/@karan.bhagath/bot-gcc-model-vs-gcc-as-a-service-choosing-path-for-your-enterprise-38b6e1c7a5c0', tier: 'vendor' },
];

export const srcOf = (id: string): Source | undefined => SOURCES.find((s) => s.id === id);
