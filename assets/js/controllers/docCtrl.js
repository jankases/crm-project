// ==========================================
// 1. GLOBAL STATE & CACHE FOR DOCTORS ENGINE 
// ==========================================  
window.DocManagerCache = window.DocManagerCache || {
  isLoaded: false,
  indexLoaded: false,
  doctors: [],
  indexTypes: [],
  indexes: [],
  hospitals: [],
  products: [],
  users: [],
  territories: [],
  matrixData: [],
  targetData: [],
  teamProdLinks: [],
  sysSettings: [],
  teamList: [],
  assignedDoctors: [],
  assignedHospitals: [],
  myAllowedDocIds: [],
  myAllowedTerIds: [],
  pendingDcrMap: {}
};

window.globalDoctors = [];
window.totalDoctorsCount = 0;
window.globalFilteredDoctors = []; 
window.globalHospitals = [];
window.globalProducts = [];
window.globalUsers = [];
window.globalTerritories = [];
window.currentTargetDocId = ""; 

window.globalIndexes = [];
window.globalIndexTypes = [];
window.globalMatrixData = [];
window.globalTargetData = [];
window.globalTeamProducts = []; 

window.globalPendingUnlockVisits = []; 
window.globalCurrentDoctorVisits = [];
window.globalCurrentDoctorVisitProducts = [];
window.currentPVisitSortCol = 'date';
window.currentPVisitSortAsc = false;

window.currentPVisitPage = 1;
window.pvisitRowsPerPage = 10;

window.currentDocSortCol = 'Doc_Name';
window.currentDocSortAsc = true; 

window.globalRatingIsLocked = false;
window.globalCurrentUserRole = '';

window.currentPage = 1;
window.rowsPerPage = 20;

window.currentDocPage = 1;
window.docRowsPerPage = 20;
window.docStatusFilter = '';
window.docConsentFilter = '';
window.docVisitRecencyFilter = '';

window._isDocInitRunning = false;
window.isDocInitialLoading = true;
window.docSearchDebounceTimer = null;

window.activeSearchRecognition = null;
window.currentSearchInputId = null;
window.currentSearchBtnId = null;
window.currentSearchIconId = null;

// ==========================================
// 🛠️ 2. UTILITY & UI HELPER FUNCTIONS
// ==========================================
window.safeTranslate = function(key, fallbackText) {
  if (typeof t === 'function') {
    const res = t(key);
    return res !== key ? res : fallbackText;
  }
  return fallbackText;
};

window._titleIndex = window._titleIndex || {};
window._specialtyIndex = window._specialtyIndex || {};
window._docTypeIndex = window._docTypeIndex || {};
window._hcpTypeIndex = window._hcpTypeIndex || {};
window._hospPosIndex = window._hospPosIndex || {};

window.buildTitleIndex = function() {
  window.buildDocIndexes();
};

window.buildDocIndexes = function() {
  window._titleIndex = {};
  window._specialtyIndex = {};
  window._docTypeIndex = {};
  window._hcpTypeIndex = {};
  window._hospPosIndex = {};

  const indexes = window.globalIndexes || (window.DocManagerCache ? window.DocManagerCache.indexes : []) || [];
  indexes.forEach(item => {
    const key = String(item.Index_ID || item.id || '').toLowerCase();
    if (key) {
      window._titleIndex[key] = item;
      window._specialtyIndex[key] = item;
      window._docTypeIndex[key] = item;
      window._hcpTypeIndex[key] = item;
      window._hospPosIndex[key] = item;
    }
  });
};

window.getTitleText = function(titleId, fallbackText) {
  if (!titleId) return fallbackText || '-';
  if (Object.keys(window._titleIndex || {}).length === 0) window.buildDocIndexes();

  var tObj = window._titleIndex[String(titleId).toLowerCase()];
  if (!tObj) {
    const indexes = window.globalIndexes || [];
    tObj = indexes.find(i => 
      String(i.Value || '').toLowerCase() === String(titleId).toLowerCase() || 
      String(i.Value1 || '').toLowerCase() === String(titleId).toLowerCase()
    );
  }

  if (!tObj) return fallbackText || titleId || '-';

  var appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  return (appLang === 'en') ? (tObj.Value1 || tObj.Value || '-') : (tObj.Value || tObj.Value1 || '-');
};

window.getSpecialtyText = function(specId, fallbackText) {
  if (!specId) return fallbackText || '-';
  if (Object.keys(window._specialtyIndex || {}).length === 0) window.buildDocIndexes();

  var obj = window._specialtyIndex[String(specId).toLowerCase()];
  if (!obj) {
    const indexes = window.globalIndexes || [];
    obj = indexes.find(i => 
      String(i.Value || '').toLowerCase() === String(specId).toLowerCase() || 
      String(i.Value1 || '').toLowerCase() === String(specId).toLowerCase()
    );
  }

  if (!obj) return fallbackText || specId || '-';

  var appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  return (appLang === 'en') ? (obj.Value1 || obj.Value || '-') : (obj.Value || obj.Value1 || '-');
};

window.getDoctorTypeText = function(typeId, fallbackText) {
  if (!typeId) return fallbackText || '-';
  if (Object.keys(window._docTypeIndex || {}).length === 0) window.buildDocIndexes();

  var obj = window._docTypeIndex[String(typeId).toLowerCase()];
  if (!obj) {
    const indexes = window.globalIndexes || [];
    obj = indexes.find(i => 
      String(i.Value || '').toLowerCase() === String(typeId).toLowerCase() || 
      String(i.Value1 || '').toLowerCase() === String(typeId).toLowerCase()
    );
  }

  if (!obj) return fallbackText || typeId || '-';

  var appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  return (appLang === 'en') ? (obj.Value1 || obj.Value || '-') : (obj.Value || obj.Value1 || '-');
};

window.getHcpTypeText = function(hcpId, fallbackText) {
  if (!hcpId) return fallbackText || '-';
  if (Object.keys(window._hcpTypeIndex || {}).length === 0) window.buildDocIndexes();

  const rawKey = String(hcpId).trim().toLowerCase();
  let obj = window._hcpTypeIndex[rawKey];
  if (!obj) {
    const indexes = window.globalIndexes || (window.DocManagerCache ? window.DocManagerCache.indexes : []) || [];
    obj = indexes.find(i =>
      String(i.Value || '').trim().toLowerCase() === rawKey ||
      String(i.Value1 || '').trim().toLowerCase() === rawKey
    );
  }
  if (!obj) return fallbackText || hcpId || '-';

  const appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  return (appLang === 'en') ? (obj.Value1 || obj.Value || '-') : (obj.Value || obj.Value1 || '-');
};

window.isPhysicianHcp = function(hcpId) {
  if (!hcpId) return true;
  const rawKey = String(hcpId).trim().toLowerCase();
  if (rawKey === 'physician' || rawKey === 'doctor' || rawKey === 'แพทย์') return true;
  if (Object.keys(window._hcpTypeIndex || {}).length === 0) window.buildDocIndexes();
  const obj = window._hcpTypeIndex[rawKey];
  if (!obj) return false;
  const vEn = String(obj.Value1 || '').trim().toLowerCase();
  const vTh = String(obj.Value || '').trim().toLowerCase();
  return vEn === 'physician' || vEn === 'doctor' || vTh === 'แพทย์';
};

window.getDefaultPhysicianHcpId = function() {
  const types = (window.DocManagerCache && window.DocManagerCache.indexTypes) || window.globalIndexTypes || [];
  const indexes = (window.DocManagerCache && window.DocManagerCache.indexes) || window.globalIndexes || [];
  const hcpCat = types.find(t => {
    const nm = String(t.Name || '').trim().toLowerCase();
    return nm === 'hcp type' || nm === 'hcptype' || nm === 'hcp_type';
  });
  if (!hcpCat) return '';
  const phy = indexes.find(i =>
    String(i.IndexType_ID) === String(hcpCat.IndexType_ID) &&
    (String(i.Value1 || '').trim().toLowerCase() === 'physician' || String(i.Value || '').trim() === 'แพทย์')
  );
  return phy ? String(phy.Index_ID || phy.id || '') : '';
};

window.getHospitalPositionText = function(posVal, fallbackText) {
  if (!posVal) return fallbackText || '';
  if (Object.keys(window._hospPosIndex || {}).length === 0) window.buildDocIndexes();

  const rawKey = String(posVal).trim().toLowerCase();
  let obj = window._hospPosIndex[rawKey];
  if (!obj) {
    const indexes = window.globalIndexes || (window.DocManagerCache ? window.DocManagerCache.indexes : []) || [];
    obj = indexes.find(i =>
      String(i.Value || '').trim().toLowerCase() === rawKey ||
      String(i.Value1 || '').trim().toLowerCase() === rawKey
    );
  }
  if (!obj) return String(posVal).trim();

  const appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  return (appLang === 'en') ? (obj.Value1 || obj.Value || '') : (obj.Value || obj.Value1 || '');
};

window.syncDocCustomFieldLabels = function() {
  const appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  const isEN = (appLang === 'en');
  const dict = {
    hcp_type: isEN ? 'HCP Type' : 'ประเภทบุคลากร',
    role_influence: isEN ? 'Role / Influence' : 'บทบาท / อิทธิพล',
    engagement_snapshot: isEN ? 'Activity & Target Snapshot' : 'สรุปการเข้าพบ & เป้าหมาย',
    snap_last_visit: isEN ? 'Last Visit' : 'เข้าพบล่าสุด',
    snap_submitted_visits: isEN ? 'Visit Logs' : 'ประวัติเข้าพบ',
    snap_cycle_target: isEN ? 'Cycle Target' : 'เป้าหมายรอบนี้',
    dcr_hint_add_title: isEN ? 'Data Change Request (DCR)' : 'ระบบคำขออนุมัติข้อมูล (DCR)',
    dcr_hint_add_desc: isEN
      ? 'New HCP profiles are sent for Admin verification before appearing in the active directory.'
      : 'รายชื่อบุคลากรใหม่จะถูกส่งเป็นคำขอ DCR เพื่อรอแอดมินตรวจสอบก่อนแสดงในระบบ',
    dcr_hint_edit_title: isEN ? 'DCR Approval Workflow' : 'การส่งคำขอแก้ไขข้อมูล (DCR)',
    dcr_hint_edit_desc: isEN
      ? 'Profile edits are submitted as a DCR request and take effect once approved by Admin.'
      : 'การแก้ไขข้อมูลจะถูกส่งเป็นคำขอ DCR และมีผลเมื่อแอดมินอนุมัติเรียบร้อยแล้ว'
  };
  Object.keys(dict).forEach(k => {
    document.querySelectorAll(`[data-cx-doc-lbl="${k}"]`).forEach(el => {
      el.textContent = dict[k];
    });
  });
};

window.getDoctorNameByLang = function(docObj, defaultId) {
  if (!docObj) return defaultId || '-';
  var lang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  if (lang === 'en') return docObj.Doc_Name || docObj.doc_name || docObj.name || defaultId || '-';
  var hasQuestionMarks = docObj.Doc_Name_TH && docObj.Doc_Name_TH.indexOf('???') !== -1;
  if (docObj.Doc_Name_TH && !hasQuestionMarks) return docObj.Doc_Name_TH;
  return docObj.Doc_Name || docObj.doc_name || defaultId || '-';
};

window.getHospitalNameByLang = function(hospObj) {
  if (!hospObj) return "-";
  var lang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  if (lang === 'en') {
    return hospObj.Hospital || hospObj.Known_As || "-";
  } else {
    return hospObj.Known_As || hospObj.Hospital || "-";
  }
};

window.previousDoctorView = 'doctorListView';

window.switchDoctorView = function(viewId) {
  const currentView = ['doctorListView', 'doctorAddView', 'doctorEditView', 'doctorProfileView'].find(v => {
    const el = document.getElementById(v);
    return el && !el.classList.contains('d-none');
  });

  if (currentView && (viewId === 'doctorAddView' || viewId === 'doctorEditView')) {
    window.previousDoctorView = currentView;
  }

  ['doctorListView', 'doctorAddView', 'doctorEditView', 'doctorProfileView'].forEach(v => { 
    const el = document.getElementById(v); 
    if (el) el.classList.add('d-none'); 
  });

  const target = document.getElementById(viewId); 
  if (target) target.classList.remove('d-none');

  if (viewId === 'doctorProfileView') {
    const infoTabBtn = document.getElementById('tab-btn-info');
    if (infoTabBtn && typeof window.switchDoctorProfileTab === 'function') {
      window.switchDoctorProfileTab(infoTabBtn, 'tab-doc-info');
    }
  }

  window.scrollTo(0, 0); 
};

window.cancelDoctorForm = function() {
  window.switchDoctorView(window.previousDoctorView || 'doctorListView');
};

window.cancelEditDoctor = function() {
  window.cancelDoctorForm();
};

window.goBackFromDoctorProfile = function() {
  window.currentTargetDocId = ""; 
  const returnHospId = sessionStorage.getItem('returnToHospId');
  if (returnHospId) {
    sessionStorage.removeItem('returnToHospId');
    if (typeof window.loadComponent === 'function') {
      window.loadComponent('hospital');
    } else {
      const hospMenu = document.querySelector('.nav-menu-item[data-page="hospital"]');
      if (hospMenu) hospMenu.click();
    }

    let attempts = 0;
    const checkReady = setInterval(() => {
      attempts++;
      if (typeof window.openViewHospitalProfile === 'function' && window.HospManagerCache && window.HospManagerCache.isLoaded) {
        clearInterval(checkReady);
        setTimeout(() => {
          window.openViewHospitalProfile(returnHospId);
        }, 50);
      } else if (attempts > 60) {
        clearInterval(checkReady);
        window.switchDoctorView('doctorListView');
      }
    }, 100);
  } else {
    window.switchDoctorView('doctorListView');
  }
};

// ==========================================
// 🎯 TOMSELECT CONTROL ENGINE
// ==========================================
window.initMultiTomSelect = function(id, placeholder) {
  const el = document.getElementById(id);
  if(!el) return;

  if(el.tomselect) {
    el.tomselect.settings.placeholder = placeholder;
    el.tomselect.inputState();
    el.tomselect.sync(); 
    return;
  }
  
  if (typeof TomSelect !== 'undefined') {
    new TomSelect(`#${id}`, { 
      plugins: ['remove_button'],
      create: false, 
      searchField: ["text"],
      sortField: { field: "text", direction: "asc" }, 
      placeholder: placeholder, 
      allowEmptyOption: true,
      controlClass: 'ts-control form-control bg-white premium-radius border shadow-none d-flex align-items-center'
    });
  }
};

window.renderFilterDropdowns = function(validDocsData) {
  if (!validDocsData || !Array.isArray(validDocsData)) return;

  window.DocManagerCache.validDocsData = validDocsData;

  const appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  const phHcp = (appLang === 'en') ? 'All HCP Types' : 'ประเภทบุคลากรทั้งหมด';
  const phSpec = (appLang === 'en') ? 'All Specialties' : 'ความเชี่ยวชาญทั้งหมด';
  const phType = (appLang === 'en') ? 'All Roles' : 'บทบาททั้งหมด';

  const updateSelectElement = (elementId, optionsArray, placeholder) => {
    const el = document.getElementById(elementId);
    if (!el) return;

    let html = '';
    optionsArray.forEach(item => {
      if (item.id && String(item.id).trim() !== '' && item.id !== '-') {
        html += `<option value="${item.id}">${item.label}</option>`;
      }
    });

    if (el.tomselect) {
      const curVal = el.tomselect.getValue();
      el.tomselect.destroy();
      el.innerHTML = html;
      
      window.initMultiTomSelect(elementId, placeholder);
      
      if (curVal) {
        const cleanVal = Array.isArray(curVal) ? curVal.filter(v => v && String(v).trim() !== '') : (curVal !== '' ? curVal : null);
        if (cleanVal && (Array.isArray(cleanVal) ? cleanVal.length > 0 : true)) {
          el.tomselect.setValue(cleanVal, true);
        } else {
          el.tomselect.clear(true);
        }
      } else {
        el.tomselect.clear(true);
      }
    } else {
      el.innerHTML = html;
      window.initMultiTomSelect(elementId, placeholder);
    }
  };

  const uniqueSpecIds = [...new Set(
    validDocsData
      .map(d => d.Specialty_ID || d.Specialty)
      .filter(v => v && String(v).trim() !== '' && v !== '-' && v !== 'null' && v !== 'undefined')
  )].sort();

  const specOptions = uniqueSpecIds.map(id => ({
    id: id,
    label: (typeof window.getSpecialtyText === 'function') ? window.getSpecialtyText(id, id) : id
  }));

  const uniqueTypeIds = [...new Set(
    validDocsData
      .map(d => d.DoctorType_ID || d.Type)
      .filter(v => v && String(v).trim() !== '' && v !== '-' && v !== 'null' && v !== 'undefined')
  )].sort();

  const typeOptions = uniqueTypeIds.map(id => ({
    id: id,
    label: (typeof window.getDoctorTypeText === 'function') ? window.getDoctorTypeText(id, id) : id
  }));

  const typesList = (window.DocManagerCache && window.DocManagerCache.indexTypes) || window.globalIndexTypes || [];
  const idxList = (window.DocManagerCache && window.DocManagerCache.indexes) || window.globalIndexes || [];
  const hcpCatObj = typesList.find(t => {
    const nm = String(t.Name || '').trim().toLowerCase();
    return nm === 'hcp type' || nm === 'hcptype' || nm === 'hcp_type';
  });
  const configuredHcpIds = hcpCatObj
    ? idxList.filter(i => String(i.IndexType_ID) === String(hcpCatObj.IndexType_ID)).map(i => String(i.Index_ID || i.id || '').trim()).filter(Boolean)
    : [];
  const dataHcpIds = validDocsData
    .map(d => d.HCP_Type_ID || d.HCP_Type)
    .filter(v => v && String(v).trim() !== '' && v !== '-' && v !== 'null' && v !== 'undefined')
    .map(v => String(v).trim());
  const uniqueHcpIds = [...new Set([].concat(configuredHcpIds, dataHcpIds))];
  const hcpOptions = uniqueHcpIds.map(id => ({
    id: id,
    label: (typeof window.getHcpTypeText === 'function') ? window.getHcpTypeText(id, id) : id
  }));

  updateSelectElement('filterDocHcpType', hcpOptions, phHcp);
  updateSelectElement('filterDocSpecialty', specOptions, phSpec);
  updateSelectElement('filterDocType', typeOptions, phType);
};

window.updateTomSelect = function(id, html, placeholder) {
  const el = document.getElementById(id);
  if(!el) return;
  
  if (el.tomselect) {
    const curVal = el.tomselect.getValue();
    el.tomselect.destroy();
    el.innerHTML = html;
    
    const ts = new TomSelect(`#${id}`, { 
      create: false, 
      searchField: ["text"],
      sortField: { field: "text", direction: "asc" }, 
      placeholder: placeholder, 
      allowEmptyOption: true, 
      dropdownParent: 'body' 
    });
    if (curVal) ts.setValue(curVal, true);
  } else if (typeof TomSelect !== 'undefined') {
    el.innerHTML = html;
    new TomSelect(`#${id}`, { 
      create: false, 
      searchField: ["text"],
      sortField: { field: "text", direction: "asc" }, 
      placeholder: placeholder, 
      allowEmptyOption: true, 
      dropdownParent: 'body' 
    });
  }
};

// ==========================================
// 🎤 3. SPEECH SEARCH ENGINE
// ==========================================
window.toggleSpeechSearch = function(inputId, btnId, iconId) {
  if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
    var appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
    var msgNoMic = appLang === 'en' ? "Sorry, your browser does not support voice dictation." : "ขออภัยครับ เบราว์เซอร์ของคุณไม่รองรับระบบสั่งงานด้วยเสียง";
    if (window.showToast) return window.showToast(msgNoMic, "error");
    return window.customAlert(msgNoMic, "error");
  }

  if (window.activeSearchRecognition && window.currentSearchInputId === inputId) {
    window.stopSpeechSearch();
    return;
  }

  if (window.activeSearchRecognition) {
    window.stopSpeechSearch();
  }

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  window.activeSearchRecognition = new SpeechRecognition();
  window.activeSearchRecognition.lang = 'th-TH';
  window.activeSearchRecognition.continuous = false;
  window.activeSearchRecognition.interimResults = false;

  window.currentSearchInputId = inputId;
  window.currentSearchBtnId = btnId;
  window.currentSearchIconId = iconId;

  const btn = document.getElementById(btnId);
  const icon = document.getElementById(iconId);

  if (btn && icon) {
    btn.classList.add('mic-active');
    icon.classList.add('fa-fade');
  }

  window.activeSearchRecognition.onresult = function(event) {
    let spokenText = event.results[0][0].transcript.trim();
    const inputEl = document.getElementById(inputId);
    if (inputEl && spokenText) {
      inputEl.value = spokenText;
      window.handleDocSearchInput(inputEl);
    }
    window.stopSpeechSearch();
  };

  window.activeSearchRecognition.onerror = window.stopSpeechSearch;
  window.activeSearchRecognition.onend = window.stopSpeechSearch;
  window.activeSearchRecognition.start();
};

window.stopSpeechSearch = function() {
  if (window.activeSearchRecognition) {
    window.activeSearchRecognition.stop();
    window.activeSearchRecognition = null;
  }
  if (window.currentSearchBtnId && window.currentSearchIconId) {
    const btn = document.getElementById(window.currentSearchBtnId);
    const icon = document.getElementById(window.currentSearchIconId);
    if (btn && icon) {
      btn.classList.remove('mic-active');
      icon.classList.remove('fa-fade');
    }
  }
  window.currentSearchInputId = null;
  window.currentSearchBtnId = null;
  window.currentSearchIconId = null;
};

// ==========================================
// 📥 LOAD INDEX DROPDOWNS & AUTO MULTI-LANG
// ==========================================
window.loadIndexDropdowns = async function(forceReload = false) {
  try {
    const sb = window.supabaseClient || window.supabase;
    if (!sb) return;

    var crmUser = null;
    try { crmUser = JSON.parse(sessionStorage.getItem('crmUser')); } catch(e){}
    var myRepId = crmUser ? String(crmUser.Rep_ID || crmUser.id || crmUser.User_ID || '').trim() : '';

    if (forceReload || !window.DocManagerCache.indexLoaded || window.DocManagerCache.ownerId !== myRepId) {
      window.DocManagerCache.ownerId = myRepId;
      window.DocManagerCache.filtersLoadedByRpc = false;
      const useRpcFast = !!window._rpcScopeReady;

      const fetchFn = typeof window.fetchAllRecords === 'function' ? window.fetchAllRecords : async function(tbl, modifier) {
        let q = sb.from(tbl).select('*'); if (modifier) q = modifier(q);
        const r = await q; return r.data || [];
      };

      const [typeRes, idxRes, hospRes, assignRes, terrRes, teamRes, buRes, prodRes, userRes, matrixRes, targetRes, teamProdRes, sysSetRes, dcrRes] = await Promise.all([
        sb.from('IndexType').select('*'),
        sb.from('Index').select('*').order('Value', { ascending: true }),
        fetchFn('Hospitals', q => q.eq('Status', 'Active').order('Hospital', { ascending: true })),
        useRpcFast ? Promise.resolve([]) : fetchFn('Assignment'),
        sb.from('Territory').select('*'),
        sb.from('Team').select('*'),
        sb.from('BU').select('*'),
        fetchFn('Products', q => q.order('Product', { ascending: true })),
        fetchFn('Rep_Users'),
        sb.from('Rating_Matrix').select('*'),
        sb.from('Target').select('*'),
        fetchFn('Products_Team'),
        sb.from('System_Settings').select('*'),
        sb.from('DCR').select('Ref_ID, Action, Whenupdated, Whoupdated').eq('Status', 'Pending')
      ]);

      window.DocManagerCache.indexTypes = typeRes.data || [];
      window.DocManagerCache.indexes = idxRes.data || [];
      window.DocManagerCache.hospitals = hospRes || [];
      window.DocManagerCache.products = prodRes || [];
      window.DocManagerCache.users = userRes || [];
      window.DocManagerCache.territories = terrRes.data || [];
      window.DocManagerCache.matrixData = matrixRes.data || [];
      window.DocManagerCache.targetData = targetRes.data || [];
      window.DocManagerCache.teamProdLinks = teamProdRes || [];
      window.DocManagerCache.sysSettings = sysSetRes.data || [];
      window.DocManagerCache.teamList = teamRes.data || [];
      window.DocManagerCache.bus = buRes.data || [];

      window.DocManagerCache.pendingDcrMap = {};
      (dcrRes.data || []).forEach(item => {
        if (item.Ref_ID) {
          window.DocManagerCache.pendingDcrMap[String(item.Ref_ID).trim()] = item;
        }
      });

      window.globalIndexTypes = window.DocManagerCache.indexTypes;
      window.globalIndexes = window.DocManagerCache.indexes;
      window.globalHospitals = window.DocManagerCache.hospitals;
      window.globalProducts = window.DocManagerCache.products;
      window.globalUsers = window.DocManagerCache.users;
      window.globalTerritories = window.DocManagerCache.territories;
      window.globalMatrixData = window.DocManagerCache.matrixData;
      window.globalTargetData = window.DocManagerCache.targetData;
      window.globalBUs = window.DocManagerCache.bus;
      window._docProdMasterIndex = {};
      (window.DocManagerCache.products || []).forEach(p => {
        const pid = String(p.Product_ID || p.id || '').trim();
        if (pid) {
          window._docProdMasterIndex[pid] = p;
          window._docProdMasterIndex[pid.toLowerCase()] = p;
        }
      });
      window.globalTeamProducts = (typeof window.filterProductsByUserScope === 'function')
        ? window.filterProductsByUserScope(
            window.DocManagerCache.products,
            window.DocManagerCache.teamProdLinks,
            window.DocManagerCache.teamList,
            window.DocManagerCache.territories,
            false
          )
        : (window.DocManagerCache.products || []);
      if (typeof window.updateCxHeaderScopeChip === 'function') window.updateCxHeaderScopeChip();

      window.buildDocIndexes();

      var isGlobalViewer = window.myIsGlobalViewer || false;
      var isProductManager = window.myIsProductManager || false;
      var isBuHead = window.myIsBuHead || false;
      var isManager = window.myIsManager || false;

      var userBuId = String(crmUser ? (crmUser.BU_ID || window.myUserBuId || '') : '').trim();
      var userTeamId = String(crmUser ? (crmUser.Team_ID || window.myUserTeamId || '') : '').trim();
      var userTerrId = String(crmUser ? (crmUser.Territory_ID || window.myUserTerritoryId || '') : '').trim();

      var allowedTerIds = [];
      var allowedDocIds = [];

      var allTerritories = terrRes.data || terrRes || [];
      var allTeams = teamRes.data || teamRes || [];

      const _chunkIdsDoc = (arr) => (typeof window.chunkArray === 'function') ? window.chunkArray(arr, 100) : [arr];
      if (!useRpcFast && !isGlobalViewer) {
        if (isProductManager) {
          var pmProdsRaw = sessionStorage.getItem('pmProducts');
          var pmProdIds = pmProdsRaw ? JSON.parse(pmProdsRaw) : [];

          if (pmProdIds.length > 0) {
            const pmSetLow = new Set(pmProdIds.map(x => String(x || '').trim().toLowerCase()).filter(Boolean));
            const pmTeamIds = (teamProdRes || [])
              .filter(tp => pmSetLow.has(String(tp.Product_ID || '').trim().toLowerCase()))
              .map(tp => String(tp.Team_ID || '').trim());
            const pmTerrs = allTerritories.filter(ter => pmTeamIds.indexOf(String(ter.Team_ID || '').trim()) !== -1);
            pmTerrs.forEach(ter => {
              const tStr = String(ter.Territory_ID || '').trim();
              if (tStr && allowedTerIds.indexOf(tStr) === -1) allowedTerIds.push(tStr);
            });

            const { data: vpDocs } = await sb.from('Visit_Products').select('Visit_ID').in('Product_ID', pmProdIds);
            const vIds = [...new Set((vpDocs || []).map(vp => vp.Visit_ID).filter(Boolean))];
            for (const ch of _chunkIdsDoc(vIds)) {
              if (ch.length === 0) continue;
              const { data: vLogs } = await sb.from('Visit_Logs').select('Doc_ID').in('Visit_ID', ch);
              (vLogs || []).forEach(v => {
                if (v.Doc_ID && allowedDocIds.indexOf(String(v.Doc_ID)) === -1) {
                  allowedDocIds.push(String(v.Doc_ID));
                }
              });
            }
          }
        } else if (isBuHead) {
          var buTeams = allTeams.filter(t => String(t.BU_ID) === userBuId);
          var buTeamIds = buTeams.map(t => String(t.Team_ID));
          
          var buProdLinks = (teamProdRes || []).filter(tp => buTeamIds.indexOf(String(tp.Team_ID)) !== -1);
          var buProdIds = buProdLinks.map(tp => String(tp.Product_ID));

          if (buProdIds.length > 0) {
            const { data: vpDocs } = await sb.from('Visit_Products').select('Visit_ID').in('Product_ID', buProdIds);
            const vIds = [...new Set((vpDocs || []).map(vp => vp.Visit_ID).filter(Boolean))];
            for (const ch of _chunkIdsDoc(vIds)) {
              if (ch.length === 0) continue;
              const { data: vLogs } = await sb.from('Visit_Logs').select('Doc_ID').in('Visit_ID', ch);
              (vLogs || []).forEach(v => {
                if (v.Doc_ID && allowedDocIds.indexOf(String(v.Doc_ID)) === -1) {
                  allowedDocIds.push(String(v.Doc_ID));
                }
              });
            }
          }

          var terrs = allTerritories.filter(ter => buTeamIds.indexOf(String(ter.Team_ID)) !== -1);
          terrs.forEach(ter => allowedTerIds.push(String(ter.Territory_ID)));
        } else if (isManager) {
          var terrs = allTerritories.filter(t => String(t.Team_ID) === userTeamId);
          terrs.forEach(t => allowedTerIds.push(String(t.Territory_ID)));
        } else {
          if (userTerrId) allowedTerIds.push(userTerrId);
        }

        if (allowedTerIds.length > 0) {
          var allowedTerIdsMap = {}; 
          allowedTerIds.forEach(id => allowedTerIdsMap[id] = true);
          var myAssignments = (assignRes || []).filter(a => allowedTerIdsMap[String(a.Territory_ID || a.Territory)]);
          myAssignments.forEach(a => { 
            if (a.Type === 'Doctor' && allowedDocIds.indexOf(String(a.Account_ID)) === -1) {
              allowedDocIds.push(String(a.Account_ID)); 
            }
          });
        }
      }

      const effectiveAllowedDocIds = (Array.isArray(window.myAllowedDocIds) && window.myAllowedDocIds.length > 0)
        ? window.myAllowedDocIds
        : allowedDocIds;

      window.DocManagerCache.isGlobalViewer = isGlobalViewer;
      window.DocManagerCache.myAllowedTerIds = allowedTerIds;
      window.DocManagerCache.myAllowedDocIds = effectiveAllowedDocIds;

      const safeFetchDoctorsMeta = async function(cols) {
        if (isGlobalViewer) {
          let allRows = [];
          for (let pageIdx = 0; pageIdx < 30; pageIdx++) {
            const { data, error } = await sb.from('Doctors').select(cols).range(pageIdx * 1000, (pageIdx + 1) * 1000 - 1);
            if (error) return { data: null, error: error };
            if (!data || data.length === 0) break;
            allRows = allRows.concat(data);
            if (data.length < 1000) break;
          }
          return { data: allRows, error: null };
        }
        if (effectiveAllowedDocIds.length === 0) {
          return { data: [], error: null };
        }
        // Small list (<= 120 UUIDs): single safe URL query
        if (effectiveAllowedDocIds.length <= 120) {
          const r = await sb.from('Doctors').select(cols).in('Doc_ID', effectiveAllowedDocIds);
          return r;
        }
        // Medium list (121 - 600 UUIDs): chunked .in() calls (100 UUIDs/call)
        if (effectiveAllowedDocIds.length <= 600) {
          let collected = [];
          const chunkSize = 100;
          for (let ci = 0; ci < effectiveAllowedDocIds.length; ci += chunkSize) {
            const chunk = effectiveAllowedDocIds.slice(ci, ci + chunkSize);
            const { data, error } = await sb.from('Doctors').select(cols).in('Doc_ID', chunk);
            if (error) return { data: null, error: error };
            if (data && data.length > 0) collected = collected.concat(data);
          }
          return { data: collected, error: null };
        }
        // Large list (> 600 UUIDs): paginated scan + Set filter (avoids HTTP 400 URI Too Long)
        const allowedSet = new Set(effectiveAllowedDocIds.map(id => String(id).trim().toLowerCase()));
        let matched = [];
        for (let pageIdx = 0; pageIdx < 30; pageIdx++) {
          const { data, error } = await sb.from('Doctors').select(cols).range(pageIdx * 1000, (pageIdx + 1) * 1000 - 1);
          if (error) return { data: null, error: error };
          if (!data || data.length === 0) break;
          for (let j = 0; j < data.length; j++) {
            const did = String(data[j].Doc_ID || '').trim().toLowerCase();
            if (allowedSet.has(did)) matched.push(data[j]);
          }
          if (data.length < 1000) break;
        }
        return { data: matched, error: null };
      };

      let validDocsData = [];
      if (!useRpcFast) {
        let docDistinctRes = await safeFetchDoctorsMeta('Doc_ID, Status, HCP_Type_ID, Specialty_ID, DoctorType_ID, Privacy_Policy, Terms_of_Service');
        if (docDistinctRes.error) {
          console.warn('Doctors KPI/filter query warning:', docDistinctRes.error.message);
          docDistinctRes = await safeFetchDoctorsMeta('Doc_ID, Status');
        }
        validDocsData = docDistinctRes.data || [];

        // Compute scoped Doctor KPI stats from the single query (zero extra DB call)
        const pendingMapForKpi = window.DocManagerCache.pendingDcrMap || {};
        const _isYesMeta = (v) => v === true || /^(yes|true|1|y)$/i.test(String(v || '').trim());
        const pendingIds = [];
        let activeCnt = 0;
        let inactiveCnt = 0;
        let missingConsentCnt = 0;
        validDocsData.forEach(item => {
          const st = String(item.Status || 'Active').trim();
          if (st === 'Inactive') {
            inactiveCnt++;
          } else {
            activeCnt++;
            if ('Privacy_Policy' in item || 'Terms_of_Service' in item) {
              if (!(_isYesMeta(item.Privacy_Policy) && _isYesMeta(item.Terms_of_Service))) {
                missingConsentCnt++;
              }
            }
          }
          const did = String(item.Doc_ID || '').trim();
          if (did && pendingMapForKpi[did] && pendingIds.indexOf(did) === -1) {
            pendingIds.push(did);
          }
        });
        window.DocManagerCache.kpiStats = {
          total: validDocsData.length,
          active: activeCnt,
          inactive: inactiveCnt,
          pendingDcr: pendingIds.length,
          missingConsent: missingConsentCnt,
          pendingIds: pendingIds
        };
        if (typeof window.updateDocKpiCards === 'function') window.updateDocKpiCards();
  if (typeof window.syncCxTopbarActionButtons === 'function') window.syncCxTopbarActionButtons();
      }

      window.DocManagerCache.indexLoaded = true;

      const appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
      const selectTitleText = (appLang === 'en') ? 'Select Title' : 'เลือกคำนำหน้า';
      const selectHcpText = (appLang === 'en') ? 'Select HCP Type' : 'เลือกประเภทบุคลากร';
      const selectSpecText = (appLang === 'en') ? 'Select Specialty' : 'เลือกความเชี่ยวชาญ';
      const selectTypeText = (appLang === 'en') ? 'Select Role / Influence' : 'เลือกบทบาท / อิทธิพล';

      if (typeof window.syncDocCustomFieldLabels === 'function') window.syncDocCustomFieldLabels();

      window.updateTomSelect('docTitle', window.getOptionsHtml('Title', selectTitleText), selectTitleText);
      window.updateTomSelect('editDocTitle', window.getOptionsHtml('Title', selectTitleText), selectTitleText);

      window.updateTomSelect('docHcpType', window.getOptionsHtml('HCP Type', selectHcpText), selectHcpText);
      window.updateTomSelect('editDocHcpType', window.getOptionsHtml('HCP Type', selectHcpText), selectHcpText);

      window.updateTomSelect('docSpecialty', window.getOptionsHtml('Specialty', selectSpecText), selectSpecText);
      window.updateTomSelect('editDocSpecialty', window.getOptionsHtml('Specialty', selectSpecText), selectSpecText);

      window.updateTomSelect('docType', window.getOptionsHtml('DoctorType', selectTypeText), selectTypeText);
      window.updateTomSelect('editDocType', window.getOptionsHtml('DoctorType', selectTypeText), selectTypeText);

      if (!useRpcFast) window.renderFilterDropdowns(validDocsData);
    }
  } catch (err) {
    console.warn("Dropdown load warning:", err.message);
  }
};

