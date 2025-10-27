// ====== Utilidades ======
const $ = (q) => document.querySelector(q);

const apiBase = 'https://pokeapi.co/api/v2';

// UI Refs
const UI = {
  sprite: $('#sprite'),
  name: $('#name'),
  flavor: $('#flavor'),
  types: $('#types'),
  abilities: $('#abilities'),
  moves: $('#moves'),
  mini: { root: $('#mini-card'), sprite: $('#mini-sprite'), name: $('#mini-name'), types: $('#mini-types') },
  bars: { hp: $('#stat-hp'), atk: $('#stat-atk'), def: $('#stat-def'), spa: $('#stat-spa'), spd: $('#stat-spd'), spe: $('#stat-spe') },
  searchForm: $('#search-form'),
  searchInput: $('#search-input'),
  btnRandom: $('#btn-random'),
  btnSearch: $('#search-form .btn'),
  htmlRoot: document.documentElement
};

// Config
const MAX_POKE_ID = 1025;
const cache = new Map();

// Paletas por color de especie
const speciesPalettes = {
  red:{bg:'#1a0f12',bg2:'#211318',y:'#ffb3b3',r:'#ff5a67',b:'#6ca8ff',dex1:'#b8202a',dex2:'#8a1620'},
  blue:{bg:'#0d1220',bg2:'#12182a',y:'#9fd1ff',r:'#ff6b6b',b:'#3b82f6',dex1:'#1d3c7a',dex2:'#102447'},
  yellow:{bg:'#1a1406',bg2:'#201808',y:'#ffd166',r:'#ff7a59',b:'#6cb8ff',dex1:'#9c6a12',dex2:'#6f4a0b'},
  green:{bg:'#0f1a12',bg2:'#132016',y:'#d2ffb8',r:'#ff857a',b:'#7ad3ff',dex1:'#156d3a',dex2:'#0f4d29'},
  black:{bg:'#0a0a0a',bg2:'#111111',y:'#ffd166',r:'#ff7a59',b:'#5f6cff',dex1:'#1b1b1b',dex2:'#111111'},
  white:{bg:'#0e1116',bg2:'#121722',y:'#ffeebb',r:'#ff7a7a',b:'#a3c9ff',dex1:'#485a75',dex2:'#2e3a4f'},
  brown:{bg:'#1a130e',bg2:'#211911',y:'#ffc98a',r:'#ff6d5a',b:'#7fb6ff',dex1:'#6a452e',dex2:'#4b311f'},
  gray:{bg:'#121418',bg2:'#151a22',y:'#e3e7ef',r:'#ff8a8a',b:'#a2b5ff',dex1:'#39475b',dex2:'#2c3646'},
  pink:{bg:'#1a0f17',bg2:'#201321',y:'#ffd1e8',r:'#ff79b0',b:'#ad9cff',dex1:'#7d2055',dex2:'#59173e'},
  purple:{bg:'#130f1a',bg2:'#181224',y:'#f6ccff',r:'#ff8da6',b:'#a78bfa',dex1:'#4c1d95',dex2:'#36146b'}
};
const typeColors = {
  normal:'#A8A77A', fire:'#EE8130', water:'#6390F0', electric:'#F7D02C',
  grass:'#7AC74C', ice:'#96D9D6', fighting:'#C22E28', poison:'#A33EA1',
  ground:'#E2BF65', flying:'#A98FF3', psychic:'#F95587', bug:'#A6B91A',
  rock:'#B6A136', ghost:'#735797', dragon:'#6F35FC', dark:'#705746',
  steel:'#B7B7CE', fairy:'#D685AD'
};
function applyDynamicPalette(palette, mainType){
  if (!palette) return;
  UI.htmlRoot.style.setProperty('--bg', palette.bg);
  UI.htmlRoot.style.setProperty('--bg-2', palette.bg2);
  UI.htmlRoot.style.setProperty('--hero-yellow', palette.y);
  UI.htmlRoot.style.setProperty('--hero-red', palette.r);
  UI.htmlRoot.style.setProperty('--hero-blue', palette.b);
  UI.htmlRoot.style.setProperty('--dex-red1', palette.dex1);
  UI.htmlRoot.style.setProperty('--dex-red2', palette.dex2);
  const color = typeColors[mainType] || getComputedStyle(document.documentElement).getPropertyValue('--primary');
  UI.htmlRoot.style.setProperty('--primary', color);
  UI.htmlRoot.style.setProperty('--primary-700', color);
}

