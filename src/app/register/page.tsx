"use client";

import Logo from '@/components/logo';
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
  if (error) return <div className="flex min-h-screen items-center justify-center p-6 text-center text-danger">{error}</div>;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6">
      <div className="card w-full space-y-6 max-w-md">
        <div className="flex justify-center"><Logo /></div>
        <h1 className="text-2xl font-bold text-center">Join IdeaHub</h1>
        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="block text-sm mb-1">Email</label>
            <input type="email" required value={email} onChange={e => setEmail(e.target.value)} className="input w-full" />
          </div>
          <div>
            <label className="block text-sm mb-1">Password</label>
            <input type="password" required value={password} onChange={e => setPassword(e.target.value)} className="input w-full" />
          </div>
          <button type="submit" className="btn btn-primary w-full">Create Account</button>
        </form>
        <button onClick={handleGoogle} type="button" className="btn btn-secondary w-full">Continue with Google</button>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return <Suspense fallback={<div>Loading...</div>}><RegisterContent /></Suspense>;
}

