// Standing rules, decided 1 January 2027. Change them here. See docs/DECISIONS.md in the project.
const RULE = {
  keepMonths: 12, // candidates who are not hired
  offerDays: 7,
  practical: 30, // share of the practical test in the final score, in percent
  warnDays: 60, // licences that end within this many days are shown as urgent
  letter: [
    'The first 6 months are a probation period. During probation either side may end the employment with 7 days of written notice, and after confirmation with 30 days.',
    'This offer depends on checking your original certificates, identity, address and previous employment, and on your being medically fit for the work.',
    'Lifting, crane, driving, electrical and welding work starts only after a practical test and with a valid licence or certificate where the law asks for one.',
    'You must follow all BALSONS and client site safety rules and use the protective equipment given to you. You have the right to stop work that is unsafe.',
    'Working hours, weekly holiday, leave, overtime, provident fund, ESI and other benefits follow the law that applies to the site and company policy.',
    'Statutory deductions are made from gross pay.',
    'BALSONS never asks a candidate for money for a job.',
    'You must keep client drawings, prices and site information confidential.'
  ]
};
// The BALSONS trades that the AI can choose from. Admin can change them in the Trade list tab.
const TRADES = (() => {
  const T = [
    ['fitter', 'Mechanical fitter', 'Erection', ['ITI Fitter or similar trade certificate', 'Mechanical fitting or machine erection experience'], 'Assembly and alignment, levelling, dial gauge and micrometer, reading drawings', 2],
    ['press', 'Press line erection technician', 'Erection', ['Experience erecting or overhauling presses or heavy machines'], 'Mechanical and hydraulic presses, tie rods, crown and slide assembly, bolster levelling, commissioning', 3],
    ['hydraulic', 'Hydraulic and pneumatic technician', 'Maintenance', ['Hydraulic or pneumatic maintenance experience'], 'Pumps, valves, cylinders, power packs, piping, circuit reading, leak repair', 2],
    ['electrician', 'Industrial electrician', 'Maintenance', ['ITI Electrician, Wireman or Diploma in Electrical', 'Industrial electrical experience'], 'Panel wiring, motors, drives, earthing, cable laying, electrical drawings', 2],
    ['plc', 'PLC and automation technician', 'Maintenance', ['PLC, drive or automation experience'], 'PLC fault finding, HMI, VFD, sensors, safety circuits, robot or transfer systems', 2],
    ['amc', 'Maintenance technician, AMC', 'AMC', ['Plant maintenance experience'], 'Breakdown and preventive maintenance, shift work, mechanical or electrical faults, maintenance records', 2],
    ['welder', 'Welder and fabricator', 'Erection', ['Welding or fabrication experience'], 'Arc, MIG and TIG welding, gas cutting, structural fabrication, reading drawings', 2],
    ['rigger', 'Rigger', 'Heavy lifting', ['Rigging or heavy lifting experience'], 'Slings and shackles, crane signals, jacking and skidding, load handling, work at height', 2],
    ['crane', 'Crane operator', 'Heavy lifting', ['Crane operating experience', 'Crane operator licence or certificate'], 'Hydra, mobile or EOT crane, load chart, daily checks', 3],
    ['driver', 'ODC trailer driver', 'Transport', ['Heavy vehicle driving experience', 'Valid heavy vehicle licence'], 'Multi-axle trailers, over-dimensional cargo, route knowledge, load lashing, permits', 4],
    ['forklift', 'Forklift operator', 'Store and yard', ['Forklift operating experience'], 'Loading and unloading, pallet handling, daily checks, yard safety', 1],
    ['supervisor', 'Site supervisor', 'Projects', ['Site supervision or team leading experience'], 'Manpower planning, daily reports, toolbox talks, client coordination, erection sequence', 4],
    ['engineer', 'Project engineer', 'Projects', ['Diploma or degree in engineering'], 'Project planning, drawings, method statements, quality checks, client meetings', 1],
['safety', 'Safety officer', 'Safety', ['Safety diploma or degree', 'Work as safety officer or safety engineer'], 'Permit to work, risk assessment, JSA, incident investigation, lifting and height safety, audits, client safety meetings', 3],
    ['safetysup', 'Safety supervisor', 'Safety', ['Safety diploma or safety training', 'Safety work on a site or plant'], 'Toolbox talks, PPE checks, permit checks, housekeeping, tool inspection, daily safety reports', 1],
    ['quality', 'Quality and NDT inspector', 'Quality', ['Inspection, quality or NDT experience'], 'Dimensional inspection, NDT methods, weld inspection, alignment records, quality documents', 2],
    ['store', 'Store keeper', 'Store and yard', ['Store or inventory experience'], 'Issue and receipt, stock records, tools control, Excel, GRN', 1],
    ['office', 'Accounts and office staff', 'Office', ['Accounts, purchase, HR or office experience, or a commerce degree'], 'Tally, GST, Excel, purchase, billing, correspondence', 1],
    ['trainee', 'Trainee', 'Training', [], 'Recent diploma, ITI or degree, basic computer use, willingness to learn on site', 0],
    ['helper', 'General helper', 'Erection', [], 'Site work, material handling, housekeeping, willingness to learn', 0]
  ];
  const w = Object.fromEntries(BARI.CRIT.map(c => [c.k, c.w]));
  return Object.fromEntries(T.map((t, i) => [t[0], { title: t[1], dept: t[2], location: 'Pune and sites across India', openings: 0, musts: t[3], skills: t[4], desc: '', minExp: t[5], maxSalary: 0, minScore: ['trainee', 'helper'].includes(t[0]) ? 15 : 50, weights: { ...w }, at: 100 - i, base: true }]));
})();
