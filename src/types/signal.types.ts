/**
 * Represents a BTST trading signal with entry/exit recommendations
 */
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
