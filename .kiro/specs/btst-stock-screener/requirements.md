# Requirements Document

## Introduction

The BTST Stock Screener is a tool designed for the Indian stock market that identifies potential Buy Today, Sell Tomorrow (BTST) trading opportunities. The system analyzes stocks from NSE using technical indicators, volume patterns, market sentiment, and delivery data to suggest stocks with high probability of short-term gains. The tool fetches real-time data using the stock-nse-india npm package and applies multiple filtering criteria to generate actionable trading suggestions with clear reasoning.

## Glossary

- **BTST_Screener**: The stock screening system that identifies BTST trading opportunities
- **NSE_Data_Service**: The service that fetches stock data from NSE using stock-nse-india package
- **Technical_Analyzer**: The component that calculates and evaluates technical indicators
- **Stock_Candidate**: A stock that meets minimum liquidity and volume criteria for BTST consideration
- **BTST_Signal**: A recommendation generated when a stock meets all screening criteria
- **Delivery_Percentage**: The ratio of delivery-based trades to total trades, indicating genuine buying interest
- **Breakout_Event**: A price movement above a defined resistance level with volume confirmation
- **Market_Sentiment_Monitor**: The component that tracks global cues, FII/DII activity, and news flow

## Requirements

### Requirement 1

**User Story:** As a trader, I want the system to fetch real-time stock data from NSE, so that I can analyze current market conditions for BTST opportunities

#### Acceptance Criteria

1. THE BTST_Screener SHALL integrate with the stock-nse-india npm package to retrieve stock data
2. WHEN the user requests a stock scan, THE NSE_Data_Service SHALL fetch price data, volume data, and delivery percentage for all Nifty 50 and F&O stocks
3. THE NSE_Data_Service SHALL retrieve intraday price movements with timestamps for each Stock_Candidate
4. IF the NSE_Data_Service fails to retrieve data for a stock, THEN THE BTST_Screener SHALL log the error and continue processing remaining stocks
5. THE NSE_Data_Service SHALL fetch data with a maximum latency of 5 seconds per stock

### Requirement 2

**User Story:** As a trader, I want the system to filter stocks based on liquidity and volume criteria, so that I only see tradeable stocks with sufficient market participation

#### Acceptance Criteria

1. THE BTST_Screener SHALL include only Nifty 50 stocks and F&O stocks in the screening process
2. THE BTST_Screener SHALL filter Stock_Candidates to include only those with average daily volume greater than 100,000 shares
3. THE BTST_Screener SHALL identify Stock_Candidates with Delivery_Percentage between 20% and 60%
4. WHEN a stock has Delivery_Percentage below 20%, THE BTST_Screener SHALL exclude the stock from results with reason "insufficient delivery-based buying"
5. WHEN a stock has Delivery_Percentage above 60%, THE BTST_Screener SHALL exclude the stock from results with reason "excessive delivery percentage indicates low momentum potential"

### Requirement 3

**User Story:** As a trader, I want the system to identify technical breakout patterns, so that I can capitalize on momentum-driven price movements

#### Acceptance Criteria

1. WHEN a Stock_Candidate price crosses above its resistance level with volume 1.5 times the 20-day average, THE Technical_Analyzer SHALL generate a Breakout_Event
2. THE Technical_Analyzer SHALL calculate the 20-day resistance level as the highest price in the previous 20 trading sessions
3. WHEN a Breakout_Event occurs, THE BTST_Screener SHALL include the stock in results with reason "breakout above resistance with high volume"
4. THE Technical_Analyzer SHALL validate that the breakout occurs between 1:30 PM and 3:00 PM IST
5. IF a price movement occurs outside the 1:30 PM to 3:00 PM window, THEN THE Technical_Analyzer SHALL not classify it as a valid Breakout_Event

### Requirement 4

**User Story:** As a trader, I want the system to analyze bullish candlestick patterns, so that I can identify stocks with strong buying pressure

#### Acceptance Criteria

1. THE Technical_Analyzer SHALL detect Marubozu candlestick patterns where the body is at least 90% of the total candle range
2. THE Technical_Analyzer SHALL detect Bullish Engulfing patterns where the current candle body completely engulfs the previous candle body
3. WHEN a bullish candlestick pattern is detected, THE BTST_Screener SHALL include the stock in results with reason specifying the pattern type
4. THE Technical_Analyzer SHALL analyze only the most recent daily candlestick for pattern detection
5. THE Technical_Analyzer SHALL require the bullish candlestick to close in the top 25% of its range

### Requirement 5

**User Story:** As a trader, I want the system to calculate and evaluate RSI momentum, so that I can identify stocks with building upward momentum

#### Acceptance Criteria

1. THE Technical_Analyzer SHALL calculate the 14-period Relative Strength Index (RSI) for each Stock_Candidate
2. WHEN RSI crosses above 60, THE BTST_Screener SHALL include the stock in results with reason "RSI momentum above 60"
3. THE Technical_Analyzer SHALL use closing prices for RSI calculation
4. THE BTST_Screener SHALL exclude stocks with RSI above 80 with reason "overbought condition"
5. THE Technical_Analyzer SHALL update RSI values using the most recent 14 trading days of data

