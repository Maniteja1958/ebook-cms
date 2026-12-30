import React,{useEffect,useState} from 'react'
import {db,cover,money,must} from './lib'
import {Detail} from './main'
import {Login} from './account'
import Reports from './reports'

export default function Admin(){const[user,setUser]=useState(),[role,setRole]=useState(),[msg,setMsg]=useState('')
 useEffect(()=>{const{data}=db.auth.onAuthStateChange((_,s)=>setUser(s?.user??null));return()=>data.subscription.unsubscribe()},[])
 useEffect(()=>{if(user)db.from('profiles').select('role').eq('id',user.id).single().then(({data})=>setRole(data?.role))},[user])
 if(user===undefined)return <p>Loading…</p>
 if(!user)return <Login/>
 return <><button className="mb-4" onClick={()=>db.auth.signOut()}>Log out</button>{role==='admin'?<><Reports/><Dashboard/></>:<p>Admin access only.</p>}</>}

const blank={title:'',description:'',author:'',price:'',category_id:'',purchase_url:'',status:'draft'}
function Dashboard(){const[books,setBooks]=useState([]),[cats,setCats]=useState([]),[f,setF]=useState(blank),[img,setImg]=useState(),[pdf,setPdf]=useState(),[preview,setPreview]=useState(false),[busy,setBusy]=useState(false),[msg,setMsg]=useState(''),[cat,setCat]=useState(''),[key,setKey]=useState(0)
 const load=async()=>{try{setBooks(must(await db.from('ebooks').select('*').order('created_at',{ascending:false})));setCats(must(await db.from('ebook_categories').select('*').order('name')))}catch(e){setMsg(e.message)}}
 useEffect(()=>{load()},[])
 const reset=(b=blank)=>{setF({...b,category_id:b.category_id||'',purchase_url:b.purchase_url||''});setImg();setPdf();setPreview(false);setKey(k=>k+1)}
 const run=async(fn,ok)=>{setBusy(true);setMsg('');try{await fn();await load();setMsg(ok)}catch(e){setMsg(e.message)}setBusy(false)}
 const upload=async(bucket,file)=>{const path=`${crypto.randomUUID()}.${file.name.split('.').pop()}`;must(await db.storage.from(bucket).upload(path,file));return path}
 const save=status=>run(async()=>{
  if(!f.title.trim()||!f.author.trim()||f.price==='')throw Error('Title, author and price are required.')
  if(f.purchase_url&&!f.purchase_url.startsWith('https://'))throw Error('Purchase URL must start with https://')
  if(status==='published'&&(!(img||f.cover_path)||!(f.purchase_url||pdf||f.pdf_path)))throw Error('Publishing needs a cover, plus a purchase URL or a PDF.')
  const row={...f,status,category_id:f.category_id||null,purchase_url:f.purchase_url||null,updated_at:new Date().toISOString()}
  if(img)row.cover_path=await upload('covers',img)
  if(pdf)row.pdf_path=await upload('books',pdf)
  row.slug=f.slug||`${f.title.toLowerCase().replace(/[^a-z0-9]+/g,'-')}-${crypto.randomUUID().slice(0,6)}`
  must(await db.from('ebooks').upsert(row))
  if(img&&f.cover_path)await db.storage.from('covers').remove([f.cover_path])
  if(pdf&&f.pdf_path)await db.storage.from('books').remove([f.pdf_path])
  reset()},status==='published'?'Published.':'Saved as draft.')
 const del=b=>confirm(`Delete "${b.title}" permanently?`)&&run(async()=>{must(await db.from('ebooks').delete().eq('id',b.id));if(b.cover_path)await db.storage.from('covers').remove([b.cover_path]);if(b.pdf_path)await db.storage.from('books').remove([b.pdf_path]);if(f.id===b.id)reset()},'Deleted.')
 const field=(name,label,props)=><label className="block">{label}<input className="field" value={f[name]} onChange={e=>setF({...f,[name]:e.target.value})} {...props}/></label>
 return <div className="grid gap-8 md:grid-cols-2">
 <section key={key} className="space-y-3"><h2 className="font-serif text-2xl">{f.id?'Edit ebook':'Add ebook'}</h2>
  <label className="block">Cover image{f.cover_path&&!img&&<img src={cover(f.cover_path)} alt="" className="w-20"/>}<input className="field" type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setImg(e.target.files[0])}/></label>
  {field('title','Title')}{field('author','Author')}{field('price','Price (₹)',{type:'number',min:0,step:'0.01'})}
  <label className="block">Description<textarea className="field" rows="5" value={f.description} onChange={e=>setF({...f,description:e.target.value})}/></label>
  <label className="block">Category<select className="field" value={f.category_id} onChange={e=>setF({...f,category_id:e.target.value})}><option value="">None</option>{cats.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
  <label className="block">PDF (optional){f.pdf_path&&' · file saved'}<input className="field" type="file" accept="application/pdf" onChange={e=>setPdf(e.target.files[0])}/></label>
  {field('purchase_url','External purchase URL',{type:'url'})}
  <div className="flex flex-wrap gap-2"><button className="btn" disabled={busy} onClick={()=>save('published')}>{busy?'Working…':'Publish'}</button><button disabled={busy} onClick={()=>save('draft')}>{f.status==='published'?'Unpublish':'Save draft'}</button><button onClick={()=>setPreview(!preview)}>Preview</button><button onClick={()=>reset()}>Clear</button></div>
  <p role="status">{msg}</p></section>
 <section className="space-y-3"><h2 className="font-serif text-2xl">Your ebooks</h2>{!books.length&&<p>None yet.</p>}
  {books.map(b=><div key={b.id} className="flex items-center gap-3 border-b pb-2"><span className="flex-1">{b.title} · {money(b.price)} · {b.status}</span><button onClick={()=>reset(b)}>Edit</button><button disabled={busy} onClick={()=>del(b)}>Delete</button></div>)}
  <h2 className="pt-4 font-serif text-2xl">Categories</h2>
  <div className="flex gap-2"><input className="field" value={cat} onChange={e=>setCat(e.target.value)} placeholder="New category"/><button className="btn" onClick={()=>cat.trim()&&run(async()=>{must(await db.from('ebook_categories').insert({name:cat.trim()}));setCat('')},'Category added.')}>Add</button></div>
  {cats.map(c=><div key={c.id} className="flex justify-between">{c.name}<span className="space-x-3"><button onClick={()=>{const n=prompt('Rename category',c.name);n?.trim()&&run(async()=>must(await db.from('ebook_categories').update({name:n.trim()}).eq('id',c.id)),'Renamed.')}}>Rename</button><button onClick={()=>confirm(`Delete ${c.name}?`)&&run(async()=>must(await db.from('ebook_categories').delete().eq('id',c.id)),'Deleted.')}>Delete</button></span></div>)}
 </section>
 {preview&&<div className="rounded-xl border p-4 md:col-span-2"><Detail b={f} src={img?URL.createObjectURL(img):cover(f.cover_path)}/></div>}
 </div>}
