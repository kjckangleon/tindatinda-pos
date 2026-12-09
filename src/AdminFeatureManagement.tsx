import React,{useEffect,useMemo,useState} from 'react';
import type {SupabaseClient} from '@supabase/supabase-js';
import {OPTIONAL_FEATURES,type OptionalFeatureKey} from './lib/store-features';
import {FEATURE_REGISTRY,FEATURE_CATEGORIES} from './lib/feature-registry';

type Values=Record<OptionalFeatureKey,boolean>;
const defaults=():Values=>Object.fromEntries(OPTIONAL_FEATURES.map(f=>[f.key,f.key!=='online_storefront'])) as Values;
const equal=(a:Values,b:Values)=>OPTIONAL_FEATURES.every(f=>a[f.key]===b[f.key]);

/** Super Admin configuration editor. This does not enforce feature restrictions. */
export default function AdminFeatureManagement({client,storeId,storeName,userId}:{client:SupabaseClient;storeId:string;storeName:string;userId:string}){
 const [saved,setSaved]=useState<Values>(defaults);
 const [draft,setDraft]=useState<Values>(defaults);
 const [status,setStatus]=useState<'loading'|'ready'|'error'>('loading');
 const [message,setMessage]=useState('');
 const [busy,setBusy]=useState(false);
 const dirty=useMemo(()=>!equal(saved,draft),[saved,draft]);
 useEffect(()=>{
  let active=true;
  setStatus('loading');setMessage('');setSaved(defaults());setDraft(defaults());
  if(!storeId){setStatus('error');return()=>{active=false}}
  void client.from('store_feature_settings').select('feature_key,enabled').eq('store_id',storeId).then(({data,error})=>{
   if(!active)return;
   if(error){setStatus('error');setMessage('Unable to load feature settings: '+error.message);return}
   const values=defaults();
   for(const row of data??[]){if(Object.prototype.hasOwnProperty.call(values,row.feature_key))values[row.feature_key as OptionalFeatureKey]=row.enabled}
   setSaved(values);setDraft({...values});setStatus('ready');
  });
  return()=>{active=false};
 },[client,storeId]);
 async function save(){
  if(status!=='ready'||busy||!dirty||!storeId)return;
  const disabled=OPTIONAL_FEATURES.filter(f=>saved[f.key]&&!draft[f.key]).map(f=>f.label);
  const prompt=disabled.length
   ?'Disable '+disabled.join(', ')+' for '+storeName+'? Other settings are not enforced in the POS. Online storefront visibility is enforced separately; existing POS access remains intact. Existing data will remain intact.'
   :'Save feature settings for '+storeName+'? Online storefront visibility is enforced separately; other POS modules remain unchanged.';
  if(!window.confirm(prompt))return;
  setBusy(true);setMessage('');
  // Verify admin permission at save time. RLS also restricts writes to platform admins.
  const {data:isAdmin,error:roleError}=await client.rpc('is_platform_admin');
  if(roleError||isAdmin!==true){setMessage('Permission denied: Super Admin verification failed.');setBusy(false);return}
  // Refetch before saving so concurrent edits are not silently overwritten.
  const {data:current,error:readError}=await client.from('store_feature_settings').select('feature_key,enabled').eq('store_id',storeId);
  if(readError){setMessage('Could not verify current settings: '+readError.message);setBusy(false);return}
  const latest=defaults();
  for(const row of current??[]){if(Object.prototype.hasOwnProperty.call(latest,row.feature_key))latest[row.feature_key as OptionalFeatureKey]=row.enabled}
  if(!equal(latest,saved)){setSaved(latest);setDraft(latest);setMessage('Settings changed elsewhere. Reloaded the latest values; please review again.');setBusy(false);return}
  const changed=OPTIONAL_FEATURES.filter(f=>saved[f.key]!==draft[f.key]);
  const {error}=await client.from('store_feature_settings').upsert(changed.map(f=>({store_id:storeId,feature_key:f.key,enabled:draft[f.key],updated_by:userId,updated_at:new Date().toISOString()})),{onConflict:'store_id,feature_key'});
  if(error){setMessage('Save failed: '+error.message);setBusy(false);return}
  // Confirm persisted values instead of assuming the write succeeded.
  const {data:verified,error:verifyError}=await client.from('store_feature_settings').select('feature_key,enabled').eq('store_id',storeId);
  if(verifyError){setMessage('Saved, but verification failed. Reload before making further changes.');setStatus('error');setBusy(false);return}
  const next=defaults();
  for(const row of verified??[]){if(Object.prototype.hasOwnProperty.call(next,row.feature_key))next[row.feature_key as OptionalFeatureKey]=row.enabled}
  setSaved(next);setDraft({...next});
  setMessage(equal(next,draft)?'Feature settings saved. Storefront visibility uses this setting; other POS modules are not enforced yet.':'Some values differ from the request. Please review.');
  setBusy(false);
 }
 return <section className="panel">
  <h2>Feature Management</h2>
  <p className="muted small">Catalog: {FEATURE_REGISTRY.length} implemented capabilities ({FEATURE_REGISTRY.filter(f=>f.kind==='optional').length} configurable; {FEATURE_REGISTRY.filter(f=>f.kind==='core').length} protected core). Online storefront visibility is enforced; other POS module switches remain configuration-only.</p>
  <p className="muted small">Super Admin only · {storeName||'Select a store'}. Configure optional modules here. Only the online storefront setting controls public visibility. Other switches are <strong>not enforced</strong> yet; POS access remains unchanged.</p>
  {status==='loading'?<p className="muted">Loading feature settings…</p>:status==='error'?<p role="alert" className="error">{message||'Select a store to manage features.'}</p>:<>
   {OPTIONAL_FEATURES.map((f,index)=><React.Fragment key={f.key}>{index===0&&<h3>General optional modules</h3>}{index===5&&<h3>Ice Temples optional modules</h3>}<label className="item" style={{cursor:busy?'wait':'pointer',gap:12}}>
    <span>{f.label}</span><span style={{display:'flex',alignItems:'center',gap:8}}><span className="muted small">{draft[f.key]?'Enabled':'Disabled'}</span><input type="checkbox" aria-label={f.label} checked={draft[f.key]} disabled={busy} onChange={e=>{setDraft(p=>({...p,[f.key]:e.target.checked}));setMessage('')}}/></span>
   </label></React.Fragment>)}
   <details style={{marginTop:18}}><summary style={{cursor:'pointer',fontWeight:600}}>View complete implemented feature catalog</summary>
    <p className="muted small">Core capabilities cannot be disabled. Optional capabilities are configured above. Features are not yet automatically portable to other business workflows.</p>
    {FEATURE_CATEGORIES.map(category=><div key={category}><h3>{category}</h3>
     {FEATURE_REGISTRY.filter(f=>f.category===category).map(f=><div className="item" key={f.key} style={{display:'flex',justifyContent:'space-between',gap:12}}>
      <div><strong>{f.label}</strong><div className="muted small">{f.description}</div>{f.requires?.length?<div className="muted small">Requires: {f.requires.join(', ')}</div>:null}</div>
      <span className="muted small">{f.kind==='core'?'Protected core':'Configurable'}</span>
     </div>)}
    </div>)}
   </details>
   <div style={{display:'flex',gap:10,flexWrap:'wrap',marginTop:16}}>
    <button type="button" className="primary" disabled={!dirty||busy} onClick={()=>void save()}>{busy?'Saving…':'Save Changes'}</button>
    <button type="button" disabled={!dirty||busy} onClick={()=>{setDraft({...saved});setMessage('Changes discarded.')}}>Discard</button>
   </div>
   {dirty&&<p className="muted small">Unsaved changes. These switches only update configuration after you save.</p>}
   {message&&<p role="status" className="muted small">{message}</p>}
  </>}
 </section>;
}
