import { StorySceneTheater } from './StorySceneTheater';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { apiUrl } from '../../config/api';
import { FALLBACK_STORIES } from './storyData';
import type { StoryBook } from './types';
import { getChildProfile, personalizeStoryText } from '../personalization/childProfile';
import { STARRING_STORIES } from '../personalization/starringStories';

function buildPersonalizedStories(baseStories: StoryBook[]): StoryBook[] {
  const profile = getChildProfile();
  const customBooks: StoryBook[] = STARRING_STORIES.map((tpl) => ({
    id: tpl.id,
    slug: tpl.id,
    title: personalizeStoryText(tpl.titleTemplate, profile),
    subtitle: personalizeStoryText(tpl.scenes[0]?.textTemplate || tpl.titleTemplate, profile),
    ageGroup: tpl.ageRange,
    coverEmoji: tpl.coverEmoji,
    themeColor: '#8b5cf6',
    isPremium: !tpl.isFreeSample,
    chapters: tpl.scenes.map((sc, index) => ({
      id: sc.id,
      chapterNumber: index + 1,
      title: `Scene ${index + 1}: ${profile.nickname}`,
      narrationText: personalizeStoryText(sc.textTemplate, profile),
      coloringPageSlug: 'demo-cute-cat',
      choiceQuestion: `What should ${profile.nickname} do next?`,
      choiceALabel: personalizeStoryText(sc.choiceA.labelTemplate, profile),
      choiceANext: index + 2 <= tpl.scenes.length ? index + 2 : 1,
      choiceBLabel: personalizeStoryText(sc.choiceB.labelTemplate, profile),
      choiceBNext: index + 2 <= tpl.scenes.length ? index + 2 : 1,
    })),
  }));
  return [...customBooks, ...baseStories];
}

interface StorybookModalProps {
  isOpen: boolean;
  isProUser?: boolean;
  onClose: () => void;
  onColorScene: (pageSlug: string, storyTitle: string, chapterTitle: string) => void;
  onRequestUpgrade?: () => void;
}

const PROGRESS_STORAGE_KEY = 'colorjoy_story_colored_pages_v1';

