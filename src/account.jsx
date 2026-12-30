import React,{useEffect,useState} from 'react'
import {Link} from 'react-router-dom'
import {db,must,useUser} from './lib'

export function Login(){const[msg,setMsg]=useState('')
 const redirectTo=location.origin+'/account'
 const show=(error,ok='')=>setMsg(error?.message||ok)
 async function submit(e){e.preventDefault();const f=Object.fromEntries(new FormData(e.target)),mode=e.nativeEvent.submitter.value
  if(mode==='up'){const{error}=await db.auth.signUp({...f,options:{emailRedirectTo:redirectTo}});show(error,'Check your email to verify.')}
  else{const{error}=await db.auth.signInWithPassword(f);show(error)}}
 return <div className="mx-auto max-w-sm space-y-3">
  {[['google','Google'],['facebook','Facebook'],['github','GitHub'],['azure','Microsoft']].map(([p,n])=><button key={p} className="field" onClick={async()=>show((await db.auth.signInWithOAuth({provider:p,options:{redirectTo,scopes:p==='azure'?'email':undefined}})).error)}>Continue with {n}</button>)}
  <button className="field" disabled>Instagram (unavailable)</button>
  <form onSubmit={submit} className="space-y-3"><input id="email" className="field" name="email" type="email" placeholder="Email" required/><input className="field" name="password" type="password" placeholder="Password" minLength={8} required/>
  <button className="btn" value="in">Log in</button> <button value="up">Register</button></form>
  <button onClick={async()=>{const email=document.getElementById('email').value;if(!email)return setMsg('Enter your email first.');show((await db.auth.resetPasswordForEmail(email,{redirectTo})).error,'Reset link sent.')}}>Forgot password?</button><p role="status">{msg}</p></div>}

export default function Account(){const user=useUser(),[d,setD]=useState(),[ids,setIds]=useState([]),[msg,setMsg]=useState(''),[pw,setPw]=useState('')
 const load=async()=>{try{
  const q=async t=>must(await db.from(t).select('*,ebooks(title,slug,pdf_path)').eq('user_id',user.id))
  const bought=(await q('purchases')).filter(p=>p.status==='paid')
  setD({bought,wish:await q('wishlist'),reviews:await q('reviews')});setIds(must(await db.auth.getUserIdentities()).identities)
 }catch(e){setMsg(e.message)}}
 useEffect(()=>{if(user)load()},[user?.id])
 if(user===undefined)return <p>Loading…</p>
 if(!user)return <Login/>
 const download=async path=>{const{data,error}=await db.storage.from('books').createSignedUrl(path,60,{download:true});error?setMsg(error.message):location.assign(data.signedUrl)}
 const list=(title,rows,extra)=><section><h2 className="font-serif text-2xl">{title}</h2>{!rows?.length&&<p>Nothing yet.</p>}{rows?.map(r=><p key={r.ebook_id+title}>{r.ebooks?<Link to={`/book/${r.ebooks.slug}`}>{r.ebooks.title}</Link>:'Unavailable ebook'} {extra?.(r)}</p>)}</section>
 return <div className="space-y-6"><p>{user.email} · <button onClick={()=>db.auth.signOut()}>Log out</button></p><p role="status">{msg}</p>
  {list('My ebooks',d?.bought,r=>r.ebooks?.pdf_path&&<button className="btn" onClick={()=>download(r.ebooks.pdf_path)}>Download</button>)}
  {list('Wishlist',d?.wish)}{list('My reviews',d?.reviews,r=>`· ${r.rating}/5 ${r.comment||''}`)}
  <section><h2 className="font-serif text-2xl">Connected logins</h2>{ids.map(i=><p key={i.identity_id}>{i.provider} {ids.length>1&&<button onClick={async()=>{const{error}=await db.auth.unlinkIdentity(i);error?setMsg(error.message):load()}}>Disconnect</button>}</p>)}
  {['google','facebook','github','azure'].filter(p=>!ids.some(i=>i.provider===p)).map(p=><button key={p} className="mr-3" onClick={async()=>{const{error}=await db.auth.linkIdentity({provider:p,options:{redirectTo:location.href}});if(error)setMsg(error.message)}}>Connect {p==='azure'?'microsoft':p}</button>)}</section>
  <section className="flex max-w-sm gap-2"><input className="field" type="password" placeholder="New password" value={pw} onChange={e=>setPw(e.target.value)}/><button className="btn" onClick={async()=>{const{error}=await db.auth.updateUser({password:pw});setMsg(error?.message||'Password changed.');setPw('')}}>Change</button></section></div>}
