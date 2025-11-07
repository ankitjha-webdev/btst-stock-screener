import { NseIndia } from 'stock-nse-india';
import { StockData, PriceBar, IntradayBar } from '../types/stock.types';
import { MarketIndices, FIIDIIData } from '../types/market.types';
import { DataFetchError, ValidationError } from '../errors/screener.errors';
import { logger } from '../utils/logger';

/**
 * Retry configuration for NSE data fetching
 */
export interface RetryConfig {
  maxAttempts: number;
  delayMs: number;
  timeoutMs: number;
}

/**
 * Service for fetching stock data from NSE using stock-nse-india package
 */
export class NSEDataService {
  private nse: NseIndia;
  private retryConfig: RetryConfig;

  constructor(retryConfig?: Partial<RetryConfig>) {
    this.nse = new NseIndia();
    this.retryConfig = {
      maxAttempts: retryConfig?.maxAttempts || 3,
      delayMs: retryConfig?.delayMs || 2000,
      timeoutMs: retryConfig?.timeoutMs || 5000
    };
  }

  /**
   * Fetch comprehensive stock data including price, volume, and delivery data
   * @param symbol Stock symbol (e.g., 'RELIANCE', 'TCS')
   * @returns Complete stock data
   */
  async fetchStockData(symbol: string): Promise<StockData> {
    try {
      logger.debug(`Fetching stock data for ${symbol}`);
      
      // Fetch equity details with retry logic
      const equityDetails = await this.retryFetch(async () => {
        return await this.nse.getEquityDetails(symbol);
      });

      // Fetch historical data for technical analysis
      const historicalData = await this.retryFetch(async () => {
        return await this.nse.getEquityHistoricalData(symbol);
      });

      // Fetch intraday data
      const intradayData = await this.retryFetch(async () => {
        return await this.nse.getEquityIntradayData(symbol);
      });

      // Validate and normalize the data
      const stockData = this.normalizeStockData(symbol, equityDetails, historicalData, intradayData);
      logger.debug(`Successfully fetched data for ${symbol}`, {
        currentPrice: stockData.currentPrice,
        volume: stockData.volume,
        deliveryPercentage: stockData.deliveryPercentage
      });
      
      return stockData;
    } catch (error) {
      logger.error(`Failed to fetch stock data for ${symbol}`, error);
      throw new DataFetchError(symbol, error as Error);
    }
  }

  /**
   * Fetch list of Nifty 50 stock symbols
   * @returns Array of stock symbols
   */
  async fetchNifty50Symbols(): Promise<string[]> {
    try {
      logger.debug('Fetching Nifty 50 symbols');
      
      const nifty50Data = await this.retryFetch(async () => {
        return await this.nse.getEquityStockIndices('NIFTY 50');
      });

      // Extract symbols from the response
      if (Array.isArray(nifty50Data?.data)) {
        const symbols = nifty50Data.data.map((stock: any) => stock.symbol).filter(Boolean);
        logger.debug(`Fetched ${symbols.length} Nifty 50 symbols`);
        return symbols;
      }

      logger.warn('No Nifty 50 symbols found in response');
      return [];
    } catch (error) {
      logger.error('Failed to fetch Nifty 50 symbols', error);
      return [];
    }
  }

  /**
   * Fetch list of F&O (Futures & Options) stock symbols
   * @returns Array of stock symbols
   */
  async fetchFOSymbols(): Promise<string[]> {
    try {
      logger.debug('Fetching F&O symbols');
      
      const foData = await this.retryFetch(async () => {
        return await this.nse.getAllStockSymbols();
      });

      // Filter for F&O stocks
      if (Array.isArray(foData)) {
        const symbols = foData
          .filter((stock: any) => stock.isFNOSec === true)
          .map((stock: any) => stock.symbol)
          .filter(Boolean);
        logger.debug(`Fetched ${symbols.length} F&O symbols`);
        return symbols;
      }

      logger.warn('No F&O symbols found in response');
      return [];
    } catch (error) {
      logger.error('Failed to fetch F&O symbols', error);
      return [];
    }
  }

  /**
   * Fetch market indices data, primarily Nifty 50
   * @returns Market indices information
   */
  async fetchMarketIndices(): Promise<MarketIndices> {
    try {
      logger.debug('Fetching market indices');
      
      const indexData = await this.retryFetch(async () => {
        return await this.nse.getEquityStockIndices('NIFTY 50');
      });

      // Extract Nifty 50 index data
      const niftyData = indexData?.metadata || indexData;
      
      const indices = {
        nifty50: {
          current: parseFloat(String(niftyData?.last || 0)),
          change: parseFloat(String(niftyData?.change || 0)),
          changePercent: parseFloat(String(niftyData?.percChange || 0))
        }
      };
      
      logger.debug('Fetched market indices', indices);
      return indices;
    } catch (error) {
      logger.error('Failed to fetch market indices', error);
      // Return default values on error
      return {
        nifty50: {
          current: 0,
          change: 0,
          changePercent: 0
        }
      };
    }
  }

