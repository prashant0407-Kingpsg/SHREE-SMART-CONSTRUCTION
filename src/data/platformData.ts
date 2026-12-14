import {
  ColorPaletteItem,
  ConstructionProject,
  FloorPlanRoom,
  HousePlanResult,
  SampleSiteMetric,
  ServiceItem,
} from '../types';

export const PLATFORM_IMAGES = {
  hero: '/src/assets/images/hero_smart_residence_1797189158502.jpg',
  skylineTower: '/src/assets/images/project_skyline_tower_1797189160706.jpg',
  luxuryVilla: '/src/assets/images/project_luxury_villa_1797189161594.jpg',
  interiorLiving: '/src/assets/images/project_interior_living_1797189162139.jpg',
  infrastructure: '/src/assets/images/project_infrastructure_1797189162162.jpg',
};

export const COMPANY_INFO = {
  brandName: 'SHREE DATTA CONSTRUCTIONS',
  tagline: 'Plan Today, Build Tomorrow',
  motto: 'Your Dream. Our Design. Stronger Tomorrow.',
  ownerName: 'Er. Rhutika R Rhatankar',
  ownerQualification: 'B.Tech Civil Engineering',
  ownerRole: 'Founder & Principal Civil Engineer',
  locationShort: 'Mangalwar Peth, Kolhapur',
  addressFull: 'Mangalwar Peth, Kolhapur, Maharashtra',
  phoneRaw: '9851505007',
  phoneDisplay: '+91 98515 05007',
  phoneHref: 'tel:+919851505007',
  whatsappDirectUrl: 'https://wa.me/919851505007?text=Hello%20Shree%20Datta%20Constructions%2C%20I%20would%20like%20to%20discuss%20a%20construction%20%2F%20design%20project.',
  whatsappGroupUrl: 'https://chat.whatsapp.com/HD0N2RuMj0r7p0JnvGpy09?s=cl&p=i&iam=2',
  instagramHandle: '@shree_dattaconstructions',
  instagramUrl: 'https://www.instagram.com/shree_dattaconstructions/',
  pillars: [
    'Accurate Planning',
    'Detailed Drawings',
    'Stronger Foundations',
    'Better Tomorrow',
  ],
};

export const SERVICES_LIST: ServiceItem[] = [
  {
    index: '01',
    title: 'Autocad Planning',
    description:
      'Precision 2D architectural floor plans, municipal submission drawings, setback optimization, and Vastu-aligned plot layouts engineered for buildability.',
    deliverables: ['Dimensioned CAD floor plans', 'Vastu & daylight zoning', 'Sanction & submission sheets'],
    linkedModule: 'design-studio',
    linkedLabel: 'Draft 2D Plan in Studio',
  },
  {
    index: '02',
    title: '3D Interior Design',
    description:
      'Photorealistic interior concepts balancing natural stone, walnut timber, acoustic ceilings, and recessed warm architectural lighting for homes and offices.',
    deliverables: ['Room-by-room 3D views', 'Material & colour boards', 'Ceiling & lighting concept plans'],
    linkedModule: 'design-studio',
    linkedLabel: 'Generate Interior Concept',
  },
  {
    index: '03',
    title: '3D Elevation Exterior',
    description:
      'Distinctive modern villa, bungalow, and commercial building facades crafted with weather-resilient cladding, cantilevered geometry, and dusk lighting.',
    deliverables: ['Front & corner 3D elevations', 'Facade colour & cladding palette', 'Climate-responsive louver design'],
    linkedModule: 'design-studio',
    linkedLabel: 'Explore Exterior Concepts',
  },
  {
    index: '04',
    title: 'Furniture Layout & Detailing',
    description:
      'Ergonomic space planning with custom millwork detailing for modular kitchens, wardrobes, TV walls, dining units, and executive workspaces.',
    deliverables: ['Scaled furniture placement plans', 'Carpentry & joinery working details', 'Hardware & finish specifications'],
    linkedModule: 'ai-assistant',
    linkedLabel: 'Consult Interior AI',
  },
  {
    index: '05',
    title: 'Electrical Layout',
    description:
      'Complete electrical loop planning covering lighting circuits, AC & appliance points, distribution boards, earthing, and smart automation provisions.',
    deliverables: ['Switchboard & lighting point plans', 'Load calculation & DB schedule', 'Inverter, solar & CCTV provisions'],
    linkedModule: 'design-studio',
    linkedLabel: 'Check Blueprint Reader',
  },
  {
    index: '06',
    title: 'Plumbing Layout',
    description:
      'Leak-free water supply, drainage, rainwater harvesting, and concealed bathroom shaft engineering aligned cleanly with structural beams.',
    deliverables: ['Hot & cold concealed line diagrams', 'Soil, waste & vent shaft routing', 'Overhead tank & sump sizing'],
    linkedModule: 'design-studio',
    linkedLabel: 'Calculate Material BOQ',
  },
  {
    index: '07',
    title: 'Working Drawings & Turnkey Execution',
    description:
      'Construction-ready centreline, column footing, beam-slab schedules, and full site execution overseen by Er. Rhutika R Rhatankar (B.Tech Civil Engineering).',
    deliverables: ['Centreline & RCC working drawings', 'Itemized BOQ & site supervision', 'Milestone quality & cost analytics'],
    linkedModule: 'data-intelligence',
    linkedLabel: 'Open Data Intelligence',
  },
];