window.getIndexValues = function(typeName) {
  const typeObj = (window.DocManagerCache.indexTypes || []).find(t => {
    const name = (t.Name || '').toLowerCase().trim();
    const target = typeName.toLowerCase().trim();
    if (target === 'type' || target === 'doctortype') {
      return name === 'type' || name === 'doctortype' || name === 'doctor type' || name === 'doctor_type';
    }
    if (target === 'hcp type' || target === 'hcptype' || target === 'hcp_type') {
      return name === 'hcp type' || name === 'hcptype' || name === 'hcp_type';
    }
    if (target === 'hospital position' || target === 'hospitalposition' || target === 'position' || target === 'hospital_position') {
      return name === 'hospital position' || name === 'hospitalposition' || name === 'position' || name === 'hospital_position';
    }
    return name === target;
  });

  if (!typeObj) return [];
  
  let items = (window.DocManagerCache.indexes || []).filter(i => String(i.IndexType_ID) === String(typeObj.IndexType_ID));

  if (typeName.toLowerCase() === 'adoption') {
    const order = ['High', 'Medium-High', 'Medium', 'Medium-Low', 'Low', 'Non User'];
    items.sort((a, b) => {
      let indexA = order.indexOf(a.Value);
      let indexB = order.indexOf(b.Value);
      if (indexA === -1) indexA = 99;
      if (indexB === -1) indexB = 99;
      return indexA - indexB;
    });
  } else if (typeName.toLowerCase() === 'potential') {
    const order = ['High', 'Medium', 'Low', 'No'];
    items.sort((a, b) => {
      let indexA = order.indexOf(a.Value);
      let indexB = order.indexOf(b.Value);
      if (indexA === -1) indexA = 99;
      if (indexB === -1) indexB = 99;
      return indexA - indexB;
    });
  }

  return items.map(i => i.Value);
};

// ==========================================
// 💾 HELPER: SAVE & RESTORE FILTER STATE
// ==========================================
window.saveDocFilterState = function() {
  window.DocManagerCache = window.DocManagerCache || {};
  const hcpEl = document.getElementById('filterDocHcpType');
  const specEl = document.getElementById('filterDocSpecialty');
  const typeEl = document.getElementById('filterDocType');
  
  window.DocManagerCache.savedFilters = {
    search: document.getElementById('smartDocSearchInput') ? document.getElementById('smartDocSearchInput').value : '',
    hcpTypes: hcpEl && hcpEl.tomselect ? hcpEl.tomselect.getValue() : [],
    specialties: specEl && specEl.tomselect ? specEl.tomselect.getValue() : [],
    types: typeEl && typeEl.tomselect ? typeEl.tomselect.getValue() : [],
    status: window.docStatusFilter || '',
    consent: window.docConsentFilter || '',
    recency: window.docVisitRecencyFilter || '',
    page: window.currentDocPage || 1
  };
};

window.restoreDocFilterState = function() {
  if (!window.DocManagerCache || !window.DocManagerCache.savedFilters) return;
  const sf = window.DocManagerCache.savedFilters;

  if (sf.search && document.getElementById('smartDocSearchInput')) {
    document.getElementById('smartDocSearchInput').value = sf.search;
  }
  
  const hcpEl = document.getElementById('filterDocHcpType');
  if (sf.hcpTypes && sf.hcpTypes.length > 0 && hcpEl && hcpEl.tomselect) {
    hcpEl.tomselect.setValue(sf.hcpTypes, true);
  }

  const specEl = document.getElementById('filterDocSpecialty');
  if (sf.specialties && sf.specialties.length > 0 && specEl && specEl.tomselect) {
    specEl.tomselect.setValue(sf.specialties, true);
  }

  const typeEl = document.getElementById('filterDocType');
  if (sf.types && sf.types.length > 0 && typeEl && typeEl.tomselect) {
    typeEl.tomselect.setValue(sf.types, true);
  }

  if (sf.status !== undefined) window.docStatusFilter = sf.status;
  if (sf.consent !== undefined) window.docConsentFilter = sf.consent;
  if (sf.recency !== undefined) window.docVisitRecencyFilter = sf.recency;
  if (sf.page) window.currentDocPage = sf.page;
};

// ==========================================
// 📊 5. SERVER-SIDE PAGINATION & ENGINE
// ==========================================
window.loadDoctors = async function(forceReload = false, isBackground = false) {
  if (typeof window.ensureDocV729KpiCardsDOM === 'function') window.ensureDocV729KpiCardsDOM();
  const docViewEl = document.getElementById('doctorListView');
  const hasData = (window.globalDoctors && window.globalDoctors.length > 0);

  if (!isBackground && (forceReload || !window.DocManagerCache.isLoaded || !hasData)) {
    if (typeof window.syncDocLoadingText === 'function') window.syncDocLoadingText();
    if (docViewEl) docViewEl.classList.add('is-loading');
  }

  if (!forceReload && window.DocManagerCache.isLoaded && hasData) {
    window.restoreDocFilterState();
    window.renderDoctorTableServerSide();
    if (docViewEl) docViewEl.classList.remove('is-loading');
    return;
  }

  try {
    const sb = window.supabaseClient || window.supabase;
    if (!sb) throw new Error("Supabase client not initialized");

    window.saveDocFilterState();

    // ⚡ Fast Server-Side RPC Path (v7.5) — 1 single call for list, KPIs, DCR map & filter values
    try {
      const scRpc = (typeof window.getCrmRoleScope === 'function')
        ? window.getCrmRoleScope()
        : { roleMode: (window.myIsGlobalViewer ? 'GLOBAL' : 'SALES') };
      const hcpElRpc = document.getElementById('filterDocHcpType');
      const specElRpc = document.getElementById('filterDocSpecialty');
      const typeElRpc = document.getElementById('filterDocType');
      const selHcpsRpc = hcpElRpc && hcpElRpc.tomselect ? hcpElRpc.tomselect.getValue() : [];
      const selSpecsRpc = specElRpc && specElRpc.tomselect ? specElRpc.tomselect.getValue() : [];
      const selTypesRpc = typeElRpc && typeElRpc.tomselect ? typeElRpc.tomselect.getValue() : [];
      const hcpArrRpc = (Array.isArray(selHcpsRpc) ? selHcpsRpc : (selHcpsRpc ? [selHcpsRpc] : [])).filter(v => v && String(v).trim() !== '');
      const specArrRpc = (Array.isArray(selSpecsRpc) ? selSpecsRpc : (selSpecsRpc ? [selSpecsRpc] : [])).filter(v => v && String(v).trim() !== '');
      const typeArrRpc = (Array.isArray(selTypesRpc) ? selTypesRpc : (selTypesRpc ? [selTypesRpc] : [])).filter(v => v && String(v).trim() !== '');
      const searchValRpc = document.getElementById('smartDocSearchInput') ? document.getElementById('smartDocSearchInput').value.trim() : '';
      const pageRpc = window.currentDocPage || 1;
      const limitRpc = parseInt(window.docRowsPerPage) || 20;

      const docColF = (window.cxColFilters && window.cxColFilters.doctors) ? window.cxColFilters.doctors : {};
      const colDocIds = [...new Set([].concat(docColF.doctor_en || [], docColF.doctor_th || []))].filter(Boolean);
      const colSpecIds = (docColF.specialty || []).filter(Boolean);
      const mergedSpecIds = colSpecIds.length > 0 ? colSpecIds : specArrRpc;
      const colHospIds = (docColF.hospital || []).filter(Boolean);
      const colStatuses = (docColF.status || []).filter(Boolean);

      const rpcBaseParams = {
        p_role_mode: scRpc.roleMode,
        p_rep_id: scRpc.repId || null,
        p_bu_id: scRpc.buId || null,
        p_team_id: scRpc.teamId || null,
        p_territory_id: scRpc.territoryId || null,
        p_product_ids: scRpc.productIds || null,
        p_search: searchValRpc || null,
        p_specialty_ids: mergedSpecIds.length > 0 ? mergedSpecIds : null,
        p_type_ids: typeArrRpc.length > 0 ? typeArrRpc : null,
        p_status: (colStatuses.length > 0) ? null : (window.docStatusFilter || null),
        p_sort_col: window.currentDocSortCol || 'Doc_Name',
        p_sort_asc: (window.currentDocSortAsc !== false),
        p_limit: limitRpc,
        p_offset: (pageRpc - 1) * limitRpc,
        p_hospital_ids: colHospIds.length > 0 ? colHospIds : null,
        p_doc_ids: colDocIds.length > 0 ? colDocIds : null,
        p_statuses: colStatuses.length > 0 ? colStatuses : null
      };

      const rpcV29Params = Object.assign({}, rpcBaseParams, {
        p_consent_filter: window.docConsentFilter || null,
        p_visit_recency: window.docVisitRecencyFilter || null
      });
      let rpcRes = await sb.rpc('rpc_doctors_page', Object.assign({}, rpcV29Params, {
        p_hcp_type_ids: hcpArrRpc.length > 0 ? hcpArrRpc : null
      }));

      // Seamless backward-compat fallback (20 -> 19 -> 17 params)
      if (rpcRes && rpcRes.error && (rpcRes.error.code === 'PGRST202' || rpcRes.error.code === '42883' || rpcRes.error.code === 'PGRST203')) {
        rpcRes = await sb.rpc('rpc_doctors_page', rpcV29Params);
        if (rpcRes && rpcRes.error && (rpcRes.error.code === 'PGRST202' || rpcRes.error.code === '42883' || rpcRes.error.code === 'PGRST203')) {
          rpcRes = await sb.rpc('rpc_doctors_page', rpcBaseParams);
        }
      }

      if (!rpcRes.error && rpcRes.data) {
        window._rpcScopeReady = true;
        const payload = rpcRes.data;
        window.globalDoctors = payload.rows || [];
        window.totalDoctorsCount = payload.total_count || 0;
        window.DocManagerCache.pendingDcrMap = payload.pending_dcr_map || {};
        window.DocManagerCache.kpiStats = {
          total: payload.kpi_total || 0,
          active: payload.kpi_active || 0,
          inactive: payload.kpi_inactive || 0,
          pendingDcr: payload.kpi_pending_dcr || 0,
          missingConsent: (payload.kpi_missing_consent !== undefined) ? (payload.kpi_missing_consent || 0) : null,
          visited6m: (payload.kpi_visited_6m !== undefined) ? (payload.kpi_visited_6m || 0) : null,
          overdue6m: (payload.kpi_overdue_6m !== undefined) ? (payload.kpi_overdue_6m || 0) : null,
          neverVisited: (payload.kpi_never_visited !== undefined) ? (payload.kpi_never_visited || 0) : null,
          noVisit6m: (payload.kpi_no_visit_6m !== undefined) ? (payload.kpi_no_visit_6m || 0) : null,
          noVisit90d: (payload.kpi_no_visit_90d !== undefined) ? (payload.kpi_no_visit_90d || 0) : null,
          pendingIds: []
        };
        // Pre-seed lastVisitMap directly from RPC row.last_visit_date (instant paint, zero extra query!)
        let crmU = null;
        try { crmU = JSON.parse(sessionStorage.getItem('crmUser')); } catch (e) {}
        const curOwnerId = crmU ? String(crmU.Rep_ID || crmU.id || crmU.User_ID || '').trim() : '';
        if (window.DocManagerCache.lastVisitOwnerId !== curOwnerId || !window.DocManagerCache.lastVisitMap) {
          window.DocManagerCache.lastVisitOwnerId = curOwnerId;
          window.DocManagerCache.lastVisitMap = {};
        }
        window.globalDoctors.forEach(r => {
          if (r && ('last_visit_date' in r)) {
            const dk = String(r.Doc_ID || r.id || '').trim().toLowerCase();
            if (dk) window.DocManagerCache.lastVisitMap[dk] = r.last_visit_date || null;
          }
        });
        if (forceReload || !window.DocManagerCache.filtersLoadedByRpc) {
          const pseudoDocs = [];
          (payload.distinct_hcp_types || []).forEach(h => pseudoDocs.push({ HCP_Type_ID: h, Specialty_ID: '', DoctorType_ID: '' }));
          (payload.distinct_specialties || []).forEach(s => pseudoDocs.push({ HCP_Type_ID: '', Specialty_ID: s, DoctorType_ID: '' }));
          (payload.distinct_types || []).forEach(t => pseudoDocs.push({ HCP_Type_ID: '', Specialty_ID: '', DoctorType_ID: t }));
          window.renderFilterDropdowns(pseudoDocs);
          window.DocManagerCache.filtersLoadedByRpc = true;
        }
        window.DocManagerCache.isLoaded = true;
        if (typeof window.updateDocStatCardActiveUI === 'function') {
          window.updateDocStatCardActiveUI(window.docStatusFilter || '');
        }
        window.renderDoctorTableServerSide();
        return;
      }

      if (rpcRes.error) {
        console.warn('rpc_doctors_page warning (falling back to client query):', rpcRes.error.message || rpcRes.error);
      }
    } catch (docRpcErr) {
      console.warn('rpc_doctors_page catch (falling back to client query):', docRpcErr && (docRpcErr.message || docRpcErr));
    }

    // Hydrate client-side scope/KPIs/dropdowns once if RPC was unavailable or returned an error
    if (!window.DocManagerCache._fallbackScopeHydrated) {
      const _prevRpcReady = window._rpcScopeReady;
      window._rpcScopeReady = false;
      window.DocManagerCache._fallbackScopeHydrated = true;
      try {
        await window.loadIndexDropdowns(true);
      } finally {
        window._rpcScopeReady = _prevRpcReady;
      }
    }

    const isGlobalViewer = window.myIsGlobalViewer || false;
    const allowedDocIds = (Array.isArray(window.myAllowedDocIds) && window.myAllowedDocIds.length > 0)
      ? window.myAllowedDocIds
      : ((window.DocManagerCache && Array.isArray(window.DocManagerCache.myAllowedDocIds)) ? window.DocManagerCache.myAllowedDocIds : []);

    window.saveDocFilterState();

    const smartSearchInput = document.getElementById('smartDocSearchInput');
    const rawSearchVal = smartSearchInput ? smartSearchInput.value.trim().toLowerCase() : '';
    const hcpEl = document.getElementById('filterDocHcpType');
    const specEl = document.getElementById('filterDocSpecialty');
    const typeEl = document.getElementById('filterDocType');
    const selectedHcps = hcpEl && hcpEl.tomselect ? hcpEl.tomselect.getValue() : [];
    const selectedSpecs = specEl && specEl.tomselect ? specEl.tomselect.getValue() : [];
    const selectedTypes = typeEl && typeEl.tomselect ? typeEl.tomselect.getValue() : [];

    const statsPending = (window.DocManagerCache && window.DocManagerCache.kpiStats && Array.isArray(window.DocManagerCache.kpiStats.pendingIds))
      ? window.DocManagerCache.kpiStats.pendingIds
      : Object.keys((window.DocManagerCache && window.DocManagerCache.pendingDcrMap) || {});

    const applyCommonFilters = function(q) {
      if (rawSearchVal) {
        const searchTerms = rawSearchVal.split(/\s+/);
        for (let i = 0; i < searchTerms.length; i++) {
          const term = searchTerms[i];
          q = q.or(`Doc_Name.ilike.%${term}%,Doc_Name_TH.ilike.%${term}%`);
        }
      }
      if (Array.isArray(selectedHcps)) {
        const validHcps = selectedHcps.filter(v => v && String(v).trim() !== '');
        if (validHcps.length > 0) q = q.in('HCP_Type_ID', validHcps);
      } else if (selectedHcps && String(selectedHcps).trim() !== '') {
        q = q.eq('HCP_Type_ID', selectedHcps);
      }
      if (Array.isArray(selectedSpecs)) {
        const validSpecs = selectedSpecs.filter(v => v && String(v).trim() !== '');
        if (validSpecs.length > 0) q = q.in('Specialty_ID', validSpecs);
      } else if (selectedSpecs && String(selectedSpecs).trim() !== '') {
        q = q.eq('Specialty_ID', selectedSpecs);
      }
      if (Array.isArray(selectedTypes)) {
        const validTypes = selectedTypes.filter(v => v && String(v).trim() !== '');
        if (validTypes.length > 0) q = q.in('DoctorType_ID', validTypes);
      } else if (selectedTypes && String(selectedTypes).trim() !== '') {
        q = q.eq('DoctorType_ID', selectedTypes);
      }
      if (window.docStatusFilter === 'Active') {
        q = q.eq('Status', 'Active');
      } else if (window.docStatusFilter === 'Inactive') {
        q = q.eq('Status', 'Inactive');
      }
      if (window.docConsentFilter === 'MISSING') {
        q = q.eq('Status', 'Active').or('Privacy_Policy.neq.Yes,Terms_of_Service.neq.Yes,Privacy_Policy.is.null,Terms_of_Service.is.null');
      }
      return q;
    };

    if (typeof window.updateDocStatCardActiveUI === 'function') {
      window.updateDocStatCardActiveUI(window.docStatusFilter || '');
    }

    const sortCol = window.currentDocSortCol || 'Doc_Name';
    const sortAsc = (window.currentDocSortAsc !== false);
    const page = window.currentDocPage || 1;
    const limit = parseInt(window.docRowsPerPage) || 20;
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const needsSafeClientScope = (!isGlobalViewer && allowedDocIds.length > 120) || (window.docStatusFilter === 'DCR_PENDING' && statsPending.length > 120);

    if (!needsSafeClientScope) {
      let query = sb.from('Doctors').select('*', { count: 'exact' });
      if (!isGlobalViewer) {
        if (allowedDocIds.length > 0) {
          query = query.in('Doc_ID', allowedDocIds);
        } else {
          query = query.eq('Doc_ID', '00000000-0000-0000-0000-000000000000');
        }
      }
      query = applyCommonFilters(query);
      if (window.docStatusFilter === 'DCR_PENDING') {
        if (statsPending.length > 0) {
          query = query.in('Doc_ID', statsPending);
        } else {
          query = query.eq('Doc_ID', '00000000-0000-0000-0000-000000000000');
        }
      }
      query = query.order(sortCol, { ascending: sortAsc }).range(from, to);

      const res = await query;
      if (res.error) throw res.error;

      window.globalDoctors = res.data || [];
      window.totalDoctorsCount = res.count || 0;
    } else {
      // Safe mode for large BU/Territory scopes (> 120 UUIDs): avoids HTTP 400 Bad Request / URI Too Long
      const allowedSet = !isGlobalViewer ? new Set(allowedDocIds.map(id => String(id).trim().toLowerCase())) : null;
      const pendingSet = (window.docStatusFilter === 'DCR_PENDING') ? new Set(statsPending.map(id => String(id).trim().toLowerCase())) : null;

      let matchedIds = [];
      for (let pageIdx = 0; pageIdx < 30; pageIdx++) {
        let scanQ = sb.from('Doctors').select(`Doc_ID, ${sortCol}`);
        scanQ = applyCommonFilters(scanQ).order(sortCol, { ascending: sortAsc }).range(pageIdx * 1000, (pageIdx + 1) * 1000 - 1);
        const { data: scanData, error: scanErr } = await scanQ;
        if (scanErr) throw scanErr;
        if (!scanData || scanData.length === 0) break;

        for (let j = 0; j < scanData.length; j++) {
          const did = String(scanData[j].Doc_ID || '').trim().toLowerCase();
          if (allowedSet && !allowedSet.has(did)) continue;
          if (pendingSet && !pendingSet.has(did)) continue;
          matchedIds.push(scanData[j].Doc_ID);
        }
        if (scanData.length < 1000) break;
      }

      const pageIds = matchedIds.slice(from, to + 1);
      if (pageIds.length > 0) {
        const { data: fullRows, error: fullErr } = await sb.from('Doctors').select('*').in('Doc_ID', pageIds);
        if (fullErr) throw fullErr;
        const rowMap = {};
        (fullRows || []).forEach(r => { rowMap[String(r.Doc_ID)] = r; });
        window.globalDoctors = pageIds.map(id => rowMap[String(id)]).filter(Boolean);
      } else {
        window.globalDoctors = [];
      }
      window.totalDoctorsCount = matchedIds.length;
    }
    window.DocManagerCache.isLoaded = true;

    window.renderDoctorTableServerSide();

  } catch (err) {
    console.error("Load Doctors Error:", err);
    const tbody = document.getElementById('doctorTableBody');
    if (tbody) tbody.innerHTML = `<tr><td colspan="8" class="text-center text-danger py-4"><i class="fa-solid fa-circle-exclamation me-1"></i>Load Failed: ${err.message}</td></tr>`;
  } finally {
    if (docViewEl) docViewEl.classList.remove('is-loading');
  }
};

 window.renderDoctorTableServerSide = function() {
  const tbody = document.getElementById('doctorTableBody');
  if (!tbody) return;
  if (typeof window.upgradeCxTableHeaders === 'function') window.upgradeCxTableHeaders('doctors');
  if (typeof window.enhanceDocSpecialHeaders === 'function') window.enhanceDocSpecialHeaders();

  if (typeof window.updateDocKpiCards === 'function') window.updateDocKpiCards();

  const data = window.globalDoctors || [];
  const totalItems = window.totalDoctorsCount || 0;
  const rows = parseInt(window.docRowsPerPage) || 20;
  const totalPages = Math.ceil(totalItems / rows);

  const appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';

  const searchInput = document.getElementById('smartDocSearchInput');
  const searchVal = searchInput ? searchInput.value.trim() : '';

  if (data.length === 0) {
    if (document.getElementById('doctorPaginationContainer')) {
      document.getElementById('doctorPaginationContainer').classList.add('d-none');
    }
    if (typeof window.syncDoctorResetBtn === 'function') window.syncDoctorResetBtn();
    const msgNoData = appLang === 'en' ? 'No doctors found.' : 'ไม่พบข้อมูลแพทย์';
    const hasDocFlt = (typeof window.getDoctorTotalActiveFilterCount === 'function') ? (window.getDoctorTotalActiveFilterCount() > 0) : false;
    const emptyResetHtml = hasDocFlt
      ? `<div class="mt-3"><button type="button" class="cx-btn-visit-reset" onclick="window.clearDoctorFilters()"><i class="fa-solid fa-rotate-left"></i><span>${appLang === 'en' ? 'Reset filters' : 'ล้างตัวกรองทั้งหมด'}</span></button></div>`
      : '';
    tbody.innerHTML = `<tr><td colspan="8" class="text-center text-muted py-5"><i class="fa-solid fa-folder-open fs-3 mb-2 d-block text-muted"></i>${msgNoData}${emptyResetHtml}</td></tr>`;
    return;
  }

  if (document.getElementById('doctorPaginationContainer')) {
    document.getElementById('doctorPaginationContainer').classList.remove('d-none');
  }

  const startIndex = ((window.currentDocPage - 1) * rows) + 1;
  const endIndex = Math.min(startIndex + data.length - 1, totalItems);

  if (document.getElementById('doctorPageInfo')) {
    document.getElementById('doctorPageInfo').innerText = appLang === 'en'
      ? `Showing ${startIndex} to ${endIndex} of ${totalItems} entries`
      : `แสดง ${startIndex} ถึง ${endIndex} จาก ${totalItems} รายการ`;
  }

  let htmlBuffer = '';

  const _docUsers = (window.DocManagerCache && window.DocManagerCache.users) || window.globalUsers || window.globalUsersList || [];
  const _resolveDcrUser = (rawWho) => {
    if (!rawWho) return '';
    const k = String(rawWho).trim().toLowerCase();
    const u = _docUsers.find(x =>
      String(x.Email || x.email || '').trim().toLowerCase() === k ||
      String(x.Rep_ID || x.User_ID || x.id || '').trim().toLowerCase() === k
    );
    return u ? (u.Rep_Name || u.Name || u.name || rawWho) : String(rawWho);
  };
  const _escAttr = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;');

  data.forEach(d => {
    const isStatusActive = (d.Status === 'Active');
    const badge = isStatusActive ? 'badge-soft-success' : 'badge-soft-danger';
    const statusIcon = isStatusActive
      ? '<i class="fa-solid fa-circle-check"></i>'
      : '<i class="fa-solid fa-circle-minus"></i>';
    const statusTextShow = isStatusActive
      ? (appLang === 'en' ? 'Active' : 'ใช้งาน')
      : (appLang === 'en' ? 'Inactive' : 'ไม่ใช้งาน');

    const docIdKey = String(d.Doc_ID || d.id || '').trim();
    const pendingDcr = window.DocManagerCache.pendingDcrMap ? window.DocManagerCache.pendingDcrMap[docIdKey] : null;

    let pendingBadgeHtml = '';
    if (pendingDcr) {
      const actName = pendingDcr.Action || 'Edit Doctor';
      const whenStr = pendingDcr.Whenupdated ? new Date(pendingDcr.Whenupdated).toLocaleDateString(appLang === 'en' ? 'en-GB' : 'th-TH') : '';
      const whoName = _resolveDcrUser(pendingDcr.Whoupdated || '');

      const tooltipText = appLang === 'en'
        ? `Pending Approval: ${actName}${whoName ? ` by ${whoName}` : ''}${whenStr ? ` (${whenStr})` : ''}`
        : `รออนุมัติ DCR: ${actName}${whoName ? ` โดย ${whoName}` : ''}${whenStr ? ` (${whenStr})` : ''}`;

      const badgeText = appLang === 'en' ? 'DCR Pending' : 'รออนุมัติ DCR';

      pendingBadgeHtml = `<span class="badge cx-tbl-status-pill cx-doc-dcr-pill badge-soft-warning" title="${_escAttr(tooltipText)}" aria-label="${_escAttr(badgeText)}"><i class="fa-solid fa-hourglass-half"></i><span>${badgeText}</span></span>`;
    }
    
    const rawDocNameEn = d.Doc_Name || d.doc_name || '-';
    const rawDocNameTh = (d.Doc_Name_TH && d.Doc_Name_TH.indexOf('???') === -1) ? d.Doc_Name_TH : '-';
    
    const docNameEnShow = (typeof window.highlightDocSearchText === 'function') 
      ? window.highlightDocSearchText(rawDocNameEn, searchVal) 
      : rawDocNameEn;

    const docNameThShow = (typeof window.highlightDocSearchText === 'function') 
      ? window.highlightDocSearchText(rawDocNameTh, searchVal) 
      : rawDocNameTh;

    const rawHcpId = d.HCP_Type_ID || d.HCP_Type || '';
    const isPhyHcp = window.isPhysicianHcp(rawHcpId);
    const hcpTypeShow = rawHcpId ? window.getHcpTypeText(rawHcpId, '') : '';
    const hcpInlineBadge = (!isPhyHcp && hcpTypeShow && hcpTypeShow !== '-')
      ? `<span class="cx-hcp-inline-chip" title="${_escAttr(hcpTypeShow)}">${hcpTypeShow}</span>`
      : '';

    const specialtyShow = window.getSpecialtyText(d.Specialty_ID || d.Specialty, d.Specialty);
    const primarySpecBadge = (specialtyShow && specialtyShow !== '-')
      ? `<span class="badge badge-soft-product">${specialtyShow}</span>`
      : ((!isPhyHcp && hcpTypeShow && hcpTypeShow !== '-')
          ? `<span class="badge cx-badge-hcp-alt">${hcpTypeShow}</span>`
          : `<span class="text-muted small">-</span>`);

    const rawDocTypeShow = window.getDoctorTypeText(d.DoctorType_ID || d.Type, d.Type);
    const docTypeSubHtml = (rawDocTypeShow && rawDocTypeShow !== '-')
      ? `<div class="cx-doc-type-sub" title="${_escAttr(rawDocTypeShow)}">${rawDocTypeShow}</div>`
      : '';

    const allHosps = window.DocManagerCache.hospitals || [];
    const hospObj = allHosps.find(h => String(h.Hospital_ID).toLowerCase() === String(d.Hospital_ID).toLowerCase());
    const rawHospName = window.getHospitalNameByLang(hospObj);
    const hospNameShow = (typeof window.highlightDocSearchText === 'function')
      ? window.highlightDocSearchText(rawHospName, searchVal)
      : rawHospName;

    // Secondary workplaces '+N' chip + Primary Hospital Position subtitle (from Workplaces_JSON)
    let wpMoreHtml = '';
    let primaryPosSubHtml = '';
    try {
      const wpRaw = d.Workplaces_JSON || d.workplacesJson;
      if (wpRaw) {
        const wpArr = (typeof wpRaw === 'string') ? JSON.parse(wpRaw) : wpRaw;
        if (Array.isArray(wpArr) && wpArr.length > 0) {
          const primWp = wpArr.find(w => w && (w.isPrimary === true || String(w.hospitalId || w.Hospital_ID || '').toLowerCase() === String(d.Hospital_ID || '').toLowerCase())) || wpArr[0];
          const rawPrimPos = primWp ? (primWp.positionId || primWp.position || '') : '';
          const primPosTxt = rawPrimPos ? window.getHospitalPositionText(rawPrimPos) : '';
          if (primPosTxt && primPosTxt !== '-') {
            primaryPosSubHtml = `<div class="cx-hosp-pos-sub" title="${_escAttr(primPosTxt)}"><i class="fa-solid fa-id-badge"></i><span>${primPosTxt}</span></div>`;
          }

          if (wpArr.length > 1) {
            const seenH = new Set();
            const wpSummaries = [];
            wpArr.forEach(w => {
              const hid = String(w.hospitalId || w.Hospital_ID || '').trim().toLowerCase();
              if (!hid || seenH.has(hid)) return;
              seenH.add(hid);
              const ho = allHosps.find(h => String(h.Hospital_ID).toLowerCase() === hid);
              const hNm = ho ? window.getHospitalNameByLang(ho) : hid;
              const pRaw = w.positionId || w.position || '';
              const pTxt = pRaw ? window.getHospitalPositionText(pRaw) : '';
              wpSummaries.push(pTxt ? `${hNm} (${pTxt})` : hNm);
            });
            const extraCnt = Math.max(0, wpSummaries.length - 1);
            if (extraCnt > 0) {
              const wpTip = (appLang === 'en' ? 'All workplaces: ' : 'สถานที่ทำงานทั้งหมด: ') + wpSummaries.join(' · ');
              wpMoreHtml = `<span class="cx-wp-more-chip" title="${_escAttr(wpTip)}">+${extraCnt}</span>`;
            }
          }
        }
      }
    } catch (eWp) {}

    // PDPA Consent compact pill (Privacy_Policy & Terms_of_Service)
    const _isConsentYes = (val) => val === true || /^(yes|true|1|y)$/i.test(String(val || '').trim());
    const hasPriv = _isConsentYes(d.Privacy_Policy);
    const hasTos = _isConsentYes(d.Terms_of_Service);
    const cTip = (appLang === 'en')
      ? `Privacy Policy: ${hasPriv ? 'Yes' : 'No'} · Terms of Service: ${hasTos ? 'Yes' : 'No'}`
      : `Privacy Policy: ${hasPriv ? 'ยินยอม' : 'ยังไม่ยินยอม'} · ToS: ${hasTos ? 'ยินยอม' : 'ยังไม่ยินยอม'}`;
    let consentHtml = '';
    if (hasPriv && hasTos) {
      consentHtml = `<span class="cx-consent-pill is-ok" title="${_escAttr(cTip)}"><i class="fa-solid fa-shield-halved"></i><span>${appLang === 'en' ? 'OK' : 'ครบ'}</span></span>`;
    } else if (hasPriv || hasTos) {
      consentHtml = `<span class="cx-consent-pill is-partial" title="${_escAttr(cTip)}"><i class="fa-solid fa-shield-halved"></i><span>1/2</span></span>`;
    } else {
      consentHtml = `<span class="cx-consent-pill is-missing" title="${_escAttr(cTip)}"><i class="fa-regular fa-circle-xmark"></i><span>${appLang === 'en' ? 'Missing' : 'ขาด'}</span></span>`;
    }

    // Last Visit cell (populated via cache or non-blocking batch lookup)
    const lvMap = (window.DocManagerCache && window.DocManagerCache.lastVisitMap) || {};
    const lvKey = docIdKey.toLowerCase();
    const lvHtml = (typeof window.formatDoctorLastVisitHtml === 'function')
      ? window.formatDoctorLastVisitHtml((lvKey in lvMap) ? lvMap[lvKey] : undefined, appLang)
      : '&mdash;';

    // Quick '+ Visit' shortcut button (Active doctors only)
    const qVisitTip = appLang === 'en' ? `Add Visit: ${rawDocNameEn}` : `บันทึกเยี่ยม: ${rawDocNameTh !== '-' ? rawDocNameTh : rawDocNameEn}`;
    const qVisitBtnHtml = isStatusActive
      ? `<button type="button" class="cx-row-add-visit-btn" onclick="event.stopPropagation(); window.goToQuickAddCallForDoc('${d.Doc_ID}'); return false;" title="${_escAttr(qVisitTip)}" aria-label="${_escAttr(qVisitTip)}"><svg viewBox="0 0 14 14" width="11" height="11" fill="none" aria-hidden="true"><path d="M7 2.2v9.6M2.2 7h9.6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button>`
      : '';

    const nameCellLink = `<a href="#" class="table-visit-link cx-doc-en-link" onclick="event.stopPropagation(); window.openViewDoctorProfile('${d.Doc_ID}'); return false;" title="${_escAttr(rawDocNameEn)}">${docNameEnShow}</a>${hcpInlineBadge}`;

    htmlBuffer += `
      <tr onclick="window.openViewDoctorProfile('${d.Doc_ID}')" style="cursor: pointer;">
        <td class="text-start ps-3"><div class="cx-doc-name-wrap">${nameCellLink}</div></td>
        <td class="text-start fw-medium text-secondary cx-doc-th-cell" title="${_escAttr(rawDocNameTh)}">${docNameThShow}</td>
        <td class="text-center"><div class="cx-doc-spec-stack">${primarySpecBadge}${docTypeSubHtml}</div></td>
        <td class="text-start cx-td-hosp text-secondary"><div class="cx-hosp-cell-stack"><div class="cx-hosp-cell-inner"><small class="cx-hosp-ellipsis" title="${_escAttr(rawHospName)}"><span>${hospNameShow}</span></small>${wpMoreHtml}</div>${primaryPosSubHtml}</div></td>
        <td class="text-center">${consentHtml}</td>
        <td class="text-center" data-cx-lv-doc="${_escAttr(docIdKey)}">${lvHtml}</td>
        <td class="text-center">
          <div class="cx-doc-status-stack">
            <span class="badge cx-tbl-status-pill ${badge}">${statusIcon}<span>${statusTextShow}</span></span>
            ${pendingBadgeHtml}
          </div>
        </td>
        <td class="text-center text-muted pe-2 cx-doc-act-td">
          <div class="cx-doc-act-wrap">
            ${qVisitBtnHtml}
            <a href="#" class="cx-doc-chev-link" onclick="event.stopPropagation(); window.openViewDoctorProfile('${d.Doc_ID}'); return false;" aria-label="View profile">
              <i class="fa-solid fa-chevron-right"></i>
            </a>
          </div>
        </td>
      </tr>`;
  });

  tbody.innerHTML = htmlBuffer;

  if (typeof window.renderDoctorPaginationControls === 'function') {
    window.renderDoctorPaginationControls(totalPages);
  }
  if (typeof window.syncDoctorResetBtn === 'function') {
    window.syncDoctorResetBtn();
  }
  if (typeof window.fetchDoctorsLastVisitBatch === 'function') {
    window.fetchDoctorsLastVisitBatch(data);
  }
};

