import { redirect } from "next/navigation";

export default function InternshipDetailPage({ params }: { params: { id: string } }) {
  redirect(`/jobs/${params.id}`);
}
