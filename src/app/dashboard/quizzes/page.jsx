'use client';

import React, { useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import {
  HelpCircle,
  Award,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Sparkles,
  BookOpen,
  ArrowRight,
  Brain,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

const QUIZZES = [
  {
    id: 'gut-health',
    title: 'Gut Microbiome & Digestive Vitality',
    category: 'Digestive Health',
    description: 'Test your understanding of gut flora diversity, dietary fiber fermentation, and acid reflux management.',
    questions: [
      {
        question: 'What is the scientifically recommended diversity target for unique plant foods per week to support microbial richness?',
        options: [
          '5 to 10 unique plants',
          '15 to 20 unique plants',
          '25 to 35 unique plants',
          'Only green leafy vegetables count',
        ],
        correct: 2,
        explanation:
          'The American Gut Project showed that individuals consuming 30 or more diverse plant types per week had significantly more diverse short-chain fatty acid-producing gut microbiomes.',
      },
      {
        question: 'How does late evening dining (within 2 hours of sleeping) exacerbate acid reflux symptoms?',
        options: [
          'It neutralizes gastric hydrochloric acid too quickly',
          'Loss of gravitational clearance allows gastric contents to reflux toward the lower esophageal sphincter',
          'It destroys commensal gut bacteria in the small intestine',
          'It causes immediate nutrient malabsorption',
        ],
        correct: 1,
        explanation:
          'Lying supine removes gravitational clearance, allowing acidic gastric contents to pool against the lower esophageal sphincter, causing mucosal irritation.',
      },
      {
        question: 'What essential metabolite do gut microbes produce when fermenting prebiotic soluble fiber?',
        options: [
          'Short-Chain Fatty Acids (SCFAs) like Butyrate',
          'Apolipoprotein B particles',
          'Excess LDL cholesterol',
          'Lactic acid build-up in skeletal muscle',
        ],
        correct: 0,
        explanation:
          'SCFAs (particularly butyrate, acetate, and propionate) fuel colonocytes, regulate intestinal mucosal barrier integrity, and modulate systemic immune inflammation.',
      },
    ],
  },
  {
    id: 'circadian-sleep',
    title: 'Circadian Hygiene & Deep Sleep',
    category: 'Sleep & Mental Wellness',
    description: 'Discover how light entrainment, thermoregulation, and timing modulate restorative slow-wave sleep.',
    questions: [
      {
        question: 'What is the primary physiological environmental cue (zeitgeber) that aligns the master hypothalamic clock (SCN)?',
        options: [
          'Morning daylight exposure within 30-60 minutes of waking',
          'Drinking iced water immediately after waking',
          'Performing heavy weightlifting at 10 PM',
          'Taking melatonin gummies with breakfast',
        ],
        correct: 0,
        explanation:
          'Natural sunlight stimulates melanopsin-containing retinal ganglion cells, which directly signal the suprachiasmatic nucleus to synchronize daytime alertness and start the timer for evening melatonin release.',
      },
      {
        question: 'To initiate and maintain deep non-REM restorative sleep, human core body temperature must:',
        options: [
          'Increase by 2°C to induce perspiration',
          'Decrease by approximately 1°C (2-3°F)',
          'Remain strictly identical to midday body temperature',
          'Fluctuate rapidly between extremes',
        ],
        correct: 1,
        explanation:
          'The body must cool down by ~1°C to transition into deep non-REM sleep. Cooler ambient bedroom temperatures (65-68°F / 18-20°C) facilitate this heat dissipation.',
      },
      {
        question: 'What is the average metabolic half-life of caffeine in an adult?',
        options: [
          '30 minutes to 1 hour',
          '2 to 3 hours',
          '5 to 7 hours',
          '24 hours',
        ],
        correct: 2,
        explanation:
          'Caffeine has an average half-life of 5 to 7 hours, meaning a quarter of it remains active in the brain 10-12 hours after consumption, disrupting sleep architecture and restorative delta waves.',
      },
    ],
  },
  {
    id: 'cardio-metabolic',
    title: 'Cardiovascular Care & Biomarkers',
    category: 'Cardiology',
    description: 'Explore modern vascular health concepts: ApoB particle counts, resting blood pressure, and Zone 2 aerobic base.',
    questions: [
      {
        question: 'Why do clinical preventive cardiologists consider Apolipoprotein B (ApoB) a more accurate atherogenic marker than standard LDL-C mass?',
        options: [
          'ApoB counts the exact number of plaque-causing particles rather than just the cholesterol mass inside them',
          'ApoB only measures dietary fats absorbed during lunch',
          'LDL-C does not exist in human blood',
          'ApoB is an enzyme that dissolves blood clots',
        ],
        correct: 0,
        explanation:
          'Each atherogenic particle (LDL, VLDL, IDL) carries exactly one molecule of ApoB. Measuring ApoB provides the true particle concentration capable of penetrating the vascular endothelium.',
      },
      {
        question: 'What is the primary metabolic adaptation achieved through regular Zone 2 low-intensity aerobic training?',
        options: [
          'Immediate hypertrophy of fast-twitch muscle fibers',
          'Increased mitochondrial density and enhanced cellular fat oxidation capacity',
          'Permanent elevation of resting blood pressure',
          'Rapid depletion of bone mineral density',
        ],
        correct: 1,
        explanation:
          'Zone 2 cardiovascular training specifically trains mitochondrial efficiency in type I muscle fibers, boosting metabolic flexibility and lactate clearance.',
      },
    ],
  },
];

export default function QuizzesPage() {
  const [selectedQuiz, setSelectedQuiz] = useState(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [showExplanation, setShowExplanation] = useState(false);
  const [completed, setCompleted] = useState(false);

  const startQuiz = (quiz) => {
    setSelectedQuiz(quiz);
    setCurrentQuestionIndex(0);
    setSelectedAnswers({});
    setShowExplanation(false);
    setCompleted(false);
  };

  const handleSelectOption = (index) => {
    if (showExplanation) return;
    setSelectedAnswers({
      ...selectedAnswers,
      [currentQuestionIndex]: index,
    });
    setShowExplanation(true);
  };

  const nextQuestion = () => {
    setShowExplanation(false);
    if (currentQuestionIndex + 1 < selectedQuiz.questions.length) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else {
      setCompleted(true);
    }
  };

  const calculateScore = () => {
    if (!selectedQuiz) return 0;
    let score = 0;
    selectedQuiz.questions.forEach((q, idx) => {
      if (selectedAnswers[idx] === q.correct) score++;
    });
    return score;
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-4xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-600 bg-teal-50 px-2.5 py-0.5 rounded-full border border-teal-200 mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              Pillar 4: Improve & Learn
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Health Awareness & Clinical Quizzes
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Engage with interactive clinical quizzes to test your knowledge of gut health, circadian hygiene, and cardiovascular metrics.
            </p>
          </div>
        </div>

        {!selectedQuiz ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {QUIZZES.map((quiz) => (
              <Card key={quiz.id} hover className="p-6 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-teal-50 text-teal-700 uppercase tracking-wider">
                    {quiz.category}
                  </span>
                  <h3 className="text-base font-bold text-slate-900 mt-2 mb-2">{quiz.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed mb-4">
                    {quiz.description}
                  </p>
                </div>
                <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs text-slate-400">
                    {quiz.questions.length} Questions
                  </span>
                  <Button size="sm" variant="primary" onClick={() => startQuiz(quiz)}>
                    Start Quiz →
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="p-6 md:p-8 space-y-6">
            {/* Quiz Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <span className="text-xs font-semibold text-teal-700 uppercase">
                  {selectedQuiz.category}
                </span>
                <h2 className="text-lg font-bold text-slate-900">{selectedQuiz.title}</h2>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setSelectedQuiz(null)}>
                Exit Quiz
              </Button>
            </div>

            {!completed ? (
              <div className="space-y-6">
                {/* Progress bar */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-slate-500">
                    <span>
                      Question {currentQuestionIndex + 1} of {selectedQuiz.questions.length}
                    </span>
                    <span>
                      {Math.round(((currentQuestionIndex + 1) / selectedQuiz.questions.length) * 100)}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-teal-600 transition-all duration-300"
                      style={{
                        width: `${((currentQuestionIndex + 1) / selectedQuiz.questions.length) * 100}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Question */}
                <h3 className="text-base md:text-lg font-bold text-slate-900 leading-snug">
                  {selectedQuiz.questions[currentQuestionIndex].question}
                </h3>

                {/* Options */}
                <div className="space-y-2.5">
                  {selectedQuiz.questions[currentQuestionIndex].options.map((option, idx) => {
                    const isSelected = selectedAnswers[currentQuestionIndex] === idx;
                    const isCorrect = selectedQuiz.questions[currentQuestionIndex].correct === idx;
                    let style = 'bg-white border-slate-200 hover:border-teal-500 hover:bg-slate-50';

                    if (showExplanation) {
                      if (isCorrect) {
                        style = 'bg-emerald-50 border-emerald-400 text-emerald-900 font-semibold';
                      } else if (isSelected) {
                        style = 'bg-rose-50 border-rose-400 text-rose-900 line-through';
                      } else {
                        style = 'bg-slate-50 border-slate-200 text-slate-400 opacity-60';
                      }
                    }

                    return (
                      <button
                        key={idx}
                        disabled={showExplanation}
                        onClick={() => handleSelectOption(idx)}
                        className={`w-full text-left p-3.5 rounded-xl border text-sm transition flex items-center justify-between ${style}`}
                      >
                        <span>{option}</span>
                        {showExplanation && isCorrect && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 ml-2" />
                        )}
                        {showExplanation && isSelected && !isCorrect && (
                          <XCircle className="w-4 h-4 text-rose-600 flex-shrink-0 ml-2" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Explanation Card */}
                {showExplanation && (
                  <div className="p-4 rounded-xl bg-teal-50/70 border border-teal-200 text-xs text-teal-950 space-y-1 animate-fade-in">
                    <div className="flex items-center gap-1.5 font-bold text-teal-900">
                      <Brain className="w-4 h-4 text-teal-600" />
                      <span>Clinical Reasoning:</span>
                    </div>
                    <p className="leading-relaxed">
                      {selectedQuiz.questions[currentQuestionIndex].explanation}
                    </p>
                  </div>
                )}

                {/* Navigation Button */}
                {showExplanation && (
                  <div className="flex justify-end pt-2">
                    <Button variant="primary" onClick={nextQuestion} className="gap-2">
                      {currentQuestionIndex + 1 < selectedQuiz.questions.length
                        ? 'Next Question'
                        : 'View Results'}
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              /* Results Screen */
              <div className="py-8 text-center space-y-5">
                <div className="w-16 h-16 mx-auto bg-amber-100 text-amber-600 rounded-full flex items-center justify-center">
                  <Award className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-slate-900">Quiz Completed!</h3>
                  <p className="text-sm text-slate-500 mt-1">
                    You scored{' '}
                    <strong className="text-slate-900">
                      {calculateScore()} out of {selectedQuiz.questions.length}
                    </strong>
                  </p>
                </div>

                <div className="p-4 max-w-sm mx-auto rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>
                    Knowledge Milestone Awarded: &quot;Health Literacy Explorer&quot;
                  </span>
                </div>

                <div className="flex justify-center gap-3 pt-3">
                  <Button variant="outline" onClick={() => startQuiz(selectedQuiz)} className="gap-1.5">
                    <RotateCcw className="w-4 h-4" />
                    Retake Quiz
                  </Button>
                  <Button variant="primary" onClick={() => setSelectedQuiz(null)}>
                    Explore More Quizzes
                  </Button>
                </div>
              </div>
            )}
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
