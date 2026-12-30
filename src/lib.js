import {useEffect,useState} from 'react'
import {createClient} from '@supabase/supabase-js'
export const db=createClient(import.meta.env.VITE_SUPABASE_URL,import.meta.env.VITE_SUPABASE_ANON_KEY)
export const cover=p=>p?db.storage.from('covers').getPublicUrl(p).data.publicUrl:null
export const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(n||0)
export const must=({data,error})=>{if(error)throw error;return data}
export function useUser(){const[u,set]=useState();useEffect(()=>{const{data}=db.auth.onAuthStateChange((_,s)=>set(s?.user??null));return()=>data.subscription.unsubscribe()},[]);return u}
