import { useQuery } from "@tanstack/react-query";

import { api } from "./lib/api";

type DbHealth = { status: string; database: string };

export default function App() {
  const { data, isPending, isError } = useQuery({
    queryKey: ["health", "db"],
    queryFn: async () => (await api.get<DbHealth>("/health/db")).data,
  });

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-8 text-center">
        <h1 className="text-3xl font-bold">RateGlass</h1>
        <p className="mt-2 text-muted">
          Exchange rates, <span className="font-semibold text-primary">crystal clear.</span>
        </p>
        <p className="mt-6 text-sm">
          {isPending && <span className="text-muted">Checking API...</span>}
          {isError && <span className="text-down">API is unreachable</span>}
          {data && <span className="text-up">API connected · database {data.database}</span>}
        </p>
      </div>
    </main>
  );
}