import type { Settings } from './cycle';
import type { Pregnancy } from './pregnancy';

export type Mode = 'padrao' | 'simples' | 'gravidez' | 'menopausa';

/** Modo atual do perfil: gravidez em andamento tem prioridade; depois menopausa, simples e padrão. */
export function modeOf(p: { settings: Settings; pregnancy: Pregnancy | null }): Mode {
  if (p.pregnancy && !p.pregnancy.ended) return 'gravidez';
  if (p.settings.menopause) return 'menopausa';
  if (p.settings.simple) return 'simples';
  return 'padrao';
}

/** Ajustes para os modos que não dependem de dados extras. A gravidez é tratada à parte (precisa de datas). */
export function withMode(settings: Settings, mode: Exclude<Mode, 'gravidez'>): Settings {
  return { ...settings, menopause: mode === 'menopausa', simple: mode === 'simples' };
}
