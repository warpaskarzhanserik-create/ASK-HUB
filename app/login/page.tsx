"use client";
import { useActionState } from "react";
import { login } from "./actions";
import { Logo } from "@/components/Logo";

export default function LoginPage() {
  const [err, action, pending] = useActionState(login, null);
  return (
    <main className="login">
      <form action={action} className="login-card">
        <Logo variant="star" size={56} />
        <div className="login-sub">Ambition · Strategy · Knowledge</div>
        <input name="password" type="password" placeholder="Пароль" autoComplete="current-password" autoFocus required />
        {err && <div className="login-err">{err}</div>}
        <button className="primary" disabled={pending}>{pending ? "Вход…" : "Войти"}</button>
      </form>
    </main>
  );
}
