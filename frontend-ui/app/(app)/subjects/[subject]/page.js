import { notFound } from "next/navigation";
import { SUBJECTS, getSubject } from "../../../data/catalog";
import SubjectView from "./SubjectView";

export function generateStaticParams() {
  return SUBJECTS.map((s) => ({ subject: s.id }));
}

export async function generateMetadata({ params }) {
  const { subject } = await params;
  const s = getSubject(subject);
  return { title: s ? `${s.name} | Alpha Intern` : "Alpha Intern" };
}

export default async function SubjectPage({ params }) {
  const { subject } = await params;
  if (!getSubject(subject)) notFound();
  return <SubjectView id={subject} />;
}
