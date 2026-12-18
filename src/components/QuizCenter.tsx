import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  XCircle,
  RotateCcw,
  ArrowRight,
  HelpCircle,
} from 'lucide-react';
import type { District, QuizQuestion } from '../data/types';
import { getGlobalQuizPool, toBengaliDigits } from '../data/districts';

interface QuizCenterProps {
  districts: District[];
  initialDistrictId?: string;
  onSaveAttempt: (result: {
    districtId: string;
    districtNameBn: string;
    score: number;
    totalQuestions: number;
    percentage: number;
  }) => Promise<void>;
  compact?: boolean;
}

export const QuizCenter: React.FC<QuizCenterProps> = ({
  districts,
  initialDistrictId,
  onSaveAttempt,
  compact = false,
}) => {
  const [mode, setMode] = useState<'district' | 'national'>(
    initialDistrictId ? 'district' : 'national',
  );
  const [selectedDistrictId, setSelectedDistrictId] = useState<string>(
    initialDistrictId ?? districts[0]?.id ?? 'dhaka',
  );
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [score, setScore] = useState<number>(0);
  const [finished, setFinished] = useState<boolean>(false);
  const [savedNotice, setSavedNotice] = useState<boolean>(false);

  const activeDistrict = useMemo(
    () => districts.find((d) => d.id === selectedDistrictId) ?? districts[0],
    [districts, selectedDistrictId],
  );

  const questions: Array<QuizQuestion & { districtNameBn?: string }> = useMemo(() => {
    if (mode === 'national') {
      return getGlobalQuizPool(8);
    }
    return activeDistrict.quiz;
  }, [mode, activeDistrict]);

  const currentQuestion = questions[currentIdx];

  const resetQuiz = (newMode?: 'district' | 'national', newDistrictId?: string) => {
    if (newMode) setMode(newMode);
    if (newDistrictId) setSelectedDistrictId(newDistrictId);
    setCurrentIdx(0);
    setSelectedOption(null);
    setScore(0);
    setFinished(false);
    setSavedNotice(false);
  };

  const handleSelectOption = (optIdx: number) => {
    if (selectedOption !== null) return;
    setSelectedOption(optIdx);
    if (optIdx === currentQuestion.correctIndex) {
      setScore((prev) => prev + 1);
    }
  };

  const handleNext = async () => {
    if (currentIdx + 1 < questions.length) {
      setCurrentIdx((prev) => prev + 1);
      setSelectedOption(null);
    } else {
      const finalScore = score;
      const total = questions.length;
      const percentage = Math.round((finalScore / total) * 100);
      setFinished(true);
      try {
        await onSaveAttempt({
          districtId: mode === 'national' ? 'bangladesh-national' : activeDistrict.id,
          districtNameBn:
            mode === 'national' ? 'সারা বাংলাদেশ চ্যালেঞ্জ' : activeDistrict.nameBn,
          score: finalScore,
          totalQuestions: total,
          percentage,
        });
        setSavedNotice(true);
      } catch {
        // Ignore save failure in UI
      }
    }
  };

  if (!currentQuestion) return null;

  return (
    <div
      className={`surface-3d rounded-2xl ${
        compact ? 'p-4 md:p-5' : 'p-6 md:p-8'
      }`}
    >
      {!compact && (
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-6 border-b border-emerald-400/15">
          <div>
            <div className="text-xs text-emerald-400 font-medium">
              জ্ঞান ও ঐতিহ্য যাচাইয়ের আসর
            </div>
            <h3 className="text-2xl md:text-3xl font-bold text-[#ECF5F1] mt-1">
              জেলাভিত্তিক জ্ঞান ও ঐতিহ্য কুইজ
            </h3>
            <p className="text-sm text-[#9CB3AA] mt-1">
              যেকোনো জেলার ইতিহাস, দর্শনীয় স্থান, নদী ও খাবার নিয়ে নিজের জ্ঞান যাচাই করুন
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 well-3d rounded-xl">
              <button
                type="button"
                onClick={() => resetQuiz('national')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  mode === 'national'
                    ? 'btn-3d-emerald text-white'
                    : 'text-[#9CB3AA] hover:text-[#ECF5F1]'
                }`}
              >
                ৬৪ জেলা চ্যালেঞ্জ
              </button>
              <button
                type="button"
                onClick={() => resetQuiz('district')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  mode === 'district'
                    ? 'btn-3d-emerald text-white'
                    : 'text-[#9CB3AA] hover:text-[#ECF5F1]'
                }`}
              >
                নির্দিষ্ট জেলা
              </button>
            </div>

            {mode === 'district' && (
              <select
                value={selectedDistrictId}
                onChange={(e) => resetQuiz('district', e.target.value)}
                aria-label="জেলা নির্বাচন করুন"
                className="px-3 py-2 rounded-xl well-3d text-sm text-[#ECF5F1] focus:outline-none focus:border-emerald-400"
              >
                {districts.map((d) => (
                  <option key={d.id} value={d.id} className="bg-[#0B1713] text-[#ECF5F1]">
                    {d.nameBn} ({d.divisionBn})
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      )}

      {finished ? (
        <div className="py-8 text-center max-w-md mx-auto">
          <div className="w-16 h-16 rounded-2xl well-3d border-amber-400/35 flex items-center justify-center mx-auto mb-4">
            <Award className="w-9 h-9 text-amber-400" />
          </div>
          <h4 className="text-2xl font-bold text-[#ECF5F1] font-mono-num">
            ফলাফল: {toBengaliDigits(score)} / {toBengaliDigits(questions.length)}
          </h4>
          <p className="text-sm text-[#9CB3AA] mt-2">
            শতকরা হার:{' '}
            <span className="font-mono-num font-semibold text-emerald-400">
              {toBengaliDigits(Math.round((score / questions.length) * 100))}%
            </span>
            {savedNotice && ' · ফলাফল সংরক্ষিত হয়েছে'}
          </p>
          <p className="text-sm text-[#9CB3AA] mt-2 leading-relaxed">
            {score === questions.length
              ? 'অসাধারণ! আপনি এই অঞ্চলের ইতিহাস ও ঐতিহ্যে দারুণ দক্ষ।'
              : score >= Math.ceil(questions.length / 2)
                ? 'চমৎকার চেষ্টা! আরও কিছু জেলা ঘুরে দেখলে শতভাগ পাবেন।'
                : 'ভালো শুরু! জেলার ইতিহাস ও খাবার সেকশন পড়ে আবার চেষ্টা করুন।'}
          </p>
          <button
            type="button"
            onClick={() => resetQuiz()}
            className="mt-6 px-5 py-2.5 rounded-xl btn-3d-emerald text-white text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>আবার খেলুন</span>
          </button>
        </div>
      ) : (
        <div>
          <div className="flex items-center justify-between text-xs text-[#9CB3AA] mb-3">
            <span className="flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5 text-emerald-400" />
              <span className="font-mono-num">
                প্রশ্ন {toBengaliDigits(currentIdx + 1)} / {toBengaliDigits(questions.length)}
              </span>
              {currentQuestion.districtNameBn && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-400 font-medium">
                    {currentQuestion.districtNameBn}
                  </span>
                </>
              )}
            </span>
            <span className="font-mono-num text-[#ECF5F1] font-semibold">
              স্কোর: {toBengaliDigits(score)}
            </span>
          </div>

          <div className="w-full h-2 well-3d rounded-full overflow-hidden mb-5">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-amber-400 transition-all duration-300"
              style={{ width: `${((currentIdx + 1) / questions.length) * 100}%` }}
            />
          </div>

          <h4 className="text-lg md:text-xl font-semibold text-[#ECF5F1] mb-4 leading-snug">
            {currentQuestion.questionBn}
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {currentQuestion.optionsBn.map((option, idx) => {
              const isPicked = selectedOption === idx;
              const isCorrect = idx === currentQuestion.correctIndex;
              const revealed = selectedOption !== null;

              let btnStyle =
                'well-3d hover:border-emerald-400/50 text-[#ECF5F1]';
              if (revealed) {
                if (isCorrect) {
                  btnStyle = 'bg-emerald-950/75 border-emerald-400 text-emerald-200 font-medium';
                } else if (isPicked) {
                  btnStyle = 'bg-rose-950/75 border-rose-400 text-rose-200';
                } else {
                  btnStyle = 'well-3d text-[#9CB3AA] opacity-55';
                }
              }

              return (
                <button
                  key={option}
                  type="button"
                  disabled={revealed}
                  onClick={() => handleSelectOption(idx)}
                  className={`text-left px-4 py-3.5 rounded-xl border text-sm transition-all flex items-center justify-between gap-2 cursor-pointer ${btnStyle}`}
                >
                  <span className="flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center font-mono-num text-xs text-emerald-300 shrink-0">
                      {toBengaliDigits(idx + 1)}
                    </span>
                    <span>{option}</span>
                  </span>
                  {revealed && isCorrect && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  )}
                  {revealed && isPicked && !isCorrect && (
                    <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {selectedOption !== null && (
            <div className="mt-5 p-4 rounded-xl well-3d flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="text-sm text-[#ECF5F1] leading-relaxed">
                <span className="font-semibold text-emerald-400">ব্যাখ্যা: </span>
                {currentQuestion.explanationBn}
              </div>
              <button
                type="button"
                onClick={handleNext}
                className="px-5 py-2.5 rounded-xl btn-3d-emerald text-white text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 self-end sm:self-center"
              >
                <span>
                  {currentIdx + 1 < questions.length ? 'পরবর্তী প্রশ্ন' : 'ফলাফল দেখুন'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