window.renderDoctorPaginationControls = function(totalPages) {
  if (typeof window.renderGlobalPagination === 'function') {
    // ส่งตัวแปร currentDocPage แทน currentPage เพื่อไม่ให้ตีกับหน้า Visit
    window.renderGlobalPagination('doctorPagination', window.currentDocPage, totalPages, 'goToDocPage');
  }
};

// 🌟 ฟังก์ชัน Pagination เฉพาะของหน้า Doctor
window.goToDocPage = function(page, event) {
  var ev = event || window.event;
  if (ev) {
      if (typeof ev.preventDefault === 'function') ev.preventDefault();
      ev.returnValue = false; 
  }
  
  var rows = parseInt(window.docRowsPerPage) || 20;
  var totalPages = Math.ceil((window.totalDoctorsCount || 0) / rows);
  if (page < 1 || (totalPages > 0 && page > totalPages)) return false;
  
  window.currentDocPage = page;
  if (typeof window.syncDocLoadingText === 'function') window.syncDocLoadingText();
  var loading = document.getElementById('doctorTableLoading');
  if (loading) loading.classList.remove('d-none');
  
  window.loadDoctors(true);
  return false;
};

// 🌟 ฟังก์ชันเปลี่ยนแถวเฉพาะของหน้า Doctor
window.changeDocRowsPerPage = function(el) {
  const selectEl = el || document.getElementById('doctorRowsPerPage');
  if (selectEl && selectEl.value) {
      window.docRowsPerPage = parseInt(selectEl.value, 10);
  }
  
  document.querySelectorAll('select[id*="doctorRowsPerPage"]').forEach(function(sel) {
      sel.value = window.docRowsPerPage;
  });

  window.currentDocPage = 1; 
  if (typeof window.syncDocLoadingText === 'function') window.syncDocLoadingText();
  var loading = document.getElementById('doctorTableLoading');
  if (loading) loading.classList.remove('d-none');

  window.loadDoctors(true);
};

window.filterDoctors = function() {
  if (window.isDocInitialLoading) return;
  window.currentDocPage = 1;
  window.loadDoctors(true, true); 
};

window.debouncedFilterDoctors = function() {
  if (window.isDocInitialLoading) return;
  if (window.docFilterDebounceTimer) clearTimeout(window.docFilterDebounceTimer);
  window.docFilterDebounceTimer = setTimeout(function() { 
    window.filterDoctors(); 
  }, 400);
};

window.clearDoctorFilters = function() {
  const clearTs = (id) => {
    const el = document.getElementById(id);
    if (el && el.tomselect) el.tomselect.clear(true);
  };
  window.docStatusFilter = '';
  window.docConsentFilter = '';
  window.docVisitRecencyFilter = '';
  window.currentDocSortCol = 'Doc_Name';
  window.currentDocSortAsc = true;
  window._docAutoSortedByRecency = false;
  if (typeof window.updateDocStatCardActiveUI === 'function') {
    window.updateDocStatCardActiveUI('');
  }
  if (typeof window.updateDocKpiCards === 'function') {
    window.updateDocKpiCards();
  }
  clearTs('filterDocHcpType');
  clearTs('filterDocSpecialty');
  clearTs('filterDocType');
  if (typeof window.clearCxColumnFilters === 'function') {
    window.clearCxColumnFilters('doctors', false);
  }
  window.clearDocSearchInput();
  if (typeof window.syncDoctorResetBtn === 'function') window.syncDoctorResetBtn();
};

window.enhanceDocSpecialHeaders = function() {
  const thead = document.querySelector('#doctorListView table thead');
  if (!thead) return;
  const ths = thead.querySelectorAll('tr > th');
  if (ths.length < 7) return;

  const appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  const isTH = (appLang === 'th');
  const curCol = window.currentDocSortCol || 'Doc_Name';
  const curAsc = (window.currentDocSortAsc !== false);

  const specs = [
    {
      idx: 4,
      colKey: 'Consent',
      attr: 'consent',
      label: 'Consent',
      tip: isTH ? 'คลิกเพื่อเรียงลำดับตามสถานะ Consent' : 'Click to sort by Consent status'
    },
    {
      idx: 5,
      colKey: 'Last_Visit',
      attr: 'last_visit',
      label: isTH ? 'เข้าพบล่าสุด' : 'Last Visit',
      tip: isTH ? 'คลิกเพื่อเรียงลำดับตามวันที่เข้าพบล่าสุด' : 'Click to sort by Last Visit date'
    }
  ];

  specs.forEach(sp => {
    const th = ths[sp.idx];
    if (!th) return;
    th.classList.remove('cx-th-static');
    th.setAttribute('data-cx-col', sp.attr);
    const isSorted = (curCol === sp.colKey);
    th.classList.toggle('cx-th-sorted', isSorted);
    const icoCls = isSorted
      ? ((curAsc ? 'fa-arrow-up' : 'fa-arrow-down') + ' cx-sort-ico cx-sort-active')
      : 'fa-arrows-up-down cx-sort-ico';
    th.innerHTML =
      '<div class="cx-th-inline">' +
        '<button type="button" class="cx-th-sort-btn" title="' + sp.tip + '" onclick="window.sortDoctors(\'' + sp.colKey + '\')">' +
          '<span>' + sp.label + '</span>' +
          '<i class="fa-solid ' + icoCls + '" aria-hidden="true"></i>' +
        '</button>' +
      '</div>';
  });
};

window.sortDoctors = function(col) {
  const dbColMap = {
    'Doc_Name': 'Doc_Name',
    'Doc_Name_TH': 'Doc_Name_TH',
    'Specialty': 'Specialty',
    'Hospital': 'Hospital',
    'Hospital_ID': 'Hospital',
    'Consent': 'Consent',
    'Last_Visit': 'Last_Visit',
    'Status': 'Status'
  };
  const targetCol = dbColMap[col] || 'Doc_Name';

  if (window.currentDocSortCol === targetCol) {
    window.currentDocSortAsc = !window.currentDocSortAsc;
  } else {
    window.currentDocSortCol = targetCol;
    // Last_Visit defaults to newest visit first (false); all other columns default to ascending (true)
    window.currentDocSortAsc = (targetCol === 'Last_Visit') ? false : true;
  }
  window._docAutoSortedByRecency = false;
  window.currentDocPage = 1;
  if (typeof window.syncCxHeaderIndicators === 'function') window.syncCxHeaderIndicators('doctors');
  if (typeof window.enhanceDocSpecialHeaders === 'function') window.enhanceDocSpecialHeaders();
  window.loadDoctors(true, true);
};

window.forceReloadDoctors = async function() {
  if (window.DocManagerCache) window.DocManagerCache.lastVisitMap = {};
  await window.loadIndexDropdowns(true);
  await window.loadDoctors(true, false);
};

// ==========================================
// 🔍 SEARCH INPUT & HIGHLIGHT ENGINE (DEBOUNCE FIX)
// ==========================================
window.highlightDocSearchText = function(text, query) {
  if (!text) return '';
  if (!query || query.trim() === '') return text;
  
  const terms = query.trim().split(/\s+/).filter(t => t.length > 0);
  if (terms.length === 0) return text;

  let highlighted = String(text);
  terms.forEach(term => {
    const regex = new RegExp(`(${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    highlighted = highlighted.replace(regex, '<mark class="highlight-search">$1</mark>');
  });

  return highlighted;
};

window.handleDocSearchInput = function(inputEl) {
  const btnClear = document.getElementById('btnClearDocSearch');
  const val = inputEl ? inputEl.value : '';

  if (btnClear) {
    if (val.trim().length > 0) {
      btnClear.classList.remove('d-none');
    } else {
      btnClear.classList.add('d-none');
    }
  }

  if (typeof window.syncDoctorResetBtn === 'function') window.syncDoctorResetBtn();

  if (window.docSearchDebounceTimer) {
    clearTimeout(window.docSearchDebounceTimer);
  }

  window.docSearchDebounceTimer = setTimeout(() => {
    window.currentDocPage = 1;
    window.loadDoctors(true, true);
  }, 400);
};

window.clearDocSearchInput = function() {
  const inputEl = document.getElementById('smartDocSearchInput');
  const btnClear = document.getElementById('btnClearDocSearch');
  
  if (window.docSearchDebounceTimer) {
    clearTimeout(window.docSearchDebounceTimer);
  }

  if (inputEl) {
    inputEl.value = '';
    if (btnClear) btnClear.classList.add('d-none');
    if (typeof window.syncDoctorResetBtn === 'function') window.syncDoctorResetBtn();
    window.currentDocPage = 1;
    window.loadDoctors(true, true);
  }
};

window.switchDoctorProfileTab = function(btnOrTarget, targetPaneId) {
  let cleanPaneId = 'tab-doc-info';
  let targetBtn = null;

  if (btnOrTarget && btnOrTarget.nodeType) {
    targetBtn = btnOrTarget;
    if (targetPaneId) cleanPaneId = String(targetPaneId).replace('#', '');
  } else if (typeof btnOrTarget === 'string' && btnOrTarget.trim() !== '') {
    cleanPaneId = btnOrTarget.replace('#', '');
  }

  document.querySelectorAll('#docProfileTabs .nav-link').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('#doctorProfileView .tab-pane').forEach(p => {
    p.classList.remove('active', 'show');
  });

  if (!targetBtn) {
    if (cleanPaneId === 'tab-doc-info') targetBtn = document.getElementById('tab-btn-info');
    else if (cleanPaneId === 'tab-doc-history') targetBtn = document.getElementById('tab-btn-history');
    else if (cleanPaneId === 'tab-doc-target') targetBtn = document.getElementById('tab-doc-target-btn');
  }

  if (targetBtn) targetBtn.classList.add('active');

  const targetPane = document.getElementById(cleanPaneId);
  if (targetPane) {
    targetPane.classList.add('active', 'show');
  }
};

// ==========================================
// 🏥 6. WORKPLACE DYNAMIC ROW ENGINE
// ==========================================
window.clearWorkplaceContainer = function(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  const selects = container.querySelectorAll('.hospital-select, .wp-position-select');
  selects.forEach(s => { if (s.tomselect) s.tomselect.destroy(); });
  container.innerHTML = '';
};

window.removeWorkplaceRow = function(btn) {
  const container = btn.closest('#workplaceContainerEdit, #workplaceContainerAdd');
  const row = btn.closest('.workplace-row');
  if (row) {
    row.querySelectorAll('.hospital-select, .wp-position-select').forEach(sel => {
      if (sel && sel.tomselect) sel.tomselect.destroy();
    });
    row.remove();
  }

  if (container) {
    window.renderDashedAddWorkplaceTile(container.id);
  }
};

window.getSelectedHospitalIds = function(containerId, currentSelectId) {
  const container = document.getElementById(containerId);
  if (!container) return [];
  const selectedIds = [];
  container.querySelectorAll('.hospital-select').forEach(select => {
    if (select.id !== currentSelectId && select.value) {
      selectedIds.push(String(select.value).toLowerCase());
    }
  });
  return selectedIds;
};

window.addWorkplaceRow = function(containerId, radioGroupName, hospId = '', isPrimary = false, positionVal = '') {
  const container = document.getElementById(containerId);
  if (!container) return;

  const oldTile = container.querySelector('.dashed-add-wp-tile');
  if (oldTile) oldTile.remove();

  const appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  const isEN = (appLang === 'en');
  const primaryText = isEN ? 'Primary' : 'หลัก';
  const setPrimaryText = isEN ? 'Set Primary' : 'ตั้งเป็นหลัก';
  const selectPlaceholder = isEN ? 'Search workplace or hospital...' : 'ค้นหาหรือเลือกสถานที่ปฏิบัติงาน...';
  const posPlaceholder = isEN
    ? 'Position in this hospital (Optional — select or type)...'
    : 'ตำแหน่งใน รพ. นี้ (ไม่บังคับ — เลือกหรือพิมพ์เพิ่ม)...';

  const row = document.createElement('div');
  row.className = 'workplace-row cx-wp-edit-card mb-2 w-100';
  const randKey = Math.random().toString(36).substr(2, 9);
  const selectId = 'hosp_sel_' + randKey;
  const posSelectId = 'hosp_pos_' + randKey;

  const usedHospIds = window.getSelectedHospitalIds(containerId, selectId);

  let optionsHtml = '<option value="">' + selectPlaceholder + '</option>';
  (window.DocManagerCache.hospitals || []).forEach(h => {
    const hIdStr = String(h.Hospital_ID).toLowerCase();
    const isSelectedSelf = (h.Hospital_ID && hospId && String(h.Hospital_ID) === String(hospId));
    if (isSelectedSelf || !usedHospIds.includes(hIdStr)) {
      const selectedAttr = isSelectedSelf ? 'selected' : '';
      optionsHtml += `<option value="${h.Hospital_ID}" ${selectedAttr}>${window.getHospitalNameByLang(h)}</option>`;
    }
  });

  let posOptionsHtml = `<option value="">${posPlaceholder}</option>` + window.getOptionsHtml('Hospital Position', '');
  const cleanPosVal = String(positionVal || '').trim();
  if (cleanPosVal && !posOptionsHtml.includes(`value="${cleanPosVal.replace(/"/g, '&quot;')}"`)) {
    const customPosLbl = window.getHospitalPositionText(cleanPosVal) || cleanPosVal;
    posOptionsHtml += `<option value="${cleanPosVal.replace(/"/g, '&quot;')}" selected>${customPosLbl}</option>`;
  }

  const checked = isPrimary ? 'checked' : '';
  row.innerHTML = `
    <div class="cx-wp-edit-top d-flex align-items-center gap-2 w-100">
      <div class="cx-wp-edit-ic wp-icon flex-shrink-0">
        <i class="fa-regular fa-hospital"></i>
      </div>
      <div class="flex-grow-1 min-w-0 d-flex gap-2 align-items-center wp-box-container">
        <div class="flex-grow-1 min-w-0">
          <select class="hospital-select" id="${selectId}" required>${optionsHtml}</select>
        </div>
        <div class="flex-shrink-0">
          <input type="radio" class="btn-check primary-radio" name="${radioGroupName}" id="radio_${selectId}" value="true" ${checked} required autocomplete="off" onchange="window.updatePrimaryWorkplaceHighlight('${containerId}')">
          <label class="btn btn-wp-primary-toggle cursor-pointer" for="radio_${selectId}">
            <i class="fa-solid fa-circle-check check-icon me-1"></i>
            <span class="lbl-text-primary" data-i18n="lbl_primary">${primaryText}</span>
            <span class="lbl-text-set" data-i18n="lbl_set_primary">${setPrimaryText}</span>
          </label>
        </div>
        <div class="flex-shrink-0">
          <button type="button" class="btn-wp-delete-icon" onclick="window.removeWorkplaceRow(this); setTimeout(() => window.updatePrimaryWorkplaceHighlight('${containerId}'), 50);" title="${isEN ? 'Remove Workplace' : 'ลบสถานที่ทำงาน'}">
            <i class="fa-regular fa-trash-can"></i>
          </button>
        </div>
      </div>
    </div>
    <div class="cx-wp-edit-pos-row d-flex align-items-center gap-2">
      <span class="cx-wp-pos-ic" title="${isEN ? 'Hospital Position (Optional)' : 'ตำแหน่งใน รพ. (ไม่บังคับ)'}">
        <i class="fa-solid fa-id-badge"></i>
      </span>
      <div class="flex-grow-1 min-w-0">
        <select class="wp-position-select" id="${posSelectId}">${posOptionsHtml}</select>
      </div>
    </div>
  `;
  container.appendChild(row);

  if (typeof TomSelect !== 'undefined') {
    const ts = new TomSelect(`#${selectId}`, {
      create: false, searchField: ["text"], sortField: { field: "text", direction: "asc" },
      placeholder: selectPlaceholder, allowEmptyOption: true, dropdownParent: 'body'
    });
    if (!hospId) ts.clear(true);

    const tsPos = new TomSelect(`#${posSelectId}`, {
      create: true,
      createOnBlur: true,
      persist: false,
      searchField: ["text"],
      placeholder: posPlaceholder,
      allowEmptyOption: true,
      dropdownParent: 'body'
    });
    if (cleanPosVal) tsPos.setValue(cleanPosVal, true);
    else tsPos.clear(true);
  }

  window.renderDashedAddWorkplaceTile(containerId);
  window.updatePrimaryWorkplaceHighlight(containerId);
};

window.renderDashedAddWorkplaceTile = function(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const oldTile = container.querySelector('.dashed-add-wp-tile');
  if (oldTile) oldTile.remove();

  const radioGroupName = (containerId === 'workplaceContainerEdit') ? 'primaryWpEdit' : 'primaryWpAdd';
  const appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  const addText = appLang === 'en' ? '+ Add Workplace' : '+ เพิ่มสถานที่ปฏิบัติงาน';

  const dashedTile = document.createElement('div');
  dashedTile.className = 'dashed-add-wp-tile cx-wp-add-dashed text-center cursor-pointer mt-2';
  dashedTile.setAttribute('style', 'cursor: pointer; border-style: dashed !important;');
  dashedTile.onclick = function() {
    window.addWorkplaceRow(containerId, radioGroupName);
  };

  dashedTile.innerHTML = `
    <div class="fw-bold small py-1" style="font-size: 0.875rem;">
      <i class="fa-solid fa-circle-plus me-2"></i> ${addText}
    </div>
  `;
  container.appendChild(dashedTile);
};

window.extractWorkplaces = function(containerId) {
  const container = document.getElementById(containerId);
  const rows = container ? container.querySelectorAll('.workplace-row') : [];
  const workplaces = [];
  rows.forEach(row => {
    const hospSelect = row.querySelector('.hospital-select');
    const primaryRadio = row.querySelector('.primary-radio');
    const posSelect = row.querySelector('.wp-position-select');
    if (hospSelect && primaryRadio) {
      const rawHospVal = (hospSelect.tomselect) ? hospSelect.tomselect.getValue() : hospSelect.value;
      const hospId = Array.isArray(rawHospVal) ? String(rawHospVal[0] || '').trim() : String(rawHospVal || '').trim();
      const isPrimary = primaryRadio.checked;
      let rawPosVal = '';
      if (posSelect) {
        if (posSelect.tomselect) {
          // Commit any unblurred typed text in TomSelect input before reading value
          const typedTxt = posSelect.tomselect.control_input ? String(posSelect.tomselect.control_input.value || '').trim() : '';
          if (typedTxt && !posSelect.tomselect.getValue()) {
            posSelect.tomselect.createItem(typedTxt, true);
          }
          rawPosVal = posSelect.tomselect.getValue();
        } else {
          rawPosVal = posSelect.value;
        }
      }
      const posVal = Array.isArray(rawPosVal) ? String(rawPosVal[0] || '').trim() : String(rawPosVal || '').trim();
      if (hospId) {
        const wpObj = { hospitalId: hospId, isPrimary: isPrimary };
        if (posVal) wpObj.positionId = posVal;
        workplaces.push(wpObj);
      }
    }
  });
  return workplaces;
};

// ==========================================
// 📝 7. FORM ACTIONS (ADD, EDIT, PROFILE)
// ==========================================
window.openAddDoctorView = function() {
  if (document.getElementById('addDoctorForm')) document.getElementById('addDoctorForm').reset();
  
  const clearTs = (id) => { const el = document.getElementById(id); if (el && el.tomselect) el.tomselect.clear(); };
  if (typeof window.syncDocCustomFieldLabels === 'function') window.syncDocCustomFieldLabels();
  clearTs('docTitle');
  clearTs('docHcpType');
  clearTs('docSpecialty');
  clearTs('docType');

  const defHcpId = (typeof window.getDefaultPhysicianHcpId === 'function') ? window.getDefaultPhysicianHcpId() : '';
  const hcpAddEl = document.getElementById('docHcpType');
  if (defHcpId && hcpAddEl) {
    if (hcpAddEl.tomselect) hcpAddEl.tomselect.setValue(defHcpId, true);
    else hcpAddEl.value = defHcpId;
  }

  window.clearWorkplaceContainer('workplaceContainerAdd');
  window.addWorkplaceRow('workplaceContainerAdd', 'primaryWpAdd', '', true, '');
  window.switchDoctorView('doctorAddView');
};

window.normalizeDocWorkplacesList = function(docOrData) {
  if (!docOrData) return [];
  let rawArr = [];
  try {
    const wpRaw = docOrData.Workplaces_JSON || docOrData.workplacesJson;
    if (wpRaw) {
      const parsed = (typeof wpRaw === 'string') ? JSON.parse(wpRaw) : wpRaw;
      if (Array.isArray(parsed)) rawArr = parsed;
    }
  } catch (e) {}

  const out = [];
  const seen = new Set();
  rawArr.forEach(w => {
    if (!w) return;
    const hid = String(w.hospitalId || w.Hospital_ID || '').trim();
    const hidKey = hid.toLowerCase();
    if (!hidKey || seen.has(hidKey)) return;
    seen.add(hidKey);
    const rawPos = String(w.positionId || w.position || '').trim();
    const posTxtRaw = rawPos ? (window.getHospitalPositionText(rawPos) || rawPos) : '';
    const posTxt = (posTxtRaw && posTxtRaw !== '-') ? posTxtRaw : '';
    out.push({
      hospitalId: hid,
      hidKey: hidKey,
      isPrimary: !!w.isPrimary,
      rawPos: rawPos,
      posTxt: posTxt
    });
  });

  if (out.length === 0) {
    const fbHosp = String(docOrData.Hospital_ID || docOrData.hospitalId || '').trim();
    if (fbHosp) {
      out.push({
        hospitalId: fbHosp,
        hidKey: fbHosp.toLowerCase(),
        isPrimary: true,
        rawPos: '',
        posTxt: ''
      });
    }
  }
  out.sort((a, b) => (b.isPrimary === true) - (a.isPrimary === true));
  return out;
};

