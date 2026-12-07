"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Lock, Mail, User, X } from "lucide-react";
import { CineVaniLogo } from "@/components/CineVaniLogo";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

interface AuthModalProps {
  open: boolean;
  initialMode?: "login" | "signup";
  promptMessage?: string | null;
  onClose: () => void;
  onSuccess: () => void;
}

export function AuthModal({
  open,
  initialMode = "login",
  promptMessage,
  onClose,
  onSuccess,
}: AuthModalProps) {
  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError(
        "Supabase is not configured. Check NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
      );
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "login") {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInErr) {
          setError(signInErr.message);
          return;
        }
        onSuccess();
        onClose();
      } else {
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: name.trim() || undefined,
            },
          },
        });
        if (signUpErr) {
          setError(signUpErr.message);
          return;
        }
        if (data.session) {
          onSuccess();
          onClose();
        } else {
          setNotice(
            "Account created! Check your inbox to confirm your email address, then log in.",
          );
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div
        className="fixed inset-0 bg-black/80 backdrop-blur-xs"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-md rounded-2xl border border-white/15 bg-[#13151C] p-6 text-[#F4F1EA]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close authentication modal"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-[#A6ADBB] transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-5">
          <CineVaniLogo size="sm" showTagline={false} />
          <h2 id="auth-modal-title" className="mt-4 text-lg font-bold">
            {mode === "login" ? "Sign in to CineVani" : "Create your CineVani account"}
          </h2>
          <p className="mt-1 text-xs text-[#A6ADBB]">
            {promptMessage ||
              "Save movies to your Want to Watch queue and track everything you have Already Watched."}
          </p>
        </div>

        <div className="mb-5 grid grid-cols-2 rounded-lg border border-white/10 bg-[#0B0C10] p-1 text-xs">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
              setNotice(null);
            }}
            className={`rounded-md py-2 font-semibold transition ${
              mode === "login"
                ? "bg-[#1B1E28] text-[#F4F1EA]"
                : "text-[#767E8E] hover:text-[#F4F1EA]"
            }`}
          >
            Log In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("signup");
              setError(null);
              setNotice(null);
            }}
            className={`rounded-md py-2 font-semibold transition ${
              mode === "signup"
                ? "bg-[#1B1E28] text-[#F4F1EA]"
                : "text-[#767E8E] hover:text-[#F4F1EA]"
            }`}
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          {mode === "signup" ? (
            <label className="flex flex-col gap-1.5 text-xs">
              <span className="font-medium text-[#A6ADBB]">Display Name</span>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#767E8E]" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="w-full rounded-lg border border-white/15 bg-[#0B0C10] py-2.5 pl-9 pr-3 text-xs text-[#F4F1EA] placeholder:text-[#767E8E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
                />
              </div>
            </label>
          ) : null}

          <label className="flex flex-col gap-1.5 text-xs">
            <span className="font-medium text-[#A6ADBB]">Email</span>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#767E8E]" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-white/15 bg-[#0B0C10] py-2.5 pl-9 pr-3 text-xs text-[#F4F1EA] placeholder:text-[#767E8E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
              />
            </div>
          </label>

          <label className="flex flex-col gap-1.5 text-xs">
            <span className="font-medium text-[#A6ADBB]">Password</span>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#767E8E]" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-lg border border-white/15 bg-[#0B0C10] py-2.5 pl-9 pr-3 text-xs text-[#F4F1EA] placeholder:text-[#767E8E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
              />
            </div>
          </label>

          {error ? (
            <p className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {error}
            </p>
          ) : null}

          {notice ? (
            <div className="flex items-start gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{notice}</span>
            </div>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="mt-1 rounded-lg bg-[#F5C518] py-2.5 text-xs font-bold text-[#0B0C10] transition hover:bg-[#E0B414] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5C518]"
          >
            {submitting
              ? "Please wait..."
              : mode === "login"
                ? "Log In"
                : "Create Account"}
          </button>
        </form>
      </div>
    </div>
  );
}
