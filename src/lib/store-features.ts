import {useEffect,useState} from 'react';
import type {SupabaseClient} from '@supabase/supabase-js';

export const OPTIONAL_FEATURES = [
 {key:'online_storefront',label:'Online storefront'},
 {key:'expense_tracking',label:'Expense tracking'},
 {key:'receivables',label:'Unpaid sales & collections'},
 {key:'advanced_analytics',label:'Advanced analytics'},
 {key:'barcode_scanner',label:'Barcode scanner'},
 {key:'production_tracking',label:'Ice production tracking'},
 {key:'ice_delivery_tracking',label:'Ice delivery tracking'},
 {key:'ice_stock_history',label:'Ice stock movement history'},
 {key:'ice_sales_trends',label:'Ice daily sales trend'},
 {key:'ice_production_comparison',label:'Ice production vs sales chart'},
] as const;
export type OptionalFeatureKey=typeof OPTIONAL_FEATURES[number]['key'];
export type FeatureRow={feature_key:string;enabled:boolean};
export function resolveStoreFeatures(rows:readonly FeatureRow[]):Record<OptionalFeatureKey,boolean>{
 const values=Object.fromEntries(OPTIONAL_FEATURES.map(({key})=>[key,key!=='online_storefront'])) as Record<OptionalFeatureKey,boolean>;
 for(const row of rows){
  if(OPTIONAL_FEATURES.some(f=>f.key===row.feature_key)&&typeof row.enabled==='boolean')values[row.feature_key as OptionalFeatureKey]=row.enabled;
 }
 return values;
}

/**
 * Phase 2: read-only integration. All features remain available regardless of
 * settings until a separately tested enforcement rollout.
 * A missing row means enabled for backward compatibility.
 */
export function useStoreFeatures(client:SupabaseClient|null,storeId:string,userId:string|undefined){
 const [rows,setRows]=useState<FeatureRow[]>([]);
 const [status,setStatus]=useState<'idle'|'loading'|'ready'|'unavailable'>('idle');
 useEffect(()=>{
  let active=true;
  setRows([]);
  if(!client||!storeId||!userId){setStatus('idle');return}
  setStatus('loading');
  void client.from('store_feature_settings').select('feature_key,enabled').eq('store_id',storeId).then(({data,error})=>{
   if(!active)return;
   if(error){setRows([]);setStatus('unavailable');return}
   setRows(data??[]);setStatus('ready');
  });
  return()=>{active=false};
 },[client,storeId,userId]);
 const features=resolveStoreFeatures(rows);
 return {features,status};
}