export const FEATURED_PROJECTS: ConstructionProject[] = [
  {
    id: 'sdc-01',
    title: 'Datta Aurelia Sky Residences',
    category: 'Residential',
    location: 'Tarabai Park, Kolhapur',
    areaSqFt: '1,42,000 sq.ft',
    completionYear: '2025',
    status: 'Delivered',
    image: PLATFORM_IMAGES.skylineTower,
    summary:
      'A multi-storey sandstone and low-E glass residential tower featuring cross-ventilated 3 & 4 BHK suites, podium landscaping, and zero-delay handover.',
    highlights: [
      'Delivered 18 days ahead of RERA schedule',
      '4.1% steel wastage reduction via centralized bar-bending yard',
      'Rainwater harvesting & 100% LED dusk facade lighting',
    ],
    structuralSpecs: 'Seismic Zone III RCC Frame · M35 Concrete · Fe550D TMT Steel',
  },
  {
    id: 'sdc-02',
    title: 'Sahyadri Courtyard Villa',
    category: 'Residential',
    location: 'Nagala Park, Kolhapur',
    areaSqFt: '6,850 sq.ft',
    completionYear: '2026',
    status: 'Delivered',
    image: PLATFORM_IMAGES.luxuryVilla,
    summary:
      'Board-formed concrete cantilevered duplex residence wrapped in teakwood louvers overlooking a passive-cooling slate courtyard water body.',
    highlights: [
      '4.2m cantilevered master suite balcony engineered with concealed beams',
      'Integrated Vastu courtyard reducing afternoon indoor heat by 3.5°C',
      'Complete turnkey civil + working drawings + interior execution in 14 months',
    ],
    structuralSpecs: 'Exposed Architectural Concrete · Teak Louver Envelope · Post-Tensioned Cantilever',
  },
  {
    id: 'sdc-03',
    title: 'Crestline Executive Pavilion',
    category: 'Infrastructure',
    location: 'Rajarampuri, Kolhapur',
    areaSqFt: '94,500 sq.ft',
    completionYear: '2026',
    status: 'In Progress',
    image: PLATFORM_IMAGES.infrastructure,
    summary:
      'Steel-and-concrete commercial atrium and business campus pavilion with a dramatic geometric canopy and double-height glass lobby.',
    highlights: [
      '18m column-free structural steel atrium truss',
      'Tracked via weekly material consumption & labour productivity dashboards',
      'IGBC Gold pre-certified envelope design',
    ],
    structuralSpecs: 'Composite Steel-RCC Superstructure · Structural Glazing · High-Bay Acoustic Roof',
  },
  {
    id: 'sdc-04',
    title: 'Walnut & Brass Penthouse Suite',
    category: 'Interiors',
    location: 'Mangalwar Peth, Kolhapur',
    areaSqFt: '4,200 sq.ft',
    completionYear: '2025',
    status: 'Delivered',
    image: PLATFORM_IMAGES.interiorLiving,
    summary:
      'Double-height penthouse interior pairing honed basalt and cream marble flooring with full-height walnut paneling, custom furniture detailing, and brushed brass cove illumination.',
    highlights: [
      'Complete 3D interior design, furniture detailing & electrical layout',
      'Concealed smart dimming scenes across 6 architectural lighting zones',
      'Completed within 1.8% of initial BOQ budget',
    ],
    structuralSpecs: 'Italian Statuario & Honed Kota · Matte Brushed Brass · Smart Lighting Layout',
  },
];

