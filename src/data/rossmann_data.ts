import { StoreInfo, SalesRecord, FeatureRow } from '../types';

// Let's define the 10 representative Rossmann Retail Stores (StoreType & Assortment varieties)
export const STORES_METADATA: StoreInfo[] = [
  {
    Store: 1,
    StoreType: 'c',
    Assortment: 'a',
    CompetitionDistance: 1270,
    CompetitionOpenSinceMonth: 9,
    CompetitionOpenSinceYear: 2008,
    Promo2: 0,
    Promo2SinceWeek: 0,
    Promo2SinceYear: 0
  },
  {
    Store: 2,
    StoreType: 'a',
    Assortment: 'a',
    CompetitionDistance: 570,
    CompetitionOpenSinceMonth: 11,
    CompetitionOpenSinceYear: 2007,
    Promo2: 1,
    Promo2SinceWeek: 13,
    Promo2SinceYear: 2010
  },
  {
    Store: 3,
    StoreType: 'a',
    Assortment: 'a',
    CompetitionDistance: 14130,
    CompetitionOpenSinceMonth: 12,
    CompetitionOpenSinceYear: 2006,
    Promo2: 1,
    Promo2SinceWeek: 14,
    Promo2SinceYear: 2011
  },
  {
    Store: 4,
    StoreType: 'c',
    Assortment: 'c',
    CompetitionDistance: 620,
    CompetitionOpenSinceMonth: 9,
    CompetitionOpenSinceYear: 2009,
    Promo2: 0,
    Promo2SinceWeek: 0,
    Promo2SinceYear: 0
  },
  {
    Store: 5,
    StoreType: 'a',
    Assortment: 'a',
    CompetitionDistance: 29910,
    CompetitionOpenSinceMonth: 4,
    CompetitionOpenSinceYear: 2015,
    Promo2: 0,
    Promo2SinceWeek: 0,
    Promo2SinceYear: 0
  },
  {
    Store: 6,
    StoreType: 'a',
    Assortment: 'a',
    CompetitionDistance: 310,
    CompetitionOpenSinceMonth: 12,
    CompetitionOpenSinceYear: 2013,
    Promo2: 0,
    Promo2SinceWeek: 0,
    Promo2SinceYear: 0
  },
  {
    Store: 7,
    StoreType: 'a',
    Assortment: 'c',
    CompetitionDistance: 24000,
    CompetitionOpenSinceMonth: 4,
    CompetitionOpenSinceYear: 2013,
    Promo2: 0,
    Promo2SinceWeek: 0,
    Promo2SinceYear: 0
  },
  {
    Store: 8,
    StoreType: 'd',
    Assortment: 'a',
    CompetitionDistance: 7520,
    CompetitionOpenSinceMonth: 10,
    CompetitionOpenSinceYear: 2014,
    Promo2: 0,
    Promo2SinceWeek: 0,
    Promo2SinceYear: 0
  },
  {
    Store: 9,
    StoreType: 'a',
    Assortment: 'c',
    CompetitionDistance: 2030,
    CompetitionOpenSinceMonth: 8,
    CompetitionOpenSinceYear: 2000,
    Promo2: 0,
    Promo2SinceWeek: 0,
    Promo2SinceYear: 0
  },
  {
    // Specific StoreType b (Open on Sundays)
    Store: 10,
    StoreType: 'b',
    Assortment: 'b',
    CompetitionDistance: 850,
    CompetitionOpenSinceMonth: 3,
    CompetitionOpenSinceYear: 2011,
    Promo2: 1,
    Promo2SinceWeek: 40,
    Promo2SinceYear: 2012
  }
];

// Helper to check if a date is on a weekend
export function getDayOfWeekFromDate(dateStr: string): number {
  const d = new Date(dateStr);
  let dayOfWeek = d.getUTCDay(); // 0 is Sunday, 1 is Monday...
  if (dayOfWeek === 0) dayOfWeek = 7; // Convert to Rossmann style: 1 is Mon, 7 is Sun
  return dayOfWeek;
}

