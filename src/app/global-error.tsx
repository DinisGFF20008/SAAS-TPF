"use client";

import { ErrorDisplay } from "@/components/error-display";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="fr">
      <body>
        <ErrorDisplay error={error} reset={reset} />
      </body>
    </html>
  );
}
