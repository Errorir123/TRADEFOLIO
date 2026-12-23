export type Market = "Stocks" | "Forex" | "Crypto" | "Futures";
export type Side = "Long" | "Short";
export type Emotion =
  | "Focused"
  | "Confident"
  | "Anxious"
  | "Impulsive"
  | "Neutral";
export type Currency = "USD" | "EUR" | "GBP";

export interface TradePayload {
  symbol: string;
  market: Market;
  side: Side;
  entry_price: number;
  exit_price: number | null;
  quantity: number;
  fees: number;
  risk: number;
  strategy: string;
  opened_at: string;
  closed_at: string | null;
  notes: string;
  emotion: Emotion;
}

export interface Trade extends TradePayload {
  id: string;
}

export interface Strategy {
  id: string;
  name: string;
  description: string;
}

export interface JournalNote {
  id: string;
  date: string;
  title: string;
  body: string;
}

export interface Profile {
  display_name: string;
  currency: Currency;
}

export interface JournalData {
  trades: Trade[];
  strategies: Strategy[];
  notes: JournalNote[];
  profile: Profile;
}

export interface TradeMetrics {
  net: number;
  count: number;
  wins: number;
  losses: number;
  winRate: number;
  profitFactor: number;
  avgWin: number;
  avgLoss: number;
  expectancy: number;
  drawdown: number;
}

export interface EquityPoint {
  date: string;
  value: number;
  daily: number;
}

export type BreakdownDimension = "strategy" | "market" | "emotion" | "weekday";

export interface BreakdownRow extends TradeMetrics {
  name: string;
}

export interface SessionInsights {
  activeDays: number;
  positiveDays: number;
  negativeDays: number;
  breakevenDays: number;
  bestDay: EquityPoint | null;
  worstDay: EquityPoint | null;
  averageR: number | null;
  riskTradeCount: number;
  fees: number;
}

export type JournalViewTitle =
  | "Dashboard"
  | "Trade journal"
  | "Analytics"
  | "Calendar"
  | "Strategies"
  | "Notebook"
  | "Settings";
