export interface TradingPlatform {
  id: string;
  name: string;
  copierTitle: string;
  logoUrl: string;
}

export const SUPPORTED_PLATFORMS: TradingPlatform[] = [
  {
    id: 'mt4',
    name: 'MetaTrader 4',
    copierTitle: 'MT4 Trade Copier',
    logoUrl: '/logos/mt4.webp',
  },
  {
    id: 'mt5',
    name: 'MetaTrader 5',
    copierTitle: 'MT5 Trade Copier',
    logoUrl: '/logos/mt5.webp',
  },
  {
    id: 'ctrader',
    name: 'cTrader',
    copierTitle: 'cTrader Trade Copier',
    logoUrl: '/logos/ctrader.webp',
  },
  {
    id: 'tradingview',
    name: 'TradingView',
    copierTitle: 'TradingView Trade Copier',
    logoUrl: '/logos/tradingview.webp',
  },
  {
    id: 'lmax',
    name: 'LMAX Exchange',
    copierTitle: 'LMax Trade Copier',
    logoUrl: '/logos/lmax.webp',
  },
  {
    id: 'fxcm',
    name: 'FXCM',
    copierTitle: 'FXCM Trade Copier',
    logoUrl: '/logos/fxcm.webp',
  },
  {
    id: 'dxtrade',
    name: 'DXtrade',
    copierTitle: 'DXtrade Trade Copier',
    logoUrl: '/logos/dxtrade.webp',
  },
  {
    id: 'tradovate',
    name: 'Tradovate',
    copierTitle: 'Tradovate Trade Copier',
    logoUrl: '/logos/tradovate.webp',
  },
  {
    id: 'ninjatrader',
    name: 'NinjaTrader',
    copierTitle: 'NinjaTrader Trade Copier',
    logoUrl: '/logos/ninjatrader.webp',
  },
  {
    id: 'fortex',
    name: 'Fortex',
    copierTitle: 'Fortex Trade Copier',
    logoUrl: '/logos/fortex.webp',
  },
];
