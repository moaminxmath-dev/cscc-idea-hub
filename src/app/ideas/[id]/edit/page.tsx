import { Suspense } from "react";
import EditIdeaForm from "./edit-form";

export default function EditIdeaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center">Loading...</div>}>
      <EditIdeaForm params={params} />
    </Suspense>
  );
}


