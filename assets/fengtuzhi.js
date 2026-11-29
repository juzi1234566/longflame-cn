(function () {
  const data = window.EXPLORE_DATA;
  const root = document.getElementById('fengtu-scroll');
  if (!data || !Array.isArray(data.chapters) || !root) return;

  let state = {};
  try { state = JSON.parse(localStorage.getItem('explore.v1') || '{}') || {}; } catch (error) {}
  const lit = Array.isArray(state.lit) ? state.lit : [];
  let count = 0;

  data.chapters.forEach((chapter) => {
    if (!chapter.scene || !chapter.points || !chapter.points.length) return;
    const done = chapter.points.every((point) => lit.indexOf(chapter.id + ':' + point.id) !== -1);
    if (!done) return;
    count += 1;
    const sheet = document.createElement('section');
    sheet.className = 'fengtu-sheet';
    const image = document.createElement('img');
    image.src = chapter.scene;
    image.alt = chapter.title + '风土图底图';
    const title = document.createElement('p');
    title.className = 'fengtu-sheet-title';
    title.textContent = chapter.title;
    const body = document.createElement('div');
    body.className = 'fengtu-sheet-body';
    chapter.points.forEach((point) => {
      const card = document.createElement('div');
      const glyph = document.createElement('i');
      glyph.textContent = point.glyph;
      const name = document.createElement('span');
      name.textContent = point.name;
      card.appendChild(glyph);
      card.appendChild(name);
      body.appendChild(card);
    });
    sheet.appendChild(image);
    sheet.appendChild(title);
    sheet.appendChild(body);
    root.appendChild(sheet);
  });

  if (!count) {
    const empty = document.createElement('p');
    empty.className = 'explore-empty';
    empty.textContent = '四章全部完成后，这里会把各章风土图拼成一幅长卷。';
    root.appendChild(empty);
  }
})();
