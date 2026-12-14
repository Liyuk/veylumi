import type { Metadata } from "next";
import { curriculumLessons } from "../../catalog-data";
import { buildPageMetadata, buildTutorialLessonSeoBundle } from "../../lib/seo";
import { TutorialLessonClient } from "./TutorialLessonClient";

export function generateStaticParams() {
  return curriculumLessons.map((lesson) => ({ lessonId: lesson.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lessonId: string }> | { lessonId: string };
}): Promise<Metadata> {
  const resolved = await params;
  const bundle = buildTutorialLessonSeoBundle(resolved.lessonId);
  if (!bundle) {
    return buildPageMetadata({
      path: `/tutorials/${resolved.lessonId}`,
      title: "Zone Makeup Tutorial",
      description: "Step-by-step makeup tutorial with local feature adaptation.",
    });
  }
  return buildPageMetadata({
    path: `/tutorials/${bundle.lesson.id}`,
    title: bundle.title,
    description: bundle.description,
    keywords: bundle.keywords,
    image: bundle.image,
    imageAlt: `${bundle.lesson.titleEn} makeup guide`,
  });
}

export default async function TutorialLessonPage({
  params,
}: {
  params: Promise<{ lessonId: string }> | { lessonId: string };
}) {
  const resolved = await params;
  return <TutorialLessonClient lessonId={resolved.lessonId} />;
}