  /**
   * Fetch FII/DII (Foreign and Domestic Institutional Investors) data
   * @returns Institutional activity data
   */
  async fetchFIIDIIData(): Promise<FIIDIIData> {
    try {
      // Note: stock-nse-india package may not have direct FII/DII method
      // This is a placeholder implementation that returns mock data
      // In production, you would need to fetch this from NSE website or another source
      logger.warn('FII/DII data fetching not fully implemented - returning default values');
      
      return {
        date: new Date(),
        fiiNetBuying: 0,
        diiNetBuying: 0
      };
    } catch (error) {
      logger.error('Failed to fetch FII/DII data', error);
      // Return default values on error
      return {
        date: new Date(),
        fiiNetBuying: 0,
        diiNetBuying: 0
      };
    }
  }

  /**
   * Retry a fetch operation with exponential backoff
   * @param fn Function to retry
   * @returns Result of the function
   */
  private async retryFetch<T>(fn: () => Promise<T>): Promise<T> {
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= this.retryConfig.maxAttempts; attempt++) {
      try {
        // Create a timeout promise
        const timeoutPromise = new Promise<never>((_, reject) => {
          setTimeout(() => {
            reject(new Error(`Timeout after ${this.retryConfig.timeoutMs}ms`));
          }, this.retryConfig.timeoutMs);
        });

        // Race between the fetch and timeout
        const result = await Promise.race([fn(), timeoutPromise]);
        return result;
      } catch (error) {
        lastError = error as Error;
        logger.debug(`Attempt ${attempt}/${this.retryConfig.maxAttempts} failed`, error);

        // If this is not the last attempt, wait before retrying
        if (attempt < this.retryConfig.maxAttempts) {
          // Exponential backoff: delayMs * 2^(attempt-1)
          const delay = this.retryConfig.delayMs * Math.pow(2, attempt - 1);
          logger.debug(`Retrying in ${delay}ms...`);
          await this.sleep(delay);
        }
      }
    }

    // All attempts failed
    logger.error('All retry attempts failed', lastError);
    throw lastError || new Error('All retry attempts failed');
  }

  /**
   * Sleep for a specified duration
   * @param ms Milliseconds to sleep
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Normalize and validate stock data from NSE API response
   * @param symbol Stock symbol
   * @param equityDetails Current equity details
   * @param historicalData Historical price data
   * @param intradayData Intraday price data
   * @returns Normalized StockData object
   */
  private normalizeStockData(
    symbol: string,
    equityDetails: any,
    historicalData: any,
    intradayData: any
  ): StockData {
    // Extract current price data
    const priceInfo = equityDetails?.priceInfo || equityDetails;
    const currentPrice = parseFloat(priceInfo?.lastPrice || priceInfo?.ltp || 0);
    
    if (currentPrice === 0) {
      throw new ValidationError(symbol, 'currentPrice');
    }

    // Extract delivery data
    const securityWiseDP = equityDetails?.securityWiseDP || {};
    const deliveryPercentage = parseFloat(
      securityWiseDP?.deliveryToTradedQuantity || 
      securityWiseDP?.deliveryPercentage || 
      0
    );

    // Normalize historical prices
    const historicalPrices: PriceBar[] = [];
    if (Array.isArray(historicalData?.data)) {
      for (const bar of historicalData.data) {
        historicalPrices.push({
          date: new Date(bar.date || bar.CH_TIMESTAMP),
          open: parseFloat(bar.open || bar.CH_OPENING_PRICE || 0),
          high: parseFloat(bar.high || bar.CH_TRADE_HIGH_PRICE || 0),
          low: parseFloat(bar.low || bar.CH_TRADE_LOW_PRICE || 0),
          close: parseFloat(bar.close || bar.CH_CLOSING_PRICE || 0),
          volume: parseFloat(bar.volume || bar.CH_TOT_TRADED_QTY || 0)
        });
      }
    }

    // Normalize intraday prices
    const intradayPrices: IntradayBar[] = [];
    if (Array.isArray(intradayData?.grapthData) || Array.isArray(intradayData?.data)) {
      const dataArray = intradayData.grapthData || intradayData.data || [];
      for (const bar of dataArray) {
        intradayPrices.push({
          timestamp: new Date(bar.timestamp || bar.time),
          price: parseFloat(bar.value || bar.price || bar.ltp || 0),
          volume: parseFloat(bar.volume || 0)
        });
      }
    }

    return {
      symbol,
      currentPrice,
      open: parseFloat(priceInfo?.open || 0),
      high: parseFloat(priceInfo?.intraDayHighLow?.max || priceInfo?.high || 0),
      low: parseFloat(priceInfo?.intraDayHighLow?.min || priceInfo?.low || 0),
      close: parseFloat(priceInfo?.close || priceInfo?.previousClose || 0),
      volume: parseFloat(priceInfo?.totalTradedVolume || 0),
      deliveryPercentage,
      timestamp: new Date(),
      historicalPrices,
      intradayPrices
    };
  }
}