// Clearly labelled SAMPLE portfolio dataset for SHREE Data Intelligence
export const SAMPLE_SITE_METRICS: SampleSiteMetric[] = [
  {
    id: 'site-1',
    name: 'Datta Aurelia Phase II',
    type: 'Residential',
    location: 'Tarabai Park, Kolhapur',
    budgetLakhs: 640,
    actualLakhs: 618,
    completionPct: 78,
    plannedPct: 75,
    labourEfficiencyPct: 92,
    materialWastePct: 2.8,
    delayRiskScore: 18,
    delayRiskLabel: 'Low Risk',
    estimatedDelayDays: 0,
    revenueRecognizedLakhs: 512,
    primaryRiskFactor: 'Nominal progress; façade glazing booked ahead of schedule',
  },
  {
    id: 'site-2',
    name: 'Crestline Tech Pavilion',
    type: 'Commercial',
    location: 'Rajarampuri, Kolhapur',
    budgetLakhs: 980,
    actualLakhs: 1034,
    completionPct: 61,
    plannedPct: 68,
    labourEfficiencyPct: 81,
    materialWastePct: 4.9,
    delayRiskScore: 68,
    delayRiskLabel: 'High Delay Risk',
    estimatedDelayDays: 19,
    revenueRecognizedLakhs: 620,
    primaryRiskFactor: 'Structural steel lead-time variance + skilled welder shortage',
  },
  {
    id: 'site-3',
    name: 'Narmada Courtyard Villas',
    type: 'Villa',
    location: 'Nagala Park, Kolhapur',
    budgetLakhs: 420,
    actualLakhs: 412,
    completionPct: 86,
    plannedPct: 84,
    labourEfficiencyPct: 89,
    materialWastePct: 3.1,
    delayRiskScore: 24,
    delayRiskLabel: 'Low Risk',
    estimatedDelayDays: 2,
    revenueRecognizedLakhs: 374,
    primaryRiskFactor: 'Finishing tile dispatch verified; minor plumbing fixture buffer',
  },
  {
    id: 'site-4',
    name: 'Shivneri Commercial Plaza',
    type: 'Commercial',
    location: 'Shahupuri, Kolhapur',
    budgetLakhs: 550,
    actualLakhs: 572,
    completionPct: 47,
    plannedPct: 52,
    labourEfficiencyPct: 84,
    materialWastePct: 4.2,
    delayRiskScore: 49,
    delayRiskLabel: 'Moderate Delay Risk',
    estimatedDelayDays: 9,
    revenueRecognizedLakhs: 285,
    primaryRiskFactor: 'Monsoon excavation dewatering & RMC batching queue',
  },
  {
    id: 'site-5',
    name: 'Deccan Crest Apartments',
    type: 'Residential',
    location: 'Mangalwar Peth, Kolhapur',
    budgetLakhs: 490,
    actualLakhs: 476,
    completionPct: 64,
    plannedPct: 63,
    labourEfficiencyPct: 90,
    materialWastePct: 2.6,
    delayRiskScore: 22,
    delayRiskLabel: 'Low Risk',
    estimatedDelayDays: 0,
    revenueRecognizedLakhs: 332,
    primaryRiskFactor: 'On schedule; AAC block procurement locked at fixed rate',
  },
];

export const SAMPLE_MATERIAL_USAGE = [
  { material: 'OPC 53 Cement (Bags)', planned: 14800, actual: 14420, wastePct: 2.1, unitCost: 410 },
  { material: 'TMT Fe550D Steel (MT)', planned: 185, actual: 192, wastePct: 3.8, unitCost: 64500 },
  { material: 'AAC Blocks (×100 Nos)', planned: 920, actual: 948, wastePct: 3.0, unitCost: 6200 },
  { material: 'Crushed M-Sand (Brass)', planned: 610, actual: 638, wastePct: 4.5, unitCost: 5400 },
  { material: '20mm Aggregate (Brass)', planned: 480, actual: 472, wastePct: 1.9, unitCost: 4200 },
];

export const SAMPLE_REVENUE_SERIES = [
  { month: 'Jul', revenueLakhs: 285, costLakhs: 228, enquiries: 38, conversions: 6 },
  { month: 'Aug', revenueLakhs: 312, costLakhs: 251, enquiries: 44, conversions: 7 },
  { month: 'Sep', revenueLakhs: 348, costLakhs: 272, enquiries: 51, conversions: 8 },
  { month: 'Oct', revenueLakhs: 376, costLakhs: 294, enquiries: 59, conversions: 10 },
  { month: 'Nov', revenueLakhs: 415, costLakhs: 318, enquiries: 64, conversions: 11 },
  { month: 'Dec', revenueLakhs: 462, costLakhs: 349, enquiries: 72, conversions: 13 },
];

