/* A small offline reader for Excel .xlsx files (no internet or library needed).
   CB.readXlsx(arrayBuffer) -> Promise<[{ name, rows: [[cell, ...], ...] }]>
   Cells are strings or numbers (Excel stores times as a fraction of a day). */
(function () {
  async function unzip(buf) {
    const dv = new DataView(buf);
    let eocd = -1;
    for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 66000); i--) {
      if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('Not an .xlsx file');
    const count = dv.getUint16(eocd + 10, true);
    let p = dv.getUint32(eocd + 16, true);
    const files = {};
    const dec = new TextDecoder();
    for (let n = 0; n < count; n++) {
      if (dv.getUint32(p, true) !== 0x02014b50) throw new Error('Damaged file');
      const method = dv.getUint16(p + 10, true);
      const csize = dv.getUint32(p + 20, true);
      const nameLen = dv.getUint16(p + 28, true);
      const extraLen = dv.getUint16(p + 30, true);
      const commentLen = dv.getUint16(p + 32, true);
      const local = dv.getUint32(p + 42, true);
      const name = dec.decode(new Uint8Array(buf, p + 46, nameLen));
      files[name] = { method, csize, local };
      p += 46 + nameLen + extraLen + commentLen;
    }
    return async function read(name) {
      const f = files[name];
      if (!f) return null;
      const start = f.local + 30 + dv.getUint16(f.local + 26, true) + dv.getUint16(f.local + 28, true);
      const data = new Uint8Array(buf, start, f.csize);
      if (f.method === 0) return dec.decode(data);
      if (f.method !== 8) throw new Error('Unsupported compression');
      const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      return await new Response(stream).text();
    };
  }

  CB.unzip = unzip;   // also used to read Word files (lesson plans in the Teacher view)
  const xml = text => new DOMParser().parseFromString(text, 'application/xml');
  const byTag = (node, tag) => [...node.getElementsByTagNameNS('*', tag)];

  function colIndex(ref) {
    const letters = ref.match(/^[A-Z]+/)[0];
    let n = 0;
    for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
    return n - 1;
  }

  CB.readXlsx = async function (buf) {
    if (typeof DecompressionStream === 'undefined') throw new Error('This browser is too old to read Excel files');
    const read = await unzip(buf);
    const wbText = await read('xl/workbook.xml');
    if (!wbText) throw new Error('Not an Excel workbook');

    const shared = [];
    const ssText = await read('xl/sharedStrings.xml');
    if (ssText) byTag(xml(ssText), 'si').forEach(si => shared.push(byTag(si, 't').map(t => t.textContent).join('')));

    const rels = {};
    const relText = await read('xl/_rels/workbook.xml.rels');
    if (relText) byTag(xml(relText), 'Relationship').forEach(r => { rels[r.getAttribute('Id')] = r.getAttribute('Target'); });

    const sheets = [];
    for (const s of byTag(xml(wbText), 'sheet')) {
      const rid = s.getAttribute('r:id') || s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
      let target = rels[rid];
      if (!target) continue;
      target = target.startsWith('/') ? target.slice(1) : 'xl/' + target.replace(/^\.\//, '');
      const text = await read(target);
      if (!text) continue;
      const rows = [];
      byTag(xml(text), 'row').forEach(rowEl => {
        const r = (+rowEl.getAttribute('r') || rows.length + 1) - 1;
        const row = rows[r] = rows[r] || [];
        byTag(rowEl, 'c').forEach((c, i) => {
          const ref = c.getAttribute('r');
          const col = ref ? colIndex(ref) : i;
          const type = c.getAttribute('t');
          const v = byTag(c, 'v')[0];
          let val = null;
          if (type === 's') val = v ? shared[+v.textContent] : null;
          else if (type === 'inlineStr') val = byTag(c, 't').map(t => t.textContent).join('');
          else if (type === 'str' || type === 'e') val = v ? v.textContent : null;
          else if (type === 'b') val = v ? v.textContent === '1' : null;
          else if (v) val = Number(v.textContent);
          row[col] = val;
        });
      });
      for (let i = 0; i < rows.length; i++) rows[i] = rows[i] || [];
      sheets.push({ name: s.getAttribute('name'), rows });
    }
    return sheets;
  };
})();
