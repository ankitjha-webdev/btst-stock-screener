# BTST Stock Screener - Design Document

## Overview

The BTST Stock Screener is a Node.js-based command-line application that analyzes stocks from the Indian NSE market to identify Buy Today, Sell Tomorrow trading opportunities. The system uses the `stock-nse-india` npm package to fetch real-time market data and applies multiple technical analysis filters to generate actionable trading signals with detailed reasoning.

The application follows a pipeline architecture where stocks flow through multiple analysis stages, with each stage applying specific criteria and attaching reasoning to qualifying stocks.

## Architecture

### High-Level Architecture

```
┌─────────────────┐
│   CLI Interface │
└────────┬────────┘
         │
         ▼
┌─────────────────────────────────────┐
│     BTST Screener Orchestrator      │
│  (Coordinates the screening flow)   │
└────────┬────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────┐
│      NSE Data Service               │
│  (Fetches stock data via package)   │
└────────┬────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────┐
│     Stock Filter Pipeline           │
│  ┌─────────────────────────────┐   │
│  │ 1. Liquidity Filter         │   │
│  │ 2. Delivery % Filter        │   │
│  │ 3. Technical Analyzer       │   │
│  │    - Breakout Detection     │   │
│  │    - Candlestick Patterns   │   │
│  │    - RSI Calculator         │   │
│  │    - EMA Analyzer           │   │
│  │    - VWAP Analyzer          │   │
│  │ 4. Market Sentiment Monitor │   │
│  └─────────────────────────────┘   │
└────────┬────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────┐
│     Signal Generator                │
│  (Creates BTST recommendations)     │
└────────┬────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────┐
│     Output Formatter                │
│  (Console table / JSON export)      │
└─────────────────────────────────────┘
```

### Technology Stack

- **Runtime**: Node.js (v18+)
- **Language**: TypeScript
- **Data Source**: stock-nse-india npm package
- **CLI Framework**: Commander.js
- **Output Formatting**: cli-table3
- **Technical Indicators**: Custom implementations + ta-lib (optional)
- **Date/Time**: date-fns for IST timezone handling

## Components and Interfaces

### 1. CLI Interface (`src/cli/index.ts`)

**Responsibility**: Entry point for the application, handles command-line arguments and user interaction.

**Interface**:
```typescript
interface CLIOptions {
  export?: string;        // Optional JSON export file path
  verbose?: boolean;      // Enable detailed logging
  symbols?: string[];     // Optional: specific symbols to scan
}

class BTSTCli {
  async run(options: CLIOptions): Promise<void>;
  private displayResults(signals: BTSTSignal[], warnings: string[]): void;
  private exportToJSON(signals: BTSTSignal[], filepath: string): void;
}
```

### 2. BTST Screener Orchestrator (`src/core/screener.ts`)

**Responsibility**: Coordinates the entire screening process, manages the pipeline flow.

**Interface**:
```typescript
interface ScreenerResult {
  signals: BTSTSignal[];
  warnings: string[];
  stats: ScreenerStats;
}

interface ScreenerStats {
  totalScanned: number;
  signalsGenerated: number;
  errors: number;
  executionTime: number;
}

class BTSTScreener {
  constructor(
    private dataService: NSEDataService,
    private filters: StockFilter[],
    private sentimentMonitor: MarketSentimentMonitor
  );
  
  async scan(): Promise<ScreenerResult>;
  private async processStock(symbol: string): Promise<BTSTSignal | null>;
}
```

### 3. NSE Data Service (`src/services/nse-data.service.ts`)

**Responsibility**: Fetches and normalizes stock data from NSE using stock-nse-india package.

**Interface**:
```typescript
interface StockData {
  symbol: string;
  currentPrice: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  deliveryPercentage: number;
  timestamp: Date;
  historicalPrices: PriceBar[];  // Last 50 days
  intradayPrices: IntradayBar[]; // Today's 5-min bars
}

interface PriceBar {
  date: Date;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

interface IntradayBar {
  timestamp: Date;
  price: number;
  volume: number;
}

class NSEDataService {
  constructor(private retryConfig: RetryConfig);
  
  async fetchStockData(symbol: string): Promise<StockData>;
  async fetchNifty50Symbols(): Promise<string[]>;
  async fetchFOSymbols(): Promise<string[]>;
  async fetchMarketIndices(): Promise<MarketIndices>;
  async fetchFIIDIIData(): Promise<FIIDIIData>;
  
  private async retryFetch<T>(fn: () => Promise<T>): Promise<T>;
}
```

