import React, { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Bot,
  Building2,
  CheckCircle2,
  Compass,
  HardHat,
  MapPin,
  Phone,
  Users,
  X,
} from 'lucide-react';
import {
  COMPANY_INFO,
  FEATURED_PROJECTS,
  PLATFORM_IMAGES,
  SAMPLE_SITE_METRICS,
  SERVICES_LIST,
} from '../data/platformData';
import { ConstructionProject, EnquirySummary, PlatformRoute } from '../types';
import { InstagramIcon, WhatsAppIcon } from './BrandLogo';

interface HomeLandingProps {
  onNavigate: (route: PlatformRoute) => void;
  enquiries: EnquirySummary[];
  onAddEnquiry: (enquiry: EnquirySummary) => void;
  onAskAssistantWithContext: (prompt: string) => void;
}

export const HomeLanding: React.FC<HomeLandingProps> = ({
  onNavigate,
  enquiries,
  onAddEnquiry,
  onAskAssistantWithContext,
}) => {
  const [projectFilter, setProjectFilter] = useState<'All' | 'Residential' | 'Interiors' | 'Infrastructure'>('All');
  const [selectedProject, setSelectedProject] = useState<ConstructionProject | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  // Contact form state
  const [formState, setFormState] = useState({
    name: '',
    contact: '',
    projectType: 'Turnkey Villa / Bungalow',
    location: '',
    plotArea: '',
    budget: '₹60L – ₹1.2 Cr',
    notes: '',
  });
  const [formError, setFormError] = useState('');
  const [formSubmitted, setFormSubmitted] = useState(false);

  const filteredProjects =
    projectFilter === 'All'
      ? FEATURED_PROJECTS
      : FEATURED_PROJECTS.filter((p) => p.category === projectFilter);

  const totalSampleBudget = SAMPLE_SITE_METRICS.reduce((acc, s) => acc + s.budgetLakhs, 0);
  const avgEfficiency = Math.round(
    SAMPLE_SITE_METRICS.reduce((acc, s) => acc + s.labourEfficiencyPct, 0) /
      SAMPLE_SITE_METRICS.length
  );

  const handleImageError = (key: string) => {
    setBrokenImages((prev) => ({ ...prev, [key]: true }));
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!formState.name.trim() || !formState.contact.trim()) {
      setFormError('Please enter your name and a valid phone number or email address.');
      return;
    }

    const emailOrPhoneValid =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formState.contact.trim()) ||
      /^[+\d\s()-]{8,18}$/.test(formState.contact.trim());

    if (!emailOrPhoneValid) {
      setFormError('Please provide a valid 10-digit phone number or email address.');
      return;
    }

    const newEnquiry: EnquirySummary = {
      id: `enq-${Date.now()}`,
      createdAt: new Date().toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }),
      source: 'Contact Form',
      clientName: formState.name.trim(),
      phoneOrEmail: formState.contact.trim(),
      projectType: formState.projectType,
      location: formState.location.trim() || COMPANY_INFO.locationShort,
      plotAreaSqFt: formState.plotArea.trim() || 'To be surveyed',
      budgetRange: formState.budget,
      timeline: 'Immediate consultation',
      designPreferences: formState.notes.trim() || 'Standard architectural consultation',
      priorityLevel: 'High',
      estimatedScopeSummary: `${formState.projectType} enquiry in ${formState.location.trim() || 'Kolhapur region'} (${formState.budget}).`,
      keyRequirements: formState.notes.trim() ? [formState.notes.trim()] : ['Site inspection & preliminary BOQ'],
      recommendedNextSteps: ['Schedule civil engineer site visit', 'Share preliminary floor plan options'],
    };

    onAddEnquiry(newEnquiry);
    setFormSubmitted(true);
    setFormState({
      name: '',
      contact: '',
      projectType: 'Turnkey Villa / Bungalow',
      location: '',
      plotArea: '',
      budget: '₹60L – ₹1.2 Cr',
      notes: '',
    });
  };

  return (
    <div className="bg-[#0A192F] text-white">
      {/* 1. ARCHITECTURAL HERO SECTION */}
      <section id="home" className="relative border-b border-white/10">
        <div className="mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid items-stretch gap-8 lg:grid-cols-12">
            {/* Left Copy Block */}
            <div className="flex flex-col justify-center lg:col-span-6 lg:pr-6">
              <p className="text-xs font-medium tracking-wide text-[#D4AF37]">
                {COMPANY_INFO.brandName} · {COMPANY_INFO.tagline} · {COMPANY_INFO.locationShort}
              </p>
              <h1 className="mt-4 font-display text-[clamp(2.25rem,4vw,3.5rem)] font-bold leading-[1.08] tracking-tight text-white">
                Your Dream. Our Design. Stronger Tomorrow.
              </h1>
              <p className="mt-5 max-w-[60ch] text-base leading-relaxed text-[#A8B8CC]">
                Led by <span className="font-semibold text-white">{COMPANY_INFO.ownerName}</span> (
                {COMPANY_INFO.ownerQualification}), Shree Datta Constructions unites Autocad
                Planning, 3D Interior &amp; Elevation Design, Working Drawings, and AI Smart
                Construction tools into one connected platform.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => onNavigate('design-studio')}
                  className="inline-flex items-center gap-2 rounded-md bg-[#D4AF37] px-6 py-3 text-sm font-semibold text-[#0A192F] hover:bg-[#F0C75E] transition-colors duration-150 whitespace-nowrap shrink-0 min-h-[44px]"
                >
                  Open RUTUILOVEX Design Studio
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('ai-assistant')}
                  className="inline-flex items-center gap-2 rounded-md border border-white/20 bg-[#112240] px-5 py-3 text-sm font-medium text-white hover:border-[#D4AF37]/70 hover:text-[#F0C75E] transition-colors duration-150 whitespace-nowrap shrink-0 min-h-[44px]"
                >
                  Ask RUTUILOVEX AI Assistant
                </button>
              </div>

              {/* Direct Call, WhatsApp & Instagram Quick Strip */}
              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#A8B8CC]">
                <a
                  href={COMPANY_INFO.phoneHref}
                  className="inline-flex items-center gap-1.5 font-mono text-white hover:text-[#D4AF37] transition-colors tabular-nums"
                >
                  <Phone className="h-3.5 w-3.5 text-[#D4AF37]" />
                  {COMPANY_INFO.phoneDisplay}
                </a>
                <span aria-hidden="true">·</span>
                <a
                  href={COMPANY_INFO.whatsappDirectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-emerald-300 hover:text-emerald-200 transition-colors"
                >
                  <WhatsAppIcon className="h-3.5 w-3.5 text-emerald-400" />
                  WhatsApp Direct
                </a>
                <span aria-hidden="true">·</span>
                <a
                  href={COMPANY_INFO.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#A8B8CC] hover:text-[#F0C75E] transition-colors"
                >
                  <InstagramIcon className="h-3.5 w-3.5 text-[#D4AF37]" />
                  {COMPANY_INFO.instagramHandle}
                </a>
              </div>
            </div>

            {/* Right Dominant 16:9 Architectural Focal Image */}
            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[300px] overflow-hidden rounded-lg border border-white/10 bg-[#112240]">
                {!brokenImages.hero ? (
                  <img
                    src={PLATFORM_IMAGES.hero}
                    alt="Contemporary luxury villa and mid-rise residence built by Shree Datta Constructions at twilight"
                    referrerPolicy="no-referrer"
                    onError={() => handleImageError('hero')}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full min-h-[320px] flex-col items-center justify-center bg-gradient-to-br from-[#112240] to-[#0A192F] p-8 text-center">
                    <Building2 className="h-10 w-10 text-[#D4AF37]" />
                    <p className="mt-3 font-display text-lg font-semibold text-white">
                      Shree Datta Smart Architecture
                    </p>
                  </div>
                )}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A192F]/85 via-[#0A192F]/20 to-transparent" />
                <div className="absolute bottom-0 inset-x-0 flex flex-wrap items-end justify-between gap-4 p-5">
                  <div>
                    <p className="text-xs font-medium text-[#D4AF37]">{COMPANY_INFO.ownerName}</p>
                    <p className="mt-0.5 text-sm font-semibold text-white">
                      {COMPANY_INFO.ownerQualification} · {COMPANY_INFO.locationShort}
                    </p>
                  </div>
                  <span className="font-mono text-xs text-[#A8B8CC] tabular-nums">
                    {COMPANY_INFO.phoneRaw}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Engineering Pillars Below Hero Split */}
          <div className="mt-10 grid grid-cols-2 gap-4 border-t border-white/10 pt-8 lg:grid-cols-4">
            <div className="space-y-1">
              <div className="font-display text-lg font-bold text-[#D4AF37]">Accurate Planning</div>
              <div className="text-xs text-[#A8B8CC]">Vastu-aligned Autocad layouts &amp; plot optimization</div>
            </div>
            <div className="space-y-1">
              <div className="font-display text-lg font-bold text-white">Detailed Drawings</div>
              <div className="text-xs text-[#A8B8CC]">Furniture, electrical, plumbing &amp; RCC working sheets</div>
            </div>
            <div className="space-y-1">
              <div className="font-display text-lg font-bold text-white">Stronger Foundations</div>
              <div className="text-xs text-[#A8B8CC]">Civil engineering execution overseen by {COMPANY_INFO.ownerName}</div>
            </div>
            <div className="space-y-1">
              <div className="font-display text-lg font-bold text-white">Better Tomorrow</div>
              <div className="text-xs text-[#A8B8CC]">3 AI modules · Marathi (मराठी), Hindi (हिन्दी) &amp; English</div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. DEDICATED DASHBOARD-STYLE AI ECOSYSTEM LAUNCHPAD */}
      <section className="border-b border-white/10 bg-[#112240]/60 py-16">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-medium tracking-wide text-[#D4AF37]">
                Smart Construction Ecosystem
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white">
                Three Intelligent Workspaces Inside One Unified Platform
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#A8B8CC]">
                Every module shares project context seamlessly: calculate material quantities in the
                Design Studio, consult RUTUILOVEX AI in Marathi, Hindi, or English, and track enquiries
                alongside site cost analytics in Data Intelligence.
              </p>
            </div>
            <div className="text-xs text-[#A8B8CC] tabular-nums">
              {enquiries.length} Active Session Enquir{enquiries.length === 1 ? 'y' : 'ies'} · 5 Sample Portfolio Sites
            </div>
          </div>

          {/* Asymmetric Architectural Dashboard Grid */}
          <div className="mt-10 grid gap-6 lg:grid-cols-12">
            {/* Module 1: RUTUILOVEX AI Assistant */}
            <article className="flex flex-col justify-between rounded-lg border border-white/10 bg-[#1B2B45]/80 p-6 backdrop-blur-md lg:col-span-4">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#D4AF37]">01 · Customer Support + AI</span>
                  <Bot className="h-5 w-5 text-[#D4AF37]" aria-hidden="true" />
                </div>
                <h3 className="mt-4 font-display text-xl font-bold text-white">RUTUILOVEX AI Assistant</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#A8B8CC]">
                  24/7 multilingual civil engineering and design advisor in Marathi, Hindi, and
                  English with automatic requirement capture and instant enquiry summaries.
                </p>

                <div className="mt-6 space-y-2.5 border-t border-white/10 pt-4 text-xs text-[#A8B8CC]">
                  <div className="flex items-center justify-between">
                    <span>Supported Languages</span>
                    <span className="font-medium text-white">मराठी · हिन्दी · English</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Captured Summaries</span>
                    <span className="font-mono font-medium text-[#D4AF37] tabular-nums">
                      {enquiries.length} Saved
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Capabilities</span>
                    <span className="text-white">Guidance · Cost · Auto Summary</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('ai-assistant')}
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#D4AF37] px-4 py-2.5 text-xs font-semibold text-[#0A192F] hover:bg-[#F0C75E] transition-colors min-h-[42px]"
              >
                Launch RUTUILOVEX AI Assistant
                <ArrowRight className="h-4 w-4" />
              </button>
            </article>

            {/* Module 2: RUTUILOVEX Data Intelligence */}
            <article className="flex flex-col justify-between rounded-lg border border-white/10 bg-[#1B2B45]/80 p-6 backdrop-blur-md lg:col-span-4">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#D4AF37]">02 · Analytics + ML Risk</span>
                  <BarChart3 className="h-5 w-5 text-[#D4AF37]" aria-hidden="true" />
                </div>
                <h3 className="mt-4 font-display text-xl font-bold text-white">
                  RUTUILOVEX Data Intelligence
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#A8B8CC]">
                  Executive dashboard for project cost variance, cement and steel wastage analytics,
                  labour productivity, revenue tracking, and interactive delay risk simulation.
                </p>

                <div className="mt-6 space-y-2.5 border-t border-white/10 pt-4 text-xs text-[#A8B8CC]">
                  <div className="flex items-center justify-between">
                    <span>Sample Portfolio Budget</span>
                    <span className="font-mono font-medium text-white tabular-nums">
                      ₹{(totalSampleBudget / 100).toFixed(2)} Cr
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Avg Labour Efficiency (Sample)</span>
                    <span className="font-mono font-medium text-[#D4AF37] tabular-nums">
                      {avgEfficiency}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Data Mode</span>
                    <span className="text-white">Labelled Sample + ERP Ready</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('data-intelligence')}
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-md border border-[#D4AF37]/60 bg-[#112240] px-4 py-2.5 text-xs font-semibold text-[#F0C75E] hover:bg-[#D4AF37] hover:text-[#0A192F] transition-colors min-h-[42px]"
              >
                Open Data Intelligence
                <ArrowRight className="h-4 w-4" />
              </button>
            </article>

            {/* Module 3: RUTUILOVEX Design Studio */}
            <article className="flex flex-col justify-between rounded-lg border border-white/10 bg-[#1B2B45]/80 p-6 backdrop-blur-md lg:col-span-4">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#D4AF37]">
                    03 · AI + Civil Visualization
                  </span>
                  <Compass className="h-5 w-5 text-[#D4AF37]" aria-hidden="true" />
                </div>
                <h3 className="mt-4 font-display text-xl font-bold text-white">
                  RUTUILOVEX Design Studio
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#A8B8CC]">
                  Interactive architectural workspace with a 2D floor plan visualizer, AI Blueprint
                  PDF Reader, interior and exterior concepts, colour palettes, and civil BOQ
                  calculator.
                </p>

                <div className="mt-6 space-y-2.5 border-t border-white/10 pt-4 text-xs text-[#A8B8CC]">
                  <div className="flex items-center justify-between">
                    <span>2D CAD Canvas</span>
                    <span className="text-white">Dimensioned SVG + Vastu</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Blueprint Reader</span>
                    <span className="text-white">PDF / PNG / JPG Multimodal AI</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Civil BOQ Engine</span>
                    <span className="font-mono font-medium text-[#D4AF37]">Cement · Steel · Sand · Tiles</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('design-studio')}
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-md border border-[#D4AF37]/60 bg-[#112240] px-4 py-2.5 text-xs font-semibold text-[#F0C75E] hover:bg-[#D4AF37] hover:text-[#0A192F] transition-colors min-h-[42px]"
              >
                Enter RUTUILOVEX Design Studio
                <ArrowRight className="h-4 w-4" />
              </button>
            </article>
          </div>
        </div>
      </section>

      {/* 3. ABOUT US SECTION */}
      <section id="about" className="border-b border-white/10 py-16">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-6 space-y-5">
              <p className="text-xs font-medium tracking-wide text-[#D4AF37]">
                About Shree Datta Constructions · {COMPANY_INFO.locationShort}
              </p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-white">
                Grounded in Civil Engineering Excellence, Evolved for Smart Construction
              </h2>
              <p className="text-sm leading-relaxed text-[#A8B8CC]">
                Based in <strong className="text-white">{COMPANY_INFO.locationShort}</strong>, Shree
                Datta Constructions delivers accurate Autocad planning, photorealistic 3D interior
                and exterior elevation design, complete electrical &amp; plumbing layouts, and
                construction-ready working drawings.
              </p>
              <p className="text-sm leading-relaxed text-[#A8B8CC]">
                By combining licensed civil engineering expertise with our unified AI platform,
                homeowners and developers gain transparent BOQ planning, multilingual support, and
                clear design visualization from plot concept to completion.
              </p>

              {/* Founder & Owner Spotlight Card */}
              <div className="rounded-lg border border-[#D4AF37]/35 bg-[#1B2B45]/85 p-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md border border-[#D4AF37]/50 bg-[#0A192F] text-[#D4AF37]">
                      <HardHat className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <div>
                      <div className="text-xs font-medium text-[#D4AF37]">
                        {COMPANY_INFO.ownerRole}
                      </div>
                      <div className="font-display text-lg font-bold text-white">
                        {COMPANY_INFO.ownerName}
                      </div>
                      <div className="text-xs text-[#A8B8CC]">
                        {COMPANY_INFO.ownerQualification} · {COMPANY_INFO.locationShort}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={COMPANY_INFO.phoneHref}
                      className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-[#0A192F] px-3 py-2 font-mono text-xs text-white hover:border-[#D4AF37] tabular-nums"
                    >
                      <Phone className="h-3.5 w-3.5 text-[#D4AF37]" />
                      {COMPANY_INFO.phoneRaw}
                    </a>
                    <a
                      href={COMPANY_INFO.whatsappDirectUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/40 bg-emerald-950/40 px-3 py-2 text-xs font-medium text-emerald-300 hover:border-emerald-400"
                    >
                      <WhatsAppIcon className="h-3.5 w-3.5 text-emerald-400" />
                      WhatsApp
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="overflow-hidden rounded-lg border border-white/10 bg-[#112240]">
                  {!brokenImages.interior ? (
                    <img
                      src={PLATFORM_IMAGES.interiorLiving}
                      alt="Luxury walnut and brass double-height living room interior by Shree Datta Constructions"
                      referrerPolicy="no-referrer"
                      onError={() => handleImageError('interior')}
                      className="aspect-[4/3] w-full object-cover"
                    />
                  ) : (
                    <div className="aspect-[4/3] flex items-center justify-center bg-[#1B2B45] text-xs text-[#A8B8CC]">
                      Interior Craftsmanship
                    </div>
                  )}
                </div>
                <div className="overflow-hidden rounded-lg border border-white/10 bg-[#112240]">
                  {!brokenImages.infra ? (
                    <img
                      src={PLATFORM_IMAGES.infrastructure}
                      alt="Commercial structural pavilion with cantilevered roof engineered by Shree Datta Constructions"
                      referrerPolicy="no-referrer"
                      onError={() => handleImageError('infra')}
                      className="aspect-[4/3] w-full object-cover"
                    />
                  ) : (
                    <div className="aspect-[4/3] flex items-center justify-center bg-[#1B2B45] text-xs text-[#A8B8CC]">
                      Commercial Engineering
                    </div>
                  )}
                </div>
                <div className="col-span-2 rounded-lg border border-white/10 bg-[#1B2B45]/70 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="text-xs font-medium text-[#D4AF37]">
                        Engineering Governance Promise
                      </div>
                      <p className="mt-1 text-sm text-white">
                        Every AI concept, floor plan, and BOQ calculation on this platform links
                        directly to review by {COMPANY_INFO.ownerName} ({COMPANY_INFO.ownerQualification})
                        before site execution.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onAskAssistantWithContext(
                          'I want to understand Shree Datta Constructions planning, 3D elevation, working drawings and turnkey process in Kolhapur.'
                        )
                      }
                      className="rounded-md border border-[#D4AF37]/60 px-4 py-2 text-xs font-semibold text-[#F0C75E] hover:bg-[#D4AF37] hover:text-[#0A192F] transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
                    >
                      Ask Process Details
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. SERVICES SECTION */}
      <section id="services" className="border-b border-white/10 bg-[#112240]/40 py-16">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wide text-[#D4AF37]">Core Capabilities</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white">
              End-to-End Construction & Smart Engineering Services
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#A8B8CC]">
              Every discipline integrates directly with our digital engineering tools for faster
              approvals, tighter cost control, and architectural consistency.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {SERVICES_LIST.map((service) => (
              <div
                key={service.index}
                className="flex flex-col justify-between rounded-lg border border-white/10 bg-[#1B2B45]/75 p-6 transition-colors duration-150 hover:border-[#D4AF37]/45"
              >
                <div>
                  <div className="font-mono text-xs font-medium text-[#D4AF37]">
                    {service.index}.
                  </div>
                  <h3 className="mt-2 font-display text-lg font-semibold text-white">
                    {service.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#A8B8CC]">
                    {service.description}
                  </p>
                  <ul className="mt-4 space-y-1.5 border-t border-white/10 pt-4 text-xs text-[#A8B8CC]">
                    {service.deliverables.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#D4AF37]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {service.linkedModule && (
                  <button
                    type="button"
                    onClick={() => onNavigate(service.linkedModule!)}
                    className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#D4AF37] hover:text-[#F0C75E] transition-colors self-start"
                  >
                    {service.linkedLabel}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. FEATURED PROJECTS PORTFOLIO */}
      <section id="projects" className="border-b border-white/10 py-16">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-medium tracking-wide text-[#D4AF37]">Selected Portfolio</p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white">
                Delivered Landmarks & Active Sites
              </h2>
            </div>

            {/* Interactive Segmented Category Filter */}
            <div
              role="tablist"
              aria-label="Filter Projects by Category"
              className="inline-flex flex-wrap items-center gap-1 rounded-md border border-white/10 bg-[#112240] p-1"
            >
              {(['All', 'Residential', 'Interiors', 'Infrastructure'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={projectFilter === cat}
                  onClick={() => setProjectFilter(cat)}
                  className={`rounded px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    projectFilter === cat
                      ? 'bg-[#D4AF37] text-[#0A192F] font-semibold'
                      : 'text-[#A8B8CC] hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {filteredProjects.map((project) => (
              <article
                key={project.id}
                className="group overflow-hidden rounded-lg border border-white/10 bg-[#1B2B45]/75 transition-colors hover:border-[#D4AF37]/50"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-[#112240]">
                  {!brokenImages[project.id] ? (
                    <img
                      src={project.image}
                      alt={`${project.title} in ${project.location}`}
                      referrerPolicy="no-referrer"
                      onError={() => handleImageError(project.id)}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center bg-[#112240] p-6 text-center">
                      <Building2 className="h-8 w-8 text-[#D4AF37]" />
                      <span className="mt-2 text-sm text-white">{project.title}</span>
                    </div>
                  )}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A192F]/80 via-transparent to-transparent" />
                </div>

                <div className="p-6">
                  {/* Zero-pill clean unboxed metadata */}
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#A8B8CC]">
                    <span className="text-[#D4AF37] font-medium">{project.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{project.location}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{project.areaSqFt}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {project.status} {project.completionYear}
                    </span>
                  </div>

                  <h3 className="mt-2.5 font-display text-xl font-bold text-white">
                    {project.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#A8B8CC]">{project.summary}</p>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                    <span className="text-xs text-[#A8B8CC]">{project.highlights[0]}</span>
                    <button
                      type="button"
                      onClick={() => setSelectedProject(project)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D4AF37] hover:text-[#F0C75E] whitespace-nowrap shrink-0"
                    >
                      View Specifications
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 6. CONTACT US & UNIFIED ENQUIRY DESK */}
      <section id="contact" className="bg-[#112240]/50 py-16">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-12">
            {/* Left: Direct Consultation Form */}
            <div className="lg:col-span-7">
              <p className="text-xs font-medium tracking-wide text-[#D4AF37]">Start Your Project</p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white">
                Request an Engineering & Cost Consultation
              </h2>
              <p className="mt-2 text-sm text-[#A8B8CC]">
                Share your plot or renovation details below, or chat in Marathi, Hindi, or English
                with RUTUILOVEX AI Assistant to generate an automatic requirement brief.
              </p>

              <form
                onSubmit={handleContactSubmit}
                noValidate
                className="mt-6 space-y-4 rounded-lg border border-white/10 bg-[#1B2B45]/80 p-6 backdrop-blur-md"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="contact-name" className="block text-xs font-medium text-[#A8B8CC]">
                      Full Name *
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      value={formState.name}
                      onChange={(e) => {
                        setFormState((s) => ({ ...s, name: e.target.value }));
                        setFormSubmitted(false);
                      }}
                      placeholder="e.g., Rajesh Kulkarni"
                      className="mt-1.5 w-full rounded-md border border-white/15 bg-[#0A192F] px-3.5 py-2.5 text-sm text-white placeholder-[#A8B8CC]/50 focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-info" className="block text-xs font-medium text-[#A8B8CC]">
                      Phone or Email *
                    </label>
                    <input
                      id="contact-info"
                      type="text"
                      value={formState.contact}
                      onChange={(e) => {
                        setFormState((s) => ({ ...s, contact: e.target.value }));
                        setFormSubmitted(false);
                      }}
                      placeholder="+91 98220 XXXXX or email"
                      className="mt-1.5 w-full rounded-md border border-white/15 bg-[#0A192F] px-3.5 py-2.5 text-sm text-white placeholder-[#A8B8CC]/50 focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label htmlFor="contact-type" className="block text-xs font-medium text-[#A8B8CC]">
                      Project Type
                    </label>
                    <select
                      id="contact-type"
                      value={formState.projectType}
                      onChange={(e) => setFormState((s) => ({ ...s, projectType: e.target.value }))}
                      className="mt-1.5 w-full rounded-md border border-white/15 bg-[#0A192F] px-3 py-2.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                    >
                      <option>Turnkey Villa / Bungalow</option>
                      <option>Autocad Planning &amp; Working Drawing</option>
                      <option>3D Interior Design &amp; Furniture Detailing</option>
                      <option>3D Elevation Exterior</option>
                      <option>Electrical &amp; Plumbing Layout</option>
                      <option>Commercial / Office Complex</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="contact-location" className="block text-xs font-medium text-[#A8B8CC]">
                      Site Location
                    </label>
                    <input
                      id="contact-location"
                      type="text"
                      value={formState.location}
                      onChange={(e) => setFormState((s) => ({ ...s, location: e.target.value }))}
                      placeholder="e.g., Mangalwar Peth, Kolhapur"
                      className="mt-1.5 w-full rounded-md border border-white/15 bg-[#0A192F] px-3.5 py-2.5 text-sm text-white placeholder-[#A8B8CC]/50 focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-plot" className="block text-xs font-medium text-[#A8B8CC]">
                      Plot / Built-up Area
                    </label>
                    <input
                      id="contact-plot"
                      type="text"
                      value={formState.plotArea}
                      onChange={(e) => setFormState((s) => ({ ...s, plotArea: e.target.value }))}
                      placeholder="e.g., 2,400 sq.ft"
                      className="mt-1.5 w-full rounded-md border border-white/15 bg-[#0A192F] px-3.5 py-2.5 text-sm text-white placeholder-[#A8B8CC]/50 focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="contact-budget" className="block text-xs font-medium text-[#A8B8CC]">
                      Estimated Budget
                    </label>
                    <select
                      id="contact-budget"
                      value={formState.budget}
                      onChange={(e) => setFormState((s) => ({ ...s, budget: e.target.value }))}
                      className="mt-1.5 w-full rounded-md border border-white/15 bg-[#0A192F] px-3 py-2.5 text-sm text-white focus:border-[#D4AF37] focus:outline-none"
                    >
                      <option>₹35L – ₹60L</option>
                      <option>₹60L – ₹1.2 Cr</option>
                      <option>₹1.2 Cr – ₹3 Cr</option>
                      <option>₹3 Cr+ (Commercial / Multi-Unit)</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="contact-notes" className="block text-xs font-medium text-[#A8B8CC]">
                      Requirements / Notes
                    </label>
                    <input
                      id="contact-notes"
                      type="text"
                      value={formState.notes}
                      onChange={(e) => setFormState((s) => ({ ...s, notes: e.target.value }))}
                      placeholder="G+1 Vastu plan, parking, modern elevation..."
                      className="mt-1.5 w-full rounded-md border border-white/15 bg-[#0A192F] px-3.5 py-2.5 text-sm text-white placeholder-[#A8B8CC]/50 focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                </div>

                {formError && (
                  <p role="alert" className="text-xs font-medium text-red-400">
                    {formError}
                  </p>
                )}

                {formSubmitted && (
                  <div className="flex items-center gap-2 rounded-md border border-emerald-500/40 bg-emerald-950/40 px-4 py-2.5 text-xs text-emerald-300">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>
                      Enquiry logged locally in the Shree Datta Enquiry Desk. You can review it on
                      the right or in RUTUILOVEX Data Intelligence.
                    </span>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="submit"
                    className="rounded-md bg-[#D4AF37] px-6 py-2.5 text-sm font-semibold text-[#0A192F] hover:bg-[#F0C75E] transition-colors min-h-[44px]"
                  >
                    Submit Project Enquiry
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('ai-assistant')}
                    className="rounded-md border border-white/15 px-4 py-2.5 text-xs font-medium text-[#A8B8CC] hover:border-[#D4AF37]/60 hover:text-white transition-colors min-h-[44px]"
                  >
                    Or Chat with RUTUILOVEX AI Assistant
                  </button>
                </div>
              </form>
            </div>

            {/* Right: HQ Contact Details & Synced Enquiries Log */}
            <div className="lg:col-span-5 space-y-6">
              <div className="rounded-lg border border-white/10 bg-[#1B2B45]/80 p-6">
                <div className="text-xs font-medium text-[#D4AF37]">
                  {COMPANY_INFO.ownerRole}
                </div>
                <h3 className="mt-1 font-display text-lg font-bold text-white">
                  {COMPANY_INFO.ownerName}
                </h3>
                <p className="text-xs text-[#A8B8CC]">{COMPANY_INFO.ownerQualification}</p>

                <div className="mt-4 space-y-3 border-t border-white/10 pt-4 text-sm text-[#A8B8CC]">
                  <div className="flex items-start gap-3">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" />
                    <span>{COMPANY_INFO.addressFull}</span>
                  </div>

                  {/* Clickable Phone Number + Linked WhatsApp Logo */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <a
                      href={COMPANY_INFO.phoneHref}
                      className="inline-flex items-center gap-2.5 font-mono text-white hover:text-[#F0C75E] transition-colors tabular-nums"
                    >
                      <Phone className="h-4 w-4 shrink-0 text-[#D4AF37]" />
                      {COMPANY_INFO.phoneDisplay} ({COMPANY_INFO.phoneRaw})
                    </a>
                    <a
                      href={COMPANY_INFO.whatsappDirectUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={`Chat on WhatsApp: ${COMPANY_INFO.phoneDisplay}`}
                      className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/40 bg-emerald-950/40 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:border-emerald-400 hover:text-white transition-colors"
                    >
                      <WhatsAppIcon className="h-4 w-4 text-emerald-400" />
                      WhatsApp
                    </a>
                  </div>

                  {/* Instagram ID & Direct Link */}
                  <a
                    href={COMPANY_INFO.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2.5 text-sm text-[#A8B8CC] hover:text-[#F0C75E] transition-colors"
                  >
                    <InstagramIcon className="h-4 w-4 shrink-0 text-[#D4AF37]" />
                    <span>Instagram: <strong className="text-white">{COMPANY_INFO.instagramHandle}</strong></span>
                  </a>
                </div>

                {/* Direct Action Buttons: WhatsApp Group + Instagram */}
                <div className="mt-5 grid gap-2.5 sm:grid-cols-2 border-t border-white/10 pt-4">
                  <a
                    href={COMPANY_INFO.whatsappGroupUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-md border border-emerald-500/50 bg-emerald-950/35 px-3.5 py-2.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500 hover:text-[#0A192F] transition-colors min-h-[42px]"
                  >
                    <Users className="h-4 w-4" />
                    Join WhatsApp Group
                  </a>
                  <a
                    href={COMPANY_INFO.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-md border border-[#D4AF37]/50 bg-[#0A192F] px-3.5 py-2.5 text-xs font-semibold text-[#F0C75E] hover:bg-[#D4AF37] hover:text-[#0A192F] transition-colors min-h-[42px]"
                  >
                    <InstagramIcon className="h-4 w-4" />
                    Follow on Instagram
                  </a>
                </div>
              </div>

              <div className="rounded-lg border border-white/10 bg-[#1B2B45]/80 p-6">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-semibold text-white">
                    Captured Platform Enquiries
                  </h3>
                  <span className="font-mono text-xs text-[#D4AF37] tabular-nums">
                    {enquiries.length} Saved
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#A8B8CC]">
                  Automatically synced from RUTUILOVEX AI Assistant summaries and this consultation form.
                </p>

                {enquiries.length === 0 ? (
                  <div className="mt-4 rounded-md border border-dashed border-white/15 bg-[#0A192F]/60 p-4 text-xs text-[#A8B8CC]">
                    No enquiries recorded yet in this browser session. Submit the form or generate an
                    Automatic Enquiry Summary inside RUTUILOVEX AI Assistant.
                  </div>
                ) : (
                  <div className="mt-4 space-y-3 max-h-[260px] overflow-y-auto pr-1">
                    {enquiries.slice(0, 5).map((enq) => (
                      <div
                        key={enq.id}
                        className="border-b border-white/10 pb-3 last:border-b-0 last:pb-0"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-white">{enq.clientName}</span>
                          <span className="text-[#D4AF37]">{enq.source}</span>
                        </div>
                        <div className="mt-1 text-xs text-[#A8B8CC]">
                          {enq.projectType} · {enq.location} · {enq.budgetRange}
                        </div>
                        <p className="mt-1 text-xs text-[#A8B8CC]/80 line-clamp-2">
                          {enq.estimatedScopeSummary}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Project Specification Modal */}
      {selectedProject && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A192F]/85 p-4 backdrop-blur-sm"
          onClick={() => setSelectedProject(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-white/15 bg-[#112240] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-[#D4AF37]">
                  {selectedProject.category} · {selectedProject.location} · {selectedProject.areaSqFt}
                </div>
                <h3 id="project-modal-title" className="mt-1 font-display text-2xl font-bold text-white">
                  {selectedProject.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                aria-label="Close project details"
                className="rounded-md border border-white/15 p-2 text-[#A8B8CC] hover:text-white min-w-[40px] min-h-[40px] flex items-center justify-center"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 overflow-hidden rounded-md border border-white/10">
              <img
                src={selectedProject.image}
                alt={selectedProject.title}
                referrerPolicy="no-referrer"
                className="aspect-[16/9] w-full object-cover"
              />
            </div>

            <p className="mt-4 text-sm leading-relaxed text-[#A8B8CC]">{selectedProject.summary}</p>

            <div className="mt-5 border-t border-white/10 pt-4">
              <div className="text-xs font-semibold text-[#D4AF37]">Structural Specification</div>
              <p className="mt-1 font-mono text-xs text-white">{selectedProject.structuralSpecs}</p>
            </div>

            <div className="mt-4 border-t border-white/10 pt-4">
              <div className="text-xs font-semibold text-[#D4AF37]">Delivery Outcomes</div>
              <ul className="mt-2 space-y-1.5 text-sm text-[#A8B8CC]">
                {selectedProject.highlights.map((h) => (
                  <li key={h} className="flex items-start gap-2">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#D4AF37]" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  const title = selectedProject.title;
                  setSelectedProject(null);
                  onAskAssistantWithContext(
                    `I liked the "${title}" project (${selectedProject.structuralSpecs}). Can you suggest an indicative budget and timeline for a similar construction?`
                  );
                }}
                className="rounded-md bg-[#D4AF37] px-4 py-2.5 text-xs font-semibold text-[#0A192F] hover:bg-[#F0C75E] min-h-[40px]"
              >
                Discuss Similar Project with RUTUILOVEX AI
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
