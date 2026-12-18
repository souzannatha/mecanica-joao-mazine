import { z } from "zod";

const brazilianStates = new Set([
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG",
  "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO",
]);

export const brazilianStateSchema = z
  .string()
  .trim()
  .length(2)
  .toUpperCase()
  .refine((value) => brazilianStates.has(value), "Informe uma UF brasileira válida.");