window.computeDoctorDcrDiffs = function(docObj, requestedDataJson) {
  const rawLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  const isEN = String(rawLang).toLowerCase().includes('en');
  const data = (typeof requestedDataJson === 'string') ? JSON.parse(requestedDataJson) : (requestedDataJson || {});
  const d = docObj || null;
  const diffs = [];

  const cleanDash = (s) => {
    const v = String(s == null ? '' : s).trim();
    return (v === '-' || v === '—' || v === 'null' || v === 'undefined') ? '' : v;
  };
  const isYes = (v) => v === true || /^(yes|true|1|y)$/i.test(String(v || '').trim());
  const allHosps = (window.DocManagerCache && window.DocManagerCache.hospitals) || window.globalHospitals || [];
  const resolveHospName = (hid) => {
    if (!hid) return '-';
    const ho = allHosps.find(h => String(h.Hospital_ID).toLowerCase() === String(hid).toLowerCase());
    return ho ? window.getHospitalNameByLang(ho) : String(hid);
  };

  // Fallback when viewing an 'Add Doctor' DCR with no existing base record
  if (!d || (!d.Doc_ID && !d.id)) {
    if (data.Doc_Name) diffs.push({ kind: 'add', label: isEN ? 'Name (EN)' : 'ชื่อ (EN)', newVal: data.Doc_Name, fieldId: 'editDocNameEn' });
    if (data.Doc_Name_TH) diffs.push({ kind: 'add', label: isEN ? 'Name (TH)' : 'ชื่อ (TH)', newVal: data.Doc_Name_TH, fieldId: 'editDocNameTh' });
    if (data.HCP_Type_ID) diffs.push({ kind: 'add', label: isEN ? 'HCP Type' : 'ประเภทบุคลากร', newVal: window.getHcpTypeText(data.HCP_Type_ID), fieldId: 'editDocHcpType' });
    if (data.Specialty_ID) diffs.push({ kind: 'add', label: isEN ? 'Specialty' : 'ความเชี่ยวชาญ', newVal: window.getSpecialtyText(data.Specialty_ID), fieldId: 'editDocSpecialty' });
    return { diffs: diffs, oldWps: [], reqWps: window.normalizeDocWorkplacesList(data) };
  }

  // 1. Title
  if ('Title_ID' in data) {
    const oldTitle = cleanDash(window.getTitleText(d.Title_ID || d.title_id || d.Title, ''));
    const newTitle = cleanDash(window.getTitleText(data.Title_ID, ''));
    if (oldTitle !== newTitle) {
      diffs.push({ kind: 'change', label: isEN ? 'Title' : 'คำนำหน้า', oldVal: oldTitle, newVal: newTitle || '—', fieldId: 'editDocTitle' });
    }
  }

  // 2. HCP Type (normalize missing old HCP_Type_ID to default Physician so unchanged records never false-trigger)
  if ('HCP_Type_ID' in data) {
    const defPhyLbl = isEN ? 'Physician' : 'แพทย์';
    const oldHcpId = d.HCP_Type_ID || d.HCP_Type || window.getDefaultPhysicianHcpId();
    const oldHcp = cleanDash(window.getHcpTypeText(oldHcpId, defPhyLbl)) || defPhyLbl;
    const newHcp = data.HCP_Type_ID ? (cleanDash(window.getHcpTypeText(data.HCP_Type_ID, '')) || defPhyLbl) : oldHcp;
    if (oldHcp.toLowerCase() !== newHcp.toLowerCase()) {
      diffs.push({ kind: 'change', label: isEN ? 'HCP Type' : 'ประเภทบุคลากร', oldVal: oldHcp, newVal: newHcp, fieldId: 'editDocHcpType' });
    }
  }

  // 3. Name (EN) & Name (TH)
  if ('Doc_Name' in data) {
    const oldEn = cleanDash(d.Doc_Name || d.nameEn);
    const newEn = cleanDash(data.Doc_Name);
    if (oldEn !== newEn) {
      diffs.push({ kind: 'change', label: isEN ? 'Name (EN)' : 'ชื่อ (EN)', oldVal: oldEn, newVal: newEn || '—', fieldId: 'editDocNameEn' });
    }
  }
  if ('Doc_Name_TH' in data) {
    const oldTh = cleanDash(d.Doc_Name_TH);
    const newTh = cleanDash(data.Doc_Name_TH);
    if (oldTh !== newTh) {
      diffs.push({ kind: 'change', label: isEN ? 'Name (TH)' : 'ชื่อ (TH)', oldVal: oldTh, newVal: newTh || '—', fieldId: 'editDocNameTh' });
    }
  }

  // 4. Specialty & Role / Influence
  if ('Specialty_ID' in data) {
    const oldSp = cleanDash(window.getSpecialtyText(d.Specialty_ID || d.Specialty, ''));
    const newSp = cleanDash(window.getSpecialtyText(data.Specialty_ID, ''));
    if (oldSp !== newSp) {
      diffs.push({ kind: 'change', label: isEN ? 'Specialty' : 'ความเชี่ยวชาญ', oldVal: oldSp, newVal: newSp || '—', fieldId: 'editDocSpecialty' });
    }
  }
  if ('DoctorType_ID' in data) {
    const oldRole = cleanDash(window.getDoctorTypeText(d.DoctorType_ID || d.Type, ''));
    const newRole = cleanDash(window.getDoctorTypeText(data.DoctorType_ID, ''));
    if (oldRole !== newRole) {
      diffs.push({ kind: 'change', label: isEN ? 'Role / Influence' : 'บทบาท / อิทธิพล', oldVal: oldRole, newVal: newRole || '—', fieldId: 'editDocType' });
    }
  }

  // 5. Email, Mobile, Privacy Policy, Terms of Service, Status
  if ('Email' in data) {
    const oldEm = cleanDash(d.Email || d.email);
    const newEm = cleanDash(data.Email);
    if (oldEm !== newEm) {
      diffs.push({ kind: 'change', label: isEN ? 'Email' : 'อีเมล', oldVal: oldEm, newVal: newEm || '—', fieldId: 'editDocEmail' });
    }
  }
  if ('Mobile' in data) {
    const oldMb = cleanDash(d.Mobile || d.mobile);
    const newMb = cleanDash(data.Mobile);
    if (oldMb !== newMb) {
      diffs.push({ kind: 'change', label: isEN ? 'Mobile' : 'เบอร์มือถือ', oldVal: oldMb, newVal: newMb || '—', fieldId: 'editDocMobile' });
    }
  }
  if ('Privacy_Policy' in data) {
    const oldPv = isYes(d.Privacy_Policy);
    const newPv = isYes(data.Privacy_Policy);
    if (oldPv !== newPv) {
      diffs.push({
        kind: 'change',
        label: 'Privacy Policy',
        oldVal: oldPv ? (isEN ? 'Yes' : 'ยินยอม') : (isEN ? 'No' : 'ยังไม่ยินยอม'),
        newVal: newPv ? (isEN ? 'Yes' : 'ยินยอม') : (isEN ? 'No' : 'ยังไม่ยินยอม'),
        fieldId: 'editDocPrivacyToggle'
      });
    }
  }
  if ('Terms_of_Service' in data) {
    const oldTs = isYes(d.Terms_of_Service);
    const newTs = isYes(data.Terms_of_Service);
    if (oldTs !== newTs) {
      diffs.push({
        kind: 'change',
        label: 'Terms of Service',
        oldVal: oldTs ? (isEN ? 'Yes' : 'ยินยอม') : (isEN ? 'No' : 'ยังไม่ยินยอม'),
        newVal: newTs ? (isEN ? 'Yes' : 'ยินยอม') : (isEN ? 'No' : 'ยังไม่ยินยอม'),
        fieldId: 'editDocTosToggle'
      });
    }
  }
  if ('Status' in data && data.Status) {
    const oldSt = String(d.Status || d.status || 'Active').trim();
    const newSt = String(data.Status).trim();
    if (oldSt !== newSt) {
      diffs.push({
        kind: 'change',
        label: isEN ? 'Status' : 'สถานะ',
        oldVal: oldSt === 'Active' ? (isEN ? 'Active' : 'ใช้งาน') : (isEN ? 'Inactive' : 'ไม่ใช้งาน'),
        newVal: newSt === 'Active' ? (isEN ? 'Active' : 'ใช้งาน') : (isEN ? 'Inactive' : 'ไม่ใช้งาน'),
        fieldId: 'editDocStatusToggle'
      });
    }
  }

  // 6. Workplaces_JSON (Added/Removed Hospitals, Primary Switch, and Per-Hospital Position!)
  const oldWps = window.normalizeDocWorkplacesList(d);
  const reqWps = ('Workplaces_JSON' in data || 'Hospital_ID' in data)
    ? window.normalizeDocWorkplacesList(data)
    : oldWps;

  const oldMap = {};
  oldWps.forEach(w => { oldMap[w.hidKey] = w; });
  const reqMap = {};
  reqWps.forEach(w => { reqMap[w.hidKey] = w; });

  // 6a. Added hospitals
  reqWps.forEach(nw => {
    if (!oldMap[nw.hidKey]) {
      const hName = resolveHospName(nw.hospitalId);
      const suffix = (nw.posTxt ? ` · ${nw.posTxt}` : '') + (nw.isPrimary ? (isEN ? ' (Primary)' : ' (หลัก)') : '');
      diffs.push({
        kind: 'add',
        label: isEN ? '+ Workplace' : '+ เพิ่ม รพ.',
        newVal: hName + suffix,
        hospKey: nw.hidKey
      });
    }
  });

  // 6b. Removed hospitals
  oldWps.forEach(ow => {
    if (!reqMap[ow.hidKey]) {
      diffs.push({
        kind: 'remove',
        label: isEN ? '− Workplace' : '− ลบ รพ.',
        oldVal: resolveHospName(ow.hospitalId),
        hospKey: ow.hidKey
      });
    }
  });

  // 6c. Per-Hospital Position changes on existing hospitals
  reqWps.forEach(nw => {
    const ow = oldMap[nw.hidKey];
    if (!ow) return;
    if (ow.posTxt !== nw.posTxt) {
      const hName = resolveHospName(nw.hospitalId);
      const shortHosp = reqWps.length === 1 && oldWps.length === 1
        ? hName
        : (hName.length > 28 ? hName.slice(0, 26) + '…' : hName);
      diffs.push({
        kind: 'change',
        label: `${isEN ? 'Position' : 'ตำแหน่ง'} (${shortHosp})`,
        oldVal: ow.posTxt,
        newVal: nw.posTxt || '—',
        hospKey: nw.hidKey
      });
    }
  });

  // 6d. Primary Hospital switch (when both old & new primary existed before)
  const oldPrim = oldWps.find(w => w.isPrimary);
  const newPrim = reqWps.find(w => w.isPrimary);
  if (oldPrim && newPrim && oldPrim.hidKey !== newPrim.hidKey && oldMap[newPrim.hidKey]) {
    diffs.push({
      kind: 'change',
      label: isEN ? 'Primary Workplace' : 'รพ. หลัก',
      oldVal: resolveHospName(oldPrim.hospitalId),
      newVal: resolveHospName(newPrim.hospitalId),
      hospKey: newPrim.hidKey
    });
  }

  return { diffs: diffs, oldWps: oldWps, reqWps: reqWps };
};

window.renderProfileWorkplaces = function(docObj, pendingReqData) {
  const container = document.getElementById('viewWorkplaceContainer');
  if (!container || !docObj) return;

  const rawLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  const isEN = String(rawLang).toLowerCase().includes('en');
  const primaryBadgeText = isEN ? 'Primary' : 'หลัก';
  const secondaryBadgeText = isEN ? 'Secondary' : 'รอง';
  const pendingLbl = isEN ? 'Pending' : 'รออนุมัติ';
  const allHosps = (window.DocManagerCache && window.DocManagerCache.hospitals) || window.globalHospitals || [];
  const resolveHospName = (hid) => {
    const ho = allHosps.find(h => String(h.Hospital_ID).toLowerCase() === String(hid).toLowerCase());
    return window.getHospitalNameByLang(ho);
  };
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const curWps = window.normalizeDocWorkplacesList(docObj);
  let reqWps = null;
  if (pendingReqData) {
    try {
      const parsedReq = (typeof pendingReqData === 'string') ? JSON.parse(pendingReqData) : pendingReqData;
      if (parsedReq && ('Workplaces_JSON' in parsedReq || 'Hospital_ID' in parsedReq)) {
        reqWps = window.normalizeDocWorkplacesList(parsedReq);
      }
    } catch (e) {}
  }

  const reqMap = {};
  if (reqWps) reqWps.forEach(w => { reqMap[w.hidKey] = w; });
  const curMap = {};
  curWps.forEach(w => { curMap[w.hidKey] = w; });

  let wpHTML = '';
  curWps.forEach(cw => {
    const hospName = resolveHospName(cw.hospitalId);
    const rw = reqWps ? reqMap[cw.hidKey] : cw;
    const isPendingRemove = !!(reqWps && !rw);

    let stateCls = cw.isPrimary ? 'is-primary' : 'is-secondary';
    if (isPendingRemove) stateCls += ' is-pending-remove';

    let rightBadge = cw.isPrimary
      ? `<span class="cx-wp-primary-pill"><i class="fa-solid fa-circle-check"></i><span>${primaryBadgeText}</span></span>`
      : `<span class="cx-wp-secondary-pill">${secondaryBadgeText}</span>`;

    if (isPendingRemove) {
      rightBadge = `<span class="cx-wp-pend-pill is-remove"><i class="fa-solid fa-hourglass-half"></i><span>${isEN ? 'Pending Removal' : 'รอลบ'}</span></span>`;
    } else if (rw && rw.isPrimary !== cw.isPrimary && rw.isPrimary) {
      rightBadge = `<span class="cx-wp-pend-pill is-amber"><i class="fa-solid fa-hourglass-half"></i><span>${isEN ? 'Pending Primary' : 'รอตั้งเป็นหลัก'}</span></span>`;
    }

    let posLineHtml = '';
    if (reqWps && rw && rw.posTxt !== cw.posTxt) {
      if (rw.posTxt && !cw.posTxt) {
        posLineHtml = `<div class="cx-wp-view-pos is-pending"><i class="fa-solid fa-hourglass-half"></i><span>${esc(rw.posTxt)}</span><em class="cx-wp-pend-tag">${pendingLbl}</em></div>`;
      } else if (rw.posTxt && cw.posTxt) {
        posLineHtml = `<div class="cx-wp-view-pos is-pending"><i class="fa-solid fa-hourglass-half"></i><span>${esc(cw.posTxt)} → ${esc(rw.posTxt)}</span><em class="cx-wp-pend-tag">${pendingLbl}</em></div>`;
      } else if (!rw.posTxt && cw.posTxt) {
        posLineHtml = `<div class="cx-wp-view-pos is-pending-del"><i class="fa-solid fa-hourglass-half"></i><span>${esc(cw.posTxt)}</span><em class="cx-wp-pend-tag">${isEN ? 'Pending Clear' : 'รอลบตำแหน่ง'}</em></div>`;
      }
    } else if (cw.posTxt) {
      posLineHtml = `<div class="cx-wp-view-pos"><i class="fa-solid fa-id-badge"></i><span>${esc(cw.posTxt)}</span></div>`;
    }

    wpHTML += `
    <div class="cx-wp-view-card ${stateCls}">
      <div class="cx-wp-view-ic"><i class="fa-regular fa-hospital"></i></div>
      <div class="cx-wp-view-body min-w-0 flex-grow-1">
        <div class="cx-wp-view-name text-truncate" title="${esc(hospName)}">${esc(hospName)}</div>
        ${posLineHtml}
      </div>
      ${rightBadge}
    </div>`;
  });

  // Also preview any newly added workplace in the Pending DCR
  if (reqWps) {
    reqWps.forEach(rw => {
      if (curMap[rw.hidKey]) return;
      const hospName = resolveHospName(rw.hospitalId);
      const posLineHtml = rw.posTxt
        ? `<div class="cx-wp-view-pos is-pending"><i class="fa-solid fa-id-badge"></i><span>${esc(rw.posTxt)}</span></div>`
        : '';
      const addLbl = rw.isPrimary
        ? (isEN ? 'Pending Add (Primary)' : 'รอเพิ่ม (หลัก)')
        : (isEN ? 'Pending Add' : 'รอเพิ่ม');
      wpHTML += `
      <div class="cx-wp-view-card is-pending-add">
        <div class="cx-wp-view-ic"><i class="fa-regular fa-hospital"></i></div>
        <div class="cx-wp-view-body min-w-0 flex-grow-1">
          <div class="cx-wp-view-name text-truncate" title="${esc(hospName)}">${esc(hospName)}</div>
          ${posLineHtml}
        </div>
        <span class="cx-wp-pend-pill is-amber"><i class="fa-solid fa-hourglass-half"></i><span>${addLbl}</span></span>
      </div>`;
    });
  }

  container.innerHTML = wpHTML;
};

window.overlayPendingDcrToEditForm = function(docObj, requestedDataJson) {
  const editView = document.getElementById('doctorEditView');
  if (!editView || !requestedDataJson) return;
  try {
    const data = (typeof requestedDataJson === 'string') ? JSON.parse(requestedDataJson) : requestedDataJson;
    if (!data || typeof data !== 'object') return;

    const setVal = (id, v) => { const el = document.getElementById(id); if (el && v !== undefined) el.value = v || ''; };
    const setTs = (id, v) => {
      const el = document.getElementById(id);
      if (!el || v === undefined) return;
      if (el.tomselect) {
        if (v) el.tomselect.setValue(v, true);
        else el.tomselect.clear(true);
      } else {
        el.value = v || '';
      }
    };
    const isYes = (v) => v === true || /^(yes|true|1|y)$/i.test(String(v || '').trim());

    if ('Doc_Name' in data) setVal('editDocNameEn', data.Doc_Name);
    if ('Doc_Name_TH' in data) setVal('editDocNameTh', data.Doc_Name_TH);
    if ('Email' in data) setVal('editDocEmail', data.Email);
    if ('Mobile' in data) setVal('editDocMobile', data.Mobile);
    if ('Title_ID' in data) setTs('editDocTitle', data.Title_ID);
    if ('HCP_Type_ID' in data && data.HCP_Type_ID) setTs('editDocHcpType', data.HCP_Type_ID);
    if ('Specialty_ID' in data) setTs('editDocSpecialty', data.Specialty_ID);
    if ('DoctorType_ID' in data) setTs('editDocType', data.DoctorType_ID);

    if ('Privacy_Policy' in data) {
      const pvT = document.getElementById('editDocPrivacyToggle');
      if (pvT) { pvT.checked = isYes(data.Privacy_Policy); window.updateConsentHiddenInput('editDocPrivacy', pvT.checked); }
    }
    if ('Terms_of_Service' in data) {
      const tsT = document.getElementById('editDocTosToggle');
      if (tsT) { tsT.checked = isYes(data.Terms_of_Service); window.updateConsentHiddenInput('editDocTos', tsT.checked); }
    }
    if ('Status' in data && data.Status && typeof window.toggleDoctorStatusText === 'function') {
      window.toggleDoctorStatusText(data.Status);
    }

    if ('Workplaces_JSON' in data && data.Workplaces_JSON) {
      const reqWps = window.normalizeDocWorkplacesList(data);
      if (reqWps.length > 0 && typeof window.clearWorkplaceContainer === 'function') {
        window.clearWorkplaceContainer('workplaceContainerEdit');
        reqWps.forEach(wp => {
          window.addWorkplaceRow('workplaceContainerEdit', 'primaryWpEdit', wp.hospitalId, wp.isPrimary, wp.rawPos || '');
        });
      }
    }
  } catch (e) {}
};

window.checkPendingDCR = async function(docId) {
  try {
    const sb = window.supabaseClient || window.supabase;
    const { data, error } = await sb.from('DCR')
      .select('DCR_ID, Action, Requested_Data, Status, Whoupdated, Whenupdated')
      .eq('Ref_ID', docId)
      .eq('Status', 'Pending')
      .order('Whenupdated', { ascending: false });

    if (error) throw error;

    const badgeContainerEdit = document.getElementById('editDcrStatusBadge');
    const badgeContainerProfile = document.getElementById('profileDcrStatusBadge');
    const summaryCardEdit = document.getElementById('pendingDcrSummaryCard');
    const summaryCardProfile = document.getElementById('profilePendingDcrSummaryCard');
    const submitBtn = document.getElementById('updateDoctorBtn');
    const curDoc = (window.globalDoctors || []).find(x => String(x.Doc_ID || x.id) === String(docId)) || null;

    if (data && data.length > 0) {
      const dcr = data[0];
      const rawLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
      const isEN = String(rawLang).toLowerCase().includes('en');

      const badgeText = isEN ? 'Pending Approval' : 'รอการอนุมัติ';
      const badgeHtml = `<span class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle rounded-pill px-3 py-1 small fw-bold"><i class="fa-solid fa-hourglass-half me-1"></i>${badgeText}</span>`;

      if (badgeContainerEdit) badgeContainerEdit.innerHTML = badgeHtml;
      if (badgeContainerProfile) badgeContainerProfile.innerHTML = badgeHtml;

      const populateDcrSummaryFields = (reqEl, dateEl) => {
        if (reqEl) {
          const rawWho = dcr.Whoupdated || '';
          let showName = rawWho;
          if (rawWho) {
            const userList = (window.DocManagerCache && window.DocManagerCache.users) || window.globalUsers || [];
            const searchKey = String(rawWho).toLowerCase().trim();
            const uObj = userList.find(u =>
              String(u.Email || u.email || '').toLowerCase().trim() === searchKey ||
              String(u.Rep_ID || u.User_ID || u.id || '').toLowerCase().trim() === searchKey
            );
            if (uObj) showName = uObj.Rep_Name || uObj.Name || uObj.name || rawWho;
          }
          reqEl.textContent = showName || '-';
        }
        if (dateEl) {
          if (dcr.Whenupdated) {
            const dt = new Date(dcr.Whenupdated);
            const formattedDate = dt.toLocaleDateString(isEN ? 'en-GB' : 'th-TH', { day: '2-digit', month: '2-digit', year: 'numeric' });
            const formattedTime = dt.toLocaleTimeString(isEN ? 'en-US' : 'th-TH', { hour: '2-digit', minute: '2-digit', hour12: false });
            dateEl.textContent = `${formattedDate}, ${formattedTime}`;
          } else {
            dateEl.textContent = '-';
          }
        }
      };

      // Overlay pending requested values into Edit form (if editing this doc) BEFORE locking read-only
      const editDocIdEl = document.getElementById('editDocId');
      if (editDocIdEl && String(editDocIdEl.value) === String(docId)) {
        window.overlayPendingDcrToEditForm(curDoc, dcr.Requested_Data);
      }

      // Overlay pending Position / Workplace preview onto Profile Workplace card (if viewing this doc)
      if (curDoc && String(window.currentTargetDocId) === String(docId) && typeof window.renderProfileWorkplaces === 'function') {
        window.renderProfileWorkplaces(curDoc, dcr.Requested_Data);
      }

      const editHintBox = document.getElementById('editDcrInfoHint');
      if (editHintBox) editHintBox.classList.add('d-none');
      if (summaryCardEdit) {
        summaryCardEdit.classList.remove('d-none');
        populateDcrSummaryFields(document.getElementById('pendingDcrRequester'), document.getElementById('pendingDcrDate'));
        if (typeof window.renderPendingDcrChanges === 'function') window.renderPendingDcrChanges(dcr.Requested_Data, 'pendingDcrChangesList', false, curDoc);
      }

      if (summaryCardProfile) {
        summaryCardProfile.classList.remove('d-none');
        populateDcrSummaryFields(document.getElementById('profilePendingDcrRequester'), document.getElementById('profilePendingDcrDate'));
        if (typeof window.renderPendingDcrChanges === 'function') window.renderPendingDcrChanges(dcr.Requested_Data, 'profilePendingDcrChangesList', true, curDoc);
      }

      if (typeof window.setDoctorFormReadOnly === 'function') window.setDoctorFormReadOnly(true);

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.className = 'btn cx-doc-btn-save is-locked';
        submitBtn.innerHTML = `<i class="fa-solid fa-lock me-2"></i><span data-i18n="btn_form_locked">${isEN ? ' Form Locked' : ' ฟอร์มถูกล็อก'}</span>`;
      }
    } else {
      if (badgeContainerEdit) badgeContainerEdit.innerHTML = '';
      if (badgeContainerProfile) badgeContainerProfile.innerHTML = '';
      if (summaryCardEdit) summaryCardEdit.classList.add('d-none');
      const editHintBox2 = document.getElementById('editDcrInfoHint');
      if (editHintBox2) editHintBox2.classList.remove('d-none');
      if (summaryCardProfile) summaryCardProfile.classList.add('d-none');

      if (curDoc && String(window.currentTargetDocId) === String(docId) && typeof window.renderProfileWorkplaces === 'function') {
        window.renderProfileWorkplaces(curDoc, null);
      }

      if (typeof window.setDoctorFormReadOnly === 'function') window.setDoctorFormReadOnly(false);

      if (submitBtn) {
        const rawLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
        const isEN = String(rawLang).toLowerCase().includes('en');
        submitBtn.disabled = false;
        submitBtn.className = 'btn cx-doc-btn-save';
        submitBtn.innerHTML = `<i class="fa-solid fa-paper-plane me-2"></i><span data-i18n="btn_submit_dcr">${isEN ? 'Submit DCR' : 'ส่ง DCR ขอแก้ไข'}</span>`;
      }
    }
  } catch (err) {
    console.error("Error check DCR:", err);
  }
};

window.renderPendingDcrChanges = function(requestedDataJson, targetContainerId = 'pendingDcrChangesList', isProfileMode = false, docOverride = null) {
  const container = document.getElementById(targetContainerId);
  if (!container) return;

  if (!isProfileMode) {
    const form = document.getElementById('editDoctorForm');
    if (form) {
      form.querySelectorAll('.dcr-field-highlight').forEach(el => el.classList.remove('dcr-field-highlight', 'border-warning', 'bg-warning-subtle'));
    }
  }

  const rawLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  const isEN = String(rawLang).toLowerCase().includes('en');

  if (!requestedDataJson) {
    container.innerHTML = `<div class="text-muted italic tiny">${isEN ? '- No details -' : '- ไม่มีรายละเอียด -'}</div>`;
    return;
  }

  try {
    const curDoc = docOverride || (window.globalDoctors || []).find(x => String(x.Doc_ID || x.id) === String(window.currentTargetDocId)) || null;
    const { diffs } = window.computeDoctorDcrDiffs(curDoc, requestedDataJson);
    const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

    const highlightField = (elementId) => {
      if (!isProfileMode && elementId) {
        const el = document.getElementById(elementId);
        if (el) {
          el.classList.add('dcr-field-highlight', 'border-warning');
          if (el.tomselect && el.tomselect.control) {
            el.tomselect.control.classList.add('dcr-field-highlight', 'border-warning');
          }
        }
      }
    };

    if (diffs.length === 0) {
      container.innerHTML = `<div class="cx-dcr-no-diff">${isEN ? 'No field differences from current approved profile' : 'ไม่มีรายการข้อมูลที่แตกต่างจากข้อมูลปัจจุบันที่อนุมัติแล้ว'}</div>`;
      return;
    }

    let html = '<div class="d-flex flex-wrap gap-1">';
    diffs.forEach(df => {
      if (df.fieldId) highlightField(df.fieldId);
      if (df.kind === 'add') {
        html += `<span class="cx-dcr-diff-chip is-add"><strong>${esc(df.label)}:</strong> <span class="cx-dcr-new">${esc(df.newVal)}</span></span>`;
      } else if (df.kind === 'remove') {
        html += `<span class="cx-dcr-diff-chip is-remove"><strong>${esc(df.label)}:</strong> <span class="cx-dcr-old">${esc(df.oldVal)}</span></span>`;
      } else if (!df.oldVal) {
        html += `<span class="cx-dcr-diff-chip is-add"><strong>${esc(df.label)}:</strong> <span class="cx-dcr-new">+ ${esc(df.newVal)}</span></span>`;
      } else {
        html += `<span class="cx-dcr-diff-chip"><strong>${esc(df.label)}:</strong> <span class="cx-dcr-old">${esc(df.oldVal)}</span><i class="fa-solid fa-arrow-right cx-dcr-arr"></i><span class="cx-dcr-new">${esc(df.newVal)}</span></span>`;
      }
    });
    html += '</div>';

    container.innerHTML = html;
  } catch (err) {
    container.innerHTML = '<div class="text-muted tiny">- Error parsing details -</div>';
  }
};

 window.setDoctorFormReadOnly = function(isReadOnly) {
  const form = document.getElementById('editDoctorForm');
  if (!form) return;

  const inputs = form.querySelectorAll('input:not([type="checkbox"]), select, textarea');
  inputs.forEach(el => {
    if (el.id !== 'editDocId') {
      el.disabled = isReadOnly;
    }
  });

  const allCheckboxes = form.querySelectorAll('input[type="checkbox"]');
  allCheckboxes.forEach(sw => {
    sw.disabled = isReadOnly; 

    const parentSwitch = sw.closest('.switch, .form-switch');
    if (parentSwitch) {
      if (isReadOnly) {
        parentSwitch.style.pointerEvents = 'none';
        parentSwitch.style.opacity = '0.6';
      } else {
        parentSwitch.style.pointerEvents = 'auto';
        parentSwitch.style.opacity = '1';
      }
    }
  });

  ['editDocTitle', 'editDocHcpType', 'editDocSpecialty', 'editDocType'].forEach(id => {
    const el = document.getElementById(id);
    if (el && el.tomselect) {
      if (isReadOnly) el.tomselect.disable();
      else el.tomselect.enable();
    }
  });

  const container = document.getElementById('workplaceContainerEdit');
  if (container) {
    const deleteBtns = container.querySelectorAll('.btn-wp-delete-icon');
    deleteBtns.forEach(btn => {
      btn.style.pointerEvents = isReadOnly ? 'none' : 'auto';
      btn.style.opacity = isReadOnly ? '0.3' : '1';
    });

    const addTile = container.querySelector('.dashed-add-wp-tile');
    if (addTile) {
      addTile.style.pointerEvents = isReadOnly ? 'none' : 'auto';
      addTile.style.opacity = isReadOnly ? '0.4' : '1';
    }

    const hospSelects = container.querySelectorAll('.hospital-select, .wp-position-select');
    hospSelects.forEach(s => {
      if (s.tomselect) {
        if (isReadOnly) s.tomselect.disable();
        else s.tomselect.enable();
      }
    });
  }
};

window.toggleDoctorStatusText = function(elementOrValue) {
  const lbl = document.getElementById('lblDocStatusToggle');
  const hiddenInput = document.getElementById('editDocStatus');
  const toggleEl = document.getElementById('editDocStatusToggle');

  let isChecked = false;

  if (elementOrValue && typeof elementOrValue === 'object' && 'checked' in elementOrValue) {
    isChecked = elementOrValue.checked;
  } else {
    isChecked = (elementOrValue === 'Active' || elementOrValue === true || elementOrValue === 'ใช้งาน');
    if (toggleEl) toggleEl.checked = isChecked;
  }

  const appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';

  if (isChecked) {
    if (lbl) {
      lbl.textContent = (appLang === 'en') ? 'Active' : 'ใช้งาน';
      lbl.className = 'form-check-label fw-bold text-success ms-1 cursor-pointer';
    }
    if (hiddenInput) hiddenInput.value = 'Active';
  } else {
    if (lbl) {
      lbl.textContent = (appLang === 'en') ? 'Inactive' : 'ไม่ใช้งาน';
      lbl.className = 'form-check-label fw-bold text-danger ms-1 cursor-pointer';
    }
    if (hiddenInput) hiddenInput.value = 'Inactive';
  }
};

window.updateConsentHiddenInput = function(inputId, isChecked) {
  const hiddenInput = document.getElementById(inputId);
  if (hiddenInput) {
    hiddenInput.value = isChecked ? 'Yes' : 'No';
  }
};

 const originalOpenEditDoctorView = window.openEditDoctorView;
window.openEditDoctorView = async function(id) {
  window.currentTargetDocId = id; 
  const d = (window.globalDoctors || []).find(x => x.Doc_ID === id || x.id === id); 
  if(!d) return;

  const editDocIdEl = document.getElementById('editDocId');
  if (editDocIdEl) editDocIdEl.value = id;

  const appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  
  const setVal = (elementId, val) => {
    const el = document.getElementById(elementId);
    if (el) el.value = val || '';
  };
  setVal('editDocNameEn', d.Doc_Name || d.nameEn);
  setVal('editDocNameTh', d.Doc_Name_TH);
  setVal('editDocEmail', d.Email || d.email);
  setVal('editDocMobile', d.Mobile || d.mobile);

  if (typeof window.syncDocCustomFieldLabels === 'function') window.syncDocCustomFieldLabels();
  const setTs = (elementId, val) => {
    const el = document.getElementById(elementId);
    if (!el) return;
    if (el.tomselect) {
      if (val) el.tomselect.setValue(val, true);
      else el.tomselect.clear(true);
    } else {
      el.value = val || '';
    }
  };
  setTs('editDocTitle', d.Title_ID || d.Title);
  setTs('editDocHcpType', d.HCP_Type_ID || d.HCP_Type || window.getDefaultPhysicianHcpId());
  setTs('editDocSpecialty', d.Specialty_ID || d.Specialty);
  setTs('editDocType', d.DoctorType_ID || d.Type);

  const setToggle = (toggleId, inputId, isYes) => {
    const toggle = document.getElementById(toggleId);
    if (toggle) {
      toggle.checked = isYes;
      if (typeof window.updateConsentHiddenInput === 'function') {
        window.updateConsentHiddenInput(inputId, isYes);
      }
    }
  };
  setToggle('editDocPrivacyToggle', 'editDocPrivacy', (d.Privacy_Policy === 'Yes'));
  setToggle('editDocTosToggle', 'editDocTos', (d.Terms_of_Service === 'Yes'));

  if (typeof window.toggleDoctorStatusText === 'function') {
    window.toggleDoctorStatusText(d.Status || d.status || 'Active');
  }

  if (typeof window.clearWorkplaceContainer === 'function') {
    window.clearWorkplaceContainer('workplaceContainerEdit');
  }
  
  let parsedWp = [];
  try { 
    if (d.Workplaces_JSON || d.workplacesJson) {
      parsedWp = JSON.parse(d.Workplaces_JSON || d.workplacesJson); 
    }
  } catch(e) {}

  parsedWp.sort((a, b) => (b.isPrimary === true) - (a.isPrimary === true));

  if (parsedWp.length > 0) {
    parsedWp.forEach(wp => {
      if (typeof window.addWorkplaceRow === 'function') {
        window.addWorkplaceRow('workplaceContainerEdit', 'primaryWpEdit', wp.hospitalId, wp.isPrimary, wp.positionId || wp.position || '');
      }
    });
  } else {
    if (typeof window.addWorkplaceRow === 'function') {
      const fallbackHospId = d.Hospital_ID || d.hospitalId || '';
      window.addWorkplaceRow('workplaceContainerEdit', 'primaryWpEdit', fallbackHospId, true, '');
    }
  }

  if (typeof window.checkPendingDCR === 'function') {
    window.checkPendingDCR(id);
  }
  if (typeof window.switchDoctorView === 'function') {
    window.switchDoctorView('doctorEditView');
  }
};

  window.openViewDoctorProfile = async function(id, targetTab = 'tab-doc-info') {
  window.currentTargetDocId = id; 
  const d = (window.globalDoctors || []).find(x => x.Doc_ID === id || x.id === id); 
  if(!d) return;

  // 🌟 FIX: เช็คภาษาให้รัดกุมขึ้น
  const rawLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  const isEN = String(rawLang).toLowerCase().includes('en');
  const primaryBadgeText = isEN ? 'Primary' : 'หลัก';

  if (typeof window.syncDocCustomFieldLabels === 'function') window.syncDocCustomFieldLabels();
  const titleText = window.getTitleText(d.Title_ID || d.title_id || d.Title);
  const hcpTypeText = window.getHcpTypeText(d.HCP_Type_ID || d.HCP_Type, isEN ? 'Physician' : 'แพทย์');
  const specText = window.getSpecialtyText(d.Specialty_ID || d.Specialty);
  const typeText = window.getDoctorTypeText(d.DoctorType_ID || d.Type);

  const fullDocHeading = `${titleText !== '-' ? titleText : ''} ${d.Doc_Name || d.nameEn || ''} ${d.Doc_Name_TH ? `(${d.Doc_Name_TH})` : ''}`.replace(/\s+/g, ' ').trim();
  const titleTxtEl = document.getElementById('viewDocTitleNameTxt');
  const titleEl = document.getElementById('viewDocTitleName');
  if (titleTxtEl) {
    titleTxtEl.textContent = fullDocHeading;
  } else if (titleEl) {
    titleEl.innerHTML = `<span class="cx-doc-title-tile"><i class="fa-solid fa-user-doctor"></i></span><span id="viewDocTitleNameTxt"></span>`;
    const inner = document.getElementById('viewDocTitleNameTxt');
    if (inner) inner.textContent = fullDocHeading;
  }

  const isStatusActive = ((d.Status || d.status || 'Active') === 'Active');
  const statusBadgeEl = document.getElementById('profileDocStatusBadge');
  if (statusBadgeEl) {
    const statusText = isStatusActive ? (isEN ? 'Active' : 'ใช้งาน') : (isEN ? 'Inactive' : 'ไม่ใช้งาน');
    statusBadgeEl.className = `cx-doc-profile-status-pill ${isStatusActive ? 'is-active' : 'is-inactive'}`;
    statusBadgeEl.innerHTML = isStatusActive
      ? `<i class="fa-solid fa-circle-check"></i><span>${statusText}</span>`
      : `<i class="fa-solid fa-circle-xmark"></i><span>${statusText}</span>`;
  }

  // Sync '+ Visit' primary capsule pill wording & visibility
  const profAddVisitBtn = document.getElementById('profileAddVisitBtn') || document.querySelector('#doctorProfileView button[onclick*="goToQuickAddCall"]');
  if (profAddVisitBtn) {
    profAddVisitBtn.classList.add('cx-btn-plus-pill', 'cx-btn-plus-primary');
    profAddVisitBtn.classList.toggle('d-none', !isStatusActive);
    const vLbl = isEN ? 'Visit' : 'เยี่ยมใหม่';
    const vTip = isEN ? 'Add Visit' : 'บันทึกเยี่ยมใหม่';
    profAddVisitBtn.setAttribute('title', vTip);
    profAddVisitBtn.setAttribute('aria-label', vTip);
    profAddVisitBtn.innerHTML =
      '<span class="cx-plus-chip" aria-hidden="true"><svg viewBox="0 0 14 14" width="11" height="11" fill="none"><path d="M7 2.1v9.8M2.1 7h9.8" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/></svg></span>' +
      '<span class="cx-act-lbl">' + vLbl + '</span>';
  }

  if (document.getElementById('viewDocTitle')) document.getElementById('viewDocTitle').value = titleText;
  if (document.getElementById('viewDocHcpType')) document.getElementById('viewDocHcpType').value = hcpTypeText;
  if (document.getElementById('viewDocNameEn')) document.getElementById('viewDocNameEn').value = d.Doc_Name || d.nameEn || '-';
  if (document.getElementById('viewDocNameTh')) document.getElementById('viewDocNameTh').value = d.Doc_Name_TH || '-';
  if (document.getElementById('viewDocSpecialty')) document.getElementById('viewDocSpecialty').value = specText;
  if (document.getElementById('viewDocType')) document.getElementById('viewDocType').value = typeText;
  if (document.getElementById('viewDocEmail')) document.getElementById('viewDocEmail').value = d.Email || d.email || '-';
  if (document.getElementById('viewDocMobile')) document.getElementById('viewDocMobile').value = d.Mobile || d.mobile || '-';

  // Dynamic emerald/rose Consent pills (fixes 'No' previously displaying in green!)
  const _isConsentYesProf = (val) => val === true || /^(yes|true|1|y)$/i.test(String(val || '').trim());
  const paintConsentBadge = (elId, rawVal) => {
    const el = document.getElementById(elId);
    if (!el) return;
    const ok = _isConsentYesProf(rawVal);
    el.className = `cx-consent-pill ${ok ? 'is-ok' : 'is-missing'}`;
    el.innerHTML = ok
      ? `<i class="fa-solid fa-circle-check"></i><span>${isEN ? 'Yes' : 'ยินยอม'}</span>`
      : `<i class="fa-regular fa-circle-xmark"></i><span>${isEN ? 'No' : 'ยังไม่ยินยอม'}</span>`;
  };
  paintConsentBadge('viewDocPrivacy', d.Privacy_Policy);
  paintConsentBadge('viewDocTos', d.Terms_of_Service);

  const parsedWp = window.normalizeDocWorkplacesList(d);
  window.renderProfileWorkplaces(d, null);
  const wpCountNum = parsedWp.length > 0 ? parsedWp.length : 1;
  const wpCountPill = document.getElementById('viewWorkplaceCountPill');
  if (wpCountPill) {
    wpCountPill.textContent = isEN
      ? `${wpCountNum} ${wpCountNum > 1 ? 'Workplaces' : 'Workplace'}`
      : `${wpCountNum} แห่ง`;
  }

  const quickMetaEl = document.getElementById('docProfileQuickMeta');
  if (quickMetaEl) {
    const hasP = _isConsentYesProf(d.Privacy_Policy);
    const hasT = _isConsentYesProf(d.Terms_of_Service);
    let pdpaCls = 'is-missing';
    let pdpaTxt = isEN ? 'PDPA: Missing' : 'PDPA: ขาด';
    if (hasP && hasT) {
      pdpaCls = 'is-ok';
      pdpaTxt = isEN ? 'PDPA: Complete' : 'PDPA: ครบ';
    } else if (hasP || hasT) {
      pdpaCls = 'is-partial';
      pdpaTxt = 'PDPA: 1/2';
    }
    let metaChips = `<span class="cx-doc-meta-chip is-hcp"><i class="fa-solid fa-user-nurse"></i><span>${hcpTypeText}</span></span>`;
    if (specText && specText !== '-') {
      metaChips += `<span class="cx-doc-meta-chip is-spec">${specText}</span>`;
    }
    if (typeText && typeText !== '-') {
      metaChips += `<span class="cx-doc-meta-chip is-role">${typeText}</span>`;
    }
    metaChips += `<span class="cx-doc-meta-chip ${pdpaCls}"><i class="fa-solid fa-shield-halved"></i><span>${pdpaTxt}</span></span>`;
    quickMetaEl.innerHTML = metaChips;
  }

  window.globalCurrentDoctorVisits = null;
  window.globalCurrentDoctorVisitProducts = [];
  window.globalCurrentDoctorRatings = null;
  if (typeof window.updateDoctorProfileSnapshot === 'function') {
    window.updateDoctorProfileSnapshot(d);
  }

  window.checkPendingDCR(id);
  window.loadDoctorVisitHistory(id);
  window.loadDoctorRatings(id);
  window.switchDoctorView('doctorProfileView');
  
  // 🌟 ปลุกเสก TomSelect และผูก Event ให้กับตัวกรองวันที่ ทุกครั้งที่เปิดหน้าต่าง
  if (typeof window.initProfileProductFilter === 'function') {
      window.initProfileProductFilter();
  }
  if (typeof window.bindProfileDateClearButton === 'function') {
      window.bindProfileDateClearButton();
  }

  if (typeof window.switchDoctorProfileTab === 'function') window.switchDoctorProfileTab(targetTab);
};

