"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import AuthCard from "@/components/auth/AuthCard";
import Field from "@/components/auth/Field";
import GoogleButton from "@/components/auth/GoogleButton";
import { signUp } from "@/lib/auth-client";
import { registerSchema, type RegisterInput } from "@/lib/validators";
import { uploadImage } from "@/lib/upload";

export default function RegisterPage() {
  const router = useRouter();
  const [photo, setPhoto] = useState<File | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({ resolver: zodResolver(registerSchema) });

  async function onSubmit(values: RegisterInput) {
    try {
      let image = values.image || undefined;
      if (photo) image = await uploadImage(photo);
      const { error } = await signUp.email({
        name: values.name,
        email: values.email,
        password: values.password,
        image,
      });
      if (error) return toast.error(error.message ?? "Registration failed");
      toast.success("Welcome to PixelMart!");
      router.push("/dashboard");
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Something went wrong");
    }
  }

  return (
    <AuthCard title="Create your account" subtitle="Join as a buyer. You can apply to become a seller later.">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Field label="Full name" autoComplete="name" error={errors.name?.message} {...register("name")} />
        <Field label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
        <div>
          <label htmlFor="photo" className="mb-1.5 block text-sm font-medium">
            Profile photo <span className="text-ink-muted">(optional)</span>
          </label>
          <input
            id="photo"
            type="file"
            accept="image/*"
            onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
            className="block w-full text-sm file:mr-3 file:rounded-lg file:border file:border-ink file:bg-paper-2 file:px-3 file:py-2 file:text-sm file:font-medium"
          />
        </div>
        <Field
          label="Password"
          type="password"
          autoComplete="new-password"
          error={errors.password?.message}
          {...register("password")}
        />
        <button disabled={isSubmitting} className="btn-primary w-full disabled:opacity-60">
          {isSubmitting ? "Creating account..." : "Register"}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3 text-xs text-ink-muted">
        <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
      </div>
      <GoogleButton />

      <p className="mt-6 text-center text-sm text-ink-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-accent-strong hover:underline">
          Login
        </Link>
      </p>
    </AuthCard>
  );
}