// Helpers
const capitalize = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
const typeBadge = t => `<span class="type type-${t}">${capitalize(t)}</span>`;
const percent = (v, max=180) => Math.max(0, Math.min(100, Math.round((v/max)*100))) + '%';
function pickMoves(moves, n=8){
  const pool = moves.map(m => m.move.name), out=[];
  while(out.length < Math.min(n, pool.length)){
    const idx=Math.floor(Math.random()*pool.length);
    out.push(pool.splice(idx,1)[0].replaceAll('-',' '));
  }
  return out;
}
function parseFlavor(entries){
  const es = entries.find(e => e.language?.name === 'es');
  const en = entries.find(e => e.language?.name === 'en');
  const text = (es?.flavor_text || en?.flavor_text || '').replace(/\s+/g,' ').trim();
  return text || 'Sin descripción disponible.';
}
function setLoading(isLoading){
  if (UI.btnSearch) { UI.btnSearch.disabled = isLoading; UI.btnSearch.textContent = isLoading ? 'Cargando…' : 'Buscar'; }
  if (UI.btnRandom) UI.btnRandom.disabled = isLoading;
}

// Render
function renderPokemon(pokemon, species){
  const name = capitalize(pokemon.name);
  const sprite = pokemon.sprites.other?.['official-artwork']?.front_default || pokemon.sprites.front_default || '';
  const types = pokemon.types.map(t => t.type.name);
  const abilities = pokemon.abilities.map(a => a.ability.name.replaceAll('-',' '));
  const flavor = parseFlavor(species.flavor_text_entries || []);

  // paleta dinámica
  const speciesColorName = species?.color?.name || 'gray';
  const palette = speciesPalettes[speciesColorName] || speciesPalettes.gray;
  const mainType = types[0] || 'normal';
  applyDynamicPalette(palette, mainType);

  UI.name.textContent = name;
  UI.sprite.src = sprite;
  UI.sprite.alt = `Sprite de ${name}`;
  UI.types.innerHTML = types.map(t => typeBadge(t)).join('');

  UI.mini.root.hidden = false;
  UI.mini.sprite.src = sprite; UI.mini.sprite.alt = `Sprite de ${name}`;
  UI.mini.name.textContent = name;
  UI.mini.types.textContent = 'Tipos: ' + types.map(capitalize).join(', ');

  UI.flavor.textContent = flavor;

  const statMap = {}; pokemon.stats.forEach(s => statMap[s.stat.name] = s.base_stat);
  UI.bars.hp.style.width  = percent(statMap['hp']);
  UI.bars.atk.style.width = percent(statMap['attack']);
  UI.bars.def.style.width = percent(statMap['defense']);
  UI.bars.spa.style.width = percent(statMap['special-attack']);
  UI.bars.spd.style.width = percent(statMap['special-defense']);
  UI.bars.spe.style.width = percent(statMap['speed']);

  UI.abilities.innerHTML = abilities.map(a => `<li>${capitalize(a)}</li>`).join('') || '<li>—</li>';
  const moves = pickMoves(pokemon.moves, 10);
  UI.moves.innerHTML = moves.map(m => `<li>${capitalize(m)}</li>`).join('') || '<li>—</li>';
}

// Fetch con cache
async function fetchPokemon(query){
  const key = `pokemon:${query}`;
  if (cache.has(key)) return cache.get(key);
  const res = await fetch(`${apiBase}/pokemon/${encodeURIComponent(query)}`);
  if(!res.ok) throw new Error(res.status === 404 ? 'No encontrado' : `Error ${res.status}`);
  const data = await res.json(); cache.set(key, data); return data;
}
async function fetchSpecies(url){
  const key = `species:${url}`;
  if (cache.has(key)) return cache.get(key);
  const res = await fetch(url);
  if(!res.ok) return { flavor_text_entries: [], color:{ name:'gray' } };
  const data = await res.json(); cache.set(key, data); return data;
}

// Controlador
async function loadPokemon(q){
  const query = q?.toString().trim().toLowerCase(); if(!query) return;
  setLoading(true);
  try{
    const pokemon = await fetchPokemon(query);
    const species = await fetchSpecies(pokemon.species.url);
    renderPokemon(pokemon, species);
  }catch(e){
    UI.name.textContent = 'No encontrado';
    UI.flavor.textContent = 'Verifica el nombre/ID. Ejemplos: pikachu, 25, charizard.';
    UI.types.innerHTML = ''; UI.abilities.innerHTML = '<li>—</li>'; UI.moves.innerHTML = '<li>—</li>';
    Object.values(UI.bars).forEach(b => b.style.width = '0%'); UI.sprite.src = ''; UI.mini.root.hidden = true;
    console.error('loadPokemon error:', e);
  }finally{ setLoading(false); }
}

// Inicial + eventos
loadPokemon('pikachu');
if (UI.searchForm) UI.searchForm.addEventListener('submit', (e)=>{ e.preventDefault(); loadPokemon(UI.searchInput.value || ''); });
if (UI.btnRandom) UI.btnRandom.addEventListener('click', ()=>{ const id = Math.floor(Math.random()*MAX_POKE_ID) + 1; if (UI.searchInput) UI.searchInput.value = id; loadPokemon(id); });