export const SAMPLE_LABOUR_PRODUCTIVITY = [
  { trade: 'RCC & Shuttering', efficiency: 91, benchmark: 85, activeCrew: 46 },
  { trade: 'AAC Masonry', efficiency: 88, benchmark: 82, activeCrew: 34 },
  { trade: 'Bar Bending', efficiency: 94, benchmark: 86, activeCrew: 22 },
  { trade: 'MEP & Conduit', efficiency: 82, benchmark: 84, activeCrew: 28 },
  { trade: 'Plaster & Tiling', efficiency: 86, benchmark: 83, activeCrew: 38 },
];

export const CURATED_COLOR_PALETTES: ColorPaletteItem[] = [
  {
    name: 'Basalt Navy & Champagne Gold',
    rationale:
      'High-contrast architectural exterior pairing deep charcoal stone bases with warm travertine plaster and brushed gold recessed fascia accents.',
    finishRecommendation: 'Apex Ultima Protek Matte (Exterior) + Natural Honed Basalt Stone',
    swatches: [
      { role: 'Primary Wall', colorName: 'Warm Alabaster Stone', hex: '#E8E3D9' },
      { role: 'Secondary Surface', colorName: 'Deep Architectural Navy', hex: '#14243D' },
      { role: 'Cladding Accent', colorName: 'Basalt Charcoal', hex: '#2D343E' },
      { role: 'Soffit & Wood', colorName: 'Burma Teak Warm', hex: '#8F5E38' },
      { role: 'Metal Trim', colorName: 'Brushed Champagne Gold', hex: '#D4AF37' },
    ],
  },
  {
    name: 'Deccan Sandstone & Espresso Teak',
    rationale:
      'Heat-reflective sandstone plaster tuned for Maharashtra summers, anchored by deep espresso window mullions and warm brass lighting hardware.',
    finishRecommendation: 'Texture Silica Plaster (Exterior) + Matte PU Wood Coating',
    swatches: [
      { role: 'Primary Wall', colorName: 'Sahyadri Sand', hex: '#DDD2BF' },
      { role: 'Secondary Surface', colorName: 'Weathered Taupe', hex: '#9A8C7A' },
      { role: 'Cladding Accent', colorName: 'Espresso Timber', hex: '#4B3629' },
      { role: 'Soffit & Trim', colorName: 'Crisp Chalk White', hex: '#F6F4EF' },
      { role: 'Metal Trim', colorName: 'Antique Brass', hex: '#C29B38' },
    ],
  },
  {
    name: 'Monolith Concrete & Warm Walnut',
    rationale:
      'Minimalist luxury interior palette balancing architectural concrete greys with rich walnut millwork and subtle satin gold linear cove illumination.',
    finishRecommendation: 'Royale Luxury Matte Emulsion + Natural Walnut Veneer',
    swatches: [
      { role: 'Primary Wall', colorName: 'Soft Limestone Mist', hex: '#EAE7E1' },
      { role: 'Secondary Surface', colorName: 'Architectural Concrete', hex: '#7A828C' },
      { role: 'Cladding Accent', colorName: 'Smoked Walnut', hex: '#543C2E' },
      { role: 'Deep Feature Wall', colorName: 'Midnight Slate', hex: '#1B2B45' },
      { role: 'Metal Trim', colorName: 'Satin Gold', hex: '#D4AF37' },
    ],
  },
];

