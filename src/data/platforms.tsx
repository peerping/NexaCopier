export interface TradingPlatform {
  id: string;
  slug: string;
  name: string;
  copierTitle: string;
  logoUrl: string;
}

export const SUPPORTED_PLATFORMS: TradingPlatform[] = [
  {
    id: 'mt4',
    slug: 'mt4-trade-copier',
    name: 'MetaTrader 4',
    copierTitle: 'MT4 Trade Copier',
    logoUrl: '/logos/mt4.webp',
  },
  {
    id: 'mt5',
    slug: 'mt5-trade-copier',
    name: 'MetaTrader 5',
    copierTitle: 'MT5 Trade Copier',
    logoUrl: '/logos/mt5.webp',
  },
  {
    id: 'ctrader',
    slug: 'ctrader-trade-copier',
    name: 'cTrader',
    copierTitle: 'cTrader Trade Copier',
    logoUrl: '/logos/ctrader.webp',
  },
  {
    id: 'dxtrade',
    slug: 'dxtrade-trade-copier',
    name: 'DXtrade',
    copierTitle: 'DXtrade Trade Copier',
    logoUrl: '/logos/dxtrade.webp',
  },
  {
    id: 'tradelocker',
    slug: 'tradelocker-trade-copier',
    name: 'TradeLocker',
    copierTitle: 'TradeLocker Trade Copier',
    logoUrl: '/logos/tradelocker.svg',
  },
  {
    id: 'tradovate',
    slug: 'tradovate-trade-copier',
    name: 'Tradovate',
    copierTitle: 'Tradovate Trade Copier',
    logoUrl: '/logos/tradovate.webp',
  },
  {
    id: 'ninjatrader',
    slug: 'ninjatrader-trade-copier',
    name: 'NinjaTrader',
    copierTitle: 'NinjaTrader Trade Copier',
    logoUrl: '/logos/ninjatrader.webp',
  },
  {
    id: 'tradingview',
    slug: 'tradingview-trade-copier',
    name: 'TradingView',
    copierTitle: 'TradingView Trade Copier',
    logoUrl: '/logos/tradingview.webp',
  },
  {
    id: 'fortex',
    slug: 'fortex-trade-copier',
    name: 'Fortex',
    copierTitle: 'Fortex Trade Copier',
    logoUrl: '/logos/fortex.webp',
  },
  {
    id: 'fxcm',
    slug: 'fxcm-trade-copier',
    name: 'FXCM',
    copierTitle: 'FXCM Trade Copier',
    logoUrl: '/logos/fxcm.webp',
  },
  {
    id: 'lmax',
    slug: 'lmax-trade-copier',
    name: 'LMAX Exchange',
    copierTitle: 'LMAX Trade Copier',
    logoUrl: '/logos/lmax.webp',
  },
];
