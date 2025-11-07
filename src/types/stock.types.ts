/**
 * Represents a single price bar with OHLCV data
 */
export interface PriceBar {
  date: Date;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

/**
 * Represents intraday price data with timestamp
 */
export interface IntradayBar {
  timestamp: Date;
  price: number;
  volume: number;
}

/**
 * Complete stock data including current price, historical data, and intraday data
 */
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
