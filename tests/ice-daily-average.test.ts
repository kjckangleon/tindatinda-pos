import {describe,it,expect} from 'vitest';
import {monthlyDailyKgAverage} from '../src/lib/ice-daily-average';
describe('Ice Temples average daily kilograms',()=>{
 const sales=[{sale_date:'2026-12-01',qty_centikg:100000,voided_at:null},{sale_date:'2026-12-15',qty_centikg:100000,voided_at:null},{sale_date:'2026-12-15',qty_centikg:9000,voided_at:'2026-12-15T10:00:00Z'},{sale_date:'2026-11-30',qty_centikg:50000,voided_at:null}];
 it('divides by elapsed calendar days, not selling days',()=>expect(monthlyDailyKgAverage(sales,'2026-12-15').average).toBeCloseTo(2000/15));
 it('changes denominator the next day without new sales',()=>expect(monthlyDailyKgAverage(sales,'2026-12-16').average).toBe(125));
 it('excludes voided and previous-month sales',()=>expect(monthlyDailyKgAverage(sales,'2026-12-15').kg).toBe(2000));
 it('handles no sales',()=>expect(monthlyDailyKgAverage([],'2026-12-01').average).toBe(0));
});
