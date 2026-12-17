import Link from "next/link";
import Logo from "@/components/logo";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <Logo />
      <h1 className="text-3xl font-bold">Page not found</h1>
      <p className="text-muted">This idea or page may have been moved or removed.</p>
      <Link href="/" className="btn btn-primary">Back to the feed</Link>
    </main>
  );
}
