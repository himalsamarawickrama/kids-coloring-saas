export interface StoryChapter {
  id: string;
  chapterNumber: number;
  title: string;
  narrationText: string;
  scenePrompt?: string;
  coloringPageSlug: string;
  videoUrl?: string | null;
  sceneTheme?: 'morning-garden' | 'butterfly-meadow' | 'rainbow-waterfall' | 'starlight-train' | 'northern-lights';
  choiceQuestion?: string | null;
  choiceALabel?: string | null;
  choiceANext?: number | null;
  choiceBLabel?: string | null;
  choiceBNext?: number | null;
}

export interface StoryBook {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  ageGroup: string;
  coverEmoji: string;
  themeColor: string;
  isPremium: boolean;
  chapters: StoryChapter[];
}