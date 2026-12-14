import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  FileText,
  Globe,
  Loader2,
  RotateCcw,
  Send,
} from 'lucide-react';
import { AssistantLanguage, ChatMessage, EnquirySummary, PlatformRoute } from '../types';

interface ShreeAiAssistantProps {
  onNavigate: (route: PlatformRoute) => void;
  onSaveEnquiry: (enquiry: EnquirySummary) => void;
  initialPrompt?: string;
  onClearInitialPrompt?: () => void;
}

const LANGUAGE_CONFIG: Record<
  AssistantLanguage,
  {
    label: string;
    nativeName: string;
    greeting: string;
    placeholder: string;
    quickPrompts: string[];
  }
> = {
  en: {
    label: 'English',
    nativeName: 'English',
    greeting:
      'Namaskar! Welcome to RUTUILOVEX AI Assistant by Shree Datta Constructions. Ask me about turnkey construction costs, Vastu house planning, structural materials, interior & exterior design, or share your plot dimensions for an instant project consultation.',
    placeholder: 'Ask about construction cost, Vastu house plan, interior ideas, or materials...',
    quickPrompts: [
      'Estimate turnkey cost for a 2,000 sq.ft G+1 villa in Kolhapur',
      'Suggest 3D elevation & Autocad planning ideas for a 30×50 East-facing plot',
      'What is included in Electrical, Plumbing & Working Drawings?',
      'Guide me on 3D interior design & furniture detailing for a 3 BHK',
    ],
  },
  mr: {
    label: 'Marathi',
    nativeName: 'मराठी',
    greeting:
      'नमस्कार! श्री दत्ता कन्स्ट्रक्शन्स (इं. ऋतिका आर. रतनकर, कोल्हापूर) च्या RUTUILOVEX AI असिस्टंटमध्ये आपले स्वागत आहे. घर बांधकाम खर्च, ऑटो-कॅड प्लॅनिंग, 3D इंटिरियर-एलिव्हेशन किंवा वर्किंग ड्रॉइंग्जसाठी मला मराठीत विचारा.',
    placeholder: 'बांधकाम खर्च, घर नकाशा, 3D इंटिरियर किंवा मटेरियल बद्दल मराठीत विचारा...',
    quickPrompts: [
      'कोल्हापुरात १,८०० चौ.फूट G+1 घराच्या बांधकामाचा अंदाजे खर्च सांगा',
      '३०×४० पूर्वमुखी प्लॉटसाठी वास्तुनुसार ऑटो-कॅड घर रचना सुचवा',
      'इलेक्ट्रिकल, प्लंबिंग आणि वर्किंग ड्रॉइंग्ज का महत्त्वाची आहेत?',
      'आधुनिक लिव्हिंग रूमसाठी 3D इंटिरियर आणि फर्निचर डिटेलिंग सुचवा',
    ],
  },
  hi: {
    label: 'Hindi',
    nativeName: 'हिन्दी',
    greeting:
      'नमस्कार! श्री दत्ता कंस्ट्रक्शन्स (इं. ऋतिका आर. रतनकर, कोल्हापुर) के RUTUILOVEX AI असिस्टेंट में आपका स्वागत है। ऑटो-कैड प्लानिंग, 3D इंटीरियर-एलिवेशन, वर्किंग ड्रॉइंग्स या निर्माण खर्च के लिए आप हिन्दी में पूछ सकते हैं।',
    placeholder: 'निर्माण खर्च, ऑटो-कैड प्लान, 3D इंटीरियर या मटेरियल के बारे में हिन्दी में पूछें...',
    quickPrompts: [
      'कोल्हापुर में 2,200 sq.ft डुप्लेक्स घर बनाने का अनुमानित खर्च और समय बताएं',
      '30×50 प्लॉट के लिए 3D एलिवेशन एक्सटीरियर और वास्तु सुझाव दें',
      'इलेक्ट्रिकल, प्लंबिंग और फर्निचर लेआउट में क्या शामिल होता है?',
      'लग्ज़री मॉड्यूलर किचन और लिविंग रूम 3D इंटीरियर आइडिया दें',
    ],
  },
};

