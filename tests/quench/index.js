// In-Foundry tests, run with the Quench module in a local test world before each release (see docs/testing.md).
// They cover what needs the Foundry runtime: DataModel validation, derived data on real actors, and Active Effects.

/**
 * Builds an in-memory actor (nothing is saved to the world).
 *
 * @param {object} data - Actor creation data.
 * @returns {Actor} The prepared actor.
 */
function makeActor(data) {
  return new Actor.implementation({ name: 'Quench test actor', ...data });
}

/** Dana Reyes from the Player's Handbook, Chapter 3. */
const DANA = {
  type: 'character',
  system: {
    attributes: {
      str: { initial: 30 },
      agi: { initial: 35 },
      tou: { initial: 35 },
      per: { initial: 38 },
      int: { initial: 31 },
      wil: { initial: 29 },
      pre: { initial: 26 },
      res: { initial: 27 },
    },
    health: { value: 20 },
    origin: { era: 'signal' },
  },
};

Hooks.on('quenchReady', (quench) => {
  quench.registerBatch(
    'synterra.data-models',
    (context) => {
      const { describe, it, assert } = context;

      describe('Schema validation', () => {
        it('accepts a valid character and fills defaults', () => {
          const actor = makeActor({ type: 'character' });
          assert.equal(actor.system.size, 'medium');
          assert.equal(actor.system.attributes.str.initial, 30);
          assert.equal(actor.system.fatigue, 0);
        });

        it('rejects a Size that is not on the scale', () => {
          assert.throws(() => makeActor({ type: 'character', system: { size: 'huge' } }));
        });

        it('rejects Fatigue above 4', () => {
          assert.throws(() => makeActor({ type: 'character', system: { fatigue: 5 } }));
        });

        it('rejects a skill with training above +70', () => {
          assert.throws(() =>
            makeActor({ type: 'character', items: [{ name: 'Dodge', type: 'skill', system: { training: 75 } }] }),
          );
        });

        it('accepts an Earth page with two Eras', () => {
          const page = new foundry.documents.JournalEntryPage({
            name: 'Test Earth',
            type: 'earth',
            system: { eras: ['iron', 'lattice'], mana: 'wild' },
          });
          assert.isTrue(page.system.mixedEra);
        });
      });

      describe('Derived data', () => {
        it('matches the Dana Reyes example', () => {
          const dana = makeActor(DANA);
          assert.equal(dana.system.health.max, 20);
          assert.equal(dana.system.damageBonus, 1);
          assert.equal(dana.system.movement.walk, 7);
          assert.equal(dana.system.initiative, 6);
          assert.equal(dana.system.strain.threshold, 5);
          assert.equal(dana.system.anchor.points.max, 2);
          assert.equal(dana.system.carry.limit, 13);
        });

        it('rates a skill as attribute + training', () => {
          const dana = makeActor({
            ...DANA,
            items: [{ name: 'Dodge', type: 'skill', system: { key: 'dodge', attribute: 'agi', training: 15 } }],
          });
          assert.equal(dana.getSkill('dodge').system.rating, 50);
        });

        it('takes worn armor into account by location', () => {
          const dana = makeActor({
            ...DANA,
            items: [
              {
                name: 'Kevlar vest',
                type: 'armor',
                system: { carried: 'worn', coverage: ['torso'], values: { kinetic: 2, ballistic: 6, energy: 1 } },
              },
            ],
          });
          assert.deepEqual(dana.system.armor.torso, { kinetic: 2, ballistic: 6, energy: 1 });
          assert.deepEqual(dana.system.armor.head, { kinetic: 0, ballistic: 0, energy: 0 });
        });

        it('moves an animal at three times its Move', () => {
          const horse = makeActor({
            type: 'creature',
            system: { size: 'large', attributes: { agi: { initial: 40 } }, movement: { mode: 'animal' } },
          });
          assert.equal(horse.system.movement.walk, 24);
        });
      });

      describe('Skills compendium', () => {
        it('finds a skill the actor does not own in the compendium', async () => {
          const dana = makeActor(DANA);
          const { item, owned } = await dana.resolveSkill('medicine-signal');
          assert.isFalse(owned);
          assert.equal(item?.system.attribute, 'int');
          assert.isTrue(item?.system.starred);
        });

        it('prefers the actor own skill', async () => {
          const dana = makeActor({
            ...DANA,
            items: [{ name: 'Dodge', type: 'skill', system: { key: 'dodge', attribute: 'agi', training: 15 } }],
          });
          const { owned } = await dana.resolveSkill('dodge');
          assert.isTrue(owned);
        });
      });

      describe('Active Effects', () => {
        it('applies an installed implant and ignores one that is not installed', () => {
          const muscleWeave = (installed) => ({
            name: 'Muscle-weave',
            type: 'cyberware',
            system: { installed, integration: 2 },
            effects: [
              {
                name: 'Muscle-weave',
                transfer: true,
                system: { changes: [{ key: 'system.bonuses.attributes.str', type: 'add', value: '10' }] },
              },
            ],
          });
          const installed = makeActor({ ...DANA, items: [muscleWeave(true)] });
          const shelved = makeActor({ ...DANA, items: [muscleWeave(false)] });
          assert.equal(installed.system.attributes.str.value, 40);
          assert.equal(installed.system.strain.permanent, 2);
          assert.equal(shelved.system.attributes.str.value, 30);
        });
      });
    },
    { displayName: 'Synterra: data models' },
  );
});
