import type { Flow, Mucus, OvTest, PregTest } from './cycle';

export const FLOWS: { id: Flow; label: string }[] = [
  { id: 'spotting', label: 'Escorrimento' },
  { id: 'light', label: 'Fraco' },
  { id: 'medium', label: 'Médio' },
  { id: 'heavy', label: 'Intenso' },
];

export const SYMPTOMS = [
  'Cólica',
  'Dor de cabeça',
  'Enxaqueca',
  'Dor nas costas',
  'Dor nas articulações',
  'Dor nas pernas',
  'Dor na ovulação',
  'Inchaço',
  'Retenção de líquido',
  'Seios sensíveis',
  'Acne',
  'Pele oleosa',
  'Cabelo oleoso',
  'Náusea',
  'Tontura',
  'Fadiga',
  'Insônia',
  'Desejo por comida',
  'Apetite aumentado',
  'Falta de apetite',
  'Constipação',
  'Diarreia',
  'Gases',
  'Alteração intestinal',
  'Corrimento',
  'Coceira',
  'Sangramento fora do período',
  'Libido alta',
  'Libido baixa',
  'Ondas de calor',
  'Suor noturno',
  'Mãos e pés frios',
  'Calafrios',
  'Desajeitada',
  'Feridas',
  'Dificuldade de concentração',
];

export const MOODS = [
  'Feliz',
  'Calma',
  'Animada',
  'Energética',
  'Carinhosa',
  'Sensível',
  'Irritada',
  'Nervosa',
  'Ansiosa',
  'Estressada',
  'Triste',
  'Apática',
  'Cansada',
  'Confusa',
  'Autocrítica',
  'Culpada',
];

export const MUCUS: { id: Mucus; label: string }[] = [
  { id: 'none', label: 'Sem muco' },
  { id: 'sticky', label: 'Pegajoso' },
  { id: 'creamy', label: 'Cremoso' },
  { id: 'watery', label: 'Aquoso' },
  { id: 'eggwhite', label: 'Clara de ovo' },
];

export const OV_TESTS: { id: OvTest; label: string }[] = [
  { id: 'negative', label: 'Negativo' },
  { id: 'positive', label: 'Positivo' },
  { id: 'peak', label: 'Pico' },
];

export const PREG_TESTS: { id: PregTest; label: string }[] = [
  { id: 'negative', label: 'Negativo' },
  { id: 'positive', label: 'Positivo' },
];

export const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const MONTHS_SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const WD = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
export const weekdays = (weekStart: 0 | 1) => (weekStart === 1 ? [...WD.slice(1), WD[0]] : WD);
const WD3 = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
export const weekdays3 = (weekStart: 0 | 1) => (weekStart === 1 ? [...WD3.slice(1), WD3[0]] : WD3);

// Pictogramas (emoji) para reconhecer sintomas e humores de relance.
export const SYMPTOM_EMOJI: Record<string, string> = {
  'Cólica': '😖', 'Dor de cabeça': '🤕', 'Enxaqueca': '🤯', 'Dor nas costas': '🦴', 'Dor nas articulações': '🦵', 'Dor nas pernas': '🦵',
  'Dor na ovulação': '⚡', 'Inchaço': '🎈', 'Retenção de líquido': '💧', 'Seios sensíveis': '💗', 'Acne': '🔴', 'Pele oleosa': '✨',
  'Cabelo oleoso': '💇', 'Náusea': '🤢', 'Tontura': '😵‍💫', 'Fadiga': '🥱', 'Insônia': '🌙', 'Desejo por comida': '🍫',
  'Apetite aumentado': '🍽️', 'Falta de apetite': '😶', 'Constipação': '🚽', 'Diarreia': '🚽', 'Gases': '💨', 'Alteração intestinal': '🚽',
  'Corrimento': '💦', 'Coceira': '😣', 'Sangramento fora do período': '🩸', 'Libido alta': '🔥', 'Libido baixa': '❄️', 'Ondas de calor': '🥵',
  'Suor noturno': '💦', 'Mãos e pés frios': '🥶', 'Calafrios': '🥶', 'Desajeitada': '🤪', 'Feridas': '🩹', 'Dificuldade de concentração': '🧠',
};

export const MOOD_EMOJI: Record<string, string> = {
  'Feliz': '😊', 'Calma': '😌', 'Animada': '🤩', 'Energética': '⚡', 'Carinhosa': '🥰', 'Sensível': '🥺', 'Irritada': '😠', 'Nervosa': '😬',
  'Ansiosa': '😰', 'Estressada': '😫', 'Triste': '😢', 'Apática': '😐', 'Cansada': '😴', 'Confusa': '😕', 'Autocrítica': '😔', 'Culpada': '😞',
};
