/* Live weather for the ranch, from the National Weather Service hourly forecast for Smith Valley.
   No key needed. If it can't load, the weather block stays out of the layout. */
(() => {
  const box = document.getElementById('weather'), hero = document.querySelector('.hero');
  const GRID = 'https://api.weather.gov/gridpoints/REV/56,71/forecast/hourly', POINT = 'https://api.weather.gov/points/38.80,-119.33';
  const DIR = { N: 'north', S: 'south', E: 'east', W: 'west', NE: 'northeast', NW: 'northwest', SE: 'southeast', SW: 'southwest' };
  const get = async u => { const c = new AbortController(), t = setTimeout(() => c.abort(), 8000); try { const r = await fetch(u, { signal: c.signal }); if (!r.ok) throw new Error(r.status); return (await r.json()).properties; } finally { clearTimeout(t); } };
  async function load() {
    try {
      const d = await get(GRID).catch(async () => get((await get(POINT)).forecastHourly));
      const now = Date.now(), p = d.periods.find(q => now >= Date.parse(q.startTime) && now < Date.parse(q.endTime));
      if (!p || !Number.isFinite(p.temperature) || !p.shortForecast) throw new Error('no current hour');
      const mph = p.windSpeed || '', calm = !mph || mph.startsWith('0'), dir = DIR[p.windDirection] || '';
      document.getElementById('w-temp').textContent = `${p.temperature}°`;
      const f = p.shortForecast; document.getElementById('w-sky').textContent = f[0] + f.slice(1).toLowerCase();
      document.getElementById('w-wind').textContent = calm ? 'Calm wind' : `Wind ${mph}${dir ? ' from the ' + dir : ''}`;
      hero.dataset.sky = /snow|flurr|sleet/i.test(f) ? 'snow' : /rain|shower|drizzle|thunder/i.test(f) ? 'rain' : /cloud|overcast|partly sunny/i.test(f) ? 'cloud' : 'clear';
      box.className = 'on';
    } catch { box.className = 'off'; delete hero.dataset.sky; }
  }
  load(); setInterval(() => { if (!document.hidden) load(); }, 15 * 60 * 1000);
})();
