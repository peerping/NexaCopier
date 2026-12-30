export type AccountRole = 'Master' | 'Slave';
export type AccountStatus = 'Connected' | 'Connecting' | 'Inactive' | 'Disconnected';

export interface CockpitAccount {
  id: string;
  nickname: string;
  role: AccountRole;
  platform: string;
  brokerServer: string;
  loginId: string;
  currency: 'USD' | 'EUR' | 'GBP';
  balance: number;
  credit: number;
  equity: number;
  freeMargin: number;
  openTrades: number;
  template?: string;
  multiplier?: number;
  masterId?: string;
  masterIds?: string[];
  plan: string;
  enabled: boolean;
  status: AccountStatus;
  latencyMs: number;
  eaToken?: string;
  connectionMode?: string;
  lastSyncNote?: string;
}

export interface CopiedOrder {
  id: string;
  dateTime: string;
  role: 'Master' | 'Slave';
  accountName: string;
  masterAccount: string;
  action: string;
  symbol: string;
  amount: number;
  notionalUsd: number;
  price: number;
  sl: number | null;
  tp: number | null;
  pnlUsd: number;
  latencyMs: number;
  status: 'Filled' | 'Closed' | 'Pending' | 'Failed' | string;
}

export interface PositionRow {
  id: string;
  accountId: string;
  accountName: string;
  platform: string;
  role: AccountRole;
  symbol: string;
  side: 'BUY' | 'SELL';
  lots: number;
  openPrice: number;
  currentPrice: number;
  sl: number;
  tp: number;
  pnlUsd: number;
  closed?: boolean;
  openedAt: string;
}

export interface CopySettingsConfig {
  riskMode: 'Lot Multiplier' | 'Equity Ratio' | 'Risk % per Trade' | 'Fixed Lot';
  defaultMultiplier: number;
  copySlTp: boolean;
  copyPendingOrders: boolean;
  reverseCopy: boolean;
  enableDailyDrawdownLimit?: boolean;
  maxDailyDrawdownPct: number;
  propFirmRandomDelay: boolean;
  symbolSuffix: string;
}
