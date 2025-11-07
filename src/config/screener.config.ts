/**
 * Configuration interface for the BTST screener
 */
export interface ScreenerConfig {
  liquidity: {
    minVolume: number;
    allowedLists: string[];
  };
  
  delivery: {
    minPercentage: number;
    maxPercentage: number;
  };
  
  technical: {
    rsi: {
      period: number;
      minValue: number;
      maxValue: number;
    };
    ema: {
      shortPeriod: number;
      longPeriod: number;
      minSlope: number;
    };
    breakout: {
      resistancePeriod: number;
      volumeMultiplier: number;
    };
    vwap: {
      supportThreshold: number;
      startTime: string;
      endTime: string;
    };
  };
  
  risk: {
    stopLossPercent: number;
    targetPercent: number;
  };
  
  sentiment: {
    niftyDeclineThreshold: number;
    fiiSellingThreshold: number;
  };
  
  retry: {
    maxAttempts: number;
    delayMs: number;
  };
  
  timing: {
    validEntryStart: string;
    validEntryEnd: string;
    exitWindowStart: string;
    exitWindowEnd: string;
  };
}

/**
 * Default configuration values for the BTST screener
 */
export const DEFAULT_CONFIG: ScreenerConfig = {
  liquidity: {
    minVolume: 100000,
    allowedLists: ['NIFTY50', 'FO']
  },
  
  delivery: {
    minPercentage: 20,
    maxPercentage: 60
  },
  
  technical: {
    rsi: {
      period: 14,
      minValue: 60,
      maxValue: 80
    },
    ema: {
      shortPeriod: 20,
      longPeriod: 50,
      minSlope: 0.1
    },
    breakout: {
      resistancePeriod: 20,
      volumeMultiplier: 1.5
    },
    vwap: {
      supportThreshold: 80,
      startTime: '13:30',
      endTime: '15:00'
    }
  },
  
  risk: {
    stopLossPercent: 2,
    targetPercent: 1.5
  },
  
  sentiment: {
    niftyDeclineThreshold: -1,
    fiiSellingThreshold: 1000
  },
  
  retry: {
    maxAttempts: 3,
    delayMs: 2000
  },
  
  timing: {
    validEntryStart: '13:30',
    validEntryEnd: '15:00',
    exitWindowStart: '09:20',
    exitWindowEnd: '09:45'
  }
};
