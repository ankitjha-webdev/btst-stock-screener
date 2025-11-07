/**
 * Market indices data, primarily Nifty 50
 */
export interface MarketIndices {
  nifty50: {
    current: number;
    change: number;
    changePercent: number;
  };
}

/**
 * Foreign Institutional Investors (FII) and Domestic Institutional Investors (DII) data
 */
export interface FIIDIIData {
  date: Date;
  fiiNetBuying: number;  // in crores
  diiNetBuying: number;  // in crores
}
