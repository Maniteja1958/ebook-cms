import React,{useEffect,useState} from 'react'
import {Link} from 'react-router-dom'
import {db,useUser} from './lib'

export default function Actions({b}){const user=useUser(),[msg,setMsg]=useState(''),[reviews,setR]=useState([]),[busy,setBusy]=useState(false)
 const load=()=>db.from('reviews').select('*').eq('ebook_id',b.id).then(({data})=>setR(data||[]))
 useEffect(()=>{load()},[b.id])
 async function buy(){setBusy(true);setMsg('');try{
  const{data}=await db.auth.getSession()
  const res=await fetch(`${import.meta.env.VITE_API_URL}/order/${b.id}`,{method:'POST',headers:{Authorization:`Bearer ${data.session.access_token}`}})
  const o=await res.json();if(!res.ok)throw Error(o.detail)
  new window.Razorpay({...o,currency:'INR',name:'Bookstore',description:b.title,handler:async r=>{try{const v=await fetch(`${import.meta.env.VITE_API_URL}/verify`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(r)})
    setMsg(v.ok?'Payment confirmed. Your ebook is in My account.':'Payment received; confirmation is pending. Check My account shortly.')}catch{setMsg('Payment received; confirmation is pending. Check My account shortly.')}}}).open()
 }catch(e){setMsg(e.message)}setBusy(false)}
 async function review(e){e.preventDefault();const f=Object.fromEntries(new FormData(e.target))
  const{error}=await db.from('reviews').upsert({...f,ebook_id:b.id,user_id:user.id});setMsg(error?'Only buyers on this site can review.':'Review saved.');load()}
 return <div className="space-y-3">{!user?<Link className="btn" to="/login">Log in to buy or save</Link>:<div className="flex gap-3">
  {!b.purchase_url&&b.pdf_path&&<button className="btn" disabled={busy} onClick={buy}>Buy now</button>}
  <button onClick={async()=>{const{error}=await db.from('wishlist').upsert({ebook_id:b.id,user_id:user.id});setMsg(error?.message||'Added to wishlist.')}}>Add to wishlist</button></div>}
  <p role="status">{msg}</p><h2 className="font-serif text-xl">Reviews</h2>{!reviews.length&&<p>No reviews yet.</p>}{reviews.map(r=><p key={r.user_id}>{r.rating}/5 {r.comment}</p>)}
  {user&&<form onSubmit={review} className="space-y-2"><input className="field" name="rating" type="number" min="1" max="5" placeholder="Rating 1–5" required/><textarea className="field" name="comment" maxLength="2000" placeholder="Your review"/><button className="btn">Save review</button></form>}</div>}