window.handleAddDoctor = async function(e) {
  e.preventDefault(); 
  
  const workplaces = window.extractWorkplaces('workplaceContainerAdd');
  if (workplaces.length === 0) return window.customAlert("Please add at least 1 workplace.", "error");
  if (!workplaces.some(w => w.isPrimary)) return window.customAlert("Please select a Primary hospital.", "error");
  
  const hospIds = workplaces.map(w => w.hospitalId);
  if (hospIds.length !== new Set(hospIds).size) return window.customAlert("Duplicate hospitals found. Please review.", "error");
  
  const primaryHospId = workplaces.find(w => w.isPrimary).hospitalId;

  const btn = document.getElementById('submitDoctorBtn'); 
  btn.disabled = true; btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin me-2"></i>Processing...`;

  let crmUser = null; try { crmUser = JSON.parse(sessionStorage.getItem('crmUser')); } catch(err) {}
  const whoUpdated = crmUser ? (crmUser.Email || crmUser.Rep_Name || "User") : "Unknown";

  const payload = {
    Title_ID: document.getElementById('docTitle').value,
    HCP_Type_ID: document.getElementById('docHcpType') ? document.getElementById('docHcpType').value : '',
    Doc_Name: document.getElementById('docNameEn').value.trim(),
    Doc_Name_TH: document.getElementById('docNameTh').value.trim(),
    Specialty_ID: document.getElementById('docSpecialty').value,
    DoctorType_ID: document.getElementById('docType').value,    
    Hospital_ID: primaryHospId, 
    Workplaces_JSON: JSON.stringify(workplaces), 
    Email: document.getElementById('docEmail').value.trim(),
    Mobile: document.getElementById('docMobile').value.trim(),
    Privacy_Policy: document.getElementById('docPrivacy').value,
    Terms_of_Service: document.getElementById('docTos').value,
    Status: 'Active',
    Whoupdated: whoUpdated
  };

  try {
    const dcrPayload = { Action: 'Add Doctor', Requested_Data: JSON.stringify(payload), Status: 'Pending', Whoupdated: whoUpdated };
    const sb = window.supabaseClient || window.supabase;
    const { error } = await sb.from('DCR').insert([dcrPayload]);
    if (error) throw error;
    
    window.customAlert("DCR submitted successfully. Waiting for Admin approval.", "success");
    window.switchDoctorView('doctorListView'); 
    await window.loadDoctors(true); 

  } catch (err) { window.customAlert(err.message, "error"); } 
  finally { btn.disabled = false; const _isEnSub = ((typeof window.getCurrentAppLang === "function" ? window.getCurrentAppLang() : "th") === "en"); btn.innerHTML = `<i class="fa-solid fa-paper-plane"></i><span>${_isEnSub ? "Submit DCR" : "ส่ง DCR"}</span>`; }
};

 window.handleUpdateDoctor = async function(e) {
  e.preventDefault(); 

  const workplaces = window.extractWorkplaces('workplaceContainerEdit');
  if (workplaces.length === 0) return window.customAlert("Please add at least 1 workplace.", "error"); 
  if (!workplaces.some(w => w.isPrimary)) return window.customAlert("Please select a Primary hospital.", "error"); // ✅ แก้แล้ว
  
  const hospIds = workplaces.map(w => w.hospitalId);
  if (hospIds.length !== new Set(hospIds).size) return window.customAlert("Duplicate hospitals found. Please review.", "error"); // ✅ แก้แล้ว
  
  const primaryHospId = workplaces.find(w => w.isPrimary).hospitalId;

  const _getSelVal = (id) => {
    const el = document.getElementById(id);
    if (!el) return '';
    const v = el.tomselect ? el.tomselect.getValue() : el.value;
    return Array.isArray(v) ? String(v[0] || '').trim() : String(v || '').trim();
  };

  const docId = document.getElementById('editDocId').value;
  let crmUser = null; try { crmUser = JSON.parse(sessionStorage.getItem('crmUser')); } catch(err) {}
  const whoUpdated = crmUser ? (crmUser.Email || crmUser.Rep_Name || "User") : "Unknown";

  const payload = {
    Title_ID: _getSelVal('editDocTitle'),
    HCP_Type_ID: _getSelVal('editDocHcpType'),
    Doc_Name: document.getElementById('editDocNameEn').value.trim(),
    Doc_Name_TH: document.getElementById('editDocNameTh').value.trim(),
    Specialty_ID: _getSelVal('editDocSpecialty'),
    DoctorType_ID: _getSelVal('editDocType'),
    Hospital_ID: primaryHospId,
    Workplaces_JSON: JSON.stringify(workplaces),
    Email: document.getElementById('editDocEmail').value.trim(),
    Mobile: document.getElementById('editDocMobile').value.trim(),
    Privacy_Policy: document.getElementById('editDocPrivacy').value,
    Terms_of_Service: document.getElementById('editDocTos').value,
    Status: document.getElementById('editDocStatus').value,
    Whoupdated: whoUpdated
  };

  const curDocObj = (window.globalDoctors || []).find(x => String(x.Doc_ID || x.id) === String(docId)) || null;
  if (curDocObj && typeof window.computeDoctorDcrDiffs === 'function') {
    const diffCheck = window.computeDoctorDcrDiffs(curDocObj, payload);
    if (diffCheck.diffs.length === 0) {
      const isEnNow = ((typeof window.getCurrentAppLang === 'function' ? window.getCurrentAppLang() : 'th') === 'en');
      const noChgMsg = isEnNow
        ? 'No changes detected. Please modify at least one field before submitting DCR.'
        : 'ยังไม่มีข้อมูลที่เปลี่ยนแปลง กรุณาแก้ไขข้อมูลอย่างน้อย 1 รายการก่อนส่งคำขอ DCR';
      if (window.showToast) return window.showToast(noChgMsg, 'warning');
      return window.customAlert(noChgMsg, 'warning');
    }
  }

  const btn = document.getElementById('updateDoctorBtn');
  btn.disabled = true; btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin me-2"></i>Processing...`;

  try {
    const dcrPayload = { Ref_ID: docId, Action: 'Edit Doctor', Requested_Data: JSON.stringify(payload), Status: 'Pending', Whoupdated: whoUpdated };
    const sb = window.supabaseClient || window.supabase;
    const { error } = await sb.from('DCR').insert([dcrPayload]);
    if (error) throw error;
    
    window.customAlert("DCR submitted successfully. Waiting for Admin approval.", "success");
    window.switchDoctorView('doctorListView'); 
    await window.loadDoctors(true); 

  } catch (err) { window.customAlert(err.message, "error"); } 
  finally { btn.disabled = false; const _isEnSub = ((typeof window.getCurrentAppLang === "function" ? window.getCurrentAppLang() : "th") === "en"); btn.innerHTML = `<i class="fa-solid fa-paper-plane"></i><span>${_isEnSub ? "Submit DCR" : "ส่ง DCR"}</span>`; }
};

// ==========================================
// 📅 8. DOCTOR PROFILE VISIT HISTORY & TARGET CALL
// ==========================================
 window.clearProfileVisitFilters = function() {
  const startInput = document.getElementById('filterProfileVisitStart');
  const endInput = document.getElementById('filterProfileVisitEnd');

  if (startInput && startInput._flatpickr) startInput._flatpickr.clear();
  else if (startInput) startInput.value = '';

  if (endInput && endInput._flatpickr) endInput._flatpickr.clear();
  else if (endInput) endInput.value = '';

  const prodSelect = document.getElementById('filterProfileVisitProduct');
  if (prodSelect && prodSelect.tomselect) {
    prodSelect.tomselect.clear(true); 
  }

  window.filterAndRenderDoctorVisits();
};

window.sortDoctorVisits = function(col) {
  if (window.currentPVisitSortCol === col) {
    window.currentPVisitSortAsc = !window.currentPVisitSortAsc;
  } else {
    window.currentPVisitSortCol = col;
    window.currentPVisitSortAsc = (col === 'date') ? false : true; 
  }
  window.filterAndRenderDoctorVisits();
};

 window.loadDoctorVisitHistory = async function(docId) {
  const tbody = document.getElementById('viewVisitHistoryBody');
  if (!tbody) return;
  const _histLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  tbody.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-muted"><i class="fa-solid fa-spinner fa-spin text-primary me-2"></i>${_histLang === 'en' ? 'Loading history...' : 'กำลังโหลดประวัติ...'}</td></tr>`;
  
  try {
    const sb = window.supabaseClient || window.supabase;
    
    const visitRes = await sb.from('Visit_Logs').select('*').eq('Doc_ID', docId).order('Visit_Date', { ascending: false });
    if (visitRes.error) throw visitRes.error;
    
    const visits = visitRes.data || [];
    const vIds = visits.map(v => v.Visit_ID).filter(id => id);

    let vpData = [];
    if (vIds.length > 0) {
        for(let i = 0; i < vIds.length; i += 100) {
            const chunk = vIds.slice(i, i + 100);
            const vpRes = await sb.from('Visit_Products').select('*').in('Visit_ID', chunk);
            if (vpRes.data) vpData = vpData.concat(vpRes.data);
        }
    }
    
    let scopedVisits = visits;
    let scopedVpData = vpData;
    if (!window.myIsGlobalViewer && typeof window.isVisitInUserRoleScope === 'function') {
      const vpByVisitMap = {};
      vpData.forEach(vp => {
        const k = String(vp.Visit_ID || '').trim().toLowerCase();
        if (!k) return;
        if (!vpByVisitMap[k]) vpByVisitMap[k] = [];
        vpByVisitMap[k].push(String(vp.Product_ID || '').trim().toLowerCase());
      });
      const allowedProdIdsNow = (window._teamProductsScopedReady && Array.isArray(window.globalTeamProducts))
        ? window.globalTeamProducts.map(p => String(p.Product_ID || p.id || '').trim().toLowerCase()).filter(Boolean)
        : (window.myAllowedProductIds || []);
      scopedVisits = visits.filter(v => {
        const vk = String(v.Visit_ID || '').trim().toLowerCase();
        return window.isVisitInUserRoleScope(v, vpByVisitMap[vk] || [], allowedProdIdsNow);
      });
      const allowedVisitSet = new Set(scopedVisits.map(v => String(v.Visit_ID || '').trim().toLowerCase()));
      scopedVpData = vpData.filter(vp => allowedVisitSet.has(String(vp.Visit_ID || '').trim().toLowerCase()));
    }

    window.globalCurrentDoctorVisits = scopedVisits;
    window.globalCurrentDoctorVisitProducts = scopedVpData;
    if (typeof window.updateDoctorProfileSnapshot === 'function') {
      window.updateDoctorProfileSnapshot();
    }

    if (typeof window.renderProfileVisitProductDropdown === 'function') {
      window.renderProfileVisitProductDropdown();
    }
    
    window.currentPVisitPage = 1;
    window.filterAndRenderDoctorVisits();

    // 🌟 FIX: สั่งอัปเดตตาราง Target อีกครั้ง หลังจากโหลด Visit เสร็จแล้ว!
    if (typeof window.loadDoctorRatings === 'function') {
        window.loadDoctorRatings(docId);
    }

  } catch(err) {
    console.error("Error load visit history:", err);
    tbody.innerHTML = `<tr><td colspan="6" class="text-center text-danger py-4"><i class="fa-solid fa-circle-exclamation me-1"></i>Load failed: ${err.message}</td></tr>`;
  }
};

window.changePVisitPage = function(page) {
  window.currentPVisitPage = page;
  window.filterAndRenderDoctorVisits();
};

window.changePVisitRowsPerPage = function() {
  const sel = document.getElementById('pvisitRowsPerPage');
  window.pvisitRowsPerPage = sel ? parseInt(sel.value) : 10;
  window.currentPVisitPage = 1;
  window.filterAndRenderDoctorVisits();
};
 
 window.filterAndRenderDoctorVisits = function() {
  const tbody = document.getElementById('viewVisitHistoryBody');
  if (!tbody) return;

  const appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  const targetDocId = window.currentTargetDocId || (document.getElementById('editDocId') ? document.getElementById('editDocId').value : '');

  const startStr = document.getElementById('filterProfileVisitStart') ? document.getElementById('filterProfileVisitStart').value : '';
  const endStr = document.getElementById('filterProfileVisitEnd') ? document.getElementById('filterProfileVisitEnd').value : '';
  let startDateObj = null, endDateObj = null;

  if (startStr) {
    const s = startStr.trim().split('/');
    if (s.length === 3) startDateObj = new Date(s[2], s[1] - 1, s[0], 0, 0, 0);
  }
  if (endStr) {
    const e = endStr.trim().split('/');
    if (e.length === 3) endDateObj = new Date(e[2], e[1] - 1, e[0], 23, 59, 59, 999);
  }

  let selectedProdIds = [];
  const prodSelect = document.getElementById('filterProfileVisitProduct');
  
  if (prodSelect && prodSelect.options) {
    for (let i = 0; i < prodSelect.options.length; i++) {
        if (prodSelect.options[i].selected && prodSelect.options[i].value) {
            selectedProdIds.push(prodSelect.options[i].value);
        }
    }
  }
  
  if (selectedProdIds.length === 0 && window.tomSelectProfileVisitProd) {
    let val = window.tomSelectProfileVisitProd.getValue();
    if (val) {
        selectedProdIds = Array.isArray(val) ? val : String(val).split(',');
    }
  }
  
  selectedProdIds = selectedProdIds.map(id => String(id).trim().toLowerCase()).filter(id => id !== '');

  let crmUser = null;
  try { crmUser = JSON.parse(sessionStorage.getItem('crmUser')); } catch(e){}
  
  const myRepId = crmUser ? String(crmUser.Rep_ID || crmUser.id || crmUser.User_ID || '').trim() : '';
  const myRole = crmUser ? String(crmUser.Role || crmUser.role || '').toUpperCase().trim() : '';
  const rawScope = crmUser ? String(crmUser.BU_ID || crmUser.Business_Unit_ID || crmUser.Team_ID || crmUser.Territory_ID || '').toUpperCase().trim() : '';

  const powerRoles = ['ADMIN', 'EXECUTIVE', 'SYSTEM ADMIN', 'DIRECTOR', 'PRODUCT MANAGER', 'BU', 'BU HEAD', 'MANAGER'];
  const isGlobalAdmin = window.myIsGlobalViewer === true || powerRoles.some(r => myRole.includes(r)) || rawScope === 'ALL';
  const allowedReps = (window.DocManagerCache && window.DocManagerCache.myAllowedTerIds) ? window.DocManagerCache.myAllowedTerIds : [];

  let filtered = (window.globalCurrentDoctorVisits || []).filter(v => {
    if (String(v.Doc_ID).toLowerCase() !== String(targetDocId).toLowerCase()) return false;

    const vRepId = String(v.Rep_ID || v.rep_id || v.Whoupdated || '').trim();
    let hasAccess = false;
    
    if (isGlobalAdmin) {
      hasAccess = true;
    } else {
      hasAccess = (vRepId.toLowerCase() === myRepId.toLowerCase()) || (allowedReps.length > 0 && allowedReps.includes(vRepId));
    }
    
    if (!hasAccess) return false;

    const vDate = new Date(v.Visit_Date);
    if (startDateObj && vDate < startDateObj) return false;
    if (endDateObj && vDate > endDateObj) return false;

    if (selectedProdIds.length > 0) {
      const cleanVid = String(v.Visit_ID || '').trim().toLowerCase();
      
      const matchedVps = (window.globalCurrentDoctorVisitProducts || []).filter(vp => String(vp.Visit_ID).trim().toLowerCase() === cleanVid);
      const visitProdIds = matchedVps.map(vp => String(vp.Product_ID).trim().toLowerCase());
      
      const hasProd = selectedProdIds.some(pId => visitProdIds.includes(pId));

      if (!hasProd) return false;
    }

    return true;
  });

  const sortCol = window.currentPVisitSortCol || 'date';
  const sortAsc = window.currentPVisitSortAsc || false;

  filtered.sort((a, b) => {
    let valA, valB;
    if (sortCol === 'date') {
      valA = new Date(a.Visit_Date || 0).getTime();
      valB = new Date(b.Visit_Date || 0).getTime();
    } else if (sortCol === 'user') {
      valA = (a.Whoupdated || a.Rep_ID || '').toLowerCase();
      valB = (b.Whoupdated || b.Rep_ID || '').toLowerCase();
    } else if (sortCol === 'territory') {
      valA = (a.Territory_ID || '').toLowerCase();
      valB = (b.Territory_ID || '').toLowerCase();
    } else if (sortCol === 'status') {
      valA = (a.Status || '').toLowerCase();
      valB = (b.Status || '').toLowerCase();
    } else {
      valA = (a.Purpose_ID || a.Purpose || '').toLowerCase();
      valB = (b.Purpose_ID || b.Purpose || '').toLowerCase();
    }
    if (valA < valB) return sortAsc ? -1 : 1;
    if (valA > valB) return sortAsc ? 1 : -1;
    return 0;
  });

  const totalItems = filtered.length;
  const rows = parseInt(window.pvisitRowsPerPage) || 10;
  const totalPages = Math.max(1, Math.ceil(totalItems / rows));

  if (totalItems === 0) {
    if (document.getElementById('pvisitPaginationContainer')) document.getElementById('pvisitPaginationContainer').classList.add('d-none');
    const noDataMsg = appLang === 'en' ? 'No visit history found.' : 'ไม่พบประวัติการเยี่ยม';
    tbody.innerHTML = `<tr><td colspan="6" class="text-center text-muted py-4"><i class="fa-solid fa-folder-open fs-4 mb-2 d-block text-muted"></i>${noDataMsg}</td></tr>`;
    return;
  }

  if (document.getElementById('pvisitPaginationContainer')) document.getElementById('pvisitPaginationContainer').classList.remove('d-none');

  let currentPage = window.currentPVisitPage || 1;
  if (currentPage > totalPages) currentPage = totalPages;

  const startIndex = (currentPage - 1) * rows;
  const endIndex = Math.min(startIndex + rows, totalItems);
  const pageData = filtered.slice(startIndex, endIndex);

  if (document.getElementById('pvisitPageInfo')) {
    document.getElementById('pvisitPageInfo').innerText = appLang === 'en' ? `Showing ${startIndex + 1} to ${endIndex} of ${totalItems} entries` : `แสดง ${startIndex + 1} ถึง ${endIndex} จาก ${totalItems} รายการ`;
  }

  const usersList = window.globalUsersList || window.globalUsers || (window.DocManagerCache && window.DocManagerCache.users) || [];
  const terList = window.globalTerritoryList || window.globalTerritories || (window.DocManagerCache && window.DocManagerCache.territories) || [];
  const teamList = window.globalTeamList || window.globalTeams || (window.DocManagerCache && window.DocManagerCache.teams) || [];
  const buList = window.globalBuList || window.globalBUs || (window.DocManagerCache && window.DocManagerCache.bus) || [];
  const prodList = window.globalProductsList || window.globalProducts || (window.DocManagerCache && window.DocManagerCache.products) || [];

  const isTrueVal = (val) => {
    if (val === true || val === 1) return true;
    if (typeof val === 'string') {
      const s = val.trim().toLowerCase();
      return s === 'true' || s === 'yes' || s === '1' || s === 'y';
    }
    return false;
  };

  let htmlBuffer = '';
  pageData.forEach(v => {
    let dateStr = '-';
    if (v.Visit_Date) {
      const dt = new Date(v.Visit_Date);
      dateStr = `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}/${dt.getFullYear()}`;
    }

    const rawWho = v.Rep_ID || v.Whoupdated || v.whoupdated || '';
    let repNameShow = rawWho || '-';
    let uObj = null;
    
    if (rawWho) {
      const uSearch = String(rawWho).toLowerCase().trim();
      uObj = usersList.find(u => String(u.Rep_ID || u.User_ID || u.Email).toLowerCase().trim() === uSearch);
      if (uObj) repNameShow = uObj.Rep_Name || uObj.Name || uObj.Email || rawWho;
    }

    let evidenceBadgesHtml = '';
    const isEnEv = (appLang === 'en');

    if (v.Is_Coaching || isTrueVal(v.Is_Joint_Visit) || isTrueVal(v.Joint_Visit) || isTrueVal(v.Coaching)) {
      const cT = isEnEv ? 'Coaching / Joint Visit' : 'ออกเยี่ยมร่วม / Coaching';
      evidenceBadgesHtml += `<span class="cx-ev-ico cx-ev-coach" title="${cT}" aria-label="${cT}"><i class="fa-solid fa-clipboard-user"></i></span>`;
    }

    const hasAttData = v.Attachments && String(v.Attachments).trim() !== 'null' && String(v.Attachments).trim() !== '[]' && String(v.Attachments).trim() !== '';
    if (isTrueVal(v.Has_Attachment) || parseInt(v.Attachment_Count) > 0 || hasAttData) {
      let aCnt = parseInt(v.Attachment_Count, 10) || 0;
      if (!aCnt && hasAttData) {
        try {
          const pA = (typeof v.Attachments === 'string') ? JSON.parse(v.Attachments) : v.Attachments;
          aCnt = Array.isArray(pA) ? pA.length : 1;
        } catch (eA) { aCnt = 1; }
      }
      const aT = isEnEv ? `Attachments (${aCnt || 1})` : `ไฟล์แนบ (${aCnt || 1} ไฟล์)`;
      evidenceBadgesHtml += `<span class="cx-ev-ico cx-ev-att" title="${aT}" aria-label="${aT}"><i class="fa-solid fa-paperclip"></i>${aCnt > 1 ? `<span class="cx-ev-cnt">${aCnt}</span>` : ''}</span>`;
    }

    const hasSigData = (v.Signature || v.Doctor_Signature) && String(v.Signature || v.Doctor_Signature).trim() !== 'null' && String(v.Signature || v.Doctor_Signature).trim() !== '';
    const hasSigUrl = v.Signature_URL && String(v.Signature_URL).trim() !== 'null' && String(v.Signature_URL).trim() !== '';
    if (isTrueVal(v.Has_Signature) || isTrueVal(v.Is_Signed) || hasSigData || hasSigUrl) {
      const sT = isEnEv ? 'Doctor Signed' : 'แพทย์เซ็นรับรองแล้ว';
      evidenceBadgesHtml += `<span class="cx-ev-ico cx-ev-sig" title="${sT}" aria-label="${sT}"><i class="fa-solid fa-signature"></i></span>`;
    }

    const hasSamData = v.Samples && String(v.Samples).trim() !== 'null' && String(v.Samples).trim() !== '[]' && String(v.Samples).trim() !== '';
    const cleanVid = String(v.Visit_ID || '').trim().toLowerCase();
    const sampleItems = (window._visitSampleIndex) ? window._visitSampleIndex[cleanVid] : [];
    if (isTrueVal(v.Has_Sample) || isTrueVal(v.Is_Sample) || parseInt(v.Sample_Count) > 0 || hasSamData || (sampleItems && sampleItems.length > 0)) {
      const smCnt = (sampleItems && sampleItems.length > 0) ? sampleItems.length : (parseInt(v.Sample_Count, 10) || 1);
      const smT = isEnEv ? `Samples (${smCnt})` : `มอบตัวอย่าง (${smCnt} รายการ)`;
      evidenceBadgesHtml += `<span class="cx-ev-ico cx-ev-smp" title="${smT}" aria-label="${smT}"><i class="fa-solid fa-gifts"></i>${smCnt > 1 ? `<span class="cx-ev-cnt">${smCnt}</span>` : ''}</span>`;
    }

    const rawTerrId = v.Territory_ID || v.territory_id || v.Territory || '';
    let terrNameShow = '-';
    
    if (rawTerrId) {
      const targetId = String(rawTerrId).trim();
      terrNameShow = targetId;
      if (terList && terList.length > 0) {
        const tObj = terList.find(t => String(t.Territory_ID || t.id) === targetId || String(t.Territory) === targetId);
        if (tObj) terrNameShow = tObj.Territory || tObj.Territory_Name || targetId;
      }
      if (terrNameShow === targetId && teamList && teamList.length > 0) {
        const tmObj = teamList.find(t => String(t.Team_ID || t.id) === targetId || String(t.Team) === targetId);
        if (tmObj) terrNameShow = tmObj.Team || tmObj.Team_Name || targetId;
      }
      if (terrNameShow === targetId && buList && buList.length > 0) {
        const buObj = buList.find(b => String(b.BU_ID || b.id) === targetId || String(b.BU) === targetId);
        if (buObj) terrNameShow = buObj.BU; 
      }
    }

    if ((terrNameShow === '-' || !terrNameShow || terrNameShow === rawTerrId) && uObj) {
      const uRole = String(uObj.Role || uObj.role || '').toUpperCase().trim();
      const uBuId = String(uObj.BU_ID || uObj.bu_id || uObj.Business_Unit_ID || uObj.BU || '').trim();

      let actualBuName = '';
      if (uBuId) {
        const foundBu = buList.find(b => String(b.BU_ID || b.id).toLowerCase() === uBuId.toLowerCase() || String(b.BU).toLowerCase() === uBuId.toLowerCase());
        if (foundBu) {
          actualBuName = foundBu.BU; 
        } else if (!uBuId.includes('-')) {
          actualBuName = uBuId; 
        }
      }

      if (actualBuName && (uRole.includes('BU') || uRole.includes('HEAD') || uRole.includes('MANAGER') || uRole.includes('DIRECTOR') || uRole.includes('ADMIN'))) {
        terrNameShow = actualBuName;
      } else if (uRole) {
        terrNameShow = uRole; 
      } else if (actualBuName) {
        terrNameShow = actualBuName;
      }
    }

    const terrBadgeHtml = (terrNameShow !== '-') ? `<span class="badge bg-primary-subtle text-primary fw-bold border border-primary-subtle">${terrNameShow}</span>` : '-';

    const matchedVps = (window.globalCurrentDoctorVisitProducts || []).filter(vp => String(vp.Visit_ID) === String(v.Visit_ID));
    let prodBadges = '-';
    if (matchedVps.length > 0) {
      prodBadges = matchedVps.map(vp => {
        const pObj = prodList.find(p => String(p.Product_ID || p.id).toLowerCase() === String(vp.Product_ID).toLowerCase());
        return `<span class="badge badge-soft-product me-1 mb-1">${pObj ? (pObj.Product || pObj.Product_Name || pObj.Product_TH) : vp.Product_ID}</span>`;
      }).join('');
    }

    let purposeShow = (typeof window.getPurposeText === 'function') ? window.getPurposeText(v.Purpose_ID, v.Purpose || v.Objective) : (v.Purpose || v.Objective || v.Purpose_ID || '-');
    
    let distanceBadge = '';
    if (v.CheckIn_Lat && v.CheckIn_Long) {
        const onClickAction = `event.stopPropagation(); if(typeof window.openViewOnlyGpsModal === 'function') window.openViewOnlyGpsModal(${v.CheckIn_Lat}, ${v.CheckIn_Long}, '${v.CheckIn_Time || ''}');`;
        
        const docObj = v.Doctors || ((window._docIndex && targetDocId) ? (window._docIndex[targetDocId.toLowerCase()] || window._docIndex[targetDocId]) : null);
        const hospLat = docObj ? (docObj.Hospital_Lat || docObj.Lat || docObj.latitude) : null;
        const hospLng = docObj ? (docObj.Hospital_Long || docObj.Lng || docObj.longitude) : null;
        
        if (hospLat && hospLng && typeof window.calculateDistanceKm === 'function') {
            const distKm = window.calculateDistanceKm(parseFloat(hospLat), parseFloat(hospLng), parseFloat(v.CheckIn_Lat), parseFloat(v.CheckIn_Long));
            if (distKm !== null && distKm <= 0.5) {
                distanceBadge = ` <span onclick="${onClickAction}" class="text-success ms-1 cursor-pointer" title="${appLang === 'en' ? 'Check-in verified' : 'พิกัดถูกต้อง'}"><i class="fa-solid fa-circle-check"></i></span>`;
            } else {
                distanceBadge = ` <span onclick="${onClickAction}" class="text-danger ms-1 cursor-pointer" title="${appLang === 'en' ? 'Off-site' : 'ห่างจากจุดหมาย'}"><i class="fa-solid fa-location-dot"></i></span>`;
            }
        } else {
            distanceBadge = ` <span onclick="${onClickAction}" class="text-secondary opacity-75 ms-1 cursor-pointer" title="Location Saved"><i class="fa-solid fa-location-dot"></i></span>`;
        }
    }

    const rawStatus = String(v.Status || 'Pending').trim();
    let statusBadgeClass = rawStatus === 'Submitted' ? 'badge-soft-success' : (rawStatus === 'Draft' ? 'badge-soft-secondary' : 'badge-soft-pending');
    let statusShow = rawStatus === 'Submitted'
      ? `<i class="fa-solid fa-circle-check"></i><span>${appLang === 'en' ? 'Submitted' : 'ส่งแล้ว'}</span>`
      : (rawStatus === 'Draft'
          ? `<i class="fa-solid fa-file-pen"></i><span>${appLang === 'en' ? 'Draft' : 'ฉบับร่าง'}</span>`
          : `<i class="fa-solid fa-hourglass-half"></i><span>${appLang === 'en' ? 'Pending' : 'รอส่ง'}</span>`);

    // 🌟 FIX: แก้ 'ile' กลับเป็นชื่อฟังก์ชันเต็ม
    htmlBuffer += `
      <tr class="align-middle">
        <td class="text-center fw-bold">
          <a href="#" class="table-visit-link" onclick="window.openEditVisitFromDoctorProfile('${v.Visit_ID}', '${targetDocId}', '${v.Purpose_ID || ''}'); return false;">${dateStr}</a>
        </td>
        <td class="fw-bold text-dark text-start ps-3 cx-td-doc"><div class="cx-doc-cell-inner"><span class="cx-doc-name-text" title="${String(repNameShow || '').replace(/"/g, '&quot;')}">${repNameShow}</span>${(evidenceBadgesHtml || distanceBadge) ? `<span class="cx-ev-strip">${evidenceBadgesHtml}${distanceBadge}</span>` : ''}</div></td>
        <td class="text-center">${terrBadgeHtml}</td>
        <td>${prodBadges}</td>
        <td><small class="text-secondary fw-medium">${purposeShow}</small></td>
        <td class="text-center"><span class="badge cx-tbl-status-pill ${statusBadgeClass}">${statusShow}</span></td>
      </tr>`;
  });

  tbody.innerHTML = htmlBuffer;

  const paginationUl = document.getElementById('pvisitPagination');
  if (paginationUl) {
    let pageHtml = '';
    
    pageHtml += `<li class="page-item ${currentPage <= 1 ? 'disabled' : ''}">
      <a class="page-link cursor-pointer" onclick="window.changePVisitPage(${currentPage - 1})">&laquo; ${appLang === 'en' ? 'Prev' : 'ก่อนหน้า'}</a>
    </li>`;

    let startPage = Math.max(1, currentPage - 2);
    let endPage = Math.min(totalPages, Math.max(1, currentPage + 2));
    
    if (endPage - startPage < 4 && totalPages >= 5) {
      if (startPage === 1) endPage = 5;
      else if (endPage === totalPages) startPage = totalPages - 4;
    }

    for (let i = startPage; i <= endPage; i++) {
      pageHtml += `<li class="page-item ${i === currentPage ? 'active' : ''}">
        <a class="page-link cursor-pointer" onclick="window.changePVisitPage(${i})">${i}</a>
      </li>`;
    }

    pageHtml += `<li class="page-item ${currentPage >= totalPages ? 'disabled' : ''}">
      <a class="page-link cursor-pointer" onclick="window.changePVisitPage(${currentPage + 1})">${appLang === 'en' ? 'Next' : 'ถัดไป'} &raquo;</a>
    </li>`;

    paginationUl.innerHTML = pageHtml;
  }
};

 window.initProfileVisitDatePicker = function() {
  const startInput = document.getElementById('filterProfileVisitStart');
  const endInput = document.getElementById('filterProfileVisitEnd');
  if (!startInput || !endInput) return;

  const appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  let locConfig = "default";
  if (appLang === 'th' && typeof flatpickr !== 'undefined' && flatpickr.l10ns && flatpickr.l10ns.th) {
    locConfig = { ...flatpickr.l10ns.th };
  }

  if (startInput._flatpickr) startInput._flatpickr.destroy();
  if (endInput._flatpickr) endInput._flatpickr.destroy();

  if (typeof flatpickr !== 'undefined') {
    flatpickr(startInput, {
      dateFormat: "d/m/Y",
      locale: locConfig,
      onChange: function() { window.filterAndRenderDoctorVisits(); }
    });
    flatpickr(endInput, {
      dateFormat: "d/m/Y",
      locale: locConfig,
      onChange: function() { window.filterAndRenderDoctorVisits(); }
    });
  }
};

