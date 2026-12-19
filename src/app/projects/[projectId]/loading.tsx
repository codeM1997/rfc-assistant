export default function ProjectLoading() {
  return (
    <main className="mx-auto max-w-4xl space-y-6 p-6 animate-pulse">
      <div className="h-8 w-1/3 rounded bg-gray-200" />
      <div className="h-4 w-2/3 rounded bg-gray-200" />

      <div className="space-y-3 rounded-lg border p-4">
        <div className="h-5 w-1/4 rounded bg-gray-200" />
        <div className="h-16 w-full rounded bg-gray-100" />
        <div className="h-16 w-full rounded bg-gray-100" />
      </div>

      <div className="space-y-3 rounded-lg border p-4">
        <div className="h-5 w-1/4 rounded bg-gray-200" />
        <div className="h-32 w-full rounded bg-gray-100" />
      </div>
    </main>
  );
}