export const StorybookModal: React.FC<StorybookModalProps> = ({
  isOpen,
  isProUser = false,
  onClose,
  onColorScene,
  onRequestUpgrade,
}) => {
  const [stories, setStories] = useState<StoryBook[]>(() => buildPersonalizedStories(FALLBACK_STORIES));
  const [ageFilter, setAgeFilter] = useState<string>('ALL');
  const [selectedStory, setSelectedStory] = useState<StoryBook | null>(null);
  const [chapterNum, setChapterNum] = useState<number>(1);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [readSpeed, setReadSpeed] = useState<'slow' | 'normal'>('normal');
  const [activeWordIndex, setActiveWordIndex] = useState<number>(-1);
  const [coloredPages, setColoredPages] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem(PROGRESS_STORAGE_KEY) || '{}');
    } catch {
      return {};
    }
  });

  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    fetch(apiUrl('/api/v1/stories'))
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          const merged = data.map((item: StoryBook) => {
            const fallback = FALLBACK_STORIES.find((f) => f.slug === item.slug);
            return { ...fallback, ...item, chapters: item.chapters || fallback?.chapters || [] };
          });
          setStories(buildPersonalizedStories(merged));
        }
      })
      .catch(() => {});
  }, [isOpen]);

  const getFriendlyVoice = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices();
    return (
      voices.find((v) => /Samantha|Google US English|Microsoft Zira|Aria|Jenny|Natural/i.test(v.name) && v.lang.startsWith('en')) ||
      voices.find((v) => v.lang.startsWith('en')) ||
      null
    );
  };

  const stopSpeech = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setActiveWordIndex(-1);
  };

  useEffect(() => {
    return () => stopSpeech();
  }, [isOpen, selectedStory, chapterNum]);

  const speakSingleWord = (word: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    stopSpeech();
    const cleanWord = word.replace(/[^a-zA-Z0-9'-]/g, '');
    if (!cleanWord) return;
    const u = new SpeechSynthesisUtterance(cleanWord);
    const voice = getFriendlyVoice();
    if (voice) u.voice = voice;
    u.rate = 0.85;
    u.pitch = 1.15;
    window.speechSynthesis.speak(u);
  };

  const openStory = async (story: StoryBook) => {
    stopSpeech();
    if (story.isPremium && !isProUser && onRequestUpgrade) {
      onRequestUpgrade();
      return;
    }

    setSelectedStory(story);
    setChapterNum(1);

    try {
      const res = await fetch(apiUrl(`/api/v1/stories/${story.slug}`));
      if (res.ok) {
        const full: StoryBook = await res.json();
        if (full.chapters?.length) {
          setSelectedStory(full);
        }
      }
    } catch {}
  };

  const filteredStories = useMemo(() => {
    if (ageFilter === 'ALL') return stories;
    return stories.filter((s) => s.ageGroup.includes(ageFilter));
  }, [stories, ageFilter]);

  const currentChapter = useMemo(() => {
    if (!selectedStory) return null;
    return (
      selectedStory.chapters.find((c) => c.chapterNumber === chapterNum) ||
      selectedStory.chapters[0] ||
      null
    );
  }, [selectedStory, chapterNum]);

  const words = useMemo(() => {
    if (!currentChapter) return [];
    return currentChapter.narrationText.split(/\s+/);
  }, [currentChapter]);

  const handleReadAloud = () => {
    if (!currentChapter) return;
    if (isSpeaking) {
      stopSpeech();
      return;
    }

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(currentChapter.narrationText);
    const voice = getFriendlyVoice();
    if (voice) utterance.voice = voice;
    utterance.rate = readSpeed === 'slow' ? 0.76 : 0.94;
    utterance.pitch = 1.14;

    utterance.onboundary = (event) => {
      if (event.name === 'word') {
        const spokenPrefix = currentChapter.narrationText.slice(0, event.charIndex);
        const wordIdx = spokenPrefix.trim() ? spokenPrefix.trim().split(/\s+/).length : 0;
        setActiveWordIndex(wordIdx);
      }
    };

    utterance.onend = () => {
      setIsSpeaking(false);
      setActiveWordIndex(-1);
    };

    utterance.onerror = () => {
      setIsSpeaking(false);
      setActiveWordIndex(-1);
    };

    utteranceRef.current = utterance;
    setIsSpeaking(true);
    setActiveWordIndex(0);
    window.speechSynthesis.speak(utterance);
  };

  const markPageColored = (storySlug: string, chNum: number) => {
    const key = `${storySlug}:${chNum}`;
    const updated = { ...coloredPages, [key]: true };
    setColoredPages(updated);
    try {
      localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(updated));
    } catch {}
  };

  if (!isOpen) return null;

  const totalChapters = selectedStory?.chapters.length || 0;
  const completedCount = selectedStory
    ? selectedStory.chapters.filter((c) => coloredPages[`${selectedStory.slug}:${c.chapterNumber}`]).length
    : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-1.5 sm:p-3 backdrop-blur-md">
      <div className="relative flex h-[96vh] w-[98vw] max-w-[1440px] flex-col overflow-hidden rounded-3xl bg-[#FFFDF7] shadow-2xl border-4 border-amber-300">
        {/* Top Kid-Friendly Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-amber-200/80 bg-gradient-to-r from-amber-100 via-orange-100/80 to-purple-100 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-3xl shadow-sm ring-2 ring-amber-200">
              {selectedStory ? selectedStory.coverEmoji : 'ðŸ“š'}
            </div>
            <div>
              <h2 className="text-lg sm:text-2xl font-black tracking-tight text-slate-900">
                {selectedStory ? selectedStory.title : 'Magic Coloring Storybooks'}
              </h2>
              <p className="text-xs sm:text-sm font-semibold text-slate-600">
                {selectedStory
                  ? `Page ${currentChapter?.chapterNumber || 1} of ${totalChapters} â€¢ Tap any word to hear it!`
                  : 'Pick a storybook, listen along, and color every page!'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {selectedStory && (
              <button
                type="button"
                onClick={() => {
                  stopSpeech();
                  setSelectedStory(null);
                }}
                className="flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs sm:text-sm font-black text-slate-800 shadow-sm ring-1 ring-slate-200 hover:bg-amber-50 cursor-pointer transition"
              >
                <span>ðŸ“–</span>
                <span>Bookshelf</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                stopSpeech();
                onClose();
              }}
              aria-label="Close Storybook"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-base font-black text-slate-700 shadow-sm ring-1 ring-slate-200 hover:bg-rose-500 hover:text-white cursor-pointer transition"
            >
              âœ•
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-7">
          {!selectedStory ? (
            <div>
              {/* Age Filter Pills */}
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { id: 'ALL', label: 'ðŸŒˆ All Stories' },
                    { id: '3-6', label: 'ðŸ§¸ Ages 3â€“6' },
                    { id: '5-8', label: 'ðŸš€ Ages 5â€“8' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setAgeFilter(tab.id)}
                      className={`rounded-full px-4 py-2 text-xs sm:text-sm font-black transition cursor-pointer ${
                        ageFilter === tab.id
                          ? 'bg-purple-600 text-white shadow-md scale-105'
                          : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-purple-50'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <span className="text-xs font-bold text-slate-500">
                  â­ Stars earned: {Object.keys(coloredPages).length}
                </span>
              </div>

              {/* Illustrated Book Cards */}
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                {filteredStories.map((book) => {
                  const locked = book.isPremium && !isProUser;
                  const bookStars = book.chapters.filter((c) => coloredPages[`${book.slug}:${c.chapterNumber}`]).length;
                  return (
                    <div
                      key={book.slug}
                      onClick={() => openStory(book)}
                      className="group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-[1.75rem] border-3 border-slate-200/90 bg-white p-6 shadow-md transition-all hover:-translate-y-1.5 hover:border-amber-400 hover:shadow-xl"
                    >
                      {/* Book Spine Accent */}
                      <div
                        className="absolute inset-y-0 left-0 w-3"
                        style={{ backgroundColor: book.themeColor }}
                      />

                      <div className="pl-2">
                        <div className="mb-4 flex items-center justify-between">
                          <div
                            className="flex h-20 w-20 items-center justify-center rounded-3xl text-5xl shadow-inner transition-transform group-hover:scale-110"
                            style={{ backgroundColor: `${book.themeColor}22` }}
                          >
                            {book.coverEmoji}
                          </div>

                          <div className="flex flex-col items-end gap-1.5">
                            {book.isPremium ? (
                              <span className="rounded-full bg-gradient-to-r from-indigo-600 to-purple-600 px-3.5 py-1 text-xs font-black text-white shadow-xs">
                                âœ¨ PRO STORY
                              </span>
                            ) : (
                              <span className="rounded-full bg-emerald-100 px-3.5 py-1 text-xs font-black text-emerald-800">
                                ðŸŽ FREE BOOK
                              </span>
                            )}
                            <span className="rounded-full bg-amber-100/80 px-3 py-0.5 text-xs font-extrabold text-amber-900">
                              {book.ageGroup} â€¢ {book.chapters.length} Pages
                            </span>
                            {bookStars > 0 && (
                              <span className="text-xs font-black text-amber-600">
                                {'â­'.repeat(bookStars)} ({bookStars}/{book.chapters.length} Colored)
                              </span>
                            )}
                          </div>
                        </div>

                        <h3 className="text-xl sm:text-2xl font-black text-slate-900 group-hover:text-purple-700 transition">
                          {book.title}
                        </h3>
                        <p className="mt-2 text-sm font-medium leading-relaxed text-slate-600">
                          {book.subtitle}
                        </p>
                      </div>

                      <button
                        type="button"
                        className={`mt-6 ml-2 flex items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm sm:text-base font-black text-white shadow-md transition ${
                          locked
                            ? 'bg-gradient-to-r from-indigo-600 to-purple-600'
                            : 'bg-gradient-to-r from-amber-500 to-orange-500 group-hover:from-amber-600 group-hover:to-orange-600'
                        }`}
                      >
                        {locked ? 'ðŸ”’ Unlock Pro Storybook' : 'ðŸ“– Open Book & Play'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Open Storybook Experience */
            currentChapter && (
              <div className="flex flex-col gap-5">
                {/* Progress Bar + Audio Controls */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-amber-100/60 p-3 border border-amber-200">
                  {/* Visual Page Stepper */}
                  <div className="flex items-center gap-2">
                    {selectedStory.chapters.map((ch) => {
                      const isDone = coloredPages[`${selectedStory.slug}:${ch.chapterNumber}`];
                      const isCurrent = ch.chapterNumber === currentChapter.chapterNumber;
                      return (
                        <button
                          key={ch.chapterNumber}
                          type="button"
                          onClick={() => {
                            stopSpeech();
                            setChapterNum(ch.chapterNumber);
                          }}
                          className={`flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs sm:text-sm font-black transition cursor-pointer ${
                            isCurrent
                              ? 'bg-amber-500 text-white shadow-sm scale-105'
                              : isDone
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : 'bg-white text-slate-700 hover:bg-amber-50'
                          }`}
                        >
                          <span>{isDone ? 'â­' : 'ðŸ“„'}</span>
                          <span>Page {ch.chapterNumber}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Speed + Read Aloud */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setReadSpeed((s) => (s === 'normal' ? 'slow' : 'normal'))}
                      title="Change reading speed"
                      className="rounded-full bg-white px-3 py-2 text-xs font-black text-slate-700 shadow-xs border border-amber-200 hover:bg-amber-50 cursor-pointer"
                    >
                      {readSpeed === 'slow' ? 'ðŸ¢ Slow' : 'ðŸ‡ Normal'}
                    </button>

                    <button
                      type="button"
                      onClick={handleReadAloud}
                      className={`flex items-center gap-2 rounded-full px-5 py-2 text-xs sm:text-sm font-black shadow-md transition cursor-pointer ${
                        isSpeaking
                          ? 'bg-rose-500 text-white animate-pulse'
                          : 'bg-indigo-600 text-white hover:bg-indigo-700'
                      }`}
                    >
                      {isSpeaking ? 'â¹ Stop Voice' : 'ðŸ”Š Read Story to Me'}
                    </button>
                  </div>
                </div>

                {/* Two-Page Open Book Spread */}
                <div className="grid flex-1 grid-cols-1 gap-6 rounded-[1.75rem] border-3 border-amber-200 bg-white p-5 sm:p-8 lg:p-10 shadow-xl lg:grid-cols-12 items-stretch">
                  {/* Left Page: Story Text */}
                  <div className="flex flex-col justify-between lg:col-span-7 lg:border-r-2 lg:border-dashed lg:border-amber-200 lg:pr-7">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-purple-100 px-3.5 py-1 text-xs font-black uppercase tracking-wide text-purple-800">
                          {currentChapter.title}
                        </span>
                        {coloredPages[`${selectedStory.slug}:${currentChapter.chapterNumber}`] && (
                          <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-700">
                            ðŸŒŸ Scene Colored!
                          </span>
                        )}
                      </div>

                      <p className="mt-6 text-2xl sm:text-3xl leading-[1.9] font-bold text-slate-800 select-none">
                        {words.map((word, idx) => (
                          <span
                            key={idx}
                            onClick={() => speakSingleWord(word)}
                            title="Tap to hear this word"
                            className={`inline-block mr-1.5 mb-1 cursor-pointer rounded-lg px-1.5 py-0.5 transition-all ${
                              idx === activeWordIndex
                                ? 'bg-amber-300 text-slate-950 font-black scale-105 shadow-xs'
                                : 'hover:bg-purple-100 hover:text-purple-900'
                            }`}
                          >
                            {word}
                          </span>
                        ))}
                      </p>
                    </div>

                    {/* Branching Kid Decision Box */}
                    {currentChapter.choiceQuestion && (
                      <div className="mt-6 rounded-2xl bg-gradient-to-r from-indigo-50 to-purple-50 p-4 sm:p-5 border-2 border-indigo-200/80">
                        <p className="text-sm sm:text-base font-black text-indigo-950">
                          ðŸ¤” {currentChapter.choiceQuestion}
                        </p>
                        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          {currentChapter.choiceALabel && currentChapter.choiceANext && (
                            <button
                              type="button"
                              onClick={() => {
                                stopSpeech();
                                setChapterNum(currentChapter.choiceANext!);
                              }}
                              className="flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-xs sm:text-sm font-black text-indigo-700 shadow-sm border-2 border-indigo-200 hover:bg-indigo-600 hover:text-white cursor-pointer transition"
                            >
                              <span>âœ¨</span>
                              <span>{currentChapter.choiceALabel}</span>
                            </button>
                          )}
                          {currentChapter.choiceBLabel && currentChapter.choiceBNext && (
                            <button
                              type="button"
                              onClick={() => {
                                stopSpeech();
                                setChapterNum(currentChapter.choiceBNext!);
                              }}
                              className="flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-xs sm:text-sm font-black text-purple-700 shadow-sm border-2 border-purple-200 hover:bg-purple-600 hover:text-white cursor-pointer transition"
                            >
                              <span>ðŸŒˆ</span>
                              <span>{currentChapter.choiceBLabel}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right Page: Big Kid-Friendly Coloring Studio Launcher */}
                  <div className="flex flex-col items-center justify-between rounded-3xl bg-gradient-to-b from-amber-50 via-orange-50/70 to-pink-50/60 p-6 text-center lg:col-span-5 border-2 border-amber-200">
                    <div className="w-full">
                      <StorySceneTheater
                        chapter={currentChapter}
                        storySlug={selectedStory.slug}
                        isPlaying={isSpeaking}
                        activeWordIndex={activeWordIndex}
                        currentWord={words[activeWordIndex]}
                      />

                      <h4 className="mt-4 text-xl font-black text-slate-900">
                        Your Turn to Color!
                      </h4>
                      <p className="mt-2 text-sm font-semibold leading-relaxed text-slate-600">
                        {currentChapter.scenePrompt ||
                          'Tap the big green button below to paint this scene with magic crayons!'}
                      </p>
                    </div>

                    <div className="mt-6 w-full space-y-3">
                      <button
                        type="button"
                        onClick={() => {
                          stopSpeech();
                          markPageColored(selectedStory.slug, currentChapter.chapterNumber);
                          onColorScene(
                            currentChapter.coloringPageSlug,
                            selectedStory.title,
                            currentChapter.title
                          );
                          onClose();
                        }}
                        className="flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 px-5 py-4 text-base font-black text-white shadow-lg hover:from-emerald-600 hover:to-teal-600 active:scale-95 cursor-pointer transition"
                      >
                        <span className="text-xl">ðŸŽ¨</span>
                        <span>Color This Page Now!</span>
                      </button>

                      {completedCount === totalChapters && totalChapters > 0 && (
                        <div className="rounded-xl bg-amber-200/80 px-3 py-2 text-xs font-black text-amber-950">
                          ðŸ† Awesome! You colored the whole storybook!
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Bottom Big Previous / Next Page Bar */}
                <div className="flex items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    disabled={currentChapter.chapterNumber <= 1}
                    onClick={() => {
                      stopSpeech();
                      setChapterNum((n) => Math.max(1, n - 1));
                    }}
                    className="flex items-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-black text-slate-700 shadow-sm ring-1 ring-slate-200 hover:bg-slate-50 disabled:opacity-40 cursor-pointer transition"
                  >
                    <span>â¬…</span>
                    <span>Previous Page</span>
                  </button>

                  <span className="text-xs sm:text-sm font-black text-slate-500">
                    {completedCount} of {totalChapters} Pages Colored â­
                  </span>

                  {currentChapter.chapterNumber < totalChapters ? (
                    <button
                      type="button"
                      onClick={() => {
                        stopSpeech();
                        setChapterNum((n) => Math.min(totalChapters, n + 1));
                      }}
                      className="flex items-center gap-2 rounded-2xl bg-amber-500 px-5 py-3 text-sm font-black text-white shadow-md hover:bg-amber-600 cursor-pointer transition"
                    >
                      <span>Next Page</span>
                      <span>âž¡</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        stopSpeech();
                        setSelectedStory(null);
                      }}
                      className="flex items-center gap-2 rounded-2xl bg-purple-600 px-5 py-3 text-sm font-black text-white shadow-md hover:bg-purple-700 cursor-pointer transition"
                    >
                      <span>ðŸŽ‰ Finish Book</span>
                    </button>
                  )}
                </div>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
};


