import type { Bookmark, Note, Progress } from './storage';

const legacyId = 'opic-speaking';
const lessons = ['guide', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun', 'recovery'];

function isWeek(value: string) {
  return /^week-(0[1-9]|1[0-9]|2[0-6])$/.test(value);
}

export function weeklyDestination(path: string) {
  const match = path.match(/^\/books\/opic-speaking(?:\/pages\/(week-\d{2})|\/about)?\/?$/);
  if (!match) return;
  return isWeek(match[1]) ? '/books/opic-' + match[1] + '/pages/guide' : '/subjects/english';
}

function lessonForBlock(week: string, blockId: string) {
  const key = blockId.slice(week.length + 1);
  const weekday = key.match(/^(?:day|core|apply|fix|review)-(\d)/);
  if (weekday) return lessons[Number(weekday[1]) + 1] ?? 'guide';
  if (/^(day-restart|restart-)/.test(key)) return 'recovery';
  if (['02','03','04','bridge'].includes(key)) return 'mon';
  if (['05','07'].includes(key)) return 'tue';
  if (['06','surprise-1'].includes(key)) return 'wed';
  if (['future','surprise-2'].includes(key)) return 'thu';
  // The last four weeks used numbered blocks for the 15 mock questions.
  const hasNumberedMock = week >= 'week-23';
  if (key === '08' || key === (hasNumberedMock ? '25' : '10')) return 'fri';
  if (key === '09' || key.startsWith('mock-') || ['bonus','past'].includes(key)) return 'sat';
  if (hasNumberedMock && Number(key) >= 10 && Number(key) <= 24) return 'sat';
  if (['11','26','compare','unseen','surprise-4','repair'].includes(key)) return 'sun';
  return 'guide';
}

export function splitProgress(record: Progress): Progress[] {
  if (record.bookId !== legacyId) return [record];
  const weeks = new Set([record.pageId, ...record.readPages, ...record.reviewPages]);
  return [...weeks].filter(isWeek).map(week => {
    const current = week === record.pageId;
    const bookId = 'opic-' + week;
    return {
      id: bookId, bookId, version: '3.0.0',
      pageId: current ? lessonForBlock(week, record.blockId) : 'guide',
      blockId: current ? record.blockId : week + '-01',
      offset: current ? record.offset : 0,
      updatedAt: current ? record.updatedAt : 0,
      readPages: record.readPages.includes(week) ? [...lessons] : [],
      reviewPages: record.reviewPages.includes(week) ? ['guide'] : [],
    };
  });
}

export function weeklyPage<T extends Note | Bookmark>(record: T): T {
  if (record.bookId !== legacyId || !isWeek(record.pageId)) return record;
  const bookId = 'opic-' + record.pageId;
  const prefix = 'text' in record ? '' : 'bookmark/';
  return {...record, bookId, pageId: 'guide', id: prefix + bookId + '/guide'};
}

// Convert existing records together so a failed write leaves the original data intact.
export function migrateWeeklyBooks(db: IDBDatabase): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['progress', 'notes', 'settings'], 'readwrite');
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
    const progress = tx.objectStore('progress');
    const request = progress.get(legacyId);
    request.onsuccess = () => {
      if (!request.result) return;
      const volumes = splitProgress(request.result);
      if (!volumes.length) return;
      for (const volume of volumes) {
        const existing = progress.get(volume.bookId);
        existing.onsuccess = () => {
          if (!existing.result) progress.put(volume);
        };
      }
      progress.delete(legacyId);
    };
    for (const name of ['notes','settings']) {
      const store = tx.objectStore(name);
      const prefix = (name === 'notes' ? '' : 'bookmark/') + legacyId + '/week-';
      const rows = store.getAll(IDBKeyRange.bound(prefix + '01', prefix + '26'));
      rows.onsuccess = () => {
        for (const old of rows.result) {
          const target = weeklyPage(old);
          if (target.id === old.id) continue;
          const existing = store.get(target.id);
          existing.onsuccess = () => {
            if (!existing.result) store.put(target);
            else if (name === 'notes' && existing.result.text !== target.text) {
              store.put({...existing.result, text: existing.result.text + '\n\n' + target.text});
            }
            store.delete(old.id);
          };
        }
      };
    }
  });
}