// Deterministic parametric floor plan builder (instant 2D preview before or alongside Gemini AI)
export function buildParametricFloorPlan(params: {
  plotWidth: number;
  plotLength: number;
  facing: string;
  configuration: string;
  floors: string;
  vastuCompliant: boolean;
  style: string;
}): HousePlanResult {
  const { plotWidth, plotLength, facing, configuration, floors, vastuCompliant, style } = params;
  const sideSetback = plotWidth >= 28 ? 2 : 1.5;
  const frontSetback = plotLength >= 42 ? 5 : 3.5;
  const rearSetback = 3;

  const bx = sideSetback;
  const by = frontSetback;
  const bw = Number((plotWidth - sideSetback * 2).toFixed(1));
  const bh = Number((plotLength - frontSetback - rearSetback).toFixed(1));

  const leftColW = Number((bw * 0.52).toFixed(1));
  const rightColW = Number((bw - leftColW).toFixed(1));

  const frontZoneH = Number((bh * 0.34).toFixed(1));
  const midZoneH = Number((bh * 0.3).toFixed(1));
  const rearZoneH = Number((bh - frontZoneH - midZoneH).toFixed(1));

  const rooms: FloorPlanRoom[] = [
    {
      name: 'Car Porch & Sit-Out',
      zone: 'outdoor',
      x: bx,
      y: 0.5,
      width: Number((bw * 0.48).toFixed(1)),
      height: Number((frontSetback - 0.5).toFixed(1)),
      notes: `${facing}-facing entry porch with shaded driveway and shoe niche`,
    },
    {
      name: 'Living & Drawing Hall',
      zone: 'public',
      x: bx,
      y: by,
      width: leftColW,
      height: frontZoneH,
      notes: 'Double-window daylight zone with formal seating & TV feature wall',
    },
    {
      name: 'Foyer & Staircase Core',
      zone: 'circulation',
      x: Number((bx + leftColW).toFixed(1)),
      y: by,
      width: rightColW,
      height: Number((frontZoneH * 0.62).toFixed(1)),
      notes: `${floors} vertical circulation core with under-stair storage`,
    },
    {
      name: 'Pooja / Study Alcove',
      zone: 'public',
      x: Number((bx + leftColW).toFixed(1)),
      y: Number((by + frontZoneH * 0.62).toFixed(1)),
      width: rightColW,
      height: Number((frontZoneH * 0.38).toFixed(1)),
      notes: vastuCompliant ? 'Northeast-oriented quiet sanctuary with skylight provision' : 'Flexible home-office / prayer alcove',
    },
    {
      name: 'Dining & Courtyard Lobby',
      zone: 'public',
      x: bx,
      y: Number((by + frontZoneH).toFixed(1)),
      width: leftColW,
      height: midZoneH,
      notes: '6-seater dining zone connecting kitchen, living & rear bedrooms',
    },
    {
      name: 'Modular Kitchen & Utility',
      zone: 'service',
      x: Number((bx + leftColW).toFixed(1)),
      y: Number((by + frontZoneH).toFixed(1)),
      width: rightColW,
      height: Number((midZoneH * 0.72).toFixed(1)),
      notes: vastuCompliant ? 'Southeast Agni-corner kitchen with external exhaust & dry balcony' : 'L-shaped granite counter with utility wash zone',
    },
    {
      name: 'Common Powder / Bath',
      zone: 'service',
      x: Number((bx + leftColW).toFixed(1)),
      y: Number((by + frontZoneH + midZoneH * 0.72).toFixed(1)),
      width: rightColW,
      height: Number((midZoneH * 0.28).toFixed(1)),
      notes: 'Ventilated wet shaft aligned with kitchen plumbing stack',
    },
    {
      name: 'Master Bedroom Suite',
      zone: 'private',
      x: bx,
      y: Number((by + frontZoneH + midZoneH).toFixed(1)),
      width: leftColW,
      height: Number((rearZoneH * 0.76).toFixed(1)),
      notes: vastuCompliant ? 'Southwest stability zone with walk-in wardrobe wall' : 'Primary suite overlooking rear setback garden',
    },
    {
      name: 'Master Attached Bath',
      zone: 'service',
      x: bx,
      y: Number((by + frontZoneH + midZoneH + rearZoneH * 0.76).toFixed(1)),
      width: leftColW,
      height: Number((rearZoneH * 0.24).toFixed(1)),
      notes: 'Wet/dry glass shower partition with rear shaft ventilation',
    },
    {
      name: configuration === '2 BHK' ? 'Guest / Kids Bedroom' : 'Bedroom 2 (Ground)',
      zone: 'private',
      x: Number((bx + leftColW).toFixed(1)),
      y: Number((by + frontZoneH + midZoneH).toFixed(1)),
      width: rightColW,
      height: rearZoneH,
      notes: 'Cross-ventilated secondary bedroom with built-in study ledge',
    },
  ];

  return {
    planTitle: `${plotWidth}×${plotLength} ft ${configuration} (${floors}) — ${style}`,
    architecturalNotes: `Parametric ground-floor layout for a ${facing}-facing ${plotWidth * plotLength} sq.ft plot with ${frontSetback} ft front setback, ${rearSetback} ft rear ventilation margin, and aligned wet plumbing shafts for lower civil cost.`,
    vastuHighlights: vastuCompliant
      ? [
          `Primary entry aligned for ${facing}-facing natural morning daylight`,
          'Kitchen placed along the southeast service quadrant with cross-ventilation',
          'Master bedroom anchored in the private rear southwest zone',
        ]
      : [
          'Optimized daylight corridors along primary living and dining axes',
          'Aligned wet shafts minimize plumbing run lengths by ~18%',
        ],
    structuralRecommendations: [
      `Recommended RCC column grid: ${Math.max(3, Math.round(plotWidth / 11))} × ${Math.max(4, Math.round(plotLength / 13))} bays using M25 concrete`,
      'Provide 230mm external AAC block walls for thermal insulation and 115mm internal partitions',
      'Verify SBC via site soil test before finalizing isolated vs. combined footing depth',
    ],
    rooms,
    isAiGenerated: false,
  };
}