export const ShreeAiAssistant: React.FC<ShreeAiAssistantProps> = ({
  onNavigate,
  onSaveEnquiry,
  initialPrompt,
  onClearInitialPrompt,
}) => {
  const [language, setLanguage] = useState<AssistantLanguage>('en');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-en',
      role: 'assistant',
      content: LANGUAGE_CONFIG.en.greeting,
      timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Customer Requirement Collection Panel
  const [reqForm, setReqForm] = useState({
    clientName: '',
    projectType: 'Residential Villa / Home',
    location: 'Kolhapur',
    plotSize: '',
    budget: '',
    timeline: '',
  });

  // Automatic Enquiry Summary state
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState('');
  const [generatedSummary, setGeneratedSummary] = useState<EnquirySummary | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const sentInitialRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = async (textToSend: string, activeLang: AssistantLanguage = language) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    setErrorMsg('');
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);

    const contextLines = [
      reqForm.clientName && `Client Name: ${reqForm.clientName}`,
      reqForm.projectType && `Project Type: ${reqForm.projectType}`,
      reqForm.location && `Location: ${reqForm.location}`,
      reqForm.plotSize && `Plot / Area: ${reqForm.plotSize}`,
      reqForm.budget && `Budget: ${reqForm.budget}`,
      reqForm.timeline && `Timeline: ${reqForm.timeline}`,
    ]
      .filter(Boolean)
      .join(' | ');

    try {
      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language: activeLang,
          projectContext: contextLines,
          messages: nextMessages.map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not reach RUTUILOVEX AI service.');
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          role: 'assistant',
          content: data.reply,
          timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to connect to RUTUILOVEX AI Assistant.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialPrompt && initialPrompt !== sentInitialRef.current) {
      sentInitialRef.current = initialPrompt;
      sendMessage(initialPrompt, language);
      onClearInitialPrompt?.();
    }
  }, [initialPrompt]);

  const handleLanguageSwitch = (nextLang: AssistantLanguage) => {
    setLanguage(nextLang);
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].role === 'assistant') {
        return [
          {
            id: `welcome-${nextLang}`,
            role: 'assistant',
            content: LANGUAGE_CONFIG[nextLang].greeting,
            timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
          },
        ];
      }
      return prev;
    });
  };

  const handleGenerateSummary = async () => {
    setSummaryError('');
    setSavedNotice(false);
    setSummaryLoading(true);

    try {
      const enrichedTranscript = [
        ...messages,
        ...(reqForm.clientName || reqForm.plotSize || reqForm.budget
          ? [
              {
                role: 'user' as const,
                content: `Structured Requirement Form Details — Name: ${reqForm.clientName || 'Not specified'}, Project Type: ${reqForm.projectType}, Location: ${reqForm.location}, Plot Size: ${reqForm.plotSize || 'Not specified'}, Budget: ${reqForm.budget || 'Not specified'}, Timeline: ${reqForm.timeline || 'Not specified'}.`,
              },
            ]
          : []),
      ];

      const res = await fetch('/api/ai/enquiry-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language,
          messages: enrichedTranscript.map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate enquiry summary.');
      }

      const summaryObj: EnquirySummary = {
        id: `ai-enq-${Date.now()}`,
        createdAt: new Date().toLocaleString('en-IN', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        }),
        source: 'RUTUILOVEX AI Assistant',
        ...data.summary,
        clientName:
          data.summary?.clientName && data.summary.clientName !== 'Not specified'
            ? data.summary.clientName
            : reqForm.clientName || 'Prospective Client',
      };

      setGeneratedSummary(summaryObj);
    } catch (err) {
      setSummaryError(err instanceof Error ? err.message : 'Unable to summarize conversation.');
    } finally {
      setSummaryLoading(false);
    }
  };

  const handleSaveSummary = () => {
    if (!generatedSummary) return;
    onSaveEnquiry(generatedSummary);
    setSavedNotice(true);
  };

  const handleDownloadSummary = () => {
    if (!generatedSummary) return;
    const content = [
      'SHREE DATTA CONSTRUCTIONS — AUTOMATIC ENQUIRY SUMMARY',
      `Generated: ${generatedSummary.createdAt}`,
      `Client: ${generatedSummary.clientName}`,
      `Project Type: ${generatedSummary.projectType}`,
      `Location: ${generatedSummary.location}`,
      `Plot / Built-up Area: ${generatedSummary.plotAreaSqFt}`,
      `Budget Range: ${generatedSummary.budgetRange}`,
      `Timeline: ${generatedSummary.timeline}`,
      `Design Preferences: ${generatedSummary.designPreferences}`,
      `Priority: ${generatedSummary.priorityLevel}`,
      '',
      'Scope Summary:',
      generatedSummary.estimatedScopeSummary,
      '',
      'Key Requirements:',
      ...generatedSummary.keyRequirements.map((r) => `- ${r}`),
      '',
      'Recommended Next Steps:',
      ...generatedSummary.recommendedNextSteps.map((s) => `- ${s}`),
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shree-datta-enquiry-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleResetChat = () => {
    setMessages([
      {
        id: `welcome-${language}-${Date.now()}`,
        role: 'assistant',
        content: LANGUAGE_CONFIG[language].greeting,
        timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
    setGeneratedSummary(null);
    setErrorMsg('');
    setSummaryError('');
    setSavedNotice(false);
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#0A192F] py-8">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
        {/* Top Module Header */}
        <div className="flex flex-col gap-4 border-b border-white/10 pb-6 md:flex-row md:items-center md:justify-between">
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
              RUTUILOVEX AI Assistant
            </h1>
            <p className="mt-1 text-sm text-[#A8B8CC]">
              24/7 Customer Support · Construction Guidance · Interior & Exterior Advice · Marathi,
              Hindi & English
            </p>
          </div>

          {/* Language Selector & Reset */}
          <div className="flex flex-wrap items-center gap-3">
            <div
              role="group"
              aria-label="Select Assistant Language"
              className="inline-flex items-center rounded-md border border-white/15 bg-[#112240] p-1"
            >
              <Globe className="mx-2 h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
              {(['en', 'mr', 'hi'] as AssistantLanguage[]).map((langKey) => (
                <button
                  key={langKey}
                  type="button"
                  onClick={() => handleLanguageSwitch(langKey)}
                  className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    language === langKey
                      ? 'bg-[#D4AF37] text-[#0A192F] font-semibold'
                      : 'text-[#A8B8CC] hover:text-white'
                  }`}
                >
                  {LANGUAGE_CONFIG[langKey].nativeName}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleResetChat}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-[#112240] px-3.5 py-2 text-xs font-medium text-[#A8B8CC] hover:border-[#D4AF37]/50 hover:text-white min-h-[40px]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              New Chat
            </button>
          </div>
        </div>

        {/* Main 2-Column Workspace */}
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          {/* Left: Live Multilingual Chat Workspace */}
          <div className="flex flex-col rounded-lg border border-white/10 bg-[#112240]/90 lg:col-span-8">
            {/* Quick-Start Prompt Strip */}
            <div className="border-b border-white/10 p-4">
              <div className="text-xs font-medium text-[#A8B8CC]">
                Suggested Topics ({LANGUAGE_CONFIG[language].nativeName})
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {LANGUAGE_CONFIG[language].quickPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    disabled={loading}
                    className="rounded-md border border-white/10 bg-[#1B2B45] px-3 py-1.5 text-left text-xs text-white hover:border-[#D4AF37]/60 hover:text-[#F0C75E] transition-colors disabled:opacity-50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>

            {/* Messages Thread */}
            <div className="flex-1 space-y-4 overflow-y-auto p-5 max-h-[520px] min-h-[380px]">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <div className="mb-1 flex items-center gap-2 text-[11px] text-[#A8B8CC]">
                      <span className={isUser ? 'text-white font-medium' : 'text-[#D4AF37] font-medium'}>
                        {isUser ? 'You' : 'RUTUILOVEX AI Assistant'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{msg.timestamp}</span>
                    </div>
                    <div
                      className={`max-w-[85%] rounded-lg px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                        isUser
                          ? 'bg-[#D4AF37] text-[#0A192F] font-medium'
                          : 'border border-white/10 bg-[#1B2B45] text-white'
                      }`}
                    >
                      {msg.content}
                    </div>
                  </div>
                );
              })}

              {loading && (
                <div className="flex items-center gap-2 text-xs text-[#D4AF37]">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>RUTUILOVEX AI is preparing construction guidance...</span>
                </div>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-md border border-red-500/40 bg-red-950/40 px-4 py-3 text-xs text-red-200"
                >
                  {errorMsg}
                </div>
              )}

              <div ref={chatEndRef} />
            </div>

            {/* Input Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              className="flex items-center gap-3 border-t border-white/10 bg-[#0A192F]/70 p-4"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={LANGUAGE_CONFIG[language].placeholder}
                aria-label="Message RUTUILOVEX AI Assistant"
                className="flex-1 rounded-md border border-white/15 bg-[#112240] px-4 py-3 text-sm text-white placeholder-[#A8B8CC]/60 focus:border-[#D4AF37] focus:outline-none min-h-[44px]"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="inline-flex items-center gap-2 rounded-md bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#0A192F] hover:bg-[#F0C75E] transition-colors disabled:opacity-45 whitespace-nowrap shrink-0 min-h-[44px]"
              >
                <Send className="h-4 w-4" />
                Send
              </button>
            </form>
          </div>

          {/* Right: Customer Requirement Collector + Automatic Enquiry Summary */}
          <div className="space-y-6 lg:col-span-4">
            {/* Customer Requirement Collection */}
            <section className="rounded-lg border border-white/10 bg-[#1B2B45]/80 p-5">
              <h2 className="font-display text-base font-semibold text-white">
                Customer Requirement Collector
              </h2>
              <p className="mt-1 text-xs text-[#A8B8CC]">
                Optional project details shared as context with RUTUILOVEX AI for more accurate
                estimates.
              </p>

              <div className="mt-4 space-y-3">
                <div>
                  <label className="block text-[11px] font-medium text-[#A8B8CC]">Client Name</label>
                  <input
                    type="text"
                    value={reqForm.clientName}
                    onChange={(e) => setReqForm((p) => ({ ...p, clientName: e.target.value }))}
                    placeholder="e.g., Sneha Deshmukh"
                    className="mt-1 w-full rounded-md border border-white/15 bg-[#0A192F] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-[#A8B8CC]">
                      Project Type
                    </label>
                    <select
                      value={reqForm.projectType}
                      onChange={(e) => setReqForm((p) => ({ ...p, projectType: e.target.value }))}
                      className="mt-1 w-full rounded-md border border-white/15 bg-[#0A192F] px-2.5 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                    >
                      <option>Residential Villa / Home</option>
                      <option>Commercial Building</option>
                      <option>Interior Design</option>
                      <option>Renovation</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#A8B8CC]">Location</label>
                    <input
                      type="text"
                      value={reqForm.location}
                      onChange={(e) => setReqForm((p) => ({ ...p, location: e.target.value }))}
                      placeholder="Pune / Satara / Nashik"
                      className="mt-1 w-full rounded-md border border-white/15 bg-[#0A192F] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-[#A8B8CC]">
                      Plot / Area
                    </label>
                    <input
                      type="text"
                      value={reqForm.plotSize}
                      onChange={(e) => setReqForm((p) => ({ ...p, plotSize: e.target.value }))}
                      placeholder="e.g., 30×50 ft"
                      className="mt-1 w-full rounded-md border border-white/15 bg-[#0A192F] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#A8B8CC]">Budget</label>
                    <input
                      type="text"
                      value={reqForm.budget}
                      onChange={(e) => setReqForm((p) => ({ ...p, budget: e.target.value }))}
                      placeholder="e.g., ₹75 Lakhs"
                      className="mt-1 w-full rounded-md border border-white/15 bg-[#0A192F] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[#A8B8CC]">
                    Target Timeline
                  </label>
                  <input
                    type="text"
                    value={reqForm.timeline}
                    onChange={(e) => setReqForm((p) => ({ ...p, timeline: e.target.value }))}
                    placeholder="e.g., Start in 2 months, complete in 14 months"
                    className="mt-1 w-full rounded-md border border-white/15 bg-[#0A192F] px-3 py-2 text-xs text-white focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
              </div>
            </section>

            {/* Automatic Enquiry Summary Generator */}
            <section className="rounded-lg border border-white/10 bg-[#1B2B45]/80 p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-white">
                  Automatic Enquiry Summary
                </h2>
                <FileText className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
              </div>
              <p className="mt-1 text-xs text-[#A8B8CC]">
                Compile this chat and requirement form into a structured civil engineering enquiry
                brief using AI.
              </p>

              <button
                type="button"
                onClick={handleGenerateSummary}
                disabled={summaryLoading}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#D4AF37] px-4 py-2.5 text-xs font-semibold text-[#0A192F] hover:bg-[#F0C75E] transition-colors disabled:opacity-50 min-h-[42px]"
              >
                {summaryLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Extracting Summary...
                  </>
                ) : (
                  'Generate Automatic Enquiry Summary'
                )}
              </button>

              {summaryError && (
                <p role="alert" className="mt-3 text-xs text-red-300">
                  {summaryError}
                </p>
              )}

              {generatedSummary && (
                <div className="mt-4 space-y-3 border-t border-white/10 pt-4 text-xs">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-[#A8B8CC]">Client</span>
                      <div className="font-medium text-white">{generatedSummary.clientName}</div>
                    </div>
                    <div>
                      <span className="text-[#A8B8CC]">Priority</span>
                      <div className="font-medium text-[#D4AF37]">
                        {generatedSummary.priorityLevel}
                      </div>
                    </div>
                    <div>
                      <span className="text-[#A8B8CC]">Project</span>
                      <div className="font-medium text-white">{generatedSummary.projectType}</div>
                    </div>
                    <div>
                      <span className="text-[#A8B8CC]">Budget</span>
                      <div className="font-mono font-medium text-white tabular-nums">
                        {generatedSummary.budgetRange}
                      </div>
                    </div>
                  </div>

                  <div>
                    <span className="text-[#A8B8CC]">Scope Overview</span>
                    <p className="mt-1 leading-relaxed text-white">
                      {generatedSummary.estimatedScopeSummary}
                    </p>
                  </div>

                  {generatedSummary.recommendedNextSteps.length > 0 && (
                    <div>
                      <span className="text-[#A8B8CC]">Recommended Next Steps</span>
                      <ul className="mt-1 space-y-1 text-white">
                        {generatedSummary.recommendedNextSteps.map((step) => (
                          <li key={step}>• {step}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {savedNotice && (
                    <div className="flex items-center gap-1.5 text-emerald-300">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>Saved to Contact Desk & Data Intelligence enquiries.</span>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 pt-2">
                    <button
                      type="button"
                      onClick={handleSaveSummary}
                      className="flex-1 rounded-md border border-[#D4AF37] bg-[#112240] px-3 py-2 text-xs font-semibold text-[#F0C75E] hover:bg-[#D4AF37] hover:text-[#0A192F] transition-colors min-h-[38px]"
                    >
                      Save to Enquiries
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadSummary}
                      className="inline-flex items-center justify-center gap-1.5 rounded-md border border-white/15 bg-[#0A192F] px-3 py-2 text-xs font-medium text-white hover:border-[#D4AF37]/60 min-h-[38px]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Export
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};
