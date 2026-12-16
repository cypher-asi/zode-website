import "server-only";
import type { Scenario } from "./model";

export const defaults: Scenario = {
  nodes: 64,
  price: 5,
  billed: 100,
  term: 48,
  advance: 30,
  loan: 19_502_400,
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
