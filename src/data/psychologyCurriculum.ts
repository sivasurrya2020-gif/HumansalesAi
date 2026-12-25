import { AcademyTier, PsychologyLesson } from '../types/psychologyAcademy';
import { BEGINNER_PSYCHOLOGY_LESSONS } from './psychologyLessonsBeginner';
import { INTERMEDIATE_PSYCHOLOGY_LESSONS } from './psychologyLessonsIntermediate';
import { ADVANCED_EXPERT_PSYCHOLOGY_LESSONS } from './psychologyLessonsAdvancedExpert';

export const ALL_PSYCHOLOGY_LESSONS: PsychologyLesson[] = [
  ...BEGINNER_PSYCHOLOGY_LESSONS,
  ...INTERMEDIATE_PSYCHOLOGY_LESSONS,
  ...ADVANCED_EXPERT_PSYCHOLOGY_LESSONS,
];

export const ACADEMY_TIERS: AcademyTier[] = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];

export function getLessonsByTier(tier: AcademyTier): PsychologyLesson[] {
  return ALL_PSYCHOLOGY_LESSONS.filter((l) => l.tier === tier);
}

export function getLessonById(id: string): PsychologyLesson | undefined {
  return ALL_PSYCHOLOGY_LESSONS.find((l) => l.id === id);
}
