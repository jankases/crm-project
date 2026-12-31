// ============================================================================
// assets/js/cx-table-filter.js — v7.19
// Option C: Single-Tier Clean Soft Table Header + Inline Excel Filter Popover
// Backed by public.rpc_column_values (SECURITY INVOKER, role-scoped)
// ============================================================================
(function() {
  'use strict';

  window.cxColFilters = window.cxColFilters || {
    visits: { date: [], doctor: [], hospital: [], products: [], purpose: [], status: [] },
    doctors: { doctor_en: [], doctor_th: [], specialty: [], hospital: [], status: [] }
  };

  window._cxColFilterLabels = window._cxColFilterLabels || { visits: {}, doctors: {} };
  window._cxColValCache = window._cxColValCache || {};

  var _activePopover = {
    module: null,
    colKey: null,
    sortKey: null,
    rpcCol: null,
    anchorBtn: null,
    selectedMap: {},
    items: [],
    searchTimer: null,
    reqSeq: 0
  };

  function getLang() {
    return (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  }

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getModuleConfig(mod) {
    var isEN = (getLang() === 'en');
    if (mod === 'visits') {
      return {
        tableWrapSelector: '#visitListZone .cx-unified-table-wrap, #visitListZone .table-scroll-inside',
        cardSelector: '#visitListZone',
        tbodyId: 'visitTableBody',
        groups: [
          { label: isEN ? 'CALL INFO' : 'ข้อมูลการเข้าพบ', colspan: 3, cls: 'cx-grp-slate' },
          { label: isEN ? 'ACTIVITY' : 'รายละเอียดกิจกรรม', colspan: 2, cls: 'cx-grp-blue' },
          { label: isEN ? 'OUTCOME' : 'สถานะ', colspan: 2, cls: 'cx-grp-green' }
        ],
        cols: [
          { key: 'date',     rpcCol: 'date',     sortKey: 'date',     label: isEN ? 'Date' : 'วันที่',          cls: 'cx-th-slate text-center', width: '108px', isDate: true },
          { key: 'doctor',   rpcCol: 'doctor',   sortKey: 'doctor',   label: isEN ? 'Doctor' : 'แพทย์',          cls: 'cx-th-slate text-start',  width: '20%' },
          { key: 'hospital', rpcCol: 'hospital', sortKey: 'hospital', label: isEN ? 'Hospital' : 'โรงพยาบาล',    cls: 'cx-th-slate text-start',  width: '25%' },
          { key: 'products', rpcCol: 'products', sortKey: 'products', label: isEN ? 'Products' : 'ผลิตภัณฑ์',    cls: 'cx-th-blue text-center',  width: '15%' },
          { key: 'purpose',  rpcCol: 'purpose',  sortKey: 'purpose',  label: isEN ? 'Purpose' : 'วัตถุประสงค์',  cls: 'cx-th-blue text-start',   width: '16%' },
          { key: 'status',   rpcCol: 'status',   sortKey: 'status',   label: isEN ? 'Status' : 'สถานะ',          cls: 'cx-th-green text-center', width: '112px' },
          { key: null,       rpcCol: null,       sortKey: null,       label: '',                                 cls: 'cx-th-green text-center cx-th-arrow', width: '34px' }
        ]
      };
    }
    return {
      tableWrapSelector: '#doctorListView .cx-unified-table-wrap, #doctorListView .table-scroll-inside',
      cardSelector: '#doctorTableBody',
      tbodyId: 'doctorTableBody',
      groups: [
        { label: isEN ? 'DOCTOR PROFILE' : 'ข้อมูลแพทย์', colspan: 3, cls: 'cx-grp-slate' },
        { label: isEN ? 'PRACTICE & STATUS' : 'สถานที่ปฏิบัติงานและสถานะ', colspan: 3, cls: 'cx-grp-blue' }
      ],
      cols: [
        { key: 'doctor_en', rpcCol: 'doctor_en', sortKey: 'Doc_Name',    label: isEN ? 'Doctor (EN)' : 'ชื่อแพทย์ (EN)',      cls: 'cx-th-slate text-start',  width: '19%' },
        { key: 'doctor_th', rpcCol: 'doctor_th', sortKey: 'Doc_Name_TH', label: isEN ? 'Doctor (TH)' : 'ชื่อแพทย์ (TH)',      cls: 'cx-th-slate text-start',  width: '17%' },
        { key: 'specialty', rpcCol: 'specialty', sortKey: 'Specialty',   label: isEN ? 'Specialty' : 'ความเชี่ยวชาญ',        cls: 'cx-th-slate text-center', width: '14%' },
        { key: 'hospital',  rpcCol: 'hospital',  sortKey: 'Hospital',    label: isEN ? 'Primary Hospital' : 'โรงพยาบาลหลัก', cls: 'cx-th-blue text-start',   width: '21%' },
        { key: null,        rpcCol: null,        sortKey: null,          label: isEN ? 'Consent' : 'ความยินยอม',              cls: 'cx-th-static text-center', width: '86px', tip: isEN ? 'PDPA Consent (Privacy & Terms)' : 'ความยินยอม PDPA (Privacy และ ToS)' },
        { key: null,        rpcCol: null,        sortKey: null,          label: isEN ? 'Last Visit' : 'เยี่ยมล่าสุด',          cls: 'cx-th-static text-center', width: '96px', tip: isEN ? 'Last Submitted Visit' : 'วันที่เข้าพบที่ส่งแล้วล่าสุด' },
        { key: 'status',    rpcCol: 'status',    sortKey: 'Status',      label: isEN ? 'Status' : 'สถานะ',                   cls: 'cx-th-blue text-center',  width: '148px' },
        { key: null,        rpcCol: null,        sortKey: null,          label: '',                                           cls: 'cx-th-blue text-center cx-th-arrow cx-th-doc-actions', width: '72px' }
      ]
    };
  }

  function findModuleTable(mod) {
    var tbodyId = (mod === 'visits') ? 'visitTableBody' : 'doctorTableBody';
    var tbody = document.getElementById(tbodyId);
    return tbody ? tbody.closest('table') : null;
  }

  function getSortState(mod) {
    if (mod === 'visits') {
      return {
        col: String(window.currentSortCol || 'date').toLowerCase(),
        asc: !!window.currentSortAsc
      };
    }
    return {
      col: String(window.currentDocSortCol || 'Doc_Name'),
      asc: (window.currentDocSortAsc !== false)
    };
  }

  function ensureChipBar(mod, table) {
    var barId = 'cxColFilterBar_' + mod;
    var existing = document.getElementById(barId);
    if (existing) return existing;
    var wrap = table.closest('.table-responsive, .cx-unified-table-wrap, .table-scroll-inside');
    if (!wrap || !wrap.parentNode) return null;
    var bar = document.createElement('div');
    bar.id = barId;
    bar.className = 'cx-col-filter-bar d-none flex-shrink-0';
    // Insert right above the scrollable wrapper's parent or the wrapper itself
    wrap.parentNode.insertBefore(bar, wrap);
    return bar;
  }

  window.renderCxFilterChips = function(mod) {
    var table = findModuleTable(mod);
    if (!table) return;
    var bar = ensureChipBar(mod, table);
    if (!bar) return;

    var cfg = getModuleConfig(mod);
    var flts = (window.cxColFilters && window.cxColFilters[mod]) ? window.cxColFilters[mod] : {};
    var lblMap = (window._cxColFilterLabels && window._cxColFilterLabels[mod]) ? window._cxColFilterLabels[mod] : {};
    var isEN = (getLang() === 'en');
    var chips = [];

    cfg.cols.forEach(function(col) {
      if (!col.key) return;
      var vals = flts[col.key];
      if (!Array.isArray(vals) || vals.length === 0) return;

      var preview = vals.slice(0, 2).map(function(v) {
        return (lblMap[col.key] && lblMap[col.key][v]) ? lblMap[col.key][v] : v;
      }).join(', ');
      if (vals.length > 2) preview += ' +' + (vals.length - 2);

      chips.push(
        '<span class="cx-col-chip">' +
          '<i class="fa-solid fa-filter"></i>' +
          '<strong>' + escHtml(col.label) + ':</strong> ' +
          '<span class="cx-col-chip-val" title="' + escHtml(preview) + '">' + escHtml(preview) + '</span>' +
          '<button type="button" class="cx-col-chip-x" onclick="window.clearSingleCxColFilter(\'' + mod + '\', \'' + col.key + '\')" aria-label="Remove filter">&times;</button>' +
        '</span>'
      );
    });

    if (chips.length === 0) {
      bar.classList.add('d-none');
      bar.innerHTML = '';
      return;
    }

    bar.classList.remove('d-none');
    bar.innerHTML =
      '<div class="cx-col-chip-list">' + chips.join('') + '</div>' +
      '<button type="button" class="cx-col-chip-clearall" onclick="window.clearCxColumnFilters(\'' + mod + '\', true)">' +
        '<i class="fa-solid fa-eraser me-1"></i>' + (isEN ? 'Clear column filters' : 'ล้างตัวกรองคอลัมน์') +
      '</button>';
  };

  window.upgradeCxTableHeaders = function(mod) {
    if (mod !== 'visits' && mod !== 'doctors') return;
    var table = findModuleTable(mod);
    if (!table) return;
    var thead = table.querySelector('thead');
    if (!thead) return;

    table.classList.add('cx-grouped-table');
    var wrap = table.closest('.table-responsive, .cx-unified-table-wrap, .table-scroll-inside');
    if (wrap) wrap.classList.add('cx-grouped-table-wrap');

    var cfg = getModuleConfig(mod);
    var lang = getLang();
    var needsRebuild = (thead.dataset.cxUpgraded !== '7.19' || thead.dataset.cxMod !== mod || thead.dataset.cxLang !== lang);

    if (needsRebuild) {
      var colRowHtml = '<tr class="cx-hdr-col-row cx-hdr-single">';
      cfg.cols.forEach(function(c) {
        var styleStr = c.width ? ' style="width:' + c.width + ';"' : '';
        if (!c.key) {
          if (c.label) {
            var tipAttr = c.tip ? ' title="' + escHtml(c.tip) + '"' : '';
            var staticAlign = (c.cls.indexOf('text-start') !== -1) ? 'text-start' : 'text-center';
            colRowHtml += '<th class="cx-th-soft cx-th-static ' + staticAlign + '"' + styleStr + tipAttr + '>' + escHtml(c.label) + '</th>';
          } else {
            var extraCls = (c.cls && c.cls.indexOf('cx-th-doc-actions') !== -1) ? ' cx-th-doc-actions' : '';
            colRowHtml += '<th class="cx-th-soft cx-th-arrow' + extraCls + ' text-center"' + styleStr + '></th>';
          }
          return;
        }
        var alignCls = (c.cls.indexOf('text-start') !== -1) ? 'text-start' : 'text-center';
        var sortCall = (mod === 'visits')
          ? 'window.sortVisits(\'' + c.sortKey + '\')'
          : 'window.sortDoctors(\'' + c.sortKey + '\')';
        var filterCall = 'window.openCxColFilterPopover(event, \'' + mod + '\', \'' + c.key + '\', \'' + c.rpcCol + '\', \'' + c.sortKey + '\')';
        colRowHtml +=
          '<th class="cx-th-soft ' + alignCls + ' cx-col-th" data-cx-col="' + c.key + '" data-cx-sort="' + c.sortKey + '"' + styleStr + '>' +
            '<div class="cx-th-inline">' +
              '<button type="button" class="cx-th-sort-btn" onclick="' + sortCall + '" title="' + escHtml(lang === 'en' ? 'Click to sort' : 'คลิกเพื่อเรียงลำดับ') + '">' +
                '<span class="cx-th-label">' + escHtml(c.label) + '</span>' +
                '<i class="fa-solid fa-sort cx-sort-ico" data-cx-sort-ico="' + c.sortKey + '"></i>' +
              '</button>' +
              '<button type="button" class="cx-th-flt-btn" data-cx-flt-btn="' + c.key + '" onclick="' + filterCall + '" title="' + escHtml(lang === 'en' ? 'Filter & Sort' : 'กรองและเรียงลำดับ') + '" aria-label="Filter ' + escHtml(c.label) + '">' +
                '<i class="fa-solid fa-caret-down"></i>' +
              '</button>' +
            '</div>' +
          '</th>';
      });
      colRowHtml += '</tr>';

      thead.innerHTML = colRowHtml;
      thead.dataset.cxUpgraded = '7.19';
      thead.dataset.cxMod = mod;
      thead.dataset.cxLang = lang;
    }

    window.syncCxHeaderIndicators(mod);
  };

  window.syncCxHeaderIndicators = function(mod) {
    var table = findModuleTable(mod);
    if (!table) return;
    var thead = table.querySelector('thead');
    if (!thead) return;

    var st = getSortState(mod);
    var flts = (window.cxColFilters && window.cxColFilters[mod]) ? window.cxColFilters[mod] : {};

    thead.querySelectorAll('.cx-sort-ico').forEach(function(ico) {
      var sk = ico.getAttribute('data-cx-sort-ico') || '';
      var isMatch = (mod === 'visits') ? (sk.toLowerCase() === st.col.toLowerCase()) : (sk === st.col);
      ico.className = 'fa-solid cx-sort-ico ' + (isMatch ? (st.asc ? 'fa-sort-up cx-sort-active' : 'fa-sort-down cx-sort-active') : 'fa-sort');
      var th = ico.closest('th');
      if (th) th.classList.toggle('cx-th-sorted', isMatch);
    });

    thead.querySelectorAll('.cx-th-flt-btn').forEach(function(btn) {
      var ck = btn.getAttribute('data-cx-flt-btn') || '';
      var active = Array.isArray(flts[ck]) && flts[ck].length > 0;
      btn.classList.toggle('cx-flt-active', active);
      if (active) {
        btn.setAttribute('data-cx-cnt', String(flts[ck].length));
      } else {
        btn.removeAttribute('data-cx-cnt');
      }
    });

    window.renderCxFilterChips(mod);
  };

  window.getActiveCxFilterCount = function(mod) {
    var flts = (window.cxColFilters && window.cxColFilters[mod]) ? window.cxColFilters[mod] : {};
    var cnt = 0;
    Object.keys(flts).forEach(function(k) {
      if (Array.isArray(flts[k]) && flts[k].length > 0) cnt++;
    });
    return cnt;
  };

  window.resetCxTableFilterCache = function() {
    window._cxColValCache = {};
    window._cxColFilterLabels = { visits: {}, doctors: {} };
    window.cxColFilters = {
      visits: { date: [], doctor: [], hospital: [], products: [], purpose: [], status: [] },
      doctors: { doctor_en: [], doctor_th: [], specialty: [], hospital: [], status: [] }
    };
    window.closeCxColFilterPopover();
  };

  function reloadModuleData(mod) {
    if (mod === 'visits') {
      window.currentPage = 1;
      var ov = document.getElementById('tableLoadingOverlay');
      if (ov) ov.classList.remove('d-none');
      if (typeof window.loadVisits === 'function') window.loadVisits(true, true);
    } else {
      window.currentDocPage = 1;
      if (typeof window.loadDoctors === 'function') window.loadDoctors(true, true);
    }
  }

  window.clearSingleCxColFilter = function(mod, colKey) {
    if (window.cxColFilters && window.cxColFilters[mod]) {
      window.cxColFilters[mod][colKey] = [];
    }
    if (window._cxColFilterLabels && window._cxColFilterLabels[mod]) {
      delete window._cxColFilterLabels[mod][colKey];
    }
    if (mod === 'doctors' && colKey === 'status') {
      window.docStatusFilter = '';
      if (typeof window.updateDocStatCardActiveUI === 'function') window.updateDocStatCardActiveUI('');
    }
    window.syncCxHeaderIndicators(mod);
    reloadModuleData(mod);
  };

  window.clearCxColumnFilters = function(mod, shouldReload) {
    if (mod === 'visits') {
      window.cxColFilters.visits = { date: [], doctor: [], hospital: [], products: [], purpose: [], status: [] };
      window._cxColFilterLabels.visits = {};
    } else if (mod === 'doctors') {
      window.cxColFilters.doctors = { doctor_en: [], doctor_th: [], specialty: [], hospital: [], status: [] };
      window._cxColFilterLabels.doctors = {};
    }
    window.syncCxHeaderIndicators(mod);
    if (shouldReload) reloadModuleData(mod);
  };

  // ==================== EXCEL-STYLE FILTER POPOVER ====================
  function ensurePopoverEl() {
    var el = document.getElementById('cxColFilterPopover');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'cxColFilterPopover';
    el.className = 'cx-col-filter-popover d-none';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'false');
    el.innerHTML =
      '<div class="cx-pop-hdr">' +
        '<div class="cx-pop-title"><i class="fa-solid fa-magnifying-glass text-primary"></i><span id="cxPopTitle">Filter</span></div>' +
        '<button type="button" class="cx-pop-close" onclick="window.closeCxColFilterPopover()" aria-label="Close">&times;</button>' +
      '</div>' +
      '<div class="cx-pop-sort">' +
        '<button type="button" class="cx-pop-sort-btn" id="cxPopSortAsc" onclick="window.applyCxPopoverSort(true)"><i class="fa-solid fa-arrow-up-short-wide me-1"></i><span>Sort Asc</span></button>' +
        '<button type="button" class="cx-pop-sort-btn" id="cxPopSortDesc" onclick="window.applyCxPopoverSort(false)"><i class="fa-solid fa-arrow-down-wide-short me-1"></i><span>Sort Desc</span></button>' +
      '</div>' +
      '<div class="cx-pop-search-wrap">' +
        '<input type="text" class="form-control form-control-sm cx-pop-search" id="cxPopSearchInput" placeholder="Search values..." oninput="window.onCxPopoverSearchInput(this.value)">' +
      '</div>' +
      '<div class="cx-pop-quick">' +
        '<button type="button" class="cx-pop-mini-btn" id="cxPopBtnAll" onclick="window.cxPopoverSelectVisible(true)">Select All</button>' +
        '<button type="button" class="cx-pop-mini-btn" id="cxPopBtnClear" onclick="window.cxPopoverSelectVisible(false)">Clear</button>' +
        '<span class="cx-pop-sel-count ms-auto" id="cxPopSelCount"></span>' +
      '</div>' +
      '<div class="cx-pop-list" id="cxPopList"></div>' +
      '<div class="cx-pop-ftr">' +
        '<button type="button" class="cx-pop-btn-clear" id="cxPopBtnClearCol" onclick="window.clearActiveCxPopoverColumn()">Clear Column Filter</button>' +
        '<button type="button" class="cx-pop-btn-apply" id="cxPopBtnApply" onclick="window.applyCxPopoverFilter()">Apply</button>' +
      '</div>';
    document.body.appendChild(el);
    return el;
  }

  function positionPopover(el, anchorBtn) {
    if (!el || !anchorBtn) return;
    var rect = anchorBtn.getBoundingClientRect();
    var popW = Math.min(300, window.innerWidth - 16);
    el.style.width = popW + 'px';
    el.style.visibility = 'hidden';
    el.classList.remove('d-none');

    var popH = el.offsetHeight || 360;
    var left = rect.left;
    if (left + popW > window.innerWidth - 10) {
      left = Math.max(8, rect.right - popW);
    }
    left = Math.max(8, Math.min(left, window.innerWidth - popW - 8));

    var top = rect.bottom + 6;
    if (top + popH > window.innerHeight - 12 && rect.top > popH + 16) {
      top = Math.max(8, rect.top - popH - 6);
    } else if (top + popH > window.innerHeight - 12) {
      top = Math.max(8, window.innerHeight - popH - 12);
    }

    el.style.left = left + 'px';
    el.style.top = top + 'px';
    el.style.visibility = 'visible';
  }

  function updatePopoverSelCount() {
    var cntEl = document.getElementById('cxPopSelCount');
    if (!cntEl) return;
    var n = Object.keys(_activePopover.selectedMap).length;
    var isEN = (getLang() === 'en');
    cntEl.textContent = n > 0 ? (isEN ? (n + ' selected') : ('เลือก ' + n)) : '';
  }

  function renderPopoverList(items, isLoading, errMsg) {
    var listEl = document.getElementById('cxPopList');
    if (!listEl) return;
    var isEN = (getLang() === 'en');

    if (isLoading) {
      listEl.innerHTML = '<div class="cx-pop-empty"><i class="fa-solid fa-spinner fa-spin me-2 text-primary"></i>' + (isEN ? 'Loading values...' : 'กำลังโหลดรายการ...') + '</div>';
      return;
    }
    if (errMsg) {
      listEl.innerHTML = '<div class="cx-pop-empty text-danger"><i class="fa-solid fa-circle-exclamation me-1"></i>' + escHtml(errMsg) + '</div>';
      return;
    }
    if (!Array.isArray(items) || items.length === 0) {
      listEl.innerHTML = '<div class="cx-pop-empty">' + (isEN ? 'No matching values' : 'ไม่พบข้อมูลที่ตรงกัน') + '</div>';
      return;
    }

    var hideOneCount = (_activePopover.module === 'doctors' && (_activePopover.colKey === 'doctor_en' || _activePopover.colKey === 'doctor_th'));
    var html = '';
    items.forEach(function(item) {
      var val = String(item.value == null ? '' : item.value);
      var lbl = isEN ? (item.label || item.label_th || val) : (item.label_th || item.label || val);
      var checked = !!_activePopover.selectedMap[val];
      var cntBadge = (!hideOneCount && item.count != null) ? '<span class="cx-pop-cnt">' + item.count + '</span>' : '';
      html +=
        '<label class="cx-pop-item">' +
          '<input type="checkbox" class="form-check-input cx-pop-chk" value="' + escHtml(val) + '" data-label="' + escHtml(lbl) + '"' + (checked ? ' checked' : '') + ' onchange="window.onCxPopoverChkChange(this)">' +
          '<span class="cx-pop-item-lbl" title="' + escHtml(lbl) + '">' + escHtml(lbl) + '</span>' +
          cntBadge +
        '</label>';
    });
    listEl.innerHTML = html;
    updatePopoverSelCount();
  }

  async function fetchPopoverValues(searchText) {
    var sb = window.supabaseClient || window.supabase;
    if (!sb) {
      renderPopoverList([], false, 'Supabase client not ready');
      return;
    }
    var sc = (typeof window.getCrmRoleScope === 'function')
      ? window.getCrmRoleScope()
      : { roleMode: (window.myIsGlobalViewer ? 'GLOBAL' : 'SALES') };
    var q = String(searchText || '').trim();
    var cacheKey = [
      _activePopover.module,
      _activePopover.rpcCol,
      sc.roleMode, sc.repId || '', sc.buId || '', sc.teamId || '', sc.territoryId || '',
      (sc.productIds || []).join(',')
    ].join('|');

    if (q === '' && window._cxColValCache[cacheKey]) {
      _activePopover.items = window._cxColValCache[cacheKey];
      renderPopoverList(_activePopover.items, false);
      return;
    }

    var mySeq = ++_activePopover.reqSeq;
    renderPopoverList([], true);

    try {
      var res = await sb.rpc('rpc_column_values', {
        p_module: _activePopover.module,
        p_column: _activePopover.rpcCol,
        p_role_mode: sc.roleMode,
        p_rep_id: sc.repId || null,
        p_bu_id: sc.buId || null,
        p_team_id: sc.teamId || null,
        p_territory_id: sc.territoryId || null,
        p_product_ids: sc.productIds || null,
        p_search: q,
        p_limit: 100
      });
      if (mySeq !== _activePopover.reqSeq) return;
      if (res.error) {
        renderPopoverList([], false, res.error.message || 'Failed to load');
        return;
      }
      var rows = Array.isArray(res.data) ? res.data : [];
      if (q === '') window._cxColValCache[cacheKey] = rows;
      _activePopover.items = rows;
      renderPopoverList(rows, false);
    } catch (err) {
      if (mySeq !== _activePopover.reqSeq) return;
      renderPopoverList([], false, (err && err.message) ? err.message : 'Error');
    }
  }

  window.openCxColFilterPopover = function(event, mod, colKey, rpcCol, sortKey) {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    var btn = (event && event.currentTarget) ? event.currentTarget : null;
    var el = ensurePopoverEl();

    // Toggle closed if clicking the same active column button
    if (!el.classList.contains('d-none') && _activePopover.module === mod && _activePopover.colKey === colKey) {
      window.closeCxColFilterPopover();
      return;
    }

    var isEN = (getLang() === 'en');
    var cfg = getModuleConfig(mod);
    var colMeta = cfg.cols.find(function(c) { return c.key === colKey; }) || { label: colKey };
    var currentVals = (window.cxColFilters[mod] && Array.isArray(window.cxColFilters[mod][colKey])) ? window.cxColFilters[mod][colKey] : [];
    var currentLbls = (window._cxColFilterLabels[mod] && window._cxColFilterLabels[mod][colKey]) ? window._cxColFilterLabels[mod][colKey] : {};

    _activePopover.module = mod;
    _activePopover.colKey = colKey;
    _activePopover.rpcCol = rpcCol;
    _activePopover.sortKey = sortKey;
    _activePopover.anchorBtn = btn;
    _activePopover.selectedMap = {};
    currentVals.forEach(function(v) {
      _activePopover.selectedMap[String(v)] = currentLbls[v] || String(v);
    });

    // Localize Popover chrome
    document.getElementById('cxPopTitle').textContent = (isEN ? 'Filter: ' : 'กรอง: ') + colMeta.label;
    var sortAscBtn = document.getElementById('cxPopSortAsc');
    var sortDescBtn = document.getElementById('cxPopSortDesc');
    var st = getSortState(mod);
    var isSameSort = (mod === 'visits') ? (String(sortKey).toLowerCase() === st.col.toLowerCase()) : (sortKey === st.col);

    sortAscBtn.querySelector('span').textContent = colMeta.isDate
      ? (isEN ? 'Oldest → Newest' : 'เก่าสุด → ใหม่สุด')
      : (isEN ? 'Sort Asc (A→Z)' : 'เรียง ก→ฮ / A→Z');
    sortDescBtn.querySelector('span').textContent = colMeta.isDate
      ? (isEN ? 'Newest → Oldest' : 'ใหม่สุด → เก่าสุด')
      : (isEN ? 'Sort Desc (Z→A)' : 'เรียง ฮ→ก / Z→A');
    sortAscBtn.classList.toggle('active', isSameSort && st.asc);
    sortDescBtn.classList.toggle('active', isSameSort && !st.asc);

    var sIn = document.getElementById('cxPopSearchInput');
    sIn.value = '';
    sIn.placeholder = isEN ? 'Search values...' : 'พิมพ์ค้นหาค่า...';
    document.getElementById('cxPopBtnAll').textContent = isEN ? 'Select All' : 'เลือกทั้งหมด';
    document.getElementById('cxPopBtnClear').textContent = isEN ? 'Clear' : 'ไม่เลือก';
    document.getElementById('cxPopBtnClearCol').textContent = isEN ? 'Clear Column Filter' : 'ล้างตัวกรองคอลัมน์นี้';
    document.getElementById('cxPopBtnApply').textContent = isEN ? 'Apply' : 'นำไปใช้';

    positionPopover(el, btn);
    fetchPopoverValues('');
    setTimeout(function() { if (sIn && window.innerWidth >= 1024) sIn.focus(); }, 60);
  };

  window.closeCxColFilterPopover = function() {
    var el = document.getElementById('cxColFilterPopover');
    if (el) el.classList.add('d-none');
    clearTimeout(_activePopover.searchTimer);
    _activePopover.module = null;
    _activePopover.colKey = null;
    _activePopover.anchorBtn = null;
  };

  window.onCxPopoverSearchInput = function(val) {
    clearTimeout(_activePopover.searchTimer);
    _activePopover.searchTimer = setTimeout(function() {
      fetchPopoverValues(val);
    }, 220);
  };

  window.onCxPopoverChkChange = function(chk) {
    var val = chk.value;
    var lbl = chk.getAttribute('data-label') || val;
    if (chk.checked) {
      _activePopover.selectedMap[val] = lbl;
    } else {
      delete _activePopover.selectedMap[val];
    }
    updatePopoverSelCount();
  };

  window.cxPopoverSelectVisible = function(selectAll) {
    var listEl = document.getElementById('cxPopList');
    if (!listEl) return;
    if (!selectAll) {
      _activePopover.selectedMap = {};
      listEl.querySelectorAll('.cx-pop-chk').forEach(function(chk) { chk.checked = false; });
    } else {
      listEl.querySelectorAll('.cx-pop-chk').forEach(function(chk) {
        chk.checked = true;
        _activePopover.selectedMap[chk.value] = chk.getAttribute('data-label') || chk.value;
      });
    }
    updatePopoverSelCount();
  };

  window.applyCxPopoverSort = function(asc) {
    var mod = _activePopover.module;
    var sortKey = _activePopover.sortKey;
    if (!mod || !sortKey) return;
    window.closeCxColFilterPopover();
    if (mod === 'visits') {
      window.currentSortCol = sortKey;
      window.currentSortAsc = !!asc;
      window.currentPage = 1;
      window.syncCxHeaderIndicators('visits');
      if (typeof window.loadVisits === 'function') {
        var ov = document.getElementById('tableLoadingOverlay');
        if (ov) ov.classList.remove('d-none');
        window.loadVisits(true, true);
      }
    } else {
      window.currentDocSortCol = sortKey;
      window.currentDocSortAsc = !!asc;
      window.currentDocPage = 1;
      window.syncCxHeaderIndicators('doctors');
      if (typeof window.loadDoctors === 'function') window.loadDoctors(true, true);
    }
  };

  window.clearActiveCxPopoverColumn = function() {
    var mod = _activePopover.module;
    var colKey = _activePopover.colKey;
    window.closeCxColFilterPopover();
    if (mod && colKey) window.clearSingleCxColFilter(mod, colKey);
  };

  window.applyCxPopoverFilter = function() {
    var mod = _activePopover.module;
    var colKey = _activePopover.colKey;
    if (!mod || !colKey) return;

    var vals = Object.keys(_activePopover.selectedMap);
    var lblObj = {};
    vals.forEach(function(v) { lblObj[v] = _activePopover.selectedMap[v]; });

    window.cxColFilters[mod] = window.cxColFilters[mod] || {};
    window._cxColFilterLabels[mod] = window._cxColFilterLabels[mod] || {};
    window.cxColFilters[mod][colKey] = vals;
    if (vals.length > 0) window._cxColFilterLabels[mod][colKey] = lblObj;
    else delete window._cxColFilterLabels[mod][colKey];

    // Keep KPI cards synced when filtering Status via popover
    if (mod === 'visits' && colKey === 'status') {
      if (vals.length === 1) {
        if (window.tomSelectStatusInstance) window.tomSelectStatusInstance.setValue(vals[0], true);
        else { var sEl = document.getElementById('filterVisitStatus'); if (sEl) sEl.value = vals[0]; }
        if (typeof window.updateStatCardActiveUI === 'function') window.updateStatCardActiveUI(vals[0]);
      } else {
        if (window.tomSelectStatusInstance) window.tomSelectStatusInstance.setValue('', true);
        else { var sEl2 = document.getElementById('filterVisitStatus'); if (sEl2) sEl2.value = ''; }
        if (typeof window.updateStatCardActiveUI === 'function') window.updateStatCardActiveUI('');
      }
    }
    if (mod === 'doctors' && colKey === 'status') {
      window.docStatusFilter = (vals.length === 1) ? vals[0] : '';
      if (typeof window.updateDocStatCardActiveUI === 'function') window.updateDocStatCardActiveUI(window.docStatusFilter);
    }

    window.closeCxColFilterPopover();
    window.syncCxHeaderIndicators(mod);
    reloadModuleData(mod);
  };

  // Global close handlers (outside click & Escape)
  document.addEventListener('click', function(e) {
    var pop = document.getElementById('cxColFilterPopover');
    if (!pop || pop.classList.contains('d-none')) return;
    if (pop.contains(e.target)) return;
    if (e.target.closest('.cx-th-flt-btn')) return;
    window.closeCxColFilterPopover();
  });

  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') window.closeCxColFilterPopover();
  });

  window.addEventListener('appLanguageChanged', function() {
    window.closeCxColFilterPopover();
    window.upgradeCxTableHeaders('visits');
    window.upgradeCxTableHeaders('doctors');
  });

  window.addEventListener('resize', function() {
    var pop = document.getElementById('cxColFilterPopover');
    if (pop && !pop.classList.contains('d-none') && _activePopover.anchorBtn) {
      positionPopover(pop, _activePopover.anchorBtn);
    }
  });
})();