// Generate sales history from 2024-01-01 to 2025-10-31
export function generateRawSalesData(): SalesRecord[] {
  const dataset: SalesRecord[] = [];
  const stores = STORES_METADATA;
  
  // Date range
  const startDate = new Date('2024-01-01');
  const endDate = new Date('2025-10-31');
  
  const oneDayMs = 24 * 60 * 60 * 1000;
  let currentDate = new Date(startDate);
  
  while (currentDate <= endDate) {
    const year = currentDate.getUTCFullYear();
    const month = currentDate.getUTCMonth() + 1;
    const day = currentDate.getUTCDate();
    const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const dayOfWeek = getDayOfWeekFromDate(dateStr);
    
    // Check for State Holidays (e.g. Easter, Christmas, Summer Holidays, Thanksgiving)
    let stateHoliday: '0' | 'a' | 'b' | 'c' = '0';
    if ((month === 12 && day === 25) || (month === 12 && day === 26)) {
      stateHoliday = 'a'; // Christmas
    } else if (month === 1 && day === 1) {
      stateHoliday = 'b'; // New Year
    } else if (month === 5 && day === 1) {
      stateHoliday = 'c'; // Easter / May Day holiday
    } else if (month === 10 && day === 3) {
      stateHoliday = 'a'; // National Holiday
    }
    
    // Check for School Holiday (usually in summer Jul-Aug, winter late Dec)
    let schoolHoliday = 0;
    if ((month === 7 && day >= 15) || (month === 8 && day <= 15)) {
      schoolHoliday = 1;
    } else if (month === 12 && day >= 22 && day <= 31) {
      schoolHoliday = 1;
    } else if (month === 4 && day >= 10 && day <= 20) {
      schoolHoliday = 1;
    }

    // Determine Promotions (usually runs on alternating weekdays, Mon-Fri, not on weekends)
    // We'll simulate consecutive 2-weeks promo blocks
    const d = new Date(dateStr);
    const timeMs = d.getTime();
    const weekIndex = Math.floor(timeMs / (7 * oneDayMs));
    const isPromoWeek = weekIndex % 2 === 0;
    const isWeekday = dayOfWeek >= 1 && dayOfWeek <= 5;
    const promo = (isPromoWeek && isWeekday) ? 1 : 0;
    
    for (const store of stores) {
      // Determine if store is Open
      let open = 1;
      if (dayOfWeek === 7) {
        // Only StoreType 'b' is typically open on Sundays
        open = store.StoreType === 'b' ? 1 : 0;
      }
      
      // State Holiday usually means closed unless it's store type b or a specific exception
      if (stateHoliday !== '0') {
        open = store.StoreType === 'b' ? 1 : 0;
      }
      
      let sales = 0;
      let customers = 0;
      
      if (open === 1) {
        // Base Sales determined by StoreType and Assortment
        let baseSales = 0;
        switch (store.StoreType) {
          case 'a': baseSales = 5500; break;
          case 'b': baseSales = 9500; break; // High footprint
          case 'c': baseSales = 6000; break;
          case 'd': baseSales = 7200; break;
        }
        
        switch (store.Assortment) {
          case 'b': baseSales += 1000; break;
          case 'c': baseSales += 2000; break; // Extended assortment
        }
        
        // Dynamic factors with random noise for realism
        const multiplier = 0.85 + Math.sin((month / 12) * Math.PI * 2) * 0.15; // Yearly seasonality
        const dayOfWeekFactor = dayOfWeek === 5 ? 1.15 : (dayOfWeek === 6 ? 1.25 : (dayOfWeek === 7 ? 0.90 : 0.95)); // Friday, Saturday boost
        const promoFactor = promo === 1 ? 1.42 : 1.0; // Promo increases sales by 42%
        const competitionFactor = store.CompetitionDistance > 0 
          ? (store.CompetitionDistance < 1000 ? 0.92 : (store.CompetitionDistance > 10000 ? 1.05 : 1.0))
          : 1.0;
        
        const schoolHolidayFactor = schoolHoliday === 1 ? 1.08 : 1.0;
        const stateHolidayFactor = stateHoliday !== '0' ? 0.8 : 1.0;
        
        // Store idiosyncratic scaling (adds store unique performance profile)
        const storeIdMultiplier = 0.75 + (store.Store * 0.05); // store 10 is higher, store 1 is lower
        
        // Random standard error (~8%)
        const randomNoise = 1.0 + (Math.random() - 0.5) * 0.12;
        
        sales = Math.round(
          baseSales * 
          multiplier * 
          dayOfWeekFactor * 
          promoFactor * 
          competitionFactor * 
          schoolHolidayFactor * 
          stateHolidayFactor * 
          storeIdMultiplier * 
          randomNoise
        );
        
        // Customers are proportional to sales with some noise
        const salesPerCustomer = 8.5 + (store.Store % 3) * 1.5 + (Math.random() - 0.5) * 1.0;
        customers = Math.round(sales / salesPerCustomer);
      }
      
      dataset.push({
        Store: store.Store,
        DayOfWeek: dayOfWeek,
        Date: dateStr,
        Sales: sales,
        Customers: customers,
        Open: open,
        Promo: promo,
        StateHoliday: stateHoliday,
        SchoolHoliday: schoolHoliday
      });
    }
    
    currentDate = new Date(currentDate.getTime() + oneDayMs);
  }
  
  return dataset;
}

