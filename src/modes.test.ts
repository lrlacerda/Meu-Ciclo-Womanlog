import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from './cycle';
import { modeOf, withMode } from './modes';
import { newPregnancy } from './pregnancy';
import { activeProfile, sanitize } from './storage';

describe('modos do app', () => {
  const base = { settings: DEFAULT_SETTINGS, pregnancy: null };

  it('detecta o modo atual', () => {
    expect(modeOf(base)).toBe('padrao');
    expect(modeOf({ ...base, settings: { ...DEFAULT_SETTINGS, simple: true } })).toBe('simples');
    expect(modeOf({ ...base, settings: { ...DEFAULT_SETTINGS, menopause: true } })).toBe('menopausa');
  });

  it('gravidez em andamento vence os outros; encerrada volta ao anterior', () => {
    const preg = newPregnancy({ lmp: '2026-01-01' });
    expect(modeOf({ settings: { ...DEFAULT_SETTINGS, simple: true }, pregnancy: preg })).toBe('gravidez');
    expect(modeOf({ settings: DEFAULT_SETTINGS, pregnancy: { ...preg, ended: { date: '2026-10-01' } } })).toBe('padrao');
  });

  it('trocar de modo liga só um por vez', () => {
    const s = withMode(DEFAULT_SETTINGS, 'simples');
    expect(s).toMatchObject({ simple: true, menopause: false });
    expect(withMode(s, 'menopausa')).toMatchObject({ simple: false, menopause: true });
    expect(withMode(s, 'padrao')).toMatchObject({ simple: false, menopause: false });
  });

  it('o modo simples e a paleta sobrevivem à validação, com valores padrão seguros', () => {
    const d = sanitize({ profiles: [{ id: 'a', settings: { simple: true } }], ui: { palette: 'mint' } })!;
    expect(activeProfile(d).settings.simple).toBe(true);
    expect(d.ui.palette).toBe('mint');
    const old = sanitize({ entries: {}, settings: {} })!;
    expect(activeProfile(old).settings.simple).toBe(false);
    expect(old.ui.palette).toBe('rose');
    expect(sanitize({ profiles: [{ id: 'a' }], ui: { palette: 'neon' } })!.ui.palette).toBe('rose');
  });
});
