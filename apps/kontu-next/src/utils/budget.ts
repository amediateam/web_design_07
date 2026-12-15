import type { Budget } from '../types/budget.ts';
export function remaining(budget:Budget):number {return budget.income-budget.expenses-budget.allocations;}
export function formatMoney(amount:number):string{return new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(amount);}
