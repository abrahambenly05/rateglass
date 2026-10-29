import { useParams } from "react-router-dom";

import { PagePlaceholder } from "../components/PagePlaceholder";

export function RateDetailPage() {
  const { base = "USD" } = useParams();
  const code = base.toUpperCase();

  return (
    <PagePlaceholder
      title={`${code} to IDR`}
      description={`Historical chart and statistics for ${code}/IDR are coming soon.`}
    />
  );
}
