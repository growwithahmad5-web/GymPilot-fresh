"use client";
import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { BarChart3, Download, RefreshCw, Users, CreditCard, CalendarCheck, Clock3 } from "lucide-react";

type Payment = { id: string; amount: number; status: string; paid_at: string };
type Membership = { id: string; status: string; end_date: string };
type Attendance = { id: string; attendance_date: string };
type MonthlyFee = { member_id: string; fee_status: "PAID" | "UNPAID" };
function dateKey(d: Date) { return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; }
function money(n: number) { return `Rs ${n.toLocaleString("en-PK",{maximumFractionDigits:0})}`; }

export default function ReportsPage() {
 const supabase=createClient();
 const [members,setMembers]=useState<{id:string;status:string}[]>([]);
 const [payments,setPayments]=useState<Payment[]>([]);
 const [memberships,setMemberships]=useState<Membership[]>([]);
 const [attendance,setAttendance]=useState<Attendance[]>([]);
 const [monthlyFees,setMonthlyFees]=useState<MonthlyFee[]>([]);
 const [range,setRange]=useState("30");
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 async function loadData(){
  setLoading(true);setError("");
  const {data:{user}}=await supabase.auth.getUser();
  if(!user){setError("Please log in again to view reports.");setLoading(false);return;}
  const {data:profile,error:pe}=await supabase.from("profiles").select("gym_id").eq("user_id",user.id).maybeSingle();
  if(pe||!profile?.gym_id){setError(pe?.message||"Gym profile not found.");setLoading(false);return;}
  const [m,p,ms,a,f]=await Promise.all([
   supabase.from("members").select("id,status").eq("gym_id",profile.gym_id),
   supabase.from("payments").select("id,amount,status,paid_at").eq("gym_id",profile.gym_id).order("paid_at",{ascending:false}),
   supabase.from("memberships").select("id,status,end_date").eq("gym_id",profile.gym_id),
   supabase.from("attendance").select("id,attendance_date").eq("gym_id",profile.gym_id),
   supabase.from("member_monthly_fee_status").select("member_id,fee_status").eq("gym_id",profile.gym_id)
  ]);
  const e=m.error||p.error||ms.error||a.error||f.error;if(e)setError(e.message);
  setMembers(m.data||[]);setPayments((p.data||[]) as Payment[]);setMemberships((ms.data||[]) as Membership[]);setAttendance((a.data||[]) as Attendance[]);setMonthlyFees((f.data||[]) as MonthlyFee[]);
  setLoading(false);
 }
 useEffect(()=>{loadData();},[]);
 const today=dateKey(new Date());
 const startDate=useMemo(()=>{const d=new Date();d.setDate(d.getDate()-Number(range)+1);return dateKey(d);},[range]);
 const inPayments=payments.filter(p=>p.paid_at?.slice(0,10)>=startDate&&p.paid_at?.slice(0,10)<=today);
 const inAttendance=attendance.filter(a=>a.attendance_date>=startDate&&a.attendance_date<=today);
 const collected=inPayments.filter(p=>p.status==="paid").reduce((s,p)=>s+Number(p.amount||0),0);
 const pending=inPayments.filter(p=>p.status==="pending").reduce((s,p)=>s+Number(p.amount||0),0);
 const activeMembers=members.filter(m=>m.status==="active").length;
 const activeMemberships=memberships.filter(m=>m.status==="active"&&m.end_date>=today).length;
 const feePaid=monthlyFees.filter(f=>f.fee_status==="PAID").length;
 const feeUnpaid=monthlyFees.filter(f=>f.fee_status==="UNPAID").length;
 const chart=useMemo(()=>{
  const list:{key:string;label:string;total:number}[]=[];const now=new Date();
  for(let i=5;i>=0;i--){const d=new Date(now.getFullYear(),now.getMonth()-i,1);list.push({key:`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`,label:d.toLocaleDateString("en-PK",{month:"short"}),total:0});}
  payments.filter(p=>p.status==="paid"&&p.paid_at).forEach(p=>{const x=list.find(v=>v.key===p.paid_at.slice(0,7));if(x)x.total+=Number(p.amount||0);});return list;
 },[payments]);
 const max=Math.max(...chart.map(x=>x.total),1);
 function exportCsv(){
  const rows=[["Report","Value"],["Total members",String(members.length)],["Active members",String(activeMembers)],["Active memberships",String(activeMemberships)],[`Collected last ${range} days (PKR)`,String(collected)],[`Pending last ${range} days (PKR)`,String(pending)],[`Attendance check-ins last ${range} days`,String(inAttendance.length)],["Members PAID this month",String(feePaid)],["Members UNPAID this month",String(feeUnpaid)],[],["Month","Collected (PKR)"],...chart.map(x=>[x.key,String(x.total)])];
  const csv=rows.map(r=>r.map(c=>`"${String(c??"").replace(/"/g,'""')}"`).join(",")).join("\n");
  const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8;"}));const a=document.createElement("a");a.href=url;a.download="gympilot-report.csv";a.click();URL.revokeObjectURL(url);
 }
 const stats=[
  {label:"Total Members",value:members.length.toLocaleString("en-PK"),hint:`${activeMembers} active members`,Icon:Users},
  {label:"Active Memberships",value:activeMemberships.toLocaleString("en-PK"),hint:"Not yet expired",Icon:CalendarCheck},
  {label:"Collected Revenue",value:money(collected),hint:`Last ${range} days · paid only`,Icon:CreditCard},
  {label:"Pending Payments",value:money(pending),hint:`Last ${range} days`,Icon:Clock3},
  {label:"Member Fees PAID",value:feePaid.toLocaleString("en-PK"),hint:"Current month",Icon:CreditCard},
  {label:"Member Fees UNPAID",value:feeUnpaid.toLocaleString("en-PK"),hint:"Current month",Icon:Clock3}
 ];
 return <main className="space-y-6">
  <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-semibold text-slate-500">GYM PERFORMANCE</p><h1 className="mt-1 flex items-center gap-3 text-3xl font-bold text-slate-900"><BarChart3 className="text-blue-600"/>Reports & Analytics</h1><p className="mt-2 text-slate-600">Track your gym’s members, revenue and attendance.</p></div><div className="flex gap-2"><button onClick={exportCsv} disabled={loading} className="flex items-center gap-2 rounded-xl border bg-white px-4 py-3 text-sm font-semibold text-slate-700 disabled:opacity-50"><Download size={17}/>Export CSV</button><button onClick={loadData} disabled={loading} className="rounded-xl border bg-white p-3 text-slate-700" aria-label="Refresh"><RefreshCw size={18}/></button></div></div>
  {error&&<p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-white p-4"><div><p className="font-semibold text-slate-900">Reporting period</p><p className="text-sm text-slate-500">Revenue and attendance totals</p></div><select value={range} onChange={e=>setRange(e.target.value)} className="rounded-lg border bg-white px-3 py-2 text-sm text-slate-900"><option value="30">Last 30 days</option><option value="90">Last 90 days</option><option value="180">Last 180 days</option></select></div>
  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{stats.map(s=><article key={s.label} className="rounded-2xl border bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><p className="text-sm text-slate-500">{s.label}</p><span className="rounded-xl bg-blue-50 p-2 text-blue-600"><s.Icon size={19}/></span></div><p className="mt-3 text-2xl font-bold text-slate-900">{loading?"—":s.value}</p><p className="mt-1 text-xs text-slate-500">{s.hint}</p></article>)}</div>
  <section className="rounded-2xl border bg-white p-5 shadow-sm"><h2 className="text-lg font-bold text-slate-900">Monthly Revenue</h2><p className="mb-5 text-sm text-slate-500">Paid payments · last 6 months</p>{loading?<p className="py-10 text-center text-slate-500">Loading revenue...</p>:<div className="space-y-4">{chart.map(x=><div key={x.key} className="grid grid-cols-[42px_1fr_105px] items-center gap-3"><span className="text-sm font-medium text-slate-500">{x.label}</span><div className="h-7 overflow-hidden rounded-md bg-slate-100"><div className="h-full rounded-md bg-blue-600" style={{width:`${x.total?Math.max(3,x.total/max*100):0}%`}}/></div><span className="text-right text-sm font-semibold text-slate-800">{money(x.total)}</span></div>)}</div>}</section>
  <div className="grid gap-4 lg:grid-cols-2"><section className="rounded-2xl border bg-white p-5 shadow-sm"><h2 className="text-lg font-bold text-slate-900">Attendance Overview</h2><p className="mt-1 text-sm text-slate-500">Check-ins in the selected period</p><p className="mt-4 text-3xl font-bold text-slate-900">{loading?"—":inAttendance.length.toLocaleString("en-PK")}</p><p className="mt-1 text-sm text-slate-500">Total recorded visits</p></section><section className="rounded-2xl border bg-white p-5 shadow-sm"><h2 className="text-lg font-bold text-slate-900">Membership Health</h2><p className="mt-1 text-sm text-slate-500">Current membership status</p><div className="mt-4 flex items-end gap-3"><p className="text-3xl font-bold text-slate-900">{loading?"—":activeMemberships}</p><p className="pb-1 text-sm text-slate-500">active memberships</p></div><p className="mt-2 text-sm text-slate-500">{memberships.filter(m=>m.status==="active"&&m.end_date<today).length} active records past their expiry date</p></section></div>
  {!loading&&!members.length&&<p className="rounded-xl border border-dashed p-8 text-center text-slate-500">No gym data yet. Add members, memberships and payments to see your reports.</p>}
 </main>;
}
