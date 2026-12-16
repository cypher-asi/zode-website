import "server-only";
import type { Scenario } from "./model";

export const defaults: Scenario = {
  nodes: 64,
  price: 5,
  billed: 100,
  advanceMonths: 48,
  advance: 30,
  equipment: 46_413_120, // Original loan plus the 48-month advance, excluding rent.
  loanYears: 3,
  modelYears: 5,
  priceCut: 0,
  rate: 15,
  rent: 140_000,
  power: 68_328,
  support: 93_333.33,
  software: 10_833.33,
  sla: 1,
  contingency: 3,
  escalation: 3,
  prepaidRent: 927_680,
};
