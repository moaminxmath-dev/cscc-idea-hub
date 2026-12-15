"use client";

import { useState, useEffect, Suspense } from "react";
import { createClient } from "@/lib/supabase/client";
import { validateInvitation } from "@/modules/invitations/actions";
import { useRouter, useSearchParams } from "next/navigation";

function RegisterContent() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("invite");
  const supabase = createClient();

  useEffect(() => {
    async function init() {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: profile } = await supabase.from("profiles").select("id").eq("id", user.id).single();
        router.push(profile ? "/" : "/register/complete");
        return;
      }
      if (!token) {
        setError("Missing invitation token.");
        setLoading(false);
        return;
      }
      const res = await validateInvitation(token);
      if (!res.success) {
        setError(res.error || "Invalid invitation");
      } else {
        await fetch("/api/auth/invite", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        });
      }
      setLoading(false);
    }
    init();
  }, [token, router, supabase]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/register/complete` },
    });
    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      alert("Check your email for confirmation!");
      router.push("/login");
    }
  };

  const handleGoogle = async () => {
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback?next=/register/complete` },
    });
  };

  if (loading) return <div className="flex min-h-screen items-center justify-center">Validating invitation...</div>;
  if (error) return <div className="flex min-h-screen items-center justify-center p-6 text-center text-red-600">{error}</div>;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 dark:bg-zinc-950 p-6">
      <div className="w-full max-w-md space-y-6 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-center">Join IdeaHub</h1>
        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="block text-sm mb-1">Email</label>
            <input type="email" required value={email} onChange={e => setEmail(e.target.value)} className="w-full border rounded px-3 py-2 text-sm bg-transparent" />
          </div>
          <div>
            <label className="block text-sm mb-1">Password</label>
            <input type="password" required value={password} onChange={e => setPassword(e.target.value)} className="w-full border rounded px-3 py-2 text-sm bg-transparent" />
          </div>
          <button type="submit" className="w-full bg-emerald-600 text-white py-2 rounded text-sm font-medium">Create Account</button>
        </form>
        <button onClick={handleGoogle} type="button" className="w-full border py-2 rounded text-sm font-medium">Continue with Google</button>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return <Suspense fallback={<div>Loading...</div>}><RegisterContent /></Suspense>;
}

