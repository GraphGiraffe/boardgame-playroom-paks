'use strict';

const fs = require('node:fs');
const path = require('node:path');
require('../shared/asset-packs/element-icons/renderer.js');
const {face} = require('../shared/asset-packs/elemental-deck/renderer.js');

function card(transform, options) {
 const artwork = face(options);
 if (!artwork) throw new Error('Invalid elemental cover card');
 const body = artwork.slice(artwork.indexOf('>') + 1, artwork.lastIndexOf('</svg>'));
 return `  <g transform="${transform}">${body}</g>`;
}

const template = fs.readFileSync(path.join(__dirname, '../docs/design/catalog-covers/cover-template.svg'), 'utf8');
const cards = [
 card('translate(64 21) rotate(-14 48 67) scale(.48)', {color:'green',value:'10',effect:'⇄'}),
 card('translate(140 21) rotate(13 48 67) scale(.48)', {color:'red',value:'Q',effect:'suit-picker'})
];
process.stdout.write(template.replace('  <!-- Insert the game artwork here. Scale this layer to fit above the shadow. -->', cards.join('\n')));
