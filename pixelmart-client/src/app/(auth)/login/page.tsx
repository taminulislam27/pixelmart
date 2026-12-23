"use client";

import Link from "next/link";
import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import AuthCard from "@/components/auth/AuthCard";
import Field from "@/components/auth/Field";
import GoogleButton from "@/components/auth/GoogleButton";
import { signIn } from "@/lib/auth-client";
import { loginSchema, type LoginInput } from "@/lib/validators";
import { DEMO_ACCOUNTS } from "@/lib/demo";
import { invalidateWishlist } from "@/lib/wishlist";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next");

  useEffect(() => {
    if (params.get("blocked")) toast.error("Your account has been blocked by an administrator.");
  }, [params]);
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

  async function onSubmit(values: LoginInput) {
    const { error } = await signIn.email(values);
    if (error) return toast.error(error.message ?? "Invalid email or password");
    invalidateWishlist();
    toast.success("Logged in");
    router.push(safeNext);
    router.refresh();
  }

  /** One-click demo login for examination (accounts listed in lib/demo.ts). */
  async function quickLogin(email: string, password: string) {
    const { error } = await signIn.email({ email, password });
    if (error) return toast.error("Demo account is not available in this database yet");
    invalidateWishlist();
    toast.success("Logged in");
    router.push(safeNext === "/dashboard" ? "/dashboard" : safeNext);
    router.refresh();
  }

  return (
    <AuthCard title="Welcome back" subtitle="Log in to download your purchases or manage your shop.">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Field label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
        <Field
          label="Password"
          type="password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register("password")}
        />
        <button disabled={isSubmitting} className="btn-primary w-full disabled:opacity-60">
          {isSubmitting ? "Logging in..." : "Login"}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3 text-xs text-ink-muted">
        <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
      </div>
      <GoogleButton callbackURL={safeNext} />

      <div className="mt-6 rounded-[var(--radius-btn)] border border-line bg-paper-2 p-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
          Quick login — demo accounts
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {DEMO_ACCOUNTS.map((a) => (
            <button
              key={a.role}
              type="button"
              onClick={() => quickLogin(a.email, a.password)}
              className="btn-outline px-3 py-1.5 text-xs"
            >
              {a.label}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-6 text-center text-sm text-ink-muted">
        New here?{" "}
        <Link href="/register" className="font-semibold text-accent-strong hover:underline">
          Create an account
        </Link>
      </p>
    </AuthCard>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
