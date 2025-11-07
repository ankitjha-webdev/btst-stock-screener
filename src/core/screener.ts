import { NSEDataService } from '../services/nse-data.service';
import { MarketSentimentMonitor } from '../services/sentiment.service';
import { SignalGenerator } from './signal-generator';
import { StockFilter } from '../filters/base.filter';
import { BTSTSignal } from '../types/signal.types';
import { ErrorHandler } from '../utils/error-handler';
import { InsufficientDataError } from '../errors/screener.errors';
import { ScreenerConfig } from '../config/screener.config';
import { logger } from '../utils/logger';

/**
 * Statistics about the screening process
 */
export interface ScreenerStats {
  totalScanned: number;
  signalsGenerated: number;
  errors: number;
  executionTime: number;
}

/**
 * Result of a complete screening run
 */
export interface ScreenerResult {
  signals: BTSTSignal[];
  warnings: string[];
  stats: ScreenerStats;
}

/**
 * Main orchestrator for the BTST stock screening process
 * Coordinates data fetching, filtering, and signal generation
 */
export class BTSTScreener {
  private errorHandler: ErrorHandler;
  private signalGenerator: SignalGenerator;

  constructor(
    private dataService: NSEDataService,
    private filters: StockFilter[],
    private sentimentMonitor: MarketSentimentMonitor,
    config: ScreenerConfig
  ) {
    this.errorHandler = new ErrorHandler();
    this.signalGenerator = new SignalGenerator(config);
  }

  /**
   * Run the complete BTST screening process
   * @returns ScreenerResult with signals, warnings, and statistics
   */
  async scan(): Promise<ScreenerResult> {
    const startTime = Date.now();
    this.errorHandler.clear();

    logger.debug('Starting scan process');

    // Check market sentiment first
    logger.debug('Checking market sentiment');
    const warnings = await this.sentimentMonitor.checkSentiment();
    
    if (warnings.length > 0) {
      logger.warn(`Market sentiment warnings: ${warnings.join(', ')}`);
    }

    // Fetch stock symbols from Nifty 50 and F&O lists
    logger.debug('Fetching stock symbols');
    const [nifty50Symbols, foSymbols] = await Promise.all([
      this.dataService.fetchNifty50Symbols(),
      this.dataService.fetchFOSymbols()
    ]);

    // Combine and deduplicate symbols
    const allSymbols = Array.from(new Set([...nifty50Symbols, ...foSymbols]));
    
    if (allSymbols.length === 0) {
      logger.error('No symbols found to scan');
      throw new Error('No symbols found to scan');
    }

    logger.info(`Scanning ${allSymbols.length} stocks`);

    // Process stocks in parallel using Promise.allSettled
    const results = await Promise.allSettled(
      allSymbols.map(symbol => this.processStock(symbol))
    );

    // Extract successful signals
    const signals: BTSTSignal[] = [];
    for (const result of results) {
      if (result.status === 'fulfilled' && result.value !== null) {
        signals.push(result.value);
      }
    }

    // Check if we should abort due to high failure rate
    if (this.errorHandler.shouldAbort(allSymbols.length)) {
      const failureRate = this.errorHandler.getFailureRate(allSymbols.length);
      logger.error(`Aborting scan due to high failure rate: ${failureRate.toFixed(1)}%`);
      throw new InsufficientDataError(failureRate);
    }

    // Sort signals by criteria count
    const sortedSignals = this.signalGenerator.sortSignals(signals);

    // Calculate execution time
    const executionTime = Date.now() - startTime;

    // Build statistics
    const stats: ScreenerStats = {
      totalScanned: allSymbols.length,
      signalsGenerated: sortedSignals.length,
      errors: this.errorHandler.getErrorCount(),
      executionTime
    };

    logger.info(`Scan completed: ${sortedSignals.length} signals generated from ${allSymbols.length} stocks`);
    logger.debug('Scan statistics', stats);

    return {
      signals: sortedSignals,
      warnings,
      stats
    };
  }

  /**
   * Process a single stock through the filter pipeline
   * @param symbol Stock symbol to process
   * @returns BTSTSignal if stock passes filters, null otherwise
   */
  private async processStock(symbol: string): Promise<BTSTSignal | null> {
    try {
      logger.debug(`Processing stock: ${symbol}`);
      
      // Fetch stock data
      const stockData = await this.dataService.fetchStockData(symbol);

      // Run filters sequentially
      const filterResults = [];
      
      for (const filter of this.filters) {
        const result = await filter.analyze(stockData);
        filterResults.push(result);
        
        logger.debug(`Filter ${filter.name} result for ${symbol}`, {
          passed: result.passed,
          reasonsCount: result.reasons.length
        });
        
        // If a filter fails (and it's a hard filter), stop processing
        // For now, we collect all results and check if any technical criteria are met
      }

      // Check if any technical criteria are met
      const hasAnyReasons = filterResults.some(result => result.reasons.length > 0);
      
      if (hasAnyReasons) {
        // Generate signal
        const signal = this.signalGenerator.generate(stockData, filterResults);
        logger.debug(`Generated signal for ${symbol}`, {
          criteriaCount: signal.criteriaCount,
          entryPrice: signal.entryPrice
        });
        return signal;
      }

      logger.debug(`No signal generated for ${symbol} - no criteria met`);
      return null;
    } catch (error) {
      // Record error and continue processing other stocks
      logger.debug(`Error processing ${symbol}`, error);
      this.errorHandler.recordError(symbol, error as Error);
      return null;
    }
  }

  /**
   * Get the error handler for accessing error information
   * @returns ErrorHandler instance
   */
  getErrorHandler(): ErrorHandler {
    return this.errorHandler;
  }
}
