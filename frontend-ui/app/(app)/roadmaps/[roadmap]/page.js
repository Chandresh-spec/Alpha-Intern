import { notFound } from "next/navigation";
import { ROADMAPS, getRoadmap } from "../../../data/catalog";
import RoadmapView from "./RoadmapView";

export function generateStaticParams() {
  return ROADMAPS.map((r) => ({ roadmap: r.id }));
}

export async function generateMetadata({ params }) {
  const { roadmap } = await params;
  const r = getRoadmap(roadmap);
  return { title: r ? `${r.title} | Alpha Intern` : "Alpha Intern" };
}

export default async function RoadmapPage({ params }) {
  const { roadmap } = await params;
  if (!getRoadmap(roadmap)) notFound();
  return <RoadmapView id={roadmap} />;
}
