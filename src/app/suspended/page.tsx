import Logo from '@/components/logo';
export default function SuspendedPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-6">
      <div className="card w-full space-y-6 text-center max-w-md">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-danger-bg text-danger mb-2">
          ⚠️
        </div>
        <div className="flex justify-center"><Logo /></div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">
          Account Suspended
        </h1>
        <p className="text-sm text-muted">
          Your account has been suspended by club administration. You cannot access platform features, submit ideas, vote, or comment.
        </p>
        <p className="text-xs text-muted">
          Please contact club administration if you believe this is an error.
        </p>
      </div>
    </div>
  );
}
