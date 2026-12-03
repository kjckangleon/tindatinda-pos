import {describe,it,expect} from 'vitest';
import {FEATURE_REGISTRY,FEATURE_CATEGORIES} from '../src/lib/feature-registry';
import {OPTIONAL_FEATURES} from '../src/lib/store-features';
describe('universal feature registry',()=>{
 it('has unique stable keys',()=>expect(new Set(FEATURE_REGISTRY.map(f=>f.key)).size).toBe(FEATURE_REGISTRY.length));
 it('includes every configurable database flag exactly once',()=>{
  expect(FEATURE_REGISTRY.filter(f=>f.kind==='optional').map(f=>f.key).sort()).toEqual(OPTIONAL_FEATURES.map(f=>f.key).sort());
 });
 it('only references known categories and valid dependencies',()=>{
  const keys=new Set(FEATURE_REGISTRY.map(f=>f.key));
  for(const f of FEATURE_REGISTRY){
   expect(FEATURE_CATEGORIES).toContain(f.category);
   for(const dependency of f.requires??[])expect(keys.has(dependency)).toBe(true);
  }
 });
 it('protects transaction integrity and tenant isolation',()=>{
  for(const key of ['pos_checkout','payment_integrity','store_isolation','ice_returns','ice_pack_inventory'])expect(FEATURE_REGISTRY.find(f=>f.key===key)?.kind).toBe('core');
 });
});
