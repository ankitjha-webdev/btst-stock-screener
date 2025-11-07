import { StockFilter, FilterResult } from './base.filter';
import { StockData } from '../types/stock.types';
import { ScreenerConfig, DEFAULT_CONFIG } from '../config/screener.config';
import { analyzeBreakout } from '../indicators/breakout';
import { detectBullishPatterns } from '../indicators/patterns';
import { calculateRSI } from '../indicators/rsi';
import { calculateEMA, hasPositiveSlope } from '../indicators/ema';
import { calculateVWAP, calculateVWAPSupport } from '../indicators/vwap';

/**
 * Technical Analyzer Filter
 * Applies multiple technical analysis criteria to identify BTST opportunities
 */
export class TechnicalAnalyzer extends StockFilter {
  name = 'Technical Analysis';

  constructor(private config: ScreenerConfig = DEFAULT_CONFIG) {
    super();
  }

  /**
   * Analyze a stock using multiple technical indicators
   * @param stock - Stock data to analyze
   * @returns FilterResult with all technical reasons
   */
  async analyze(stock: StockData): Promise<FilterResult> {
    const result: FilterResult = {
      passed: false,
      reasons: [],
      metadata: {}
    };

    // Validate entry timing first
    if (!this.isValidEntryTime(stock.timestamp)) {
      return result; // Don't analyze if outside valid entry window
    }

    // Run all technical checks
    this.checkBreakout(stock, result);
    this.checkCandlestickPatterns(stock, result);
    this.checkRSI(stock, result);
    this.checkEMA(stock, result);
    this.checkVWAP(stock, result);

    // Pass if any technical criteria are met
    result.passed = result.reasons.length > 0;

    return result;
  }

  /**
   * Validate that the current time is within the valid entry window (1:30 PM - 3:00 PM IST)
   * @param timestamp - Current timestamp
   * @returns true if within valid entry window
   */
  private isValidEntryTime(timestamp: Date): boolean {
    const hours = timestamp.getHours();
    const minutes = timestamp.getMinutes();
    const timeInMinutes = hours * 60 + minutes;

    // Parse config times (format: "HH:MM")
    const [startHour, startMin] = this.config.timing.validEntryStart.split(':').map(Number);
    const [endHour, endMin] = this.config.timing.validEntryEnd.split(':').map(Number);

    const startTimeInMinutes = startHour * 60 + startMin;
    const endTimeInMinutes = endHour * 60 + endMin;

    return timeInMinutes >= startTimeInMinutes && timeInMinutes <= endTimeInMinutes;
  }

  /**
   * Check for breakout pattern with volume confirmation
   * @param stock - Stock data
   * @param result - FilterResult to append reasons to
   */
  private checkBreakout(stock: StockData, result: FilterResult): void {
    try {
      const { resistancePeriod, volumeMultiplier } = this.config.technical.breakout;

      // Need at least resistancePeriod + 1 bars for analysis
      if (stock.historicalPrices.length < resistancePeriod + 1) {
        return;
      }

      const breakoutAnalysis = analyzeBreakout(
        stock.historicalPrices,
        resistancePeriod,
        volumeMultiplier
      );

      if (breakoutAnalysis.hasBreakout) {
        result.reasons.push(
          `Breakout above resistance (${breakoutAnalysis.resistance.toFixed(2)}) with high volume (${breakoutAnalysis.volumeRatio.toFixed(2)}x average)`
        );
        result.metadata!.breakout = breakoutAnalysis;
      }
    } catch (error) {
      // Silently skip if insufficient data
    }
  }

  /**
   * Check for bullish candlestick patterns (Marubozu, Bullish Engulfing)
   * @param stock - Stock data
   * @param result - FilterResult to append reasons to
   */
  private checkCandlestickPatterns(stock: StockData, result: FilterResult): void {
    try {
      if (stock.historicalPrices.length < 2) {
        return;
      }

      const current = stock.historicalPrices[stock.historicalPrices.length - 1];
      const previous = stock.historicalPrices[stock.historicalPrices.length - 2];

      const patterns = detectBullishPatterns(current, previous);

      if (patterns.anyPattern) {
        if (patterns.hasMarubozu && patterns.closesInTop25) {
          result.reasons.push('Bullish Marubozu pattern detected (closes in top 25% of range)');
        }
        if (patterns.hasBullishEngulfing && patterns.closesInTop25) {
          result.reasons.push('Bullish Engulfing pattern detected (closes in top 25% of range)');
        }
        result.metadata!.patterns = patterns;
      }
    } catch (error) {
      // Silently skip if insufficient data
    }
  }

