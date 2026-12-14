import { useEffect, useState } from 'react';
import { Footer } from './components/Footer';
import { HomeLanding } from './components/HomeLanding';
import { Navbar } from './components/Navbar';
import { ShreeAiAssistant } from './components/ShreeAiAssistant';
import { ShreeDataIntelligence } from './components/ShreeDataIntelligence';
import { ShreeDesignStudio } from './components/ShreeDesignStudio';
import { EnquirySummary, PlatformRoute } from './types';

const ENQUIRIES_STORAGE_KEY = 'shree_datta_enquiries_v1';

const HOME_SECTION_ROUTES = new Set<PlatformRoute>([
  'home',
  'about',
  'services',
  'projects',
  'contact',
]);

export default function App() {
  const [activeRoute, setActiveRoute] = useState<PlatformRoute>('home');
  const [assistantInitialPrompt, setAssistantInitialPrompt] = useState<string | undefined>(undefined);
  const [enquiries, setEnquiries] = useState<EnquirySummary[]>(() => {
    try {
      const raw = localStorage.getItem(ENQUIRIES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(ENQUIRIES_STORAGE_KEY, JSON.stringify(enquiries));
    } catch {
      // Ignore storage quota errors
    }
  }, [enquiries]);

  const handleNavigate = (route: PlatformRoute) => {
    const wasOnHome = HOME_SECTION_ROUTES.has(activeRoute);
    const goingToHome = HOME_SECTION_ROUTES.has(route);
    setActiveRoute(route);

    if (goingToHome) {
      if (route === 'home') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        const delay = wasOnHome ? 20 : 80;
        setTimeout(() => {
          const el = document.getElementById(route);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, delay);
      }
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleAddEnquiry = (enquiry: EnquirySummary) => {
    setEnquiries((prev) => [enquiry, ...prev]);
  };

  const handleConsultAssistant = (prompt: string) => {
    setAssistantInitialPrompt(prompt);
    setActiveRoute('ai-assistant');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isHomeView = HOME_SECTION_ROUTES.has(activeRoute);

  return (
    <div className="flex min-h-screen flex-col bg-[#0A192F] text-white">
      <Navbar
        activeRoute={activeRoute}
        onNavigate={handleNavigate}
        enquiryCount={enquiries.length}
      />

      <main className="flex-1">
        {isHomeView && (
          <HomeLanding
            onNavigate={handleNavigate}
            enquiries={enquiries}
            onAddEnquiry={handleAddEnquiry}
            onAskAssistantWithContext={handleConsultAssistant}
          />
        )}

        {activeRoute === 'ai-assistant' && (
          <ShreeAiAssistant
            onNavigate={handleNavigate}
            onSaveEnquiry={handleAddEnquiry}
            initialPrompt={assistantInitialPrompt}
            onClearInitialPrompt={() => setAssistantInitialPrompt(undefined)}
          />
        )}

        {activeRoute === 'data-intelligence' && (
          <ShreeDataIntelligence onNavigate={handleNavigate} enquiries={enquiries} />
        )}

        {activeRoute === 'design-studio' && (
          <ShreeDesignStudio
            onNavigate={handleNavigate}
            onConsultAssistant={handleConsultAssistant}
          />
        )}
      </main>

      <Footer onNavigate={handleNavigate} />
    </div>
  );
}
