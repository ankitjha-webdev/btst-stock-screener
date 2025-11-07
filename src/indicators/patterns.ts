import { PriceBar } from '../types/stock.types';

/**
 * Detect a Marubozu candlestick pattern
 * A Marubozu has little to no wicks, with the body comprising at least 90% of the total range
 * 
 * @param bar - Price bar to analyze
 * @param bodyThreshold - Minimum percentage of range that body must occupy (default: 90)
 * @returns true if Marubozu pattern is detected
 */
export function detectMarubozu(bar: PriceBar, bodyThreshold: number = 90): boolean {
  const range = bar.high - bar.low;
  
  if (range === 0) {
    return false; // No range means no pattern
  }

  const body = Math.abs(bar.close - bar.open);
  const bodyPercentage = (body / range) * 100;

  return bodyPercentage >= bodyThreshold;
}

/**
 * Detect a Bullish Engulfing candlestick pattern
 * Current candle's body completely engulfs the previous candle's body
 * Current candle must be bullish (close > open)
 * 
 * @param current - Current price bar
 * @param previous - Previous price bar
 * @returns true if Bullish Engulfing pattern is detected
 */
export function detectBullishEngulfing(current: PriceBar, previous: PriceBar): boolean {
  // Current candle must be bullish
  const currentIsBullish = current.close > current.open;
  if (!currentIsBullish) {
    return false;
  }

  // Previous candle should be bearish (though not strictly required)
  const previousIsBearish = previous.close < previous.open;

  // Current body must engulf previous body
  const currentBodyLow = Math.min(current.open, current.close);
  const currentBodyHigh = Math.max(current.open, current.close);
  const previousBodyLow = Math.min(previous.open, previous.close);
  const previousBodyHigh = Math.max(previous.open, previous.close);

  const engulfs = currentBodyLow < previousBodyLow && currentBodyHigh > previousBodyHigh;

  return engulfs && previousIsBearish;
}

/**
 * Check if a candle closes in the top percentage of its range
 * 
 * @param bar - Price bar to analyze
 * @param topPercentage - Percentage of range from top (default: 25)
 * @returns true if close is in the top percentage of range
 */
export function closesInTopRange(bar: PriceBar, topPercentage: number = 25): boolean {
  const range = bar.high - bar.low;
  
  if (range === 0) {
    return true; // If no range, consider it as closing at top
  }

  const distanceFromHigh = bar.high - bar.close;
  const distancePercentage = (distanceFromHigh / range) * 100;

  return distancePercentage <= topPercentage;
}

/**
 * Detect bullish candlestick patterns with additional validation
 * Checks for Marubozu or Bullish Engulfing and validates close position
 * 
 * @param current - Current price bar
 * @param previous - Previous price bar (optional, needed for engulfing)
 * @returns Object with pattern detection results
 */
export function detectBullishPatterns(
  current: PriceBar,
  previous?: PriceBar
): {
  hasMarubozu: boolean;
  hasBullishEngulfing: boolean;
  closesInTop25: boolean;
  anyPattern: boolean;
} {
  const hasMarubozu = detectMarubozu(current);
  const hasBullishEngulfing = previous ? detectBullishEngulfing(current, previous) : false;
  const closesInTop25 = closesInTopRange(current, 25);

  return {
    hasMarubozu,
    hasBullishEngulfing,
    closesInTop25,
    anyPattern: (hasMarubozu || hasBullishEngulfing) && closesInTop25
  };
}
