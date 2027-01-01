import type { HeroPowers } from '../core/combat';
import { gearInUse, type HatId } from '../core/gear';
import type { HeroLook } from '../core/hero';
import { powersOf } from '../core/powers';
import type { SaveGame } from '../core/save';
import { learnedSkills, upgradedSkills } from '../core/skills';
import { statsInUse } from '../core/stats';
import { FIRST_TOY, type ToyId } from '../core/toys';
import { ownedItems } from './items';
import { heroLevel } from './progress';

/** What the hero of this save looks like and can do in a fight. */
export interface HeroOutfit {
  readonly look: HeroLook;
  readonly toy: ToyId;
  readonly hat: HatId | undefined;
  readonly powers: HeroPowers;
}

export function outfitOf(save: SaveGame): HeroOutfit {
  const { level } = heroLevel(save);
  const owned = ownedItems(save);
  const gear = gearInUse(save.gear, owned);
  const chosen = save.skills ?? [];
  return {
    look: save.hero.look,
    toy: save.toy && owned.includes(save.toy) ? save.toy : FIRST_TOY,
    hat: gear.hat,
    powers: powersOf(
      learnedSkills(chosen, level),
      gear,
      statsInUse(save.stats, level),
      upgradedSkills(save.upgrades ?? [], chosen, level),
    ),
  };
}