// 🌟 FIX: ผูก Event onChange กลับเข้าไปใน TomSelect ทุกครั้งที่มีการสร้างใหม่
window.renderProfileVisitProductDropdown = function() {
  const selectEl = document.getElementById('filterProfileVisitProduct');
  if (!selectEl) return;

  const appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  const placeholderText = (appLang === 'en') ? 'All Products' : 'ผลิตภัณฑ์ทั้งหมด';

  const prodList = window._teamProductsScopedReady
    ? (window.globalTeamProducts || [])
    : ((window.DocManagerCache && window.DocManagerCache.products) || window.globalProducts || []);

  let html = '';
  prodList.forEach(p => {
    const pId = p.Product_ID || p.id;
    const pName = p.Product || p.Product_Name || p.name || pId;
    if (pId) {
      html += `<option value="${pId}">${pName}</option>`;
    }
  });

  if (selectEl.tomselect) {
    selectEl.tomselect.destroy();
  }
  selectEl.innerHTML = html;
  
  if (typeof TomSelect !== 'undefined') {
    window.tomSelectProfileVisitProd = new TomSelect('#filterProfileVisitProduct', { 
        plugins: ['remove_button'],
        create: false, 
        searchField: ["text"],
        sortField: { field: "text", direction: "asc" }, 
        placeholder: placeholderText, 
        allowEmptyOption: true,
        controlClass: 'ts-control form-control bg-white premium-radius border shadow-none d-flex align-items-center',
        onChange: function() {
            if (typeof window.filterAndRenderDoctorVisits === 'function') {
                window.filterAndRenderDoctorVisits();
            }
        }
    });
  }
};

window.clearProfileVisitDateRange = function() {
  const dateInput = document.getElementById('filterProfileVisitDateRange');
  const btnClear = document.getElementById('btnClearProfileVisitDate');
  if (dateInput && dateInput._flatpickr) {
    dateInput._flatpickr.clear();
  } else if (dateInput) {
    dateInput.value = '';
  }
  if (btnClear) btnClear.classList.add('d-none');
  window.filterAndRenderDoctorVisits();
};

 // =========================================================
// 🌟 ฟังก์ชันเปิดหน้า Edit Visit จาก Profile หมอ (พร้อม Loading Overlay กันกระพริบ)
// =========================================================
window.openEditVisitFromDoctorProfile = function(visitId, overrideDocId, overridePurposeId) {
  const docId = overrideDocId || window.currentTargetDocId;
  if (!docId || !visitId) return;

  const _profDocObj = (window.globalDoctors || []).find(x => String(x.Doc_ID || x.id) === String(docId));
  const _snapEditDoc = {
    Doc_ID: docId,
    Doc_Name: (_profDocObj && _profDocObj.Doc_Name) || (document.getElementById('viewDocNameEn') ? document.getElementById('viewDocNameEn').value : ''),
    Doc_Name_TH: (_profDocObj && _profDocObj.Doc_Name_TH) || (document.getElementById('viewDocNameTh') ? document.getElementById('viewDocNameTh').value : ''),
    Hospital_ID: (_profDocObj && _profDocObj.Hospital_ID) || ''
  };
  window._docIndex = window._docIndex || {};
  window._docIndex[String(docId)] = _profDocObj || _snapEditDoc;
  window._docIndex[String(docId).toLowerCase()] = _profDocObj || _snapEditDoc;
  try { sessionStorage.setItem('returnToDocSnapshot', JSON.stringify(_snapEditDoc)); } catch (e) {}

  sessionStorage.setItem('returnToDocId', docId);
  sessionStorage.setItem('pendingEditVisitId', visitId);
  if (overridePurposeId) sessionStorage.setItem('pendingEditPurposeId', overridePurposeId);

  // 🌟 1. สร้างและเปิดหน้าจอ Loading Overlay บังการกระพริบแบบ Premium
  const _ovLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  const _ovMsg = _ovLang === 'en' ? 'Opening form...' : 'กำลังเปิดฟอร์ม...';
  let overlay = document.getElementById('premiumTransitionOverlay');
  if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'premiumTransitionOverlay';
      overlay.innerHTML = `
        <div class="spinner-border text-primary mb-3" role="status" style="width: 3.5rem; height: 3.5rem; border-width: 0.25rem;"></div>
        <div class="fw-bold text-primary fs-5" id="premiumTransitionOverlayText">${_ovMsg}</div>
      `;
      overlay.setAttribute('style', 'position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background: rgba(255,255,255,0.85); backdrop-filter: blur(4px); z-index: 9999; display: flex; flex-direction: column; align-items: center; justify-content: center; transition: opacity 0.3s ease-in-out; opacity: 0;');
      document.body.appendChild(overlay);
  } else {
      const _ovTxtEl = document.getElementById('premiumTransitionOverlayText');
      if (_ovTxtEl) _ovTxtEl.textContent = _ovMsg;
  }
  
  // โชว์ม่านบังหน้าจอ
  overlay.style.display = 'flex';
  setTimeout(() => overlay.style.opacity = '1', 10);

  // 2. สั่งโหลดหน้า Visit Logs (ทำงานอยู่เบื้องหลังม่าน Loading)
  if (typeof window.loadComponent === 'function') {
    window.loadComponent('visit');
  } else {
    const visitMenu = document.querySelector('.nav-menu-item[data-page="visit"]');
    if (visitMenu) visitMenu.click();
  }

  // 3. ดักจับรอจนกว่าฟังก์ชันในหน้า Visit จะพร้อมทำงาน
  let attempts = 0;
  const checkReady = setInterval(function() {
    attempts++;
    
    if (typeof window.openEditVisitView === 'function') {
      clearInterval(checkReady);
      
      // หน่วงเวลาให้ฟอร์มสร้างตัวเสร็จสมบูรณ์
      setTimeout(function() {
        window.openEditVisitView(visitId, docId, overridePurposeId);
        
        // 🌟 4. ปิดหน้าจอ Loading เมื่อเปิดฟอร์ม Edit สำเร็จ
        setTimeout(() => {
            overlay.style.opacity = '0';
            setTimeout(() => overlay.style.display = 'none', 300);
        }, 200);

      }, 400); 
      
    } else if (attempts > 50) {
      clearInterval(checkReady); // เลิกรอถ้าเกิน 5 วินาที
      overlay.style.opacity = '0';
      setTimeout(() => overlay.style.display = 'none', 300);
    }
  }, 100);
};

window.clearRatingTable = function() {
  const tbody = document.getElementById('ratingTableBody');
  if (!tbody) return;
  tbody.innerHTML = '';
};

window.loadDoctorRatings = async function(docId) {
  const tbody = document.getElementById('ratingTableBody');
  if (!tbody) return;

  window.clearRatingTable();
  const _rtLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  tbody.innerHTML = `<tr><td colspan="6" class="text-center py-4 text-muted"><i class="fa-solid fa-spinner fa-spin text-primary me-2"></i>${_rtLang === 'en' ? 'Loading targets...' : 'กำลังโหลดเป้าหมาย...'}</td></tr>`;
  
  try {
      const sb = window.supabaseClient || window.supabase;
      const { data, error } = await sb.from('Rating').select('*').eq('Doc_ID', docId);

      if (error) throw error;
      window.renderRatingTable(data); 
  } catch(err) {
      console.error("Error fetching ratings:", err);
      window.clearRatingTable();
      tbody.innerHTML = `<tr><td colspan="6" class="text-center text-danger py-4"><i class="fa-solid fa-circle-exclamation me-1"></i>Error: ${err.message}</td></tr>`;
  }
};

 // =========================================================
// 🌟 1. ฟังก์ชันวาดตาราง Target Visit (ฉบับสมบูรณ์ + Premium Progress Bar)
// =========================================================
window.getScopedDoctorTeamProducts = function() {
  if (window._teamProductsScopedReady) {
    return Array.isArray(window.globalTeamProducts) ? window.globalTeamProducts : [];
  }
  if (typeof window.filterProductsByUserScope === 'function' && window.DocManagerCache && Array.isArray(window.DocManagerCache.products) && window.DocManagerCache.products.length > 0) {
    window.globalTeamProducts = window.filterProductsByUserScope(
      window.DocManagerCache.products,
      window.DocManagerCache.teamProdLinks,
      window.DocManagerCache.teamList,
      window.DocManagerCache.territories,
      false
    );
    return window.globalTeamProducts;
  }
  return (window.globalTeamProducts && window.globalTeamProducts.length > 0)
    ? window.globalTeamProducts
    : (window.globalProducts || []);
};

window.renderRatingTable = function(ratings) {
  const scopedProdsForRating = window.getScopedDoctorTeamProducts();
  let visibleRatings = Array.isArray(ratings) ? ratings : [];
  if (!window.myIsGlobalViewer && window._teamProductsScopedReady) {
    const allowedRatingProdSet = new Set(scopedProdsForRating.map(p => String(p.Product_ID || p.id || '').trim().toLowerCase()).filter(Boolean));
    visibleRatings = visibleRatings.filter(r => allowedRatingProdSet.has(String(r.Product_ID || '').trim().toLowerCase()));
  }
  ratings = visibleRatings;
  window.globalCurrentDoctorRatings = visibleRatings;
  if (typeof window.updateDoctorProfileSnapshot === 'function') {
    window.updateDoctorProfileSnapshot();
  }
  window.clearRatingTable();
  const tbody = document.getElementById('ratingTableBody');
  
  const rawLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  const isEN = String(rawLang).toLowerCase().includes('en');

  const sysSettings = (window.DocManagerCache && window.DocManagerCache.sysSettings) ? window.DocManagerCache.sysSettings : [];
  const freqSetting = sysSettings.find(s => s.Setting_Name === 'Target_Frequency' || s.Name === 'Target_Frequency');
  const freqValue = freqSetting ? (freqSetting.Setting_Value || freqSetting.Value || 'CYCLE') : 'CYCLE';
  
  const freqWordHeaderEN = freqValue.toUpperCase();
  const freqWordSubEN = freqValue.charAt(0).toUpperCase() + freqValue.slice(1).toLowerCase();
  
  const freqWordTH = freqValue.toUpperCase() === 'MONTH' ? 'เดือน' : (freqValue.toUpperCase() === 'YEAR' ? 'ปี' : 'รอบ');
  
  const subText = isEN ? `Visits / ${freqWordSubEN}` : `ครั้ง / ${freqWordTH}`;
  const editBtnText = isEN ? 'Edit' : 'แก้ไข';

  const unitSpan = document.getElementById('dynamicTargetUnitText');
  if (unitSpan) {
      unitSpan.innerHTML = '';
  }
  const baseSpan = document.querySelector('[data-i18n="th_target_base"]');
  if (baseSpan) {
      baseSpan.innerText = isEN ? 'TARGET' : 'เป้าหมาย';
  }

  // 🌟 1. ดึงข้อมูล Period (รอบเวลา) ปัจจุบันที่ถูกเลือก เพื่อเอาวันที่เริ่มต้นและสิ้นสุดไปคำนวณ
  let currentPeriodLabel = "C4 (Oct-Dec)"; 
  let pStartMonth = 10, pEndMonth = 12, pYear = new Date().getFullYear(); 

  if (window.targetPeriodsList && window.targetPeriodsList.length > 0 && window.currentTargetPeriodIndex !== undefined) {
      const p = window.targetPeriodsList[window.currentTargetPeriodIndex];
      if (p) {
          pYear = p.year || pYear;
          if (p.startMonth && p.endMonth) {
              pStartMonth = p.startMonth;
              pEndMonth = p.endMonth;
          }

          currentPeriodLabel = typeof window.getLocalPeriodLabel === 'function' ? window.getLocalPeriodLabel(p.label, isEN) : p.label;
          currentPeriodLabel = currentPeriodLabel.replace('Cycle ', 'C').replace('Quarter ', 'Q').replace('รอบการประเมินที่ ', 'C').replace('ไตรมาสที่ ', 'Q');
      }
  }

  // 🌟 2. ดึงประวัติการเยี่ยมทั้งหมดของหมอคนปัจจุบัน แล้วกรองเอาเฉพาะ "Submitted"
  const allVisits = window.globalCurrentDoctorVisits || [];
  const allVisitProducts = window.globalCurrentDoctorVisitProducts || [];
  
  const visitsInPeriod = allVisits.filter(v => {
      // กรองเฉพาะสถานะ Submitted
      if (String(v.Status || '').trim() !== 'Submitted') return false;

      if (!v.Visit_Date) return false;
      const vDate = new Date(v.Visit_Date);
      const vMonth = vDate.getMonth() + 1; // 1-12
      const vYear = vDate.getFullYear();
      
      return (vYear === pYear && vMonth >= pStartMonth && vMonth <= pEndMonth);
  });

  const visitIdsInPeriod = visitsInPeriod.map(v => String(v.Visit_ID));

  if(!Array.isArray(ratings) || ratings.length === 0) {
      const noDataMsg = isEN ? 'No target visits found. Click "Add Product"' : 'ไม่มีข้อมูลเป้าหมายเข้าพบ กรุณากด "เพิ่มผลิตภัณฑ์"';
      tbody.innerHTML = `<tr class="no-data"><td colspan="7" class="text-center text-muted py-4">${noDataMsg}</td></tr>`;
      return;
  }

  let html = '';
  const availableProducts = (typeof window.getScopedDoctorTeamProducts === 'function') ? window.getScopedDoctorTeamProducts() : (window.globalProducts || []);

  ratings.forEach((item, index) => {
    const prodObj = availableProducts.find(p => String(p.Product_ID) === String(item.Product_ID)) || (window._docProdMasterIndex && window._docProdMasterIndex[String(item.Product_ID).trim().toLowerCase()]);
    const productName = prodObj ? (prodObj.Product || prodObj.Product_Name || prodObj.Product_TH) : (item.Product_ID || '-');

    let clsColor = 'bg-secondary-subtle text-secondary';
    if (item.Classification === 'A') clsColor = 'bg-danger-subtle text-danger';
    else if (item.Classification === 'B') clsColor = 'bg-warning-subtle text-warning-emphasis';
    else if (item.Classification === 'C') clsColor = 'bg-primary-subtle text-primary';
    else if (item.Classification === 'D') clsColor = 'bg-success-subtle text-success';

    const targetVal = (item.Target !== null && item.Target !== undefined && !isNaN(parseInt(item.Target))) ? parseInt(item.Target) : 0;
    
    // 🌟 3. นับจำนวนการเยี่ยม (Actual Visits) แบบอัตโนมัติจาก Visit Products
    let actualVisits = 0;
    const targetProdId = String(item.Product_ID).toLowerCase().trim();
    
    allVisitProducts.forEach(vp => {
        if (visitIdsInPeriod.includes(String(vp.Visit_ID)) && String(vp.Product_ID).toLowerCase().trim() === targetProdId) {
            actualVisits++;
        }
    });

    // 🌟 4. คำนวณเปอร์เซ็นต์และตั้งค่าสี Progress แบบพรีเมียม
    let progressPercent = 0;
    let progressBarStyle = 'background-color: #cbd5e1;'; // สีเทาตั้งต้น
    let textColor = 'text-secondary'; // สีตัวเลข
    
    if (targetVal > 0) {
      progressPercent = Math.min((actualVisits / targetVal) * 100, 100);
      
      if (progressPercent > 0 && progressPercent < 100) {
          progressBarStyle = 'background: linear-gradient(90deg, #0d6efd 0%, #38bdf8 100%);'; // สีฟ้าไล่เฉด
          textColor = 'text-primary';
      } else if (progressPercent >= 100) {
          progressBarStyle = 'background: linear-gradient(90deg, #16a34a 0%, #4ade80 100%);'; // สีเขียวไล่เฉด
          textColor = 'text-success';
      }
    }

    const targetDisplay = targetVal > 0 ? targetVal : '-';
    const progressDisplay = targetVal > 0 
      ? `<span class="fw-bolder ${textColor} fs-5">${actualVisits}</span> <span class="text-muted small fw-semibold ms-1">/ ${targetVal}</span>` 
      : `<span class="text-muted small fw-medium">- / -</span>`;

    html += `
      <tr id="row-target-read-${index}" class="align-middle text-center bg-white">
        <td class="text-start ps-4 fw-bold text-dark">${productName}</td>
        <td><span class="badge bg-light text-secondary border px-3 py-2 shadow-xs" style="width: 90px;">${item.Adoption || '-'}</span></td>
        <td><span class="badge bg-light text-secondary border px-3 py-2 shadow-xs" style="width: 90px;">${item.Potential || '-'}</span></td>
        <td><span class="badge ${clsColor} fw-bolder px-3 py-2 shadow-xs" style="min-width: 45px; font-size: 0.9rem;">${item.Classification || '-'}</span></td>
        <td>
          <span class="fw-bolder text-dark fs-5">${targetDisplay}</span> 
          ${targetVal > 0 ? `<span class="text-muted d-block" style="font-size: 0.65rem; margin-top: -3px;">${subText}</span>` : ''}
        </td>
        
        <td class="align-middle px-3" style="width: 22%;">
          <div class="d-flex justify-content-between align-items-end mb-2">
            <span class="badge bg-white border text-secondary shadow-xs px-2 py-1" style="font-size: 0.65rem; border-radius: 6px;">
              <i class="fa-regular fa-calendar text-primary me-1"></i> ${currentPeriodLabel}
            </span>
            <div class="text-end" style="line-height: 1;">
              ${progressDisplay}
            </div>
          </div>
          <!-- กรอบหลอดสี #e2e8f0 ให้ตัดกับพื้นหลังขาว -->
          <div class="progress shadow-none" style="height: 8px; border-radius: 12px; background-color: #e2e8f0; box-shadow: inset 0 1px 2px rgba(0,0,0,0.05) !important;">
            <div class="progress-bar" role="progressbar" style="width: ${progressPercent}%; border-radius: 12px; transition: width 0.8s ease-in-out; ${progressBarStyle}"></div>
          </div>
        </td>

        <td>
          <div class="d-flex gap-2 justify-content-center align-items-center">
            <button class="btn btn-sm btn-light border text-primary rounded-pill px-3 fw-bold shadow-xs" onclick="window.toggleDocTargetEdit('${index}', true)">
              <i class="fa-solid fa-pen me-2"></i>${editBtnText}
            </button>
            <button class="btn btn-sm btn-light border text-danger rounded-circle shadow-xs d-flex align-items-center justify-content-center transition-all hover-bg-danger" 
                    style="width: 30px; height: 30px; padding: 0;" 
                    onclick="window.deleteTargetCallRow('${item.Product_ID}', '${productName}')" title="Delete">
              <i class="fa-solid fa-trash-can" style="font-size: 0.85rem;"></i>
            </button>
          </div>
        </td>
      </tr>
    `;

    html += `
      <tr id="row-target-edit-${index}" class="align-middle text-center d-none editing-row border-start border-primary border-4" style="background-color: #f8fafc;">
        <td class="text-start ps-4"><select id="edit-prod-${index}" class="rating-product target-product-ts" style="width: 100%;" disabled><option value="${item.Product_ID}" selected>${productName}</option></select></td>
        <td><select class="form-select form-select-sm shadow-xs fw-medium border-primary mx-auto rating-adopt" id="edit-adopt-${index}" onchange="window.triggerCalcTarget(this)" style="max-width: 120px; border-radius: 6px;"><option value="High" ${item.Adoption === 'High' ? 'selected' : ''}>High</option><option value="Medium" ${item.Adoption === 'Medium' ? 'selected' : ''}>Medium</option><option value="Low" ${item.Adoption === 'Low' ? 'selected' : ''}>Low</option></select></td>
        <td><select class="form-select form-select-sm shadow-xs fw-medium border-primary mx-auto rating-pot" id="edit-pot-${index}" onchange="window.triggerCalcTarget(this)" style="max-width: 120px; border-radius: 6px;"><option value="High" ${item.Potential === 'High' ? 'selected' : ''}>High</option><option value="Medium" ${item.Potential === 'Medium' ? 'selected' : ''}>Medium</option><option value="Low" ${item.Potential === 'Low' ? 'selected' : ''}>Low</option></select></td>
        <td><input type="text" class="form-control form-control-sm text-center rating-class fw-bold text-primary shadow-none mx-auto" value="${item.Classification || ''}" readonly style="background-color:#e9ecef; max-width: 80px; border-radius: 6px;"></td>
        <td><input type="number" class="form-control form-control-sm text-center rating-target fw-bold text-success shadow-none mx-auto" value="${item.Target !== undefined && item.Target !== null ? item.Target : ''}" readonly style="background-color:#e9ecef; max-width: 80px; border-radius: 6px;"></td>
        
        <!-- 🌟 เพิ่ม <td> ว่างๆ ให้ตรงกับคอลัมน์ PROGRESS -->
        <td></td>

        <td><div class="d-flex gap-2 justify-content-center"><button class="btn btn-sm btn-light border rounded-circle text-muted shadow-xs" style="width: 30px; height: 30px; padding: 0;" onclick="window.toggleDocTargetEdit('${index}', false)" title="Cancel"><i class="fa-solid fa-xmark"></i></button><button class="btn btn-sm btn-success rounded-pill px-3 fw-bold shadow-xs" onclick="window.saveTargetCallRow(this)"><i class="fa-solid fa-floppy-disk me-2"></i>Save</button></div></td>
      </tr>
    `;
  });

  tbody.innerHTML = html;

  setTimeout(() => {
    const productSelects = document.querySelectorAll('.target-product-ts');
    productSelects.forEach(select => {
      if (select.tomselect) select.tomselect.destroy();
      new TomSelect(select, { maxItems: 1, create: false, controlInput: null });
    });
  }, 100);
};

// =========================================================
// 🌟 ดึงค่า Frequency จาก Settings มาแสดงที่หัวตารางอัตโนมัติ
// =========================================================
const unitSpan = document.getElementById('dynamicTargetUnitText');
if (unitSpan) {
    // สมมติว่าค่าใน Database Setting ชื่อ 'Target_Frequency' (เปลี่ยนชื่อให้ตรงกับตาราง Setting ของคุณได้เลย)
    const sysSettings = (window.DocManagerCache && window.DocManagerCache.sysSettings) ? window.DocManagerCache.sysSettings : [];
    const freqSetting = sysSettings.find(s => s.Setting_Name === 'Target_Frequency' || s.Name === 'Target_Frequency');
    
    // ถ้าไม่มีค่าใน Setting ให้ Default เป็น 'CYCLE' ไว้ก่อน
    const freqValue = freqSetting ? (freqSetting.Setting_Value || freqSetting.Value || 'CYCLE') : 'CYCLE';
    
    // แปลภาษาให้ตรงกับ Frequency ปัจจุบัน
    const unitTextEN = `(VISITS / ${freqValue.toUpperCase()})`;
    let unitTextTH = '(ครั้ง / รอบ)';
    if (freqValue.toUpperCase() === 'MONTH') unitTextTH = '(ครั้ง / เดือน)';
    else if (freqValue.toUpperCase() === 'YEAR') unitTextTH = '(ครั้ง / ปี)';

    unitSpan.innerText = appLang === 'en' ? unitTextEN : unitTextTH;
}

// 🌟 สลับแสดงผล Read-Only <-> Edit
window.toggleDocTargetEdit = function(index, isEdit) {
  const readRow = document.getElementById(`row-target-read-${index}`);
  const editRow = document.getElementById(`row-target-edit-${index}`);
  
  if (isEdit) {
    if (readRow) readRow.classList.add('d-none');
    if (editRow) editRow.classList.remove('d-none');
  } else {
    if (readRow) readRow.classList.remove('d-none');
    if (editRow) editRow.classList.add('d-none');
  }
};

window.getSelectedRatingProductIds = function(excludeSelectId = null) {
  const tbody = document.getElementById('ratingTableBody');
  if (!tbody) return [];
  
  const productSelects = tbody.querySelectorAll('.rating-product');
  const selectedIds = [];
  
  productSelects.forEach(select => {
    if (excludeSelectId && select.id === excludeSelectId) return;
    const val = select.value;
    if (val && val.trim() !== '') {
      selectedIds.push(val.trim());
    }
  });
  
  return selectedIds;
};

window.triggerCalcTarget = function(element) {
  const tr = element.closest('tr');
  if (!tr) return;

  const prodSelect = tr.querySelector('.rating-product');
  const adoptSelect = tr.querySelector('.rating-adopt');
  const potSelect = tr.querySelector('.rating-pot');

  const prodId = prodSelect ? prodSelect.value : '';
  const adopt = adoptSelect ? adoptSelect.value : '';
  const pot = potSelect ? potSelect.value : '';
  
  const classInput = tr.querySelector('.rating-class');
  const targetInput = tr.querySelector('.rating-target');
  
  let calcClass = "";

  if (adopt && pot) {
      const matrixData = window.globalMatrixData || (window.DocManagerCache ? window.DocManagerCache.matrixData : []) || [];
      const matrixRow = matrixData.find(m => String(m.Adoption || m.adoption).trim().toLowerCase() === String(adopt).trim().toLowerCase() && 
                                             String(m.Potential || m.potential).trim().toLowerCase() === String(pot).trim().toLowerCase());
      if (matrixRow) {
          calcClass = matrixRow.Classification || matrixRow.classification || "";
      }
  }
  if (classInput) classInput.value = calcClass;

  if (prodId && calcClass) {
      const targetData = window.globalTargetData || (window.DocManagerCache ? window.DocManagerCache.targetData : []) || [];
      const targetRow = targetData.find(t => 
          String(t.Product_ID || t.product_id).trim() === String(prodId).trim() && 
          String(t.Classification || t.classification).trim().toLowerCase() === String(calcClass).trim().toLowerCase()
      );
      if (targetInput) targetInput.value = targetRow ? (targetRow.Target !== undefined ? targetRow.Target : (targetRow.target !== undefined ? targetRow.target : "")) : "";
  } else {
      if (targetInput) targetInput.value = "";
  }
};

window.addNewRatingRow = function() {
  const tbody = document.getElementById('ratingTableBody');
  if (!tbody) return;
  
  const availableProducts = (typeof window.getScopedDoctorTeamProducts === 'function') ? window.getScopedDoctorTeamProducts() : (window.globalProducts || []);
  const usedIds = window.getSelectedRatingProductIds();
  const remainingProducts = availableProducts.filter(p => !usedIds.includes(String(p.Product_ID)));

  if (availableProducts.length > 0 && remainingProducts.length === 0) {
    const appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
    const msgAllSelected = appLang === 'en' 
      ? 'All available products have already been added to Target Call.' 
      : 'เลือกผลิตภัณฑ์ที่มีสิทธิ์ทั้งหมดครบเรียบร้อยแล้ว';
    if (window.showToast) window.showToast(msgAllSelected, "warning");
    else window.customAlert(msgAllSelected, "warning");
    return;
  }

  const noData = tbody.querySelector('.no-data');
  if(noData) {
      noData.remove();
  }
  window.addRatingRowHTML('', '', '', '', '');
};

