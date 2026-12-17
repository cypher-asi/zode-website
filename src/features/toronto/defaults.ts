import "server-only";
import { advanceTerms, equipmentRates } from "@/lib/compute-terms";
import { DEFAULT_IT_PERCENT, type Scenario } from "./model";

export const defaults: Scenario = {
  nodes: 64,
  price: 5,
  billed: 100,
  advanceMonths: advanceTerms.contractMonths,
  advance: advanceTerms.prepaymentShare * 100,
  nodeCost: 650_000,
  itPercent: DEFAULT_IT_PERCENT,
  mode: "Finance",
  residualPercent: null,
  loanYears: 3,
  modelYears: 5,
  priceCut: 0,
  rate: 15,
  rent: 140_000,
  power: 68_328,
  insuranceRate: equipmentRates.insuranceRate * 100,
  supportRate: equipmentRates.supportRate * 100,
  software: 10_833.33,
  sla: 1,
  contingency: 3,
  escalation: 3,
  prepaidRent: 927_680,
};
