"use client";
import {useEffect,useState} from "react";
import {createClient} from "@/utils/supabase/client";
type Row={gym_id:string;gym_name:string;owner_email:string;transaction_reference:string|null;receipt_url:string|null;submitted_at:string|null;receipt_view_url?:string|null};
export default function SubscriptionApprovals(){
 const db=createClient();const [rows,setRows]=useState<Row[]>([]);const [err,setErr]=useState("");const [msg,setMsg]=useState("");const [busy,setBusy]=useState(true);
 async function load(){
  setBusy(true);const {data:{user}}=await db.auth.getUser();
  if(user?.email?.toLowerCase()!=="growwithahmad5@gmail.com"){setErr("Access denied.");setBusy(false);return;}
  const {data,error}=await db.rpc("gympilot_admin_pending_subscriptions");
  if(error){setErr(error.message);setBusy(false);return;}
  const prepared=await Promise.all((data||[]).map(async (r:Row)=>{
   if(!r.receipt_url)return {...r,receipt_view_url:null};
   if(r.receipt_url.startsWith("https://")||r.receipt_url.startsWith("http://"))return {...r,receipt_view_url:r.receipt_url};
   const {data:signed}=await db.storage.from("gym-subscription-receipts").createSignedUrl(r.receipt_url,600);
   return {...r,receipt_view_url:signed?.signedUrl||null};
  }));
  setRows(prepared);setBusy(false);
 }
 useEffect(()=>{load();},[]);
 async function approve(id:string){
  setErr("");const {data,error}=await db.rpc("gympilot_admin_approve_subscription",{target_gym_id:id});
  if(error)setErr(error.message);else{setMsg("Activated for 30 days until "+new Date(data).toLocaleString());await load();}
 }
 return <section className="space-y-5 text-white"><h1 className="text-3xl font-black">Subscription approvals</h1><p className="text-sm text-white/50">Verify each Meezan transfer and receipt before approving Rs. 4,000.</p>{err&&<p className="text-red-400">{err}</p>}{msg&&<p className="text-[#c8ff00]">{msg}</p>}{busy?<p>Loading...</p>:rows.length===0?<p className="rounded-xl border border-white/10 p-6 text-white/50">No pending transfers.</p>:rows.map(r=><article key={r.gym_id} className="rounded-2xl border border-white/10 bg-[#171b14] p-5"><h2 className="font-bold">{r.gym_name}</h2><p className="text-sm text-white/50">{r.owner_email}</p><p className="mt-3 text-sm">Transaction: {r.transaction_reference||"—"}</p>{r.receipt_view_url?<a className="mt-2 block text-sm text-[#c8ff00] underline" href={r.receipt_view_url} target="_blank" rel="noreferrer">View payment screenshot / receipt</a>:<p className="mt-2 text-xs text-white/40">No receipt uploaded.</p>}<button onClick={()=>approve(r.gym_id)} className="mt-4 rounded-xl bg-[#c8ff00] px-5 py-3 text-sm font-black text-black">Approve · Activate 30 days</button></article>)}</section>;
}