  /**
   * Check RSI momentum (60 < RSI < 80)
   * @param stock - Stock data
   * @param result - FilterResult to append reasons to
   */
  private checkRSI(stock: StockData, result: FilterResult): void {
    try {
      const { period, minValue, maxValue } = this.config.technical.rsi;

      // Need at least period + 1 prices for RSI calculation
      if (stock.historicalPrices.length < period + 1) {
        return;
      }

      const closingPrices = stock.historicalPrices.map(bar => bar.close);
      const rsi = calculateRSI(closingPrices, period);

      if (rsi > minValue && rsi < maxValue) {
        result.reasons.push(`RSI momentum above ${minValue} (RSI: ${rsi.toFixed(2)})`);
        result.metadata!.rsi = rsi;
      } else if (rsi >= maxValue) {
        // Don't add as a positive reason, but track in metadata
        result.metadata!.rsi = rsi;
        result.metadata!.rsiOverbought = true;
      }
    } catch (error) {
      // Silently skip if insufficient data
    }
  }

  /**
   * Check EMA trend (20 EMA > 50 EMA, both with positive slopes)
   * @param stock - Stock data
   * @param result - FilterResult to append reasons to
   */
  private checkEMA(stock: StockData, result: FilterResult): void {
    try {
      const { shortPeriod, longPeriod, minSlope } = this.config.technical.ema;

      // Need enough data for long EMA + lookback
      if (stock.historicalPrices.length < longPeriod + 3) {
        return;
      }

      const closingPrices = stock.historicalPrices.map(bar => bar.close);

      // Calculate EMAs
      const ema20 = calculateEMA(closingPrices, shortPeriod);
      const ema50 = calculateEMA(closingPrices, longPeriod);

      // Check if 20 EMA > 50 EMA
      const bullishCrossover = ema20 > ema50;

      // Check if both have positive slopes
      const ema20PositiveSlope = hasPositiveSlope(closingPrices, shortPeriod, 3, minSlope);
      const ema50PositiveSlope = hasPositiveSlope(closingPrices, longPeriod, 3, minSlope);

      if (bullishCrossover && ema20PositiveSlope && ema50PositiveSlope) {
        result.reasons.push(
          `Bullish EMA crossover with upward trend (20 EMA: ${ema20.toFixed(2)}, 50 EMA: ${ema50.toFixed(2)})`
        );
        result.metadata!.ema = { ema20, ema50, ema20PositiveSlope, ema50PositiveSlope };
      }
    } catch (error) {
      // Silently skip if insufficient data
    }
  }

  /**
   * Check VWAP support (80% time above VWAP between 1:30-3:00 PM)
   * @param stock - Stock data
   * @param result - FilterResult to append reasons to
   */
  private checkVWAP(stock: StockData, result: FilterResult): void {
    try {
      if (stock.intradayPrices.length === 0) {
        return;
      }

      const { supportThreshold, startTime, endTime } = this.config.technical.vwap;

      // Parse time strings and create Date objects for today
      const [startHour, startMin] = startTime.split(':').map(Number);
      const [endHour, endMin] = endTime.split(':').map(Number);

      const today = new Date(stock.timestamp);
      const startDate = new Date(today.getFullYear(), today.getMonth(), today.getDate(), startHour, startMin);
      const endDate = new Date(today.getFullYear(), today.getMonth(), today.getDate(), endHour, endMin);

      // Calculate VWAP
      const vwap = calculateVWAP(stock.intradayPrices);

      // Calculate support percentage
      const supportPercentage = calculateVWAPSupport(
        stock.intradayPrices,
        vwap,
        startDate,
        endDate
      );

      if (supportPercentage >= supportThreshold) {
        result.reasons.push(
          `Strong VWAP support indicating institutional buying (${supportPercentage.toFixed(1)}% time above VWAP)`
        );
        result.metadata!.vwap = { vwap, supportPercentage };
      }
    } catch (error) {
      // Silently skip if insufficient data or calculation errors
    }
  }
}
