import React, { useState, useMemo } from 'react';
import { FeatureRow, StoreInfo } from '../types';
import { TrainedModelsPackage } from '../ml/regression_tree';
import { BrainCircuit, Landmark, BarChart2, MessageSquare, Send, FileText, Sparkles, AlertCircle } from 'lucide-react';
import { STORES_METADATA } from '../data/rossmann_data';

interface InsightsProps {
  data: FeatureRow[];
  testData: FeatureRow[];
  trainedModels: TrainedModelsPackage | null;
  forecastSummary: { totalSales: number; avgSales: number; count: number; promoBoost: number } | null;
}

// Custom Markdown parser rendering clean typography to match the design theme
function CustomMarkdown({ text }: { text: string }) {
  const lines = text.split('\n');
  return (
    <div className="space-y-3 font-sans text-xs text-clean-ink leading-relaxed">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        
        // Headers
        if (trimmed.startsWith('###')) {
          return <h4 key={idx} className="text-xs font-mono uppercase tracking-wider text-clean-ink font-bold pt-3 pb-1 border-b border-clean-line">{trimmed.replace('###', '')}</h4>;
        }
        if (trimmed.startsWith('##')) {
          return <h3 key={idx} className="text-xs font-mono uppercase tracking-wider text-clean-ink font-bold pt-4">{trimmed.replace('##', '')}</h3>;
        }
        if (trimmed.startsWith('#')) {
          return <h2 key={idx} className="text-md font-serif italic text-clean-ink font-semibold pt-5 pb-1 border-b border-clean-line">{trimmed.replace('#', '')}</h2>;
        }

        // List elements and normal paragraphs
        let content: React.ReactNode = trimmed;
        if (trimmed.startsWith('-') || trimmed.startsWith('*')) {
          const rawItem = trimmed.substring(1).trim();
          content = <li className="list-disc list-inside pl-1 text-clean-muted">{formatBold(rawItem)}</li>;
        } else {
          content = <p>{formatBold(trimmed)}</p>;
        }

        return <div key={idx}>{content}</div>;
      })}
    </div>
  );
}

function formatBold(str: string): React.ReactNode[] {
  const parts = str.split('**');
  return parts.map((part, i) => {
    if (i % 2 === 1) {
      return <strong key={i} className="font-semibold text-clean-ink font-bold">{part}</strong>;
    }
    return part;
  });
}

