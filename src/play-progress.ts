import { heroLevel } from './content/progress';
import { firstAidTips, heroTexts, netTips } from './content/skills';
import type { FightEvent, HeroPowers } from './core/combat';
import type { SaveGame } from './core/save';
import { learnedSkills, learnSkill, powersOf, skillsToChoose, type SkillId } from './core/skills';
import type { Game } from './game/create-game';
import { createHeroButton, showHeroWindow } from './ui/hero-window';

export interface ProgressOptions {
  readonly ui: HTMLElement;
  readonly game: Game;
  readonly save: () => SaveGame;
  readonly keep: (changes: Partial<SaveGame>) => void;
  /** Stops the city and returns what to call when the window is closed. */
  readonly pause: () => () => void;
  readonly say: (text: string) => void;
}

export interface Progress {
  readonly button: HTMLButtonElement;
  readonly has: (skill: SkillId) => boolean;
  readonly powers: () => HeroPowers;
  /** Tells about a new level. Called when no window covers the message. */
  readonly announce: () => void;
  /** Advice for what has just happened in a fight, from a hero who knows better. */
  readonly tipFor: (event: FightEvent) => string | undefined;
}

/** Connects the hero's level and skills with the save, the fights and the window showing them. */
export function startProgress({ ui, game, save, keep, pause, say }: ProgressOptions): Progress {
  const chosen = (): readonly SkillId[] => save().skills ?? [];
  const level = (): number => heroLevel(save()).level;
  const skills = (): readonly SkillId[] => learnedSkills(chosen(), level());
  const waiting = (): number => skillsToChoose(chosen(), level());
  const has = (skill: SkillId): boolean => skills().includes(skill);
  const powers = (): HeroPowers => powersOf(skills());

  const open = createHeroButton(() => {
    showHeroWindow(ui, {
      state: () => ({
        hero: save().hero,
        level: heroLevel(save()),
        skills: skills(),
        toChoose: waiting(),
      }),
      onLearn: (skill) => {
        keep({ skills: learnSkill(chosen(), level(), skill) });
        open.call(waiting() > 0);
        game.setPowers(powers());
      },
      onClosed: pause(),
    });
  });
  open.call(waiting() > 0);

  const nextNetTip = inTurn(netTips);
  const nextAidTip = inTurn(firstAidTips);
  let toldLevel = level();
  return {
    button: open.element,
    has,
    powers,
    announce() {
      if (level() <= toldLevel) return;
      toldLevel = level();
      open.call(waiting() > 0);
      say(
        [heroTexts.newLevel(toldLevel), ...(waiting() > 0 ? [heroTexts.skillWaits] : [])].join(' '),
      );
    },
    tipFor(event) {
      if (event.type === 'hero-tired' && has('first-aid')) return nextAidTip();
      const beaten = event.type === 'opponent-gave-up' && event.opponent.kind === 'spam';
      return beaten && has('net-safety') ? nextNetTip() : undefined;
    },
  };
}

function inTurn(texts: readonly string[]): () => string | undefined {
  let next = 0;
  return () => texts[next++ % texts.length];
}