window.addRatingRowHTML = function(prodId, adopt, pot, cls, tgt) {
  const tbody = document.getElementById('ratingTableBody');
  if (!tbody) return;
  const tr = document.createElement('tr');
  const selectId = 'tgt_prod_' + Math.random().toString(36).substr(2, 9);
  const adoptId = 'tgt_adopt_' + Math.random().toString(36).substr(2, 9);
  const potId = 'tgt_pot_' + Math.random().toString(36).substr(2, 9);

  var uRole = (window.globalCurrentUserRole || '').toUpperCase();
  var isPowerUser = ['ADMIN', 'EXECUTIVE', 'SYSTEM ADMIN'].indexOf(uRole) !== -1;
  const canEdit = isPowerUser || !window.globalRatingIsLocked;
  const disabledAttr = canEdit ? '' : 'disabled';

  const appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';

  const availableProducts = (typeof window.getScopedDoctorTeamProducts === 'function') ? window.getScopedDoctorTeamProducts() : (window.globalProducts || []);
  const usedProductIds = window.getSelectedRatingProductIds(selectId);
  
  const selectProdText = appLang === 'en' ? 'Select Product' : 'เลือกผลิตภัณฑ์';
  const selectOptText = appLang === 'en' ? 'Select' : 'เลือก';

  let prodOpts = `<option value="">${selectProdText}</option>`;
  availableProducts.forEach(p => {
      const isCurrentSelected = String(p.Product_ID) === String(prodId);
      const isAlreadyUsed = usedProductIds.includes(String(p.Product_ID));
      
      if (isCurrentSelected || !isAlreadyUsed) {
        const sel = isCurrentSelected ? 'selected' : '';
        prodOpts += `<option value="${p.Product_ID}" ${sel}>${p.Product}</option>`; 
      }
  });

  let adoptOpts = `<option value="">${selectOptText}</option>`;
  window.getIndexValues('Adoption').forEach(a => {
      const sel = a === adopt ? 'selected' : '';
      adoptOpts += `<option value="${a}" ${sel}>${a}</option>`;
  });

  let potOpts = `<option value="">${selectOptText}</option>`;
  window.getIndexValues('Potential').forEach(p => {
      const sel = p === pot ? 'selected' : '';
      potOpts += `<option value="${p}" ${sel}>${p}</option>`;
  });

  const saveBtnText = appLang === 'en' ? 'Save' : 'บันทึก';
  const lockedText = appLang === 'en' ? 'Locked' : 'ถูกล็อก';

  let actionHtml = '';
  if (canEdit) {
      actionHtml = `<button class="btn btn-sm btn-premium-primary fw-bold px-3" onclick="window.saveTargetCallRow(this)"><i class="fa-solid fa-floppy-disk me-1"></i> ${saveBtnText}</button>`;
  } else {
      actionHtml = `<span class="badge badge-soft-secondary"><i class="fa-solid fa-lock me-1"></i> ${lockedText}</span>`;
  }

  tr.innerHTML = `
      <td>
          <select class="form-select form-select-sm rating-product border-primary shadow-none" id="${selectId}" ${disabledAttr} style="min-height: 38px; border-radius: 8px;">
              ${prodOpts}
          </select>
      </td>
      <td>
          <select class="form-select form-select-sm rating-adopt border-secondary shadow-none" id="${adoptId}" ${disabledAttr} onchange="window.triggerCalcTarget(this)" style="min-height: 38px; border-radius: 8px;">
              ${adoptOpts}
          </select>
      </td>
      <td>
          <select class="form-select form-select-sm rating-pot border-secondary shadow-none" id="${potId}" ${disabledAttr} onchange="window.triggerCalcTarget(this)" style="min-height: 38px; border-radius: 8px;">
              ${potOpts}
          </select>
      </td>
      <td>
          <input type="text" class="form-control form-control-sm text-center rating-class fw-bold text-primary shadow-none" value="${cls}" readonly style="background-color:#e9ecef; min-height: 38px; border-radius: 8px;">
      </td>
      <td>
          <input type="number" class="form-control form-control-sm text-center rating-target fw-bold text-success shadow-none" value="${tgt}" readonly style="background-color:#e9ecef; min-height: 38px; border-radius: 8px;">
      </td>
      <td class="text-center">
          ${actionHtml}
      </td>
  `;
  tbody.appendChild(tr);

  if (!disabledAttr && typeof TomSelect !== 'undefined') {
      const tsProd = new TomSelect(`#${selectId}`, { 
        maxItems: 1,         
        controlInput: null,  
        create: false, 
        placeholder: selectProdText, 
        allowEmptyOption: true, 
        dropdownParent: 'body' 
      });

      tsProd.on('change', function() { 
        window.triggerCalcTarget(document.getElementById(selectId)); 
      });
  }
};

 window.saveTargetCallRow = async function(btn) {
  const tr = btn.closest('tr');
  const appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  const isEN = String(appLang).toLowerCase().includes('en');
  
  const selectEl = tr.querySelector('.rating-product');
  const selectedProductId = selectEl ? selectEl.value : '';
  
  const adoptEl = tr.querySelector('.rating-adopt');
  const potEl = tr.querySelector('.rating-pot');
  const classEl = tr.querySelector('.rating-class');
  const targetEl = tr.querySelector('.rating-target');

  const adoptVal = adoptEl ? adoptEl.value : '';
  const potVal = potEl ? potEl.value : '';
  const classificationValue = classEl ? (classEl.value || classEl.innerText) : '';
  const targetValue = targetEl ? (targetEl.value || targetEl.innerText) : 0;

  if(!selectedProductId || !adoptVal || !potVal) {
      const errMsg = isEN ? "❌ Missing fields: Product, Adoption or Potential." : "❌ กรุณากรอกข้อมูลให้ครบถ้วน: ผลิตภัณฑ์, Adoption หรือ Potential";
      window.customAlert(errMsg, "error");
      return;
  }

  // ตรวจสอบการเลือกผลิตภัณฑ์ซ้ำ
  const usedProductIds = (typeof window.getSelectedRatingProductIds === 'function') 
    ? window.getSelectedRatingProductIds(selectEl ? selectEl.id : null) 
    : [];

  if (usedProductIds.includes(String(selectedProductId))) {
      const pObj = (window.globalTeamProducts || window.globalProducts || []).find(p => String(p.Product_ID) === String(selectedProductId));
      const productName = pObj ? (pObj.Product || pObj.Product_TH) : selectedProductId;
      
      const duplicateMsg = isEN
        ? `❌ Duplicate Product! "${productName}" is already added in another row.`
        : `❌ ผลิตภัณฑ์ซ้ำ! "${productName}" มีการประเมินอยู่แล้วในแถวอื่น กรุณาเลือกผลิตภัณฑ์ใหม่`;
      
      if (window.showToast) window.showToast(duplicateMsg, "error");
      else window.customAlert(duplicateMsg, "error");
      return;
  }

  // แสดง Spinner ที่ปุ่มขณะกำลังเซฟ
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin me-1"></i> Saving...';

  let crmUser = null; 
  try { crmUser = JSON.parse(sessionStorage.getItem('crmUser')); } catch(err) {}
  const whoUpdated = crmUser ? (crmUser.Email || crmUser.Rep_Name || "User") : "User";
  const docId = window.currentTargetDocId;

  const payload = {
      Doc_ID: docId,
      Product_ID: selectedProductId,
      Adoption: adoptVal,
      Potential: potVal,
      Classification: classificationValue,
      Target: targetValue ? parseInt(targetValue, 10) : 0,
      Whoupdated: whoUpdated, 
      Whenupdated: new Date().toISOString()
  };

  try {
      const sb = window.supabaseClient || window.supabase;
      const { error } = await sb.from('Rating').upsert(payload, { onConflict: 'Doc_ID, Product_ID' });
      if (error) throw error;

      // แจ้งเตือนความสำเร็จ
      const savedToastMsg = isEN ? 'Target saved successfully!' : 'บันทึกข้อมูลเรียบร้อยแล้ว!';
      if (typeof window.showToast === 'function') {
        window.showToast(savedToastMsg, "success");
      }

      // 🌟 สั่งรีโหลดตารางเพื่อสลับกลับเป็น Read-Only Mode ทันที!
      if (typeof window.loadDoctorRatings === 'function') {
        await window.loadDoctorRatings(docId);
      } else if (typeof window.openViewDoctorProfile === 'function') {
        await window.openViewDoctorProfile(docId);
      }

  } catch(err) {
      console.error("Save Rating Error:", err);
      const saveBtnText = isEN ? 'Save' : 'บันทึก';
      window.customAlert("Save failed: " + err.message, "error");
      btn.disabled = false;
      btn.innerHTML = `<i class="fa-solid fa-floppy-disk me-1"></i> ${saveBtnText}`;
  }
};

window.goToQuickAddCall = function() {
  const docId = window.currentTargetDocId;
  if (!docId) return;
  if (typeof window.goToQuickAddCallForDoc === 'function') {
    window.goToQuickAddCallForDoc(docId);
    return;
  }
  sessionStorage.setItem('returnToDocId', docId);
  if (typeof window.loadComponent === 'function') window.loadComponent('visit');
};

// ✨ v7.33 Bind Escape key to return smoothly from Doctor Profile / Add / Edit views
if (!window._cxDocDetailEscBound) {
  window._cxDocDetailEscBound = true;
  document.addEventListener('keydown', function(e) {
    if (e.key !== 'Escape') return;
    const docPage = document.getElementById('view_page_doctor');
    if (docPage && (docPage.classList.contains('d-none') || docPage.style.display === 'none')) return;
    if (document.querySelector('.modal.show, .flatpickr-calendar.open, .ts-dropdown[style*="block"], .dropdown-menu.show')) return;
    const ae = document.activeElement;
    if (ae && ae.closest && ae.closest('.ts-wrapper.dropdown-active')) return;

    const addV = document.getElementById('doctorAddView');
    const editV = document.getElementById('doctorEditView');
    const profV = document.getElementById('doctorProfileView');
    if ((addV && !addV.classList.contains('d-none')) || (editV && !editV.classList.contains('d-none'))) {
      e.preventDefault();
      if (typeof window.cancelDoctorForm === 'function') window.cancelDoctorForm();
    } else if (profV && !profV.classList.contains('d-none')) {
      e.preventDefault();
      if (typeof window.goBackFromDoctorProfile === 'function') window.goBackFromDoctorProfile();
    }
  });
}

 // ==========================================
// 🚀 INITIALIZATION ENGINE & LISTENERS
// ==========================================

// ==========================================
// ✨ v7.19 DOCTORS LOADING TEXT, LAST VISIT, QUICK +VISIT & RESET PILL
// ==========================================
window.syncDocLoadingText = function() {
  const appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  const isEN = (appLang === 'en');
  const lTitle = document.getElementById('docLoadingTitleText');
  const lDesc = document.getElementById('docLoadingDescText');
  if (lTitle) {
    lTitle.removeAttribute('data-i18n');
    lTitle.textContent = isEN ? 'Loading doctors...' : 'กำลังโหลดข้อมูลแพทย์...';
  }
  if (lDesc) {
    lDesc.removeAttribute('data-i18n');
    lDesc.textContent = isEN
      ? 'Checking access rights and retrieving doctor profiles.'
      : 'กำลังตรวจสอบสิทธิ์และดึงข้อมูลแพทย์...';
  }
};

window.getDoctorTotalActiveFilterCount = function() {
  const searchVal = document.getElementById('smartDocSearchInput') ? document.getElementById('smartDocSearchInput').value.trim() : '';
  const hcpEl = document.getElementById('filterDocHcpType');
  const specEl = document.getElementById('filterDocSpecialty');
  const typeEl = document.getElementById('filterDocType');
  const hcpVal = hcpEl && hcpEl.tomselect ? hcpEl.tomselect.getValue() : [];
  const specVal = specEl && specEl.tomselect ? specEl.tomselect.getValue() : [];
  const typeVal = typeEl && typeEl.tomselect ? typeEl.tomselect.getValue() : [];
  const hcpCnt = (Array.isArray(hcpVal) ? hcpVal.filter(Boolean).length : (hcpVal ? 1 : 0));
  const specCnt = (Array.isArray(specVal) ? specVal.filter(Boolean).length : (specVal ? 1 : 0));
  const typeCnt = (Array.isArray(typeVal) ? typeVal.filter(Boolean).length : (typeVal ? 1 : 0));
  const statusCnt = window.docStatusFilter ? 1 : 0;
  const consentCnt = window.docConsentFilter ? 1 : 0;
  const recencyCnt = window.docVisitRecencyFilter ? 1 : 0;
  const colCnt = (typeof window.getActiveCxFilterCount === 'function') ? window.getActiveCxFilterCount('doctors') : 0;
  return (searchVal ? 1 : 0) + hcpCnt + specCnt + typeCnt + statusCnt + consentCnt + recencyCnt + colCnt;
};

window.syncDoctorResetBtn = function() {
  const btn = document.querySelector('#doctorFilterZoneGroup .cx-btn-clear-flt, #doctorFilterZoneGroup button[onclick*="clearDoctorFilters"]');
  if (!btn) return;
  const appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  const isEN = (appLang === 'en');
  const totalCnt = window.getDoctorTotalActiveFilterCount();

  btn.classList.add('cx-btn-doc-reset');
  const desiredHtml = '<i class="fa-solid fa-rotate-left"></i><span>' + (isEN ? 'Reset' : 'ล้างค่า') + '</span>';
  if (btn.dataset.cxResetLang !== appLang || !btn.querySelector('.fa-rotate-left')) {
    btn.removeAttribute('data-i18n');
    btn.innerHTML = desiredHtml;
    btn.dataset.cxResetLang = appLang;
  }
  const tip = isEN
    ? `Reset all filters (${totalCnt} active)`
    : `ล้างตัวกรองทั้งหมด (${totalCnt} รายการ)`;
  btn.setAttribute('title', tip);
  btn.setAttribute('aria-label', tip);
  btn.classList.toggle('d-none', totalCnt === 0);
};

window.formatDoctorLastVisitHtml = function(rawDateStr, appLang) {
  const isEN = (appLang === 'en');
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  if (rawDateStr === undefined) {
    return '<span class="cx-lv-loading">...</span>';
  }
  if (!rawDateStr) {
    const emptyTip = isEN ? 'No submitted visit yet' : 'ยังไม่มีประวัติเข้าพบที่ส่งแล้ว';
    return `<span class="cx-lv-rel is-none" title="${esc(emptyTip)}">&mdash;</span>`;
  }
  const ymd = String(rawDateStr).split('T')[0];
  const parts = ymd.split('-');
  if (parts.length !== 3) {
    return `<span class="cx-lv-rel is-none">${esc(ymd)}</span>`;
  }
  const yr = parseInt(parts[0], 10);
  const mo = parseInt(parts[1], 10);
  const dy = parseInt(parts[2], 10);
  const visitDt = new Date(yr, mo - 1, dy);
  const now = new Date();
  const todayDt = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((todayDt.getTime() - visitDt.getTime()) / 86400000);
  const shortDate = `${String(dy).padStart(2, '0')}/${String(mo).padStart(2, '0')}/${String(yr).slice(-2)}`;
  const fullDate = `${String(dy).padStart(2, '0')}/${String(mo).padStart(2, '0')}/${yr}`;

  if (diffDays < 0) {
    const tipF = isEN ? `Submitted visit date: ${fullDate}` : `วันที่บันทึกเยี่ยม: ${fullDate}`;
    return `<div class="cx-lv-cell" title="${esc(tipF)}"><span class="cx-lv-rel is-future">${shortDate}</span></div>`;
  }

  let relTxt = '';
  let cls = 'is-fresh';
  if (diffDays === 0) {
    relTxt = isEN ? 'Today' : 'วันนี้';
    cls = 'is-fresh';
  } else if (diffDays === 1) {
    relTxt = isEN ? 'Yesterday' : 'เมื่อวาน';
    cls = 'is-fresh';
  } else if (diffDays <= 30) {
    relTxt = isEN ? `${diffDays}d ago` : `${diffDays} วันก่อน`;
    cls = 'is-fresh';
  } else if (diffDays <= 60) {
    relTxt = isEN ? `${diffDays}d ago` : `${diffDays} วันก่อน`;
    cls = 'is-warm';
  } else {
    if (diffDays >= 365) {
      const m = Math.floor(diffDays / 30);
      relTxt = isEN ? `${m}mo ago` : `${m} ด.ก่อน`;
    } else {
      relTxt = isEN ? `${diffDays}d ago` : `${diffDays} วันก่อน`;
    }
    cls = 'is-overdue';
  }

  const tip = isEN
    ? `Last submitted visit: ${fullDate} (${diffDays} days ago)`
    : `เข้าพบล่าสุด (ส่งแล้ว): ${fullDate} (${diffDays} วันที่แล้ว)`;
  return `<div class="cx-lv-cell" title="${esc(tip)}"><span class="cx-lv-rel ${cls}">${relTxt}</span><span class="cx-lv-date">${shortDate}</span></div>`;
};

window.fetchDoctorsLastVisitBatch = async function(docRows) {
  if (!Array.isArray(docRows) || docRows.length === 0) return;
  const sb = window.supabaseClient || window.supabase;
  if (!sb) return;

  let crmUser = null;
  try { crmUser = JSON.parse(sessionStorage.getItem('crmUser')); } catch (e) {}
  const myRepId = crmUser ? String(crmUser.Rep_ID || crmUser.id || crmUser.User_ID || '').trim() : '';

  window.DocManagerCache = window.DocManagerCache || {};
  if (window.DocManagerCache.lastVisitOwnerId !== myRepId || !window.DocManagerCache.lastVisitMap) {
    window.DocManagerCache.lastVisitOwnerId = myRepId;
    window.DocManagerCache.lastVisitMap = {};
  }
  const lvMap = window.DocManagerCache.lastVisitMap;

  const missingIds = [];
  docRows.forEach(d => {
    const id = String(d.Doc_ID || d.id || '').trim();
    if (id && !(id.toLowerCase() in lvMap)) missingIds.push(id);
  });

  const paintCells = () => {
    const appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
    document.querySelectorAll('#doctorTableBody td[data-cx-lv-doc]').forEach(td => {
      const k = String(td.getAttribute('data-cx-lv-doc') || '').toLowerCase();
      if (k in lvMap) {
        td.innerHTML = window.formatDoctorLastVisitHtml(lvMap[k], appLang);
      }
    });
  };

  if (missingIds.length === 0) {
    paintCells();
    return;
  }

  window._docLastVisitSeq = (window._docLastVisitSeq || 0) + 1;
  const mySeq = window._docLastVisitSeq;

  try {
    const isGlobal = !!window.myIsGlobalViewer;
    const allowedReps = Array.isArray(window.myAllowedRepIds) ? window.myAllowedRepIds.filter(Boolean) : [];
    const needClientRepFilter = (!isGlobal && !window.myIsSalesRole && allowedReps.length > 120);

    let q = sb.from('Visit_Logs')
      .select(needClientRepFilter ? 'Doc_ID, Visit_Date, Rep_ID' : 'Doc_ID, Visit_Date')
      .in('Doc_ID', missingIds)
      .eq('Status', 'Submitted')
      .order('Visit_Date', { ascending: false })
      .limit(1000);

    if (!isGlobal && window.myIsSalesRole && myRepId) {
      q = q.eq('Rep_ID', myRepId);
    } else if (!isGlobal && allowedReps.length > 0 && allowedReps.length <= 120) {
      q = q.in('Rep_ID', allowedReps);
    }

    const res = await q;
    if (mySeq !== window._docLastVisitSeq) return;

    const latest = {};
    missingIds.forEach(id => { latest[id.toLowerCase()] = null; });

    if (!res.error && Array.isArray(res.data)) {
      const allowedSet = needClientRepFilter ? new Set(allowedReps.map(r => String(r).trim().toLowerCase())) : null;
      res.data.forEach(row => {
        if (allowedSet && row.Rep_ID && !allowedSet.has(String(row.Rep_ID).trim().toLowerCase())) return;
        const dk = String(row.Doc_ID || '').trim().toLowerCase();
        const vd = row.Visit_Date ? String(row.Visit_Date).split('T')[0] : '';
        if (dk && vd && (!latest[dk] || vd > latest[dk])) {
          latest[dk] = vd;
        }
      });
    }

    Object.keys(latest).forEach(k => { lvMap[k] = latest[k]; });
    paintCells();
  } catch (err) {
    if (mySeq !== window._docLastVisitSeq) return;
    missingIds.forEach(id => {
      const dk = id.toLowerCase();
      if (!(dk in lvMap)) lvMap[dk] = null;
    });
    paintCells();
  }
};

window.goToQuickAddCallForDoc = async function(docId) {
  if (!docId) return;
  const dObj = (window.globalDoctors || []).find(x => String(x.Doc_ID || x.id) === String(docId));
  const enInput = document.getElementById('viewDocNameEn');
  const thInput = document.getElementById('viewDocNameTh');
  const snapObj = {
    Doc_ID: docId,
    Doc_Name: (dObj && dObj.Doc_Name) || (String(window.currentTargetDocId) === String(docId) && enInput && enInput.value !== '-' ? enInput.value : ''),
    Doc_Name_TH: (dObj && dObj.Doc_Name_TH) || (String(window.currentTargetDocId) === String(docId) && thInput && thInput.value !== '-' ? thInput.value : ''),
    Hospital_ID: (dObj && dObj.Hospital_ID) || ''
  };

  window._docIndex = window._docIndex || {};
  window._docIndex[String(docId)] = dObj || snapObj;
  window._docIndex[String(docId).toLowerCase()] = dObj || snapObj;
  try { sessionStorage.setItem('returnToDocSnapshot', JSON.stringify(snapObj)); } catch (e) {}
  sessionStorage.setItem('returnToDocId', docId);

  if (typeof window.loadComponent === 'function') {
    await window.loadComponent('visit');
  }

  if (typeof window.openAddVisitView === 'function' && document.getElementById('visitForm')) {
    await window.openAddVisitView();
    return;
  }

  let attempts = 0;
  const checkReady = setInterval(function() {
    attempts++;
    if (typeof window.openAddVisitView === 'function' && document.getElementById('visitForm')) {
      clearInterval(checkReady);
      window.openAddVisitView();
    } else if (attempts > 50) {
      clearInterval(checkReady);
    }
  }, 60);
};

window.initDoctorPage = async function(forceReload = false) {
  if (window._isDocInitRunning) return;

  const docViewEl = document.getElementById('doctorListView');
  
  window._isDocInitRunning = true;
  window.isDocInitialLoading = true;

  if (docViewEl) {
      if (typeof window.syncDocLoadingText === 'function') window.syncDocLoadingText();
      
      docViewEl.classList.add('is-loading');
  }

  if (typeof window.ensureDocV729KpiCardsDOM === 'function') window.ensureDocV729KpiCardsDOM();

  try {
    await window.loadIndexDropdowns(forceReload);

    // Pre-init TomSelect placeholders so raw <select multiple> boxes never flash
    const _specPre = document.getElementById('filterDocSpecialty');
    if (_specPre && !_specPre.tomselect && typeof window.renderFilterDropdowns === 'function') {
      window.renderFilterDropdowns([]);
    }

    await window.loadDoctors(true, false);
    
  } catch (err) {
    console.error("Init Doctors Failed:", err);
  } finally {
    window.isDocInitialLoading = false;
    window._isDocInitRunning = false;
    if (docViewEl) docViewEl.classList.remove('is-loading');
  }
};

 if (!window._isDocLangListenerAttached) {
  window.addEventListener('appLanguageChanged', function() {
    window.buildDocIndexes();
    if (typeof window.syncDocLoadingText === 'function') window.syncDocLoadingText();
    if (typeof window.syncDoctorResetBtn === 'function') window.syncDoctorResetBtn();

    if (window.DocManagerCache && window.DocManagerCache.validDocsData) {
      window.renderFilterDropdowns(window.DocManagerCache.validDocsData);
    }

    if (typeof window.renderDoctorTableServerSide === 'function' && window.globalDoctors.length > 0) {
      window.renderDoctorTableServerSide();
    }

    if (window.DocManagerCache && window.DocManagerCache.indexLoaded) {
      const appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
      const selectTitleText = (appLang === 'en') ? 'Select Title' : 'เลือกคำนำหน้า';
      const selectHcpText = (appLang === 'en') ? 'Select HCP Type' : 'เลือกประเภทบุคลากร';
      const selectSpecText = (appLang === 'en') ? 'Select Specialty' : 'เลือกความเชี่ยวชาญ';
      const selectTypeText = (appLang === 'en') ? 'Select Role / Influence' : 'เลือกบทบาท / อิทธิพล';

      if (typeof window.syncDocCustomFieldLabels === 'function') window.syncDocCustomFieldLabels();

      window.updateTomSelect('docTitle', window.getOptionsHtml('Title', selectTitleText), selectTitleText);
      window.updateTomSelect('editDocTitle', window.getOptionsHtml('Title', selectTitleText), selectTitleText);

      window.updateTomSelect('docHcpType', window.getOptionsHtml('HCP Type', selectHcpText), selectHcpText);
      window.updateTomSelect('editDocHcpType', window.getOptionsHtml('HCP Type', selectHcpText), selectHcpText);

      window.updateTomSelect('docSpecialty', window.getOptionsHtml('Specialty', selectSpecText), selectSpecText);
      window.updateTomSelect('editDocSpecialty', window.getOptionsHtml('Specialty', selectSpecText), selectSpecText);

      window.updateTomSelect('docType', window.getOptionsHtml('DoctorType', selectTypeText), selectTypeText);
      window.updateTomSelect('editDocType', window.getOptionsHtml('DoctorType', selectTypeText), selectTypeText);
    }
    
    const editToggle = document.getElementById('editDocStatusToggle');
    if (editToggle) {
      window.toggleDoctorStatusText(editToggle);
    }

    if (typeof window.syncDocCustomFieldLabels === 'function') window.syncDocCustomFieldLabels();

    ['workplaceContainerAdd', 'workplaceContainerEdit'].forEach(cid => {
      const wpC = document.getElementById(cid);
      if (wpC && wpC.querySelectorAll('.workplace-row').length > 0) {
        const rName = (cid === 'workplaceContainerEdit') ? 'primaryWpEdit' : 'primaryWpAdd';
        const wpData = window.extractWorkplaces(cid);
        if (wpData.length > 0) {
          window.clearWorkplaceContainer(cid);
          wpData.forEach(wp => window.addWorkplaceRow(cid, rName, wp.hospitalId, wp.isPrimary, wp.positionId || wp.position || ''));
        }
      }
    });

    const editView = document.getElementById('doctorEditView');
    const editDocIdEl = document.getElementById('editDocId');
    if (editView && !editView.classList.contains('d-none') && editDocIdEl && editDocIdEl.value) {
      window.checkPendingDCR(editDocIdEl.value);
    }

    const profileView = document.getElementById('doctorProfileView');
    if (profileView && !profileView.classList.contains('d-none') && window.currentTargetDocId) {
      window.openViewDoctorProfile(window.currentTargetDocId);
    }

    if (typeof window.initProfileVisitDatePicker === 'function') {
      window.initProfileVisitDatePicker();
    }
    if (typeof window.renderProfileVisitProductDropdown === 'function') {
      window.renderProfileVisitProductDropdown();
    }
    if (typeof window.filterAndRenderDoctorVisits === 'function') {
      window.filterAndRenderDoctorVisits();
    }
  });
  window._isDocLangListenerAttached = true;
}

window.getOptionsHtml = function(typeName, defaultText) {
  const typeObj = (window.DocManagerCache.indexTypes || []).find(t => {
    const name = (t.Name || '').toLowerCase().trim();
    const target = typeName.toLowerCase().trim();
    if (target === 'type' || target === 'doctortype') {
      return name === 'type' || name === 'doctortype' || name === 'doctor type' || name === 'doctor_type';
    }
    if (target === 'hcp type' || target === 'hcptype' || target === 'hcp_type') {
      return name === 'hcp type' || name === 'hcptype' || name === 'hcp_type';
    }
    if (target === 'hospital position' || target === 'hospitalposition' || target === 'position' || target === 'hospital_position') {
      return name === 'hospital position' || name === 'hospitalposition' || name === 'position' || name === 'hospital_position';
    }
    return name === target;
  });

  let html = defaultText ? `<option value="">${defaultText}</option>` : ''; 
  if (typeObj) {
    const appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
    const items = (window.DocManagerCache.indexes || []).filter(i => String(i.IndexType_ID) === String(typeObj.IndexType_ID));
    
    items.forEach(i => {
      const valDb = i.Index_ID || i.id || i.Value || i.value || '';
      
      let showText = i.Value || i.value || '';
      if (appLang === 'en') {
        showText = i.Value1 || i.value1 || i.Value_EN || i.value_en || i.Value || '';
      } else {
        showText = i.Value || i.value || i.Value_TH || i.value_th || '';
      }
      
      if (valDb) html += `<option value="${valDb}">${showText}</option>`;
    });
  }
  return html;
}; 

// ==========================================
// 🌟 1. ฟังก์ชันจัดการไฮไลท์กล่อง Primary (ใช้ร่วมกัน Add/Edit)
// ==========================================
window.updatePrimaryWorkplaceHighlight = function(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const rows = container.querySelectorAll('.workplace-row');
  rows.forEach(row => {
    const radio = row.querySelector('.primary-radio');
    const isPrim = !!(radio && radio.checked);
    row.classList.toggle('is-primary-card', isPrim);
    const icon = row.querySelector('.wp-icon');
    if (icon) {
      icon.classList.toggle('opacity-100', isPrim);
      icon.classList.toggle('opacity-50', !isPrim);
    }
  });
};

// =========================================================
// 🌟 ฟังก์ชันจัดการ Inline Clear Button สำหรับตัวกรองวันที่
// =========================================================

// 1. ฟังก์ชันเมื่อกดปุ่ม (✖) ในช่อง
window.clearVisitDateInline = function() {
  const dateInput = document.getElementById('visitHistoryDateFilter');
  const clearBtn = document.getElementById('clearDateFilterBtn');
  
  if (dateInput) {
    dateInput.value = ''; // เคลียร์ค่าตัวหนังสือ
    
    // 💡 ถ้าคุณใช้ปลั๊กอินอย่าง Flatpickr หรือ Daterangepicker ให้เคลียร์ผ่าน Instance ด้วย เช่น:
    if (dateInput._flatpickr) {
      dateInput._flatpickr.clear();
    }
  }
  
  // ซ่อนปุ่มกลับไป
  if (clearBtn) clearBtn.classList.add('d-none');
  
  // 🔄 สั่งให้ตารางอัปเดตข้อมูลใหม่ (เปลี่ยนชื่อฟังก์ชันให้ตรงกับที่คุณใช้ดึงข้อมูล Visit)
  if (typeof window.filterVisitHistory === 'function') {
    window.filterVisitHistory();
  }
};

// 2. ตัวดักจับเวลาผู้ใช้เลือกวันที่ (เพื่อให้ปุ่ม ✖ โผล่ขึ้นมา)
document.addEventListener('DOMContentLoaded', function() {
  const dateInput = document.getElementById('visitHistoryDateFilter');
  const clearBtn = document.getElementById('clearDateFilterBtn');
  
  if (dateInput && clearBtn) {
    // ดักตอนมีการเปลี่ยนค่า
    dateInput.addEventListener('change', function() {
      if (this.value.trim() !== '') {
        clearBtn.classList.remove('d-none'); // โชว์ปุ่ม
      } else {
        clearBtn.classList.add('d-none'); // ซ่อนปุ่ม
      }
    });

    // ดักตอนพิมพ์ (เผื่อผู้ใช้พิมพ์วันที่เอง)
    dateInput.addEventListener('input', function() {
      if (this.value.trim() !== '') {
        clearBtn.classList.remove('d-none');
      } else {
        clearBtn.classList.add('d-none');
      }
    });
  }
});

 // =========================================================
// 🗑️ ฟังก์ชันลบ Product ผ่าน Custom Pop-up Modal (เช็คภาษาเป๊ะ 100%)
// =========================================================
window.deleteTargetCallRow = function(productId, productName) {
  const rawLang = (typeof window.getCurrentAppLang === 'function') 
    ? window.getCurrentAppLang() 
    : (localStorage.getItem('appLang') || window.currentLang || 'th');
  const isEN = String(rawLang).toLowerCase().includes('en');

  const showProdName = (productName && productName !== 'undefined') ? productName : '';
  const isLocked = !!window.globalRatingIsLocked; // เช็คสถานะว่าล็อกหรือไม่

  // 1. กำหนดข้อความตามสถานะการล็อกของระบบ
  const titleText = isEN 
    ? (isLocked ? 'Confirm Deletion Request' : 'Confirm Target Deletion')
    : (isLocked ? 'ยืนยันการส่งคำขอลบเป้าหมาย' : 'ยืนยันการลบเป้าหมาย');

  const bodyText = isEN 
    ? (isLocked 
        ? `Are you sure you want to submit a DCR to DELETE the target${showProdName ? ` for "${showProdName}"` : ''}?` 
        : `Are you sure you want to DELETE the target${showProdName ? ` for "${showProdName}"` : ''}?`)
    : (isLocked 
        ? `คุณแน่ใจหรือไม่ว่าต้องการส่งคำขอ DCR เพื่อ "ลบเป้าหมาย"${showProdName ? ` ของผลิตภัณฑ์ "${showProdName}"` : ''}?` 
        : `คุณแน่ใจหรือไม่ว่าต้องการ "ลบเป้าหมาย"${showProdName ? ` ของผลิตภัณฑ์ "${showProdName}"` : ''}?`);
  
  const btnSubmitText = isEN 
    ? (isLocked ? 'Submit DCR' : 'Delete Target')
    : (isLocked ? 'ส่ง DCR ยืนยัน' : 'ลบเป้าหมาย');

  const btnCancelText = isEN ? 'Cancel' : 'ยกเลิก';

  // 2. แสดงผลข้อความลงใน Modal
  const modalTitle = document.getElementById('delModalTitle');
  const modalBody = document.getElementById('delModalBody');
  const btnConfirmText = document.getElementById('btnConfirmDeleteText');
  const modalCancelBtn = document.querySelector('#deleteTargetConfirmModal [data-i18n="btn_cancel"]');

  if (modalTitle) modalTitle.innerText = titleText;
  if (modalBody) modalBody.innerText = bodyText;
  if (btnConfirmText) btnConfirmText.innerText = btnSubmitText;
  if (modalCancelBtn) modalCancelBtn.innerText = btnCancelText;

  // 3. ผูก Event กดยืนยัน
  const confirmBtn = document.getElementById('btnConfirmDeleteTarget');
  if (confirmBtn) {
    const newConfirmBtn = confirmBtn.cloneNode(true);
    confirmBtn.parentNode.replaceChild(newConfirmBtn, confirmBtn);

    newConfirmBtn.addEventListener('click', async function() {
      const modalEl = document.getElementById('deleteTargetConfirmModal');
      const bsModal = bootstrap.Modal.getInstance(modalEl);
      if (bsModal) bsModal.hide();

      try {
        const docId = window.currentTargetDocId;
        if (!docId || !productId) throw new Error("Missing Doctor ID or Product ID");

        let crmUser = null; 
        try { crmUser = JSON.parse(sessionStorage.getItem('crmUser')); } catch(err) {}
        const whoUpdated = crmUser ? (crmUser.Email || crmUser.Rep_Name || "User") : "User";
        const sb = window.supabaseClient || window.supabase;

        // 🌟 🟢 กรณีที่ 1: ช่วง Unlocked -> ลบออกจากตาราง "Rating" ตรงๆ ทันที
        if (!isLocked) {
          const targetDocId = String(docId).trim();
          const targetProdId = String(productId).trim();

          const { error } = await sb.from('Rating')
            .delete()
            .eq('Doc_ID', targetDocId)
            .eq('Product_ID', targetProdId);

          if (error) throw error;

          if (typeof window.showToast === 'function') {
            window.showToast(isEN ? "Target deleted successfully!" : "ลบรายการเป้าหมายเรียบร้อยแล้ว!", "success");
          }

          // รีโหลดตาราง Target ใหม่ทันที
          if (typeof window.loadDoctorRatings === 'function') {
            window.loadDoctorRatings(docId);
          } else if (typeof window.openViewDoctorProfile === 'function') {
            window.openViewDoctorProfile(docId);
          }
          return;
        }

        // 🌟 🔴 กรณีที่ 2: ช่วง Locked -> ยื่นคำขอผ่าน DCR
        const payload = {
          Doc_ID: docId,
          Product_ID: productId,
          Product_Name: showProdName,
          Request_Type: "DELETE_TARGET",
          Is_Locked_Period: true,
          Routing: {
            Approver_Role: "Manager",
            CC_Role: "BU_Head",
            Team_ID: crmUser ? crmUser.Team_ID : "",
            BU_ID: crmUser ? crmUser.BU_ID : ""
          }
        };

        const dcrPayload = { 
          Ref_ID: docId, 
          Action: 'Delete Target',
          Requested_Data: JSON.stringify(payload), 
          Status: 'Pending', 
          Whoupdated: whoUpdated 
        };

        const { error } = await sb.from('DCR').insert([dcrPayload]);
        if (error) throw error;

        if (typeof window.showToast === 'function') {
          window.showToast(isEN ? "Deletion request submitted to Manager!" : "ส่งคำขอลบไปยังผู้จัดการเรียบร้อยแล้ว!", "success");
        }

        if (typeof window.checkPendingDCR === 'function') {
          window.checkPendingDCR(docId);
        }

      } catch (err) {
        console.error("Delete Target Error:", err);
        if (typeof window.showToast === 'function') {
          window.showToast("Action failed: " + err.message, "error");
        } else {
          window.customAlert("Action failed: " + err.message, "error");
        }
      }
    });
  }

  const modalEl = document.getElementById('deleteTargetConfirmModal');
  if (modalEl) {
    const bsModal = bootstrap.Modal.getOrCreateInstance(modalEl);
    bsModal.show();
  }
};

