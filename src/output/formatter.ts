import Table from 'cli-table3';
import { BTSTSignal } from '../types/signal.types';
import { ScreenerStats } from '../core/screener';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Formats screening results for console display and file export
 */
export class OutputFormatter {
  /**
   * Format BTST signals as a console table
   * @param signals Array of BTST signals to display
   * @returns Formatted table string
   */
  formatTable(signals: BTSTSignal[]): string {
    if (signals.length === 0) {
      return 'No BTST signals generated.';
    }

    const table = new Table({
      head: [
        'Symbol',
        'Entry',
        'Stop Loss',
        'Target',
        'Delivery %',
        'Criteria Count',
        'Reasons'
      ],
      colWidths: [12, 10, 12, 10, 12, 15, 50],
      wordWrap: true
    });

    for (const signal of signals) {
      table.push([
        signal.symbol,
        signal.entryPrice.toFixed(2),
        signal.stopLoss.toFixed(2),
        signal.targetPrice.toFixed(2),
        signal.deliveryPercentage.toFixed(2) + '%',
        signal.criteriaCount.toString(),
        signal.reasons.join('\n• ')
      ]);
    }

    return table.toString();
  }

  /**
   * Format market warnings with color coding
   * @param warnings Array of warning messages
   * @returns Formatted warnings string
   */
  formatWarnings(warnings: string[]): string {
    if (warnings.length === 0) {
      return '';
    }

    const lines: string[] = [];
    lines.push('\n⚠️  MARKET WARNINGS ⚠️');
    lines.push('═'.repeat(50));
    
    for (const warning of warnings) {
      lines.push(`⚠️  ${warning}`);
    }
    
    lines.push('═'.repeat(50));
    lines.push('');

    return lines.join('\n');
  }

  /**
   * Format screening statistics
   * @param stats Screening statistics
   * @returns Formatted stats string
   */
  formatStats(stats: ScreenerStats): string {
    const lines: string[] = [];
    lines.push('\n📊 SCAN STATISTICS');
    lines.push('─'.repeat(50));
    lines.push(`Total Stocks Scanned:    ${stats.totalScanned}`);
    lines.push(`Signals Generated:       ${stats.signalsGenerated}`);
    lines.push(`Errors Encountered:      ${stats.errors}`);
    lines.push(`Execution Time:          ${(stats.executionTime / 1000).toFixed(2)}s`);
    lines.push('─'.repeat(50));
    lines.push('');

    return lines.join('\n');
  }

  /**
   * Export signals to JSON file
   * @param signals Array of BTST signals
   * @param filepath Path to output file
   */
  exportJSON(signals: BTSTSignal[], filepath: string): void {
    const exportData = {
      timestamp: new Date().toISOString(),
      metadata: {
        totalSignals: signals.length,
        generatedBy: 'BTST Stock Screener',
        version: '1.0.0'
      },
      signals: signals.map(signal => ({
        ...signal,
        timestamp: signal.timestamp.toISOString()
      }))
    };

    // Ensure directory exists
    const dir = path.dirname(filepath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    // Write pretty-printed JSON
    fs.writeFileSync(filepath, JSON.stringify(exportData, null, 2), 'utf-8');
    
    console.log(`\n✅ Results exported to: ${filepath}`);
  }
}
