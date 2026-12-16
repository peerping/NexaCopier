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
    logoUrl: '/logos/mt4.png',
  },
  {
    id: 'mt5',
    name: 'MetaTrader 5',
    copierTitle: 'MT5 Trade Copier',
    logoUrl: '/logos/mt5.png',
  },
  {
    id: 'ctrader',
    name: 'cTrader',
    copierTitle: 'cTrader Trade Copier',
    logoUrl: '/logos/ctrader.png',
  },
  {
    id: 'tradingview',
    name: 'TradingView',
    copierTitle: 'TradingView Trade Copier',
    logoUrl: '/logos/tradingview.png',
  },
  {
    id: 'lmax',
    name: 'LMAX Exchange',
    copierTitle: 'LMax Trade Copier',
    logoUrl: '/logos/lmax.png',
  },
  {
    id: 'fxcm',
    name: 'FXCM',
    copierTitle: 'FXCM Trade Copier',
    logoUrl: '/logos/fxcm.png',
  },
  {
    id: 'dxtrade',
    name: 'DXtrade',
    copierTitle: 'DXtrade Trade Copier',
    logoUrl: '/logos/dxtrade.png',
  },
  {
    id: 'tradovate',
    name: 'Tradovate',
    copierTitle: 'Tradovate Trade Copier',
    logoUrl: '/logos/tradovate.png',
  },
  {
    id: 'ninjatrader',
    name: 'NinjaTrader',
    copierTitle: 'NinjaTrader Trade Copier',
    logoUrl: '/logos/ninjatrader.png',
  },
  {
    id: 'fortex',
    name: 'Fortex',
    copierTitle: 'Fortex Trade Copier',
    logoUrl: '/logos/fortex.png',
  },
];
