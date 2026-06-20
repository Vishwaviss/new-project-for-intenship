import React, { useState, useEffect, useMemo } from 'react';
import { FeatureRow, StoreInfo } from './types';
import { getEngineeredData, getCleanedData, getTrainTestSplit, STORES_METADATA } from './data/rossmann_data';
import { trainAndCompareAll, TrainedModelsPackage } from './ml/regression_tree';

import HomeView from './components/HomeView';
import EdaView from './components/EdaView';
import ModelView from './components/ModelView';
import ShapView from './components/ShapView';
import ForecastView from './components/ForecastView';
import BusinessInsightsView from './components/BusinessInsightsView';

import { BarChart3, BrainCircuit, ShieldCheck, CalendarRange, FileText, Database, Sparkles, UserCheck, Menu, X } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<'home' | 'eda' | 'model' | 'shap' | 'forecast' | 'insights'>('home');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Raw, Cleaned, split data
  const rawData = useMemo(() => getEngineeredData(), []);
  const cleanedData = useMemo(() => getCleanedData(rawData), [rawData]);
  const { train, test } = useMemo(() => getTrainTestSplit(cleanedData), [cleanedData]);

  // Trained ML structures state
  const [trainedModels, setTrainedModels] = useState<TrainedModelsPackage | null>(null);

  // Forecast aggregations, shared as context for Gemini analytics
  const [forecastSummary, setForecastSummary] = useState<{ totalSales: number; avgSales: number; count: number; promoBoost: number } | null>(null);

  // Fast background auto-train on load
  useEffect(() => {
    try {
      const modelsPkg = trainAndCompareAll(train, test);
      setTrainedModels(modelsPkg);
    } catch (err) {
      console.error('Failed to pre-train background models:', err);
    }
  }, [train, test]);

  const handleStartPipeline = () => {
    setActiveTab('model');
  };

  return (
    <div className="min-h-screen bg-clean-bg flex font-sans leading-normal text-clean-ink antialiased selection:bg-clean-accent/15 selection:text-clean-accent">
      
      {/* Mobile sidebar trigger */}
      <div className="fixed bottom-4 right-4 z-50 lg:hidden">
        <button
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className="p-3 bg-clean-ink hover:bg-clean-ink/90 text-white rounded-full shadow-md active:scale-95 cursor-pointer flex items-center justify-center border border-clean-line"
        >
          {isSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Modern Sidebar NAVIGATION */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white text-clean-ink border-r border-clean-line flex flex-col justify-between transform transition-transform duration-300 ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:relative lg:translate-x-0`}
      >
        <div className="flex-1 overflow-y-auto">
          {/* Logo Section */}
          <div className="p-6 border-b border-clean-line flex items-center gap-3">
            <div className="p-1.5 bg-clean-bg border border-clean-line text-clean-accent rounded-[4px]">
              <BrainCircuit className="w-5 h-5" />
            </div>
            <div>
              <span className="font-serif italic text-lg text-clean-ink font-semibold block leading-tight tracking-tight">Rossmann</span>
              <span className="text-[10px] text-clean-muted tracking-wider font-mono">XGBOOST ENGINE v2.4.0</span>
            </div>
          </div>

          {/* Nav Items */}
          <nav className="p-4 space-y-1 text-xs">
            <span className="text-[10px] font-bold text-clean-muted block px-3 py-2 uppercase tracking-wider font-mono">PROJECT HOME</span>
            <button
              onClick={() => { setActiveTab('home'); }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-[4px] transition-all font-semibold cursor-pointer text-left ${
                activeTab === 'home'
                  ? 'bg-clean-bg text-clean-ink border border-clean-line'
                  : 'text-clean-muted hover:bg-clean-bg/40 hover:text-clean-ink'
              }`}
            >
              <Database className="w-4 h-4 text-clean-accent" />
              Core Architecture
            </button>

            <span className="text-[10px] font-bold text-clean-muted block px-3 py-2 uppercase tracking-wider pt-4 font-mono">ANALYTICS PIPELINE</span>
            <button
              onClick={() => { setActiveTab('eda'); }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-[4px] transition-all font-semibold cursor-pointer text-left ${
                activeTab === 'eda'
                  ? 'bg-clean-bg text-clean-ink border border-clean-line'
                  : 'text-clean-muted hover:bg-clean-bg/40 hover:text-clean-ink'
              }`}
            >
              <BarChart3 className="w-4 h-4 text-clean-accent" />
              Exploratory Data (EDA)
            </button>

            <button
              onClick={() => { setActiveTab('model'); }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-[4px] transition-all font-semibold cursor-pointer text-left ${
                activeTab === 'model'
                  ? 'bg-clean-bg text-clean-ink border border-clean-line'
                  : 'text-clean-muted hover:bg-clean-bg/40 hover:text-clean-ink'
              }`}
            >
              <BrainCircuit className="w-4 h-4 text-clean-accent" />
              Model Benchmarks
            </button>

            <button
              onClick={() => { setActiveTab('shap'); }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-[4px] transition-all font-semibold cursor-pointer text-left ${
                activeTab === 'shap'
                  ? 'bg-clean-bg text-clean-ink border border-clean-line'
                  : 'text-clean-muted hover:bg-clean-bg/40 hover:text-clean-ink'
              }`}
            >
              <ShieldCheck className="w-4 h-4 text-clean-accent" />
              SHAP Explainability (XAI)
            </button>

            <button
              onClick={() => { setActiveTab('forecast'); }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-[4px] transition-all font-semibold cursor-pointer text-left ${
                activeTab === 'forecast'
                  ? 'bg-clean-bg text-clean-ink border border-clean-line'
                  : 'text-clean-muted hover:bg-clean-bg/40 hover:text-clean-ink'
              }`}
            >
              <CalendarRange className="w-4 h-4 text-clean-accent" />
              Store Forecasting
            </button>

            <button
              onClick={() => { setActiveTab('insights'); }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-[4px] transition-all font-semibold cursor-pointer text-left ${
                activeTab === 'insights'
                  ? 'bg-clean-bg text-clean-ink border border-clean-line'
                  : 'text-clean-muted hover:bg-clean-bg/40 hover:text-clean-ink'
              }`}
            >
              <FileText className="w-4 h-4 text-clean-accent" />
              AI Strategic Analyst
            </button>
          </nav>
        </div>

        {/* Footer Portfolio Section */}
        <div id="footer-user-block" className="p-4 border-t border-clean-line text-[10px] space-y-1 bg-clean-bg/60 font-mono text-clean-muted">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-sm bg-clean-ink flex items-center justify-center font-bold text-[9px] text-white font-mono">
              DS
            </div>
            <div>
              <span className="text-clean-ink font-bold block tracking-tight">Active DS Counselor</span>
              <span className="text-[9px] text-clean-muted block truncate max-w-[170px]">vishwavanitha791@gmail.com</span>
            </div>
          </div>
          <div className="text-[9px] text-clean-muted pt-1 border-t border-clean-line/50 mt-1">
            UTC: 2026-06-20 | Node.js Environment
          </div>
        </div>
      </aside>

      {/* Main Content Pane */}
      <main className="flex-1 min-w-0 flex flex-col h-screen overflow-y-auto">
        
        {/* Top Header */}
        <header id="top-bar-branding" className="h-16 border-b border-clean-line bg-white/90 backdrop-blur-md px-6 flex items-center justify-between shrink-0 sticky top-0 z-30">
          <div className="flex items-center gap-2 text-xs text-clean-muted">
            <span className="font-serif italic font-semibold text-sm text-clean-ink">Rossmann</span>
            <span className="text-clean-line">/</span>
            <span className="text-clean-muted font-mono uppercase bg-clean-bg/50 px-2 py-0.5 rounded-xs border border-clean-line">{activeTab}</span>
          </div>

          <div className="flex items-center gap-3">
            {trainedModels ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 font-mono border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block animate-pulse" />
                SYSTEM READY
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-clean-bg text-clean-muted font-mono border border-clean-line">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 inline-block animate-pulse" />
                TRAINING MODELS...
              </span>
            )}
          </div>
        </header>

        {/* Outer Content Wrap */}
        <div className="flex-1 p-6 max-w-7xl w-full mx-auto space-y-6">
          {activeTab === 'home' && (
            <HomeView 
              onStartPipeline={handleStartPipeline} 
              isTrained={trainedModels !== null}
              storeCount={STORES_METADATA.length}
              recordCount={cleanedData.length}
            />
          )}

          {activeTab === 'eda' && (
            <EdaView 
              data={cleanedData} 
              stores={STORES_METADATA} 
            />
          )}

          {activeTab === 'model' && (
            <ModelView 
              trainData={train} 
              testData={test} 
              onModelTrained={setTrainedModels}
              trainedModels={trainedModels}
            />
          )}

          {activeTab === 'shap' && (
            <ShapView 
              testData={test} 
              trainedModels={trainedModels} 
            />
          )}

          {activeTab === 'forecast' && (
            <ForecastView 
              trainedModels={trainedModels} 
              onUpdateForecastSummary={setForecastSummary}
            />
          )}

          {activeTab === 'insights' && (
            <BusinessInsightsView 
              data={cleanedData}
              testData={test}
              trainedModels={trainedModels}
              forecastSummary={forecastSummary}
            />
          )}
        </div>

      </main>

    </div>
  );
}
