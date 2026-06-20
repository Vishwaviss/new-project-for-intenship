import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import { fileURLToPath } from 'url';

// Fix for ES module relative resolution globals
const resolvedFilename = typeof import.meta !== 'undefined' && import.meta.url
  ? fileURLToPath(import.meta.url)
  : (typeof __filename !== 'undefined' ? __filename : process.cwd());

const resolvedDirname = typeof import.meta !== 'undefined' && import.meta.url
  ? path.dirname(resolvedFilename)
  : (typeof __dirname !== 'undefined' ? __dirname : process.cwd());

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Route: AI Insights / Executive Report
  app.post('/api/ai/report', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        return res.json({
          error: 'Missing API Key',
          text: '### ⚠️ Gemini AI Assistant Key Missing\nTo get professional, real-time machine learning business advice, please add your **GEMINI_API_KEY** via the **Settings > Secrets** panel in AI Studio.'
        });
      }

      const { storeId, storeType, assortment, competitionDistance, trainMetrics, forecastSummary, globalFeatures } = req.body;

      const ai = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: { 'User-Agent': 'aistudio-build' }
        }
      });

      const prompt = `You are an expert director of retail strategy and lead retail data scientist.
We have trained a machine learning GBDT (simulating Rossmann XGBoost) to predict historical and future retail sales.
Here is the meta-information for the store of interest:
- **Store ID**: ${storeId}
- **Store Type**: ${storeType}
- **Assortment Class**: ${assortment}
- **Competition Distance**: ${competitionDistance} meters

**Trained XGBoost model metrics**:
- Test MAE: $${trainMetrics.mae}
- Test RMSE: $${trainMetrics.rmse}
- Test RMSPE (Percentage Error): ${trainMetrics.rmspe}%
- Test R² Score: ${trainMetrics.r2}

**Global Feature Importances of the model**:
${JSON.stringify(globalFeatures)}

**Forecast predictions summary**:
- Total Period Forecasted Sales: $${forecastSummary.totalSales}
- Daily Average Forecasted Sales: $${forecastSummary.avgSales}
- Number of Days Forecasted: ${forecastSummary.count}
- Projected Promotion Sales Boost Percentage: ${forecastSummary.promoBoost}%

Write an elegant, brief Executive Business Strategy Report (maximum 400 words) using clean markdown style headings that covers:
1. **Model Performance Validation**: Validate if a Test Error (RMSPE) of ${trainMetrics.rmspe}% is acceptable for retail and what that means.
2. **Key Operational Sales Levers**: Interpret the global feature importances and how promotions ('Promo') vs. competition impact Store ${storeId}. 
3. **Strategic Marketing/Inventory Recommendations**: Actionable tactical actions for the regional manager to maximize revenue given the specific forecast averages and the store properties.
Be highly analytical, objective, professional, and positive! Do not mention anything about "synthetic data" - assume this is store real data.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: prompt,
        config: {
          systemInstruction: 'You are an elite Retail Analytics Counselor. Always respond with clear, formatted markdown structure.'
        }
      });

      return res.json({ text: response.text });
    } catch (err: any) {
      console.error('Gemini Executive Report API Error:', err);
      return res.status(500).json({ error: err.message, text: '### Error running Gemini API.\nUnable to generate AI consulting reports right now. Check API server log.' });
    }
  });

  // API Route: AI Analyst Interactive Chat
  app.post('/api/ai/chat', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        return res.json({
          text: '⚠️ **Gemini API Key is missing.** Please configure your **GEMINI_API_KEY** under the **Settings > Secrets** panel in AI Studio to enable interactive sales diagnostics!'
        });
      }

      const { message, chatHistory, contextData } = req.body;

      const ai = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: { 'User-Agent': 'aistudio-build' }
        }
      });

      // Prepare context block
      const systemContext = `You are "SalesForce AI Analyst", a specialized retail data scientist assistant.
The user is exploring Rossmann Store Sales analytics and forecasting.
Currently active store context:
- Store ID: ${contextData.storeId}
- Store Type: ${contextData.storeType}
- Assortment: ${contextData.assortment}
- Competition Distance: ${contextData.competitionDistance}m
- Current Active XGBoost model Test RMSE: $${contextData.mae}
- Average daily forecasted sales: $${contextData.avgSales}
- Total forecasted interval sales: $${contextData.totalSales}
- Primary feature drivers identified: ${contextData.primaryFeatures}

Please help the user interpret SHAP values, feature parameters, sales drops, or promotional planning. Keep answers concise, helpful, and retail-focused. Max 180 words.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: message,
        config: {
          systemInstruction: systemContext
        }
      });

      return res.json({ text: response.text });
    } catch (err: any) {
      console.error('Gemini Analyst Chat API Error:', err);
      return res.status(500).json({ error: err.message, text: 'Something went wrong while chatting with Gemini.' });
    }
  });

  // Vite middleware for dev or Static asset mapping for prod
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Full-Stack Retail forecasting service active on port ${PORT}`);
  });
}

startServer();
