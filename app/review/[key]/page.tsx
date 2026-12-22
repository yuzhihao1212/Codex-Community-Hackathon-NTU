import { ReviewView } from "./ReviewView";

export default async function Page({ params, searchParams }: {
  params: Promise<{ key: string }>; searchParams: Promise<{ review?: string }>;
}) {
  return <ReviewView reviewKey={(await params).key} answeredAs={(await searchParams).review} />;
}