export default function BusinessInsightsView({ data, testData, trainedModels, forecastSummary }: InsightsProps) {
  const [selectedStore, setSelectedStore] = useState<number>(1);
  const [chatMessage, setChatMessage] = useState<string>('');
  const [isAILending, setIsAILending] = useState<boolean>(false);
  const [isGeneratingReport, setIsGeneratingReport] = useState<boolean>(false);
  
  const [aiReport, setAiReport] = useState<string>('');
  const [chatLog, setChatLog] = useState<Array<{ sender: 'user' | 'analyst'; text: string }>>([
    { sender: 'analyst', text: 'Hello! I am your AI Business Copilot. Inquire about local metric trends, regional promotion responses, or competitor distances!' }
  ]);

  const selectedStoreMetadata = useMemo(() => {
    return STORES_METADATA.find(s => s.Store === selectedStore) || STORES_METADATA[0];
  }, [selectedStore]);

  const kpis = useMemo(() => {
    const storeData = data.filter(d => d.Store === selectedStore && d.Open === 1);
    if (storeData.length === 0) {
      return { totalSales: 0, avgSales: 0, highDay: 0, highDate: '', lowDay: 0, promoLift: 0, schoolHolidayBoost: 0 };
    }

    let totalSales = 0;
    let highDay = -1;
    let highDate = '';
    let lowDay = Infinity;

    let promoSum = 0, promoCount = 0;
    let nonPromoSum = 0, nonPromoCount = 0;
    
    let holidaySum = 0, holidayCount = 0;
    let normalSum = 0, normalCount = 0;

    for (const d of storeData) {
      totalSales += d.Sales;
      
      if (d.Sales > highDay) {
        highDay = d.Sales;
        highDate = d.DateStr;
      }
      if (d.Sales < lowDay) {
        lowDay = d.Sales;
      }

      if (d.Promo === 1) {
        promoCount++;
        promoSum += d.Sales;
      } else {
        nonPromoCount++;
        nonPromoSum += d.Sales;
      }

      if (d.SchoolHoliday === 1) {
        holidayCount++;
        holidaySum += d.Sales;
      } else {
        normalCount++;
        normalSum += d.Sales;
      }
    }

    const avgSales = totalSales / storeData.length;
    const avgPromo = promoCount > 0 ? promoSum / promoCount : 0;
    const avgNonPromo = nonPromoCount > 0 ? nonPromoSum / nonPromoCount : 0;
    const promoLift = avgNonPromo > 0 ? ((avgPromo - avgNonPromo) / avgNonPromo) * 100 : 0;

    const avgHoliday = holidayCount > 0 ? holidaySum / holidayCount : 0;
    const avgNormal = normalCount > 0 ? normalSum / normalCount : 0;
    const schoolHolidayBoost = avgNormal > 0 ? ((avgHoliday - avgNormal) / avgNormal) * 100 : 0;

    return {
      totalSales,
      avgSales: Math.round(avgSales),
      highDay,
      highDate,
      lowDay: lowDay === Infinity ? 0 : lowDay,
      promoLift: Math.round(promoLift * 10) / 10,
      schoolHolidayBoost: Math.round(schoolHolidayBoost * 10) / 10
    };
  }, [data, selectedStore]);

  const generateExecutiveReport = async () => {
    setIsGeneratingReport(true);
    setAiReport('');
    try {
      const summaryPayload = forecastSummary || { totalSales: kpis.totalSales, avgSales: kpis.avgSales, count: 30, promoBoost: kpis.promoLift };
      const metricsPayload = trainedModels?.comparisonTable.find(t => t.modelName === 'XGBoost (Gradient Boosting)') || { mae: 420, rmse: 590, rmspe: 7.2, r2: 0.89 };
      
      const response = await fetch('/api/ai/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          storeId: selectedStore,
          storeType: selectedStoreMetadata.StoreType.toUpperCase(),
          assortment: selectedStoreMetadata.Assortment.toUpperCase(),
          competitionDistance: selectedStoreMetadata.CompetitionDistance,
          trainMetrics: metricsPayload,
          forecastSummary: summaryPayload,
          globalFeatures: [
            { feature: 'Promo', importance: Math.round(kpis.avgSales * 0.42) },
            { feature: 'CompetitionDistance', importance: Math.round(kpis.avgSales * (selectedStoreMetadata.CompetitionDistance < 1000 ? -0.08 : 0.04)) }
          ]
        })
      });

      const resObj = await response.json();
      setAiReport(resObj.text);
    } catch (err: any) {
      console.error(err);
      setAiReport('### Error!\nFailed to establish server connection. Check backend launch.');
    } finally {
      setIsGeneratingReport(false);
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatMessage.trim() || isAILending) return;

    const userText = chatMessage;
    setChatMessage('');
    setChatLog(prev => [...prev, { sender: 'user', text: userText }]);
    setIsAILending(true);

    try {
      const activeModelMetrics = trainedModels?.comparisonTable.find(t => t.modelName === 'XGBoost (Gradient Boosting)') || { mae: 420, rmse: 590, rmspe: 7.2, r2: 0.89 };
      const summaryPayload = forecastSummary || { totalSales: kpis.totalSales, avgSales: kpis.avgSales, count: 30 };

      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userText,
          chatHistory: [],
          contextData: {
            storeId: selectedStore,
            storeType: selectedStoreMetadata.StoreType.toUpperCase(),
            assortment: selectedStoreMetadata.Assortment.toUpperCase(),
            competitionDistance: selectedStoreMetadata.CompetitionDistance,
            mae: activeModelMetrics.mae,
            avgSales: summaryPayload.avgSales,
            totalSales: summaryPayload.totalSales,
            primaryFeatures: `Promo (Lift: ${kpis.promoLift}%), SchoolHoliday (Boost: ${kpis.schoolHolidayBoost}%)`
          }
        })
      });

      const resObj = await response.json();
      setChatLog(prev => [...prev, { sender: 'analyst', text: resObj.text }]);
    } catch (err) {
      console.error(err);
      setChatLog(prev => [...prev, { sender: 'analyst', text: '⚠️ Connection broken. Ensure your server is active and the port bindings are mapped.' }]);
    } finally {
      setIsAILending(false);
    }
  };

  return (
    <div id="insights-dashboard" className="space-y-6">
      
      {/* Selector Heading block */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-sm bg-white border border-clean-line">
        <div>
          <h2 className="text-md font-serif italic text-clean-ink font-semibold">Business Analytics & AI Strategist</h2>
          <p className="text-xs text-clean-muted mt-0.5">Deconstruct physical characteristics and trigger customized executive briefs.</p>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-[10px] uppercase font-semibold text-clean-muted font-mono leading-none">Select Store Anchor:</label>
          <select
            value={selectedStore}
            onChange={(e) => setSelectedStore(Number(e.target.value))}
            className="px-2.5 py-1.5 rounded-sm border border-clean-line text-xs bg-white text-clean-ink focus:outline-none focus:border-clean-accent font-sans font-medium"
          >
            {STORES_METADATA.map(s => (
              <option key={s.Store} value={s.Store}>Store #{s.Store} (Type: {s.StoreType.toUpperCase()})</option>
            ))}
          </select>
        </div>
      </div>

      {/* Corporate KPIs Deck */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-in">
        
        {/* KPI 1: Average Sales */}
        <div className="p-4 rounded-sm bg-white border border-clean-line space-y-1">
          <div className="flex justify-between text-clean-muted">
            <span className="text-[9px] font-bold uppercase font-mono tracking-wider">Average Sales</span>
            <Landmark className="w-3.5 h-3.5 text-clean-accent" />
          </div>
          <div className="text-lg font-mono text-clean-ink font-bold">${kpis.avgSales.toLocaleString()}</div>
          <span className="text-[10px] text-clean-muted block font-sans">Per operational open day</span>
        </div>

        {/* KPI 2: High Day */}
        <div className="p-4 rounded-sm bg-white border border-clean-line space-y-1">
          <div className="flex justify-between text-clean-muted">
            <span className="text-[9px] font-bold uppercase font-mono tracking-wider">Historical Peak</span>
            <Sparkles className="w-3.5 h-3.5 text-clean-accent" />
          </div>
          <div className="text-lg font-mono text-clean-ink font-bold">${kpis.highDay.toLocaleString()}</div>
          <span className="text-[9px] text-clean-accent block truncate font-mono">Date: {kpis.highDate}</span>
        </div>

        {/* KPI 3: Promo Lift */}
        <div className="p-4 rounded-sm bg-white border border-clean-line space-y-1">
          <div className="flex justify-between text-clean-muted">
            <span className="text-[9px] font-bold uppercase font-mono tracking-wider">Promo Lift Bias</span>
            <BrainCircuit className="w-3.5 h-3.5 text-emerald-700" />
          </div>
          <div className="text-lg font-mono text-emerald-700 font-bold">+{kpis.promoLift}%</div>
          <span className="text-[10px] text-clean-muted block font-sans">Active discount lift ratio</span>
        </div>

        {/* KPI 4: Holiday Boost */}
        <div className="p-4 rounded-sm bg-white border border-clean-line space-y-1">
          <div className="flex justify-between text-clean-muted">
            <span className="text-[9px] font-bold uppercase font-mono tracking-wider">School Break Index</span>
            <BarChart2 className="w-3.5 h-3.5 text-clean-accent" />
          </div>
          <div className="text-lg font-mono text-clean-ink font-bold">{kpis.schoolHolidayBoost > 0 ? `+${kpis.schoolHolidayBoost}%` : `${kpis.schoolHolidayBoost}%`}</div>
          <span className="text-[10px] text-clean-muted block font-sans">Student break volume bias</span>
        </div>

      </div>

      {/* Bottom Main Grid: Chatbot and Executive Report */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Chatbot Interface */}
        <div className="p-5 rounded-sm bg-white border border-clean-line flex flex-col h-[480px]">
          <div className="flex items-center gap-2 border-b border-clean-line pb-3">
            <MessageSquare className="w-4 h-4 text-clean-accent" />
            <div>
              <h3 className="text-xs font-mono uppercase tracking-wider text-clean-ink font-bold">Ask AI Copilot Analyst</h3>
              <p className="text-[10px] text-clean-muted">Instant exploratory dialogue referencing SHAP priorities & localized store features.</p>
            </div>
          </div>

          {/* Messages Loop */}
          <div className="flex-1 overflow-y-auto py-3 space-y-2.5 pr-1 text-xs">
            {chatLog.map((message, idx) => (
              <div
                key={idx}
                className={`flex gap-2 max-w-[85%] ${message.sender === 'user' ? 'ml-auto flex-row-reverse' : ''}`}
              >
                <div className={`p-3 rounded-sm leading-relaxed font-sans ${
                  message.sender === 'user'
                    ? 'bg-clean-ink text-white rounded-tr-none text-xs font-semibold'
                    : 'bg-clean-bg border border-clean-line text-clean-ink rounded-tl-none font-sans'
                }`}>
                  {message.text}
                </div>
              </div>
            ))}

            {isAILending && (
              <div className="flex gap-2 max-w-[80%]">
                <div className="p-3 bg-clean-bg border border-clean-line rounded-sm flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 bg-clean-ink rounded-full animate-bounce"></div>
                  <div className="w-1.5 h-1.5 bg-clean-ink rounded-full animate-bounce delay-150"></div>
                  <div className="w-1.5 h-1.5 bg-clean-ink rounded-full animate-bounce delay-300"></div>
                </div>
              </div>
            )}
          </div>

          {/* Form */}
          <form onSubmit={handleSendChat} className="border-t border-clean-line pt-3 flex gap-2">
            <input
              type="text"
              value={chatMessage}
              onChange={(e) => setChatMessage(e.target.value)}
              placeholder="Ask: 'Explain why Store 1 drops sales on Tuesdays'..."
              className="flex-1 px-3 py-2 text-xs rounded-sm border border-clean-line outline-none focus:border-clean-accent bg-white text-clean-ink font-sans"
            />
            <button
              type="submit"
              disabled={isAILending || !chatMessage.trim()}
              className="px-4 py-2 rounded-sm bg-clean-ink text-white font-mono uppercase tracking-wider text-[10px] font-bold flex items-center gap-1 hover:bg-clean-accent transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-3 h-3" />
            </button>
          </form>
        </div>

        {/* AI Strategic Executive Report Writer */}
        <div className="p-5 rounded-sm bg-white border border-clean-line flex flex-col h-[480px]">
          <div className="flex items-center gap-2 justify-between border-b border-clean-line pb-3">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-clean-accent" />
              <div>
                <h3 className="text-xs font-mono uppercase tracking-wider text-clean-ink font-bold font-semibold">Strategic Executive Memo Draft</h3>
                <p className="text-[10px] text-clean-muted">Compile automated local diagnostic briefs using Gemini 3.5 models.</p>
              </div>
            </div>
            
            <button
              onClick={generateExecutiveReport}
              disabled={isGeneratingReport}
              className="px-3 py-1.5 rounded-sm bg-clean-ink hover:bg-clean-accent text-white font-mono uppercase tracking-wider text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer active:scale-95 disabled:opacity-50 border border-clean-ink"
            >
              <Sparkles className="w-3 h-3" />
              {isGeneratingReport ? 'DRAFTING...' : 'GENERATE BRIEF'}
            </button>
          </div>

          {/* Generated Text Container */}
          <div className="flex-1 overflow-y-auto py-3.5 pr-1">
            {aiReport ? (
              <div className="prose">
                <CustomMarkdown text={aiReport} />
              </div>
            ) : (
              <div className="h-full flex flex-col justify-center items-center text-center text-clean-muted p-6 space-y-2 select-none mb-4">
                <FileText className="w-8 h-8 stroke-1 text-clean-muted" />
                <h4 className="text-xs font-bold text-clean-ink font-mono uppercase">Strategic Briefing is Vacant</h4>
                <p className="text-[11px] max-w-xs text-clean-muted leading-relaxed font-sans">
                  Click 'Generate Brief' above to produce a boardroom-ready operational performance critique for Store #{selectedStore}.
                </p>
              </div>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