### 4. Stock Filter Pipeline (`src/filters/`)

**Responsibility**: Each filter analyzes stocks and attaches reasons when criteria are met.

**Base Interface**:
```typescript
interface FilterResult {
  passed: boolean;
  reasons: string[];
  metadata?: Record<string, any>;
}

abstract class StockFilter {
  abstract name: string;
  abstract async analyze(stock: StockData): Promise<FilterResult>;
}
```

**Specific Filters**:

#### LiquidityFilter (`src/filters/liquidity.filter.ts`)
```typescript
class LiquidityFilter extends StockFilter {
  name = 'Liquidity';
  
  async analyze(stock: StockData): Promise<FilterResult> {
    // Check if stock is in Nifty 50 or F&O list
    // Check average volume > 100,000
  }
}
```

#### DeliveryPercentageFilter (`src/filters/delivery.filter.ts`)
```typescript
class DeliveryPercentageFilter extends StockFilter {
  name = 'Delivery Percentage';
  
  async analyze(stock: StockData): Promise<FilterResult> {
    // Check if delivery % is between 20-60%
  }
}
```

#### TechnicalAnalyzer (`src/filters/technical.analyzer.ts`)
```typescript
class TechnicalAnalyzer extends StockFilter {
  name = 'Technical Analysis';
  
  async analyze(stock: StockData): Promise<FilterResult> {
    const results: FilterResult = { passed: false, reasons: [] };
    
    // Run all technical checks
    this.checkBreakout(stock, results);
    this.checkCandlestickPatterns(stock, results);
    this.checkRSI(stock, results);
    this.checkEMA(stock, results);
    this.checkVWAP(stock, results);
    
    results.passed = results.reasons.length > 0;
    return results;
  }
  
  private checkBreakout(stock: StockData, results: FilterResult): void;
  private checkCandlestickPatterns(stock: StockData, results: FilterResult): void;
  private checkRSI(stock: StockData, results: FilterResult): void;
  private checkEMA(stock: StockData, results: FilterResult): void;
  private checkVWAP(stock: StockData, results: FilterResult): void;
}
```

### 5. Technical Indicators (`src/indicators/`)

**Responsibility**: Pure calculation functions for technical indicators.

```typescript
// src/indicators/rsi.ts
export function calculateRSI(prices: number[], period: number = 14): number;

// src/indicators/ema.ts
export function calculateEMA(prices: number[], period: number): number;
export function calculateEMASlope(ema: number[], lookback: number = 3): number;

// src/indicators/vwap.ts
export function calculateVWAP(bars: IntradayBar[]): number;
export function calculateVWAPSupport(bars: IntradayBar[], vwap: number, startTime: Date, endTime: Date): number;

// src/indicators/patterns.ts
export function detectMarubozu(bar: PriceBar): boolean;
export function detectBullishEngulfing(current: PriceBar, previous: PriceBar): boolean;

// src/indicators/breakout.ts
export function calculateResistance(prices: PriceBar[], period: number = 20): number;
export function detectBreakout(current: PriceBar, resistance: number, avgVolume: number): boolean;
```

### 6. Market Sentiment Monitor (`src/services/sentiment.service.ts`)

**Responsibility**: Monitors overall market conditions and generates warnings.

```typescript
interface MarketIndices {
  nifty50: {
    current: number;
    change: number;
    changePercent: number;
  };
}

interface FIIDIIData {
  date: Date;
  fiiNetBuying: number;  // in crores
  diiNetBuying: number;  // in crores
}

class MarketSentimentMonitor {
  async checkSentiment(): Promise<string[]> {
    const warnings: string[] = [];
    
    // Check Nifty movement
    // Check FII/DII activity
    
    return warnings;
  }
}
```

### 7. Signal Generator (`src/core/signal-generator.ts`)

**Responsibility**: Creates BTST recommendations with entry/exit prices.

