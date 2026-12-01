// Pure domain data. No engine, UI, storage, clock or localization dependency.
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.PlayroomPackDomain ||= {};
  root.PlayroomPackDomain.standardDeck = api;
})(globalThis, function () {
  'use strict';
  const SUITS = Object.freeze(['♠', '♥', '♦', '♣']);

  // The 52- and 36-card variants are subsets of this one ordered catalogue.
  const FULL=Object.freeze([
    ...Array.from({length:13},(_,i)=>SUITS.map(suit=>({id:`${suit}${i+2}`,suit,rank:i+2}))).flat(),
    ...['red','black'].map(color=>({id:`joker-${color}`,suit:'★',rank:15,joker:true,color}))
  ].map(Object.freeze));

  function create(size, { exclude = [] } = {}) {
    if (![36, 52, 54].includes(size)) throw new RangeError('DECK_SIZE_UNSUPPORTED');
    if (!Array.isArray(exclude) || exclude.some(id => typeof id !== 'string')) {
      throw new TypeError('DECK_EXCLUSIONS_INVALID');
    }
    const cards = size === 54 ? FULL : FULL.filter(card => !card.joker && (size === 52 || card.rank >= 6));
    const known = new Set(cards.map(card => card.id));
    if (new Set(exclude).size !== exclude.length || exclude.some(id => !known.has(id))) {
      throw new RangeError('DECK_EXCLUSION_UNKNOWN');
    }
    const omitted = new Set(exclude);
    return cards.filter(card => !omitted.has(card.id)).map(card => ({...card}));
  }

  return Object.freeze({ create, suits: SUITS });
});