### Requirement 6

**User Story:** As a trader, I want the system to analyze moving average trends, so that I can confirm the overall trend direction

#### Acceptance Criteria

1. THE Technical_Analyzer SHALL calculate the 20-period Exponential Moving Average (EMA) and 50-period EMA for each Stock_Candidate
2. WHEN the 20 EMA is greater than the 50 EMA and both EMAs have positive slopes, THE BTST_Screener SHALL include the stock in results with reason "bullish EMA crossover with upward trend"
3. THE Technical_Analyzer SHALL determine EMA slope by comparing the current EMA value to the EMA value 3 periods prior
4. THE Technical_Analyzer SHALL classify a slope as positive when the current value exceeds the prior value by at least 0.1%
5. THE BTST_Screener SHALL exclude stocks where the 20 EMA is below the 50 EMA

### Requirement 7

**User Story:** As a trader, I want the system to evaluate VWAP support levels, so that I can identify institutional buying interest

#### Acceptance Criteria

1. THE Technical_Analyzer SHALL calculate the Volume Weighted Average Price (VWAP) for the current trading day
2. WHEN a Stock_Candidate trades above VWAP for at least 80% of the time period between 1:30 PM and 3:00 PM, THE BTST_Screener SHALL include the stock in results with reason "strong VWAP support indicating institutional buying"
3. THE Technical_Analyzer SHALL use tick-by-tick or 5-minute interval data for VWAP calculation
4. THE Technical_Analyzer SHALL calculate VWAP as the cumulative sum of (price × volume) divided by cumulative volume
5. THE BTST_Screener SHALL exclude stocks trading below VWAP during the evaluation window

### Requirement 8

**User Story:** As a trader, I want the system to provide clear entry and exit recommendations, so that I can execute trades with defined risk parameters

#### Acceptance Criteria

1. THE BTST_Screener SHALL provide an entry price recommendation equal to the current market price for each BTST_Signal
2. THE BTST_Screener SHALL calculate a stop loss price at 2% below the entry price
3. THE BTST_Screener SHALL recommend an exit time window between 9:20 AM and 9:45 AM on the next trading day
4. THE BTST_Screener SHALL include the stop loss price in each BTST_Signal output
5. THE BTST_Screener SHALL calculate a target price based on the average gap-up percentage of 1.5% above entry price

### Requirement 9

**User Story:** As a trader, I want the system to display results with multiple reasoning factors, so that I can understand why each stock was selected

#### Acceptance Criteria

1. THE BTST_Screener SHALL generate a BTST_Signal containing the stock symbol, entry price, stop loss, target price, and a list of reasons
2. WHEN multiple criteria are met for a single stock, THE BTST_Screener SHALL include all applicable reasons in the BTST_Signal
3. THE BTST_Screener SHALL rank BTST_Signals by the number of criteria met, with stocks meeting more criteria appearing first
4. THE BTST_Screener SHALL display each reason as a separate line item in the output
5. THE BTST_Screener SHALL include the Delivery_Percentage value in each BTST_Signal for reference

### Requirement 10

**User Story:** As a trader, I want the system to consider market sentiment indicators, so that I can avoid BTST trades during unfavorable market conditions

#### Acceptance Criteria

1. THE Market_Sentiment_Monitor SHALL track Nifty 50 index movement for the current trading day
2. WHEN Nifty 50 index declines by more than 1% during the trading day, THE BTST_Screener SHALL display a warning message "negative market sentiment detected"
3. THE Market_Sentiment_Monitor SHALL retrieve FII and DII net buying or selling data for the current day
4. WHEN FII net selling exceeds 1000 crores, THE BTST_Screener SHALL display a warning message "heavy FII selling detected"
5. THE BTST_Screener SHALL continue to generate BTST_Signals even when warnings are present, allowing the trader to make the final decision

### Requirement 11

**User Story:** As a trader, I want the system to provide a command-line interface, so that I can run scans quickly and integrate with my workflow

#### Acceptance Criteria

1. THE BTST_Screener SHALL provide a command-line interface that accepts a scan command
2. WHEN the user executes the scan command, THE BTST_Screener SHALL display all BTST_Signals in a formatted table
3. THE BTST_Screener SHALL complete the scan and display results within 60 seconds
4. THE BTST_Screener SHALL display the total number of stocks scanned and the number of BTST_Signals generated
5. THE BTST_Screener SHALL allow the user to export results to a JSON file using a command-line flag

### Requirement 12

**User Story:** As a trader, I want the system to handle errors gracefully, so that temporary data issues do not prevent me from getting results

#### Acceptance Criteria

1. IF the NSE_Data_Service encounters a network timeout, THEN THE BTST_Screener SHALL retry the request up to 3 times with 2-second delays
2. WHEN a stock data fetch fails after all retries, THE BTST_Screener SHALL log the failure and continue processing remaining stocks
3. IF the stock-nse-india package returns invalid data, THEN THE BTST_Screener SHALL skip that stock and log a validation error
4. THE BTST_Screener SHALL display a summary of any errors encountered at the end of the scan
5. WHEN more than 50% of stocks fail to fetch data, THE BTST_Screener SHALL abort the scan and display an error message "insufficient data available"
