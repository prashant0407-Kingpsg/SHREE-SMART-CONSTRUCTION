export type PlatformRoute =
  | 'home'
  | 'about'
  | 'services'
  | 'projects'
  | 'ai-assistant'
  | 'data-intelligence'
  | 'design-studio'
  | 'contact';

export type AssistantLanguage = 'en' | 'hi' | 'mr';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface EnquirySummary {
  id: string;
  createdAt: string;
  source: 'RUTUILOVEX AI Assistant' | 'Contact Form' | 'Design Studio';
  clientName: string;
  phoneOrEmail?: string;
  projectType: string;
  location: string;
  plotAreaSqFt: string;
  budgetRange: string;
  timeline: string;
  designPreferences: string;
  priorityLevel: string;
  estimatedScopeSummary: string;
  keyRequirements: string[];
  recommendedNextSteps: string[];
}

export interface ConstructionProject {
  id: string;
  title: string;
  category: 'Residential' | 'Commercial' | 'Interiors' | 'Infrastructure';
  location: string;
  areaSqFt: string;
  completionYear: string;
  status: 'Delivered' | 'In Progress';
  image: string;
  summary: string;
  highlights: string[];
  structuralSpecs: string;
}

export interface ServiceItem {
  index: string;
  title: string;
  description: string;
  deliverables: string[];
  linkedModule?: 'ai-assistant' | 'data-intelligence' | 'design-studio';
  linkedLabel?: string;
}

export interface FloorPlanRoom {
  name: string;
  zone: 'public' | 'private' | 'service' | 'circulation' | 'outdoor';
  x: number;
  y: number;
  width: number;
  height: number;
  notes: string;
}

export interface HousePlanResult {
  planTitle: string;
  architecturalNotes: string;
  vastuHighlights: string[];
  structuralRecommendations: string[];
  rooms: FloorPlanRoom[];
  isAiGenerated?: boolean;
}

export interface BlueprintAnalysis {
  documentType: string;
  estimatedTotalArea: string;
  executiveSummary: string;
  detectedRooms: { name: string; dimensions: string; notes: string }[];
  structuralObservations: string[];
  circulationAndVentilation: string[];
  potentialRisksOrMissingDetails: string[];
  materialPlanningHints: string[];
}

export interface DesignConceptResult {
  conceptTitle: string;
  architecturalVision: string;
  estimatedCostPerSqFtInr: string;
  keyMaterials: { element: string; material: string; finish: string }[];
  lightingStrategy: string[];
  spatialSuggestions: string[];
  climateAndVastuNotes: string[];
}

export interface ColorPaletteItem {
  name: string;
  rationale: string;
  finishRecommendation: string;
  swatches: { role: string; colorName: string; hex: string }[];
}

export interface SampleSiteMetric {
  id: string;
  name: string;
  type: 'Residential' | 'Commercial' | 'Villa' | 'Infrastructure';
  location: string;
  budgetLakhs: number;
  actualLakhs: number;
  completionPct: number;
  plannedPct: number;
  labourEfficiencyPct: number;
  materialWastePct: number;
  delayRiskScore: number; // 0-100 illustrative risk score
  delayRiskLabel: 'Low Risk' | 'Moderate Delay Risk' | 'High Delay Risk';
  estimatedDelayDays: number;
  revenueRecognizedLakhs: number;
  primaryRiskFactor: string;
}
