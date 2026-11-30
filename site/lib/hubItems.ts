import type { HubCardItem } from "@/components/hub/HubCard";
import type { ArticleView } from "./content";
import { formatDay } from "./dates";

type T = (key: string) => string;

export const HUB_KINDS = ["article", "video", "download"] as const;
export const HUB_TOPICS = ["training", "science", "nutrition", "recovery", "coaching", "business"] as const;

export function hubCardItem(a: ArticleView, t: T, locale: string): HubCardItem {
  const lang = locale === "ar" ? "ar" : "en";
  return {
    id: a.id,
    kind: a.kind,
    topic: a.topic,
    topicLabel: t(`topics.${a.topic}`),
    kindLabel: t(`kinds.${a.kind}`),
    title: a.title[lang],
    summary: a.summary[lang],
    image: a.image,
    date: formatDay(a.date, locale),
    author: a.author,
    examLabel: a.exam ? t("withExam") : undefined,
    imageAlt: a.imageAlt?.[lang] ?? "",
  };
}
