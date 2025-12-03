import { Municipality, Typology } from './types';

// Retribuição Mínima Mensal Garantida 2024
export const RMMG = 820;

// Renda Máxima de Referência (RMR) based on PAA 2024 tables (Escalão E5 for Porto)
// Values provided: T0: 775, T1: 1050, T2: 1275, T3: 1500, T4: 1700, T5: 1900
export const RENT_LIMITS: Record<Municipality, Record<Typology, number>> = {
  [Municipality.PORTO]: {
    [Typology.T1]: 1050,
    [Typology.T2]: 1275,
    [Typology.T3]: 1500,
    [Typology.T4]: 1700,
    [Typology.T5]: 1900,
  },
  [Municipality.LISBOA]: {
    [Typology.T1]: 1150,
    [Typology.T2]: 1450,
    [Typology.T3]: 1700,
    [Typology.T4]: 2000,
    [Typology.T5]: 2300,
  },
  [Municipality.VILA_NOVA_DE_GAIA]: {
    [Typology.T1]: 900,
    [Typology.T2]: 1150, // Updated to E3 value (was 1125)
    [Typology.T3]: 1375, // Updated to E3 value (was 1350)
    [Typology.T4]: 1550,
    [Typology.T5]: 1700, // Updated to E3 value (was 1750)
  },
  [Municipality.BRAGA]: {
    [Typology.T1]: 800,
    [Typology.T2]: 1000,
    [Typology.T3]: 1200,
    [Typology.T4]: 1350,
    [Typology.T5]: 1500,
  },
  [Municipality.COIMBRA]: {
    [Typology.T1]: 800,
    [Typology.T2]: 1000,
    [Typology.T3]: 1200,
    [Typology.T4]: 1350,
    [Typology.T5]: 1500,
  },
  [Municipality.OUTRO]: {
    [Typology.T1]: 600,
    [Typology.T2]: 750,
    [Typology.T3]: 900,
    [Typology.T4]: 1050,
    [Typology.T5]: 1200,
  },
};

export const COLORS = {
  primary: '#0ea5e9', // sky-500
  secondary: '#6366f1', // indigo-500
  accent: '#22c55e', // green-500
  danger: '#ef4444', // red-500
  warning: '#eab308', // yellow-500
  slate: '#64748b', // slate-500
  purple: '#a855f7', // purple-500
};