// @ts-check
// Every data model, keyed by document subtype, for registration in CONFIG during init.

import CharacterData from './actor/character.js';
import CreatureData from './actor/creature.js';
import NpcData from './actor/npc.js';
import VehicleData from './actor/vehicle.js';
import TestMessageData from './chat/test.js';
import { PowerData, SpellData } from './item/ability.js';
import { CareerData, UpbringingData } from './item/background.js';
import { ArmorData, ContainerData, CyberwareData, GearData, WeaponData } from './item/equipment.js';
import { FacetData, TraitData } from './item/facet.js';
import SkillData from './item/skill.js';
import { AfflictionData, InjuryData } from './item/state.js';
import EarthData from './journal/earth.js';

export const ACTOR_MODELS = {
  character: CharacterData,
  npc: NpcData,
  creature: CreatureData,
  vehicle: VehicleData,
};

export const ITEM_MODELS = {
  skill: SkillData,
  facet: FacetData,
  trait: TraitData,
  spell: SpellData,
  power: PowerData,
  weapon: WeaponData,
  armor: ArmorData,
  gear: GearData,
  container: ContainerData,
  cyberware: CyberwareData,
  upbringing: UpbringingData,
  career: CareerData,
  injury: InjuryData,
  affliction: AfflictionData,
};

export const JOURNAL_PAGE_MODELS = { earth: EarthData };

export const CHAT_MESSAGE_MODELS = { test: TestMessageData };
