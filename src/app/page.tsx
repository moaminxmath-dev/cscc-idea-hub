export default function Home() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 dark:bg-zinc-950 font-sans p-8">
      <main className="flex max-w-2xl flex-col items-center text-center gap-6">
        <h1 className="text-4xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          IdeaHub
        </h1>
        <p className="text-lg text-zinc-600 dark:text-zinc-400">
          CSCC Tech Department Community Idea-Management Platform
        </p>
        <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-6 bg-white dark:bg-zinc-900 shadow-sm w-full">
          <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
            ✓ Step 1: Project Setup & Foundation Complete
          </p>
          <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
            Next.js, TypeScript, Tailwind CSS, and module structure configured.
          </p>
        </div>
      </main>
    </div>
  );
}

