import React, { useMemo, useRef, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowLeft,
  Calculator,
  Check,
  Compass,
  Copy,
  Download,
  FileSearch,
  Home,
  Loader2,
  Palette,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  buildParametricFloorPlan,
  CURATED_COLOR_PALETTES,
  PLATFORM_IMAGES,
} from '../data/platformData';
import {
  BlueprintAnalysis,
  ColorPaletteItem,
  DesignConceptResult,
  FloorPlanRoom,
  HousePlanResult,
  PlatformRoute,
} from '../types';

interface ShreeDesignStudioProps {
  onNavigate: (route: PlatformRoute) => void;
  onConsultAssistant: (prompt: string) => void;
}

type StudioTab = 'floor-plan' | 'blueprint-reader' | 'design-concepts' | 'colors' | 'calculator';

const ZONE_COLORS: Record<
  FloorPlanRoom['zone'],
  { fill: string; stroke: string; label: string }
> = {
  public: { fill: 'rgba(212, 175, 55, 0.16)', stroke: '#D4AF37', label: 'Living / Public' },
  private: { fill: 'rgba(96, 165, 250, 0.16)', stroke: '#60A5FA', label: 'Bedrooms / Private' },
  service: { fill: 'rgba(52, 211, 153, 0.15)', stroke: '#34D399', label: 'Kitchen & Wet' },
  circulation: { fill: 'rgba(168, 184, 204, 0.16)', stroke: '#A8B8CC', label: 'Stair & Foyer' },
  outdoor: { fill: 'rgba(240, 199, 94, 0.08)', stroke: '#94A3B8', label: 'Porch / Setback' },
};

