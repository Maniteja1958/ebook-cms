import os, razorpay
from datetime import datetime, timezone
from fastapi import FastAPI, Header, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from supabase import create_client
E=os.environ
sb=create_client(E['SUPABASE_URL'],E['SUPABASE_SERVICE_ROLE_KEY'])
rz=razorpay.Client(auth=(E['RAZORPAY_KEY_ID'],E['RAZORPAY_KEY_SECRET']))
app=FastAPI()
app.add_middleware(CORSMiddleware,allow_origins=[E['FRONTEND_URL']],allow_methods=['POST'],allow_headers=['Authorization','Content-Type'])

def paid(order_id):
    sb.table('purchases').update({'status':'paid','paid_at':datetime.now(timezone.utc).isoformat()}).eq('order_id',order_id).eq('status','created').execute()

@app.post('/verify')
async def verify(request:Request):
    d=await request.json()
    try:
        rz.utility.verify_payment_signature({k:d[k] for k in ('razorpay_order_id','razorpay_payment_id','razorpay_signature')})
    except Exception: raise HTTPException(400,'Payment could not be verified')
    if rz.order.fetch(d['razorpay_order_id'])['status']!='paid': raise HTTPException(409,'Payment not captured yet')
    paid(d['razorpay_order_id'])
    return {'ok':True}

@app.post('/order/{book_id}')
def order(book_id:str, authorization:str=Header('')):
    try: user=sb.auth.get_user(authorization.removeprefix('Bearer ')).user
    except Exception: raise HTTPException(401,'Please log in')
    if not user: raise HTTPException(401,'Please log in')
    if not sb.table('profiles').select('id').eq('id',user.id).eq('suspended',False).execute().data: raise HTTPException(403,'Account suspended')
    books=sb.table('ebooks').select('*').eq('id',book_id).eq('status','published').execute().data
    if not books or not books[0]['pdf_path'] or books[0]['purchase_url']: raise HTTPException(400,'Not sold here')
    if sb.table('purchases').select('id').eq('user_id',user.id).eq('ebook_id',book_id).eq('status','paid').execute().data: raise HTTPException(409,'Already in your library')
    price=float(books[0]['price'])
    if price<1: raise HTTPException(400,'Price must be at least ₹1')
    o=rz.order.create({'amount':round(price*100),'currency':'INR'})
    sb.table('purchases').insert({'user_id':user.id,'ebook_id':book_id,'amount':price,'order_id':o['id']}).execute()
    return {'key':E['RAZORPAY_KEY_ID'],'order_id':o['id'],'amount':o['amount']}

@app.post('/webhook')
async def webhook(request:Request, x_razorpay_signature:str=Header('')):
    body=(await request.body()).decode()
    try: rz.utility.verify_webhook_signature(body,x_razorpay_signature,E['RAZORPAY_WEBHOOK_SECRET'])
    except Exception: raise HTTPException(400,'Bad signature')
    data=await request.json()
    if data['event']=='order.paid':
        o=data['payload']['order']['entity']
        paid(o['id'])
    return {'ok':True}
