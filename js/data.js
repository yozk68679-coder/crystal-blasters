// ゲームの データ（かずを かえたいときは ここ）
'use strict';
const ORES = {
  iron: { name: 'てつ', color: 0x71859c, top: 0xb4c8dc, glow: 0xb8d4ff },
  gold: { name: 'きん', color: 0xf09a00, top: 0xffd038, glow: 0xffc030 },
  emerald: { name: 'エメラルド', color: 0x22d68a, glow: 0x4dffb0 },
  diamond: { name: 'ダイヤ', color: 0x9be8ff, glow: 0xc8f6ff },
  amethyst: { name: 'アメジスト', color: 0xa45cf0, glow: 0xc58cff },
  ruby: { name: 'ルビー', color: 0xf0405c, glow: 0xff7088 },
  ice: { name: 'こおり', color: 0x7cc8ff, glow: 0xb0e4ff },
  bolt: { name: 'かみなりいし', color: 0xffe94a, glow: 0xfff59a },
  star: { name: 'ほしの かけら', color: 0xff9be8, glow: 0xffc8f4 },
};
const GUNS = [
  { id: 'iron', name: 'アイアンガン', atk: 12, text: 'きほんの じゅう', need: { iron: 3 }, cd: .38, speed: 34, ready: true },
  { id: 'gold', name: 'ゴールドガン', atk: 21, text: 'きんいろの ひかりの たま', need: { gold: 4, iron: 2 }, cd: .42, speed: 36, ready: true },
  { id: 'emerald', name: 'エメラルドガン', atk: 28, text: 'てきを おいかける まほうの たま', need: { emerald: 5, gold: 2 }, cd: .55, speed: 20, homing: true, ready: true },
  { id: 'diamond', name: 'ダイヤモンドガン', atk: 40, text: 'つきぬける レーザー', need: { diamond: 5, iron: 3 }, cd: .7, ready: true },
  { id: 'amethyst', name: 'アメジストガン', atk: 46, text: 'むらさきの ばくはつ', need: { amethyst: 6, gold: 2 }, cd: .7, speed: 26, aoe: 4, ready: true },
  { id: 'magma', name: 'マグマガン', atk: 52, text: 'ほのおの ばくはつ', need: { ruby: 6, gold: 3 }, cd: .75, speed: 24, aoe: 4.6, ready: true },
  { id: 'freeze', name: 'フリーズガン', atk: 58, text: 'てきを こおらせる', need: { ice: 6, diamond: 3 }, cd: .6, speed: 32, ready: true },
  { id: 'thunder', name: 'サンダーガン', atk: 74, text: 'つぎつぎ つながる かみなり', need: { bolt: 7, amethyst: 4 }, cd: .75, ready: true },
  { id: 'rainbow', name: 'レインボーガン', atk: 91, text: 'なないろの ばくはつ', need: { gold: 2, emerald: 2, diamond: 2, amethyst: 2, ruby: 2, ice: 2, bolt: 2 }, cd: .8, speed: 26, aoe: 6, ready: true },
  { id: 'galaxy', name: 'ギャラクシーガン', atk: 150, text: 'ほしと いんせきが ふってくる', need: { star: 10, bolt: 5, diamond: 5 }, cd: 1.5, aoe: 9, ready: true },
];
const PRACTICE = { id: 'practice', name: 'れんしゅうガン', atk: 6, text: 'さいしょの じゅう', cd: .4, speed: 28, ready: true };
const gunById = id => GUNS.find(g => g.id === id) || PRACTICE;
const FOES = {
  mallow: { hp: 18, color: 0xff8fb0, belly: 0xffd9e4, feet: 0xe0608a, deco: 'sprout', size: .85, speed: 3, drops: ['iron', 'gold'] },
  leaf: { hp: 26, color: 0x7ccf4a, belly: 0xe4f7b8, feet: 0x4d9a34, deco: 'leaf', size: .95, speed: 3.2, drops: ['iron', 'gold'] },
  frost: { hp: 84, color: 0x7cd4ff, belly: 0xf0fcff, feet: 0x3c8cd0, deco: 'ice', size: 1.02, speed: 3.4, drops: ['ice', 'diamond'] },
  ember: { hp: 84, color: 0xff5a48, belly: 0xffdc9c, feet: 0xb02c3c, deco: 'fire', size: 1.02, speed: 3.6, drops: ['ruby', 'amethyst'] },
  nova: { hp: 150, color: 0xffd23c, belly: 0xfff8d0, feet: 0xe08a28, deco: 'star', size: 1.08, speed: 3.6, drops: ['bolt', 'star'] },
  moon: { hp: 150, color: 0xc07cff, belly: 0xf4e4ff, feet: 0x7c44c8, deco: 'moon', size: 1.08, speed: 3.5, drops: ['star', 'amethyst'] },
  rock: { hp: 42, color: 0xff9240, belly: 0xffe2b4, feet: 0xc8542a, deco: 'horn', size: 1, speed: 3.4, drops: ['iron', 'gold', 'emerald'] },
};
const RULE = { hearts: 5, speed: 9.6, mineTime: .95, oreUnits: 3, oreBack: 20, foeBack: 12, healWait: 7, healEach: 4, kills: 3, turns: { stars: 2 } } // turns: いちどに おそってくる かず（ふつうは 1）;
// ばしょ。need の どれか 1つを もっていると はいれる
const AREAS = {
  field: { name: 'はじまりの そうげん' }, vault: { name: 'じゅうの ほかんこ' }, mine: { name: 'きらめき こうざん', short: 'きらめき' },
  deep: { name: 'ほうせきの しんそう', short: 'しんそう', need: ['gold', 'emerald'], hint: 'ゴールドガンか エメラルドガンを つくると ひらくよ', back: [47.7, -52.1, .5], ores: ['diamond', 'amethyst', 'ruby', 'ice'] },
  stars: { name: 'ほしふる こうざん', short: 'ほしふる', need: ['diamond', 'amethyst'], hint: 'ダイヤモンドガンか アメジストガンを つくると ひらくよ', back: [-47.7, -52.1, -.5], ores: ['bolt', 'star', 'diamond', 'amethyst'] },
};
