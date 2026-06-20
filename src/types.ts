export interface StoreInfo {
  Store: number;
  StoreType: 'a' | 'b' | 'c' | 'd';
  Assortment: 'a' | 'b' | 'c';
  CompetitionDistance: number; // in meters
  CompetitionOpenSinceMonth: number;
  CompetitionOpenSinceYear: number;
  Promo2: number; // 0 or 1
  Promo2SinceWeek: number;
  Promo2SinceYear: number;
}

export interface SalesRecord {
  Store: number;
  DayOfWeek: number; // 1-7
  Date: string; // YYYY-MM-DD
  Sales: number;
  Customers: number;
  Open: number; // 0 or 1
  Promo: number; // 0 or 1
  StateHoliday: '0' | 'a' | 'b' | 'c';
  SchoolHoliday: number; // 0 or 1
}

// Full parsed dataset feature row used for machine learning
export interface FeatureRow {
  Store: number;
  DayOfWeek: number;
  Sales: number;
  Customers: number;
  Open: number;
  Promo: number;
  SchoolHoliday: number;
  StateHoliday_a: number;
  StateHoliday_b: number;
  StateHoliday_c: number;
  StoreType_a: number;
  StoreType_b: number;
  StoreType_c: number;
  StoreType_d: number;
  Assortment_a: number;
  Assortment_b: number;
  Assortment_c: number;
  CompetitionDistance: number;
  Promo2: number;
  
  // Engineered Features
  Year: number;
  Month: number;
  Day: number;
  Week: number;
  Quarter: number;
  IsWeekend: number;
  CompetitionAgeMonths: number;
  PromoDurationMonths: number;
  
  // Date string for rendering and filtering
  DateStr: string;
}

// Metadata for ML Model
export interface MLModelMetrics {
  modelName: string;
  mae: number;
  rmse: number;
  rmspe: number; // Root Mean Squared Percentage Error
  r2: number;
}

export interface ModelTuningParams {
  maxDepth: number;
  nEstimators: number;
  learningRate: number;
}

// SHAP item for force / waterfall charts
export interface LocalShapExplanation {
  featureName: string;
  featureValue: string | number;
  shapValue: number;
  impactDirection: 'increase' | 'decrease' | 'neutral';
}

export interface SalesPredictionResult {
  predictedSales: number;
  baseValue: number;
  shapExplanations: LocalShapExplanation[];
}

// User-selected forecasting criteria
export interface ForecastQuery {
  storeId: number;
  startDate: string;
  endDate: string;
  overridePromo: boolean;
  promoValue: boolean;
}
