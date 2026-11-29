let DB = { prinsip: [], kamus: [], peraturan: [], kuhp: [], rumus: [], habits: [], checklist: [], thinking: [], wajib: [] };

// Safe localStorage helpers
    function loadStore(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch (e) {
        return fallback;
      }
    }
    function saveStore(key, val) {
      try {
        localStorage.setItem(key, JSON.stringify(val));
      } catch (e) {}
    }

    // App State
    const state = {
      activeTab: 'overview',
      activeSubtab: 'workbench',
      bookmarks: loadStore('hukum_bookmarks_v1', []),
      checklistDone: loadStore('hukum_checklist_v1', {}),
      analysisNotes: loadStore('hukum_analysis_v1', {}),
      prinsip: { search: '', cat: 'ALL', bookmarkOnly: false, page: 1, pageSize: 25 },
      kamus: { search: '', cat: 'ALL', lang: 'ALL', page: 1, pageSize: 25 },
      peraturan: { search: '', type: 'ALL', page: 1, pageSize: 25 },
      kuhp: { search: '', book: 'ALL', page: 1, pageSize: 12 },
      currentModalItem: null,
    };

    const $ = (id) => document.getElementById(id);

    function esc(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    let toastTimer = null;
    function showToast(msg) {
      const el = $('toast');
      el.textContent = msg;
      el.classList.remove('translate-y-20', 'opacity-0');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        el.classList.add('translate-y-20', 'opacity-0');
      }, 2400);
    }

    function copyText(text) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => showToast('Teks berhasil disalin')).catch(() => fallbackCopy(text));
      } else {
        fallbackCopy(text);
      }
    }
    function fallbackCopy(text) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); showToast('Teks berhasil disalin'); } catch (e) { showToast('Gagal menyalin teks'); }
      document.body.removeChild(ta);
    }

    // Bookmark Helpers
    function isBookmarked(id) {
      return state.bookmarks.some((b) => b.id === id);
    }
    function toggleBookmark(item) {
      const idx = state.bookmarks.findIndex((b) => b.id === item.id);
      if (idx >= 0) {
        state.bookmarks.splice(idx, 1);
        showToast('Dihapus dari bookmark');
      } else {
        state.bookmarks.unshift(item);
        showToast('Disimpan ke bookmark');
      }
      saveStore('hukum_bookmarks_v1', state.bookmarks);
      updateBookmarkBadge();
      if (state.activeTab === 'prinsip') renderPrinsip();
      if (state.activeTab === 'kamus') renderKamus();
      if (state.activeTab === 'peraturan') renderPeraturan();
      if (state.activeTab === 'kuhp') renderKuhp();
      if (state.currentModalItem && state.currentModalItem.id === item.id) {
        updateModalBookmarkBtn();
      }
    }
    function updateBookmarkBadge() {
      $('bookmarkCountBadge').textContent = state.bookmarks.length;
    }

    // Tab Switching
    function switchTab(tabName) {
      state.activeTab = tabName;
      document.querySelectorAll('.tab-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.tab === tabName);
      });
      document.querySelectorAll('.tab-panel').forEach((panel) => {
        panel.classList.toggle('hidden', panel.id !== 'tab-' + tabName);
      });
      if (tabName === 'prinsip') renderPrinsip();
      if (tabName === 'kamus') renderKamus();
      if (tabName === 'peraturan') renderPeraturan();
      if (tabName === 'kuhp') renderKuhp();
      if (tabName === 'analisis') renderAnalisisAll();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function switchSubtab(subName) {
      state.activeSubtab = subName;
      document.querySelectorAll('.subtab-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.subtab === subName);
      });
      document.querySelectorAll('.subtab-panel').forEach((panel) => {
        panel.classList.toggle('hidden', panel.id !== 'subtab-' + subName);
      });
    }

    // Pagination Renderer
    function renderPagination(containerId, total, page, pageSize, onPageChange) {
      const el = $(containerId);
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      const safePage = Math.min(page, totalPages);
      el.innerHTML = `
        <span class="text-xs text-slate-500">Halaman <strong>${safePage}</strong> dari <strong>${totalPages}</strong></span>
        <div class="flex items-center gap-1.5">
          <button type="button" data-pg="prev" ${safePage <= 1 ? 'disabled' : ''} class="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed">Sebelumnya</button>
          <button type="button" data-pg="next" ${safePage >= totalPages ? 'disabled' : ''} class="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed">Berikutnya</button>
        </div>
      `;
      el.querySelector('[data-pg="prev"]').addEventListener('click', () => {
        if (safePage > 1) onPageChange(safePage - 1);
      });
      el.querySelector('[data-pg="next"]').addEventListener('click', () => {
        if (safePage < totalPages) onPageChange(safePage + 1);
      });
    }

    // Badge color helper
    function catBadge(cat) {
      const map = {
        'Hukum Pidana': 'bg-rose-50 text-rose-700 border-rose-200',
        'Hukum Keperdataan': 'bg-blue-50 text-blue-700 border-blue-200',
        'Hukum Tata Negara': 'bg-amber-50 text-amber-800 border-amber-200',
        'Hukum Korporasi Pidana': 'bg-purple-50 text-purple-700 border-purple-200',
        'Hukum Kesehatan': 'bg-emerald-50 text-emerald-700 border-emerald-200',
        'Hukum Ketenagakerjaan': 'bg-cyan-50 text-cyan-800 border-cyan-200',
        'Undang-Undang': 'bg-slate-100 text-slate-800 border-slate-300',
        'PERMA': 'bg-indigo-50 text-indigo-700 border-indigo-200',
        'Putusan MK': 'bg-amber-50 text-amber-800 border-amber-200',
        'Yurisprudensi': 'bg-rose-50 text-rose-700 border-rose-200',
        'UU Keperdataan': 'bg-emerald-50 text-emerald-700 border-emerald-200',
      };
      return map[cat] || 'bg-slate-100 text-slate-700 border-slate-200';
    }

    // Modal Detail
    function openDetailModal(item) {
      state.currentModalItem = item;
      $('modalBadge').textContent = item.badge;
      $('modalTitle').textContent = item.title;
      $('modalBody').innerHTML = item.html;
      updateModalBookmarkBtn();
      $('detailModal').classList.remove('hidden');
    }
    function updateModalBookmarkBtn() {
      if (!state.currentModalItem) return;
      const saved = isBookmarked(state.currentModalItem.id);
      const btn = $('modalBookmarkBtn');
      btn.textContent = saved ? '★ Tersimpan di Bookmark' : '☆ Simpan Bookmark';
      btn.classList.toggle('border-amber-400', saved);
      btn.classList.toggle('bg-amber-50', saved);
      btn.classList.toggle('text-amber-800', saved);
    }
    function closeDetailModal() {
      $('detailModal').classList.add('hidden');
      state.currentModalItem = null;
    }

    // 1. RENDER PRINSIP
    function getFilteredPrinsip() {
      const q = state.prinsip.search.toLowerCase();
      return DB.prinsip.filter((row, idx) => {
        const id = 'prinsip-' + idx;
        if (state.prinsip.cat !== 'ALL' && row[0] !== state.prinsip.cat) return false;
        if (state.prinsip.bookmarkOnly && !isBookmarked(id)) return false;
        if (q && !(row[2].toLowerCase().includes(q) || row[3].toLowerCase().includes(q) || row[0].toLowerCase().includes(q))) return false;
        return true;
      }).map((row) => ({ row, id: 'prinsip-' + DB.prinsip.indexOf(row) }));
    }

    function renderPrinsip() {
      const filtered = getFilteredPrinsip();
      const { page, pageSize } = state.prinsip;
      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      if (state.prinsip.page > totalPages) state.prinsip.page = totalPages;
      const start = (state.prinsip.page - 1) * pageSize;
      const slice = filtered.slice(start, start + pageSize);

      $('prinsipCountInfo').textContent = `Menampilkan ${total === 0 ? 0 : start + 1}–${Math.min(start + pageSize, total)} dari ${total.toLocaleString('id-ID')} asas`;
      const tbody = $('prinsipTableBody');

      if (slice.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="py-10 text-center text-slate-400 text-sm">Tidak ada asas yang cocok dengan filter pencarian.</td></tr>`;
      } else {
        tbody.innerHTML = slice.map(({ row, id }) => {
          const saved = isBookmarked(id);
          return `
            <tr class="hover:bg-slate-50 transition cursor-pointer" data-open-prinsip="${id}">
              <td class="py-3 px-3 text-xs font-mono text-slate-500">${row[1]}</td>
              <td class="py-3 px-3"><span class="inline-block px-2 py-0.5 rounded-md text-xs font-medium border ${catBadge(row[0])}">${esc(row[0])}</span></td>
              <td class="py-3 px-3 font-semibold text-slate-900">${esc(row[2])}</td>
              <td class="py-3 px-3 text-slate-600 text-xs sm:text-sm">${esc(row[3])}</td>
              <td class="py-3 px-3 text-center">
                <button type="button" data-bm-prinsip="${id}" class="p-1.5 rounded-lg hover:bg-amber-50 ${saved ? 'text-amber-500' : 'text-slate-300 hover:text-amber-500'}" title="Bookmark">
                  <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M6 3a2 2 0 0 0-2 2v16l8-4 8 4V5a2 2 0 0 0-2-2H6Z"/></svg>
                </button>
              </td>
            </tr>`;
        }).join('');
      }

      renderPagination('prinsipPagination', total, state.prinsip.page, pageSize, (p) => {
        state.prinsip.page = p;
        renderPrinsip();
      });
    }

    // 2. RENDER KAMUS
    function getFilteredKamus() {
      const q = state.kamus.search.toLowerCase();
      return DB.kamus.filter((row) => {
        if (state.kamus.cat !== 'ALL' && row[0] !== state.kamus.cat) return false;
        if (state.kamus.lang !== 'ALL') {
          if (state.kamus.lang === 'Belanda') {
            if (!row[3].toLowerCase().includes('belanda')) return false;
          } else if (state.kamus.lang === 'Latin') {
            if (!row[3].toLowerCase().includes('latin')) return false;
          } else if (row[3] !== state.kamus.lang) {
            return false;
          }
        }
        if (q && !(row[2].toLowerCase().includes(q) || row[4].toLowerCase().includes(q) || row[0].toLowerCase().includes(q))) return false;
        return true;
      });
    }

    function renderKamus() {
      const filtered = getFilteredKamus();
      const { page, pageSize } = state.kamus;
      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      if (state.kamus.page > totalPages) state.kamus.page = totalPages;
      const start = (state.kamus.page - 1) * pageSize;
      const slice = filtered.slice(start, start + pageSize);

      $('kamusCountInfo').textContent = `Menampilkan ${total === 0 ? 0 : start + 1}–${Math.min(start + pageSize, total)} dari ${total.toLocaleString('id-ID')} istilah`;
      const tbody = $('kamusTableBody');

      if (slice.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="py-10 text-center text-slate-400 text-sm">Tidak ada istilah yang cocok dengan filter pencarian.</td></tr>`;
      } else {
        tbody.innerHTML = slice.map((row) => {
          const idx = DB.kamus.indexOf(row);
          const id = 'kamus-' + idx;
          const saved = isBookmarked(id);
          return `
            <tr class="hover:bg-slate-50 transition cursor-pointer" data-open-kamus="${id}">
              <td class="py-3 px-3 text-xs font-mono text-slate-500">${row[1]}</td>
              <td class="py-3 px-3"><span class="inline-block px-2 py-0.5 rounded-md text-xs font-medium border ${catBadge(row[0])}">${esc(row[0])}</span></td>
              <td class="py-3 px-3 font-semibold text-slate-900">${esc(row[2])}</td>
              <td class="py-3 px-3"><span class="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-xs font-medium">${esc(row[3])}</span></td>
              <td class="py-3 px-3 text-slate-600 text-xs sm:text-sm">${esc(row[4])}</td>
              <td class="py-3 px-3 text-center">
                <button type="button" data-bm-kamus="${id}" class="p-1.5 rounded-lg hover:bg-amber-50 ${saved ? 'text-amber-500' : 'text-slate-300 hover:text-amber-500'}" title="Bookmark">
                  <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M6 3a2 2 0 0 0-2 2v16l8-4 8 4V5a2 2 0 0 0-2-2H6Z"/></svg>
                </button>
              </td>
            </tr>`;
        }).join('');
      }

      renderPagination('kamusPagination', total, state.kamus.page, pageSize, (p) => {
        state.kamus.page = p;
        renderKamus();
      });
    }

    // 3. RENDER PERATURAN
    function renderPeraturanPills() {
      const types = ['Undang-Undang', 'Putusan MK', 'UU Keperdataan', 'PERMA', 'Yurisprudensi'];
      const counts = {};
      DB.peraturan.forEach((r) => { counts[r[0]] = (counts[r[0]] || 0) + 1; });
      $('peraturanTypePills').innerHTML = types.map((t) => {
        const active = state.peraturan.type === t;
        return `
          <button type="button" data-reg-pill="${esc(t)}" class="p-3.5 rounded-xl border text-left transition ${active ? 'bg-slate-900 text-white border-slate-900 shadow-sm' : 'bg-white hover:border-slate-400 border-slate-200 text-slate-800'}">
            <div class="text-xs font-medium ${active ? 'text-slate-300' : 'text-slate-500'}">${esc(t)}</div>
            <div class="text-xl font-extrabold mt-0.5">${counts[t] || 0}</div>
          </button>`;
      }).join('');
    }

    function getFilteredPeraturan() {
      const q = state.peraturan.search.toLowerCase();
      return DB.peraturan.filter((row) => {
        if (state.peraturan.type !== 'ALL' && row[0] !== state.peraturan.type) return false;
        if (q && !(row[1].toLowerCase().includes(q) || row[2].toLowerCase().includes(q) || row[3].toLowerCase().includes(q) || row[0].toLowerCase().includes(q))) return false;
        return true;
      });
    }

    function renderPeraturan() {
      renderPeraturanPills();
      const filtered = getFilteredPeraturan();
      const { page, pageSize } = state.peraturan;
      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      if (state.peraturan.page > totalPages) state.peraturan.page = totalPages;
      const start = (state.peraturan.page - 1) * pageSize;
      const slice = filtered.slice(start, start + pageSize);

      $('peraturanCountInfo').textContent = `Menampilkan ${total === 0 ? 0 : start + 1}–${Math.min(start + pageSize, total)} dari ${total.toLocaleString('id-ID')} peraturan/putusan`;
      const tbody = $('peraturanTableBody');

      if (slice.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="py-10 text-center text-slate-400 text-sm">Tidak ada peraturan yang cocok.</td></tr>`;
      } else {
        tbody.innerHTML = slice.map((row) => {
          const idx = DB.peraturan.indexOf(row);
          const id = 'peraturan-' + idx;
          const saved = isBookmarked(id);
          return `
            <tr class="hover:bg-slate-50 transition cursor-pointer" data-open-peraturan="${id}">
              <td class="py-3 px-3"><span class="inline-block px-2 py-0.5 rounded-md text-xs font-medium border ${catBadge(row[0])}">${esc(row[0])}</span></td>
              <td class="py-3 px-3 font-semibold text-slate-900 text-xs sm:text-sm">${esc(row[1])}</td>
              <td class="py-3 px-3 text-slate-600 text-xs sm:text-sm">${esc(row[2])}</td>
              <td class="py-3 px-3 text-xs text-slate-500">${esc(row[3])}</td>
              <td class="py-3 px-3 text-center">
                <button type="button" data-bm-peraturan="${id}" class="p-1.5 rounded-lg hover:bg-amber-50 ${saved ? 'text-amber-500' : 'text-slate-300 hover:text-amber-500'}" title="Bookmark">
                  <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M6 3a2 2 0 0 0-2 2v16l8-4 8 4V5a2 2 0 0 0-2-2H6Z"/></svg>
                </button>
              </td>
            </tr>`;
        }).join('');
      }

      renderPagination('peraturanPagination', total, state.peraturan.page, pageSize, (p) => {
        state.peraturan.page = p;
        renderPeraturan();
      });
    }

    // 4. RENDER KUHP
    function getFilteredKuhp() {
      const q = state.kuhp.search.toLowerCase();
      return DB.kuhp.filter((row) => {
        if (state.kuhp.book !== 'ALL' && row[5] !== state.kuhp.book) return false;
        if (q && !(row[0].toLowerCase().includes(q) || row[1].toLowerCase().includes(q) || row[2].toLowerCase().includes(q) || row[3].toLowerCase().includes(q))) return false;
        return true;
      });
    }

    function renderKuhp() {
      const filtered = getFilteredKuhp();
      const { page, pageSize } = state.kuhp;
      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      if (state.kuhp.page > totalPages) state.kuhp.page = totalPages;
      const start = (state.kuhp.page - 1) * pageSize;
      const slice = filtered.slice(start, start + pageSize);

      $('kuhpCountInfo').textContent = `Menampilkan ${total === 0 ? 0 : start + 1}–${Math.min(start + pageSize, total)} dari ${total.toLocaleString('id-ID')} pasal`;
      const grid = $('kuhpCardsGrid');

      if (slice.length === 0) {
        grid.innerHTML = `<div class="col-span-full py-10 text-center text-slate-400 text-sm">Tidak ada pasal KUHP yang cocok.</div>`;
      } else {
        grid.innerHTML = slice.map((row) => {
          const idx = DB.kuhp.indexOf(row);
          const id = 'kuhp-' + idx;
          const saved = isBookmarked(id);
          return `
            <article data-open-kuhp="${id}" class="bg-slate-50/70 hover:bg-white hover:shadow-md hover:border-slate-300 border border-slate-200 rounded-xl p-4 transition cursor-pointer flex flex-col justify-between gap-3">
              <div>
                <div class="flex items-center justify-between gap-2">
                  <span class="px-2.5 py-0.5 rounded-md bg-slate-900 text-white text-xs font-bold">${esc(row[0])}</span>
                  <div class="flex items-center gap-1.5">
                    <span class="text-[11px] font-medium px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">${esc(row[5])}</span>
                    <button type="button" data-bm-kuhp="${id}" class="p-1 rounded hover:bg-amber-50 ${saved ? 'text-amber-500' : 'text-slate-300 hover:text-amber-500'}" title="Bookmark">
                      <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M6 3a2 2 0 0 0-2 2v16l8-4 8 4V5a2 2 0 0 0-2-2H6Z"/></svg>
                    </button>
                  </div>
                </div>
                <h3 class="font-bold text-slate-900 text-sm mt-2.5">${esc(row[1])}</h3>
                <p class="text-xs text-slate-600 mt-1.5 line-clamp-2 leading-relaxed">${esc(row[2])}</p>
              </div>
              <div class="pt-2.5 border-t border-slate-200/80 flex items-center justify-between text-xs">
                <span class="text-slate-500 truncate max-w-[75%]"><strong>Unsur:</strong> ${esc(row[3])}</span>
                <span class="text-indigo-700 font-semibold shrink-0">Detail &rarr;</span>
              </div>
            </article>`;
        }).join('');
      }

      renderPagination('kuhpPagination', total, state.kuhp.page, pageSize, (p) => {
        state.kuhp.page = p;
        renderKuhp();
      });
    }

    // 5. RENDER ANALISIS PERKARA & HABITS
    function renderAnalisisAll() {
      // 25 Komponen Form
      $('rumusFormList').innerHTML = DB.rumus.map((r) => {
        const val = state.analysisNotes[r[0]] || '';
        return `
          <div class="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 space-y-1.5">
            <label for="rumus-input-${r[0]}" class="block text-xs font-bold text-slate-900">
              <span class="inline-flex items-center justify-center w-5 h-5 rounded-md bg-slate-900 text-white text-[10px] mr-1.5">${r[0]}</span>
              ${esc(r[1])}
            </label>
            <p class="text-[11px] text-slate-500">${esc(r[2])}</p>
            <textarea id="rumus-input-${r[0]}" data-rumus-no="${r[0]}" rows="2" placeholder="Tulis uraian analisis di sini..." class="w-full mt-1 px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900">${esc(val)}</textarea>
          </div>`;
      }).join('');

      // 15 Checklist
      renderChecklist();

      // 20 Habits
      $('habitsTableBody').innerHTML = DB.habits.map((h) => `
        <tr class="hover:bg-slate-50">
          <td class="py-2.5 px-3 font-mono text-xs font-bold text-slate-500">${h[0]}</td>
          <td class="py-2.5 px-3 font-semibold text-slate-900 text-xs sm:text-sm">${esc(h[1])}</td>
          <td class="py-2.5 px-3 text-slate-600 text-xs sm:text-sm">${esc(h[2])}</td>
          <td class="py-2.5 px-3 text-emerald-700 font-medium text-xs sm:text-sm">${esc(h[3])}</td>
        </tr>`).join('');

      // 10 Legal Thinking Matrix
      $('thinkingMatrixList').innerHTML = DB.thinking.map((t) => `
        <div class="p-3 rounded-xl border border-slate-200 bg-slate-50/70 flex items-start justify-between gap-3">
          <div>
            <span class="inline-block px-2 py-0.5 rounded bg-slate-900 text-amber-400 text-xs font-bold">${esc(t[0])}</span>
            <p class="text-xs text-slate-700 mt-1 font-medium">${esc(t[1])}</p>
          </div>
          <span class="shrink-0 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold border border-indigo-200">${esc(t[2])}</span>
        </div>`).join('');

      // 10 Habits Wajib
      $('habitsWajibList').innerHTML = DB.wajib.map((w, i) => `
        <div class="p-3 rounded-xl border border-slate-200 bg-slate-50/70 flex items-start gap-3">
          <span class="w-6 h-6 rounded-full bg-amber-100 text-amber-800 text-xs font-bold flex items-center justify-center shrink-0">${i + 1}</span>
          <div>
            <div class="text-xs sm:text-sm font-bold text-slate-900">${esc(w[0])}</div>
            <div class="text-xs text-slate-600 mt-0.5">${esc(w[1])}</div>
          </div>
        </div>`).join('');
    }

    function renderChecklist() {
      const total = DB.checklist.length;
      const doneCount = DB.checklist.filter((c) => state.checklistDone[c[0]]).length;
      const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;

      $('checklistProgressText').textContent = `${doneCount} / ${total} (${pct}%)`;
      $('checklistProgressBar').style.width = pct + '%';
      $('overviewChecklistPct').textContent = pct + '%';
      $('overviewChecklistBar').style.width = pct + '%';
      $('overviewChecklistCount').textContent = `${doneCount} dari ${total} item terpenuhi`;

      $('checklistContainer').innerHTML = DB.checklist.map((c) => {
        const checked = !!state.checklistDone[c[0]];
        return `
          <label class="flex items-center gap-3 p-3.5 cursor-pointer hover:bg-slate-50 transition ${checked ? 'bg-emerald-50/40' : 'bg-white'}">
            <input type="checkbox" data-check-no="${c[0]}" ${checked ? 'checked' : ''} class="w-4 h-4 rounded accent-emerald-600 shrink-0" />
            <span class="text-xs font-mono text-slate-400 w-5">${c[0]}.</span>
            <span class="text-xs sm:text-sm ${checked ? 'line-through text-slate-400' : 'text-slate-800 font-medium'}">${esc(c[1])}</span>
          </label>`;
      }).join('');
    }

    // Detail Item Builders
    function buildPrinsipItem(id) {
      const idx = parseInt(id.split('-')[1], 10);
      const r = DB.prinsip[idx];
      if (!r) return null;
      return {
        id,
        badge: 'Prinsip — ' + r[0],
        title: r[2],
        copyStr: `[${r[0]} #${r[1]}] ${r[2]}\n${r[3]}`,
        html: `
          <div class="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div class="text-xs font-semibold text-slate-500 uppercase">Nomor Urut &amp; Bidang</div>
            <div class="font-semibold text-slate-900 mt-0.5">No. ${r[1]} · ${esc(r[0])}</div>
          </div>
          <div>
            <div class="text-xs font-semibold text-slate-500 uppercase mb-1">Arti &amp; Penjelasan</div>
            <p class="text-slate-800 text-sm leading-relaxed">${esc(r[3])}</p>
          </div>`,
      };
    }

    function buildKamusItem(id) {
      const idx = parseInt(id.split('-')[1], 10);
      const r = DB.kamus[idx];
      if (!r) return null;
      return {
        id,
        badge: 'Kamus — ' + r[0],
        title: r[2],
        copyStr: `[${r[0]} - ${r[3]}] ${r[2]}: ${r[4]}`,
        html: `
          <div class="grid grid-cols-2 gap-3">
            <div class="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div class="text-[11px] font-semibold text-slate-500 uppercase">Bidang</div>
              <div class="font-semibold text-slate-900 text-sm mt-0.5">${esc(r[0])}</div>
            </div>
            <div class="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div class="text-[11px] font-semibold text-slate-500 uppercase">Bahasa Asal</div>
              <div class="font-semibold text-slate-900 text-sm mt-0.5">${esc(r[3])}</div>
            </div>
          </div>
          <div>
            <div class="text-xs font-semibold text-slate-500 uppercase mb-1">Definisi / Arti</div>
            <p class="text-slate-800 text-sm leading-relaxed">${esc(r[4])}</p>
          </div>`,
      };
    }

    function buildPeraturanItem(id) {
      const idx = parseInt(id.split('-')[1], 10);
      const r = DB.peraturan[idx];
      if (!r) return null;
      return {
        id,
        badge: r[0],
        title: r[1],
        copyStr: `[${r[0]}] ${r[1]} — ${r[2]} (${r[3]})`,
        html: `
          <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <div class="text-[11px] font-semibold text-slate-500 uppercase">Bidang / Topik</div>
            <div class="font-semibold text-slate-900 mt-0.5">${esc(r[3])}</div>
          </div>
          <div>
            <div class="text-xs font-semibold text-slate-500 uppercase mb-1">Tentang / Kaidah Hukum</div>
            <p class="text-slate-800 text-sm leading-relaxed">${esc(r[2])}</p>
          </div>`,
      };
    }

    function buildKuhpItem(id) {
      const idx = parseInt(id.split('-')[1], 10);
      const r = DB.kuhp[idx];
      if (!r) return null;
      const unsurList = r[3].split(/(?=\d+\.\s)/).map((s) => s.trim()).filter(Boolean);
      return {
        id,
        badge: 'Tafsiran KUHP · ' + r[5],
        title: r[0] + ' — ' + r[1],
        copyStr: `${r[0]} (${r[1]})\nPenjelasan: ${r[2]}\nUnsur-Unsur: ${r[3]}`,
        html: `
          <div>
            <div class="text-xs font-semibold text-slate-500 uppercase mb-1">Penjelasan</div>
            <p class="text-slate-800 text-sm leading-relaxed">${esc(r[2])}</p>
          </div>
          <div>
            <div class="text-xs font-semibold text-slate-500 uppercase mb-2">Unsur-Unsur Pasal</div>
            <ul class="space-y-1.5 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-800">
              ${unsurList.map((u) => `<li>${esc(u)}</li>`).join('')}
            </ul>
          </div>`,
      };
    }

    // Global Omnisearch
    function handleGlobalSearch(query) {
      const q = query.trim().toLowerCase();
      const dd = $('globalSearchDropdown');
      $('clearGlobalSearchBtn').classList.toggle('hidden', !q);
      if (q.length < 2) {
        dd.classList.add('hidden');
        return;
      }

      const hits = [];
      for (let i = 0; i < DB.prinsip.length && hits.length < 24; i++) {
        const r = DB.prinsip[i];
        if (r[2].toLowerCase().includes(q) || r[3].toLowerCase().includes(q)) {
          hits.push({ type: 'prinsip', id: 'prinsip-' + i, label: 'Prinsip · ' + r[0], title: r[2], sub: r[3] });
          if (hits.filter((h) => h.type === 'prinsip').length >= 5) break;
        }
      }
      for (let i = 0; i < DB.kamus.length; i++) {
        const r = DB.kamus[i];
        if (r[2].toLowerCase().includes(q) || r[4].toLowerCase().includes(q)) {
          hits.push({ type: 'kamus', id: 'kamus-' + i, label: 'Kamus · ' + r[0], title: r[2], sub: r[4] });
          if (hits.filter((h) => h.type === 'kamus').length >= 5) break;
        }
      }
      for (let i = 0; i < DB.peraturan.length; i++) {
        const r = DB.peraturan[i];
        if (r[1].toLowerCase().includes(q) || r[2].toLowerCase().includes(q)) {
          hits.push({ type: 'peraturan', id: 'peraturan-' + i, label: r[0], title: r[1], sub: r[2] });
          if (hits.filter((h) => h.type === 'peraturan').length >= 5) break;
        }
      }
      for (let i = 0; i < DB.kuhp.length; i++) {
        const r = DB.kuhp[i];
        if (r[0].toLowerCase().includes(q) || r[1].toLowerCase().includes(q) || r[2].toLowerCase().includes(q)) {
          hits.push({ type: 'kuhp', id: 'kuhp-' + i, label: 'KUHP', title: r[0] + ' — ' + r[1], sub: r[2] });
          if (hits.filter((h) => h.type === 'kuhp').length >= 5) break;
        }
      }

      if (hits.length === 0) {
        dd.innerHTML = `<div class="p-4 text-xs text-slate-500 text-center">Tidak ditemukan hasil untuk "<strong>${esc(query)}</strong>".</div>`;
      } else {
        dd.innerHTML = hits.map((h) => `
          <button type="button" data-global-hit="${h.type}|${h.id}" class="w-full text-left px-4 py-2.5 hover:bg-slate-50 border-b border-slate-100 last:border-0 transition">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-bold text-slate-900 truncate">${esc(h.title)}</span>
              <span class="shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600">${esc(h.label)}</span>
            </div>
            <p class="text-[11px] text-slate-500 truncate mt-0.5">${esc(h.sub)}</p>
          </button>`).join('');
      }
      dd.classList.remove('hidden');
    }

    // Export CSV
    function exportCurrentCsv() {
      let headers = [];
      let rows = [];
      let filename = 'database_hukum.csv';

      if (state.activeTab === 'prinsip') {
        headers = ['Bidang', 'No', 'Asas/Prinsip/Doktrin', 'Penjelasan'];
        rows = getFilteredPrinsip().map((x) => x.row);
        filename = 'prinsip_hukum_filtered.csv';
      } else if (state.activeTab === 'kamus') {
        headers = ['Bidang', 'No', 'Istilah', 'Bahasa', 'Arti'];
        rows = getFilteredKamus();
        filename = 'kamus_hukum_filtered.csv';
      } else if (state.activeTab === 'peraturan') {
        headers = ['Jenis', 'Nomor', 'Tentang', 'Bidang'];
        rows = getFilteredPeraturan();
        filename = 'sumber_peraturan_filtered.csv';
      } else if (state.activeTab === 'kuhp') {
        headers = ['Pasal', 'Materi Pokok', 'Penjelasan', 'Unsur-Unsur', 'Buku'];
        rows = getFilteredKuhp().map((r) => [r[0], r[1], r[2], r[3], r[5]]);
        filename = 'tafsiran_kuhp_filtered.csv';
      } else if (state.activeTab === 'analisis') {
        headers = ['No', 'Komponen Analisis', 'Pertanyaan Kunci', 'Uraian Analisis'];
        rows = DB.rumus.map((r) => [r[0], r[1], r[2], state.analysisNotes[r[0]] || '']);
        filename = 'lembar_kerja_analisis_perkara.csv';
      } else {
        headers = ['Modul', 'Jumlah Entri'];
        rows = [
          ['Prinsip Hukum', DB.prinsip.length],
          ['Kamus Hukum', DB.kamus.length],
          ['Sumber Peraturan', DB.peraturan.length],
          ['Tafsiran KUHP', DB.kuhp.length],
          ['Komponen Rumus Analisis', DB.rumus.length],
          ['Matriks Habits & Thinking', DB.habits.length + DB.checklist.length + DB.thinking.length + DB.wajib.length],
        ];
        filename = 'ringkasan_database_hukum.csv';
      }

      const csvEscape = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
      const csvContent = '\uFEFF' + [headers.map(csvEscape).join(','), ...rows.map((r) => r.map(csvEscape).join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(`Diekspor: ${filename} (${rows.length} baris)`);
    }

    // Bookmarks Modal
    function openBookmarksModal() {
      const list = $('bookmarksList');
      if (state.bookmarks.length === 0) {
        list.innerHTML = `<div class="py-10 text-center text-slate-400 text-sm">Belum ada entri yang ditandai. Klik ikon bookmark pada tabel atau kartu untuk menyimpan.</div>`;
      } else {
        list.innerHTML = state.bookmarks.map((b) => `
          <div class="p-3 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3">
            <button type="button" data-open-saved="${esc(b.id)}" class="text-left min-w-0 flex-1">
              <span class="text-[10px] font-semibold uppercase tracking-wide text-indigo-700">${esc(b.badge)}</span>
              <div class="text-sm font-bold text-slate-900 truncate">${esc(b.title)}</div>
            </button>
            <button type="button" data-remove-saved="${esc(b.id)}" class="px-2.5 py-1 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50">Hapus</button>
          </div>`).join('');
      }
      $('bookmarksModal').classList.remove('hidden');
    }

    // Charts Initialization
    function initCharts() {
      // 1. Modules & Kamus Breakdown
      const kamusCats = ['Hukum Kesehatan', 'Hukum Pidana', 'Hukum Keperdataan', 'Hukum Korporasi Pidana', 'Hukum Ketenagakerjaan', 'Hukum Tata Negara'];
      const kamusCounts = kamusCats.map((c) => DB.kamus.filter((x) => x[0] === c).length);
      const prinsipCounts = [
        DB.prinsip.filter((x) => x[0] === 'Hukum Tata Negara').length,
        DB.prinsip.filter((x) => x[0] === 'Hukum Pidana').length,
        DB.prinsip.filter((x) => x[0] === 'Hukum Keperdataan').length,
      ];

      new Chart($('chartModules').getContext('2d'), {
        type: 'bar',
        data: {
          labels: ['Kamus Kesehatan', 'Kamus Pidana', 'Kamus Perdata', 'Kamus Korporasi', 'Kamus Naker', 'Kamus HTN', 'Prinsip HTN', 'Prinsip Pidana', 'Prinsip Perdata', 'Tafsiran KUHP'],
          datasets: [{
            label: 'Jumlah Entri',
            data: [...kamusCounts, ...prinsipCounts, DB.kuhp.length],
            backgroundColor: [
              '#059669', '#e11d48', '#2563eb', '#7c3aed', '#0891b2', '#d97706',
              '#f59e0b', '#fb7185', '#60a5fa', '#0f172a'
            ],
            borderRadius: 6,
          }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            y: { beginAtZero: true, grid: { color: '#f1f5f9' } },
            x: { grid: { display: false }, ticks: { font: { size: 11 } } },
          },
        },
      });

      // 2. Peraturan Doughnut
      const regTypes = ['Undang-Undang', 'Putusan MK', 'UU Keperdataan', 'PERMA', 'Yurisprudensi'];
      const regCounts = regTypes.map((t) => DB.peraturan.filter((x) => x[0] === t).length);
      new Chart($('chartPeraturan').getContext('2d'), {
        type: 'doughnut',
        data: {
          labels: regTypes,
          datasets: [{
            data: regCounts,
            backgroundColor: ['#0f172a', '#d97706', '#059669', '#4f46e5', '#e11d48'],
            borderWidth: 2,
            borderColor: '#ffffff',
          }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '62%',
          plugins: {
            legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 11 } } },
          },
        },
      });

      // 3. Languages Horizontal Bar
      const langMap = { Inggris: 0, Belanda: 0, Latin: 0, Indonesia: 0, Lainnya: 0 };
      DB.kamus.forEach((r) => {
        if (!['Hukum Pidana', 'Hukum Keperdataan', 'Hukum Korporasi Pidana'].includes(r[0])) return;
        const l = r[3].toLowerCase();
        if (l === 'inggris') langMap.Inggris++;
        else if (l.includes('belanda')) langMap.Belanda++;
        else if (l.includes('latin')) langMap.Latin++;
        else if (l === 'indonesia') langMap.Indonesia++;
        else langMap.Lainnya++;
      });

      new Chart($('chartLanguages').getContext('2d'), {
        type: 'bar',
        data: {
          labels: Object.keys(langMap),
          datasets: [{
            label: 'Jumlah Istilah',
            data: Object.values(langMap),
            backgroundColor: ['#1e293b', '#d97706', '#4f46e5', '#059669', '#94a3b8'],
            borderRadius: 6,
          }],
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { beginAtZero: true, grid: { color: '#f1f5f9' } },
            y: { grid: { display: false } },
          },
        },
      });
    }

    // Event Wiring
    function bindEvents() {
      // Main tabs
      document.querySelectorAll('.tab-btn').forEach((btn) => {
        btn.addEventListener('click', () => switchTab(btn.dataset.tab));
      });
      document.querySelectorAll('[data-jump-tab]').forEach((btn) => {
        btn.addEventListener('click', () => switchTab(btn.dataset.jumpTab));
      });
      // Subtabs
      document.querySelectorAll('.subtab-btn').forEach((btn) => {
        btn.addEventListener('click', () => switchSubtab(btn.dataset.subtab));
      });

      // Global Search
      $('globalSearchInput').addEventListener('input', (e) => handleGlobalSearch(e.target.value));
      $('clearGlobalSearchBtn').addEventListener('click', () => {
        $('globalSearchInput').value = '';
        handleGlobalSearch('');
      });
      document.addEventListener('click', (e) => {
        if (!$('globalSearchDropdown').contains(e.target) && e.target !== $('globalSearchInput')) {
          $('globalSearchDropdown').classList.add('hidden');
        }
      });
      $('globalSearchDropdown').addEventListener('click', (e) => {
        const btn = e.target.closest('[data-global-hit]');
        if (!btn) return;
        const [type, id] = btn.dataset.globalHit.split('|');
        $('globalSearchDropdown').classList.add('hidden');
        let item = null;
        if (type === 'prinsip') item = buildPrinsipItem(id);
        else if (type === 'kamus') item = buildKamusItem(id);
        else if (type === 'peraturan') item = buildPeraturanItem(id);
        else if (type === 'kuhp') item = buildKuhpItem(id);
        if (item) openDetailModal(item);
      });

      // Prinsip filters & delegation
      $('prinsipSearch').addEventListener('input', (e) => { state.prinsip.search = e.target.value; state.prinsip.page = 1; renderPrinsip(); });
      $('prinsipCatFilter').addEventListener('change', (e) => { state.prinsip.cat = e.target.value; state.prinsip.page = 1; renderPrinsip(); });
      $('prinsipPageSize').addEventListener('change', (e) => { state.prinsip.pageSize = parseInt(e.target.value, 10); state.prinsip.page = 1; renderPrinsip(); });
      $('prinsipBookmarkOnly').addEventListener('click', () => {
        state.prinsip.bookmarkOnly = !state.prinsip.bookmarkOnly;
        state.prinsip.page = 1;
        const btn = $('prinsipBookmarkOnly');
        btn.classList.toggle('bg-amber-50', state.prinsip.bookmarkOnly);
        btn.classList.toggle('border-amber-400', state.prinsip.bookmarkOnly);
        btn.classList.toggle('text-amber-800', state.prinsip.bookmarkOnly);
        renderPrinsip();
      });
      $('prinsipTableBody').addEventListener('click', (e) => {
        const bmBtn = e.target.closest('[data-bm-prinsip]');
        if (bmBtn) {
          e.stopPropagation();
          const item = buildPrinsipItem(bmBtn.dataset.bmPrinsip);
          if (item) toggleBookmark(item);
          return;
        }
        const tr = e.target.closest('[data-open-prinsip]');
        if (tr) {
          const item = buildPrinsipItem(tr.dataset.openPrinsip);
          if (item) openDetailModal(item);
        }
      });

      // Kamus filters & delegation
      $('kamusSearch').addEventListener('input', (e) => { state.kamus.search = e.target.value; state.kamus.page = 1; renderKamus(); });
      $('kamusCatFilter').addEventListener('change', (e) => { state.kamus.cat = e.target.value; state.kamus.page = 1; renderKamus(); });
      $('kamusLangFilter').addEventListener('change', (e) => { state.kamus.lang = e.target.value; state.kamus.page = 1; renderKamus(); });
      $('kamusPageSize').addEventListener('change', (e) => { state.kamus.pageSize = parseInt(e.target.value, 10); state.kamus.page = 1; renderKamus(); });
      $('kamusTableBody').addEventListener('click', (e) => {
        const bmBtn = e.target.closest('[data-bm-kamus]');
        if (bmBtn) {
          e.stopPropagation();
          const item = buildKamusItem(bmBtn.dataset.bmKamus);
          if (item) toggleBookmark(item);
          return;
        }
        const tr = e.target.closest('[data-open-kamus]');
        if (tr) {
          const item = buildKamusItem(tr.dataset.openKamus);
          if (item) openDetailModal(item);
        }
      });

      // Peraturan filters & delegation
      $('peraturanSearch').addEventListener('input', (e) => { state.peraturan.search = e.target.value; state.peraturan.page = 1; renderPeraturan(); });
      $('peraturanTypeFilter').addEventListener('change', (e) => { state.peraturan.type = e.target.value; state.peraturan.page = 1; renderPeraturan(); });
      $('peraturanPageSize').addEventListener('change', (e) => { state.peraturan.pageSize = parseInt(e.target.value, 10); state.peraturan.page = 1; renderPeraturan(); });
      $('peraturanTypePills').addEventListener('click', (e) => {
        const pill = e.target.closest('[data-reg-pill]');
        if (!pill) return;
        const val = pill.dataset.regPill;
        state.peraturan.type = state.peraturan.type === val ? 'ALL' : val;
        $('peraturanTypeFilter').value = state.peraturan.type;
        state.peraturan.page = 1;
        renderPeraturan();
      });
      $('peraturanTableBody').addEventListener('click', (e) => {
        const bmBtn = e.target.closest('[data-bm-peraturan]');
        if (bmBtn) {
          e.stopPropagation();
          const item = buildPeraturanItem(bmBtn.dataset.bmPeraturan);
          if (item) toggleBookmark(item);
          return;
        }
        const tr = e.target.closest('[data-open-peraturan]');
        if (tr) {
          const item = buildPeraturanItem(tr.dataset.openPeraturan);
          if (item) openDetailModal(item);
        }
      });

      // KUHP filters & delegation
      $('kuhpSearch').addEventListener('input', (e) => { state.kuhp.search = e.target.value; state.kuhp.page = 1; renderKuhp(); });
      $('kuhpBookFilter').addEventListener('change', (e) => { state.kuhp.book = e.target.value; state.kuhp.page = 1; renderKuhp(); });
      $('kuhpPageSize').addEventListener('change', (e) => { state.kuhp.pageSize = parseInt(e.target.value, 10); state.kuhp.page = 1; renderKuhp(); });
      $('kuhpCardsGrid').addEventListener('click', (e) => {
        const bmBtn = e.target.closest('[data-bm-kuhp]');
        if (bmBtn) {
          e.stopPropagation();
          const item = buildKuhpItem(bmBtn.dataset.bmKuhp);
          if (item) toggleBookmark(item);
          return;
        }
        const card = e.target.closest('[data-open-kuhp]');
        if (card) {
          const item = buildKuhpItem(card.dataset.openKuhp);
          if (item) openDetailModal(item);
        }
      });

      // Analisis Workbench & Checklist
      $('rumusFormList').addEventListener('input', (e) => {
        const ta = e.target.closest('[data-rumus-no]');
        if (!ta) return;
        state.analysisNotes[ta.dataset.rumusNo] = ta.value;
        saveStore('hukum_analysis_v1', state.analysisNotes);
      });
      $('copyAnalysisBtn').addEventListener('click', () => {
        const lines = DB.rumus.map((r) => `${r[0]}. ${r[1]}\n${state.analysisNotes[r[0]] || '-'}`);
        copyText('HASIL ANALISIS PERKARA HUKUM\n\n' + lines.join('\n\n'));
      });
      $('resetAnalysisBtn').addEventListener('click', () => {
        state.analysisNotes = {};
        saveStore('hukum_analysis_v1', state.analysisNotes);
        renderAnalisisAll();
        showToast('Formulir analisis perkara telah direset');
      });
      $('checklistContainer').addEventListener('change', (e) => {
        const cb = e.target.closest('[data-check-no]');
        if (!cb) return;
        state.checklistDone[cb.dataset.checkNo] = cb.checked;
        saveStore('hukum_checklist_v1', state.checklistDone);
        renderChecklist();
      });
      $('resetChecklistBtn').addEventListener('click', () => {
        state.checklistDone = {};
        saveStore('hukum_checklist_v1', state.checklistDone);
        renderChecklist();
        showToast('Checklist berpikir telah direset');
      });

      // Modals & Header Buttons
      $('closeDetailModalBtn').addEventListener('click', closeDetailModal);
      $('modalCloseFooterBtn').addEventListener('click', closeDetailModal);
      $('detailModal').addEventListener('click', (e) => { if (e.target === $('detailModal')) closeDetailModal(); });
      $('modalBookmarkBtn').addEventListener('click', () => {
        if (state.currentModalItem) toggleBookmark(state.currentModalItem);
      });
      $('modalCopyBtn').addEventListener('click', () => {
        if (state.currentModalItem) copyText(state.currentModalItem.copyStr);
      });

      $('openBookmarksBtn').addEventListener('click', openBookmarksModal);
      $('closeBookmarksModalBtn').addEventListener('click', () => $('bookmarksModal').classList.add('hidden'));
      $('closeBookmarksFooterBtn').addEventListener('click', () => $('bookmarksModal').classList.add('hidden'));
      $('bookmarksModal').addEventListener('click', (e) => { if (e.target === $('bookmarksModal')) $('bookmarksModal').classList.add('hidden'); });
      $('clearAllBookmarksBtn').addEventListener('click', () => {
        state.bookmarks = [];
        saveStore('hukum_bookmarks_v1', []);
        updateBookmarkBadge();
        openBookmarksModal();
        showToast('Semua bookmark dihapus');
      });
      $('bookmarksList').addEventListener('click', (e) => {
        const rm = e.target.closest('[data-remove-saved]');
        if (rm) {
          state.bookmarks = state.bookmarks.filter((b) => b.id !== rm.dataset.removeSaved);
          saveStore('hukum_bookmarks_v1', state.bookmarks);
          updateBookmarkBadge();
          openBookmarksModal();
          return;
        }
        const openBtn = e.target.closest('[data-open-saved]');
        if (openBtn) {
          const id = openBtn.dataset.openSaved;
          $('bookmarksModal').classList.add('hidden');
          const prefix = id.split('-')[0];
          let item = null;
          if (prefix === 'prinsip') item = buildPrinsipItem(id);
          else if (prefix === 'kamus') item = buildKamusItem(id);
          else if (prefix === 'peraturan') item = buildPeraturanItem(id);
          else if (prefix === 'kuhp') item = buildKuhpItem(id);
          if (item) openDetailModal(item);
        }
      });

      $('exportCsvBtn').addEventListener('click', exportCurrentCsv);
    }

        // PWA Install & Share Handlers
    let deferredPrompt = null;

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPrompt = e;
      const btn = $('installPwaBtn');
      if (btn) btn.classList.remove('hidden');
    });

    window.addEventListener('appinstalled', () => {
      deferredPrompt = null;
      const btn = $('installPwaBtn');
      if (btn) btn.classList.add('hidden');
      showToast('Aplikasi berhasil diinstal di perangkat Anda!');
    });

    function setupPwaAndShare() {
      const installBtn = $('installPwaBtn');
      if (installBtn) {
        installBtn.addEventListener('click', async () => {
          if (!deferredPrompt) {
            showToast('Gunakan menu browser "Add to Home Screen" untuk menginstal.');
            return;
          }
          deferredPrompt.prompt();
          const { outcome } = await deferredPrompt.userChoice;
          if (outcome === 'accepted') {
            showToast('Menginstal aplikasi...');
          }
          deferredPrompt = null;
          installBtn.classList.add('hidden');
        });
      }

      const shareBtn = $('shareAppBtn');
      if (shareBtn) {
        shareBtn.addEventListener('click', async () => {
          const shareData = {
            title: 'Dashboard Ahli Hukum S1',
            text: 'Akses 5.423 entri Prinsip Hukum, Kamus Hukum, Sumber Peraturan, Tafsiran KUHP Baru, dan Analisis Perkara.',
            url: window.location.href
          };
          if (navigator.share) {
            try {
              await navigator.share(shareData);
              return;
            } catch (err) {
              if (err && err.name === 'AbortError') return;
            }
          }
          copyText(window.location.href);
          showToast('Tautan aplikasi berhasil disalin!');
        });
      }

      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/sw.js').catch(() => {});
      }
    }

    // Async Init — Load Database JSON
    window.addEventListener('DOMContentLoaded', async () => {
      const overlay = $('appLoadingOverlay');
      const statusText = $('loadingStatusText');
      try {
        const res = await fetch('./data/database-hukum.json', { cache: 'default' });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        DB = await res.json();

        const totalAll = DB.prinsip.length + DB.kamus.length + DB.peraturan.length + DB.kuhp.length + DB.rumus.length + DB.habits.length + DB.checklist.length + DB.thinking.length + DB.wajib.length;
        $('kpiTotalAll').textContent = totalAll.toLocaleString('id-ID');
        $('kpiPrinsip').textContent = DB.prinsip.length.toLocaleString('id-ID');
        $('kpiKamus').textContent = DB.kamus.length.toLocaleString('id-ID');
        $('kpiRegKuhp').textContent = (DB.peraturan.length + DB.kuhp.length).toLocaleString('id-ID');

        updateBookmarkBadge();
        renderChecklist();
        initCharts();
        bindEvents();
        setupPwaAndShare();

        if (overlay) {
          overlay.classList.add('opacity-0', 'pointer-events-none');
          setTimeout(() => overlay.remove(), 320);
        }
      } catch (err) {
        console.error('Gagal memuat database:', err);
        if (statusText) {
          statusText.textContent = 'Gagal memuat data/database-hukum.json. Pastikan dijalankan melalui server (Vercel / Live Server).';
          statusText.classList.remove('text-slate-400');
          statusText.classList.add('text-rose-400');
        }
      }
    });
