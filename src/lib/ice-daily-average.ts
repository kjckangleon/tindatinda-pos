/** Current-month average in Philippine calendar time, including days with zero sales. */
export function monthlyDailyKgAverage(sales:readonly {sale_date:string;qty_centikg:number;voided_at:string|null}[],today:string){
 const month=today.slice(0,7);
 const day=Number(today.slice(8,10));
 if(!/^\d{4}-\d{2}-\d{2}$/.test(today)||!Number.isInteger(day)||day<1||day>31)return {kg:0,days:0,average:0};
 const kg=sales.reduce((sum,s)=>sum+(!s.voided_at&&s.sale_date>=month+'-01'&&s.sale_date<=today?s.qty_centikg/100:0),0);
 return {kg,days:day,average:kg/day};
}
