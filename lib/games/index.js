import coda from './coda.js';
import reversi from './reversi.js';
import omok from './omok.js';
import rummi from './rummi.js';
import yacht from './yacht.js';

export const LIST = [coda, rummi, yacht, reversi, omok];
export const GAMES = Object.fromEntries(LIST.map(g => [g.id, g]));
