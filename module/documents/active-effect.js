// @ts-check
// Synterra's ActiveEffect document: effects on gear apply only while it's worn or equipped, and effects on cyberware
// only while it's installed.

/**
 * ActiveEffect document class.
 */
export default class SynterraActiveEffect extends foundry.documents.ActiveEffect {
  /**
   * Suppresses item effects whose item isn't in use.
   *
   * @override
   * @returns {boolean} True when the effect should not apply.
   */
  get isSuppressed() {
    if (super.isSuppressed) return true;
    const item = this.parent;
    if (!(item instanceof Item)) return false;
    if (item.type === 'cyberware') return !item.system.installed;
    if (item.system.isPhysical) return !['worn', 'equipped'].includes(item.system.carried) || !item.system.powered;
    return false;
  }
}