```typescript
interface BTSTSignal {
  symbol: string;
  entryPrice: number;
  stopLoss: number;
  targetPrice: number;
  deliveryPercentage: number;
  reasons: string[];
  criteriaCount: number;
  timestamp: Date;
}

class SignalGenerator {
  generate(stock: StockData, filterResults: FilterResult[]): BTSTSignal {
    const reasons = filterResults.flatMap(r => r.reasons);
    
    return {
      symbol: stock.symbol,
      entryPrice: stock.currentPrice,
      stopLoss: stock.currentPrice * 0.98,  // 2% below
      targetPrice: stock.currentPrice * 1.015,  // 1.5% above
      deliveryPercentage: stock.deliveryPercentage,
      reasons: reasons,
      criteriaCount: reasons.length,
      timestamp: new Date()
    };
  }
  
  sortSignals(signals: BTSTSignal[]): BTSTSignal[] {
    // Sort by criteriaCount descending
    return signals.sort((a, b) => b.criteriaCount - a.criteriaCount);
  }
}
```

### 8. Output Formatter (`src/output/formatter.ts`)

**Responsibility**: Formats results for console display and JSON export.

```typescript
class OutputFormatter {
  formatTable(signals: BTSTSignal[]): string {
    // Use cli-table3 to create formatted table
  }
  
  formatWarnings(warnings: string[]): string {
    // Format warnings with color coding
  }
  
  formatStats(stats: ScreenerStats): string {
    // Display scan statistics
  }
  
  exportJSON(signals: BTSTSignal[], filepath: string): void {
    // Write to JSON file
  }
}
```

## Data Models

### Core Data Types

```typescript
// src/types/stock.types.ts
export interface StockData {
  symbol: string;
  currentPrice: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  deliveryPercentage: number;
  timestamp: Date;
  historicalPrices: PriceBar[];
  intradayPrices: IntradayBar[];
}

export interface PriceBar {
  date: Date;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface IntradayBar {
  timestamp: Date;
  price: number;
  volume: number;
}

// src/types/signal.types.ts
export interface BTSTSignal {
  symbol: string;
  entryPrice: number;
  stopLoss: number;
  targetPrice: number;
  deliveryPercentage: number;
  reasons: string[];
  criteriaCount: number;
  timestamp: Date;
}

// src/types/market.types.ts
export interface MarketIndices {
  nifty50: {
    current: number;
    change: number;
    changePercent: number;
  };
}

export interface FIIDIIData {
  date: Date;
  fiiNetBuying: number;
  diiNetBuying: number;
}
```

### Configuration

```typescript
// src/config/screener.config.ts
export interface ScreenerConfig {
  liquidity: {
    minVolume: number;  // 100,000
    allowedLists: string[];  // ['NIFTY50', 'FO']
  };
  
  delivery: {
    minPercentage: number;  // 20
    maxPercentage: number;  // 60
  };
  
  technical: {
    rsi: {
      period: number;  // 14
      minValue: number;  // 60
      maxValue: number;  // 80
    };
    ema: {
      shortPeriod: number;  // 20
      longPeriod: number;  // 50
      minSlope: number;  // 0.1%
    };
    breakout: {
      resistancePeriod: number;  // 20
      volumeMultiplier: number;  // 1.5
    };
    vwap: {
      supportThreshold: number;  // 80% of time
      startTime: string;  // '13:30'
      endTime: string;  // '15:00'
    };
  };
  
  risk: {
    stopLossPercent: number;  // 2
    targetPercent: number;  // 1.5
  };
  
  sentiment: {
    niftyDeclineThreshold: number;  // -1%
    fiiSellingThreshold: number;  // 1000 crores
  };
  
  retry: {
    maxAttempts: number;  // 3
    delayMs: number;  // 2000
  };
  
  timing: {
    validEntryStart: string;  // '13:30'
    validEntryEnd: string;  // '15:00'
    exitWindowStart: string;  // '09:20'
    exitWindowEnd: string;  // '09:45'
  };
}
```

## Error Handling

### Error Types

```typescript
// src/errors/screener.errors.ts
export class DataFetchError extends Error {
  constructor(public symbol: string, public cause: Error) {
    super(`Failed to fetch data for ${symbol}`);
  }
}

export class ValidationError extends Error {
  constructor(public symbol: string, public field: string) {
    super(`Invalid data for ${symbol}: ${field}`);
  }
}

export class InsufficientDataError extends Error {
  constructor(public failureRate: number) {
    super(`Insufficient data: ${failureRate}% of stocks failed`);
  }
}
```

### Error Handling Strategy

1. **Network Errors**: Retry up to 3 times with 2-second delays
2. **Invalid Data**: Skip stock, log error, continue processing
3. **Partial Failures**: Continue if < 50% failure rate
4. **Critical Failures**: Abort if ≥ 50% failure rate
5. **Logging**: All errors logged to console with timestamps

