import {describe,it,expect} from 'vitest';
import {OPTIONAL_FEATURES,resolveStoreFeatures} from '../src/lib/store-features';

describe('store feature configuration safety',()=>{
 it('preserves all existing access when a store has no settings',()=>{
  const result=resolveStoreFeatures([]);
  expect(Object.keys(result)).toHaveLength(OPTIONAL_FEATURES.length);
  for(const feature of OPTIONAL_FEATURES)expect(result[feature.key]).toBe(feature.key!=='online_storefront');
  expect(result.online_storefront).toBe(false);
 });
 it('only disables explicitly configured features',()=>{
  const result=resolveStoreFeatures([{feature_key:'expense_tracking',enabled:false}]);
  expect(result.expense_tracking).toBe(false);
  expect(result.receivables).toBe(true);
  expect(result.production_tracking).toBe(true);
 });
 it('ignores unknown and malformed feature values',()=>{
  const result=resolveStoreFeatures([{feature_key:'future_feature',enabled:false},{feature_key:'barcode_scanner',enabled:undefined as unknown as boolean}]);
  expect(result.barcode_scanner).toBe(true);
  expect(Object.keys(result)).toHaveLength(OPTIONAL_FEATURES.length);
 });
 it('includes the Ice Temples optional reporting and delivery modules',()=>{
  const keys=OPTIONAL_FEATURES.map(f=>f.key);
  for(const key of ['ice_delivery_tracking','ice_stock_history','ice_sales_trends','ice_production_comparison'])expect(keys).toContain(key);
  expect(resolveStoreFeatures([{feature_key:'ice_sales_trends',enabled:false}]).ice_delivery_tracking).toBe(true);
 });
 it('does not mutate input rows',()=>{
  const rows=Object.freeze([Object.freeze({feature_key:'receivables',enabled:false})]);
  expect(resolveStoreFeatures(rows).receivables).toBe(false);
 });
});
