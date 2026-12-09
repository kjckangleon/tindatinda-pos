import {useEffect,useMemo,useState} from 'react';
import {createClient} from '@supabase/supabase-js';
type Product={id:string;name:string;price_cents:number;available:boolean;image_path:string|null};
type Catalog={store:{title:string;description:string;accent_color:string;slug:string};products:Product[]};
const money=(c:number)=>new Intl.NumberFormat('en-PH',{style:'currency',currency:'PHP'}).format(c/100);
export default function Storefront({slug}:{slug:string}){
 const [catalog,setCatalog]=useState<Catalog|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState(''),[query,setQuery]=useState('');
 const url=import.meta.env.VITE_SUPABASE_URL as string|undefined,key=import.meta.env.VITE_SUPABASE_ANON_KEY as string|undefined;
 useEffect(()=>{let active=true;setLoading(true);setError('');setCatalog(null);
  if(!url||!key){setError('Storefront unavailable');setLoading(false);return}
  const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
  void client.rpc('public_storefront',{p_slug:slug}).then(({data,error})=>{if(!active)return;if(error)setError('Storefront temporarily unavailable');else if(!data)setError('This store is not currently available online');else setCatalog(data as Catalog);setLoading(false)});
  return()=>{active=false};
 },[slug,url,key]);
 const items=useMemo(()=>catalog?.products.filter(p=>p.name.toLowerCase().includes(query.toLowerCase()))??[],[catalog,query]);
 return <main style={{minHeight:'100vh',background:'#f8fafc',color:'#0f172a',fontFamily:'system-ui,sans-serif'}}>
  <div style={{maxWidth:1000,margin:'auto',padding:'28px 18px'}}>
   {loading?<p role="status">Loading storefront…</p>:error?<section><h1>Store unavailable</h1><p role="alert">{error}</p></section>:catalog&&<>
    <header style={{borderRadius:18,background:catalog.store.accent_color,color:'white',padding:'30px 24px'}}>
     <small>Powered by TindaTinda</small><h1 style={{margin:'8px 0'}}>{catalog.store.title}</h1><p>{catalog.store.description}</p>
    </header>
    <section style={{marginTop:24}}>
     <label htmlFor="product-search" style={{display:'block',marginBottom:8,fontWeight:600}}>Browse products</label>
     <input id="product-search" type="search" placeholder="Search products…" value={query} onChange={e=>setQuery(e.target.value)} style={{width:'100%',padding:13,border:'1px solid #cbd5e1',borderRadius:10,background:'white',color:'#0f172a'}}/>
     <p style={{color:'#475569'}}>Prices and availability may change. Visit the store to purchase. Online checkout is coming later.</p>
     <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(190px,1fr))',gap:16}}>
      {items.map(p=><article key={p.id} style={{border:'1px solid #e2e8f0',borderRadius:14,padding:16,background:'white'}}>
       {p.image_path&&url&&<img src={url+'/storage/v1/object/public/product-images/'+p.image_path.split('/').map(encodeURIComponent).join('/')} alt={p.name} loading="lazy" style={{width:'100%',height:150,objectFit:'contain'}}/>}
       <h2 style={{fontSize:17}}>{p.name}</h2><strong>{money(p.price_cents)}</strong><p style={{color:p.available?'#166534':'#991b1b'}}>{p.available?'Available':'Out of stock'}</p>
      </article>)}
     </div>
     {items.length===0&&<p>No published products match your search.</p>}
    </section>
   </>}
  </div>
 </main>;
}