```typescript
// src/utils/error-handler.ts
export class ErrorHandler {
  private errors: Map<string, Error[]> = new Map();
  
  recordError(symbol: string, error: Error): void {
    if (!this.errors.has(symbol)) {
      this.errors.set(symbol, []);
    }
    this.errors.get(symbol)!.push(error);
  }
  
  getFailureRate(totalStocks: number): number {
    return (this.errors.size / totalStocks) * 100;
  }
  
  shouldAbort(totalStocks: number): boolean {
    return this.getFailureRate(totalStocks) >= 50;
  }
  
  getSummary(): string {
    // Format error summary for display
  }
}
```

## Testing Strategy

### Unit Tests

**Target Coverage**: 80%+

**Key Test Suites**:

1. **Technical Indicators** (`src/indicators/*.test.ts`)
   - Test RSI calculation with known datasets
   - Test EMA calculation and slope detection
   - Test VWAP calculation and support percentage
   - Test candlestick pattern detection
   - Test breakout detection logic

2. **Filters** (`src/filters/*.test.ts`)
   - Test liquidity filter with various volume scenarios
   - Test delivery percentage boundaries (19%, 20%, 60%, 61%)
   - Test technical analyzer with mock stock data
   - Test each technical check independently

3. **Signal Generator** (`src/core/signal-generator.test.ts`)
   - Test entry/stop-loss/target calculations
   - Test signal sorting by criteria count
   - Test reason aggregation

4. **Data Service** (`src/services/nse-data.service.test.ts`)
   - Mock stock-nse-india package
   - Test retry logic with simulated failures
   - Test data normalization

### Integration Tests

1. **End-to-End Pipeline** (`tests/integration/pipeline.test.ts`)
   - Test complete flow from data fetch to signal generation
   - Use mock NSE data service
   - Verify signals match expected criteria

2. **CLI Interface** (`tests/integration/cli.test.ts`)
   - Test command-line argument parsing
   - Test JSON export functionality
   - Test error display

### Test Data

Create mock datasets representing:
- Strong BTST candidates (multiple criteria met)
- Weak candidates (few criteria met)
- Edge cases (exactly at thresholds)
- Invalid data scenarios

```typescript
// tests/fixtures/mock-stocks.ts
export const STRONG_BTST_CANDIDATE: StockData = {
  symbol: 'RELIANCE',
  currentPrice: 2500,
  // ... breakout + RSI + EMA + VWAP all positive
};

export const WEAK_CANDIDATE: StockData = {
  symbol: 'WEAKSTOCK',
  // ... only meets liquidity criteria
};
```

## Performance Considerations

### Optimization Strategies

1. **Parallel Processing**: Fetch and analyze stocks concurrently
   ```typescript
   const results = await Promise.allSettled(
     symbols.map(symbol => this.processStock(symbol))
   );
   ```

2. **Caching**: Cache Nifty 50 and F&O lists (refresh daily)

3. **Rate Limiting**: Respect NSE API limits (if applicable)

4. **Lazy Loading**: Only fetch intraday data if stock passes initial filters

5. **Timeout Management**: Set 5-second timeout per stock fetch

### Expected Performance

- **Total Scan Time**: < 60 seconds for ~200 stocks
- **Per-Stock Processing**: < 300ms average
- **Memory Usage**: < 200MB

## Deployment and Configuration

### Installation

```bash
npm install -g btst-screener
```

### Configuration File

```json
// ~/.btst-screener/config.json
{
  "liquidity": {
    "minVolume": 100000
  },
  "technical": {
    "rsi": {
      "minValue": 60,
      "maxValue": 80
    }
  }
  // ... other configurable parameters
}
```

### Usage

```bash
# Run full scan
btst-screener scan

# Export to JSON
btst-screener scan --export results.json

# Scan specific symbols
btst-screener scan --symbols RELIANCE,TCS,INFY

# Verbose mode
btst-screener scan --verbose
```

## Future Enhancements

1. **Historical Backtesting**: Test strategy against historical data
2. **Web Dashboard**: Real-time monitoring interface
3. **Alerts**: Email/SMS notifications for new signals
4. **Machine Learning**: Pattern recognition for additional signals
5. **Portfolio Tracking**: Track BTST trade performance
6. **News Integration**: Factor in breaking news sentiment
7. **Options Analysis**: Suggest options strategies alongside BTST
