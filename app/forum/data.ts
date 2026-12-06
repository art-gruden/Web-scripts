import type { Thema } from "./types";
import { THEMEN_1 } from "./themen-1";
import { THEMEN_2 } from "./themen-2";
import { THEMEN_3 } from "./themen-3";
import { THEMEN_4 } from "./themen-4";

export * from "./types";
export * from "./redemittel";
export * from "./aufbau";

export const THEMEN: Thema[] = [...THEMEN_1, ...THEMEN_2, ...THEMEN_3, ...THEMEN_4];
