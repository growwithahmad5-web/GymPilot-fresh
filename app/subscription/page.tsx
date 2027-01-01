"use client";
import {useEffect,useState} from "react";
import {useRouter} from "next/navigation";
import {createClient} from "@/utils/supabase/client";
export default function SubscriptionPage(){
 const db=createClient(),router=useRouter();
 const [gym,setGym]=useState("");const [status,setStatus]=useState("inactive");const [expiry,setExpiry]=useState("");
 const [ref,setRef]=useState("");const [receipt,setReceipt]=useState("");const [busy,setBusy]=useState(true);
 const [saving,setSaving]=useState(false);const [msg,setMsg]=useState("");const [err,setErr]=useState("");
 useEffect(()=>{(async()=>{
  const {data:{user}}=await db.auth.getUser();if(!user){router.replace("/login");return;}
  const {data:p,error:pe}=await db.from("profiles").select("gym_id,role").eq("user_id",user.id).maybeSingle();
  if(pe||!p?.gym_id||p.role!=="owner"){setErr(pe?.message||"Only the gym owner can manage billing.");setBusy(false);return;}
  setGym(p.gym_id);
  const {data:s,error}=await db.from("gym_subscriptions").select("status,expires_at,transaction_reference,receipt_url").eq("gym_id",p.gym_id).maybeSingle();
  if(error)setErr(error.message);if(s){setStatus(s.status);setExpiry(s.expires_at||"");setRef(s.transaction_reference||"");setReceipt(s.receipt_url||"");}
  setBusy(false);
 })();},[router]);
 async function submit(e:React.FormEvent){
  e.preventDefault();if(!gym||!ref.trim())return;setSaving(true);setErr("");setMsg("");
  const {error}=await db.from("gym_subscriptions").upsert({gym_id:gym,plan_name:"GymPilot Monthly",amount_pkr:4000,status:"pending",starts_at:null,expires_at:null,payment_method:"Meezan Bank Transfer",transaction_reference:ref.trim(),receipt_url:receipt.trim()||null,submitted_at:new Date().toISOString(),approved_at:null,updated_at:new Date().toISOString()},{onConflict:"gym_id"});
  if(error)setErr(error.message);else{setStatus("pending");setExpiry("");setMsg("Payment submitted. Access activates only after GymPilot verifies the transfer.");}
  setSaving(false);
 }
 const expired=status==="active"&&!!expiry&&new Date(expiry).getTime()<=Date.now();
 const active=status==="active"&&!!expiry&&!expired;
 const shownStatus=expired?"expired":status;
 if(busy)return <p className="text-white/60">Loading billing...</p>;
 return <section className="mx-auto max-w-2xl space-y-6 text-white">
  <div><p className="text-[10px] font-black tracking-[.25em] text-[#c8ff00]">ACCOUNT / BILLING</p><h1 className="mt-2 text-3xl font-black">GymPilot Subscription</h1><p className="mt-2 text-sm text-white/50">Keep your gym workspace running.</p></div>
  <div className="rounded-3xl border border-[#c8ff00]/20 bg-[#171b14] p-7"><p className="text-xs font-bold uppercase tracking-widest text-[#c8ff00]">Monthly plan</p><p className="mt-3 text-5xl font-black">Rs. 4,000</p><p className="mt-1 text-sm text-white/45">30 days access · renew every 30 days</p><div className="mt-6 grid gap-2 text-sm text-white/65 sm:grid-cols-2"><p>✓ Members and memberships</p><p>✓ QR and manual attendance</p><p>✓ Payments and staff</p><p>✓ Reports and analytics</p></div></div>
  <div className="rounded-2xl border border-white/10 bg-[#171b14] p-6"><h2 className="text-lg font-bold">Meezan Bank transfer</h2><p className="mt-2 text-sm leading-6 text-white/50">Transfer Rs. 4,000 to the GymPilot Meezan account when account details are provided. Submit the transaction reference and receipt link. Your 30 days start only after manual verification and approval.</p>
   <p className="mt-4 rounded-xl bg-black/25 p-3 text-sm">Status: <strong className="capitalize text-[#c8ff00]">{shownStatus}</strong>{expiry?<span className="mt-1 block text-white/50">Expires: {new Date(expiry).toLocaleString("en-PK")}</span>:null}</p>
   {status==="pending"&&<p className="mt-3 text-sm text-amber-300">Payment is waiting for GymPilot admin verification.</p>}
   <form onSubmit={submit} className="mt-5 space-y-4"><div><label className="mb-2 block text-xs font-bold text-white/65">Transaction reference *</label><input required value={ref} onChange={e=>setRef(e.target.value)} placeholder="Bank transfer ID" className="w-full rounded-xl border border-white/10 bg-black/30 p-3 text-white"/></div>
    <div><label className="mb-2 block text-xs font-bold text-white/65">Receipt link (optional)</label><input type="url" value={receipt} onChange={e=>setReceipt(e.target.value)} placeholder="Paste receipt image link" className="w-full rounded-xl border border-white/10 bg-black/30 p-3 text-white"/></div>
    {err&&<p className="text-sm text-red-400">{err}</p>}{msg&&<p className="text-sm text-[#c8ff00]">{msg}</p>}
    <button disabled={saving||active||!ref.trim()} className="w-full rounded-xl bg-[#c8ff00] p-3 font-black text-[#11150b] disabled:opacity-50">{saving?"Submitting...":status==="pending"?"Resubmit transfer details":"Submit bank transfer"}</button>
   </form>
  </div>
 </section>;
}