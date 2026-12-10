import Link from "next/link";

export default function NotFound() {
  return (
    <div className="pt-safe flex min-h-[80dvh] flex-col items-center justify-center gap-4 text-center">
      <p className="text-5xl">🧭</p>
      <h1 className="text-2xl font-black">404: route not found</h1>
      <p className="text-sm text-muted">Even the best load balancer can’t route to a page that doesn’t exist.</p>
      <Link href="/" className="tap rounded-2xl gradient-primary px-5 py-3 font-bold text-white">Back home</Link>
    </div>
  );
}