export const ShreeDesignStudio: React.FC<ShreeDesignStudioProps> = ({
  onNavigate,
  onConsultAssistant,
}) => {
  const [activeTab, setActiveTab] = useState<StudioTab>('floor-plan');

  // --- TAB 1: HOUSE PLAN & 2D FLOOR PLAN VISUALIZATION ---
  const [plotWidth, setPlotWidth] = useState(30);
  const [plotLength, setPlotLength] = useState(50);
  const [facing, setFacing] = useState('East');
  const [configuration, setConfiguration] = useState('3 BHK');
  const [floors, setFloors] = useState('G+1');
  const [style, setStyle] = useState('Contemporary Luxury');
  const [vastuCompliant, setVastuCompliant] = useState(true);
  const [showDimensions, setShowDimensions] = useState(true);

  const [floorPlan, setFloorPlan] = useState<HousePlanResult>(() =>
    buildParametricFloorPlan({
      plotWidth: 30,
      plotLength: 50,
      facing: 'East',
      configuration: '3 BHK',
      floors: 'G+1',
      vastuCompliant: true,
      style: 'Contemporary Luxury',
    })
  );
  const [selectedRoomIdx, setSelectedRoomIdx] = useState<number>(1);
  const [planLoading, setPlanLoading] = useState(false);
  const [planError, setPlanError] = useState('');
  const svgPlanRef = useRef<SVGSVGElement | null>(null);

  // --- TAB 2: BLUEPRINT PDF READER ---
  const [blueprintFile, setBlueprintFile] = useState<{
    name: string;
    mimeType: string;
    base64: string;
    previewUrl?: string;
  } | null>(null);
  const [blueprintFocus, setBlueprintFocus] = useState('');
  const [blueprintLoading, setBlueprintLoading] = useState(false);
  const [blueprintError, setBlueprintError] = useState('');
  const [blueprintResult, setBlueprintResult] = useState<BlueprintAnalysis | null>(null);

  // --- TAB 3: AI INTERIOR & EXTERIOR CONCEPTS ---
  const [conceptMode, setConceptMode] = useState<'interior' | 'exterior'>('interior');
  const [conceptSpace, setConceptSpace] = useState('Double-Height Living & Dining Room');
  const [conceptStyle, setConceptStyle] = useState('Modern Indian Luxury (Warm Wood & Gold)');
  const [conceptArea, setConceptArea] = useState(1850);
  const [conceptTier, setConceptTier] = useState('Premium');
  const [conceptNotes, setConceptNotes] = useState('');
  const [conceptLoading, setConceptLoading] = useState(false);
  const [conceptError, setConceptError] = useState('');
  const [conceptResult, setConceptResult] = useState<DesignConceptResult | null>(null);

  // --- TAB 4: COLOUR COMBINATION GENERATOR ---
  const [colorSpace, setColorSpace] = useState('Modern Villa Exterior Facade');
  const [colorMood, setColorMood] = useState('Architectural Navy, Basalt Stone & Warm Gold');
  const [colorLighting, setColorLighting] = useState('Bright Afternoon Sun + Warm Dusk LEDs');
  const [palettes, setPalettes] = useState<ColorPaletteItem[]>(CURATED_COLOR_PALETTES);
  const [activePaletteIdx, setActivePaletteIdx] = useState(0);
  const [colorLoading, setColorLoading] = useState(false);
  const [colorError, setColorError] = useState('');
  const [copiedHex, setCopiedHex] = useState('');

  // --- TAB 5: CONSTRUCTION MATERIAL CALCULATOR ---
  const [calcArea, setCalcArea] = useState(2000);
  const [calcFloors, setCalcFloors] = useState(2);
  const [calcTier, setCalcTier] = useState<'Standard' | 'Premium' | 'Luxury'>('Premium');
  const [calcMasonry, setCalcMasonry] = useState<'AAC Blocks' | 'Red Clay Bricks'>('AAC Blocks');
  const [calcSteelGrade, setCalcSteelGrade] = useState<'Fe500D' | 'Fe550D'>('Fe550D');

  // Parametric instant rebuild
  const handleInstantParametricPlan = () => {
    setPlanError('');
    const nextPlan = buildParametricFloorPlan({
      plotWidth,
      plotLength,
      facing,
      configuration,
      floors,
      vastuCompliant,
      style,
    });
    setFloorPlan(nextPlan);
    setSelectedRoomIdx(0);
  };

  // Gemini AI optimized floor plan
  const handleAiFloorPlan = async () => {
    setPlanError('');
    setPlanLoading(true);
    try {
      const res = await fetch('/api/ai/design-concept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'house-plan',
          plotWidth,
          plotLength,
          facing,
          configuration,
          floors,
          vastuCompliant,
          style,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate AI floor plan.');
      if (Array.isArray(data.result?.rooms) && data.result.rooms.length > 0) {
        const sanitizedRooms: FloorPlanRoom[] = data.result.rooms.map((r: FloorPlanRoom) => ({
          ...r,
          zone: (['public', 'private', 'service', 'circulation', 'outdoor'].includes(r.zone)
            ? r.zone
            : 'public') as FloorPlanRoom['zone'],
          x: Math.max(0, Math.min(plotWidth - 3, Number(r.x) || 0)),
          y: Math.max(0, Math.min(plotLength - 3, Number(r.y) || 0)),
          width: Math.max(3, Math.min(plotWidth, Number(r.width) || 8)),
          height: Math.max(3, Math.min(plotLength, Number(r.height) || 8)),
        }));
        setFloorPlan({ ...data.result, rooms: sanitizedRooms, isAiGenerated: true });
        setSelectedRoomIdx(0);
      }
    } catch (err) {
      setPlanError(err instanceof Error ? err.message : 'Unable to generate AI floor plan.');
    } finally {
      setPlanLoading(false);
    }
  };

  const handleDownloadBlueprintSvg = () => {
    if (!svgPlanRef.current) return;
    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(svgPlanRef.current);
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shree-datta-plan-${plotWidth}x${plotLength}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Blueprint file handler
  const handleFileUpload = (file: File | null) => {
    if (!file) return;
    setBlueprintError('');
    setBlueprintResult(null);

    const allowed = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setBlueprintError('Please upload a PDF, PNG, JPG, or WebP architectural drawing.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setBlueprintError('File exceeds 10 MB limit. Please upload a smaller blueprint.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      setBlueprintFile({
        name: file.name,
        mimeType: file.type,
        base64,
        previewUrl: file.type.startsWith('image/') ? dataUrl : undefined,
      });
    };
    reader.readAsDataURL(file);
  };

  const analyzeBlueprintPayload = async (payload: {
    name: string;
    mimeType: string;
    base64: string;
  }) => {
    setBlueprintError('');
    setBlueprintLoading(true);
    try {
      const res = await fetch('/api/ai/blueprint-reader', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: payload.name,
          mimeType: payload.mimeType,
          base64Data: payload.base64,
          focusArea: blueprintFocus,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Blueprint analysis failed.');
      setBlueprintResult(data.analysis);
    } catch (err) {
      setBlueprintError(err instanceof Error ? err.message : 'Unable to analyze blueprint.');
    } finally {
      setBlueprintLoading(false);
    }
  };

  // Generates a real architectural floorplan PNG schematic on canvas so user can test multimodal Blueprint Reader immediately
  const handleLoadAndAnalyzeSampleBlueprint = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 640;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0B1D36';
    ctx.fillRect(0, 0, 900, 640);
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.25)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= 900; x += 30) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 640);
      ctx.stroke();
    }
    for (let y = 0; y <= 640; y += 30) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(900, y);
      ctx.stroke();
    }

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 4;
    ctx.strokeRect(80, 70, 740, 480);

    const drawRoom = (x: number, y: number, w: number, h: number, title: string, dim: string) => {
      ctx.fillStyle = 'rgba(27, 43, 69, 0.75)';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#D4AF37';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x, y, w, h);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(title, x + 16, y + 36);
      ctx.fillStyle = '#D4AF37';
      ctx.font = '14px monospace';
      ctx.fillText(dim, x + 16, y + 60);
    };

    drawRoom(80, 70, 380, 220, 'LIVING & DRAWING HALL', "18'0\" x 14'0\"");
    drawRoom(460, 70, 170, 220, 'STAIR & FOYER', "9'0\" x 14'0\"");
    drawRoom(630, 70, 190, 220, 'MODULAR KITCHEN', "11'0\" x 14'0\"");
    drawRoom(80, 290, 290, 260, 'MASTER BEDROOM', "15'0\" x 13'6\"");
    drawRoom(370, 290, 140, 130, 'BATH 1', "7'0\" x 6'6\"");
    drawRoom(370, 420, 140, 130, 'BATH 2', "7'0\" x 6'6\"");
    drawRoom(510, 290, 310, 260, 'BEDROOM 2 & STUDY', "14'0\" x 13'6\"");

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('PLOT 40 FT x 30 FT — EAST FACING — GROUND FLOOR SCHEMATIC', 80, 595);

    const dataUrl = canvas.toDataURL('image/png');
    const base64 = dataUrl.split(',')[1];
    const samplePayload = {
      name: 'sample-40x30-ground-floor-plan.png',
      mimeType: 'image/png',
      base64,
      previewUrl: dataUrl,
    };
    setBlueprintFile(samplePayload);
    analyzeBlueprintPayload(samplePayload);
  };

  // Interior / Exterior Concept generation
  const handleGenerateConcept = async () => {
    setConceptError('');
    setConceptLoading(true);
    try {
      const res = await fetch('/api/ai/design-concept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: conceptMode,
          spaceType: conceptSpace,
          style: conceptStyle,
          areaSqFt: conceptArea,
          budgetTier: conceptTier,
          notes: conceptNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate design concept.');
      setConceptResult(data.result);
    } catch (err) {
      setConceptError(err instanceof Error ? err.message : 'Unable to reach AI Design Studio.');
    } finally {
      setConceptLoading(false);
    }
  };

  // AI Color Palette generator
  const handleGenerateColors = async () => {
    setColorError('');
    setColorLoading(true);
    try {
      const res = await fetch('/api/ai/design-concept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'colors',
          space: colorSpace,
          mood: colorMood,
          lighting: colorLighting,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate colour combinations.');
      if (Array.isArray(data.result?.palettes) && data.result.palettes.length > 0) {
        setPalettes(data.result.palettes);
        setActivePaletteIdx(0);
      }
    } catch (err) {
      setColorError(err instanceof Error ? err.message : 'Unable to generate AI colour palettes.');
    } finally {
      setColorLoading(false);
    }
  };

  const handleCopyHex = (hex: string) => {
    navigator.clipboard?.writeText(hex).catch(() => {});
    setCopiedHex(hex);
    setTimeout(() => setCopiedHex(''), 1500);
  };

  // --- CIVIL ENGINEERING MATERIAL CALCULATOR ---
  const boq = useMemo(() => {
    const totalArea = Math.max(300, calcArea) * Math.max(1, calcFloors);
    const ratePerSqFt = calcTier === 'Luxury' ? 2950 : calcTier === 'Premium' ? 2250 : 1750;
    const totalBudgetInr = totalArea * ratePerSqFt;

    // Indian civil engineering thumb-rule coefficients per sq.ft built-up area
    const cementBags = Math.round(totalArea * 0.42);
    const steelKg = Math.round(totalArea * (calcSteelGrade === 'Fe550D' ? 4.1 : 4.4));
    const sandCuFt = Math.round(totalArea * 1.8);
    const aggregateCuFt = Math.round(totalArea * 1.35);
    const masonryUnits =
      calcMasonry === 'AAC Blocks' ? Math.round(totalArea * 1.55) : Math.round(totalArea * 8.2);
    const tilesSqFt = Math.round(totalArea * 1.25);
    const paintLitres = Math.round(totalArea * 0.18);

    const items = [
      {
        name: 'OPC 53 / PPC Cement',
        qty: `${cementBags.toLocaleString('en-IN')} bags (50 kg)`,
        rate: '₹410 / bag',
        costInr: cementBags * 410,
      },
      {
        name: `TMT Steel (${calcSteelGrade})`,
        qty: `${(steelKg / 1000).toFixed(2)} MT (${steelKg.toLocaleString('en-IN')} kg)`,
        rate: calcSteelGrade === 'Fe550D' ? '₹66 / kg' : '₹63 / kg',
        costInr: steelKg * (calcSteelGrade === 'Fe550D' ? 66 : 63),
      },
      {
        name: 'River / Crushed M-Sand',
        qty: `${(sandCuFt / 100).toFixed(1)} brass (${sandCuFt.toLocaleString('en-IN')} cu.ft)`,
        rate: '₹5,400 / brass',
        costInr: Math.round((sandCuFt / 100) * 5400),
      },
      {
        name: '20mm & 10mm Aggregate',
        qty: `${(aggregateCuFt / 100).toFixed(1)} brass (${aggregateCuFt.toLocaleString('en-IN')} cu.ft)`,
        rate: '₹4,200 / brass',
        costInr: Math.round((aggregateCuFt / 100) * 4200),
      },
      {
        name: calcMasonry,
        qty: `${masonryUnits.toLocaleString('en-IN')} nos`,
        rate: calcMasonry === 'AAC Blocks' ? '₹64 / block' : '₹11 / brick',
        costInr: masonryUnits * (calcMasonry === 'AAC Blocks' ? 64 : 11),
      },
      {
        name: 'Flooring & Dado Tiles',
        qty: `${tilesSqFt.toLocaleString('en-IN')} sq.ft`,
        rate: calcTier === 'Luxury' ? '₹165 / sq.ft' : calcTier === 'Premium' ? '₹105 / sq.ft' : '₹68 / sq.ft',
        costInr:
          tilesSqFt * (calcTier === 'Luxury' ? 165 : calcTier === 'Premium' ? 105 : 68),
      },
      {
        name: 'Primer, Putty & Architectural Paint',
        qty: `${paintLitres.toLocaleString('en-IN')} litres`,
        rate: '₹390 / litre',
        costInr: paintLitres * 390,
      },
    ];

    const materialSubtotal = items.reduce((s, i) => s + i.costInr, 0);
    const labourAndMep = Math.max(0, totalBudgetInr - materialSubtotal);

    const chartSplit = [
      { category: 'Cement & Steel', lakhs: Number(((items[0].costInr + items[1].costInr) / 100000).toFixed(2)) },
      { category: 'Sand, Agg & Masonry', lakhs: Number(((items[2].costInr + items[3].costInr + items[4].costInr) / 100000).toFixed(2)) },
      { category: 'Flooring & Paint', lakhs: Number(((items[5].costInr + items[6].costInr) / 100000).toFixed(2)) },
      { category: 'Labour, MEP & Finishes', lakhs: Number((labourAndMep / 100000).toFixed(2)) },
    ];

    return { totalArea, ratePerSqFt, totalBudgetInr, items, labourAndMep, chartSplit };
  }, [calcArea, calcFloors, calcTier, calcMasonry, calcSteelGrade]);

  const handleExportBoqCsv = () => {
    const lines = [
      'SHREE DATTA CONSTRUCTIONS — PRELIMINARY MATERIAL & BOQ ESTIMATE',
      `Total Built-Up Area,${boq.totalArea} sq.ft`,
      `Finish Tier,${calcTier} (₹${boq.ratePerSqFt}/sq.ft)`,
      `Total Turnkey Estimate,₹${boq.totalBudgetInr.toLocaleString('en-IN')}`,
      '',
      'Item,Estimated Quantity,Indicative Rate,Estimated Cost (INR)',
      ...boq.items.map((i) => `"${i.name}","${i.qty}","${i.rate}",${i.costInr}`),
      `"Labour MEP Doors Windows & Finishing","Turnkey Allocation","Balance",${boq.labourAndMep}`,
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shree-datta-boq-${boq.totalArea}sqft.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeRoom = floorPlan.rooms[selectedRoomIdx] || floorPlan.rooms[0];
  const activePalette = palettes[activePaletteIdx] || palettes[0];

  // SVG scaling math for 2D floor plan canvas
  const svgPad = 48;
  const scale = Math.min(460 / plotWidth, 420 / plotLength);
  const svgW = Math.round(plotWidth * scale + svgPad * 2);
  const svgH = Math.round(plotLength * scale + svgPad * 2);

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#0A192F] py-8">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
        {/* Top Module Header */}
        <div className="flex flex-col gap-4 border-b border-white/10 pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="inline-flex items-center gap-1.5 text-xs text-[#A8B8CC] hover:text-[#D4AF37] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Platform Overview
            </button>
            <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              RUTUILOVEX Design Studio
            </h1>
            <p className="mt-1 text-sm text-[#A8B8CC]">
              AI + Civil Engineering + Visualization · 2D Floor Plans · Blueprint PDF Reader ·
              Design Concepts · Colour Palettes · Material BOQ
            </p>
          </div>
        </div>

        {/* Workspace Sub-Navigation Tabs */}
        <div
          role="tablist"
          aria-label="RUTUILOVEX Design Studio Tools"
          className="mt-6 flex flex-wrap gap-2 border-b border-white/10 pb-4"
        >
          {(
            [
              { id: 'floor-plan', label: '2D Floor Plan & Room Layout', icon: Compass },
              { id: 'blueprint-reader', label: 'Blueprint PDF Reader', icon: FileSearch },
              { id: 'design-concepts', label: 'Interior & Exterior AI', icon: Home },
              { id: 'colors', label: 'Colour Combinations', icon: Palette },
              { id: 'calculator', label: 'Material Calculator', icon: Calculator },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-md px-4 py-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 min-h-[42px] ${
                  isActive
                    ? 'bg-[#D4AF37] text-[#0A192F] font-semibold'
                    : 'border border-white/10 bg-[#112240] text-[#A8B8CC] hover:border-[#D4AF37]/50 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* ================= TAB 1: HOUSE PLAN GENERATOR & 2D FLOOR PLAN ================= */}
        {activeTab === 'floor-plan' && (
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            {/* Controls Column */}
            <section className="rounded-lg border border-white/10 bg-[#1B2B45]/80 p-5 lg:col-span-4 space-y-4">
              <div>
                <h2 className="font-display text-base font-semibold text-white">
                  House Plan Parameters
                </h2>
                <p className="mt-1 text-xs text-[#A8B8CC]">
                  Adjust plot geometry for an instant 2D architectural schematic, or generate a
                  tailored Gemini AI room layout.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-[#A8B8CC]">
                    Plot Width (ft)
                  </label>
                  <input
                    type="number"
                    min={18}
                    max={100}
                    value={plotWidth}
                    onChange={(e) => setPlotWidth(Math.max(18, Math.min(100, Number(e.target.value) || 30)))}
                    className="mt-1 w-full rounded-md border border-white/15 bg-[#0A192F] px-3 py-2 font-mono text-sm text-white tabular-nums focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#A8B8CC]">
                    Plot Depth (ft)
                  </label>
                  <input
                    type="number"
                    min={25}
                    max={140}
                    value={plotLength}
                    onChange={(e) => setPlotLength(Math.max(25, Math.min(140, Number(e.target.value) || 50)))}
                    className="mt-1 w-full rounded-md border border-white/15 bg-[#0A192F] px-3 py-2 font-mono text-sm text-white tabular-nums focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-[#A8B8CC]">Facing</label>
                  <select
                    value={facing}
                    onChange={(e) => setFacing(e.target.value)}
                    className="mt-1 w-full rounded-md border border-white/15 bg-[#0A192F] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                  >
                    <option>East</option>
                    <option>North</option>
                    <option>West</option>
                    <option>South</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#A8B8CC]">Floors</label>
                  <select
                    value={floors}
                    onChange={(e) => setFloors(e.target.value)}
                    className="mt-1 w-full rounded-md border border-white/15 bg-[#0A192F] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                  >
                    <option>Ground Only (G)</option>
                    <option>G+1</option>
                    <option>G+2</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-[#A8B8CC]">
                    Configuration
                  </label>
                  <select
                    value={configuration}
                    onChange={(e) => setConfiguration(e.target.value)}
                    className="mt-1 w-full rounded-md border border-white/15 bg-[#0A192F] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                  >
                    <option>2 BHK</option>
                    <option>3 BHK</option>
                    <option>4 BHK Duplex</option>
                    <option>Commercial + Residence</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#A8B8CC]">
                    House Style
                  </label>
                  <select
                    value={style}
                    onChange={(e) => setStyle(e.target.value)}
                    className="mt-1 w-full rounded-md border border-white/15 bg-[#0A192F] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                  >
                    <option>Contemporary Luxury</option>
                    <option>Modern Tropical Courtyard</option>
                    <option>Minimalist Concrete</option>
                    <option>Neoclassical Elevation</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-white/10 pt-3">
                <label className="flex items-center gap-2 text-xs text-white cursor-pointer">
                  <input
                    type="checkbox"
                    checked={vastuCompliant}
                    onChange={(e) => setVastuCompliant(e.target.checked)}
                    className="h-4 w-4 accent-[#D4AF37]"
                  />
                  Vastu-Aligned Zoning
                </label>
                <label className="flex items-center gap-2 text-xs text-[#A8B8CC] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showDimensions}
                    onChange={(e) => setShowDimensions(e.target.checked)}
                    className="h-4 w-4 accent-[#D4AF37]"
                  />
                  Show Dimensions
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleInstantParametricPlan}
                  className="rounded-md border border-white/15 bg-[#112240] px-3 py-2.5 text-xs font-medium text-white hover:border-[#D4AF37]/60 min-h-[42px]"
                >
                  Update 2D Layout
                </button>
                <button
                  type="button"
                  onClick={handleAiFloorPlan}
                  disabled={planLoading}
                  className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#D4AF37] px-3 py-2.5 text-xs font-semibold text-[#0A192F] hover:bg-[#F0C75E] disabled:opacity-50 min-h-[42px]"
                >
                  {planLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  Generate AI Plan
                </button>
              </div>

              {planError && (
                <p role="alert" className="text-xs text-red-300">
                  {planError}
                </p>
              )}

              {/* Selected Room Inspector */}
              {activeRoom && (
                <div className="rounded-md border border-white/10 bg-[#0A192F] p-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#D4AF37]">{activeRoom.name}</span>
                    <span className="font-mono text-white tabular-nums">
                      {activeRoom.width}′ × {activeRoom.height}′ (
                      {Math.round(activeRoom.width * activeRoom.height)} sq.ft)
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#A8B8CC]">
                    {activeRoom.notes}
                  </p>
                </div>
              )}
            </section>

            {/* 2D Interactive SVG Blueprint Viewport */}
            <section className="rounded-lg border border-white/10 bg-[#112240] p-6 lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div>
                  <div className="text-xs text-[#D4AF37]">
                    {floorPlan.isAiGenerated ? 'AI-Generated Architectural Layout' : 'Parametric 2D Architectural Schematic'} · Plot{' '}
                    <span className="font-mono tabular-nums">{plotWidth * plotLength} sq.ft</span>
                  </div>
                  <h2 className="mt-0.5 font-display text-lg font-bold text-white">
                    {floorPlan.planTitle}
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadBlueprintSvg}
                    className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-[#1B2B45] px-3 py-2 text-xs font-medium text-white hover:border-[#D4AF37]/60 min-h-[38px]"
                  >
                    <Download className="h-3.5 w-3.5 text-[#D4AF37]" />
                    Export SVG
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onConsultAssistant(
                        `Please review my ${plotWidth}×${plotLength} ft (${facing}-facing, ${configuration}, ${floors}) house plan in ${style} style and estimate construction budget & timelines.`
                      )
                    }
                    className="rounded-md bg-[#D4AF37] px-3 py-2 text-xs font-semibold text-[#0A192F] hover:bg-[#F0C75E] min-h-[38px]"
                  >
                    Discuss in RUTUILOVEX AI
                  </button>
                </div>
              </div>

              {/* Blueprint Canvas */}
              <div className="mt-4 flex flex-col items-center justify-center overflow-x-auto rounded-md border border-white/10 bg-[#081426] p-4 blueprint-grid">
                <svg
                  ref={svgPlanRef}
                  width={svgW}
                  height={svgH}
                  viewBox={`0 0 ${svgW} ${svgH}`}
                  role="img"
                  aria-label={`Interactive 2D floor plan for ${plotWidth} by ${plotLength} feet plot`}
                  className="max-w-full h-auto"
                >
                  {/* Outer Plot Boundary */}
                  <rect
                    x={svgPad}
                    y={svgPad}
                    width={plotWidth * scale}
                    height={plotLength * scale}
                    fill="rgba(10, 25, 47, 0.72)"
                    stroke="#D4AF37"
                    strokeWidth="2"
                    strokeDasharray="6 4"
                  />

                  {/* Overall Dimensions */}
                  {showDimensions && (
                    <>
                      <text
                        x={svgPad + (plotWidth * scale) / 2}
                        y={svgPad - 14}
                        textAnchor="middle"
                        fill="#D4AF37"
                        fontSize="12"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {plotWidth} ft ({facing} Frontage)
                      </text>
                      <text
                        x={svgPad - 16}
                        y={svgPad + (plotLength * scale) / 2}
                        textAnchor="middle"
                        fill="#D4AF37"
                        fontSize="12"
                        fontFamily="JetBrains Mono, monospace"
                        transform={`rotate(-90, ${svgPad - 16}, ${svgPad + (plotLength * scale) / 2})`}
                      >
                        {plotLength} ft Depth
                      </text>
                    </>
                  )}

                  {/* Compass Indicator */}
                  <g transform={`translate(${svgW - 30}, 28)`}>
                    <circle r="14" fill="#112240" stroke="#D4AF37" strokeWidth="1" />
                    <path d="M0 -9 L4 5 L0 2 L-4 5 Z" fill="#D4AF37" />
                    <text
                      y="-17"
                      textAnchor="middle"
                      fill="#A8B8CC"
                      fontSize="9"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      N
                    </text>
                  </g>

                  {/* Rooms */}
                  {floorPlan.rooms.map((room, idx) => {
                    const rx = svgPad + room.x * scale;
                    const ry = svgPad + room.y * scale;
                    const rw = room.width * scale;
                    const rh = room.height * scale;
                    const styleMeta = ZONE_COLORS[room.zone] || ZONE_COLORS.public;
                    const isSelected = idx === selectedRoomIdx;

                    return (
                      <g
                        key={`${room.name}-${idx}`}
                        onClick={() => setSelectedRoomIdx(idx)}
                        className="cursor-pointer"
                      >
                        <rect
                          x={rx}
                          y={ry}
                          width={rw}
                          height={rh}
                          fill={isSelected ? 'rgba(212, 175, 55, 0.28)' : styleMeta.fill}
                          stroke={isSelected ? '#F0C75E' : styleMeta.stroke}
                          strokeWidth={isSelected ? 2.5 : 1.4}
                        />
                        <text
                          x={rx + rw / 2}
                          y={ry + rh / 2 - (showDimensions ? 4 : 0)}
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontSize={rw < 75 ? '9.5' : '11'}
                          fontWeight="600"
                          fontFamily="DM Sans, sans-serif"
                        >
                          {room.name.length > 20 && rw < 110 ? `${room.name.slice(0, 17)}…` : room.name}
                        </text>
                        {showDimensions && rh > 34 && (
                          <text
                            x={rx + rw / 2}
                            y={ry + rh / 2 + 12}
                            textAnchor="middle"
                            fill="#A8B8CC"
                            fontSize="9.5"
                            fontFamily="JetBrains Mono, monospace"
                          >
                            {room.width}′ × {room.height}′
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>

                {/* Zone Legend */}
                <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-[11px] text-[#A8B8CC]">
                  {Object.entries(ZONE_COLORS).map(([key, meta]) => (
                    <span key={key} className="inline-flex items-center gap-1.5">
                      <span
                        className="inline-block h-2.5 w-2.5 rounded-xs border"
                        style={{ backgroundColor: meta.fill, borderColor: meta.stroke }}
                      />
                      {meta.label}
                    </span>
                  ))}
                </div>
              </div>

              {/* Engineering & Vastu Notes */}
              <div className="mt-4 grid gap-4 md:grid-cols-2 text-xs">
                <div className="rounded-md border border-white/10 bg-[#1B2B45]/70 p-4">
                  <div className="font-semibold text-[#D4AF37]">Spatial & Vastu Highlights</div>
                  <ul className="mt-2 space-y-1 text-[#A8B8CC]">
                    {floorPlan.vastuHighlights.map((h) => (
                      <li key={h}>• {h}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-md border border-white/10 bg-[#1B2B45]/70 p-4">
                  <div className="font-semibold text-[#D4AF37]">Civil & Structural Notes</div>
                  <ul className="mt-2 space-y-1 text-[#A8B8CC]">
                    {floorPlan.structuralRecommendations.map((s) => (
                      <li key={s}>• {s}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ================= TAB 2: BLUEPRINT PDF READER ================= */}
        {activeTab === 'blueprint-reader' && (
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <section className="rounded-lg border border-white/10 bg-[#1B2B45]/80 p-6 lg:col-span-5 space-y-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">
                  AI Blueprint PDF & Drawing Reader
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#A8B8CC]">
                  Upload a PDF floor plan or architectural image (PNG, JPG, WebP up to 10 MB).
                  RUTUILOVEX Design Studio analyzes room layouts, structural observations, ventilation,
                  and preliminary material hints via multimodal Gemini AI.
                </p>
              </div>

              <label className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#D4AF37]/50 bg-[#0A192F]/80 p-6 text-center cursor-pointer hover:border-[#F0C75E] transition-colors">
                <Upload className="h-7 w-7 text-[#D4AF37]" />
                <span className="mt-2 text-sm font-medium text-white">
                  {blueprintFile ? blueprintFile.name : 'Select PDF Blueprint or Floor Plan Image'}
                </span>
                <span className="mt-1 text-xs text-[#A8B8CC]">PDF, PNG, JPG or WebP · Max 10 MB</span>
                <input
                  type="file"
                  accept="application/pdf,image/png,image/jpeg,image/webp"
                  onChange={(e) => handleFileUpload(e.target.files?.[0] || null)}
                  className="sr-only"
                />
              </label>

              {blueprintFile?.previewUrl && (
                <div className="overflow-hidden rounded-md border border-white/10 bg-[#0A192F]">
                  <img
                    src={blueprintFile.previewUrl}
                    alt="Uploaded architectural blueprint preview"
                    className="max-h-[200px] w-full object-contain"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#A8B8CC]">
                  Optional Engineering Review Focus
                </label>
                <input
                  type="text"
                  value={blueprintFocus}
                  onChange={(e) => setBlueprintFocus(e.target.value)}
                  placeholder="e.g., Check natural ventilation, staircase width, or kitchen shaft"
                  className="mt-1.5 w-full rounded-md border border-white/15 bg-[#0A192F] px-3 py-2.5 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={!blueprintFile || blueprintLoading}
                  onClick={() => blueprintFile && analyzeBlueprintPayload(blueprintFile)}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-md bg-[#D4AF37] px-4 py-2.5 text-xs font-semibold text-[#0A192F] hover:bg-[#F0C75E] disabled:opacity-45 min-h-[42px]"
                >
                  {blueprintLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Reading Blueprint...
                    </>
                  ) : (
                    'Analyze Uploaded Blueprint'
                  )}
                </button>
                <button
                  type="button"
                  disabled={blueprintLoading}
                  onClick={handleLoadAndAnalyzeSampleBlueprint}
                  className="rounded-md border border-white/15 bg-[#112240] px-3.5 py-2.5 text-xs font-medium text-[#F0C75E] hover:border-[#D4AF37] min-h-[42px]"
                >
                  Test Sample Plan
                </button>
              </div>

              {blueprintError && (
                <p role="alert" className="text-xs text-red-300">
                  {blueprintError}
                </p>
              )}
            </section>

            {/* Blueprint Analysis Output */}
            <section className="rounded-lg border border-white/10 bg-[#112240] p-6 lg:col-span-7">
              {!blueprintResult && !blueprintLoading && (
                <div className="flex h-full min-h-[340px] flex-col items-center justify-center text-center">
                  <FileSearch className="h-10 w-10 text-[#D4AF37]/70" />
                  <h3 className="mt-3 font-display text-base font-semibold text-white">
                    Ready to Inspect Architectural Drawings
                  </h3>
                  <p className="mt-1 max-w-md text-xs leading-relaxed text-[#A8B8CC]">
                    Upload any residential or commercial blueprint PDF/image on the left—or click
                    “Test Sample Plan” to run a live multimodal inspection immediately.
                  </p>
                </div>
              )}

              {blueprintLoading && (
                <div className="flex h-full min-h-[340px] flex-col items-center justify-center gap-3 text-center">
                  <Loader2 className="h-8 w-8 animate-spin text-[#D4AF37]" />
                  <p className="text-sm text-white">
                    Extracting rooms, dimensions, and structural observations...
                  </p>
                </div>
              )}

              {blueprintResult && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-white/10 pb-4">
                    <div>
                      <div className="text-xs font-medium text-[#D4AF37]">
                        {blueprintResult.documentType}
                      </div>
                      <h3 className="mt-1 font-display text-xl font-bold text-white">
                        Blueprint Technical Inspection
                      </h3>
                    </div>
                    <div className="text-right">
                      <div className="text-[11px] text-[#A8B8CC]">Estimated Total Area</div>
                      <div className="font-mono text-sm font-semibold text-[#D4AF37] tabular-nums">
                        {blueprintResult.estimatedTotalArea}
                      </div>
                    </div>
                  </div>

                  <p className="text-sm leading-relaxed text-[#A8B8CC]">
                    {blueprintResult.executiveSummary}
                  </p>

                  {blueprintResult.detectedRooms.length > 0 && (
                    <div>
                      <h4 className="text-xs font-semibold text-white">Detected Rooms & Spaces</h4>
                      <div className="mt-2 overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="border-b border-white/10 text-[#A8B8CC]">
                              <th className="py-2 font-medium">Space</th>
                              <th className="py-2 font-medium">Dimensions</th>
                              <th className="py-2 font-medium">Engineering Notes</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/10">
                            {blueprintResult.detectedRooms.map((r, i) => (
                              <tr key={`${r.name}-${i}`}>
                                <td className="py-2 font-medium text-white">{r.name}</td>
                                <td className="py-2 font-mono text-[#D4AF37] tabular-nums">
                                  {r.dimensions}
                                </td>
                                <td className="py-2 text-[#A8B8CC]">{r.notes}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  <div className="grid gap-4 md:grid-cols-2 text-xs">
                    <div className="rounded-md border border-white/10 bg-[#1B2B45]/70 p-4">
                      <div className="font-semibold text-[#D4AF37]">Structural Observations</div>
                      <ul className="mt-2 space-y-1 text-[#A8B8CC]">
                        {blueprintResult.structuralObservations.map((o) => (
                          <li key={o}>• {o}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-md border border-white/10 bg-[#1B2B45]/70 p-4">
                      <div className="font-semibold text-[#D4AF37]">
                        Circulation & Daylight Review
                      </div>
                      <ul className="mt-2 space-y-1 text-[#A8B8CC]">
                        {blueprintResult.circulationAndVentilation.map((c) => (
                          <li key={c}>• {c}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-md border border-white/10 bg-[#1B2B45]/70 p-4">
                      <div className="font-semibold text-amber-400">
                        Verification & Risk Flags
                      </div>
                      <ul className="mt-2 space-y-1 text-[#A8B8CC]">
                        {blueprintResult.potentialRisksOrMissingDetails.map((risk) => (
                          <li key={risk}>• {risk}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-md border border-white/10 bg-[#1B2B45]/70 p-4">
                      <div className="font-semibold text-[#D4AF37]">Material & BOQ Hints</div>
                      <ul className="mt-2 space-y-1 text-[#A8B8CC]">
                        {blueprintResult.materialPlanningHints.map((hint) => (
                          <li key={hint}>• {hint}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </section>
          </div>
        )}

        {/* ================= TAB 3: AI INTERIOR & EXTERIOR DESIGN CONCEPTS ================= */}
        {activeTab === 'design-concepts' && (
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <section className="rounded-lg border border-white/10 bg-[#1B2B45]/80 p-6 lg:col-span-4 space-y-4">
              <div className="inline-flex w-full rounded-md border border-white/15 bg-[#0A192F] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setConceptMode('interior');
                    setConceptSpace('Double-Height Living & Dining Room');
                  }}
                  className={`flex-1 rounded py-2 text-xs font-semibold transition-colors ${
                    conceptMode === 'interior'
                      ? 'bg-[#D4AF37] text-[#0A192F]'
                      : 'text-[#A8B8CC] hover:text-white'
                  }`}
                >
                  Interior Design AI
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConceptMode('exterior');
                    setConceptSpace('Modern G+1 Contemporary Villa Elevation');
                  }}
                  className={`flex-1 rounded py-2 text-xs font-semibold transition-colors ${
                    conceptMode === 'exterior'
                      ? 'bg-[#D4AF37] text-[#0A192F]'
                      : 'text-[#A8B8CC] hover:text-white'
                  }`}
                >
                  Exterior & House AI
                </button>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#A8B8CC]">
                  {conceptMode === 'interior' ? 'Room / Interior Zone' : 'Building Elevation Type'}
                </label>
                <input
                  type="text"
                  value={conceptSpace}
                  onChange={(e) => setConceptSpace(e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-white/15 bg-[#0A192F] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#A8B8CC]">
                  Architectural Style
                </label>
                <select
                  value={conceptStyle}
                  onChange={(e) => setConceptStyle(e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-white/15 bg-[#0A192F] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                >
                  <option>Modern Indian Luxury (Warm Wood & Gold)</option>
                  <option>Minimalist Board-Formed Concrete</option>
                  <option>Contemporary Tropical Courtyard</option>
                  <option>Urban Executive Commercial</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#A8B8CC]">Area (sq.ft)</label>
                  <input
                    type="number"
                    min={120}
                    max={25000}
                    value={conceptArea}
                    onChange={(e) => setConceptArea(Number(e.target.value) || 1200)}
                    className="mt-1.5 w-full rounded-md border border-white/15 bg-[#0A192F] px-3 py-2 font-mono text-xs text-white tabular-nums focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#A8B8CC]">Finish Tier</label>
                  <select
                    value={conceptTier}
                    onChange={(e) => setConceptTier(e.target.value)}
                    className="mt-1.5 w-full rounded-md border border-white/15 bg-[#0A192F] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                  >
                    <option>Standard</option>
                    <option>Premium</option>
                    <option>Luxury</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#A8B8CC]">
                  Specific Preferences
                </label>
                <textarea
                  rows={3}
                  value={conceptNotes}
                  onChange={(e) => setConceptNotes(e.target.value)}
                  placeholder="e.g., Warm recessed ceiling coves, low-maintenance facade cladding, cross-ventilation..."
                  className="mt-1.5 w-full rounded-md border border-white/15 bg-[#0A192F] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <button
                type="button"
                disabled={conceptLoading}
                onClick={handleGenerateConcept}
                className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#D4AF37] px-4 py-2.5 text-xs font-semibold text-[#0A192F] hover:bg-[#F0C75E] disabled:opacity-50 min-h-[42px]"
              >
                {conceptLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Designing Concept...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Generate {conceptMode === 'interior' ? 'Interior' : 'Exterior'} Concept
                  </>
                )}
              </button>

              {conceptError && (
                <p role="alert" className="text-xs text-red-300">
                  {conceptError}
                </p>
              )}
            </section>

            {/* Concept Output */}
            <section className="rounded-lg border border-white/10 bg-[#112240] p-6 lg:col-span-8">
              {!conceptResult && !conceptLoading ? (
                <div className="grid gap-5 md:grid-cols-2 items-center h-full">
                  <div className="overflow-hidden rounded-md border border-white/10">
                    <img
                      src={
                        conceptMode === 'interior'
                          ? PLATFORM_IMAGES.interiorLiving
                          : PLATFORM_IMAGES.luxuryVilla
                      }
                      alt="Shree Datta architectural reference showcase"
                      referrerPolicy="no-referrer"
                      className="aspect-[4/3] w-full object-cover"
                    />
                  </div>
                  <div className="space-y-3">
                    <div className="text-xs font-medium text-[#D4AF37]">
                      Architectural Reference · {conceptMode === 'interior' ? 'Interiors' : 'Exteriors'}
                    </div>
                    <h3 className="font-display text-xl font-bold text-white">
                      Generate Bespoke Material & Lighting Specifications
                    </h3>
                    <p className="text-xs leading-relaxed text-[#A8B8CC]">
                      Configure your space type, area, and budget tier on the left to produce a
                      tailored Indian architectural concept with material schedules, lighting
                      layers, Vastu alignment, and indicative INR/sq.ft execution pricing.
                    </p>
                  </div>
                </div>
              ) : conceptLoading ? (
                <div className="flex min-h-[340px] flex-col items-center justify-center gap-3">
                  <Loader2 className="h-8 w-8 animate-spin text-[#D4AF37]" />
                  <p className="text-sm text-white">
                    Curating architectural materials, lighting & spatial specifications...
                  </p>
                </div>
              ) : (
                conceptResult && (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
                      <div>
                        <div className="text-xs font-medium text-[#D4AF37]">
                          AI {conceptMode === 'interior' ? 'Interior' : 'Exterior'} Architectural Concept
                        </div>
                        <h3 className="mt-1 font-display text-xl font-bold text-white">
                          {conceptResult.conceptTitle}
                        </h3>
                      </div>
                      <div className="text-right">
                        <div className="text-[11px] text-[#A8B8CC]">Indicative Finish Range</div>
                        <div className="font-mono text-sm font-semibold text-[#D4AF37] tabular-nums">
                          {conceptResult.estimatedCostPerSqFtInr}
                        </div>
                      </div>
                    </div>

                    <p className="text-sm leading-relaxed text-[#A8B8CC]">
                      {conceptResult.architecturalVision}
                    </p>

                    <div>
                      <h4 className="text-xs font-semibold text-white">Material & Finish Schedule</h4>
                      <div className="mt-2 overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="border-b border-white/10 text-[#A8B8CC]">
                              <th className="py-2 font-medium">Element</th>
                              <th className="py-2 font-medium">Recommended Material</th>
                              <th className="py-2 font-medium">Finish</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/10">
                            {conceptResult.keyMaterials.map((m, i) => (
                              <tr key={`${m.element}-${i}`}>
                                <td className="py-2 font-medium text-white">{m.element}</td>
                                <td className="py-2 text-[#D4AF37]">{m.material}</td>
                                <td className="py-2 text-[#A8B8CC]">{m.finish}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="grid gap-4 md:grid-cols-3 text-xs">
                      <div className="rounded-md border border-white/10 bg-[#1B2B45]/70 p-4">
                        <div className="font-semibold text-[#D4AF37]">Lighting Strategy</div>
                        <ul className="mt-2 space-y-1 text-[#A8B8CC]">
                          {conceptResult.lightingStrategy.map((l) => (
                            <li key={l}>• {l}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="rounded-md border border-white/10 bg-[#1B2B45]/70 p-4">
                        <div className="font-semibold text-[#D4AF37]">Spatial Suggestions</div>
                        <ul className="mt-2 space-y-1 text-[#A8B8CC]">
                          {conceptResult.spatialSuggestions.map((s) => (
                            <li key={s}>• {s}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="rounded-md border border-white/10 bg-[#1B2B45]/70 p-4">
                        <div className="font-semibold text-[#D4AF37]">Climate & Vastu Notes</div>
                        <ul className="mt-2 space-y-1 text-[#A8B8CC]">
                          {conceptResult.climateAndVastuNotes.map((v) => (
                            <li key={v}>• {v}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                )
              )}
            </section>
          </div>
        )}

        {/* ================= TAB 4: COLOUR COMBINATION GENERATOR ================= */}
        {activeTab === 'colors' && (
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <section className="rounded-lg border border-white/10 bg-[#1B2B45]/80 p-6 lg:col-span-4 space-y-4">
              <div>
                <h2 className="font-display text-base font-semibold text-white">
                  Architectural Colour Generator
                </h2>
                <p className="mt-1 text-xs text-[#A8B8CC]">
                  Generate balanced exterior elevation or interior room colour combinations with
                  surface assignments and paint finish guidance.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#A8B8CC]">Target Space</label>
                <select
                  value={colorSpace}
                  onChange={(e) => setColorSpace(e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-white/15 bg-[#0A192F] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                >
                  <option>Modern Villa Exterior Facade</option>
                  <option>Luxury Living Room Interior</option>
                  <option>Commercial Office Lobby</option>
                  <option>Master Bedroom Sanctuary</option>
                  <option>Modular Kitchen & Dining</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#A8B8CC]">
                  Mood / Material Theme
                </label>
                <input
                  type="text"
                  value={colorMood}
                  onChange={(e) => setColorMood(e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-white/15 bg-[#0A192F] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#A8B8CC]">
                  Lighting Condition
                </label>
                <input
                  type="text"
                  value={colorLighting}
                  onChange={(e) => setColorLighting(e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-white/15 bg-[#0A192F] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <button
                type="button"
                disabled={colorLoading}
                onClick={handleGenerateColors}
                className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#D4AF37] px-4 py-2.5 text-xs font-semibold text-[#0A192F] hover:bg-[#F0C75E] disabled:opacity-50 min-h-[42px]"
              >
                {colorLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generating Palettes...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Generate AI Colour Combinations
                  </>
                )}
              </button>

              {colorError && (
                <p role="alert" className="text-xs text-red-300">
                  {colorError}
                </p>
              )}

              {/* Palette Switcher */}
              <div className="space-y-2 border-t border-white/10 pt-4">
                <div className="text-xs font-medium text-[#A8B8CC]">Available Palettes</div>
                {palettes.map((p, idx) => (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => setActivePaletteIdx(idx)}
                    className={`w-full rounded-md border p-3 text-left transition-colors ${
                      idx === activePaletteIdx
                        ? 'border-[#D4AF37] bg-[#0A192F]'
                        : 'border-white/10 bg-[#112240] hover:border-white/25'
                    }`}
                  >
                    <div className="text-xs font-semibold text-white">{p.name}</div>
                    <div className="mt-2 flex gap-1.5">
                      {p.swatches.map((s) => (
                        <span
                          key={`${p.name}-${s.role}`}
                          className="h-4 flex-1 rounded-xs border border-white/15"
                          style={{ backgroundColor: s.hex }}
                        />
                      ))}
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* Live Elevation Preview + Swatch Details */}
            <section className="rounded-lg border border-white/10 bg-[#112240] p-6 lg:col-span-8 space-y-6">
              {activePalette && (
                <>
                  <div>
                    <div className="text-xs font-medium text-[#D4AF37]">
                      Live Elevation & Material Preview
                    </div>
                    <h3 className="mt-1 font-display text-xl font-bold text-white">
                      {activePalette.name}
                    </h3>
                    <p className="mt-1.5 text-sm text-[#A8B8CC]">{activePalette.rationale}</p>
                    <p className="mt-1 font-mono text-xs text-white">
                      Recommended Spec: {activePalette.finishRecommendation}
                    </p>
                  </div>

                  {/* Interactive Architectural Facade Preview SVG */}
                  <div className="overflow-hidden rounded-md border border-white/10 bg-[#081426] p-4">
                    <svg
                      viewBox="0 0 680 280"
                      className="w-full h-auto"
                      role="img"
                      aria-label={`Architectural facade colour preview for ${activePalette.name}`}
                    >
                      {/* Twilight sky backdrop */}
                      <rect x="0" y="0" width="680" height="240" fill="#0B1B33" />
                      <rect x="0" y="235" width="680" height="45" fill="#132238" />

                      {/* Main Ground Volume (Primary Wall) */}
                      <rect
                        x="95"
                        y="130"
                        width="490"
                        height="108"
                        fill={activePalette.swatches[0]?.hex || '#E8E3D9'}
                      />
                      {/* Upper Cantilevered Volume (Secondary Surface) */}
                      <rect
                        x="70"
                        y="48"
                        width="320"
                        height="86"
                        fill={activePalette.swatches[1]?.hex || '#14243D'}
                      />
                      {/* Feature Cladding Tower (Cladding Accent) */}
                      <rect
                        x="390"
                        y="36"
                        width="140"
                        height="202"
                        fill={activePalette.swatches[2]?.hex || '#2D343E'}
                      />
                      {/* Warm Timber Soffit / Louver Panel */}
                      <rect
                        x="110"
                        y="148"
                        width="160"
                        height="90"
                        fill={activePalette.swatches[3]?.hex || '#8F5E38'}
                      />
                      {/* Recessed Glass Glazing */}
                      <rect x="105" y="66" width="230" height="48" fill="#1E3557" opacity="0.88" />
                      <rect x="295" y="154" width="78" height="84" fill="#1E3557" opacity="0.88" />
                      <rect x="420" y="66" width="80" height="58" fill="#1E3557" opacity="0.88" />
                      {/* Architectural Metal / Gold Fascia & Uplight Trim */}
                      <rect
                        x="70"
                        y="46"
                        width="320"
                        height="5"
                        fill={activePalette.swatches[4]?.hex || '#D4AF37'}
                      />
                      <rect
                        x="390"
                        y="34"
                        width="140"
                        height="4"
                        fill={activePalette.swatches[4]?.hex || '#D4AF37'}
                      />
                      <rect
                        x="95"
                        y="130"
                        width="490"
                        height="4"
                        fill={activePalette.swatches[4]?.hex || '#D4AF37'}
                      />
                    </svg>
                  </div>

                  {/* Swatches Grid with 1-click hex copy */}
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    {activePalette.swatches.map((swatch) => (
                      <div
                        key={`${swatch.role}-${swatch.hex}`}
                        className="overflow-hidden rounded-md border border-white/10 bg-[#1B2B45]"
                      >
                        <div
                          className="h-20 w-full border-b border-white/10"
                          style={{ backgroundColor: swatch.hex }}
                        />
                        <div className="p-3">
                          <div className="text-[11px] text-[#D4AF37]">{swatch.role}</div>
                          <div className="mt-0.5 text-xs font-semibold text-white truncate">
                            {swatch.colorName}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopyHex(swatch.hex)}
                            className="mt-2 inline-flex items-center gap-1 font-mono text-[11px] text-[#A8B8CC] hover:text-white"
                          >
                            {copiedHex === swatch.hex ? (
                              <>
                                <Check className="h-3 w-3 text-emerald-400" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                {swatch.hex}
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </section>
          </div>
        )}

        {/* ================= TAB 5: CONSTRUCTION MATERIAL CALCULATOR ================= */}
        {activeTab === 'calculator' && (
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            {/* Calculator Controls */}
            <section className="rounded-lg border border-white/10 bg-[#1B2B45]/80 p-6 lg:col-span-4 space-y-4">
              <div>
                <h2 className="font-display text-base font-semibold text-white">
                  Civil Material & BOQ Calculator
                </h2>
                <p className="mt-1 text-xs text-[#A8B8CC]">
                  Preliminary Indian civil engineering quantity takeoff using standard thumb-rule
                  ratios per sq.ft built-up area.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#A8B8CC]">
                  Built-Up Area per Floor (sq.ft)
                </label>
                <input
                  type="number"
                  min={300}
                  max={50000}
                  step={50}
                  value={calcArea}
                  onChange={(e) => setCalcArea(Math.max(300, Number(e.target.value) || 1000))}
                  className="mt-1.5 w-full rounded-md border border-white/15 bg-[#0A192F] px-3 py-2.5 font-mono text-sm text-white tabular-nums focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#A8B8CC]">Number of Floors</label>
                  <select
                    value={calcFloors}
                    onChange={(e) => setCalcFloors(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-md border border-white/15 bg-[#0A192F] px-3 py-2.5 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                  >
                    <option value={1}>1 (Ground)</option>
                    <option value={2}>2 (G+1)</option>
                    <option value={3}>3 (G+2)</option>
                    <option value={4}>4 (G+3)</option>
                    <option value={5}>5 (G+4)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#A8B8CC]">Quality Tier</label>
                  <select
                    value={calcTier}
                    onChange={(e) =>
                      setCalcTier(e.target.value as 'Standard' | 'Premium' | 'Luxury')
                    }
                    className="mt-1.5 w-full rounded-md border border-white/15 bg-[#0A192F] px-3 py-2.5 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                  >
                    <option value="Standard">Standard (₹1,750/sqft)</option>
                    <option value="Premium">Premium (₹2,250/sqft)</option>
                    <option value="Luxury">Luxury (₹2,950/sqft)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#A8B8CC]">Masonry Wall</label>
                  <select
                    value={calcMasonry}
                    onChange={(e) =>
                      setCalcMasonry(e.target.value as 'AAC Blocks' | 'Red Clay Bricks')
                    }
                    className="mt-1.5 w-full rounded-md border border-white/15 bg-[#0A192F] px-3 py-2.5 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                  >
                    <option>AAC Blocks</option>
                    <option>Red Clay Bricks</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#A8B8CC]">TMT Steel Grade</label>
                  <select
                    value={calcSteelGrade}
                    onChange={(e) => setCalcSteelGrade(e.target.value as 'Fe500D' | 'Fe550D')}
                    className="mt-1.5 w-full rounded-md border border-white/15 bg-[#0A192F] px-3 py-2.5 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                  >
                    <option>Fe550D</option>
                    <option>Fe500D</option>
                  </select>
                </div>
              </div>

              {/* Total Turnkey Estimate Summary */}
              <div className="rounded-md border border-[#D4AF37]/40 bg-[#0A192F] p-4">
                <div className="text-xs text-[#A8B8CC]">
                  Indicative Turnkey Cost ({boq.totalArea.toLocaleString('en-IN')} sq.ft)
                </div>
                <div className="mt-1 font-mono text-2xl font-bold text-[#D4AF37] tabular-nums">
                  ₹{(boq.totalBudgetInr / 100000).toFixed(2)} Lakhs
                </div>
                <div className="mt-1 text-[11px] text-[#A8B8CC] tabular-nums">
                  ≈ ₹{boq.ratePerSqFt.toLocaleString('en-IN')} / sq.ft · Subject to soil report &
                  final structural drawings
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleExportBoqCsv}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-md border border-white/15 bg-[#112240] px-3 py-2.5 text-xs font-medium text-white hover:border-[#D4AF37]/60 min-h-[42px]"
                >
                  <Download className="h-3.5 w-3.5 text-[#D4AF37]" />
                  Export BOQ CSV
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onConsultAssistant(
                      `I calculated a ${boq.totalArea} sq.ft (${calcFloors} floors, ${calcTier} finish, ${calcMasonry}, ${calcSteelGrade}) estimate of ₹${(
                        boq.totalBudgetInr / 100000
                      ).toFixed(2)} Lakhs in RUTUILOVEX Design Studio. Can you advise on payment milestones and ways to optimize cost without compromising RCC quality?`
                    )
                  }
                  className="flex-1 rounded-md bg-[#D4AF37] px-3 py-2.5 text-xs font-semibold text-[#0A192F] hover:bg-[#F0C75E] min-h-[42px]"
                >
                  Discuss BOQ in AI
                </button>
              </div>
            </section>

            {/* BOQ Breakdown Table & Cost Split Chart */}
            <section className="rounded-lg border border-white/10 bg-[#112240] p-6 lg:col-span-8 space-y-6">
              <div>
                <h3 className="font-display text-base font-semibold text-white">
                  Cost Distribution Breakdown (₹ Lakhs)
                </h3>
                <div className="mt-4 h-[210px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={boq.chartSplit}
                      margin={{ top: 8, right: 12, left: -12, bottom: 4 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                      <XAxis dataKey="category" tick={{ fill: '#A8B8CC', fontSize: 11 }} />
                      <YAxis tick={{ fill: '#A8B8CC', fontSize: 11 }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0A192F',
                          borderColor: 'rgba(212,175,55,0.4)',
                          borderRadius: '6px',
                          color: '#FFFFFF',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="lakhs" name="Est. Cost (₹ Lakhs)" fill="#D4AF37" radius={[3, 3, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-[#A8B8CC]">
                      <th className="py-2.5 font-medium">Material / Work Head</th>
                      <th className="py-2.5 font-medium">Estimated Quantity</th>
                      <th className="py-2.5 text-right font-medium">Indicative Rate</th>
                      <th className="py-2.5 text-right font-medium">Amount (INR)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {boq.items.map((row) => (
                      <tr key={row.name} className="hover:bg-white/[0.02]">
                        <td className="py-2.5 font-medium text-white">{row.name}</td>
                        <td className="py-2.5 font-mono text-[#A8B8CC] tabular-nums">{row.qty}</td>
                        <td className="py-2.5 text-right font-mono text-[#A8B8CC] tabular-nums">
                          {row.rate}
                        </td>
                        <td className="py-2.5 text-right font-mono font-medium text-white tabular-nums">
                          ₹{row.costInr.toLocaleString('en-IN')}
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-[#1B2B45]/50">
                      <td className="py-2.5 font-medium text-white">
                        Labour, MEP, Doors, Windows & Finishing
                      </td>
                      <td className="py-2.5 text-[#A8B8CC]">Turnkey civil & finishing balance</td>
                      <td className="py-2.5 text-right font-mono text-[#A8B8CC]">—</td>
                      <td className="py-2.5 text-right font-mono font-medium text-white tabular-nums">
                        ₹{boq.labourAndMep.toLocaleString('en-IN')}
                      </td>
                    </tr>
                    <tr className="border-t-2 border-[#D4AF37]/40 bg-[#0A192F]/70 font-semibold">
                      <td colSpan={3} className="py-3 text-white">
                        Total Estimated Project Budget
                      </td>
                      <td className="py-3 text-right font-mono text-sm text-[#D4AF37] tabular-nums">
                        ₹{boq.totalBudgetInr.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
};
