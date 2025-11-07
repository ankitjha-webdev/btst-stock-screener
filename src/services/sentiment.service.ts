import { NSEDataService } from './nse-data.service';
import { MarketIndices, FIIDIIData } from '../types/market.types';

/**
 * Configuration for market sentiment thresholds
 */
export interface SentimentConfig {
  niftyDeclineThreshold: number;  // Percentage decline threshold (e.g., -1 for -1%)
  fiiSellingThreshold: number;    // FII net selling threshold in crores
}

/**
 * Service for monitoring market sentiment and generating warnings
 * Analyzes Nifty 50 movement and FII/DII activity to assess market conditions
 */
export class MarketSentimentMonitor {
  private config: SentimentConfig;

  constructor(
    private dataService: NSEDataService,
    config?: Partial<SentimentConfig>
  ) {
    this.config = {
      niftyDeclineThreshold: config?.niftyDeclineThreshold ?? -1,
      fiiSellingThreshold: config?.fiiSellingThreshold ?? 1000
    };
  }

  /**
   * Check market sentiment and generate warnings based on market conditions
   * @returns Array of warning messages
   */
  async checkSentiment(): Promise<string[]> {
    const warnings: string[] = [];

    try {
      // Fetch market indices data
      const marketIndices = await this.dataService.fetchMarketIndices();
      
      // Check Nifty 50 decline
      this.checkNiftyMovement(marketIndices, warnings);

      // Fetch FII/DII data
      const fiiDiiData = await this.dataService.fetchFIIDIIData();
      
      // Check FII/DII activity
      this.checkInstitutionalActivity(fiiDiiData, warnings);

    } catch (error) {
      console.error('Error checking market sentiment:', error);
      warnings.push('Unable to fetch market sentiment data');
    }

    return warnings;
  }

  /**
   * Check Nifty 50 movement and add warning if decline exceeds threshold
   * @param marketIndices Market indices data
   * @param warnings Array to add warnings to
   */
  private checkNiftyMovement(marketIndices: MarketIndices, warnings: string[]): void {
    const { changePercent } = marketIndices.nifty50;

    // Check if Nifty 50 decline exceeds threshold
    if (changePercent < this.config.niftyDeclineThreshold) {
      warnings.push(
        `Negative market sentiment detected: Nifty 50 down ${Math.abs(changePercent).toFixed(2)}%`
      );
    }
  }

  /**
   * Check FII/DII activity and add warning if FII selling exceeds threshold
   * @param fiiDiiData FII/DII activity data
   * @param warnings Array to add warnings to
   */
  private checkInstitutionalActivity(fiiDiiData: FIIDIIData, warnings: string[]): void {
    const { fiiNetBuying } = fiiDiiData;

    // Check if FII net selling exceeds threshold
    // Negative fiiNetBuying means selling
    if (fiiNetBuying < 0 && Math.abs(fiiNetBuying) > this.config.fiiSellingThreshold) {
      warnings.push(
        `Heavy FII selling detected: ₹${Math.abs(fiiNetBuying).toFixed(0)} crores net selling`
      );
    }
  }
}
