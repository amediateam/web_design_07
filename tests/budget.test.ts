import test from 'node:test';
import assert from 'node:assert/strict';
import { remaining,formatMoney } from '../src/utils/budget.ts';
test('remaining subtracts planned spending and savings',()=>assert.equal(remaining({income:4200,expenses:2500,allocations:900}),800));
test('deficit is not silently clamped',()=>assert.equal(remaining({income:10,expenses:15,allocations:2}),-7));
test('USD example formatting',()=>assert.equal(formatMoney(800),'$800.00'));
