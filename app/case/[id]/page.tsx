import { CaseView } from "./CaseView";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <CaseView id={(await params).id} />;
}
