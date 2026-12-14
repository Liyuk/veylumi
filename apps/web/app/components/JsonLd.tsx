export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function JsonLd({
  data,
  id,
}: {
  data: Record<string, unknown> | Array<Record<string, unknown>> | null | undefined;
  id?: string;
}) {
  if (!data) return null;
  if (Array.isArray(data) && data.length === 0) return null;

  return (
    <script
      id={id}
      type="application/ld+json"
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
