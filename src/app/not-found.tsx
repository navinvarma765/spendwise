import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="card w-full max-w-sm p-8 text-center">
        <p className="text-4xl font-semibold">404</p>
        <h1 className="mt-2 text-lg font-semibold">Page not found</h1>
        <p className="mt-2 text-sm text-gray-400">The page you are looking for does not exist or has moved.</p>
        <Link href="/dashboard" className="btn-primary mt-5">
          Go to dashboard
        </Link>
      </div>
    </main>
  );
}