// Perform full preprocessing and feature engineering on raw data to make FeatureRow arrays
export function getEngineeredData(): FeatureRow[] {
  const rawRecords = generateRawSalesData();
  const storesMap = new Map<number, StoreInfo>(STORES_METADATA.map(s => [s.Store, s]));
  
  return rawRecords.map(rec => {
    const storeObj = storesMap.get(rec.Store)!;
    const date = new Date(rec.Date);
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth() + 1;
    const day = date.getUTCDate();
    
    // Quarter
    const quarter = Math.ceil(month / 3);
    
    // Day of weekend
    const isWeekend = (rec.DayOfWeek === 6 || rec.DayOfWeek === 7) ? 1 : 0;
    
    // Week index calculation
    const startOfYear = new Date(year, 0, 1);
    const diffMs = date.getTime() - startOfYear.getTime();
    const week = Math.ceil((diffMs / (24 * 60 * 60 * 1000) + startOfYear.getUTCDay() + 1) / 7);
    
    // Competition Age Months
    let CompetitionAgeMonths = 0;
    if (storeObj.CompetitionOpenSinceYear > 0) {
      const compOpenDate = new Date(storeObj.CompetitionOpenSinceYear, storeObj.CompetitionOpenSinceMonth - 1, 1);
      const diffMonths = (year - storeObj.CompetitionOpenSinceYear) * 12 + (month - storeObj.CompetitionOpenSinceMonth);
      CompetitionAgeMonths = Math.max(0, diffMonths);
    }
    
    // PromoDurationMonths (continuous promo2 active status duration)
    let PromoDurationMonths = 0;
    if (storeObj.Promo2 === 1 && storeObj.Promo2SinceYear > 0) {
      const promo2StartDate = new Date(storeObj.Promo2SinceYear, 0, 1);
      // Rough date of promo2 start
      const promo2StartMs = promo2StartDate.getTime() + (storeObj.Promo2SinceWeek * 7 * 24 * 60 * 60 * 1000);
      const currentDateMs = date.getTime();
      if (currentDateMs >= promo2StartMs) {
        const diffYears = year - storeObj.Promo2SinceYear;
        const currentWeekOfYear = week;
        const diffWeeks = (diffYears * 52) + (currentWeekOfYear - storeObj.Promo2SinceWeek);
        PromoDurationMonths = Math.max(0, Math.floor(diffWeeks / 4));
      }
    }
    
    return {
      Store: rec.Store,
      DayOfWeek: rec.DayOfWeek,
      Sales: rec.Sales,
      Customers: rec.Customers,
      Open: rec.Open,
      Promo: rec.Promo,
      SchoolHoliday: rec.SchoolHoliday,
      
      // One-Hot Encoded Categoricals
      StateHoliday_a: rec.StateHoliday === 'a' ? 1 : 0,
      StateHoliday_b: rec.StateHoliday === 'b' ? 1 : 0,
      StateHoliday_c: rec.StateHoliday === 'c' ? 1 : 0,
      
      StoreType_a: storeObj.StoreType === 'a' ? 1 : 0,
      StoreType_b: storeObj.StoreType === 'b' ? 1 : 0,
      StoreType_c: storeObj.StoreType === 'c' ? 1 : 0,
      StoreType_d: storeObj.StoreType === 'd' ? 1 : 0,
      
      Assortment_a: storeObj.Assortment === 'a' ? 1 : 0,
      Assortment_b: storeObj.Assortment === 'b' ? 1 : 0,
      Assortment_c: storeObj.Assortment === 'c' ? 1 : 0,
      
      CompetitionDistance: storeObj.CompetitionDistance,
      Promo2: storeObj.Promo2,
      
      // Engineered Numeric/Time series features
      Year: year,
      Month: month,
      Day: day,
      Week: week,
      Quarter: quarter,
      IsWeekend: isWeekend,
      CompetitionAgeMonths: CompetitionAgeMonths,
      PromoDurationMonths: PromoDurationMonths,
      
      DateStr: rec.Date
    };
  });
}

