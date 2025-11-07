import { StockData } from '../types/stock.types';
import { StockFilter, FilterResult } from './base.filter';
import { ScreenerConfig } from '../config/screener.config';

/**
 * Filter that checks delivery percentage to identify genuine buying interest
 * Requirements: 2.3, 2.4, 2.5
 */
export class DeliveryPercentageFilter extends StockFilter {
  name = 'Delivery Percentage';

  constructor(private config: ScreenerConfig) {
    super();
  }

  /**
   * Analyze delivery percentage
   * Checks if delivery percentage is within the optimal range (20-60%)
   */
  async analyze(stock: StockData): Promise<FilterResult> {
    const result: FilterResult = {
      passed: false,
      reasons: [],
      metadata: {}
    };

    const { minPercentage, maxPercentage } = this.config.delivery;
    const deliveryPct = stock.deliveryPercentage;

    result.metadata = {
      deliveryPercentage: deliveryPct,
      minRequired: minPercentage,
      maxAllowed: maxPercentage
    };

    // Check if delivery percentage is below minimum
    if (deliveryPct < minPercentage) {
      result.passed = false;
      result.reasons.push('insufficient delivery-based buying');
      return result;
    }

    // Check if delivery percentage is above maximum
    if (deliveryPct > maxPercentage) {
      result.passed = false;
      result.reasons.push('excessive delivery percentage indicates low momentum potential');
      return result;
    }

    // Delivery percentage is within optimal range
    result.passed = true;

    return result;
  }
}
