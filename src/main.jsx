import React,{useEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {BrowserRouter,Routes,Route,Link,useParams} from 'react-router-dom'
import {db,cover,money} from './lib'
import Admin from './admin'
import Account,{Login} from './account'
import Actions from './actions'
import './index.css'

export function Detail({b,src,children}){return <article className="grid gap-8 md:grid-cols-[280px_1fr]">
 {src?<img src={src} alt={b.title} className="w-full rounded-lg shadow-xl"/>:<div className="aspect-[2/3] rounded-lg bg-stone-500/20"/>}
 <div><h1 className="font-serif text-4xl">{b.title||'Untitled'}</h1><p className="opacity-70">by {b.author} · PDF</p>
 <p className="my-4 text-2xl">{money(b.price)}</p><p className="mb-6 whitespace-pre-wrap">{b.description}</p>
 {b.purchase_url?.startsWith('https://')?<a className="btn" href={b.purchase_url} target="_blank" rel="noopener noreferrer">Buy now</a>:!b.pdf_path&&<span>Not on sale yet</span>}{children}</div></article>}

function Store(){const[list,set]=useState(),[q,setQ]=useState(''),[sort,setSort]=useState('new'),[err,setErr]=useState('')
 useEffect(()=>{db.from('ebooks').select('*,ebook_categories(name)').eq('status','published').order('created_at',{ascending:false}).then(({data,error})=>error?setErr(error.message):set(data))},[])
 if(err)return <p role="alert">{err}</p>
 if(!list)return <p>Loading…</p>
 const shown=list.filter(b=>`${b.title} ${b.author} ${b.ebook_categories?.name}`.toLowerCase().includes(q.toLowerCase()))
 if(sort==='price')shown.sort((a,b)=>a.price-b.price)
 return <><div className="mb-6 flex gap-2"><input className="field" placeholder="Search title, author or category" value={q} onChange={e=>setQ(e.target.value)}/>
 <select className="field !w-40" value={sort} onChange={e=>setSort(e.target.value)}><option value="new">Newest</option><option value="price">Price</option></select></div>
 {!shown.length&&<p>No ebooks found.</p>}
 <div className="grid grid-cols-2 gap-6 md:grid-cols-4">{shown.map(b=><Link key={b.id} to={`/book/${b.slug}`} className="transition hover:-translate-y-1">
 <img src={cover(b.cover_path)} alt="" className="aspect-[2/3] w-full rounded-lg object-cover shadow"/><h2 className="mt-2 font-serif text-lg">{b.title}</h2><p className="text-sm opacity-70">{b.author} · {b.ebook_categories?.name}</p><p>{money(b.price)}</p></Link>)}</div></>}

function Book(){const{slug}=useParams(),[b,set]=useState()
 useEffect(()=>{db.from('ebooks').select('*').eq('slug',slug).eq('status','published').maybeSingle().then(({data})=>set(data))},[slug])
 return b===undefined?<p>Loading…</p>:b?<Detail b={b} src={cover(b.cover_path)}><Actions b={b}/></Detail>:<p>Ebook not found.</p>}

createRoot(document.getElementById('root')).render(<BrowserRouter><header className="mx-auto flex max-w-5xl justify-between p-4"><Link to="/" className="font-serif text-2xl">Bookstore</Link><nav className="space-x-4"><Link to="/account">My account</Link><Link to="/admin">Admin</Link></nav></header>
<main className="mx-auto max-w-5xl p-4"><Routes><Route path="/" element={<Store/>}/><Route path="/book/:slug" element={<Book/>}/><Route path="/account" element={<Account/>}/><Route path="/login" element={<Account/>}/><Route path="/admin" element={<Admin/>}/></Routes></main></BrowserRouter>)
