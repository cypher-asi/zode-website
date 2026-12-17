import "server-only";
import { DEFAULT_IT_PERCENT, type Scenario } from "./model";

export const defaults: Scenario = {
  nodes: 64,
  price: 5,
  billed: 100,
  advanceMonths: 48,
  advance: 30,
  nodeCost: 650_000,
  itPercent: DEFAULT_IT_PERCENT,
  loanYears: 3,
  modelYears: 5,
  priceCut: 0,
  rate: 15,
  rent: 140_000,
  power: 68_328,
  // The quote does not specify a split.
  insuranceSupportQuote: 93_333.33,
  insurance: 0,
  support: 0,
  software: 10_833.33,
  sla: 1,
  contingency: 3,
  escalation: 3,
  prepaidRent: 927_680,
};
