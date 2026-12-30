import React,{useEffect,useState} from 'react'
import {db,money,must} from './lib'

export default function Reports(){const[d,setD]=useState(),[q,setQ]=useState(''),[prov,setProv]=useState(''),[msg,setMsg]=useState('')
 const load=async()=>{try{
  const get=async(t,sel='*')=>must(await db.from(t).select(sel).order('created_at',{ascending:false}).limit(1000))
  setD({users:await get('profiles'),sales:(await get('purchases','*,ebooks(title)')).filter(s=>s.status==='paid'),log:await get('audit_logs'),books:(await get('ebooks','id,created_at')).length})
 }catch(e){setMsg(e.message)}}
 useEffect(()=>{load()},[])
 if(!d)return <p>{msg||'Loading…'}</p>
 const sum=a=>a.reduce((t,s)=>t+Number(s.amount),0),month=new Date().toISOString().slice(0,7)
 const top=Object.entries(d.sales.reduce((m,s)=>({...m,[s.ebooks?.title]:(m[s.ebooks?.title]||0)+1}),{})).sort((a,b)=>b[1]-a[1]).slice(0,5)
 const h=t=><h2 className="pt-6 font-serif text-2xl">{t}</h2>
 return <div className="mb-8"><div className="grid grid-cols-2 gap-3 md:grid-cols-5">{[['Users',d.users.length],['Ebooks',d.books],['Purchases',d.sales.length],['Revenue',money(sum(d.sales))],['This month',money(sum(d.sales.filter(s=>s.paid_at?.startsWith(month))))]].map(([k,v])=><div key={k} className="rounded-lg border p-3"><p className="opacity-70">{k}</p><p className="text-2xl">{v}</p></div>)}</div>
  {h('Popular ebooks')}{top.map(([t,n])=><p key={t}>{t}: {n}</p>)}
  {h('Recent purchases')}{d.sales.slice(0,5).map(s=><p key={s.id}>{s.ebooks?.title} · {money(s.amount)} · {new Date(s.created_at).toLocaleDateString()}</p>)}
  {h('Users')}<div className="flex gap-2"><input className="field" placeholder="Search name or email" value={q} onChange={e=>setQ(e.target.value)}/><select className="field !w-40" value={prov} onChange={e=>setProv(e.target.value)}><option value="">All logins</option>{['email','google','facebook','github','azure'].map(p=><option key={p}>{p}</option>)}</select></div><p>{msg}</p>
  <div className="max-h-72 overflow-auto">{d.users.filter(u=>`${u.full_name} ${u.email}`.toLowerCase().includes(q.toLowerCase())&&(!prov||u.provider===prov)).map(u=><p key={u.id}>{u.email} · {u.provider} · joined {new Date(u.created_at).toLocaleDateString()} · {u.suspended?'Suspended':'Active'} {u.role!=='admin'&&<button onClick={async()=>{const{error}=await db.rpc('set_suspended',{target:u.id,value:!u.suspended});error?setMsg(error.message):load()}}>{u.suspended?'Reactivate':'Suspend'}</button>}</p>)}</div>
  {h('Admin activity')}<div className="max-h-48 overflow-auto">{d.log.map(l=><p key={l.id}>{new Date(l.created_at).toLocaleString()} · {l.action} · {l.table_name}</p>)}</div></div>}
