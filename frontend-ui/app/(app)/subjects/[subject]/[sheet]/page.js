import { notFound } from "next/navigation";
import { ALL_SHEETS, getSheet } from "../../../../data/catalog";
import SheetView from "./SheetView";

export function generateStaticParams() {
  return ALL_SHEETS.map((sh) => ({ subject: sh.subjectId, sheet: sh.id }));
}

export async function generateMetadata({ params }) {
  const { sheet } = await params;
  const sh = getSheet(sheet);
  return { title: sh ? `${sh.title} | Alpha Intern` : "Alpha Intern" };
}

export default async function SheetPage({ params }) {
  const { subject, sheet } = await params;
  const sh = getSheet(sheet);
  if (!sh || sh.subjectId !== subject) notFound();
  return <SheetView id={sheet} />;
}
