export default function SuspendedPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 dark:bg-zinc-950 p-6">
      <div className="w-full max-w-md space-y-6 rounded-xl border border-red-200 dark:border-red-900/50 bg-white dark:bg-zinc-900 p-8 shadow-sm text-center">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-red-100 dark:bg-red-950 text-red-600 dark:text-red-400 mb-2">
          ⚠️
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          Account Suspended
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Your account has been suspended by club administration. You cannot access platform features, submit ideas, vote, or comment.
        </p>
        <p className="text-xs text-zinc-500 dark:text-zinc-500">
          Please contact club administration if you believe this is an error.
        </p>
      </div>
    </div>
  );
}