// Clean and Treat outliers, returns the list of checked and treated FeatureRows
export function getCleanedData(data: FeatureRow[]): FeatureRow[] {
  // 1. Missing Value Handler: In our dataset, the generator ensures perfect values, but as part of Phase 2 Cleaning,
  // we add concrete consistency checks: if CompetitionDistance is empty, fill with median. If Sales is negative, cap at 0.
  // 2. Outlier detection using IQR: If Sales are 3 standard deviations above, cap them to standard outlier limits so they don't skew our linear regressions.
  
  if (data.length === 0) return [];
  
  // Find Median CompetitionDistance
  const validDistances = data.map(d => d.CompetitionDistance).filter(v => v > 0);
  validDistances.sort((a, b) => a - b);
  const medianDistance = validDistances[Math.floor(validDistances.length / 2)] || 1000;
  
  // Calculate Mean and SD of non-zero sales
  const activeSales = data.filter(d => d.Open === 1).map(d => d.Sales);
  const meanSales = activeSales.reduce((s, v) => s + v, 0) / activeSales.length;
  const variance = activeSales.reduce((s, v) => s + Math.pow(v - meanSales, 2), 0) / activeSales.length;
  const stdSales = Math.sqrt(variance);
  const upperLimit = meanSales + 3 * stdSales; // 3-Sigma threshold
  
  return data.map(row => {
    let sales = row.Sales;
    let customers = row.Customers;
    let compDistance = row.CompetitionDistance;
    
    // Outlier treatment: Cap outstanding abnormally high promotional days to Upper limit
    if (sales > upperLimit && row.Open === 1) {
      sales = Math.round(upperLimit);
      customers = Math.round(upperLimit / 10);
    }
    
    // Handling negative or corrupt entries
    if (sales < 0) sales = 0;
    if (customers < 0) customers = 0;
    if (compDistance <= 0 || isNaN(compDistance)) {
      compDistance = medianDistance;
    }
    
    return {
      ...row,
      Sales: sales,
      Customers: customers,
      CompetitionDistance: compDistance
    };
  });
}

// Split data on the basis of Date (2024 to mid-2025: train, rest: test)
export function getTrainTestSplit(data: FeatureRow[]): { train: FeatureRow[], test: FeatureRow[] } {
  const trainLimitDate = '2025-06-01'; // Split date
  
  const train: FeatureRow[] = [];
  const test: FeatureRow[] = [];
  
  for (const row of data) {
    if (row.DateStr < trainLimitDate) {
      train.push(row);
    } else {
      test.push(row);
    }
  }
  
  return { train, test };
}
