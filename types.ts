export enum Municipality {
  PORTO = 'Porto',
  LISBOA = 'Lisboa',
  VILA_NOVA_DE_GAIA = 'Vila Nova de Gaia',
  BRAGA = 'Braga',
  COIMBRA = 'Coimbra',
  OUTRO = 'Outro (Genérico)'
}

export enum Typology {
  T0 = 'T0',
  T1 = 'T1',
  T2 = 'T2',
  T3 = 'T3',
  T4 = 'T4',
  T5 = 'T5'
}

export interface SimulationData {
  municipality: Municipality;
  peopleCount: number;
  typology: Typology; // Selected typology
  incomes: number[]; // Gross monthly income per person
  ages: number[]; // Age per person
  isARU: boolean; // Urban Rehabilitation Area
  isSingleParent: boolean;
  hasDisability: boolean;
}

export interface CalculationResult {
  typology: Typology;
  rmr: number; // Renda Máxima de Referência
  householdIncome: number;
  maxEffortRent: number; // Max rent allowed by 60% rule
  baseSubsidyPercent: number;
  bonusPercent: number;
  totalPercent: number;
}