// ==========================================
// 🌟 DOCTOR PROFILE FILTERS & TOMSELECT (ย้ายมาจาก ManageDoctors.html)
// ==========================================

// 1. ฟังก์ชันสร้าง TomSelect สำหรับช่องค้นหาสินค้า
window.initProfileProductFilter = function() {
    var prodSelect = document.getElementById('filterProfileVisitProduct');
    if (prodSelect && window.globalProductsList && window.globalProductsList.length > 0) {
        var appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
        var phText = appLang === 'en' ? 'All Products' : 'ผลิตภัณฑ์ทั้งหมด';
        
        var html = '';
        window.globalProductsList.forEach(function(p) {
            var pName = p.Product || p.Product_TH || p.Product_ID;
            html += '<option value="' + p.Product_ID + '">' + pName + '</option>';
        });
        prodSelect.innerHTML = html;

        if (typeof TomSelect !== 'undefined') {
            if (window.tomSelectProfileVisitProd) window.tomSelectProfileVisitProd.destroy();
            window.tomSelectProfileVisitProd = new TomSelect('#filterProfileVisitProduct', {
                plugins: ['remove_button'],
                create: false,
                placeholder: phText,
                dropdownParent: 'body',
                onChange: function() {
                    if (typeof window.filterAndRenderDoctorVisits === 'function') {
                        window.filterAndRenderDoctorVisits();
                    }
                }
            });
        }
    } else {
        // ถ้าข้อมูลยายังไม่มา ให้หน่วงเวลารอแล้วเรียกตัวเองใหม่
        setTimeout(window.initProfileProductFilter, 500);
    }
};

// 2. ฟังก์ชันปุ่ม ✖ ล้างข้อความวันที่
window.clearProfileVisitDateInline = function() {
    const startInput = document.getElementById('filterProfileVisitStart');
    const endInput = document.getElementById('filterProfileVisitEnd');
    const clearBtn = document.getElementById('clearProfileDateInlineBtn');
    
    // ล้างค่าวันที่
    if (startInput) {
        startInput.value = '';
        if (startInput._flatpickr) startInput._flatpickr.clear();
    }
    if (endInput) {
        endInput.value = '';
        if (endInput._flatpickr) endInput._flatpickr.clear();
    }
    
    // ซ่อนปุ่ม X กลับไป
    if (clearBtn) clearBtn.classList.add('d-none');
    
    // รีเฟรชตาราง
    if (typeof window.filterAndRenderDoctorVisits === 'function') {
        window.filterAndRenderDoctorVisits();
    }
};

// 3. ฟังก์ชันดักจับการพิมพ์เพื่อแสดง/ซ่อนปุ่ม ✖ (แก้บั๊ก DOMContentLoaded)
window.bindProfileDateClearButton = function() {
    setTimeout(function() {
        const startInput = document.getElementById('filterProfileVisitStart');
        const endInput = document.getElementById('filterProfileVisitEnd');
        const clearBtn = document.getElementById('clearProfileDateInlineBtn');
        
        if (!startInput || !endInput || !clearBtn) return;

        function checkDateValue() {
            if (startInput.value.trim() !== '' || endInput.value.trim() !== '') {
                clearBtn.classList.remove('d-none');
            } else {
                clearBtn.classList.add('d-none');
            }
        }

        // ล้าง Event เก่าทิ้งก่อนเผื่อมีการเรียกซ้ำ
        startInput.removeEventListener('change', checkDateValue);
        endInput.removeEventListener('change', checkDateValue);
        startInput.removeEventListener('input', checkDateValue);
        endInput.removeEventListener('input', checkDateValue);

        // ผูก Event ใหม่
        startInput.addEventListener('change', checkDateValue);
        endInput.addEventListener('change', checkDateValue);
        startInput.addEventListener('input', checkDateValue);
        endInput.addEventListener('input', checkDateValue);
    }, 1000); // ดีเลย์นิดนึงรอ Flatpickr Render เสร็จ
};

 // ==========================================
// 📅 TARGET PERIOD NAVIGATOR ENGINE (Smart Auto-Generate)
// ==========================================

// 1. ฟังก์ชันสร้างรายการ Period อัตโนมัติ (คำนวณตาม Frequency)
 // ==========================================
// 📅 TARGET PERIOD NAVIGATOR ENGINE (Smart Auto-Generate)
// ==========================================

// 1. ฟังก์ชันสร้างรายการ Period อัตโนมัติ (คำนวณตาม Frequency)
window.generateAutoPeriods = function() {
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1; // 1-12
  
  // ดึงค่า Frequency จากตั้งค่าระบบ (ถ้าไม่มีให้ค่าเริ่มต้นเป็น CYCLE)
  const sysSettings = (window.DocManagerCache && window.DocManagerCache.sysSettings) ? window.DocManagerCache.sysSettings : [];
  const freqSetting = sysSettings.find(s => s.Setting_Name === 'Target_Frequency' || s.Name === 'Target_Frequency');
  const freqValue = freqSetting ? (freqSetting.Setting_Value || freqSetting.Value || 'CYCLE').toUpperCase() : 'CYCLE';

  let periodMap = [];
  
  if (freqValue === 'QUARTER') {
    periodMap = [
      { name: 'Quarter 1 (Jan-Mar)', startMonth: 1, endMonth: 3 },
      { name: 'Quarter 2 (Apr-Jun)', startMonth: 4, endMonth: 6 },
      { name: 'Quarter 3 (Jul-Sep)', startMonth: 7, endMonth: 9 },
      { name: 'Quarter 4 (Oct-Dec)', startMonth: 10, endMonth: 12 }
    ];
  } else if (freqValue === 'MONTH') {
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    for(let i = 1; i <= 12; i++) {
      periodMap.push({ name: monthNames[i-1], startMonth: i, endMonth: i });
    }
  } else if (freqValue === 'YEAR') {
    periodMap = [{ name: `Year`, startMonth: 1, endMonth: 12 }];
  } else {
    // 🌟 CYCLE: 1 ปี มี 3 รอบ (รอบละ 4 เดือน)
    periodMap = [
      { name: 'Cycle 1 (Jan-Apr)', startMonth: 1, endMonth: 4 },
      { name: 'Cycle 2 (May-Aug)', startMonth: 5, endMonth: 8 },
      { name: 'Cycle 3 (Sep-Dec)', startMonth: 9, endMonth: 12 }
    ];
  }

  let periods = [];
  let currentIndex = 0;
  let counter = 0;

  const getPrefix = (freq) => freq === 'QUARTER' ? 'Q' : (freq === 'MONTH' ? 'M' : (freq === 'YEAR' ? 'Y' : 'C'));

  // สร้างของ "ปีที่แล้ว"
  periodMap.forEach((c) => {
    let labelName = freqValue === 'YEAR' ? `Year ${currentYear - 1}` : c.name;
    periods.push({ 
        id: `${currentYear - 1}-${getPrefix(freqValue)}${counter + 1}`, 
        label: labelName, 
        year: currentYear - 1,
        // 🌟 FIX: เพิ่ม startMonth และ endMonth
        startMonth: c.startMonth,
        endMonth: c.endMonth
    });
    counter++;
  });

  // สร้างของ "ปีนี้" และหาว่าตอนนี้อยู่รอบไหน
  periodMap.forEach((c, idx) => {
    let labelName = freqValue === 'YEAR' ? `Year ${currentYear}` : c.name;
    periods.push({ 
        id: `${currentYear}-${getPrefix(freqValue)}${idx + 1}`, 
        label: labelName, 
        year: currentYear,
        // 🌟 FIX: เพิ่ม startMonth และ endMonth
        startMonth: c.startMonth,
        endMonth: c.endMonth
    });
    if (currentMonth >= c.startMonth && currentMonth <= c.endMonth) {
      currentIndex = periods.length - 1; 
    }
  });

  return { list: periods, defaultIndex: currentIndex };
};

// 2. ฟังก์ชันแปลภาษาข้อความ Period
window.getLocalPeriodLabel = function(label, isEN) {
  if (isEN) return label;
  return label
    .replace('Cycle', 'รอบการประเมินที่')
    .replace('Quarter', 'ไตรมาสที่')
    .replace('Year', 'ปี')
    .replace('Jan', 'ม.ค.').replace('Feb', 'ก.พ.').replace('Mar', 'มี.ค.')
    .replace('Apr', 'เม.ย.').replace('May', 'พ.ค.').replace('Jun', 'มิ.ย.')
    .replace('Jul', 'ก.ค.').replace('Aug', 'ส.ค.').replace('Sep', 'ก.ย.')
    .replace('Oct', 'ต.ค.').replace('Nov', 'พ.ย.').replace('Dec', 'ธ.ค.');
};

// 3. ฟังก์ชันวาด Dropdown แบบไดนามิก (สร้าง Auto + รองรับ 2 ภาษา)
window.renderTargetPeriodDropdown = function() {
  const menu = document.getElementById('periodDropdownMenu');
  if (!menu) return;

  // โหลดรายการใหม่เสมอเผื่อ Frequency เปลี่ยน
  const periodData = window.generateAutoPeriods();
  window.targetPeriodsList = periodData.list;
  
  if (window.currentTargetPeriodIndex === undefined || window.currentTargetPeriodIndex >= window.targetPeriodsList.length) {
    window.currentTargetPeriodIndex = periodData.defaultIndex;
  }
  
  let html = '';
  let currentYear = 0;
  const appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  const isEN = appLang === 'en';

  const reversedPeriods = [...window.targetPeriodsList].reverse();

  reversedPeriods.forEach((p, idx) => {
    const originalIndex = window.targetPeriodsList.length - 1 - idx;
    
    if (p.year !== currentYear) {
      if (currentYear !== 0) html += `<li><hr class="dropdown-divider"></li>`;
      html += `<li><h6 class="dropdown-header text-primary fw-bold">${p.year}</h6></li>`;
      currentYear = p.year;
    }

    const isActive = (originalIndex === window.currentTargetPeriodIndex);
    const activeClass = isActive ? 'active fw-bold bg-primary-subtle text-primary' : 'text-secondary';
    const checkIcon = isActive ? '<i class="fa-solid fa-check small text-primary ms-2"></i>' : '';
    const showLabel = window.getLocalPeriodLabel(p.label, isEN);

    html += `<li><a class="dropdown-item ${activeClass} d-flex justify-content-between align-items-center cursor-pointer" onclick="event.preventDefault(); window.selectTargetPeriod(${originalIndex})">${showLabel} ${checkIcon}</a></li>`;
  });

  menu.innerHTML = html;
  window.updateTargetPeriodUI(); 
};

// 4. ฟังก์ชันเมื่อกดเลือกเมนูใน Dropdown
window.selectTargetPeriod = function(index) {
  window.currentTargetPeriodIndex = index;
  window.renderTargetPeriodDropdown(); 
  
  if (typeof window.loadDoctorRatings === 'function' && window.currentTargetDocId) {
    window.loadDoctorRatings(window.currentTargetDocId);
  }
};

// 5. ฟังก์ชันเมื่อกดปุ่ม < (ถอยหลัง) และ > (เดินหน้า)
window.changeTargetPeriod = function(step) {
  let newIndex = window.currentTargetPeriodIndex + step;
  if (newIndex >= 0 && newIndex < window.targetPeriodsList.length) {
    window.selectTargetPeriod(newIndex);
  }
};

// 6. ฟังก์ชันอัปเดตข้อความตรงกลาง + ล็อคปุ่ม < > 
window.updateTargetPeriodUI = function() {
  const p = window.targetPeriodsList[window.currentTargetPeriodIndex];
  if (!p) return;
  
  const appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  const isEN = appLang === 'en';
  
  const label = document.getElementById('currentPeriodLabel');
  if (label) {
      label.innerText = window.getLocalPeriodLabel(p.label, isEN);
  }

  const btnPrev = document.getElementById('btnPrevPeriod');
  const btnNext = document.getElementById('btnNextPeriod');
  
  if (btnPrev) btnPrev.disabled = (window.currentTargetPeriodIndex === 0);
  if (btnNext) btnNext.disabled = (window.currentTargetPeriodIndex === window.targetPeriodsList.length - 1);
};

// 7. ให้วาดใหม่เวลาเปลี่ยนภาษา หรือเปิดหน้าต่างครั้งแรก
window.addEventListener('appLanguageChanged', function() {
    window.renderTargetPeriodDropdown();
});

document.addEventListener('DOMContentLoaded', function() {
  setTimeout(window.renderTargetPeriodDropdown, 500);
});


// ==========================================
// 📊 DOCTOR KPI STRIP & QUICK STATUS FILTER (v6.2)
// ==========================================
window.ensureDocV729KpiCardsDOM = function() {
  const cAct = document.getElementById('docKpiCardActive');
  const cIna = document.getElementById('docKpiCardInactive');
  if (cAct) cAct.remove();
  if (cIna) cIna.remove();

  if (!document.getElementById('docKpiCardMissingConsent')) {
    const cPnd = document.getElementById('docKpiCardPendingDcr');
    const host = cPnd ? cPnd.parentElement : document.querySelector('#doctorListView .cx-page-topbar > .d-flex:first-child');
    if (host) {
      const appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'en';
      const mcHtml =
        '<div class="kpi-card-elevated kpi-border-rose kpi-card-clickable doc-kpi-card" id="docKpiCardMissingConsent" onclick="window.clickDocConsentCard(\'MISSING\')">' +
          '<div class="kpi-icon-square cx-kpi-ic-rose"><i class="fa-solid fa-shield-halved"></i></div>' +
          '<div class="d-flex flex-column justify-content-center overflow-hidden">' +
            '<span class="kpi-label-text" id="docKpiMissingConsentLbl">' + (appLang === 'th' ? 'ขาด Consent' : 'Missing Consent') + '</span>' +
            '<span class="kpi-value-text cx-text-rose" id="docKpiMissingConsent">-</span>' +
          '</div>' +
        '</div>';
      host.insertAdjacentHTML('beforeend', mcHtml);
    }
  }
};

window.updateDocKpiCards = function() {
  window.ensureDocV729KpiCardsDOM();
  const stats = (window.DocManagerCache && window.DocManagerCache.kpiStats) || null;
  const elTotal = document.getElementById('docKpiTotal');
  const elActive = document.getElementById('docKpiActive');
  const elPending = document.getElementById('docKpiPendingDcr');
  const elInactive = document.getElementById('docKpiInactive');
  const elMissingConsent = document.getElementById('docKpiMissingConsent');

  let _dTotalNum = 0, _dActiveNum = 0, _dPendNum = 0, _dInactNum = 0, _dMissConNum = 0;
  const _isConsentYesKpi = (val) => val === true || /^(yes|true|1|y)$/i.test(String(val || '').trim());

  const hasRowsNow = (window.totalDoctorsCount || 0) > 0 || (Array.isArray(window.globalDoctors) && window.globalDoctors.length > 0);
  if (stats && !(stats.total === 0 && hasRowsNow)) {
    _dTotalNum = stats.total || 0;
    _dActiveNum = stats.active || 0;
    _dPendNum = stats.pendingDcr || 0;
    _dInactNum = stats.inactive || 0;
    if (stats.missingConsent !== null && stats.missingConsent !== undefined) {
      _dMissConNum = stats.missingConsent;
    } else {
      const rowsNow = window.globalDoctors || [];
      _dMissConNum = rowsNow.filter(r => String(r.Status || 'Active').trim() === 'Active' && !(_isConsentYesKpi(r.Privacy_Policy) && _isConsentYesKpi(r.Terms_of_Service))).length;
    }
  } else {
    const rowsNow = window.globalDoctors || [];
    const pMap = (window.DocManagerCache && window.DocManagerCache.pendingDcrMap) || {};
    _dTotalNum = window.totalDoctorsCount || rowsNow.length;
    _dInactNum = rowsNow.filter(r => String(r.Status || 'Active').trim() === 'Inactive').length;
    _dActiveNum = rowsNow.length > 0 ? (rowsNow.length - _dInactNum) : _dTotalNum;
    _dPendNum = rowsNow.filter(r => pMap[String(r.Doc_ID || r.id || '').trim()]).length;
    _dMissConNum = rowsNow.filter(r => String(r.Status || 'Active').trim() === 'Active' && !(_isConsentYesKpi(r.Privacy_Policy) && _isConsentYesKpi(r.Terms_of_Service))).length;
  }

  if (elTotal) elTotal.innerText = _dTotalNum;
  if (elActive) elActive.innerText = _dActiveNum;
  if (elPending) elPending.innerText = _dPendNum;
  if (elInactive) elInactive.innerText = _dInactNum;
  if (elMissingConsent) elMissingConsent.innerText = _dMissConNum;

  const appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'en';
  const mcCard = document.getElementById('docKpiCardMissingConsent');
  if (mcCard) {
    mcCard.setAttribute('title', appLang === 'th'
      ? `กรองแพทย์ Active ที่ยังขาดความยินยอม PDPA (${_dMissConNum.toLocaleString()} รายการ)`
      : `Filter Active doctors missing Privacy Policy or Terms of Service (${_dMissConNum.toLocaleString()})`);
  }

  if (typeof window.updateCxRailBadges === 'function') {
    window.updateCxRailBadges('doctor', _dPendNum);
  }
  if (typeof window.renderCxDoctorTopbarInsight === 'function') {
    window.renderCxDoctorTopbarInsight(_dTotalNum, _dActiveNum, _dPendNum, _dInactNum, stats);
  }
  if (typeof window.updateCxHeaderScopeChip === 'function') {
    window.updateCxHeaderScopeChip();
  }
  window.updateDocStatCardActiveUI(window.docStatusFilter || '');
};

window.updateDocStatCardActiveUI = function(statusKey) {
  const cAll = document.getElementById('docKpiCardAll');
  const cAct = document.getElementById('docKpiCardActive');
  const cPnd = document.getElementById('docKpiCardPendingDcr');
  const cIna = document.getElementById('docKpiCardInactive');
  const cMis = document.getElementById('docKpiCardMissingConsent');

  [cAll, cAct, cPnd, cIna, cMis].forEach(c => {
    if (c) c.classList.remove('active-total', 'active-submitted', 'active-pending', 'active-inactive', 'active-missing');
  });

  const st = (statusKey !== undefined ? statusKey : window.docStatusFilter) || '';
  const con = window.docConsentFilter || '';
  const rec = window.docVisitRecencyFilter || '';

  if (con === 'MISSING' && cMis) {
    cMis.classList.add('active-missing');
  }
  if (st === 'Active') {
    if (cAct) cAct.classList.add('active-submitted');
  } else if (st === 'DCR_PENDING') {
    if (cPnd) cPnd.classList.add('active-pending');
  } else if (st === 'Inactive') {
    if (cIna) cIna.classList.add('active-inactive');
  } else if (!con && !rec) {
    if (cAll) cAll.classList.add('active-total');
  }
};

window.clickDocStatCard = function(statusKey) {
  window.docConsentFilter = '';
  window.docVisitRecencyFilter = '';
  if (statusKey === '') {
    window.docStatusFilter = '';
  } else {
    window.docStatusFilter = (window.docStatusFilter === statusKey) ? '' : statusKey;
  }
  if (window._docAutoSortedByRecency) {
    window.currentDocSortCol = 'Doc_Name';
    window.currentDocSortAsc = true;
    window._docAutoSortedByRecency = false;
  }
  if (window.cxColFilters && window.cxColFilters.doctors) {
    window.cxColFilters.doctors.status = [];
    if (window._cxColFilterLabels && window._cxColFilterLabels.doctors) delete window._cxColFilterLabels.doctors.status;
  }
  if (typeof window.syncCxHeaderIndicators === 'function') window.syncCxHeaderIndicators('doctors');
  if (typeof window.enhanceDocSpecialHeaders === 'function') window.enhanceDocSpecialHeaders();
  window.updateDocStatCardActiveUI(window.docStatusFilter);
  if (typeof window.updateDocKpiCards === 'function') window.updateDocKpiCards();
  if (typeof window.syncDoctorResetBtn === 'function') window.syncDoctorResetBtn();
  window.currentDocPage = 1;
  window.loadDoctors(true, true);
};

window.clickDocConsentCard = function(mode) {
  const target = mode || 'MISSING';
  const nextVal = (window.docConsentFilter === target) ? '' : target;
  window.docConsentFilter = nextVal;
  window.docStatusFilter = '';
  window.docVisitRecencyFilter = '';
  if (window._docAutoSortedByRecency) {
    window.currentDocSortCol = 'Doc_Name';
    window.currentDocSortAsc = true;
    window._docAutoSortedByRecency = false;
  }
  if (typeof window.syncCxHeaderIndicators === 'function') window.syncCxHeaderIndicators('doctors');
  if (typeof window.enhanceDocSpecialHeaders === 'function') window.enhanceDocSpecialHeaders();
  window.updateDocStatCardActiveUI(window.docStatusFilter);
  if (typeof window.updateDocKpiCards === 'function') window.updateDocKpiCards();
  if (typeof window.syncDoctorResetBtn === 'function') window.syncDoctorResetBtn();
  window.currentDocPage = 1;
  window.loadDoctors(true, true);
};

window.applyCxDoctorQuickFilter = function(key) {
  const k = String(key || 'ALL').toUpperCase();
  window.docStatusFilter = '';
  window.docConsentFilter = '';

  if (k === 'ALL') {
    window.docVisitRecencyFilter = '';
    if (window._docAutoSortedByRecency) {
      window.currentDocSortCol = 'Doc_Name';
      window.currentDocSortAsc = true;
      window._docAutoSortedByRecency = false;
    }
  } else if (k === 'VISITED_6M' || k === 'OVERDUE_6M' || k === 'NEVER_VISITED') {
    const nextRec = (window.docVisitRecencyFilter === k) ? '' : k;
    window.docVisitRecencyFilter = nextRec;
    if (nextRec === 'VISITED_6M') {
      window.currentDocSortCol = 'Last_Visit';
      window.currentDocSortAsc = false;
      window._docAutoSortedByRecency = true;
    } else if (nextRec === 'OVERDUE_6M') {
      window.currentDocSortCol = 'Last_Visit';
      window.currentDocSortAsc = true;
      window._docAutoSortedByRecency = true;
    } else {
      window.currentDocSortCol = 'Doc_Name';
      window.currentDocSortAsc = true;
      window._docAutoSortedByRecency = false;
    }
  }
  if (window.cxColFilters && window.cxColFilters.doctors) {
    window.cxColFilters.doctors.status = [];
    if (window._cxColFilterLabels && window._cxColFilterLabels.doctors) delete window._cxColFilterLabels.doctors.status;
  }
  if (typeof window.syncCxHeaderIndicators === 'function') window.syncCxHeaderIndicators('doctors');
  if (typeof window.enhanceDocSpecialHeaders === 'function') window.enhanceDocSpecialHeaders();
  window.updateDocStatCardActiveUI(window.docStatusFilter);
  if (typeof window.updateDocKpiCards === 'function') window.updateDocKpiCards();
  if (typeof window.syncDoctorResetBtn === 'function') window.syncDoctorResetBtn();
  window.currentDocPage = 1;
  window.loadDoctors(true, true);
};


// ✨ v7.35 Live Activity & Target Snapshot + Tab Counter Sync for Doctor Profile
window.updateDoctorProfileSnapshot = function(docOverride) {
  const docId = window.currentTargetDocId;
  const d = docOverride || (window.globalDoctors || []).find(x => String(x.Doc_ID || x.id) === String(docId)) || {};
  const rawLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  const isEN = String(rawLang).toLowerCase().includes('en');

  const visitsArr = Array.isArray(window.globalCurrentDoctorVisits) ? window.globalCurrentDoctorVisits : null;
  const ratingsArr = Array.isArray(window.globalCurrentDoctorRatings) ? window.globalCurrentDoctorRatings : null;
  const vpArr = Array.isArray(window.globalCurrentDoctorVisitProducts) ? window.globalCurrentDoctorVisitProducts : [];

  const elTabHistCnt = document.getElementById('docTabHistoryCnt');
  const elTabTgtCnt = document.getElementById('docTabTargetCnt');
  if (elTabHistCnt) elTabHistCnt.textContent = visitsArr ? String(visitsArr.length) : '…';
  if (elTabTgtCnt) elTabTgtCnt.textContent = ratingsArr ? String(ratingsArr.length) : '…';

  const lvCard = document.getElementById('profSnapLastVisitCard');
  const lvVal = document.getElementById('profSnapLastVisitVal');
  const lvSub = document.getElementById('profSnapLastVisitSub');
  if (lvCard && lvVal && lvSub) {
    let latestYmd = '';
    if (visitsArr) {
      const subVisits = visitsArr
        .filter(v => String(v.Status || '').trim() === 'Submitted' && v.Visit_Date)
        .map(v => String(v.Visit_Date).split('T')[0])
        .sort();
      if (subVisits.length > 0) latestYmd = subVisits[subVisits.length - 1];
    } else {
      const lvMap = (window.DocManagerCache && window.DocManagerCache.lastVisitMap) || {};
      const dk = String(d.Doc_ID || docId || '').trim().toLowerCase();
      latestYmd = d.last_visit_date || (dk in lvMap ? lvMap[dk] : '') || '';
      if (latestYmd) latestYmd = String(latestYmd).split('T')[0];
    }

    lvCard.className = 'cx-prof-snap-tile';
    if (!latestYmd) {
      lvCard.classList.add('is-neutral');
      lvVal.textContent = isEN ? 'Never' : 'ยังไม่เคยพบ';
      lvSub.textContent = isEN ? 'No submitted visit' : 'ยังไม่มีบันทึกที่ส่งแล้ว';
    } else {
      const parts = latestYmd.split('-');
      if (parts.length === 3) {
        const yr = parseInt(parts[0], 10);
        const mo = parseInt(parts[1], 10);
        const dy = parseInt(parts[2], 10);
        const vDt = new Date(yr, mo - 1, dy);
        const now = new Date();
        const tDt = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const diff = Math.round((tDt.getTime() - vDt.getTime()) / 86400000);
        const dmy = `${String(dy).padStart(2, '0')}/${String(mo).padStart(2, '0')}/${yr}`;
        if (diff <= 0) {
          lvCard.classList.add('is-mint');
          lvVal.textContent = (diff === 0) ? (isEN ? 'Today' : 'วันนี้') : dmy;
        } else if (diff === 1) {
          lvCard.classList.add('is-mint');
          lvVal.textContent = isEN ? 'Yesterday' : 'เมื่อวาน';
        } else if (diff <= 30) {
          lvCard.classList.add('is-mint');
          lvVal.textContent = isEN ? `${diff}d ago` : `${diff} วันก่อน`;
        } else if (diff <= 180) {
          lvCard.classList.add('is-amber');
          lvVal.textContent = isEN ? `${diff}d ago` : `${diff} วันก่อน`;
        } else {
          lvCard.classList.add('is-rose');
          const mos = Math.floor(diff / 30);
          lvVal.textContent = mos >= 12 ? (isEN ? `${mos}mo ago` : `${mos} ด.ก่อน`) : (isEN ? `${diff}d ago` : `${diff} วันก่อน`);
        }
        lvSub.textContent = dmy;
      } else {
        lvCard.classList.add('is-neutral');
        lvVal.textContent = latestYmd;
        lvSub.textContent = '';
      }
    }
  }

  const hVal = document.getElementById('profSnapHistoryVal');
  const hSub = document.getElementById('profSnapHistorySub');
  if (hVal && hSub) {
    if (!visitsArr) {
      hVal.textContent = '…';
      hSub.textContent = isEN ? 'Loading...' : 'กำลังโหลด...';
    } else {
      const subCnt = visitsArr.filter(v => String(v.Status || '').trim() === 'Submitted').length;
      const drfCnt = visitsArr.length - subCnt;
      hVal.textContent = isEN ? `${subCnt} Submitted` : `ส่งแล้ว ${subCnt}`;
      hSub.textContent = drfCnt > 0
        ? (isEN ? `+${drfCnt} Pending draft` : `+${drfCnt} ฉบับร่าง`)
        : (isEN ? 'View history →' : 'ดูประวัติเข้าพบ →');
    }
  }

  const tVal = document.getElementById('profSnapTargetVal');
  const tSub = document.getElementById('profSnapTargetSub');
  if (tVal && tSub) {
    if (!ratingsArr) {
      tVal.textContent = '…';
      tSub.textContent = isEN ? 'Loading...' : 'กำลังโหลด...';
    } else if (ratingsArr.length === 0) {
      tVal.textContent = isEN ? 'No Target' : 'ยังไม่มีเป้า';
      tSub.textContent = isEN ? 'Set target visits →' : 'ตั้งเป้าหมาย →';
    } else {
      let pStartMonth = 1, pEndMonth = 12, pYear = new Date().getFullYear();
      if (window.targetPeriodsList && window.targetPeriodsList.length > 0 && window.currentTargetPeriodIndex !== undefined) {
        const p = window.targetPeriodsList[window.currentTargetPeriodIndex];
        if (p) {
          pYear = p.year || pYear;
          if (p.startMonth && p.endMonth) {
            pStartMonth = p.startMonth;
            pEndMonth = p.endMonth;
          }
        }
      }
      const periodVisitIds = (visitsArr || [])
        .filter(v => {
          if (String(v.Status || '').trim() !== 'Submitted' || !v.Visit_Date) return false;
          const vDt = new Date(v.Visit_Date);
          const vm = vDt.getMonth() + 1;
          return vDt.getFullYear() === pYear && vm >= pStartMonth && vm <= pEndMonth;
        })
        .map(v => String(v.Visit_ID));

      let sumTarget = 0;
      let sumActual = 0;
      ratingsArr.forEach(rt => {
        const tv = (rt.Target !== null && rt.Target !== undefined && !isNaN(parseInt(rt.Target, 10))) ? parseInt(rt.Target, 10) : 0;
        sumTarget += tv;
        const pid = String(rt.Product_ID || '').toLowerCase().trim();
        vpArr.forEach(vp => {
          if (periodVisitIds.includes(String(vp.Visit_ID)) && String(vp.Product_ID || '').toLowerCase().trim() === pid) {
            sumActual++;
          }
        });
      });

      if (sumTarget > 0) {
        const pct = Math.min(100, Math.round((sumActual / sumTarget) * 100));
        tVal.textContent = `${sumActual} / ${sumTarget}`;
        tSub.textContent = isEN
          ? `${ratingsArr.length} Prod · ${pct}%`
          : `${ratingsArr.length} ยา · ${pct}%`;
      } else {
        tVal.textContent = isEN ? `${ratingsArr.length} Rated` : `${ratingsArr.length} รายการ`;
        tSub.textContent = isEN ? 'Manage targets →' : 'จัดการเป้าหมาย →';
      }
    }
  }
};
