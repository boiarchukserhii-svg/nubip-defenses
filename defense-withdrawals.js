'use strict';
window.defenseWithdrawals = (() => {
  const endpoint = 'https://firestore.googleapis.com/v1/projects/aspiranty-nubip/databases/(default)/documents/nubipDefenseWithdrawals';
  const code = (value, degree) => String(value ?? '').trim().match(degree === 'PhD' ? /^(?:РСВР\s+)?([1-9]\d{0,5})$/iu : /^РСВР\s+([1-9]\d{0,5})$/iu)?.[1];
  async function load(signal) {
    const withdrawn = new Set();
    let next;
    do {
      const url = new URL(endpoint);
      url.searchParams.set('pageSize', '300');
      if (next) url.searchParams.set('pageToken', next);
      const response = await fetch(url, {cache: 'no-store', signal});
      if (!response.ok) throw Error('Не вдалося перевірити статуси захистів');
      const result = await response.json();
      for (const record of result.documents ?? []) {
        const id = record.name.split('/').pop();
        if (/^[1-9]\d{0,5}$/.test(id) && record.fields?.status?.stringValue === 'withdrawn') withdrawn.add(id);
      }
      next = result.nextPageToken;
    } while (next);
    return withdrawn;
  }
  return {load, code, contains: (codes, record) => codes.has(code(record.council, record.degree))};
})();
