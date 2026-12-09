import React, { createContext, useContext, useState, useEffect } from 'react';

export type CurrencyCode = 'UGX' | 'USD' | 'EUR' | 'JPY';

interface Currency {
  code: CurrencyCode;
  symbol: string;
  rate: number; // Rate relative to UGX (1 UGX = X Currency)
  label: string;
}

export const CURRENCIES: Record<CurrencyCode, Currency> = {
  UGX: { code: 'UGX', symbol: 'UGX', rate: 1, label: 'Ugandan Shilling' },
  USD: { code: 'USD', symbol: '$', rate: 1 / 3850, label: 'US Dollar' },
  EUR: { code: 'EUR', symbol: '€', rate: 0.92 / 3850, label: 'Euro' },
  JPY: { code: 'JPY', symbol: '¥', rate: 150 / 3850, label: 'Japanese Yen' },
};

export const formatUGX = (priceInUGX: number): string => {
  return `UGX ${Math.round(Number(priceInUGX) || 0).toLocaleString()}`;
};

interface CurrencyContextType {
  currency: Currency;
  setCurrency: (code: CurrencyCode) => void;
  formatPrice: (priceInUGX: number) => string;
  convertPrice: (priceInUGX: number) => number;
  formatUGX: (priceInUGX: number) => string;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

export const CurrencyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currencyCode, setCurrencyCode] = useState<CurrencyCode>(() => {
    try {
      const saved = localStorage.getItem('nexota_currency') as CurrencyCode | null;
      return saved && CURRENCIES[saved] ? saved : 'UGX';
    } catch {
      return 'UGX';
    }
  });

  const currency = CURRENCIES[currencyCode];

  useEffect(() => {
    try {
      localStorage.setItem('nexota_currency', currencyCode);
    } catch {
      // Ignore storage restriction in private browsing modes
    }
  }, [currencyCode]);

  const setCurrency = (code: CurrencyCode) => {
    setCurrencyCode(code);
  };

  const convertPrice = (priceInUGX: number) => {
    return (Number(priceInUGX) || 0) * currency.rate;
  };

  const formatPrice = (priceInUGX: number) => {
    if (currency.code === 'UGX') {
      return formatUGX(priceInUGX);
    }

    const converted = convertPrice(priceInUGX);
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency.code,
      minimumFractionDigits: currency.code === 'JPY' ? 0 : 2,
      maximumFractionDigits: currency.code === 'JPY' ? 0 : 2,
    }).format(converted);
  };

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, formatPrice, convertPrice, formatUGX }}>
      {children}
    </CurrencyContext.Provider>
  );
};

export const useCurrency = () => {
  const context = useContext(CurrencyContext);
  if (context === undefined) {
    throw new Error('useCurrency must be used within a CurrencyProvider');
  }
  return context;
};
