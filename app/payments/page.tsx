
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import {
  CreditCard,
  RefreshCw,
  Search,
  Pencil,
  Printer,
  X,
} from "lucide-react";

type Member = {
  id: string;
  full_name: string;
  phone: string | null;
};

type Membership = { id: string; member_id: string; plan_id: string; start_date: string; end_date: string; status: string; plan_name: string; plan_price: number };

type Payment = {
  id: string;
  member_id: string;
  membership_id: string | null;
  amount: number;
  payment_method: string;
  status: string;
  paid_at: string;
  notes: string | null;
};

function memberMapForSelect(members: Member[], id: string) { return members.find(m => m.id === id)?.full_name || "Member"; }

function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function PaymentsPage() {
  const supabase = createClient();

  const [gymId, setGymId] = useState("");
  const [members, setMembers] = useState<Member[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [membershipId, setMembershipId] = useState("");
  const [memberId, setMemberId] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("cash");
  const [status, setStatus] = useState("paid");
  const [paymentDate, setPaymentDate] = useState(today());
  const [notes, setNotes] = useState("");
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [receiptPayment, setReceiptPayment] = useState<Payment | null>(null);

  async function loadData() {
    setLoading(true);
    setError("");

    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      setError("Please log in again.");
      setLoading(false);
      return;
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("gym_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (profileError || !profile?.gym_id) {
      setError(profileError?.message || "Gym profile not found.");
      setLoading(false);
      return;
    }

    setGymId(profile.gym_id);

    const [m, p, ms] = await Promise.all([
      supabase
        .from("members")
        .select("id,full_name,phone")
        .eq("gym_id", profile.gym_id)
        .order("full_name"),

      supabase
        .from("payments")
        .select("id,member_id,membership_id,amount,payment_method,status,paid_at,notes")
        .eq("gym_id", profile.gym_id)
        .order("paid_at", { ascending: false }),
      supabase
        .from("memberships")
        .select("id,member_id,plan_id,start_date,end_date,status,membership_plans(name,price)")
        .eq("gym_id", profile.gym_id)
        .order("created_at", { ascending: false }),
    ]);

    if (m.error) setError(m.error.message);
    else setMembers(m.data || []);

    if (p.error) setError(p.error.message);
    else setPayments(p.data || []);

    if (ms.error) setError(ms.error.message);
    else setMemberships((ms.data || []).map((item: any) => ({
      id: item.id, member_id: item.member_id, plan_id: item.plan_id,
      start_date: item.start_date, end_date: item.end_date, status: item.status,
      plan_name: item.membership_plans?.name || "Membership plan",
      plan_price: Number(item.membership_plans?.price || 0),
    })));

    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  function resetForm() {
    setMemberId("");
    setMembershipId("");
    setAmount("");
    setMethod("cash");
    setStatus("paid");
    setPaymentDate(today());
    setNotes("");
    setEditingId("");
  }

  async function savePayment(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!memberId || Number(amount) <= 0) {
      setError("Select a member and enter a valid amount.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    const paymentData = {
      gym_id: gymId,
      member_id: memberId,
      membership_id: membershipId || null,
      amount: Number(amount),
      payment_method: method,
      status,
      paid_at: new Date(`${paymentDate}T12:00:00`).toISOString(),
      notes: notes.trim() || null,
    };

    const result = editingId
      ? await supabase
          .from("payments")
          .update(paymentData)
          .eq("id", editingId)
          .eq("gym_id", gymId)
      : await supabase.from("payments").insert(paymentData);

    if (result.error) {
      setError(result.error.message);
    } else {
      setSuccess(editingId ? "Payment updated successfully!" : "Payment recorded successfully!");
      resetForm();
      await loadData();
    }

    setSaving(false);
  }

  function editPayment(payment: Payment) {
    setEditingId(payment.id);
    setMemberId(payment.member_id);
    setMembershipId(payment.membership_id || "");
    setAmount(String(payment.amount));
    setMethod(payment.payment_method);
    setStatus(payment.status);
    setPaymentDate(payment.paid_at.slice(0, 10));
    setNotes(payment.notes || "");
    setError("");
    setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const memberMap = new Map(members.map(m => [m.id, m]));

  const filteredPayments = payments.filter(p => {
    const member = memberMap.get(p.member_id);
    const query = search.toLowerCase();

    return (
      member?.full_name.toLowerCase().includes(query) ||
      member?.phone?.toLowerCase().includes(query) ||
      p.status.toLowerCase().includes(query)
    );
  });

  const paidTotal = payments
    .filter(p => p.status === "paid")
    .reduce((sum, p) => sum + Number(p.amount), 0);

  const pendingTotal = payments
    .filter(p => p.status === "pending")
    .reduce((sum, p) => sum + Number(p.amount), 0);

  const refundedTotal = payments
    .filter(p => p.status === "refunded")
    .reduce((sum, p) => sum + Number(p.amount), 0);

  const money = (value: number) =>
    `Rs ${value.toLocaleString("en-PK")}`;

  return (
    <main className="space-y-6">
      <div>
        <p className="text-sm font-semibold text-slate-500">
          GYM MANAGEMENT
        </p>
        <h1 className="mt-1 text-3xl font-bold text-slate-900">
          Payments
        </h1>
        <p className="mt-2 text-slate-600">
          Manage member payments and view payment history.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Total Collected</p>
          <h2 className="mt-2 text-2xl font-bold text-slate-900">
            {money(paidTotal)}
          </h2>
        </div>

        <div className="rounded-2xl border bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Pending Amount</p>
          <h2 className="mt-2 text-2xl font-bold text-amber-600">
            {money(pendingTotal)}
          </h2>
        </div>

        <div className="rounded-2xl border bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Refunded Amount</p>
          <h2 className="mt-2 text-2xl font-bold text-red-600">
            {money(refundedTotal)}
          </h2>
        </div>

        <div className="rounded-2xl border bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Total Records</p>
          <h2 className="mt-2 text-2xl font-bold text-slate-900">
            {payments.length}
          </h2>
        </div>
      </div>

      <form
        onSubmit={savePayment}
        className="space-y-4 rounded-2xl border bg-white p-5 shadow-sm"
      >
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <CreditCard size={20} />
            {editingId ? "Edit Payment" : "Add Payment"}
          </h2>

          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="flex items-center gap-1 text-sm text-red-600"
            >
              <X size={16} /> Cancel
            </button>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="text-sm font-medium text-slate-600">
            Select Member *
            <select
              required
              value={memberId}
              onChange={e => setMemberId(e.target.value)}
              className="mt-1 w-full rounded-lg border p-3 text-slate-900"
            >
              <option value="">Choose a member</option>
              {members.map(m => (
                <option key={m.id} value={m.id}>
                  {m.full_name}{m.phone ? ` (${m.phone})` : ""}
                </option>
              ))}
            </select>
          </label>

          <label className="text-sm font-medium text-slate-600">
            Link Membership (optional)
            <select
              value={membershipId}
              onChange={e => {
                const selected = memberships.find(item => item.id === e.target.value);
                setMembershipId(e.target.value);
                if (selected) { setMemberId(selected.member_id); setAmount(String(selected.plan_price)); }
              }}
              className="mt-1 w-full rounded-lg border p-3 text-slate-900"
            >
              <option value="">No membership linked</option>
              {memberships.filter(item => item.status === "active").map(item => (
                <option key={item.id} value={item.id}>
                  {memberMapForSelect(members, item.member_id)} — {item.plan_name} (ends {item.end_date})
                </option>
              ))}
            </select>
          </label>

          <label className="text-sm font-medium text-slate-600">
            Amount (PKR) *
            <input
              required
              type="number"
              min="1"
              step="0.01"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              placeholder="Enter amount"
              className="mt-1 w-full rounded-lg border p-3 text-slate-900"
            />
          </label>

          <label className="text-sm font-medium text-slate-600">
            Payment Method *
            <select
              value={method}
              onChange={e => setMethod(e.target.value)}
              className="mt-1 w-full rounded-lg border p-3 text-slate-900"
            >
              <option value="cash">Cash</option>
              <option value="bank">Bank Transfer</option>
              <option value="card">Card</option>
              <option value="online">Online</option>
              <option value="other">Other</option>
            </select>
          </label>

          <label className="text-sm font-medium text-slate-600">
            Payment Status *
            <select
              value={status}
              onChange={e => setStatus(e.target.value)}
              className="mt-1 w-full rounded-lg border p-3 text-slate-900"
            >
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
              <option value="refunded">Refunded</option>
            </select>
          </label>

          <label className="text-sm font-medium text-slate-600">
            Payment Date *
            <input
              required
              type="date"
              value={paymentDate}
              onChange={e => setPaymentDate(e.target.value)}
              className="mt-1 w-full rounded-lg border p-3 text-slate-900"
            />
          </label>

          <label className="text-sm font-medium text-slate-600">
            Notes (optional)
            <input
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Payment details"
              className="mt-1 w-full rounded-lg border p-3 text-slate-900"
            />
          </label>
        </div>

        <button
          disabled={saving || !memberId || !amount}
          className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white disabled:opacity-50"
        >
          <CreditCard size={18} />
          {saving ? "Saving..." : editingId ? "Update Payment" : "Record Payment"}
        </button>

        {!members.length && !loading && (
          <p className="text-sm text-amber-700">
            Add a member first before recording a payment.
          </p>
        )}
      </form>

      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {success && (
        <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
          {success}
        </p>
      )}

      <section className="overflow-hidden rounded-2xl border bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-5">
          <div>
            <h2 className="text-lg font-bold">Payment History</h2>
            <p className="text-sm text-slate-500">
              {filteredPayments.length} records
            </p>
          </div>

          <div className="flex gap-2">
            <div className="flex items-center gap-2 rounded-lg border px-3">
              <Search size={17} className="text-slate-400" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search member..."
                className="w-36 py-2 outline-none sm:w-48"
              />
            </div>

            <button
              type="button"
              onClick={loadData}
              className="rounded-lg border p-2"
              aria-label="Refresh"
            >
              <RefreshCw size={18} />
            </button>
          </div>
        </div>

        {loading ? (
          <p className="p-6 text-slate-500">Loading payments...</p>
        ) : filteredPayments.length === 0 ? (
          <p className="p-8 text-center text-slate-500">
            No payment records found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-5 py-3">Member</th>
                  <th className="px-5 py-3">Membership</th>
                  <th className="px-5 py-3">Amount</th>
                  <th className="px-5 py-3">Method</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Notes</th>
                  <th className="px-5 py-3">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y">
                {filteredPayments.map(p => (
                  <tr key={p.id}>
                    <td className="px-5 py-4 font-medium">
                      {memberMap.get(p.member_id)?.full_name || "Member"}
                    </td>

                    <td className="px-5 py-4">
                      {memberships.find(item => item.id === p.membership_id)?.plan_name || "—"}
                    </td>

                    <td className="px-5 py-4 font-semibold">
                      {money(Number(p.amount))}
                    </td>

                    <td className="px-5 py-4 capitalize">
                      {p.payment_method === "bank"
                        ? "Bank Transfer"
                        : p.payment_method}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          p.status === "paid"
                            ? "bg-green-100 text-green-700"
                            : p.status === "pending"
                            ? "bg-amber-100 text-amber-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      {new Date(p.paid_at).toLocaleDateString("en-PK")}
                    </td>

                    <td className="px-5 py-4">
                      {p.notes || "—"}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <button type="button" onClick={() => editPayment(p)} className="text-blue-600" aria-label="Edit payment">
                          <Pencil size={17} />
                        </button>
                        <button type="button" onClick={() => setReceiptPayment(p)} className="text-violet-600" aria-label="View receipt">
                          <Printer size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {receiptPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 print:static print:bg-white print:p-0">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl print:max-w-none print:rounded-none print:shadow-none">
            <div id="gympilot-payment-receipt" className="space-y-4 text-slate-900">
              <div className="border-b pb-4 text-center">
                <p className="text-xs font-bold tracking-[0.2em] text-slate-500">GYMPILOT</p>
                <h2 className="mt-2 text-2xl font-bold">Payment Receipt</h2>
                <p className="mt-1 text-sm text-slate-500">Receipt ID: {receiptPayment.id.slice(0, 8).toUpperCase()}</p>
              </div>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between gap-4"><span className="text-slate-500">Member</span><strong>{memberMap.get(receiptPayment.member_id)?.full_name || "Member"}</strong></div>
                <div className="flex justify-between gap-4"><span className="text-slate-500">Date</span><strong>{new Date(receiptPayment.paid_at).toLocaleDateString("en-PK")}</strong></div>
                <div className="flex justify-between gap-4"><span className="text-slate-500">Method</span><strong className="capitalize">{receiptPayment.payment_method === "bank" ? "Bank Transfer" : receiptPayment.payment_method}</strong></div>
                <div className="flex justify-between gap-4"><span className="text-slate-500">Status</span><strong className="capitalize">{receiptPayment.status}</strong></div>
                <div className="flex justify-between gap-4"><span className="text-slate-500">Membership</span><strong>{memberships.find(item => item.id === receiptPayment.membership_id)?.plan_name || "—"}</strong></div>
                {receiptPayment.notes && <div className="border-t pt-3"><span className="text-slate-500">Notes:</span> {receiptPayment.notes}</div>}
                <div className="mt-4 flex justify-between border-t pt-4 text-lg"><strong>Amount</strong><strong>{money(Number(receiptPayment.amount))}</strong></div>
              </div>
              <p className="border-t pt-4 text-center text-xs text-slate-500">Thank you.</p>
            </div>
            <div className="mt-6 flex gap-3 print:hidden">
              <button type="button" onClick={() => window.print()} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white"><Printer size={17} /> Print Receipt</button>
              <button type="button" onClick={() => setReceiptPayment(null)} className="rounded-xl border px-4 py-3 font-semibold text-slate-700">Close</button>
            </div>
          </div>
        </div>
      )}
      <style jsx global>{`
        @media print {
          body * { visibility: hidden !important; }
          #gympilot-payment-receipt, #gympilot-payment-receipt * { visibility: visible !important; }
          #gympilot-payment-receipt { position: absolute; left: 0; top: 0; width: 100%; padding: 24px; }
        }
      `}</style>
    </main>
  );
}

