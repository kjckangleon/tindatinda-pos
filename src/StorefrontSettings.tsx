import {useEffect,useState} from 'react';
import type {SupabaseClient} from '@supabase/supabase-js';
type Product={id:string;name:string};
type Config={slug:string;title:string;description:string;accent_color:string;enabled:boolean};
const slugify=(s:string)=>s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,64);
export default function StorefrontSettings({client,storeId,storeName}:{client:SupabaseClient;storeId:string;storeName:string}){
 const [config,setConfig]=useState<Config>({slug:'',title:'',description:'',accent_color:'#2563eb',enabled:false});
 const [products,setProducts]=useState<Product[]>([]),[published,setPublished]=useState<string[]>([]),[status,setStatus]=useState('Loading…'),[saving,setSaving]=useState(false);
 useEffect(()=>{let active=true;setStatus('Loading…');setProducts([]);setPublished([]);setConfig({slug:slugify(storeName)||'my-store',title:storeName,description:'',accent_color:'#2563eb',enabled:false});
  void Promise.all([
   client.from('storefront_settings').select('slug,title,description,accent_color,enabled').eq('store_id',storeId).maybeSingle(),
   client.from('products').select('id,name').eq('store_id',storeId).order('name'),
   client.from('storefront_products').select('product_id').eq('store_id',storeId).eq('published',true)
  ]).then(([settings,items,visibility])=>{
   if(!active)return;
   if(settings.error||items.error||visibility.error){setStatus('Unable to load storefront configuration. Apply migration 022 and verify your store permissions.');return}
   if(settings.data)setConfig(settings.data);
   setProducts(items.data??[]);setPublished((visibility.data??[]).map(p=>p.product_id));setStatus('');
  });return()=>{active=false};
 },[client,storeId,storeName]);
 async function save(){
  if(saving||status)return;
  if(!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(config.slug)||config.slug.length<3||config.slug.length>64){setStatus('Slug must be 3–64 lowercase letters, numbers or hyphens.');return}
  if(!/^#[0-9a-fA-F]{6}$/.test(config.accent_color)){setStatus('Enter a valid six-digit hex color.');return}
  setSaving(true);
  const {error}=await client.from('storefront_settings').upsert({...config,store_id:storeId,updated_at:new Date().toISOString()},{onConflict:'store_id'});
  if(error){setStatus('Save failed: '+error.message);setSaving(false);return}
  // Each product is opt-in. Unpublished products are never exposed through public RPC.
  const {error:pubError}=await client.from('storefront_products').upsert(products.map(p=>({store_id:storeId,product_id:p.id,published:published.includes(p.id)})),{onConflict:'store_id,product_id'});
  setStatus(pubError?'Branding saved, but publishing failed: '+pubError.message:'Storefront settings saved. Public visibility also requires the Online storefront feature switch.');
  setSaving(false);
 }
 return <section className="panel" style={{marginBottom:18}}>
  <h2>Online Storefront</h2><p className="muted small">Customize this store's public catalog. No online orders or payments yet. Physical checkout is unaffected.</p>
  <label>Public URL slug<input value={config.slug} onChange={e=>setConfig(p=>({...p,slug:e.target.value.toLowerCase()}))}/></label>
  <p className="muted small">/shop/{config.slug} · <a href={'/shop/'+encodeURIComponent(config.slug)} target="_blank" rel="noreferrer">Preview public storefront</a></p>
  <label>Storefront title<input maxLength={120} value={config.title} onChange={e=>setConfig(p=>({...p,title:e.target.value}))}/></label>
  <label>Description<textarea maxLength={500} value={config.description} onChange={e=>setConfig(p=>({...p,description:e.target.value}))}/></label>
  <label>Theme color <input type="color" value={config.accent_color} onChange={e=>setConfig(p=>({...p,accent_color:e.target.value}))}/></label>
  <label className="item"><span>Storefront published</span><input type="checkbox" checked={config.enabled} onChange={e=>setConfig(p=>({...p,enabled:e.target.checked}))}/></label>
  <h3>Products visible online</h3><p className="muted small">Only checked products appear publicly. Availability is shown without revealing exact stock counts.</p>
  <div style={{maxHeight:260,overflowY:'auto'}}>{products.map(p=><label className="item" key={p.id}><span>{p.name}</span><input type="checkbox" checked={published.includes(p.id)} onChange={e=>setPublished(prev=>e.target.checked?[...prev,p.id]:prev.filter(id=>id!==p.id))}/></label>)}</div>
  <button type="button" className="primary" disabled={saving||status.startsWith('Unable')} onClick={()=>void save()}>{saving?'Saving…':'Save storefront'}</button>
  {status&&<p role="status" className="muted small">{status}</p>}
 </section>;
}
