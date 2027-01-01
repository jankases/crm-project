// ==========================================
// 1. GLOBAL STATE VARIABLES & CACHE (SAFE MODE)
// ==========================================
// 🎯 ป้องกันการล้าง Cache เมื่อสลับเมนู: ถ้ามีค่าอยู่แล้วให้ใช้ค่าเดิม ถ้าไม่มีให้เป็นอาร์เรย์ว่าง
window.globalVisits = window.globalVisits || [];
window.totalVisitsCount = window.totalVisitsCount || 0; 
window.globalFilteredVisits = window.globalFilteredVisits || [];
window.globalTotLogs = window.globalTotLogs || []; 
window.globalFilteredTotLogs = window.globalFilteredTotLogs || [];
window.globalVisitProducts = window.globalVisitProducts || []; 
window.globalAllDoctors = window.globalAllDoctors || []; 
window.globalAssignedDoctors = window.globalAssignedDoctors || [];
window.globalAllHospitals = window.globalAllHospitals || []; 
window.globalAssignedHospitals = window.globalAssignedHospitals || [];
window.globalProductsList = window.globalProductsList || [];
window.globalTerritoryList = window.globalTerritoryList || []; 
window.globalUsersList = window.globalUsersList || []; 
window.globalTeamList = window.globalTeamList || [];
window.globalPendingUnlockVisits = window.globalPendingUnlockVisits || []; 
window.globalCurrentUserRole = window.globalCurrentUserRole || '';

window.myIsGlobalViewer = window.myIsGlobalViewer || false; 
window.myIsBuHead = window.myIsBuHead || false; 
window.myIsManager = window.myIsManager || false; 
window.myIsSalesRole = window.myIsSalesRole !== undefined ? window.myIsSalesRole : true;
window.myAllowedTeamIds = window.myAllowedTeamIds || [];
window.myAllowedTerIds = window.myAllowedTerIds || [];
window.myAllowedRepIds = window.myAllowedRepIds || [];
window.myAllowedEmails = window.myAllowedEmails || [];

window.tomSelectDocInstance = window.tomSelectDocInstance || null; 
window.tomSelectProdInstance = window.tomSelectProdInstance || null; 
window.tomSelectPurposeInstance = window.tomSelectPurposeInstance || null; 
window.tomSelectRepInstance = window.tomSelectRepInstance || null; 
window.tomSelectTerInstance = window.tomSelectTerInstance || null; 
window.tomSelectStatusInstance = window.tomSelectStatusInstance || null;
window.globalCalendarInstance = window.globalCalendarInstance || null; 
window.totModalInstance = window.totModalInstance || null;

window.currentSortCol = window.currentSortCol || 'date'; 
window.currentSortAsc = window.currentSortAsc !== undefined ? window.currentSortAsc : false; 
window.currentPage = window.currentPage || 1; 
window.rowsPerPage = window.rowsPerPage || 20;

window.globalAllMediaList = window.globalAllMediaList || []; 
window.currentActiveMedia = window.currentActiveMedia || null; 
window.presentationStartTime = window.presentationStartTime || null;
window.presentationTimerInterval = window.presentationTimerInterval || null; 
window.pdfDocInstance = window.pdfDocInstance || null; 
window.currentPdfPage = window.currentPdfPage || 1;
window.totalPdfPages = window.totalPdfPages || 1; 
window.currentPageStartTime = window.currentPageStartTime || null; 
window.pageLogsBuffer = window.pageLogsBuffer || []; 
window.globalIsMediaPreviewMode = window.globalIsMediaPreviewMode || false;
window.pendingDetailingLogs = window.pendingDetailingLogs || [];

window.filterDebounceTimer = window.filterDebounceTimer || null; 
window.isVisitPageReady = window.isVisitPageReady || false; 
window.docRecognition = window.docRecognition || null; 
window.textRecognition = window.textRecognition || null; 
window.searchRecognition = window.searchRecognition || null;

window.globalVisitConfigs = window.globalVisitConfigs || { gps: true, att: true, sig: true, samples: true };

window.fetchVisitFeaturesConfig = async function() {
    try {
        const { data } = await window.supabaseClient.from('System_Settings').select('*').like('Type', 'VisitConfig_%');
        if (data) {
            const gpsConf = data.find(s => s.Type === 'VisitConfig_GPS');
            const attConf = data.find(s => s.Type === 'VisitConfig_Attachment');
            const sigConf = data.find(s => s.Type === 'VisitConfig_Signature');
            const smpConf = data.find(s => s.Type === 'VisitConfig_Samples');

            window.globalVisitConfigs.gps = gpsConf ? gpsConf.Status !== false : true;
            window.globalVisitConfigs.att = attConf ? attConf.Status !== false : true;
            window.globalVisitConfigs.sig = sigConf ? sigConf.Status !== false : true;
            window.globalVisitConfigs.samples = smpConf ? smpConf.Status !== false : true;
        }
    } catch(e) {}
};

window.applyVisitFeaturesUI = function() {
    const gpsSection = document.getElementById('sectionGpsCheckin');
    const attSection = document.getElementById('sectionAttachments');
    const sigSection = document.getElementById('sectionSignature');
    const smpSection = document.getElementById('sectionSamples');

    if (gpsSection) gpsSection.classList.toggle('d-none', !window.globalVisitConfigs.gps);
    if (attSection) attSection.classList.toggle('d-none', !window.globalVisitConfigs.att);
    if (sigSection) sigSection.classList.toggle('d-none', !window.globalVisitConfigs.sig);
    if (smpSection) smpSection.classList.toggle('d-none', !window.globalVisitConfigs.samples);
};

// ==========================================
// 🚀 2. DICTIONARY INDEXING
// ==========================================
window._docIndex = {}; 
window._prodIndex = {}; 
window._visitProdIndex = {}; 
window._userIndex = {}; 
window._purposeIndex = {}; 

window.buildDataIndexes = function() {
    // Preserve any doctor objects cached from Doctor Profile / RPC searches so UUIDs never flash!
    window._docIndex = Object.assign({}, window._docIndex || {});
    try {
        var snapRaw = sessionStorage.getItem('returnToDocSnapshot');
        if (snapRaw) {
            var snapDoc = JSON.parse(snapRaw);
            if (snapDoc && snapDoc.Doc_ID) {
                var snapKey = String(snapDoc.Doc_ID).trim();
                window._docIndex[snapKey] = Object.assign({}, window._docIndex[snapKey] || {}, snapDoc);
                window._docIndex[snapKey.toLowerCase()] = window._docIndex[snapKey];
            }
        }
    } catch (eSnap) {}

    var allDocsToMap = (window.globalAllDoctors || []).concat(window.globalAssignedDoctors || []).concat(window.globalDoctors || []);
    allDocsToMap.forEach(function(d) {
        if (!d) return;
        var id = String(d.Doc_ID || d.doc_id || d.id || '').trim().toLowerCase();
        if (id) {
            window._docIndex[id] = d;
            if (d.Doc_ID) window._docIndex[String(d.Doc_ID).trim()] = d;
        }
    });

    // Build _prodIndex from full master list so historical/shared visit badges resolve cleanly
    // even while globalProductsList is strictly filtered to user's active scoped products
    window._prodIndex = {};
    var masterProdsForIdx = (window.VisitManagerCache && Array.isArray(window.VisitManagerCache.allProductsMaster) && window.VisitManagerCache.allProductsMaster.length > 0)
        ? window.VisitManagerCache.allProductsMaster
        : (window.globalProductsList || []);
    masterProdsForIdx.forEach(function(p) {
        if (!p) return;
        var id = String(p.Product_ID || p.id || p.product_id || '').trim().toLowerCase();
        if (id) {
            window._prodIndex[id] = p;
            if (p.Product_ID) window._prodIndex[String(p.Product_ID).trim()] = p;
        }
    });

    window._visitProdIndex = {};
    (window.globalVisitProducts || []).forEach(function(vp) {
        var vid = String(vp.Visit_ID || vp.visit_id || '').trim().toLowerCase();
        if (vid) {
            if (!window._visitProdIndex[vid]) window._visitProdIndex[vid] = [];
            window._visitProdIndex[vid].push(vp);
        }
    });

    window._userIndex = {};
    window._userEmailIndex = {};
    (window.globalUsersList || []).forEach(function(u) {
        var uid = String(u.Rep_ID || u.User_ID || u.id || '').trim().toLowerCase();
        if (uid) {
            window._userIndex[uid] = u;
            if (u.Rep_ID) window._userIndex[String(u.Rep_ID).trim()] = u;
        }
        var uem = String(u.Email || u.email || '').trim().toLowerCase();
        if (uem) window._userEmailIndex[uem] = u;
    });

    window._purposeIndex = {};
    if (window.VisitManagerCache && window.VisitManagerCache.indexes) {
        window.VisitManagerCache.indexes.forEach(function(i) {
            var ixId = String(i.Index_ID || i.id || '').trim().toLowerCase();
            if (ixId) {
                window._purposeIndex[ixId] = i;
                if (i.Index_ID) window._purposeIndex[String(i.Index_ID).trim()] = i;
            }
        });
    }
};

// ==========================================
// 🛠️ 3. UTILITIES & FORMATTERS
// ==========================================
window.safeDestroyTs = function(instance) { 
  try { if (instance && typeof instance.destroy === 'function') instance.destroy(); } catch(e) {} 
};

window.getCurrentAppLang = function() {
  var btnEN = document.getElementById('btnLangEN');
  var ipadBtnEN = document.getElementById('ipadBtnLangEN');
  
  if (btnEN && btnEN.classList.contains('active')) return 'en';
  if (ipadBtnEN && ipadBtnEN.classList.contains('active')) return 'en';
  if (btnEN && btnEN.classList.contains('btn-primary')) return 'en'; // เผื่อกรณี Fallback
  return 'th';
};

// 🌟 ฟังก์ชันจัดการซิงค์สีปุ่ม (ทั้ง iPad และ Desktop จะเปลี่ยนสีพร้อมกัน)
window.switchAppLanguage = function(lang) {
  var isEN = (lang === 'en');
  
  var dEn = document.getElementById('btnLangEN');
  var dTh = document.getElementById('btnLangTH');
  if (dEn && dTh) {
      dEn.classList.toggle('active', isEN);
      dTh.classList.toggle('active', !isEN);
  }

  var iEn = document.getElementById('ipadBtnLangEN');
  var iTh = document.getElementById('ipadBtnLangTH');
  if (iEn && iTh) {
      iEn.classList.toggle('active', isEN);
      iTh.classList.toggle('active', !isEN);
  }

  // เรียกใช้ฟังก์ชันแปลภาษาเดิมที่มีอยู่แล้วในระบบ
  if (typeof setLanguage === 'function') {
      setLanguage(lang);
  }
};

window.getPurposeText = function(purposeId, fallbackText) {
  if (!purposeId) return fallbackText || '-';
  var pObj = window._purposeIndex[String(purposeId).toLowerCase()];
  if (!pObj) return fallbackText || '-';
  var appLang = window.getCurrentAppLang();
  return (appLang === 'en') ? (pObj.Value1 || pObj.Value || '-') : (pObj.Value || pObj.Value1 || '-');
};

/* 🌟 อัปเกรดฟังก์ชันเซ็ตค่า TomSelect ให้ฉลาดขึ้น รองรับ Data Permission (BU Head / Manager) */
window.setTomSelectValue = function(instance, value, fallbackText) {
    if (!instance) return;

    // 1. จำสถานะเดิมไว้ เผื่อฟอร์มโดนล็อก (Read-Only) อยู่
    var wasDisabled = instance.isDisabled;
    
    // ปลดล็อกชั่วคราวเพื่อให้ยัดค่าลงไปได้
    if (wasDisabled) instance.enable(); 

    if (value) {
        // รองรับทั้งกรณีค่าเดียว (หมอ) และค่าที่เป็น Array (สินค้า)
        var values = Array.isArray(value) ? value : [value];
        
        values.forEach(function(val) {
            var strVal = String(val).trim();
            var lowerVal = strVal.toLowerCase();
            var displayText = fallbackText;
            
            // 🌟 [BU Head Fix] ถ้าไม่ได้ส่งชื่อสำรองมา ให้ไปงัดเอาชื่อจาก Cache กลางของระบบ
            if (!displayText || displayText === val) {
                if (window._docIndex && (window._docIndex[lowerVal] || window._docIndex[strVal])) {
                    var docObj = window._docIndex[lowerVal] || window._docIndex[strVal];
                    displayText = (typeof window.getDoctorNameByLang === 'function') 
                                  ? window.getDoctorNameByLang(docObj, strVal) 
                                  : (docObj.Doctor_Name || docObj.Doc_Name_TH || docObj.Doc_Name_EN || strVal);
                } 
                else if (window._prodIndex && (window._prodIndex[lowerVal] || window._prodIndex[strVal])) {
                    var pObj = window._prodIndex[lowerVal] || window._prodIndex[strVal];
                    displayText = pObj.Product || pObj.Product_TH || strVal;
                }
            }

            // 🌟 หัวใจสำคัญ: ถ้าใน Dropdown ไม่มีรายการนี้ (หมอของลูกน้องข้ามเขต) ให้สร้างจำลองขึ้นมาโชว์!
            if (!instance.options[val]) {
                instance.addOption({ 
                    value: val, 
                    text: displayText || val 
                });
            }
        });

        // ยัดค่าลงไปใน Dropdown
        instance.setValue(value);
    } else {
        instance.clear();
    }

    // ล็อกกลับคืนเป็น Read-Only ให้ผู้บริหารเหมือนเดิม
    if (wasDisabled) instance.disable(); 
};

 // 🌟 ฟังก์ชันอัปเดตภาษาของ Purpose Realtime
window.updatePurposeDisplayLang = function() {
  if (!window.tomSelectPurposeInstance) return;
  var currentVal = window.tomSelectPurposeInstance.getValue(); 
  if (!currentVal) return;
  
  var appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'en';
  var pObj = window._purposeIndex ? window._purposeIndex[String(currentVal).toLowerCase()] : null;
  
  if (pObj) {
      var textTh = pObj.Value || '';
      var textEn = pObj.Value1 || textTh;
      var displayVal = (appLang === 'en') ? textEn : textTh;
      
      if (window.tomSelectPurposeInstance.options[currentVal]) {
          window.tomSelectPurposeInstance.options[currentVal].text = displayVal;
      }

      var item = window.tomSelectPurposeInstance.control.querySelector('.item[data-value="'+currentVal+'"]');
      if (item) {
          item.innerText = displayVal;
      } else {
          var singleItem = window.tomSelectPurposeInstance.control.querySelector('.item');
          if (singleItem) singleItem.innerText = displayVal;
      }
  }
};

// 🌟 [FIXED]: ผูก Event Listener สลับภาษา Realtime แบบการันตีไม่รันซ้ำ
if (!window._isAppLangListenerAttached) {
  window.addEventListener('appLanguageChanged', function() {
      if (typeof window.updateLangUI === 'function') window.updateLangUI();
      if (typeof window.updatePurposeDisplayLang === 'function') window.updatePurposeDisplayLang();
  });
  window._isAppLangListenerAttached = true;
}

window.getDoctorNameByLang = function(docObj, defaultId) {
  if (!docObj) return defaultId || '-';
  var lang = window.getCurrentAppLang();
  if (lang === 'en') return docObj.Doc_Name || docObj.doc_name || docObj.name || defaultId || '-';
  var hasQuestionMarks = docObj.Doc_Name_TH && docObj.Doc_Name_TH.indexOf('???') !== -1;
  if (docObj.Doc_Name_TH && !hasQuestionMarks) return docObj.Doc_Name_TH;
  return docObj.Doc_Name || docObj.doc_name || defaultId || '-';
};

 window.getHospitalNameFromDocOrVisit = function(docObj, visitObj) {
  var lang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';

  // 1. อ่านจาก Relations Join (Doctors -> Hospitals) ที่ Supabase ส่งมาให้โดยตรง
  if (docObj && docObj.Hospitals) {
    if (lang === 'en') {
      return docObj.Hospitals.Hospital || docObj.Hospitals.Known_As || '-';
    } else {
      return docObj.Hospitals.Known_As || docObj.Hospitals.Hospital || '-';
    }
  }

  // 2. Fallback อ่านจาก Visit_Logs (กรณีมีบันทึกชื่อไว้ตรงๆ)
  if (visitObj) {
    var directHosp = visitObj.Hospital || visitObj.Hospital_Name || visitObj.hospital;
    if (directHosp && String(directHosp).trim() !== '' && directHosp !== '-') return directHosp;
  }

  return '-';
};

window.updateFormUserInfo = function(repObj, fallbackTerrId, visitData) {
  var appLang = window.getCurrentAppLang ? window.getCurrentAppLang() : 'th';
  
  var repNameShow = '-';
  var locNameShow = '-';
  var labelText = appLang === 'th' ? 'เขตพื้นที่' : 'Territory';

  var targetUser = repObj;
  var userList = window.globalUsersList || (window.VisitManagerCache ? window.VisitManagerCache.users : []) || [];

  if (visitData) {
    var rawWho = String(visitData.Whoupdated || visitData.whoupdated || '').trim().toLowerCase();
    var rawRepId = String(visitData.Rep_ID || visitData.rep_id || '').trim().toLowerCase();

    targetUser = userList.find(function(u) {
      var uem = String(u.Email || u.email || '').trim().toLowerCase();
      var uid = String(u.Rep_ID || u.User_ID || u.id || '').trim().toLowerCase();
      return (rawWho && uem === rawWho) || (rawRepId && uid === rawRepId);
    });
  }

  if (targetUser) {
    repNameShow = targetUser.Rep_Name || targetUser.Name || targetUser.rep_name || '-';
  } else if (visitData) {
    repNameShow = visitData.Rep_Name || visitData.Sales_Rep_Name || '-';
  }

  var cache = window.VisitManagerCache || {};
  var userRole = targetUser ? String(targetUser.Role || targetUser.role || '').trim() : '';
  var userRoleLower = userRole.toLowerCase();
  var crmSessionUser = null;
  try { crmSessionUser = JSON.parse(sessionStorage.getItem('crmUser')); } catch(e) {}
  var isSameAsCurrent = !!(targetUser && crmSessionUser && String(targetUser.Rep_ID || targetUser.Email || '').trim().toLowerCase() === String(crmSessionUser.Rep_ID || crmSessionUser.Email || '').trim().toLowerCase());

  var rawTerrId = targetUser ? String(targetUser.Territory_ID || targetUser.territory_id || fallbackTerrId || '').trim() : (visitData ? String(visitData.Territory_ID || '').trim() : String(fallbackTerrId || '').trim());
  var rawTeamId = targetUser ? String(targetUser.Team_ID || targetUser.team_id || (isSameAsCurrent ? (window.myUserTeamId || '') : '') || rawTerrId || '').trim() : rawTerrId;
  var rawBuId = targetUser ? String(targetUser.BU_ID || targetUser.bu_id || (isSameAsCurrent ? (window.myUserBuId || '') : '') || rawTerrId || '').trim() : rawTerrId;

  if (userRoleLower === 'sales' || userRoleLower === 'sales rep' || userRoleLower === 'rep') {
    labelText = appLang === 'th' ? 'เขตพื้นที่ (Territory)' : 'Territory';
    var terrs = cache.territories || window.globalTerritoryList || [];
    var terObj = terrs.find(function(t) { return String(t.Territory_ID || t.id || t.Territory) === rawTerrId; });
    locNameShow = terObj ? (terObj.Territory || terObj.Territory_Name) : '-';

  } else if (userRoleLower === 'manager' || userRoleLower === 'sales manager') {
    labelText = appLang === 'th' ? 'ทีมที่ดูแล (Team)' : 'Team';
    var teams = cache.teams || window.globalTeamList || [];
    var tObj = teams.find(function(tm) { return String(tm.Team_ID || tm.id || tm.Team) === rawTeamId; });
    locNameShow = tObj ? (tObj.Team || tObj.Team_Name) : (targetUser && (targetUser.Team || targetUser.Team_Name) ? (targetUser.Team || targetUser.Team_Name) : '-');

  } else if (userRoleLower.indexOf('bu') !== -1 || userRoleLower.indexOf('head') !== -1) {
    labelText = appLang === 'th' ? 'หน่วยธุรกิจ (BU)' : 'Business Unit';
    var bus = cache.bus || window.globalBuList || window.globalBUs || [];
    var bObj = bus.find(function(b) { return String(b.BU_ID || b.id || b.BU) === rawBuId; });
    locNameShow = bObj ? (bObj.BU || bObj.BU_Name) : (targetUser && (targetUser.BU || targetUser.BU_Name) ? (targetUser.BU || targetUser.BU_Name) : '-');

  } else if (userRole !== '') {
    labelText = appLang === 'th' ? 'บทบาท (Role)' : 'Role';
    locNameShow = userRole;

  } else {
    labelText = appLang === 'th' ? 'เขตพื้นที่' : 'Territory';
    locNameShow = '-';
  }

  var repNameEl = document.getElementById('dispSalesRepName');
  var terNameEl = document.getElementById('dispTerritoryName');
  var terLabelEl = document.getElementById('dynamicTerritoryLabel');

  if (repNameEl) repNameEl.innerText = repNameShow || '-';
  if (terNameEl) terNameEl.innerText = locNameShow || '-';
  if (terLabelEl) {
    terLabelEl.removeAttribute('data-i18n');
    terLabelEl.innerText = labelText;
  }
};

window.initUserInfo = function() {
  try {
    var crmUser = JSON.parse(sessionStorage.getItem('crmUser'));
    if (typeof window.updateFormUserInfo === 'function') window.updateFormUserInfo(crmUser, null);
  } catch(e) {}
};

window.setQuickTime = function(type, addMinutes) {
  var now = new Date();
  if (type === 'start') {
    var hours = String(now.getHours()).padStart(2, '0');
    var minutes = String(now.getMinutes()).padStart(2, '0');
    var elStart = document.getElementById('visitStartTime');
    if (elStart) elStart.value = hours + ':' + minutes;
  } else if (type === 'end') {
    var elStartVal = document.getElementById('visitStartTime');
    var startVal = elStartVal ? elStartVal.value : '';
    var baseDate = new Date();
    if (startVal) {
      var parts = startVal.split(':');
      baseDate.setHours(parseInt(parts[0], 10), parseInt(parts[1], 10), 0);
    }
    baseDate.setMinutes(baseDate.getMinutes() + addMinutes);
    var endHours = String(baseDate.getHours()).padStart(2, '0');
    var endMinutes = String(baseDate.getMinutes()).padStart(2, '0');
    var elEnd = document.getElementById('visitEndTime');
    if (elEnd) elEnd.value = endHours + ':' + endMinutes;
  }
  if (typeof window.saveFormDraft === 'function') window.saveFormDraft();
};

// ==========================================
// 💾 4. DRAFT & NOTIFICATION FUNCTIONS
// ==========================================
window.saveFormDraft = function() {
    var visitId = document.getElementById('visitId').value || 'NEW';
    var draftData = {
        docId: window.tomSelectDocInstance ? window.tomSelectDocInstance.getValue() : '',
        productId: window.tomSelectProdInstance ? window.tomSelectProdInstance.getValue() : [],
        purpose: window.tomSelectPurposeInstance ? window.tomSelectPurposeInstance.getValue() : '',
        date: document.getElementById('visitDate').value,
        startTime: document.getElementById('visitStartTime').value,
        endTime: document.getElementById('visitEndTime').value,
        details: document.getElementById('visitDetails').value,
        insight: document.getElementById('visitInsight').value,
        nextAction: document.getElementById('visitNextAction').value,
        isCoaching: document.getElementById('visitIsCoaching').checked,
        status: document.getElementById('visitStatus').value,
        timestamp: Date.now()
    };
    localStorage.setItem('visitDraft_' + visitId, JSON.stringify(draftData));
};

window.restoreFormDraft = function(visitId) {
    var draftStr = localStorage.getItem('visitDraft_' + (visitId || 'NEW'));
    if (draftStr) {
        try {
            var draft = JSON.parse(draftStr);
            if (Date.now() - draft.timestamp > 12 * 60 * 60 * 1000) {
                window.clearFormDraft(visitId);
                return false;
            }
            setTimeout(function() {
                if (draft.docId && window.tomSelectDocInstance) window.tomSelectDocInstance.setValue(draft.docId, true);
                if (draft.productId && window.tomSelectProdInstance) window.tomSelectProdInstance.setValue(draft.productId, true);
                if (draft.purpose && window.tomSelectPurposeInstance) window.tomSelectPurposeInstance.setValue(draft.purpose, true);
            }, 200);

            if (draft.date) document.getElementById('visitDate').value = draft.date;
            if (draft.startTime) document.getElementById('visitStartTime').value = draft.startTime;
            if (draft.endTime) document.getElementById('visitEndTime').value = draft.endTime;
            if (draft.details) document.getElementById('visitDetails').value = draft.details;
            if (draft.insight) document.getElementById('visitInsight').value = draft.insight;
            if (draft.nextAction) document.getElementById('visitNextAction').value = draft.nextAction;
            if (draft.isCoaching !== undefined) document.getElementById('visitIsCoaching').checked = draft.isCoaching;
            if (draft.status) { document.getElementById('visitStatus').value = draft.status; if (typeof window.syncVisitStatusStyle === 'function') window.syncVisitStatusStyle(); }
            
          if (!document.getElementById('visitId').value && window.showToast) {
                var appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
                var msgRestored = appLang === 'en' ? "Auto-saved draft restored successfully." : "กู้คืนข้อมูลร่างล่าสุด (Auto-Saved) เรียบร้อยแล้ว";
                window.showToast(msgRestored, "success");
            }
          
            return true;
        } catch(e) {}
    }
    return false;
};

window.clearFormDraft = function(visitId) { localStorage.removeItem('visitDraft_' + (visitId || 'NEW')); };

window.checkMyDraftsReminder = function(myDraftCount) {
  // 🚫 ปิดการทำงานแจ้งเตือน Toast รบกวนสายตา (User Request)
  return;
};

// ==========================================
// 🎬 5. MEDIA & PRESENTATION FUNCTIONS
// ==========================================
window.fetchDetailingMedia = async function() {
  try {
    var res = await window.supabaseClient.from('Detailing_Media').select('*').eq('Status', true);
    if (!res.error && res.data) { window.globalAllMediaList = res.data; }
  } catch(e) {}
};

window.loadProductMedia = async function() {
  var container = document.getElementById('mediaListContainer');
  var section = document.getElementById('detailingMediaSection');
  var headerEl = document.getElementById('detailingMediaHeader');
  if (!container || !section) return;

  var visitStatus = document.getElementById('visitStatus') ? document.getElementById('visitStatus').value : 'Pending';
  var isSubmitted = (visitStatus === 'Submitted');

  var crmUser = null; try { crmUser = JSON.parse(sessionStorage.getItem('crmUser')); } catch(e){}
  var myRepId = crmUser ? String(crmUser.Rep_ID || crmUser.id || crmUser.User_ID || '').trim() : '';
  var myEmail = crmUser ? String(crmUser.Email || crmUser.email || '').toLowerCase().trim() : '';

  var currentVisitId = document.getElementById('visitId') ? document.getElementById('visitId').value : '';
  var isOwner = true; 
  if (currentVisitId && window.globalVisits && window.globalVisits.length > 0) {
      var v = window.globalVisits.find(function(x) { return String(x.Visit_ID) === String(currentVisitId); });
      if (v) {
          var creatorRepId = String(v.Rep_ID || v.rep_id || '').trim();
          var creatorWho = String(v.Whoupdated || v.whoupdated || '').toLowerCase().trim();
          if (myRepId && creatorRepId) { isOwner = (myRepId === creatorRepId); } 
          else if (myEmail && creatorWho) { isOwner = (myEmail === creatorWho); } 
          else { isOwner = false; }
      }
  }

  var isPreviewMode = isSubmitted || !isOwner;
  var selectedProducts = [];
  if (window.tomSelectProdInstance) {
    var val = window.tomSelectProdInstance.getValue();
    selectedProducts = Array.isArray(val) ? val : (val ? [val] : []);
  } else {
    var pSelect = document.getElementById('visitProductId');
    if (pSelect) selectedProducts = Array.from(pSelect.selectedOptions).map(function(o) { return o.value; });
  }

  selectedProducts = selectedProducts.filter(function(p) { return p.trim() !== ""; });
  if (selectedProducts.length === 0) { section.classList.add('d-none'); container.innerHTML = ''; return; }

  if (window.globalAllMediaList.length === 0) {
      if (typeof window.fetchDetailingMedia === 'function') await window.fetchDetailingMedia();
  }

  var matchedMedia = window.globalAllMediaList.filter(function(m) {
    return selectedProducts.indexOf(String(m.Product_ID)) !== -1 || selectedProducts.indexOf(String(m.Product)) !== -1;
  });

  if (isSubmitted && currentVisitId && currentVisitId !== 'NEW') {
    try {
      var { data: logData, error } = await window.supabaseClient
        .from('Visit_Detailing_Logs')
        .select('Media_ID')
        .eq('Visit_ID', currentVisitId);
      
      if (!error && logData && logData.length > 0) {
        var presentedMediaIds = logData.map(function(log) { return String(log.Media_ID); });
        matchedMedia = matchedMedia.filter(function(m) {
          return presentedMediaIds.indexOf(String(m.Media_ID)) !== -1;
        });
      } else if (!error && (!logData || logData.length === 0)) {
        matchedMedia = [];
      }
    } catch (err) {
      console.error("Error checking detailing logs:", err);
    }
  }

  if (matchedMedia.length === 0) { section.classList.add('d-none'); container.innerHTML = ''; return; }

  section.classList.remove('d-none');
  
  var appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  var titleText = appLang === 'en' ? 'e-Detailing / Presentation' : 'สื่อการนำเสนอ (e-Detailing)';
  var unitText = appLang === 'en' ? 'items' : 'เล่ม';

  if (headerEl) {
    headerEl.innerHTML =
      '<div class="d-flex align-items-center justify-content-between w-100 me-2">' +
        '<div class="d-flex align-items-center gap-2">' +
          '<span class="cx-modal-hdr-tile is-rose"><i class="fa-solid fa-file-powerpoint"></i></span>' +
          '<h6 class="modal-title fw-bold text-dark mb-0 fs-6"><span>' + titleText + '</span></h6>' +
        '</div>' +
        '<span class="cx-media-count-pill">' + matchedMedia.length + ' ' + unitText + '</span>' +
      '</div>';
  }

  var html = '';
  var btnModeCls = isPreviewMode ? 'is-preview' : 'is-present';
  var btnIcon = isPreviewMode ? 'fa-eye' : 'fa-display';
  var btnText = isPreviewMode ? (appLang === 'en' ? 'Preview' : 'เปิดดู') : (appLang === 'en' ? 'Present' : 'นำเสนอ');

  matchedMedia.forEach(function(m) {
    var icon = m.Type === 'Video' ? 'fa-circle-play' : 'fa-file-pdf';
    var typeText = m.Type || 'PDF';

    html +=
      '<div class="cx-media-item-card d-flex align-items-center justify-content-between gap-3">' +
        '<div class="d-flex align-items-center gap-3 overflow-hidden flex-grow-1">' +
          '<div class="cx-media-ic-tile">' +
            '<i class="fa-solid ' + icon + '"></i>' +
          '</div>' +
          '<div class="overflow-hidden">' +
            '<div class="cx-media-item-title text-truncate" title="' + m.Title + '">' + m.Title + '</div>' +
            '<span class="cx-media-type-chip">' + typeText + '</span>' +
          '</div>' +
        '</div>' +
        '<button type="button" class="btn cx-media-act-pill ' + btnModeCls + ' flex-shrink-0" onclick="window.openMediaPresentation(\'' + m.Media_ID + '\', ' + isPreviewMode + ')">' +
          '<i class="fa-solid ' + btnIcon + '"></i><span>' + btnText + '</span>' +
        '</button>' +
      '</div>';
  });
  
  container.innerHTML = html;
};
window.openMediaPresentation = async function(mediaId, isPreview) {
  window.globalIsMediaPreviewMode = isPreview || false;
  var media = window.globalAllMediaList.find(function(m) { return String(m.Media_ID) === String(mediaId); });
  
  var appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  
  if (!media) {
      var msgNotFound = appLang === 'en' ? "Media file not found." : "ไม่พบไฟล์สื่อการนำเสนอนี้";
      return window.showToast ? window.showToast(msgNotFound, "error") : window.customAlert(msgNotFound, "error");
  }

  var visitIdInput = document.getElementById('visitId');
  if (visitIdInput && !visitIdInput.value && typeof window.generateUUID === 'function') visitIdInput.value = window.generateUUID();

  window.currentActiveMedia = media;
  window.presentationStartTime = new Date();
  window.pageLogsBuffer = [];
  window.currentPdfPage = 1;
  window.currentPageStartTime = new Date();

  var txtPreviewOnly = appLang === 'en' ? 'Preview Only' : 'ดูตัวอย่างเท่านั้น';
  var titleSuffix = window.globalIsMediaPreviewMode ? ' <span class="badge bg-secondary ms-2" style="font-size:0.7rem;">' + txtPreviewOnly + '</span>' : '';
  
  document.getElementById('mediaModalTitle').innerHTML = '<i class="fa-solid ' + (media.Type === 'Video' ? 'fa-circle-play text-danger' : 'fa-file-pdf text-danger') + ' me-2"></i>' + media.Title + titleSuffix;

  var modalBody = document.getElementById('mediaModalBody');
  var pdfControls = document.getElementById('pdfControls');

  if (media.Type === 'Video') {
    if (pdfControls) pdfControls.classList.add('d-none');
    modalBody.innerHTML = '<video src="' + media.File_URL + '" controls autoplay style="width:100%; max-height:100vh; object-fit:contain;"></video>';
  } else {
    if (pdfControls) pdfControls.classList.remove('d-none');
    modalBody.innerHTML = '<div id="pdfCanvasContainer"><canvas id="pdfRenderCanvas"></canvas></div>';
    try {
      var loadingTask = pdfjsLib.getDocument(media.File_URL);
      window.pdfDocInstance = await loadingTask.promise;
      window.totalPdfPages = window.pdfDocInstance.numPages;
      document.getElementById('pdfTotalPages').innerText = window.totalPdfPages;
      document.getElementById('pdfPageNum').value = 1;
      if (typeof window.renderPdfPage === 'function') window.renderPdfPage(1);
    } catch(e) {
      modalBody.innerHTML = '<iframe src="' + media.File_URL + '#toolbar=0" style="width:100%; height:100vh; border:none;"></iframe>';
    }
  }

  var secondsElapsed = 0;
  var timerBadge = document.getElementById('mediaTimerBadge');
  if (timerBadge) timerBadge.innerHTML = '<i class="fa-solid fa-stopwatch me-1"></i>00:00';
  if (window.presentationTimerInterval) clearInterval(window.presentationTimerInterval);
  window.presentationTimerInterval = setInterval(function() {
    secondsElapsed++;
    var m = String(Math.floor(secondsElapsed / 60)).padStart(2, '0');
    var s = String(secondsElapsed % 60).padStart(2, '0');
    if (timerBadge) timerBadge.innerHTML = '<i class="fa-solid fa-stopwatch me-1"></i>' + m + ':' + s;
  }, 1000);

  var modalEl = document.getElementById('mediaPresentationModal');
  if (modalEl && typeof bootstrap !== 'undefined') {
      var modal = new bootstrap.Modal(modalEl);
      modal.show();
  }
};

window.renderPdfPage = async function(num) {
  if (!window.pdfDocInstance) return;
  try {
    var page = await window.pdfDocInstance.getPage(num);
    var canvas = document.getElementById('pdfRenderCanvas');
    if (!canvas) return;
    var context = canvas.getContext('2d');
    var viewport = page.getViewport({ scale: 1.5 });
    canvas.height = viewport.height;
    canvas.width = viewport.width;
    var renderContext = { canvasContext: context, viewport: viewport };
    await page.render(renderContext).promise;
  } catch(e) {}
};

window.recordCurrentPageLog = function() {
  if (window.currentPageStartTime) {
    var now = new Date();
    var durationSec = Math.round((now - window.currentPageStartTime) / 1000);
    if (durationSec >= 5) {
        window.pageLogsBuffer.push({ Page_Number: window.currentPdfPage, Duration_Second: durationSec, Whenopend: window.currentPageStartTime.toISOString() });
    }
  }
};

window.prevPdfPage = function() {
  if (window.currentPdfPage <= 1) return;
  window.recordCurrentPageLog();
  window.currentPdfPage--;
  window.currentPageStartTime = new Date();
  var pNumEl = document.getElementById('pdfPageNum');
  if (pNumEl) pNumEl.value = window.currentPdfPage;
  window.renderPdfPage(window.currentPdfPage);
};

window.nextPdfPage = function() {
  if (window.currentPdfPage >= window.totalPdfPages) return;
  window.recordCurrentPageLog();
  window.currentPdfPage++;
  window.currentPageStartTime = new Date();
  var pNumEl = document.getElementById('pdfPageNum');
  if (pNumEl) pNumEl.value = window.currentPdfPage;
  window.renderPdfPage(window.currentPdfPage);
};

window.jumpPdfPage = function() {
  var pNumEl = document.getElementById('pdfPageNum');
  if (!pNumEl) return;
  var val = parseInt(pNumEl.value);
  if (isNaN(val) || val < 1 || val > window.totalPdfPages) return;
  window.recordCurrentPageLog();
  window.currentPdfPage = val;
  window.currentPageStartTime = new Date();
  window.renderPdfPage(window.currentPdfPage);
};

window.closeMediaPresentation = async function() {
  if (window.presentationTimerInterval) clearInterval(window.presentationTimerInterval);
  window.recordCurrentPageLog();
  var now = new Date();
  var totalDurationSec = window.presentationStartTime ? Math.round((now - window.presentationStartTime) / 1000) : 0;

  if (!window.globalIsMediaPreviewMode && totalDurationSec >= 5 && window.currentActiveMedia) {
    var crmUser = null; try { crmUser = JSON.parse(sessionStorage.getItem('crmUser')); } catch(e){}
    var whoUpdated = crmUser ? (crmUser.Email || crmUser.Rep_Name || "User") : "Unknown";
    var durationToSave = totalDurationSec > 0 ? totalDurationSec : 1;
    if (!window.pendingDetailingLogs) window.pendingDetailingLogs = [];
    window.pendingDetailingLogs.push({
      Media_ID: window.currentActiveMedia.Media_ID,
      Duration_Seconds: durationToSave,
      Whenopend: window.presentationStartTime ? window.presentationStartTime.toISOString() : new Date().toISOString(),
      Whoupdated: whoUpdated,
      Pages: window.pageLogsBuffer ? [...window.pageLogsBuffer] : []
    });
  }

  var modalEl = document.getElementById('mediaPresentationModal');
  if (modalEl && typeof bootstrap !== 'undefined') {
      var modal = bootstrap.Modal.getInstance(modalEl);
      if (modal) modal.hide();
  }
  var mBody = document.getElementById('mediaModalBody');
  if (mBody) mBody.innerHTML = '';
  window.currentActiveMedia = null; window.presentationStartTime = null; window.pdfDocInstance = null; window.pageLogsBuffer = [];
};

 // ==========================================
// 📊 6. VIEW & UI SWITCHERS & STATS
// ==========================================  

// 🌟 ฟังก์ชันประกาศิต: จัดการ Loading แบบทะลุ Framework
window.setLoadingCardState = function(isShow) {
    var card = document.getElementById('visitTableLoading');
    var styleId = 'anti-framework-loading-style';
    var styleEl = document.getElementById(styleId);

    if (isShow) {
        if (card) { card.classList.remove('d-none'); card.classList.add('d-flex'); card.style.removeProperty('display'); }
        if (styleEl) styleEl.remove(); // ลบกฎซ่อนทิ้ง
    } else {
        if (card) { card.classList.add('d-none'); card.classList.remove('d-flex'); card.style.setProperty('display', 'none', 'important'); }
        
        // 🛑 ฝัง CSS ลง <head> เพื่อสกัดกั้น Framework ไม่ให้เสกวงล้อกลับมาตอนวาด DOM ใหม่
        if (!styleEl) {
            styleEl = document.createElement('style');
            styleEl.id = styleId;
            document.head.appendChild(styleEl);
        }
        styleEl.innerHTML = '#visitTableLoading { display: none !important; }';
    }
};

 
window.toggleMainView = function(viewMode, skipReload) {
    // 🎯 ป้องกันวงล้อ Loading เก่าโผล่ค้าง
    if (typeof window.setLoadingCardState === 'function') window.setLoadingCardState(false);

    var listBtn = document.getElementById('btnToggleList');
    var calBtn = document.getElementById('btnToggleCal');
    var mainContainer = document.getElementById('visitMainContentContainer');
    var calZone = document.getElementById('visitCalendarZone');

    window.VisitManagerCache = window.VisitManagerCache || {};
    window.VisitManagerCache.currentMainView = viewMode;

    if (viewMode === 'calendar') {
        if (listBtn) listBtn.className = 'btn btn-sm text-secondary bg-transparent px-3 py-1 fw-bold border-0 premium-radius';
        if (calBtn) calBtn.className = 'btn btn-sm btn-premium-primary px-3 py-1 fw-bold premium-radius';

        if (mainContainer) {
            mainContainer.classList.remove('d-flex');
            mainContainer.classList.add('d-none');
            mainContainer.style.setProperty('display', 'none', 'important');
        }
        if (calZone) {
            calZone.classList.remove('d-none');
            calZone.classList.add('d-flex');
            calZone.style.cssText = 'display: flex !important; flex-direction: column !important; flex: 1 1 0% !important; height: auto !important; min-height: 0 !important; overflow: hidden !important;';
        }

        if (typeof window.renderCalendarView === 'function') window.renderCalendarView();
        setTimeout(function() {
            if (window.globalCalendarInstance && window.VisitManagerCache && window.VisitManagerCache.currentMainView === 'calendar') {
                if (typeof window.globalCalendarInstance.updateSize === 'function') window.globalCalendarInstance.updateSize();
                if (typeof window._syncCalMaxEventsNow === 'function') window._syncCalMaxEventsNow();
            }
        }, 40);

        var _curVLen = (window.globalVisits || []).length;
        var _totVCnt = window.totalVisitsCount || 0;
        var _needCalReload = !skipReload && !window._calFetchInFlight && (
            !window.VisitManagerCache.isLoaded ||
            (window.VisitManagerCache.lastRpcMode !== 'calendar' && (_totVCnt > _curVLen || _curVLen === 0))
        );
        if (_needCalReload && typeof window.loadVisits === 'function') {
            window._calFetchInFlight = true;
            if (calZone) calZone.classList.add('cx-cal-loading');
            window.loadVisits(true, true);
        }
    } else {
        if (listBtn) listBtn.className = 'btn btn-sm btn-premium-primary px-3 py-1 fw-bold premium-radius';
        if (calBtn) calBtn.className = 'btn btn-sm text-secondary bg-transparent px-3 py-1 fw-bold border-0 premium-radius';

        if (calZone) {
            calZone.classList.remove('d-flex', 'cx-cal-loading');
            calZone.classList.add('d-none');
            calZone.style.setProperty('display', 'none', 'important');
        }
        if (mainContainer) {
            mainContainer.classList.remove('d-none');
            mainContainer.classList.add('d-flex');
            mainContainer.style.cssText = 'display: flex !important; flex-direction: column !important; flex: 1 1 auto !important; height: 100% !important; min-height: 0 !important;';
        }

        var _rowsLimitNow = parseInt(window.rowsPerPage) || 20;
        var _needListReload = !skipReload && !!(window._rpcScopeReady && window.VisitManagerCache.isLoaded && window.VisitManagerCache.lastRpcMode === 'calendar' && ((window.globalVisits || []).length > _rowsLimitNow || (window.currentPage || 1) > 1));
        if (_needListReload && typeof window.loadVisits === 'function') {
            var _ovList = document.getElementById('tableLoadingOverlay');
            if (_ovList) _ovList.classList.remove('d-none');
            window.loadVisits(true, true);
        }
    }
};

// 🌟 2. ฟังก์ชันสลับหน้า Table List / Edit Form
 window.switchVisitView = function(viewId) {
  var listView = document.getElementById('visitListView');
  var formView = document.getElementById('visitFormView');

  if (viewId === 'visitFormView') {
      if (listView) {
          listView.classList.add('d-none');
          listView.style.display = 'none';
      }
      if (formView) {
          formView.classList.remove('d-none');
          formView.style.display = ''; // เคลียร์ Inline Style เพื่อให้ CSS Media Query ทำงานได้บน iPad/Mobile
      }
  } else {
      if (formView) {
          formView.classList.add('d-none');
          formView.style.display = 'none';
      }
      if (listView) {
          listView.classList.remove('d-none');
          listView.style.display = '';
      }
      
      var currentView = (window.VisitManagerCache && window.VisitManagerCache.currentMainView) ? window.VisitManagerCache.currentMainView : 'list';
      if (typeof window.toggleMainView === 'function') window.toggleMainView(currentView);
  }
  window.scrollTo(0, 0);
};
 

window.updateStatCards = function(totalOrArray, pendingCount, submittedCount) {
    var total = 0, pending = 0, submitted = 0;
    
    // ตรวจสอบว่ารับค่ามาเป็น Array (แบบเก่า) หรือรับเป็นตัวเลขที่คำนวณมาแล้ว (แบบใหม่)
    if (Array.isArray(totalOrArray)) {
        total = window.totalVisitsCount || totalOrArray.length;
        pending = totalOrArray.filter(function(v) { return v.Status === 'Pending'; }).length;
        submitted = totalOrArray.filter(function(v) { return v.Status === 'Submitted'; }).length;
    } else {
        total = totalOrArray || 0;
        pending = pendingCount || 0;
        submitted = submittedCount || 0;
    }

    if (document.getElementById('statTotalVisits')) document.getElementById('statTotalVisits').innerText = total;
    if (document.getElementById('statPendingVisits')) document.getElementById('statPendingVisits').innerText = pending;
    if (document.getElementById('statSubmittedVisits')) document.getElementById('statSubmittedVisits').innerText = submitted;
    if (typeof window.renderCxVisitTopbarInsight === 'function') {
        window.renderCxVisitTopbarInsight(total, pending, submitted);
    }
    if (typeof window.updateCxHeaderScopeChip === 'function') {
        window.updateCxHeaderScopeChip();
    }
};

// ==========================================
// ⛱️ 7. TOT MODAL (TIME OFF TERRITORY)
// ==========================================
// ✨ v7.22 PharmaPulse Soft-Pastel TOT Modal Polish (Status icon/tint + clean emojis + live sync)
window.syncTotStatusVisual = function() {
  var sel = document.getElementById('totStatus');
  if (!sel) return;

  // Strip raw emojis from <option> labels while keeping exact DB values intact
  Array.prototype.forEach.call(sel.options, function(opt) {
    var rawTxt = String(opt.textContent || '');
    var cleanTxt = rawTxt.replace(/[\u2705\u23F3\u274C\u26AA\u{1F7E2}\u{1F7E1}\u{1F534}\uFE0F]/gu, '').trim();
    if (cleanTxt && cleanTxt !== rawTxt) opt.textContent = cleanTxt;
  });

  // Wrap <select id="totStatus"> once in .cx-tot-status-wrap for crisp FA icon prefix
  var wrap = sel.parentElement;
  if (!wrap || !wrap.classList.contains('cx-tot-status-wrap')) {
    wrap = document.createElement('div');
    wrap.className = 'cx-tot-status-wrap';
    sel.parentNode.insertBefore(wrap, sel);
    wrap.appendChild(sel);
  }
  var ico = wrap.querySelector('.cx-tot-status-ico');
  if (!ico) {
    ico = document.createElement('i');
    ico.className = 'fa-solid fa-circle-check cx-tot-status-ico';
    ico.setAttribute('aria-hidden', 'true');
    wrap.insertBefore(ico, sel);
  }

  var valLow = String(sel.value || 'Approved').trim().toLowerCase();
  wrap.classList.remove('is-approved', 'is-pending', 'is-rejected');
  if (valLow.indexOf('pend') !== -1 || valLow.indexOf('wait') !== -1) {
    wrap.classList.add('is-pending');
    ico.className = 'fa-solid fa-hourglass-half cx-tot-status-ico';
  } else if (valLow.indexOf('rej') !== -1 || valLow.indexOf('cancel') !== -1 || valLow.indexOf('deny') !== -1) {
    wrap.classList.add('is-rejected');
    ico.className = 'fa-solid fa-circle-xmark cx-tot-status-ico';
  } else {
    wrap.classList.add('is-approved');
    ico.className = 'fa-solid fa-circle-check cx-tot-status-ico';
  }

  if (!sel.dataset.cxTotBound) {
    sel.addEventListener('change', window.syncTotStatusVisual);
    sel.dataset.cxTotBound = '1';
  }
};

window.polishTotModalUI = function() {
  var modal = document.getElementById('totModal');
  if (!modal) return;
  var appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  var isEN = (appLang === 'en');

  // Ensure crisp left-alignment on time inputs even if HTML carries text-center
  ['totStartTime', 'totEndTime'].forEach(function(tid) {
    var el = document.getElementById(tid);
    if (el) el.classList.remove('text-center');
  });

  // Clean close button aria/tooltip
  var closeBtn = modal.querySelector('.cx-tot-modal-header .btn-close, .modal-header .btn-close');
  if (closeBtn) {
    closeBtn.setAttribute('aria-label', isEN ? 'Close' : 'ปิด');
    closeBtn.setAttribute('title', isEN ? 'Close' : 'ปิด');
  }

  // Keep subtitle synced neatly across EN / TH
  var subEl = modal.querySelector('.cx-tot-modal-subtitle');
  if (subEl) {
    subEl.removeAttribute('data-i18n');
    subEl.textContent = isEN ? 'Time Off Territory & Leave Management' : 'บันทึกเวลาออกนอกพื้นที่และวันลา';
  }

  // Ensure footer button labels stay crisp & pill-styled
  var saveBtn = document.getElementById('saveTotBtn');
  if (saveBtn && !saveBtn.disabled) {
    saveBtn.classList.add('cx-tot-btn-save');
    saveBtn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i><span>' + (isEN ? 'Save' : 'บันทึก') + '</span>';
  }
  var delBtn = document.getElementById('btnDeleteTot');
  if (delBtn) {
    delBtn.classList.add('cx-tot-btn-delete');
    delBtn.innerHTML = '<i class="fa-regular fa-trash-can"></i><span>' + (isEN ? 'Delete' : 'ลบ') + '</span>';
  }
  var cancelBtn = modal.querySelector('.cx-tot-modal-footer button[data-bs-dismiss="modal"], .modal-footer button[data-bs-dismiss="modal"]');
  if (cancelBtn) {
    cancelBtn.classList.add('cx-tot-btn-cancel');
    cancelBtn.textContent = isEN ? 'Cancel' : 'ยกเลิก';
  }

  window.syncTotStatusVisual();
};

window.initTotModal = function() {
  var el = document.getElementById('totModal');
  if (!window.totModalInstance && el) {
      window.totModalInstance = new bootstrap.Modal(el, { backdrop: 'static' });
  }
  if (el && !el.dataset.cxTotShownBound) {
      el.addEventListener('show.bs.modal', function() {
          if (typeof window.polishTotModalUI === 'function') window.polishTotModalUI();
      });
      el.dataset.cxTotShownBound = '1';
  }
};

window.openAddTotModal = function() {
  var elId = document.getElementById('totId'); if(elId) elId.value = '';
  
  // 🌟 กำหนดวันที่ปัจจุบัน และสั่งตั้งค่าผ่าน Flatpickr เพื่อแสดงผลเป็น DD/MM/YYYY
  var _nowLocal = new Date();
  var todayStr = _nowLocal.getFullYear() + '-' + String(_nowLocal.getMonth() + 1).padStart(2, '0') + '-' + String(_nowLocal.getDate()).padStart(2, '0');
  var elSd = document.getElementById('totStartDate'); if(elSd) elSd.value = todayStr;
  var elEd = document.getElementById('totEndDate'); if(elEd) elEd.value = todayStr;
  
  if (window.fpTotStartInstance) window.fpTotStartInstance.setDate(todayStr, false);
  if (window.fpTotEndInstance) window.fpTotEndInstance.setDate(todayStr, false);

  var elSt = document.getElementById('totStartTime'); if(elSt) elSt.value = '';
  var elEt = document.getElementById('totEndTime'); if(elEt) elEt.value = '';
  var elRm = document.getElementById('totRemark'); if(elRm) elRm.value = '';
  var elSts = document.getElementById('totStatus'); if(elSts) elSts.value = 'Approved'; 
  
  if (typeof window.populateTotTypes === 'function') window.populateTotTypes();

  var btnDelete = document.getElementById('btnDeleteTot');
  if(btnDelete) btnDelete.classList.add('d-none');

  var titleEl = document.getElementById('totModalTitle');
  var appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  if(titleEl) titleEl.innerHTML = '<span data-i18n="title_add_tot">' + (appLang === 'en' ? 'Add TOT' : 'บันทึกวันลา / TOT') + '</span>';

  window.initTotModal();
  if (typeof window.polishTotModalUI === 'function') window.polishTotModalUI();
  if(window.totModalInstance) window.totModalInstance.show();
};

window.openEditTotModal = function(id) {
  var tot = (window.globalTotLogs || []).find(function(t) { return t.TOT_ID === id; });
  if(!tot) return;

  var elId = document.getElementById('totId'); if(elId) elId.value = tot.TOT_ID;
  
  // 🌟 ดึงค่า Start/End Date และสั่งตั้งค่าผ่าน Flatpickr เพื่อแสดงผลเป็น DD/MM/YYYY
  var startDateVal = tot.Start_Date || '';
  var endDateVal = tot.End_Date || '';
  
  var elSd = document.getElementById('totStartDate'); if(elSd) elSd.value = startDateVal;
  var elEd = document.getElementById('totEndDate'); if(elEd) elEd.value = endDateVal;

  if (window.fpTotStartInstance) {
      if (startDateVal) window.fpTotStartInstance.setDate(startDateVal, false);
      else window.fpTotStartInstance.clear();
  }
  if (window.fpTotEndInstance) {
      if (endDateVal) window.fpTotEndInstance.setDate(endDateVal, false);
      else window.fpTotEndInstance.clear();
  }

  if (typeof window.formatTimeString === 'function') {
      var elSt = document.getElementById('totStartTime'); if(elSt) elSt.value = window.formatTimeString(tot.Start_Time);
      var elEt = document.getElementById('totEndTime'); if(elEt) elEt.value = window.formatTimeString(tot.End_Time);
  }
  var elRm = document.getElementById('totRemark'); if(elRm) elRm.value = tot.Remark || '';
  var elSts = document.getElementById('totStatus'); if(elSts) elSts.value = tot.Status || 'Approved';

  if (typeof window.populateTotTypes === 'function') window.populateTotTypes();
  setTimeout(function() { 
      var tType = document.getElementById('totType');
      if(tType) tType.value = tot.TOT_Type; 
  }, 50);

  var btnDelete = document.getElementById('btnDeleteTot');
  if(btnDelete) btnDelete.classList.remove('d-none');

  var titleEl = document.getElementById('totModalTitle');
  var appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  if(titleEl) titleEl.innerHTML = '<span data-i18n="title_edit_tot">' + (appLang === 'en' ? 'Edit TOT' : 'แก้ไขวันลา / TOT') + '</span>';
  
  window.initTotModal();
  if (typeof window.polishTotModalUI === 'function') window.polishTotModalUI();
  if(window.totModalInstance) window.totModalInstance.show();
};

window.populateTotTypes = function() {
  var select = document.getElementById('totType');
  if(!select) return;
  var appLang = window.getCurrentAppLang();
  var types = (window.VisitManagerCache && window.VisitManagerCache.indexTypes) ? window.VisitManagerCache.indexTypes : [];
  var indexes = (window.VisitManagerCache && window.VisitManagerCache.indexes) ? window.VisitManagerCache.indexes : [];
  var tType = types.find(function(t) { return t.Name && (t.Name.trim().toLowerCase() === 'tot type' || t.Name.trim().toLowerCase() === 'tot'); });
  
  var html = '<option value="">-- ' + (appLang === 'en' ? 'Select Type' : 'เลือกประเภท') + ' --</option>';
  if (tType) {
      var items = indexes.filter(function(i) { return i.IndexType_ID === tType.IndexType_ID; });
      items.forEach(function(i) {
          var textTh = i.Value || ''; var textEn = i.Value1 || i.Value || '';
          html += '<option value="'+textTh+'">'+ (appLang === 'en' ? textEn : textTh) +'</option>';
      });
  } else {
      html += '<option value="Annual Leave">Annual Leave (ลาพักร้อน)</option><option value="Sick Leave">Sick Leave (ลาป่วย)</option><option value="Internal Meeting">Internal Meeting (ประชุมภายใน)</option><option value="Training">Training (อบรม)</option>';
  }
  select.innerHTML = html;
};

window.handleSaveTot = async function(e) {
  e.preventDefault();
  var btn = document.getElementById('saveTotBtn');
  var _totLangStart = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  if(btn) { btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i><span>' + (_totLangStart === 'en' ? 'Saving...' : 'กำลังบันทึก...') + '</span>'; }

  var idEl = document.getElementById('totId'); var id = idEl ? idEl.value : '';
  var crmUser = null; try { crmUser = JSON.parse(sessionStorage.getItem('crmUser')); } catch(err){}
  var repId = crmUser ? (crmUser.Rep_ID || crmUser.id || null) : null;
  var whoUpdated = crmUser ? (crmUser.Email || crmUser.Rep_Name || 'Unknown') : 'Unknown';
  
  var typeEl = document.getElementById('totType'); var sdEl = document.getElementById('totStartDate');
  var edEl = document.getElementById('totEndDate'); var stEl = document.getElementById('totStartTime');
  var etEl = document.getElementById('totEndTime'); var rmEl = document.getElementById('totRemark');
  var stsEl = document.getElementById('totStatus');

  var payload = {
      Rep_ID: repId, TOT_Type: typeEl ? typeEl.value : '', Start_Date: sdEl ? sdEl.value : '',
      End_Date: (edEl && edEl.value) ? edEl.value : (sdEl ? sdEl.value : ''),
      Start_Time: (stEl && stEl.value) ? stEl.value : null, End_Time: (etEl && etEl.value) ? etEl.value : null,
      Remark: rmEl ? rmEl.value : '', Status: stsEl ? stsEl.value : 'Approved',
      Whoupdated: whoUpdated, Whenupdated: new Date().toISOString()
  };

  var appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';

  try {
      if(id) { var {error} = await window.supabaseClient.from('TOT_Logs').update(payload).eq('TOT_ID', id); if(error) throw error; } 
      else {
          payload.TOT_ID = (typeof window.generateUUID === 'function') ? window.generateUUID() : Date.now().toString();
          var {error} = await window.supabaseClient.from('TOT_Logs').insert([payload]);
          if(error) throw error;
      }
      var msgSaved = appLang === 'en' ? "TOT record saved successfully." : "บันทึกข้อมูล TOT เรียบร้อยแล้ว";
      if (window.showToast) window.showToast(msgSaved, "success");
      
      if(window.totModalInstance) window.totModalInstance.hide();
      if (typeof window.loadVisits === 'function') await window.loadVisits(true);
  } catch(err) {
      var msgErr = appLang === 'en' ? "Error: " : "เกิดข้อผิดพลาด: ";
      if (window.showToast) window.showToast(msgErr + err.message, "error");
  } finally {
      if(btn) { btn.disabled = false; var _totSaveLbl = (typeof window.t === 'function' && window.t('btn_save') !== 'btn_save') ? window.t('btn_save') : (appLang === 'th' ? 'บันทึก' : 'Save'); btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i><span data-i18n="btn_save">' + _totSaveLbl + '</span>'; }
  }
};

 window.deleteTot = function() {
  var idEl = document.getElementById('totId'); 
  var id = idEl ? idEl.value : '';
  if(!id) return;
  
  var appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  var confirmMsg = appLang === 'en' ? "Are you sure you want to delete this record?" : "คุณแน่ใจหรือไม่ที่จะลบข้อมูลนี้?";
  
  // 🌟 เรียกใช้ customConfirm พร้อมส่งฟังก์ชันลบฐานข้อมูลเข้าไปทำงานทีหลัง
  window.customConfirm(confirmMsg, async function() {
      try {
          var {error} = await window.supabaseClient.from('TOT_Logs').delete().eq('TOT_ID', id);
          if (error) throw error;
          
          var msgDeleted = appLang === 'en' ? "Record deleted successfully." : "ลบข้อมูลเรียบร้อยแล้ว";
          if (window.showToast) window.showToast(msgDeleted, "success");
          
          if(window.totModalInstance) window.totModalInstance.hide();
          if (typeof window.loadVisits === 'function') await window.loadVisits(true);
      } catch(err) {
          var msgErr = appLang === 'en' ? "Error: " : "เกิดข้อผิดพลาด: ";
          if (window.showToast) window.showToast(msgErr + err.message, "error");
          else window.customAlert(msgErr + err.message, "error");
      }
  });
};

// ==========================================
// 📥 8. DROPDOWNS & PERMISSIONS SETUP
// ==========================================
  // 🚀 loadDropdowns (Pure Server-Side - ดึงเฉพาะ Master Data และตัวเลือกตามสิทธิ์เท่านั้น)
 window.loadDropdowns = async function(forceReload) {
  window.isPermissionCalculated = false;
  // 🎯 จำค่าเดิมที่ผู้ใช้เลือกไว้ เพื่อเซ็ตกลับคืนหลังจากสร้างกล่องใหม่เสร็จ
  var oldDocVal = window.tomSelectDocInstance ? window.tomSelectDocInstance.getValue() : '';
  var oldPurpVal = window.tomSelectPurposeInstance ? window.tomSelectPurposeInstance.getValue() : ''; 
  var oldStatusVal = window.tomSelectStatusInstance ? window.tomSelectStatusInstance.getValue() : '';

  try {
    var crmUser = null; 
    try { crmUser = JSON.parse(sessionStorage.getItem('crmUser')); } catch(err) {}
    var myRepId = crmUser ? String(crmUser.Rep_ID || crmUser.id || crmUser.User_ID || '').trim() : '';

    window.VisitManagerCache = window.VisitManagerCache || {};
    var _prevOwnerDd = window.VisitManagerCache.ownerId || window.VisitManagerCache.dropdownOwnerId || '';
    if (_prevOwnerDd && _prevOwnerDd !== myRepId) {
        window.VisitManagerCache = { ownerId: myRepId, dropdownOwnerId: myRepId, dropdownsLoaded: false, currentMainView: 'list' };
        forceReload = true;
    } else {
        window.VisitManagerCache.ownerId = myRepId;
        window.VisitManagerCache.dropdownOwnerId = myRepId;
    }

    var appLang = window.getCurrentAppLang();
    var sb = window.supabaseClient || window.supabase;

    // 1. Status Dropdown (Static) -> 🎯 สร้างใหม่ทุกครั้งเพื่อแปลภาษา
    var statusSelect = document.getElementById('filterVisitStatus');
    if (statusSelect) {
        // 🛑 ตัดสายชนวน! ลบ onchange ออกจาก HTML ต้นฉบับ ป้องกันการโหลดตารางทันที
        statusSelect.onchange = null;
        statusSelect.removeAttribute('onchange');

        var optAllStatus = appLang === 'th' ? '- สถานะทั้งหมด -' : '- All Status -';
        if (typeof TomSelect !== 'undefined') {
            window.safeDestroyTs(window.tomSelectStatusInstance);
            statusSelect.innerHTML = '<option value=""></option>'; 
            
            window.tomSelectStatusInstance = new TomSelect('#filterVisitStatus', {
                valueField: 'value',
                searchField: ['text'],
                controlInput: null, 
                options: [
                    { value: '', text: optAllStatus, iconHtml: '<i class="fa-solid fa-circle-dot cx-st-ico is-all"></i>', badgeClass: '' },
                    { value: 'Pending', text: appLang === 'th' ? 'รอส่ง (Pending)' : 'Pending', iconHtml: '<i class="fa-solid fa-hourglass-half cx-st-ico is-pending"></i>', badgeClass: 'badge badge-soft-pending' },
                    { value: 'Submitted', text: appLang === 'th' ? 'ส่งแล้ว (Submitted)' : 'Submitted', iconHtml: '<i class="fa-solid fa-circle-check cx-st-ico is-submitted"></i>', badgeClass: 'badge badge-soft-success' }
                ],
                allowEmptyOption: true,
                create: false,
                placeholder: optAllStatus,
                dropdownParent: null, // 🎯 [FIX] เปลี่ยนเป็น null เพื่อแก้อาการเมนูแว๊บๆ/กระตุก
                render: {
                    option: function(data, escape) {
                        return '<div class="d-flex align-items-center gap-2">' + (data.iconHtml || '') + '<span>' + escape(data.text) + '</span></div>';
                    },
                    item: function(data, escape) {
                        return '<div class="d-flex align-items-center gap-2">' + (data.iconHtml || '') + '<span>' + escape(data.text) + '</span></div>';
                    }
                },
                onChange: function(value) { 
                    // 🛑 ไม่สั่ง filterVisits() ตรงนี้แล้ว รอผู้ใช้กดปุ่ม Apply 
                }
            });
            if (oldStatusVal) window.tomSelectStatusInstance.setValue(oldStatusVal, true);
        }
    }

    // 2. ดึง Master Data 
    if (forceReload || !window.VisitManagerCache.dropdownsLoaded) {
        var userRole = crmUser ? String(crmUser.Role || crmUser.role || '').toUpperCase().trim() : '';
        var adminRoles = ['ADMIN', 'STAFF', 'DIRECTOR', 'EXECUTIVE', 'SYSTEM ADMIN'];
        var isGlobal = window.myIsGlobalViewer || adminRoles.indexOf(userRole) !== -1;
        var isProductManager = window.myIsProductManager || userRole.indexOf('PRODUCT MANAGER') !== -1 || userRole === 'PM';
        var isBuHead = window.myIsBuHead || (!isGlobal && !isProductManager && (userRole.indexOf('BU') !== -1 || userRole.indexOf('HEAD') !== -1));
        var isManager = window.myIsManager || (!isGlobal && !isProductManager && !isBuHead && (userRole.indexOf('MANAGER') !== -1 || userRole.indexOf('LEAD') !== -1));

        var userBuId = String(crmUser ? (crmUser.BU_ID || crmUser.BU || crmUser.bu_id || window.myUserBuId || '') : '').trim().toLowerCase();
        var userTeamId = String(crmUser ? (crmUser.Team_ID || crmUser.Team || crmUser.team_id || window.myUserTeamId || '') : '').trim().toLowerCase();
        var userTerrId = String(crmUser ? (crmUser.Territory_ID || crmUser.Territory || crmUser.territory_id || window.myUserTerritoryId || '') : '').trim().toLowerCase();

        var allowedTerIds = [];
        var allowedDocIds = [];

        var useRpcForVisitDD = !!window._rpcScopeReady;
        if (!useRpcForVisitDD && !isGlobal) {
            if (isProductManager) {
                var pmProdsRaw = sessionStorage.getItem('pmProducts');
                var pmProdIds = pmProdsRaw ? JSON.parse(pmProdsRaw) : [];
                if ((!pmProdIds || pmProdIds.length === 0) && myRepId) {
                    var { data: rpFallback } = await sb.from('Rep_Products').select('Product_ID').eq('Rep_ID', myRepId);
                    pmProdIds = (rpFallback || []).map(r => String(r.Product_ID)).filter(Boolean);
                    sessionStorage.setItem('pmProducts', JSON.stringify(pmProdIds));
                }
                if (pmProdIds.length > 0) {
                    var { data: pmTpRows } = await sb.from('Products_Team').select('Team_ID').in('Product_ID', pmProdIds);
                    var pmTeamIds = [...new Set((pmTpRows || []).map(r => String(r.Team_ID)).filter(Boolean))];
                    if (pmTeamIds.length > 0) {
                        var { data: pmTerRows } = await sb.from('Territory').select('Territory_ID').in('Team_ID', pmTeamIds);
                        (pmTerRows || []).forEach(ter => {
                            var tidLow = String(ter.Territory_ID).toLowerCase();
                            if (tidLow && allowedTerIds.indexOf(tidLow) === -1) allowedTerIds.push(tidLow);
                        });
                    }
                    var { data: vpDocs } = await sb.from('Visit_Products').select('Visit_ID').in('Product_ID', pmProdIds);
                    var vIds = [...new Set((vpDocs || []).map(vp => vp.Visit_ID).filter(Boolean))];
                    var vChunksDd = (typeof window.chunkArray === 'function') ? window.chunkArray(vIds, 100) : [vIds];
                    for (var cdi = 0; cdi < vChunksDd.length; cdi++) {
                        if (vChunksDd[cdi].length === 0) continue;
                        var { data: vLogs } = await sb.from('Visit_Logs').select('Doc_ID').in('Visit_ID', vChunksDd[cdi]);
                        (vLogs || []).forEach(v => {
                            if (v.Doc_ID && allowedDocIds.indexOf(String(v.Doc_ID)) === -1) allowedDocIds.push(String(v.Doc_ID));
                        });
                    }
                }
            } else if (isBuHead && userBuId) {
                var { data: buTeams } = await sb.from('Team').select('Team_ID').eq('BU_ID', userBuId);
                var buTeamIds = (buTeams || []).map(t => String(t.Team_ID).toLowerCase());
                if (buTeamIds.length > 0) {
                    var { data: buTers } = await sb.from('Territory').select('Territory_ID').in('Team_ID', buTeamIds);
                    buTers.forEach(ter => allowedTerIds.push(String(ter.Territory_ID).toLowerCase()));
                }
            } else if (isManager && userTeamId) {
                var { data: mgrTers } = await sb.from('Territory').select('Territory_ID').eq('Team_ID', userTeamId);
                (mgrTers || []).forEach(t => allowedTerIds.push(String(t.Territory_ID).toLowerCase()));
            } else if (userTerrId) {
                allowedTerIds.push(userTerrId);
            }

            if (allowedTerIds.length > 0) {
                var { data: assignData } = await sb.from('Assignment').select('Account_ID').eq('Type', 'Doctor').in('Territory_ID', allowedTerIds);
                (assignData || []).forEach(a => {
                    if (a.Account_ID && allowedDocIds.indexOf(String(a.Account_ID)) === -1) {
                        allowedDocIds.push(String(a.Account_ID));
                    }
                });
            }
        }

        window.myAllowedDocIds = allowedDocIds;

        var fetchAssignedDoctorsSafe = async function() {
            if (useRpcForVisitDD) return { data: [] };
            var docCols = 'Doc_ID, Doc_Name, Doc_Name_TH, Hospital_ID, Status, Hospitals(Hospital_ID, Hospital, Known_As)';
            if (isGlobal) {
                var allG = [];
                for (var pg = 0; pg < 30; pg++) {
                    var gRes = await sb.from('Doctors').select(docCols).eq('Status', 'Active').order('Doc_Name', { ascending: true }).range(pg * 1000, (pg + 1) * 1000 - 1);
                    if (gRes.error || !gRes.data || gRes.data.length === 0) break;
                    allG = allG.concat(gRes.data);
                    if (gRes.data.length < 1000) break;
                }
                return { data: allG };
            }
            if (allowedDocIds.length === 0) return { data: [] };
            if (allowedDocIds.length <= 120) {
                return sb.from('Doctors').select(docCols).eq('Status', 'Active').in('Doc_ID', allowedDocIds).order('Doc_Name', { ascending: true });
            }
            var allowedSetV = new Set(allowedDocIds.map(function(id) { return String(id).trim().toLowerCase(); }));
            var matchedV = [];
            if (allowedDocIds.length <= 600) {
                for (var ci = 0; ci < allowedDocIds.length; ci += 100) {
                    var ch = allowedDocIds.slice(ci, ci + 100);
                    var cRes = await sb.from('Doctors').select(docCols).eq('Status', 'Active').in('Doc_ID', ch);
                    if (cRes.data && cRes.data.length > 0) matchedV = matchedV.concat(cRes.data);
                }
            } else {
                for (var pg2 = 0; pg2 < 30; pg2++) {
                    var sRes = await sb.from('Doctors').select(docCols).eq('Status', 'Active').order('Doc_Name', { ascending: true }).range(pg2 * 1000, (pg2 + 1) * 1000 - 1);
                    if (sRes.error || !sRes.data || sRes.data.length === 0) break;
                    for (var j2 = 0; j2 < sRes.data.length; j2++) {
                        if (allowedSetV.has(String(sRes.data[j2].Doc_ID || '').trim().toLowerCase())) {
                            matchedV.push(sRes.data[j2]);
                        }
                    }
                    if (sRes.data.length < 1000) break;
                }
            }
            matchedV.sort(function(a, b) { return String(a.Doc_Name || '').localeCompare(String(b.Doc_Name || '')); });
            return { data: matchedV };
        };

        var promises = [
            fetchAssignedDoctorsSafe(),
            sb.from('Products').select('*').order('Product', { ascending: true }),
            sb.from('Territory').select('Territory_ID, Territory, Team_ID'),
            sb.from('IndexType').select('*'),
            (typeof window.fetchAllRecords === 'function' ? window.fetchAllRecords('Index', function(q) { return q.order('Value', { ascending: true }); }) : sb.from('Index').select('*').order('Value', { ascending: true })),
            sb.from('Rep_Users').select('Rep_ID, Rep_Name, Email, Role, BU_ID, Team_ID, Territory_ID, Status'),
            sb.from('Team').select('*'),
            sb.from('BU').select('*'),
            sb.from('Products_Team').select('*')
        ];

        var results = await Promise.all(promises);

        window.VisitManagerCache.assignedDoctors = (results[0] && results[0].data) ? results[0].data : [];
        window.VisitManagerCache.allProductsMaster = (results[1] && results[1].data) ? results[1].data : [];
        window.VisitManagerCache.territories = (results[2] && results[2].data) ? results[2].data : [];
        window.VisitManagerCache.indexTypes = (results[3] && results[3].data) ? results[3].data : [];
        window.VisitManagerCache.indexes = Array.isArray(results[4]) ? results[4] : ((results[4] && results[4].data) ? results[4].data : []);
        window.VisitManagerCache.users = (results[5] && results[5].data) ? results[5].data : [];
        window.VisitManagerCache.teams = (results[6] && results[6].data) ? results[6].data : [];
        window.VisitManagerCache.bus = (results[7] && results[7].data) ? results[7].data : [];
        window.VisitManagerCache.teamProdLinks = (results[8] && results[8].data) ? results[8].data : [];
        window.VisitManagerCache.products = (typeof window.filterProductsByUserScope === 'function')
            ? window.filterProductsByUserScope(
                window.VisitManagerCache.allProductsMaster,
                window.VisitManagerCache.teamProdLinks,
                window.VisitManagerCache.teams,
                window.VisitManagerCache.territories
              )
            : window.VisitManagerCache.allProductsMaster;
        window.VisitManagerCache.dropdownsLoaded = true;
    }

    window.globalAssignedDoctors = window.VisitManagerCache.assignedDoctors || [];
    window.globalTerritoryList = window.VisitManagerCache.territories || [];
    window.globalUsersList = window.VisitManagerCache.users || [];
    window.globalTeamList = window.VisitManagerCache.teams || window.globalTeamList || [];
    window.globalBuList = window.VisitManagerCache.bus || window.globalBuList || [];
    window.globalProductsList = (typeof window.filterProductsByUserScope === 'function')
        ? window.filterProductsByUserScope(
            window.VisitManagerCache.allProductsMaster || window.VisitManagerCache.products || [],
            window.VisitManagerCache.teamProdLinks || [],
            window.globalTeamList,
            window.globalTerritoryList
          )
        : (window.VisitManagerCache.products || []);
    if (typeof window.updateCxHeaderScopeChip === 'function') window.updateCxHeaderScopeChip();

    var openFormEl = document.getElementById('visitFormView');
    var openVisitIdEl = document.getElementById('visitId');
    if (openFormEl && !openFormEl.classList.contains('d-none') && (!openVisitIdEl || !openVisitIdEl.value)) {
        if (typeof window.initUserInfo === 'function') window.initUserInfo();
    }

    if (typeof window.buildDataIndexes === 'function') window.buildDataIndexes(); 

    if (typeof window.renderCoachDropdown === 'function') {
        window.renderCoachDropdown();
    }

    // 3. ปั้น Doctor Dropdown (v7.5: Remote Search 30 rows/call on RPC -> silky smooth on Admin & iPad!)
    var docSelect = document.getElementById('visitDocId');
    if (docSelect) {
      if (window._rpcScopeReady && typeof TomSelect !== 'undefined') {
          docSelect.innerHTML = '<option value=""></option>';
          window.safeDestroyTs(window.tomSelectDocInstance);
          window.tomSelectDocInstance = new TomSelect('#visitDocId', {
              create: false,
              valueField: 'value',
              labelField: 'text',
              searchField: ['text'],
              placeholder: appLang === 'th' ? '-- ค้นหา/เลือกแพทย์ --' : '-- Search/Select Doctor --',
              maxOptions: 30,
              loadThrottle: 250,
              preload: 'focus',
              dropdownParent: 'body',
              shouldLoad: function() { return true; },
              load: function(query, callback) {
                  var sc = (typeof window.getCrmRoleScope === 'function')
                      ? window.getCrmRoleScope()
                      : { roleMode: (window.myIsGlobalViewer ? 'GLOBAL' : 'SALES') };
                  sb.rpc('rpc_search_doctors', {
                      p_role_mode: sc.roleMode,
                      p_rep_id: sc.repId || null,
                      p_bu_id: sc.buId || null,
                      p_team_id: sc.teamId || null,
                      p_territory_id: sc.territoryId || null,
                      p_product_ids: sc.productIds || null,
                      p_query: query || '',
                      p_limit: 30
                  }).then(function(res) {
                      if (res.error || !Array.isArray(res.data)) { callback(); return; }
                      window._docIndex = window._docIndex || {};
                      var opts = res.data.map(function(d) {
                          var idKey = String(d.Doc_ID || '').trim();
                          if (idKey) {
                              window._docIndex[idKey] = d;
                              window._docIndex[idKey.toLowerCase()] = d;
                          }
                          var en = d.Doc_Name || '';
                          var th = (d.Doc_Name_TH && d.Doc_Name_TH.indexOf('???') === -1) ? d.Doc_Name_TH : '';
                          return { value: d.Doc_ID, text: en + (th ? ' (' + th + ')' : '') };
                      });
                      callback(opts);
                  }).catch(function() { callback(); });
              }
          });
          if (oldDocVal) {
              if (typeof window.setTomSelectValue === 'function') window.setTomSelectValue(window.tomSelectDocInstance, oldDocVal);
              else window.tomSelectDocInstance.setValue(oldDocVal, true);
          }
      } else {
          docSelect.innerHTML = '<option value=""></option>';
          window.globalAssignedDoctors.forEach(function(d) {
            var nameEN = d.Doc_Name || '';
            var nameTH = (d.Doc_Name_TH && d.Doc_Name_TH.indexOf('???') === -1) ? d.Doc_Name_TH : '';
            var opt = document.createElement('option');
            opt.value = d.Doc_ID || d.id;
            opt.textContent = nameEN + (nameTH ? ' (' + nameTH + ')' : '');
            docSelect.appendChild(opt);
          });

          if (typeof TomSelect !== 'undefined') {
              window.safeDestroyTs(window.tomSelectDocInstance);
              window.tomSelectDocInstance = new TomSelect('#visitDocId', {
                  create: false,
                  searchField: ["text"],
                  sortField: { field: "text", direction: "asc" },
                  placeholder: appLang === 'th' ? '-- ค้นหา/เลือกแพทย์ --' : '-- Search/Select Doctor --',
                  maxOptions: 200,
                  dropdownParent: 'body'
              });
              if (oldDocVal) window.tomSelectDocInstance.setValue(oldDocVal, true);
          }
      }
    }

    // 4. ตั้งค่า Rep และ Territory Filter Dropdowns
    if (typeof window.setupFiltersDropdowns === 'function') {
        await window.setupFiltersDropdowns(crmUser, []);
    }

   // 5. ปั้น Purpose Dropdown (สำหรับในฟอร์ม และ แผง Filter)
    var purposeSelect = document.getElementById('visitPurpose');
    var filterPurposeSelect = document.getElementById('filterVisitPurpose'); // 🌟 ตัวใหม่สำหรับ Filter
    
    if (purposeSelect || filterPurposeSelect) { 
      var types = window.VisitManagerCache.indexTypes || []; 
      var indexes = window.VisitManagerCache.indexes || [];
      
      var purposeTypes = types.filter(function(t) { 
        var name = (t.Name || '').trim().toLowerCase();
        return String(t.IndexType_ID) === '9e6feb89-83e2-4c83-a0e5-5fbd057afbf2' || name === 'purpose' || name === 'callpurpose' || name === 'call purpose';
      });

      var typeIds = purposeTypes.map(function(t) { return t.IndexType_ID; });
      var purposeItems = indexes.filter(function(i) { return typeIds.indexOf(i.IndexType_ID) !== -1; });

      var purposeData = [];
      purposeItems.forEach(function(i) {
          var valTH = i.Value || ''; var valEN = i.Value1 || valTH; 
          var dispText = (appLang === 'en') ? valEN : valTH; 
          
          // 🌟 [FIX]: ควานหา ID ให้เจอ ไม่ว่า Supabase จะคืนตัวพิมพ์เล็กหรือใหญ่ ถ้าหาไม่เจอจริงๆ ให้ใช้ชื่อข้อความไปเลย
          var pVal = i.Index_ID || i.index_id || i.id || i.Value || ''; 
          purposeData.push({ value: String(pVal).trim(), text: dispText });
      });
      if (typeof TomSelect !== 'undefined') {
          // 5.1 🌟 ผูก TomSelect ให้ในฟอร์มบันทึกเยี่ยม
          if (purposeSelect) {
              window.safeDestroyTs(window.tomSelectPurposeInstance);
              purposeSelect.innerHTML = '<option value=""></option>'; 
              window.tomSelectPurposeInstance = new TomSelect('#visitPurpose', { 
                  options: purposeData, 
                  valueField: 'value', labelField: 'text', searchField: ["text"], 
                  placeholder: appLang === 'th' ? '-- เลือกวัตถุประสงค์ --' : '-- Select Purpose --', 
                  create: false, dropdownParent: 'body'
              });
              if (oldPurpVal) window.tomSelectPurposeInstance.setValue(oldPurpVal, true);
          }

        // 5.2 🌟 เปลี่ยน Purpose ให้เป็น Checkbox Tree เหมือน Employee/Area
          if (filterPurposeSelect) {
              window.safeDestroyTs(window.tomSelectFilterPurposeInstance);
              filterPurposeSelect.style.display = 'none'; // ซ่อน Dropdown เดิม
              
              // สร้างกล่อง Container สไตล์เดียวกับ Employee
              var containerId = 'containerFilterPurpose';
              var containerEl = document.getElementById(containerId);
              if (!containerEl) {
                  containerEl = document.createElement('div');
                  containerEl.id = containerId;
                  // ใส่ CSS ให้หน้าตาเหมือนกล่อง Employee เป๊ะๆ
                  containerEl.className = 'border rounded-3 p-2 bg-white mt-1 overflow-auto shadow-sm';
                  containerEl.style.maxHeight = ''; 
                  filterPurposeSelect.parentNode.insertBefore(containerEl, filterPurposeSelect.nextSibling);
              }

              // แปลงข้อมูลให้อยู่ในรูปแบบ Tree 
              var purposeTree = [{
                  id: 'fld_purpose_all',
                  text: (appLang === 'th' ? 'วัตถุประสงค์ทั้งหมด' : 'All Purposes'),
                  iconHtml: '<i class="fa-solid fa-bullseye cx-tree-ic cx-tic-rose"></i>',
                  isLeaf: false,
                  children: purposeData.map(function(p) {
                      return { id: 'purp_' + p.value, value: p.value, text: p.text, isLeaf: true };
                  })
              }];

              // สั่งวาด Checkbox ลงกล่อง
              window.renderTreeCheckboxList(containerId, purposeTree, 'purpose');
          }
      }
    }

    window.isPermissionCalculated = true;
  } catch (err) { 
    console.error("Error loading dropdowns:", err.message); 
  }
};
 
// 🎯 ฟังก์ชันล้างค่าวันที่ด้านนอก (ผูกกับปุ่ม x)
window.clearDateFilterExternal = function(e) {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    
    // 🌟 1. โชว์ Loading Overlay ทันทีก่อนทำสิ่งอื่น เพื่อบังหน้าจอไว้ก่อน!
    var overlay = document.getElementById('tableLoadingOverlay');
    if (overlay) overlay.classList.remove('d-none');
    
    // 🌟 2. เปิดโหมด Clearing เพื่อหยุดไม่ให้ Flatpickr รันตารางซ้ำซ้อน
    window._isClearingFilters = true;
    window._cxVisitQuickRange = 'all';

    // 🌟 3. ล้างค่า Flatpickr (จะไม่โหลดตารางแล้วเพราะติด _isClearingFilters)
    if (window.fpStartInstance) window.fpStartInstance.clear();
    if (window.fpEndInstance) window.fpEndInstance.clear();
    
    var stDate = document.getElementById('filterStartDate');
    var endDate = document.getElementById('filterEndDate');
    if (stDate) stDate.value = '';
    if (endDate) endDate.value = '';

    // 🌟 4. ซ่อนปุ่มกากบาทกลับไป
    var clearBtn = document.getElementById('btnClearDateFilter');
    if (clearBtn) clearBtn.classList.add('d-none');
    if (typeof window.syncVisitResetBtn === 'function') window.syncVisitResetBtn();

    // 🌟 5. ปลดโหมด Clearing แล้วสั่งโหลดตารางหลักแบบสมบูรณ์
    setTimeout(function() {
        window._isClearingFilters = false;
        if (typeof window.filterVisits === 'function') window.filterVisits();
    }, 50); // ดีเลย์สั้นๆ เพื่อให้ชัวร์ว่า Flatpickr ถูกเคลียร์สนิทแล้ว
};
   
 // 🌟 3. ปรับ setupFiltersDropdowns ให้เป็น Async และ Query โครงสร้างทีม/เขต/PM ให้ครบถ้วนแบบ 100% 
 
 // 🎯 1. ฟังก์ชันวาด Tree-View Checkbox แบบย่อขยายได้
window.renderTreeCheckboxList = function(containerId, dataTree, type) {
    var container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = '';

    if (!dataTree || dataTree.length === 0) {
        container.innerHTML = '<div class="text-muted small text-center py-2">No options available</div>';
        return;
    }

    var escTxt = function(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    };
    var autoExpandSingleRoot = (type === 'purpose' || dataTree.length === 1);

    var buildHtml = function(nodes, isRoot, expandSelf) {
        var ulCls = isRoot ? 'tree-list' : (expandSelf ? 'expanded' : '');
        var html = '<ul class="' + ulCls + '">';
        nodes.forEach(function(node) {
            var hasChildren = node.children && node.children.length > 0;
            var shouldExpandKids = !!(hasChildren && isRoot && autoExpandSingleRoot);
            var toggleIcon = hasChildren
                ? '<i class="fa-solid ' + (shouldExpandKids ? 'fa-chevron-down' : 'fa-chevron-right') + ' tree-toggle-icon" onclick="window.toggleTreeNode(this)"></i>'
                : '<span class="tree-toggle-icon empty" aria-hidden="true"></span>';
            var plainText = String(node.text || '');
            var icoHtml = node.iconHtml || '';

            html += '<li class="tree-node-item" data-text="' + escTxt(plainText.toLowerCase()) + '" data-type="' + type + '">';
            html += '  <div class="tree-item-row">';
            html += '    ' + toggleIcon;
            html += '    <input class="form-check-input cursor-pointer chk-tree-' + type + (node.isLeaf ? ' chk-leaf' : '') + '" type="checkbox" value="' + escTxt(node.value || '') + '" id="chk_' + type + '_' + escTxt(node.value || node.id) + '" onchange="window.handleTreeCheckboxChange(this, \'' + type + '\')">';
            html += '    <label class="form-check-label cx-tree-lbl cursor-pointer mb-0" for="chk_' + type + '_' + escTxt(node.value || node.id) + '" title="' + escTxt(plainText) + '">' + icoHtml + '<span class="cx-tree-txt">' + escTxt(plainText) + '</span></label>';
            html += '  </div>';

            if (hasChildren) {
                html += buildHtml(node.children, false, shouldExpandKids);
            }
            html += '</li>';
        });
        html += '</ul>';
        return html;
    };

    container.innerHTML = buildHtml(dataTree, true, false);
};

// 🎯 2. สลับลูกศรย่อขยาย
window.toggleTreeNode = function(iconEl) {
    var childUl = iconEl.closest('li').querySelector(':scope > ul');
    if (childUl) {
        var isExpanded = childUl.classList.toggle('expanded');
        iconEl.classList.toggle('fa-chevron-down', isExpanded);
        iconEl.classList.toggle('fa-chevron-right', !isExpanded);
    }
};

// 🎯 3. จัดการสถานะ แม่-ลูก (ติ๊กถูก, ขีดลบ, ว่างเปล่า)
window.handleTreeCheckboxChange = function(checkbox, type) {
    var li = checkbox.closest('li');
    if (!li) return;
    
    // 3.1 สั่งลูกทุกคนให้เปลี่ยนตามแม่ (ปรับให้รองรับโครงสร้าง HTML ทุกรูปแบบ)
    var childCheckboxes = li.querySelectorAll('ul input[type="checkbox"]');
    childCheckboxes.forEach(function(childChk) {
        childChk.checked = checkbox.checked;
        childChk.indeterminate = false;
    });

    // 3.2 สั่งเช็กสถานะย้อนกลับไปหาแม่ทุกชั้น
    window.updateTreeAncestorState(li, type);
};

window.updateTreeAncestorState = function(li, type) {
    var parentUl = li.parentElement;
    if (!parentUl || parentUl.classList.contains('tree-list')) return; 

    var parentLi = parentUl.closest('li');
    if (!parentLi) return;

    var parentCheckbox = parentLi.querySelector('.tree-item-row input[type="checkbox"]');
    if (!parentCheckbox) return;

    var siblingCheckboxes = parentUl.querySelectorAll(':scope > li > .tree-item-row input[type="checkbox"]');
    if (!siblingCheckboxes || siblingCheckboxes.length === 0) {
        siblingCheckboxes = parentUl.querySelectorAll('li > .tree-item-row input[type="checkbox"]');
    }

    var checkedCount = 0;
    var indeterminateCount = 0;

    siblingCheckboxes.forEach(function(cb) {
        if (cb.checked) checkedCount++;
        if (cb.indeterminate) indeterminateCount++;
    });

    if (checkedCount === siblingCheckboxes.length && siblingCheckboxes.length > 0) {
        parentCheckbox.checked = true;
        parentCheckbox.indeterminate = false;
    } else if (checkedCount === 0 && indeterminateCount === 0) {
        parentCheckbox.checked = false;
        parentCheckbox.indeterminate = false;
    } else {
        parentCheckbox.checked = false;
        parentCheckbox.indeterminate = true; 
    }

    window.updateTreeAncestorState(parentLi, type);
}; 

// 🎯 4. ระบบค้นหาอัจฉริยะ (ค้นหาเจอ ➔ กางแม่ ➔ ซ่อนตัวที่ไม่เกี่ยว)
window.filterCheckboxList = function(type, keyword) {
    var term = (keyword || '').toLowerCase();
    var allItems = document.querySelectorAll('.tree-node-item[data-type="' + type + '"]');
    
    if (!term) {
        // ล้างคำค้นหา: โชว์ทุกตัว และพับเก็บให้เรียบร้อย
        allItems.forEach(function(el) { 
            el.classList.remove('d-none');
            var ul = el.querySelector(':scope > ul');
            var icon = el.querySelector(':scope > .tree-item-row .tree-toggle-icon.fa-chevron-down');
            if (ul) ul.classList.remove('expanded');
            if (icon) { icon.classList.remove('fa-chevron-down'); icon.classList.add('fa-chevron-right'); }
        });
        return;
    }

    // ซ่อนทั้งหมดก่อน
    allItems.forEach(function(el) { el.classList.add('d-none'); });

    // หาตัวที่ตรงกับคำค้นหา
    allItems.forEach(function(el) {
        var text = el.getAttribute('data-text') || '';
        if (text.indexOf(term) !== -1) {
            // โชว์ตัวเอง
            el.classList.remove('d-none');
            
            // โชว์แม่ทุกชั้น และสั่งให้แม่กาง (Expand) อัตโนมัติ
            var parentLi = el.parentElement.closest('li');
            while (parentLi) {
                parentLi.classList.remove('d-none');
                var ul = parentLi.querySelector(':scope > ul');
                var icon = parentLi.querySelector(':scope > .tree-item-row .tree-toggle-icon');
                if (ul) ul.classList.add('expanded');
                if (icon && icon.classList.contains('fa-chevron-right')) {
                    icon.classList.remove('fa-chevron-right');
                    icon.classList.add('fa-chevron-down');
                }
                parentLi = parentLi.parentElement.closest('li');
            }
        }
    });
};

// 🎯 5. ปุ่ม Select All / Clear
window.toggleAllCheckboxes = function(type, isSelectAll) {
    var rootCheckboxes = document.querySelectorAll('.tree-list > li > .tree-item-row .chk-tree-' + type);
    rootCheckboxes.forEach(function(chk) {
        if (!chk.closest('li').classList.contains('d-none')) {
            chk.checked = isSelectAll;
            chk.indeterminate = false;
            window.handleTreeCheckboxChange(chk, type); // กระจายคำสั่งไปให้ลูกๆ
        }
    });
};

// 🎯 6. ดึงเฉพาะค่า "ลูกตาสีดำ" (Leaf Node) ที่ถูกเลือกไปใช้ Query Database
  
window.getCheckedFilterValues = function(type) {
    // 🌟 เปลี่ยนมาหาจาก Class แทน ID เพื่อกวาดให้ครบทุกแผงที่ถูกติ๊ก
    var checkedBoxes = document.querySelectorAll('.chk-tree-' + type + ':checked');
    var values = [];
    
    checkedBoxes.forEach(function(chk) {
        var val = chk.value;
        if (!val || val === 'on' || val === 'undefined') val = chk.id.replace('chk_' + type + '_', '');
        
        if (val && val !== 'on' && val !== 'undefined' && val !== 'null' && val !== '') {
            // ลอกคราบเอาเฉพาะรหัสเพียวๆ
            val = val.replace('ter_tm_', '').replace('tm_ter_', '')
                     .replace('ter_bu_', '').replace('bu_ter_', '')
                     .replace('bu_rep_', '').replace('grp_sales_', '')
                     .replace('rep_', '').replace('ter_', '');
            if (values.indexOf(val) === -1) values.push(val);
        }
    });
    
    return values;
};
  
// 🌟 5. ฟังก์ชันตั้งค่า Advanced Filters แบบ Checkbox
 // ==========================================
// 🎯 1. ฟังก์ชันตั้งค่า Advanced Filters แบบ Checkbox (Role-Based Dynamic Tree)
// ==========================================
window.setupFiltersDropdowns = async function(crmUser, productsTeamList) {
    var appLang = (typeof window.getCurrentAppLang === 'function' && window.getCurrentAppLang()) ? window.getCurrentAppLang() : 'en';

    var advBtn = document.getElementById('btnAdvFilterDropdown');
    if (advBtn) {
        advBtn.setAttribute('data-bs-auto-close', 'outside');
    }

    if (!window._filterDropdownFixApplied) {
        document.addEventListener('hide.bs.dropdown', function(e) {
            if (window._allowFilterClose) return;

            var filterZone = document.getElementById('visitFilterZoneGroup') || document.getElementById('visitFilterZone');
            if (filterZone && e.target.contains(filterZone)) {
                if (e.clickEvent) {
                    var clickedEl = e.clickEvent.target;
                    var isInsideFilter = clickedEl.closest('#visitFilterZoneGroup, #visitFilterZone') !== null;
                    var isToggleBtn = clickedEl.closest('[data-bs-toggle="dropdown"]');

                    if (!isToggleBtn && isInsideFilter) {
                        e.preventDefault(); 
                    }
                }
            }
        });
        window._filterDropdownFixApplied = true;
    }

    var btnApply = document.getElementById('btnApplyAdvancedFilters');
    if (btnApply && !btnApply.dataset.bound) {
        btnApply.innerHTML = '<i class="fa-solid fa-check"></i> <span>' + (appLang === 'th' ? 'นำไปใช้' : 'Apply') + '</span>';
        
        btnApply.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            
            var originalHtml = btnApply.innerHTML;
            btnApply.innerHTML = '<i class="fa-solid fa-spinner fa-spin me-1"></i> ' + (appLang === 'th' ? 'กำลังโหลด...' : 'Applying...');
            btnApply.disabled = true;

            setTimeout(function() {
                window._allowFilterClose = true; 
                var advBtn = document.getElementById('btnAdvFilterDropdown');
                if (advBtn && typeof bootstrap !== 'undefined') {
                    var bsDropdown = bootstrap.Dropdown.getInstance(advBtn) || new bootstrap.Dropdown(advBtn);
                    if (bsDropdown) bsDropdown.hide();
                } else if (advBtn) {
                    advBtn.click();
                }
                setTimeout(function() { window._allowFilterClose = false; }, 200);

                if (typeof window.filterVisits === 'function') window.filterVisits(); 
                
                setTimeout(function() {
                    btnApply.innerHTML = originalHtml;
                    btnApply.disabled = false;
                }, 500);
            }, 100);
        });
        btnApply.dataset.bound = 'true';
    }

    try {
        var filterZone = document.getElementById('visitFilterZoneGroup') || document.getElementById('visitFilterZone');
        if (filterZone) {
            filterZone.classList.remove('visit-filter-compact', 'd-none');
            filterZone.style.display = '';
        }

        var sb = window.supabaseClient || window.supabase;
        
        var allTers = window.globalTerritoryList || [];
        if (allTers.length === 0) {
            try { var { data: trData } = await sb.from('Territory').select('*'); allTers = trData || []; window.globalTerritoryList = allTers; } catch(e){}
        }
        var allTms = window.globalTeamList || [];
        if (allTms.length === 0) {
            try { var { data: tmData } = await sb.from('Team').select('*'); allTms = tmData || []; window.globalTeamList = allTms; } catch(e){}
        }
        var allBus = window.globalBuList || [];
        if (allBus.length === 0) {
            try { var { data: buData } = await sb.from('BU').select('*'); allBus = buData || []; window.globalBuList = allBus; if (typeof window.updateCxHeaderScopeChip === 'function') window.updateCxHeaderScopeChip(); } catch(e){}
        }
        var usersSource = window.globalUsersList || [];
        if (usersSource.length === 0) {
            try { var { data: allUsers } = await sb.from('Rep_Users').select('*'); usersSource = allUsers || []; window.globalUsersList = usersSource; } catch(e){}
        }

        var uRepId = crmUser ? String(crmUser.Rep_ID || crmUser.id || crmUser.User_ID || '').trim() : '';
        var userRole = crmUser ? String(crmUser.Role || crmUser.role || '').toUpperCase().trim() : '';
        
        var adminRoles = ['ADMIN', 'STAFF', 'DIRECTOR', 'EXECUTIVE', 'SYSTEM ADMIN'];
        var isGlobalViewer = window.myIsGlobalViewer || adminRoles.indexOf(userRole) !== -1;
        var isProductManager = window.myIsProductManager || userRole.indexOf('PRODUCT MANAGER') !== -1 || userRole === 'PM';
        var isBuHead = window.myIsBuHead || (!isGlobalViewer && !isProductManager && (userRole.indexOf('BU') !== -1 || userRole.indexOf('HEAD') !== -1));
        var isManager = window.myIsManager || (!isGlobalViewer && !isProductManager && !isBuHead && (userRole.indexOf('MANAGER') !== -1 || userRole.indexOf('LEAD') !== -1));
        var isSales = !isGlobalViewer && !isProductManager && !isBuHead && !isManager;

        var userBuId = String(crmUser ? (crmUser.BU_ID || crmUser.BU || crmUser.bu_id || window.myUserBuId || '') : '').trim().toLowerCase();
        var userTeamId = String(crmUser ? (crmUser.Team_ID || crmUser.Team || crmUser.team_id || window.myUserTeamId || '') : '').trim().toLowerCase();
        var userTerrId = String(crmUser ? (crmUser.Territory_ID || crmUser.Territory || crmUser.territory_id || window.myUserTerritoryId || '') : '').trim().toLowerCase();

        if (uRepId && usersSource.length > 0) {
            var dbMe = usersSource.find(u => String(u.Rep_ID || u.id || '').trim().toLowerCase() === uRepId.toLowerCase());
            if (dbMe) {
                if (!userTeamId) userTeamId = String(dbMe.Team_ID || dbMe.Team || '').trim().toLowerCase();
                if (!userTerrId) userTerrId = String(dbMe.Territory_ID || dbMe.Territory || '').trim().toLowerCase();
                if (!userBuId) userBuId = String(dbMe.BU_ID || dbMe.BU || '').trim().toLowerCase();
            }
        }

        var myAllowedTeamIds = []; 
        var myAllowedTerIds = []; 
        var myAllowedRepIds = [uRepId]; 

        if (!isGlobalViewer) {
            if (isBuHead && userBuId) {
                var buTeams = allTms.filter(t => String(t.BU_ID || t.BU || '').trim().toLowerCase() === userBuId);
                buTeams.forEach(t => myAllowedTeamIds.push(String(t.Team_ID || t.id).toLowerCase()));

                if (myAllowedTeamIds.length > 0) {
                    var buTers = allTers.filter(t => myAllowedTeamIds.includes(String(t.Team_ID || t.Team || '').trim().toLowerCase()));
                    buTers.forEach(t => myAllowedTerIds.push(String(t.Territory_ID || t.id).toLowerCase()));
                }
            } 
            else if (isProductManager) {
                var pmIdsTree = [];
                try { pmIdsTree = JSON.parse(sessionStorage.getItem('pmProducts') || '[]'); } catch (ePm) {}
                var pmSetLower = new Set((pmIdsTree || []).map(p => String(p || '').trim().toLowerCase()).filter(Boolean));
                var tpLinksTree = (window.VisitManagerCache && window.VisitManagerCache.teamProdLinks) || [];
                tpLinksTree.forEach(function(lk) {
                    var pidLk = String(lk.Product_ID || lk.Product || '').trim().toLowerCase();
                    var tidLk = String(lk.Team_ID || lk.Team || '').trim().toLowerCase();
                    if (pidLk && tidLk && pmSetLower.has(pidLk) && myAllowedTeamIds.indexOf(tidLk) === -1) {
                        myAllowedTeamIds.push(tidLk);
                    }
                });
                if (myAllowedTeamIds.length > 0) {
                    allTers.forEach(function(t) {
                        var tmLow = String(t.Team_ID || t.Team || '').trim().toLowerCase();
                        var trLow = String(t.Territory_ID || t.id || '').trim().toLowerCase();
                        if (tmLow && trLow && myAllowedTeamIds.indexOf(tmLow) !== -1 && myAllowedTerIds.indexOf(trLow) === -1) {
                            myAllowedTerIds.push(trLow);
                        }
                    });
                }
            }
            else if (isManager && userTeamId) {
                myAllowedTeamIds.push(userTeamId);
                var mgrTers = allTers.filter(t => String(t.Team_ID || t.Team || '').trim().toLowerCase() === userTeamId);
                mgrTers.forEach(t => myAllowedTerIds.push(String(t.Territory_ID || t.id).toLowerCase()));
            }
            else if (isSales && userTerrId) {
                myAllowedTerIds.push(userTerrId);
            }

            usersSource.forEach(function(u) {
                var uid = String(u.Rep_ID || u.User_ID || u.id || '').trim().toLowerCase(); 
                var uteam = String(u.Team_ID || u.Team || '').trim().toLowerCase();
                var uter = String(u.Territory_ID || u.Territory || '').trim().toLowerCase(); 
                var uBu = String(u.BU_ID || u.BU || '').trim().toLowerCase();
                var uRoleStr = String(u.Role || u.role || '').toUpperCase().trim();

                var isAdminRole = uRoleStr.indexOf('ADMIN') !== -1 || uRoleStr.indexOf('STAFF') !== -1 || uRoleStr.indexOf('DIRECTOR') !== -1 || uRoleStr.indexOf('EXECUTIVE') !== -1 || uRoleStr.indexOf('SECRETARY') !== -1;

                if (!isAdminRole) {
                    if (isBuHead && uBu === userBuId) {
                        if (uid && myAllowedRepIds.indexOf(uid) === -1) myAllowedRepIds.push(uid);
                    }
                    if (!isSales) {
                        var isMatchTeam = myAllowedTeamIds.indexOf(uteam) !== -1;
                        var isMatchTer = myAllowedTerIds.indexOf(uter) !== -1;
                        if (isMatchTeam || isMatchTer || uid === uRepId.toLowerCase() || myAllowedRepIds.indexOf(uid) !== -1) {
                            if (uid && myAllowedRepIds.indexOf(uid) === -1) myAllowedRepIds.push(uid);
                        }
                    }
                }
            });
        }

        window.myAllowedTeamIds = myAllowedTeamIds; 
        window.myAllowedTerIds = myAllowedTerIds;
        window.myAllowedRepIds = myAllowedRepIds; 

        var allowedTerArrayForDropdown = isGlobalViewer
            ? allTers
            : allTers.filter(function(t) {
                var tid = String(t.Territory_ID || t.id || t.Territory || '').trim().toLowerCase();
                var tId = String(t.Team_ID || t.Team || '').trim().toLowerCase();
                return myAllowedTerIds.indexOf(tid) !== -1 || myAllowedTeamIds.indexOf(tId) !== -1;
            });

        var allowedRepArrayForDropdown = isGlobalViewer 
            ? usersSource 
            : usersSource.filter(function(u) {
                var uid = String(u.Rep_ID || u.User_ID || u.id || '').trim().toLowerCase(); 
                return myAllowedRepIds.indexOf(uid) !== -1;
            });

        // ==============================================
        // 🎯 ปั้นโครงสร้าง AREA / TEAM (Role-Based Depth)
        // ==============================================
        var terOptionsTree = [];
        var buMapTer = {}; 
        var tmMapTer = {}; 

        allowedTerArrayForDropdown.forEach(function(t) {
            var tid = String(t.Territory_ID || t.id || t.Territory || '').trim(); 
            var tnm = String(t.Territory || t.Territory_Name || t.Name || tid).trim();
            var teamId = String(t.Team_ID || t.Team || '').trim().toLowerCase() || 'no_team';

            if (tid) {
                var tmObj = allTms.find(function(tm) { return String(tm.Team_ID || tm.id || tm.Team || '').trim().toLowerCase() === teamId; });
                var buId = tmObj ? String(tmObj.BU_ID || tmObj.BU || '').trim().toLowerCase() : 'no_bu';
                
                var nodeTer = { id: 'ter_' + tid, value: tid, text: tnm, iconHtml: '<i class="fa-solid fa-location-dot cx-tree-ic cx-tic-teal"></i>', isLeaf: true };

                if (isSales) {
                    terOptionsTree.push(nodeTer); // Sales: โชว์แค่เขต ไม่มีโฟลเดอร์
                } 
                else if (isManager) {
                    if (!tmMapTer[teamId]) {
                        var teamName = tmObj ? (tmObj.Team || tmObj.Team_Name || teamId) : '';
                        if (!teamName) teamName = (teamId === 'no_team') ? 'Territories' : (teamId.length > 15 ? 'Sales Team' : teamId);
                        tmMapTer[teamId] = { id: 'tm_ter_' + teamId, text: teamName, iconHtml: '<i class="fa-solid fa-people-group cx-tree-ic cx-tic-sky"></i>', isLeaf: false, children: [] };
                        
                        // 🎯 [FIX]: คืนชีพโหนด (Team Level) ให้ Manager ไว้ติ๊กดูผลงานของทีม
                        if (teamId !== 'no_team') {
                            var valTeam = tmObj ? (tmObj.Team_ID || tmObj.id || teamId) : teamId;
                            tmMapTer[teamId].children.push({ id: 'ter_tm_' + teamId, value: valTeam, text: teamName + ' (Team Level)', iconHtml: '<i class="fa-solid fa-people-group cx-tree-ic cx-tic-sky"></i>', isLeaf: true });
                        }
                    }
                    tmMapTer[teamId].children.push(nodeTer);
                } 
                else {
                    var rootBuId = (isBuHead && userBuId) ? userBuId : buId; 
                    var buObj = allBus.find(function(b) { return String(b.BU_ID || b.id || b.BU || '').trim().toLowerCase() === rootBuId; });
                    var buName = buObj ? (buObj.BU_Name || buObj.BU) : '';
                    
                    if (!buName) {
                        if (rootBuId === 'no_bu' || rootBuId === 'other_bu') buName = 'Other / Cross-Area';
                        else if (rootBuId.length > 15) buName = 'Business Unit'; // ซ่อน UUID
                        else buName = rootBuId;
                    }
                    var icon = (rootBuId === 'no_bu' || rootBuId === 'other_bu') ? '<i class="fa-solid fa-globe cx-tree-ic cx-tic-slate"></i>' : '<i class="fa-solid fa-building cx-tree-ic cx-tic-blue"></i>';

                    if (!buMapTer[rootBuId]) {
                        buMapTer[rootBuId] = { id: 'bu_ter_' + rootBuId, text: buName, iconHtml: icon, isLeaf: false, children: [], _teamMap: {} };
                        
                        // 🎯 [FIX]: คืนชีพโหนด (BU Level) ให้ BU Head / Admin ไว้ติ๊กดูผลงานของ BU ตัวเอง
                        if (rootBuId !== 'no_bu' && rootBuId !== 'other_bu') {
                            var valBu = buObj ? (buObj.BU_ID || buObj.id || rootBuId) : rootBuId;
                            buMapTer[rootBuId].children.push({ id: 'ter_bu_' + rootBuId, value: valBu, text: buName + ' (BU Level)', iconHtml: icon, isLeaf: true });
                        }
                    }
                    
                    var currentBuNode = buMapTer[rootBuId];
                    if (!currentBuNode._teamMap[teamId]) {
                        var teamName2 = tmObj ? (tmObj.Team || tmObj.Team_Name || teamId) : '';
                        if (!teamName2) teamName2 = (teamId === 'no_team') ? 'Unassigned Team' : (teamId.length > 15 ? 'Sales Team' : teamId);
                        
                        var newTeamNode = { id: 'tm_ter_' + teamId, text: teamName2, iconHtml: '<i class="fa-solid fa-people-group cx-tree-ic cx-tic-sky"></i>', isLeaf: false, children: [] };
                        
                        if (teamId !== 'no_team' && !isSales) { 
                            var valTeam2 = tmObj ? (tmObj.Team_ID || tmObj.id || teamId) : teamId;
                            newTeamNode.children.push({ id: 'ter_tm_' + teamId, value: valTeam2, text: teamName2 + ' (Team Level)', iconHtml: '<i class="fa-solid fa-people-group cx-tree-ic cx-tic-sky"></i>', isLeaf: true });
                        }
                        currentBuNode._teamMap[teamId] = newTeamNode;
                        currentBuNode.children.push(newTeamNode);
                    }
                    currentBuNode._teamMap[teamId].children.push(nodeTer);
                }
            }
        });

        if (isManager) {
            Object.keys(tmMapTer).forEach(function(k) { terOptionsTree.push(tmMapTer[k]); });
        } else if (!isSales) {
            Object.keys(buMapTer).forEach(function(k) { terOptionsTree.push(buMapTer[k]); });
        }

        // ==============================================
        // 🎯 ปั้นข้อมูล EMPLOYEE / SALES REP (Role-Based Depth)
        // ==============================================
        var repOptionsTree = [];
        var buMapRep = {}; 
        var tmMapRep = {}; 
        var uniqueUsersMap = new Map();
        
        allowedRepArrayForDropdown.forEach(function(u) {
            var id = String(u.Rep_ID || u.User_ID || u.id || '').trim(); 
            var name = u.Rep_Name || u.Name || u.rep_name || u.Email || id;
            var role = String(u.Role || u.role || '').toUpperCase().trim();
            
            var uTerrId = String(u.Territory_ID || u.Territory || '').trim().toLowerCase();
            var teamId = String(u.Team_ID || u.Team || '').trim().toLowerCase();
            var uBuId = String(u.BU_ID || u.BU || '').trim().toLowerCase();

            if (!teamId && uTerrId) {
                var tmMatched = allTers.find(function(t) { return String(t.Territory_ID || t.id || t.Territory || '').trim().toLowerCase() === uTerrId; });
                if (tmMatched) teamId = String(tmMatched.Team_ID || tmMatched.Team || '').trim().toLowerCase();
            }
            if (!teamId) teamId = 'no_team';

            if (!uBuId && teamId !== 'no_team') {
                var buMatched = allTms.find(function(tm) { return String(tm.Team_ID || tm.id || tm.Team || '').trim().toLowerCase() === teamId; });
                if (buMatched) uBuId = String(buMatched.BU_ID || buMatched.BU || '').trim().toLowerCase();
            }

            var isAdminOrStaff = role.indexOf('ADMIN') !== -1 || role.indexOf('STAFF') !== -1 || role.indexOf('SECRETARY') !== -1 || role.indexOf('EXECUTIVE') !== -1;
            var isNodeBuHead = !isAdminOrStaff && (role.indexOf('HEAD') !== -1 || role === 'BU' || role.indexOf('DIRECTOR') !== -1);
            var isNodePM = !isAdminOrStaff && (role.indexOf('PRODUCT MANAGER') !== -1 || role === 'PM');
            var isNodeMgr = !isAdminOrStaff && !isNodeBuHead && !isNodePM && (role.indexOf('MANAGER') !== -1 || role.indexOf('LEAD') !== -1);

            var rolePriority = isAdminOrStaff ? 5 : (isNodeBuHead ? 1 : (isNodeMgr ? 2 : (isNodePM ? 3 : 4)));
            var nodeIcon = isAdminOrStaff ? '<i class="fa-solid fa-shield-halved cx-tree-ic cx-tic-slate"></i>' : (isNodeBuHead ? '<i class="fa-solid fa-crown cx-tree-ic cx-tic-amber"></i>' : (isNodePM ? '<i class="fa-solid fa-pills cx-tree-ic cx-tic-violet"></i>' : (isNodeMgr ? '<i class="fa-solid fa-user-tie cx-tree-ic cx-tic-indigo"></i>' : '<i class="fa-solid fa-user cx-tree-ic cx-tic-emerald"></i>')));

            var nodeRep = { id: 'rep_' + id, value: id, text: name, iconHtml: nodeIcon, isLeaf: true, _priority: rolePriority };

            if (id && id !== 'undefined' && id !== 'null' && !uniqueUsersMap.has(id.toLowerCase())) {
                uniqueUsersMap.set(id.toLowerCase(), true);
                
                if (isSales) {
                    repOptionsTree.push(nodeRep); // Sales: โชว์แค่ชื่อ ไม่มีโฟลเดอร์
                } 
                else if (isManager) {
                    if (!tmMapRep[teamId]) {
                        var tmObjRep = allTms.find(function(tm) { return String(tm.Team_ID || tm.id || tm.Team || '').trim().toLowerCase() === teamId; });
                        var teamNameRep = tmObjRep ? (tmObjRep.Team || tmObjRep.Team_Name || teamId) : '';
                        if (!teamNameRep) teamNameRep = (teamId === 'no_team') ? 'Unassigned Team' : (teamId.length > 15 ? 'Sales Team' : teamId);
                        
                        tmMapRep[teamId] = { 
                            id: 'tm_rep_' + teamId, text: teamNameRep, iconHtml: '<i class="fa-solid fa-people-group cx-tree-ic cx-tic-sky"></i>', isLeaf: false, children: [],
                            _mgrFolder: { id: 'fld_mgr_' + teamId, text: 'Team Managers', iconHtml: '<i class="fa-solid fa-user-tie cx-tree-ic cx-tic-indigo"></i>', isLeaf: false, children: [] },
                            _salesFolder: { id: 'fld_sales_' + teamId, text: 'Sales Reps', iconHtml: '<i class="fa-solid fa-user cx-tree-ic cx-tic-emerald"></i>', isLeaf: false, children: [] }
                        };
                    }
                    if (isNodeMgr) tmMapRep[teamId]._mgrFolder.children.push(nodeRep);
                    else tmMapRep[teamId]._salesFolder.children.push(nodeRep);
                } 
                else {
                    var rootBuId = (isBuHead && userBuId) ? userBuId : (uBuId || 'no_bu'); 
                    var rBuObj = allBus.find(function(b) { return String(b.BU_ID || b.id || b.BU || '').trim().toLowerCase() === rootBuId; });
                    var rBuName = rBuObj ? (rBuObj.BU_Name || rBuObj.BU) : '';
                    
                    if (!rBuName) {
                        if (rootBuId === 'no_bu' || rootBuId === 'other_bu') rBuName = 'Other / Cross-Team';
                        else if (rootBuId.length > 15) rBuName = 'Business Unit'; // ซ่อน UUID
                        else rBuName = rootBuId;
                    }
                    var icon2 = (rootBuId === 'no_bu' || rootBuId === 'other_bu') ? '<i class="fa-solid fa-globe cx-tree-ic cx-tic-slate"></i>' : '<i class="fa-solid fa-building cx-tree-ic cx-tic-blue"></i>';

                    if (!buMapRep[rootBuId]) {
                        buMapRep[rootBuId] = {
                            id: 'bu_rep_' + rootBuId, text: rBuName, iconHtml: icon2, isLeaf: false, children: [],
                            _headFolder: { id: 'fld_head_' + rootBuId, text: 'BU Head', iconHtml: '<i class="fa-solid fa-crown cx-tree-ic cx-tic-amber"></i>', isLeaf: false, children: [] },
                            _pmFolder: { id: 'fld_pm_' + rootBuId, text: 'Product Managers', iconHtml: '<i class="fa-solid fa-pills cx-tree-ic cx-tic-violet"></i>', isLeaf: false, children: [] },
                            _staffFolder: { id: 'fld_staff_' + rootBuId, text: 'Admin & Support Staff', iconHtml: '<i class="fa-solid fa-shield-halved cx-tree-ic cx-tic-slate"></i>', isLeaf: false, children: [] },
                            _teams: {} 
                        };
                    }

                    var currentBuRepNode = buMapRep[rootBuId];

                    if (isAdminOrStaff) currentBuRepNode._staffFolder.children.push(nodeRep);
                    else if (isNodeBuHead) currentBuRepNode._headFolder.children.push(nodeRep);
                    else if (isNodePM) currentBuRepNode._pmFolder.children.push(nodeRep);
                    else {
                        if (!currentBuRepNode._teams[teamId]) {
                            var tmObjRep2 = allTms.find(function(tm) { return String(tm.Team_ID || tm.id || tm.Team || '').trim().toLowerCase() === teamId; });
                            var teamNameRep2 = tmObjRep2 ? (tmObjRep2.Team || tmObjRep2.Team_Name || teamId) : '';
                            if (!teamNameRep2) teamNameRep2 = (teamId === 'no_team') ? 'Unassigned Team' : (teamId.length > 15 ? 'Sales Team' : teamId);

                            currentBuRepNode._teams[teamId] = { 
                                id: 'grp_sales_' + rootBuId + '_' + teamId, text: teamNameRep2, iconHtml: '<i class="fa-solid fa-people-group cx-tree-ic cx-tic-sky"></i>', isLeaf: false, 
                                _mgrFolder: { id: 'fld_mgr_' + teamId, text: 'Team Managers', iconHtml: '<i class="fa-solid fa-user-tie cx-tree-ic cx-tic-indigo"></i>', isLeaf: false, children: [] },
                                _salesFolder: { id: 'fld_sales_' + teamId, text: 'Sales Reps', iconHtml: '<i class="fa-solid fa-user cx-tree-ic cx-tic-emerald"></i>', isLeaf: false, children: [] }
                            };
                        }
                        if (isNodeMgr) currentBuRepNode._teams[teamId]._mgrFolder.children.push(nodeRep);
                        else currentBuRepNode._teams[teamId]._salesFolder.children.push(nodeRep);
                    }
                }
            }
        });

        if (isManager) {
            Object.keys(tmMapRep).forEach(function(k) { 
                var tNode = tmMapRep[k];
                var fChild = [];
                if (tNode._mgrFolder.children.length > 0) fChild.push(tNode._mgrFolder);
                if (tNode._salesFolder.children.length > 0) fChild.push(tNode._salesFolder);
                tNode.children = fChild;
                if (tNode.children.length > 0) repOptionsTree.push(tNode);
            });
        } else if (!isSales) {
            Object.keys(buMapRep).forEach(function(buKey) {
                var nodeBU = buMapRep[buKey];
                var finalChildren = []; 
                if (nodeBU._headFolder.children.length > 0) finalChildren.push(nodeBU._headFolder);
                if (nodeBU._pmFolder.children.length > 0) finalChildren.push(nodeBU._pmFolder);
                if (nodeBU._staffFolder.children.length > 0) finalChildren.push(nodeBU._staffFolder);
                Object.keys(nodeBU._teams).forEach(function(tId) {
                    var teamNode = nodeBU._teams[tId];
                    var teamChildren = [];
                    if (teamNode._mgrFolder.children.length > 0) teamChildren.push(teamNode._mgrFolder);
                    if (teamNode._salesFolder.children.length > 0) teamChildren.push(teamNode._salesFolder);
                    teamNode.children = teamChildren;
                    if (teamNode.children.length > 0) finalChildren.push(teamNode);
                });
                nodeBU.children = finalChildren;
                if (nodeBU.children.length > 0) repOptionsTree.push(nodeBU);
            });
        }

        // ==============================================
        // 🎯 วาดรายการ Tree-View Checkbox เข้าใน HTML
        // ==============================================
        window.renderTreeCheckboxList('containerFilterRep', repOptionsTree, 'rep');
        window.renderTreeCheckboxList('containerFilterTer', terOptionsTree, 'ter');

        if (typeof window.renderCalendarUserDropdown === 'function') {
        window.renderCalendarUserDropdown('calendarUserSelect'); // <-- เปลี่ยนชื่อ ID ให้ตรงกับ HTML ของพี่
    }

    } catch (err) {
        console.error("Error in setupFiltersDropdowns:", err);
    } finally {
        window.isPermissionCalculated = true; 
        if (typeof window.polishAdvFilterPanelUI === 'function') window.polishAdvFilterPanelUI();
    }
};

// ==========================================
// 📥 9. DATA LOADING & SERVER-SIDE PAGINATION
// ==========================================
  // 🚀 loadVisits (Pure Server-Side Pagination - ดึงทีละ 20 รายการตรงจาก Supabase)

// ✨ v7.19 Unified clean loading text for Visit Logs (strips data-i18n so raw keys never flash)
window.syncVisitLoadingText = function() {
    var lang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
    var isEN = (lang === 'en');
    var titleEl = document.getElementById('loadingTitleText');
    var descEl = document.getElementById('loadingDescText');
    if (titleEl) {
        titleEl.removeAttribute('data-i18n');
        titleEl.textContent = isEN ? 'Loading visits...' : 'กำลังโหลดข้อมูลการเยี่ยม...';
    }
    if (descEl) {
        descEl.removeAttribute('data-i18n');
        descEl.textContent = isEN ? 'Checking access rights and retrieving visit logs.' : 'กำลังตรวจสอบสิทธิ์และดึงข้อมูลการเยี่ยม...';
    }
};

window.loadVisits = async function(forceReload, isBackground) {
    // 🎯 [Fix 1]: ฝังระบบ Request ID ป้องกันข้อมูลวิ่งแซงกัน
    window._visitQueryId = (window._visitQueryId || 0) + 1;
    var currentQueryId = window._visitQueryId;

    // 🚨🚨 THE MASTER FIX: งับค่าจากหน้าจอ "ทันที" ตั้งแต่วินาทีแรก! 🚨🚨
    // (ก่อนที่หน้าต่าง Filter จะถูกปิด และก่อนที่ระบบจะไป await คุยกับ Database)
    var statusEl = document.getElementById('filterVisitStatus');
    var capturedStatus = statusEl ? statusEl.value : '';
    var capturedStartDate = document.getElementById('filterStartDate') ? document.getElementById('filterStartDate').value : '';
    var capturedEndDate = document.getElementById('filterEndDate') ? document.getElementById('filterEndDate').value : '';

    // 🌟 [FIX 1: Purpose] รองรับ Multi-select (รับค่ามาเป็น Array)
    var rawPurposeVal = window.tomSelectFilterPurposeInstance ? window.tomSelectFilterPurposeInstance.getValue() : '';
    var purposeTerms = Array.isArray(rawPurposeVal) ? rawPurposeVal : (rawPurposeVal ? [rawPurposeVal] : []);
    
    if (purposeTerms.length === 0 && document.getElementById('filterVisitPurpose')) {
        var pElVal = document.getElementById('filterVisitPurpose').value;
        purposeTerms = pElVal ? [pElVal] : [];
    }

 

    // 🌟 ดึงค่า Purpose จาก Checkbox Tree
    var capturedPurposeIds = [];
    document.querySelectorAll('.chk-tree-purpose.chk-leaf:checked').forEach(function(c) {
        if (c.value && c.value !== 'on') capturedPurposeIds.push(c.value.trim());
    });
    
    purposeTerms.forEach(function(pTerm) {
        if (pTerm && pTerm !== 'undefined' && pTerm !== 'null' && pTerm !== '') {
            if (/^[0-9a-f]{8}-/i.test(pTerm)) {
                capturedPurposeIds.push(pTerm);
            } else {
                var idxItem = (window.VisitManagerCache && window.VisitManagerCache.indexes || []).find(function(idx) {
                    return String(idx.Value).trim() === pTerm || String(idx.Value1).trim() === pTerm;
                });
                if (idxItem) capturedPurposeIds.push(idxItem.Index_ID || idxItem.id || pTerm);
            }
        }
    });

    var capturedCoaching = document.getElementById('filterVisitCoaching') ? document.getElementById('filterVisitCoaching').checked : false;

    var capturedReps = [];
    document.querySelectorAll('.chk-tree-rep.chk-leaf:checked').forEach(function(c) {
        if (c.value && c.value !== 'on') capturedReps.push(c.value.trim());
    });
    if (document.querySelector('input[id*="other_reps"]:checked') && capturedReps.length === 0) capturedReps.push('EMPTY_OTHER');

    var capturedTers = [];
    document.querySelectorAll('.chk-tree-ter.chk-leaf:checked').forEach(function(c) {
        if (c.value && c.value !== 'on') capturedTers.push(c.value.trim());
    });
    if (document.querySelector('input[id*="other_ter"]:checked') && capturedTers.length === 0) capturedTers.push('EMPTY_OTHER');
    // ==============================================================

    var crmUser = null;
    try { crmUser = JSON.parse(sessionStorage.getItem('crmUser')); } catch(e){}
    var myRepId = crmUser ? String(crmUser.Rep_ID || crmUser.id || crmUser.User_ID || '').trim() : '';

    if (!window.VisitManagerCache) window.VisitManagerCache = {};
    var _prevOwnerLv = window.VisitManagerCache.ownerId || window.VisitManagerCache.dropdownOwnerId || '';
    if (_prevOwnerLv && _prevOwnerLv !== myRepId) {
        window.VisitManagerCache = { ownerId: myRepId, dropdownOwnerId: myRepId, isLoaded: false, currentMainView: 'list' };
        window.globalVisits = [];
        window.globalTotLogs = [];
        window.isPermissionCalculated = false;
        forceReload = true;

        if (typeof window.loadDropdowns === 'function') {
            await window.loadDropdowns(true);
        }
    } else {
        window.VisitManagerCache.ownerId = myRepId;
        window.VisitManagerCache.dropdownOwnerId = myRepId;
    }

    var visitViewEl = document.getElementById('visitListView');
    var loadingTitleEl = document.getElementById('loadingTitleText');
    var loadingDescEl = document.getElementById('loadingDescText');
    var hasData = (window.globalVisits && window.globalVisits.length > 0);
    
    // ภายในฟังก์ชัน window.loadVisits ช่วงบรรทัดต้นๆ
   if (!isBackground && (forceReload || !window.VisitManagerCache.isLoaded || !hasData)) {
        if (typeof window.syncVisitLoadingText === 'function') window.syncVisitLoadingText();
        if (visitViewEl) visitViewEl.classList.add('is-loading');

        var loadingCard = document.getElementById('visitTableLoading');
        if (loadingCard) {
            loadingCard.classList.remove('d-none');
            loadingCard.classList.add('d-flex');
            loadingCard.style.setProperty('display', 'flex', 'important');
        }

        var mainContainer = document.getElementById('visitMainContentContainer');
        var calZone = document.getElementById('visitCalendarZone');
        if (mainContainer) {
            mainContainer.classList.remove('d-flex');
            mainContainer.classList.add('d-none');
            mainContainer.style.setProperty('display', 'none', 'important');
        }
        if (calZone) {
            calZone.classList.remove('d-flex');
            calZone.classList.add('d-none');
            calZone.style.setProperty('display', 'none', 'important');
        }
    }

    var _isCalModeCheck = (window.VisitManagerCache && window.VisitManagerCache.currentMainView === 'calendar');
    var _calNeedsMore = _isCalModeCheck && (window.VisitManagerCache.lastRpcMode !== 'calendar') && ((window.totalVisitsCount || 0) > (window.globalVisits || []).length);
    if (!forceReload && window.VisitManagerCache.isLoaded && hasData && !_calNeedsMore) {
        if (typeof window.restoreVisitFilterState === 'function') window.restoreVisitFilterState();
        if (visitViewEl) visitViewEl.classList.remove('is-loading');
        
        // 🎯 [NUKE FIX] ปิดตายวงล้อก่อนกระโดดออก
        var loadingCardEarly = document.getElementById('visitTableLoading');
        if (loadingCardEarly) {
            loadingCardEarly.style.setProperty('display', 'none', 'important');
            loadingCardEarly.classList.add('d-none');
            loadingCardEarly.classList.remove('d-flex');
        }

        window.renderVisitTableServerSide();
        if (window.VisitManagerCache.currentMainView === 'calendar' && typeof window.renderCalendarView === 'function') window.renderCalendarView();
        
        var overlayEarly = document.getElementById('tableLoadingOverlay');
        if (overlayEarly) overlayEarly.classList.add('d-none');

        return; 
    }

    try {
        var sb = window.supabaseClient || window.supabase; 
      if (!sb) throw new Error("Supabase client not initialized");

      if (forceReload || !window.VisitManagerCache.isLoaded) {
          var promises = [
              sb.from('DCR').select('Ref_ID').eq('Action', 'Unlock Visit').eq('Status', 'Pending'),
              (typeof window.fetchAllRecords === 'function' ? window.fetchAllRecords('TOT_Logs') : []),
              (typeof window.loadMasterDataForVisits === 'function' ? window.loadMasterDataForVisits() : Promise.resolve())
          ];
          var additionalRes = await Promise.all(promises); 
          window.VisitManagerCache.pendingUnlocks = (additionalRes[0] && additionalRes[0].data) ? additionalRes[0].data.map(function(d) { return d.Ref_ID; }) : [];
          window.VisitManagerCache.totLogs = additionalRes[1] || [];
          window.VisitManagerCache.isLoaded = true;
      }
      window.globalPendingUnlockVisits = window.VisitManagerCache.pendingUnlocks || [];
      window.globalTotLogs = window.VisitManagerCache.totLogs || [];

      // ⚡ Fast Server-Side RPC Path (v7.5) — 1 single call for List/Calendar, KPIs, Joins, Products & Samples
      try {
        var scV = (typeof window.getCrmRoleScope === 'function')
            ? window.getCrmRoleScope()
            : { roleMode: (window.myIsGlobalViewer ? 'GLOBAL' : 'SALES') };
        var searchValV = document.getElementById('smartSearchInput') ? document.getElementById('smartSearchInput').value.trim() : '';
        var pageV = window.currentPage || 1;
        var limitV = parseInt(window.rowsPerPage) || 20;
        var isCalV = (window.VisitManagerCache && window.VisitManagerCache.currentMainView === 'calendar');
        var rpcLimitV = isCalV ? 1000 : limitV;
        var rpcOffsetV = isCalV ? 0 : (pageV - 1) * limitV;

        var vColF = (window.cxColFilters && window.cxColFilters.visits) ? window.cxColFilters.visits : {};
        var colVisitDates = (vColF.date || []).filter(Boolean);
        var colVisitDocs = (vColF.doctor || []).filter(Boolean);
        var colVisitHosps = (vColF.hospital || []).filter(Boolean);
        var colVisitProds = (vColF.products || []).filter(Boolean);
        var colVisitPurps = (vColF.purpose || []).filter(Boolean);
        var colVisitStatuses = (vColF.status || []).filter(Boolean);
        var effPurpIds = colVisitPurps.length > 0 ? colVisitPurps : capturedPurposeIds;

        var vRpcRes = await sb.rpc('rpc_visits_page', {
            p_role_mode: scV.roleMode,
            p_rep_id: scV.repId || null,
            p_bu_id: scV.buId || null,
            p_team_id: scV.teamId || null,
            p_territory_id: scV.territoryId || null,
            p_product_ids: scV.productIds || null,
            p_search: searchValV || null,
            p_status: (colVisitStatuses.length > 0) ? null : (capturedStatus || null),
            p_purpose_ids: (effPurpIds && effPurpIds.length > 0) ? effPurpIds : null,
            p_coaching: !!capturedCoaching,
            p_start_date: capturedStartDate || null,
            p_end_date: capturedEndDate || null,
            p_filter_rep_ids: (capturedReps && capturedReps.length > 0) ? capturedReps : null,
            p_filter_ter_ids: (capturedTers && capturedTers.length > 0) ? capturedTers : null,
            p_sort_col: window.currentSortCol || 'date',
            p_sort_asc: !!window.currentSortAsc,
            p_limit: rpcLimitV,
            p_offset: rpcOffsetV,
            p_visit_dates: colVisitDates.length > 0 ? colVisitDates : null,
            p_doc_ids: colVisitDocs.length > 0 ? colVisitDocs : null,
            p_hospital_ids: colVisitHosps.length > 0 ? colVisitHosps : null,
            p_filter_product_ids: colVisitProds.length > 0 ? colVisitProds : null,
            p_statuses: colVisitStatuses.length > 0 ? colVisitStatuses : null
        });

        if (!vRpcRes.error && vRpcRes.data) {
            if (currentQueryId !== window._visitQueryId) return;
            window._rpcScopeReady = true;
            var vp = vRpcRes.data;
            window.globalVisits = vp.rows || [];
            window.totalVisitsCount = vp.total_count || 0;
            window.globalVisitProducts = vp.visit_products || [];
            window.VisitManagerCache.lastRpcMode = isCalV ? 'calendar' : 'list';

            window._visitProductIndex = {};
            window._visitSampleIndex = {};
            window.globalVisitProducts.forEach(function(item) {
                var vid = String(item.Visit_ID || '').trim().toLowerCase();
                if (vid) {
                    if (!window._visitProductIndex[vid]) window._visitProductIndex[vid] = [];
                    window._visitProductIndex[vid].push(item);
                }
            });
            (vp.visit_samples || []).forEach(function(s) {
                var vid = String(s.Visit_ID || '').trim().toLowerCase();
                if (vid) {
                    if (!window._visitSampleIndex[vid]) window._visitSampleIndex[vid] = [];
                    window._visitSampleIndex[vid].push(s);
                }
            });

            if (typeof window.updateStatCards === 'function') window.updateStatCards(vp.kpi_total || 0, vp.kpi_pending || 0, vp.kpi_submitted || 0);
            if (typeof window.updateStatCardActiveUI === 'function') window.updateStatCardActiveUI(capturedStatus);
            var lblCntElRpc = document.getElementById('lblSelectedCount');
            var _totActFlt = capturedReps.length + capturedTers.length;
            if (typeof window.syncAdvFilterUI === 'function') window.syncAdvFilterUI(_totActFlt);
            else if (lblCntElRpc) lblCntElRpc.textContent = _totActFlt > 0 ? (_totActFlt + ' Active') : 'All Data';
            if (typeof window.buildDataIndexes === 'function') window.buildDataIndexes();

            if (!isCalV && window.globalVisits.length <= 100) {
                try {
                    sessionStorage.setItem('crm_visits_cache', JSON.stringify({
                        data: window.globalVisits,
                        total: vp.kpi_total || 0,
                        pending: vp.kpi_pending || 0,
                        submitted: vp.kpi_submitted || 0,
                        visitProducts: window.globalVisitProducts,
                        sampleIndex: window._visitSampleIndex
                    }));
                } catch (cacheErr) {}
            }

            if (!isCalV) {
                window.renderVisitTableServerSide();
            }
            if (typeof window.checkMyDraftsReminder === 'function') window.checkMyDraftsReminder(vp.my_drafts_count || 0);
            if (typeof window.updateCxRailBadges === 'function') window.updateCxRailBadges('visit', vp.my_drafts_count || 0);
            return;
        }

        if (vRpcRes.error) {
            var isMissingV = vRpcRes.error.code === 'PGRST202' || vRpcRes.error.code === '42883' || /rpc_visits_page/i.test(vRpcRes.error.message || '');
            if (!isMissingV) throw vRpcRes.error;
        }
      } catch (vRpcErr) {
          var isMissingVCatch = vRpcErr && (vRpcErr.code === 'PGRST202' || vRpcErr.code === '42883' || /rpc_visits_page/i.test(vRpcErr.message || ''));
          if (!isMissingVCatch) throw vRpcErr;
      }

      var dataQuery = sb.from('Visit_Logs').select('*, Doctors(Doc_ID, Doc_Name, Doc_Name_TH, Hospital_ID, Hospitals(Hospital_ID, Hospital, Known_As))', { count: 'exact' });
      var countQuery = sb.from('Visit_Logs').select('Status');

      var sortColMap = { 'date': 'Visit_Date', 'status': 'Status', 'purpose': 'Purpose_ID' };
      var dbSortCol = sortColMap[window.currentSortCol] || 'Visit_Date';
      dataQuery = dataQuery.order(dbSortCol, { ascending: window.currentSortAsc });

      // 🔐 2. Apply Permission Filter
      var isGlobalAdmin = window.myIsGlobalViewer || false;
      var isProductManager = window.myIsProductManager || false;
      var isBuHead = window.myIsBuHead || false;

      if (!isGlobalAdmin) {
          if (isProductManager) {
              var pmProdIdsRaw = sessionStorage.getItem('pmProducts');
              var pmProdIds = pmProdIdsRaw ? JSON.parse(pmProdIdsRaw) : [];

              if (pmProdIds.length > 0) {
                  var vpRes = await sb.from('Visit_Products').select('Visit_ID').in('Product_ID', pmProdIds);
                  var pmVisitIds = (vpRes.data || []).map(function(vp) { return vp.Visit_ID; });

                  if (pmVisitIds.length > 0) {
                      dataQuery = dataQuery.in('Visit_ID', pmVisitIds);
                      countQuery = countQuery.in('Visit_ID', pmVisitIds);
                  } else {
                      dataQuery = dataQuery.eq('Visit_ID', '00000000-0000-0000-0000-000000000000');
                      countQuery = countQuery.eq('Visit_ID', '00000000-0000-0000-0000-000000000000');
                  }
              } else {
                  dataQuery = dataQuery.eq('Visit_ID', '00000000-0000-0000-0000-000000000000');
                  countQuery = countQuery.eq('Visit_ID', '00000000-0000-0000-0000-000000000000');
              }
          } else if (isBuHead && window.myUserBuId) {
              // 1. หา Team ทั้งหมดของ BU ตัวเอง
              var { data: buTeams } = await sb.from('Team').select('Team_ID').eq('BU_ID', window.myUserBuId);
              var ownTeamIds = (buTeams || []).map(function(t) { return String(t.Team_ID).toLowerCase(); });

              // ดึง Territory ทั้งหมดในทีมของ BU
              var ownTerIds = [];
              if (ownTeamIds.length > 0) {
                  var { data: buTers } = await sb.from('Territory').select('Territory_ID').in('Team_ID', ownTeamIds);
                  ownTerIds = (buTers || []).map(function(t) { return String(t.Territory_ID).toLowerCase(); });
              }

              // 2. กวาด Product ที่ BU ดูแลทั้งหมด
              var buProdIds = [];
              if (ownTeamIds.length > 0) {
                  var { data: teamProds } = await sb.from('Products_Team').select('Product_ID').in('Team_ID', ownTeamIds);
                  buProdIds = (teamProds || []).map(function(p) { return String(p.Product_ID).toLowerCase(); });
              }

              // 3. รวบรวม Rep_ID (ลูกทีมตัวเองแบบเจาะลึกทุกระดับชั้น)
              var allowedReps = [];
              (window.globalUsersList || []).forEach(function(u) {
                  var uid = String(u.Rep_ID || u.User_ID || u.id || '').trim().toLowerCase();
                  var uteam = String(u.Team_ID || u.Team || '').trim().toLowerCase();
                  var uter = String(u.Territory_ID || u.Territory || '').trim().toLowerCase();
                  var uBu = String(u.BU_ID || u.BU || '').trim().toLowerCase();
                  var uRole = String(u.Role || u.role || '').toUpperCase().trim();
                  
                  // ไม่เอาเลขาฯ หรือแอดมิน
                  var isAdminRole = uRole.indexOf('ADMIN') !== -1 || uRole.indexOf('STAFF') !== -1 || uRole.indexOf('DIRECTOR') !== -1 || uRole.indexOf('EXECUTIVE') !== -1 || uRole.indexOf('SECRETARY') !== -1 || uRole.indexOf('SEC') !== -1;
                  
                  if (!isAdminRole) {
                      var isMatchTeam = ownTeamIds.indexOf(uteam) !== -1;
                      var isMatchTer = ownTerIds.indexOf(uter) !== -1;
                      var isMatchBu = uBu === String(window.myUserBuId).toLowerCase();
                      
                      // ถ้าอยู่ใต้ BU นี้ในทางใดทางหนึ่ง ให้รวบชื่อมาให้หมด!
                      if (isMatchTeam || isMatchTer || isMatchBu || uid === String(myRepId).toLowerCase()) {
                          if (uid && allowedReps.indexOf(uid) === -1) allowedReps.push(uid);
                      }
                  }
              });

              // ดึง PM หรือคนนอกทีม ที่มี Product ตรงกับ BU (จากตาราง Rep_Products)
              if (buProdIds.length > 0) {
                  var { data: crossReps } = await sb.from('Rep_Products').select('Rep_ID').in('Product_ID', buProdIds);
                  if (crossReps) {
                      crossReps.forEach(function(rp) {
                          var rId = String(rp.Rep_ID).toLowerCase();
                          if (rId && allowedReps.indexOf(rId) === -1) allowedReps.push(rId);
                      });
                  }
              }

              // 4. หา Visit_ID ข้ามทีมที่มี Product ตรงกับของ BU
              var buVisitIds = [];
              if (buProdIds.length > 0) {
                  var { data: vpBuRes } = await sb.from('Visit_Products').select('Visit_ID').in('Product_ID', buProdIds);
                  buVisitIds = (vpBuRes || []).map(function(vp) { return vp.Visit_ID; });
              }

              // 5. จับรวมกัน (เป็นลูกทีมตัวเอง OR เป็น Visit ที่มีสินค้าตัวเอง)
              var orConditions = [];
              if (allowedReps.length > 0) {
                  // 🚨 แก้บั๊ก: ลบเครื่องหมาย " ออกจาก UUID 
                  var cleanRepIds = allowedReps.join(',');
                  orConditions.push(`Rep_ID.in.(${cleanRepIds})`);
              }
              if (buVisitIds.length > 0) {
                  var safeBuVisitIds = buVisitIds.slice(0, 150); // ป้องกัน URL ยาวเกินไป
                  // 🚨 แก้บั๊ก: ลบเครื่องหมาย " ออกจาก UUID
                  var cleanVisitIds = safeBuVisitIds.join(',');
                  orConditions.push(`Visit_ID.in.(${cleanVisitIds})`);
              }

              if (orConditions.length > 0) {
                  var finalOr = orConditions.join(',');
                  dataQuery = dataQuery.or(finalOr);
                  countQuery = countQuery.or(finalOr);
              } else {
                  dataQuery = dataQuery.eq('Visit_ID', '00000000-0000-0000-0000-000000000000');
                  countQuery = countQuery.eq('Visit_ID', '00000000-0000-0000-0000-000000000000');
              }
          } else {
              var allowedReps = window.myAllowedRepIds || [];
              if (myRepId && allowedReps.indexOf(myRepId) === -1) {
                  allowedReps.push(myRepId);
              }

              if (allowedReps.length > 0) {
                  dataQuery = dataQuery.in('Rep_ID', allowedReps);
                  countQuery = countQuery.in('Rep_ID', allowedReps);
              } else {
                  dataQuery = dataQuery.eq('Visit_ID', '00000000-0000-0000-0000-000000000000');
                  countQuery = countQuery.eq('Visit_ID', '00000000-0000-0000-0000-000000000000');
              }
          }
      }

      // 🎯 3. Advanced Filter (อัปเดต UI ด้วยค่าที่งับมาได้ตั้งแต่แรก)
      if (typeof window.updateStatCardActiveUI === 'function') window.updateStatCardActiveUI(capturedStatus);
      var lblCountEl = document.getElementById('lblSelectedCount');
   
      var totalActiveFilters = capturedReps.length + capturedTers.length;
      if (typeof window.syncAdvFilterUI === 'function') window.syncAdvFilterUI(totalActiveFilters);
      else if (lblCountEl) lblCountEl.textContent = totalActiveFilters > 0 ? (totalActiveFilters + ' Active') : 'All Data';

     // ==============================================================
      // 🌟 ยัดเงื่อนไขลง Supabase Query โดยใช้ค่าที่งับมาไว้ในตัวแปร
      // ==============================================================
      if (capturedStatus) {
          dataQuery = dataQuery.eq('Status', capturedStatus);
          // 🛑 [FIX] ลบ countQuery.eq('Status', capturedStatus) ออก!
          // เพื่อให้กล่อง KPI จำยอดรวมจาก Filter หลักเสมอ ไม่เปลี่ยนตามการคลิกกล่องสถานะ
      }

      // 🌟 ส่ง Array ของ Purpose ให้ Supabase ค้นหาทั้งหมดที่ตรงกัน
      if (capturedPurposeIds && capturedPurposeIds.length > 0) {
          dataQuery = dataQuery.in('Purpose_ID', capturedPurposeIds);
          countQuery = countQuery.in('Purpose_ID', capturedPurposeIds);
      }

      if (capturedCoaching) {
          dataQuery = dataQuery.eq('Is_Coaching', true);
          countQuery = countQuery.eq('Is_Coaching', true);
      }

      if (capturedStartDate) {
          dataQuery = dataQuery.gte('Visit_Date', capturedStartDate);
          countQuery = countQuery.gte('Visit_Date', capturedStartDate);
      }

      if (capturedEndDate) {
          dataQuery = dataQuery.lte('Visit_Date', capturedEndDate);
          countQuery = countQuery.lte('Visit_Date', capturedEndDate);
      }

      if (capturedReps.length > 0) {
          if (capturedReps.indexOf('EMPTY_OTHER') !== -1) {
              dataQuery = dataQuery.is('Rep_ID', null);
              countQuery = countQuery.is('Rep_ID', null);
          } else {
              dataQuery = dataQuery.in('Rep_ID', capturedReps);
              countQuery = countQuery.in('Rep_ID', capturedReps);
          }
      }

      if (capturedTers.length > 0) {
          if (capturedTers.indexOf('EMPTY_OTHER') !== -1) {
              dataQuery = dataQuery.is('Territory_ID', null);
              countQuery = countQuery.is('Territory_ID', null);
          } else {
              dataQuery = dataQuery.in('Territory_ID', capturedTers);
              countQuery = countQuery.in('Territory_ID', capturedTers);
          }
      }

      // 🔍 4. Smart Search Filter
      var rawSearchVal = document.getElementById('smartSearchInput') ? document.getElementById('smartSearchInput').value.trim().toLowerCase() : '';
      if (rawSearchVal) {
          var searchTerms = rawSearchVal.split(/\s+/); 
          sb = window.supabaseClient || window.supabase;

          for (var i = 0; i < searchTerms.length; i++) {
              var term = searchTerms[i];
              if (term.length < 2 && searchTerms.length > 1) continue; 

              var matchedDocIds = [];
              var matchedVisitIds = [];

              (window.globalAssignedDoctors || []).forEach(function(doc) {
                  var isMatch = false;
                  var dNameEn = String(doc.Doc_Name || doc.doc_name || doc.name || '').toLowerCase();
                  var dNameTh = String(doc.Doc_Name_TH || '').toLowerCase();
                  if (dNameEn.indexOf(term) !== -1 || dNameTh.indexOf(term) !== -1) isMatch = true;
                  if (!isMatch && doc.Hospitals) {
                      var hEn = String(doc.Hospitals.Hospital || doc.Hospitals.Known_As || '').toLowerCase();
                      if (hEn.indexOf(term) !== -1) isMatch = true;
                  }
                  if (isMatch) {
                      var docId = doc.Doc_ID || doc.doc_id || doc.id;
                      if (docId) matchedDocIds.push(docId);
                  }
              });

              var matchedProductIds = [];
              var allProds = window.globalProductsList || (window.VisitManagerCache ? window.VisitManagerCache.products : []) || [];
              allProds.forEach(function(p) {
                  var pEn = String(p.Product || '').toLowerCase();
                  var pTh = String(p.Product_TH || p.product_th || '').toLowerCase();
                  if (pEn.indexOf(term) !== -1 || pTh.indexOf(term) !== -1) matchedProductIds.push(p.Product_ID || p.id);
              });

              if (matchedProductIds.length > 0) {
                  try {
                      var vpRes = await sb.from('Visit_Products').select('Visit_ID').in('Product_ID', matchedProductIds);
                      if (!vpRes.error && vpRes.data) {
                          matchedVisitIds = vpRes.data.map(function(vp) { return vp.Visit_ID; });
                      }
                  } catch (e) { }
              }

              var orConditionsArray = [];
              if (matchedDocIds.length > 0) orConditionsArray.push(`Doc_ID.in.(${matchedDocIds.slice(0, 150).join(',')})`);
              if (matchedVisitIds.length > 0) orConditionsArray.push(`Visit_ID.in.(${matchedVisitIds.slice(0, 150).join(',')})`);

              if (orConditionsArray.length > 0) {
                  var finalOrString = orConditionsArray.join(',');
                  dataQuery = dataQuery.or(finalOrString);
                  countQuery = countQuery.or(finalOrString);
              } else {
                  dataQuery = dataQuery.eq('Visit_ID', '00000000-0000-0000-0000-000000000000');
                  countQuery = countQuery.eq('Visit_ID', '00000000-0000-0000-0000-000000000000');
                  break; 
              }
          }
      }

      // 📊 5. KPI Count Query
      var countRes = await countQuery;
      
      if (currentQueryId !== window._visitQueryId) return;

      var totalC = 0, pendingC = 0, submittedC = 0;
      if (!countRes.error && countRes.data) {
          totalC = countRes.data.length;
          pendingC = countRes.data.filter(function(d) { return d.Status === 'Pending'; }).length;
          submittedC = countRes.data.filter(function(d) { return d.Status === 'Submitted'; }).length;
      }
     
     // 📊 6. Server-Side Range (Calendar ดึงสูงสุด 1000 แถว, List ดึงตาม rowsPerPage)
      var _isCalFb = (window.VisitManagerCache && window.VisitManagerCache.currentMainView === 'calendar');
      var page = _isCalFb ? 1 : (window.currentPage || 1);
      var limit = _isCalFb ? 1000 : (parseInt(window.rowsPerPage) || 20);
      var from = (page - 1) * limit;
      var to = from + limit - 1;
      dataQuery = dataQuery.range(from, to);

      // ภายใน window.loadVisits ช่วงที่ดึงข้อมูลเสร็จ
      var res = await dataQuery;
      
      if (currentQueryId !== window._visitQueryId) return;
      if (res.error) throw res.error;

      window.globalVisits = res.data || [];
      window.totalVisitsCount = res.count || 0;
      window.VisitManagerCache.lastRpcMode = _isCalFb ? 'calendar' : 'list';

      // 🛑 ลบการเซฟ Cache ตรงนี้ออกไปแล้ว เพื่อไปรอเซฟพร้อมข้อมูลย่อยด้านล่าง

     if (typeof window.updateStatCards === 'function') window.updateStatCards(totalC, pendingC, submittedC);

      window._visitProductIndex = {};
      window._visitSampleIndex = {};

      if (window.globalVisits.length > 0) {
        var vIds = window.globalVisits.map(function(v) { return v.Visit_ID; });

        try {
          var subPromises = [
            sb.from('Visit_Products').select('*').in('Visit_ID', vIds),
            sb.from('Visit_Samples').select('Visit_ID, Sample_ID, Quantity').in('Visit_ID', vIds)
          ];

          var results = await Promise.all(subPromises);

          window.globalVisitProducts = (results[0] && results[0].data) ? results[0].data : [];

          window.globalVisitProducts.forEach(function(vp) {
              if (vp.Visit_ID) {
                  var vid = String(vp.Visit_ID).trim().toLowerCase();
                  if (!window._visitProductIndex[vid]) window._visitProductIndex[vid] = [];
                  window._visitProductIndex[vid].push(vp);
              }
          });

          if (results[1] && results[1].data) {
            results[1].data.forEach(function(s) {
              if (s.Visit_ID) {
                var vid = String(s.Visit_ID).trim().toLowerCase();
                if (!window._visitSampleIndex[vid]) window._visitSampleIndex[vid] = [];
                window._visitSampleIndex[vid].push(s);
              }
            });
          }
        } catch (subErr) {
          window.globalVisitProducts = [];
        }
      } else {
        window.globalVisits = [];
        window.globalVisitProducts = [];
      }

      if (typeof window.buildDataIndexes === 'function') window.buildDataIndexes();

      // 🎯 [FIX 3] ย้ายการเซฟ Cache มาไว้ตรงนี้! (รอให้ดึง Product/Sample และทำ Index เสร็จก่อน ค่อยเซฟมัดรวมทีเดียว)
      var cachePayload = {
          data: window.globalVisits,
          total: totalC,
          pending: pendingC,
          submitted: submittedC,
          visitProducts: window.globalVisitProducts || [],
          sampleIndex: window._visitSampleIndex || {}
      };
      try { if ((window.globalVisits || []).length <= 100) sessionStorage.setItem('crm_visits_cache', JSON.stringify(cachePayload)); } catch (cacheErr) {}

      window.renderVisitTableServerSide();
      
      if (window.VisitManagerCache && window.VisitManagerCache.currentMainView === 'calendar') {
          if (typeof window.renderCalendarView === 'function') window.renderCalendarView();
      }

      var myDraftsCount = (window.globalVisits || []).filter(function(v) { return v.Status === 'Pending' && String(v.Rep_ID) === myRepId; }).length;
      if (typeof window.checkMyDraftsReminder === 'function') window.checkMyDraftsReminder(myDraftsCount);

   } catch (err) {
        console.error("Load Visits Error:", err); 
        var appLang = (typeof window.getCurrentAppLang === 'function' && window.getCurrentAppLang()) ? window.getCurrentAppLang() : 'en';
        var msgErr = appLang === 'en' ? '❌ Failed to load data: ' : '❌ ดึงข้อมูลไม่สำเร็จ: ';
        var tbody = document.getElementById('visitTableBody');
        if (tbody) tbody.innerHTML = '<tr><td colspan="6" class="text-center text-danger py-4">' + msgErr + err.message + '</td></tr>';
    } finally {
        if (currentQueryId === window._visitQueryId) {
            window._calFetchInFlight = false;
            var _calZoneFin = document.getElementById('visitCalendarZone');
            if (_calZoneFin) _calZoneFin.classList.remove('cx-cal-loading');
            if (visitViewEl) visitViewEl.classList.remove('is-loading');

            if (typeof window.setLoadingCardState === 'function') window.setLoadingCardState(false);

            var currentMainView = (window.VisitManagerCache && window.VisitManagerCache.currentMainView) ? window.VisitManagerCache.currentMainView : 'list';
            if (typeof window.toggleMainView === 'function') window.toggleMainView(currentMainView, true);
        }

        var overlay = document.getElementById('tableLoadingOverlay');
        if (overlay) overlay.classList.add('d-none');
    }
};
  
 window.renderFormProductDropdown = async function() {
    var formProdSelect = document.getElementById('visitProductId');
    if (!formProdSelect) return;

    var sb = window.supabaseClient || window.supabase;
    window.VisitManagerCache = window.VisitManagerCache || {};

    // 1. Ensure full master products, teams, territories & Products_Team links are loaded
    var masterProds = (Array.isArray(window.VisitManagerCache.allProductsMaster) && window.VisitManagerCache.allProductsMaster.length > 0)
        ? window.VisitManagerCache.allProductsMaster
        : [];
    if (masterProds.length === 0 && sb) {
        try {
            var resP = await sb.from('Products').select('*').order('Product', { ascending: true });
            if (resP.data && resP.data.length > 0) {
                masterProds = resP.data;
                window.VisitManagerCache.allProductsMaster = resP.data;
            }
        } catch (e) {}
    }

    var teamProdLinks = Array.isArray(window.VisitManagerCache.teamProdLinks) ? window.VisitManagerCache.teamProdLinks : [];
    if (teamProdLinks.length === 0 && sb) {
        try {
            var { data: tpData } = await sb.from('Products_Team').select('*');
            if (tpData) {
                teamProdLinks = tpData;
                window.VisitManagerCache.teamProdLinks = tpData;
            }
        } catch (e) {}
    }

    var teamsList = window.globalTeamList || window.VisitManagerCache.teams || [];
    if (teamsList.length === 0 && sb) {
        try {
            var { data: tmRows } = await sb.from('Team').select('*');
            if (tmRows) {
                teamsList = tmRows;
                window.globalTeamList = tmRows;
                window.VisitManagerCache.teams = tmRows;
            }
        } catch (e) {}
    }

    var terrList = window.globalTerritoryList || window.VisitManagerCache.territories || [];
    if (terrList.length === 0 && sb) {
        try {
            var { data: trRows } = await sb.from('Territory').select('Territory_ID, Territory, Team_ID');
            if (trRows) {
                terrList = trRows;
                window.globalTerritoryList = trRows;
                window.VisitManagerCache.territories = trRows;
            }
        } catch (e) {}
    }

    // Ensure PM's assigned products are hydrated if missing
    var crmUser = null;
    try { crmUser = JSON.parse(sessionStorage.getItem('crmUser')); } catch (e) {}
    var roleUpper = crmUser ? String(crmUser.Role || crmUser.role || '').toUpperCase().trim() : '';
    var isPM = !!(window.myIsProductManager || roleUpper.indexOf('PRODUCT MANAGER') !== -1 || roleUpper === 'PM');
    if (isPM && sb) {
        var curPm = [];
        try { curPm = JSON.parse(sessionStorage.getItem('pmProducts') || '[]'); } catch (e) {}
        if (!Array.isArray(curPm) || curPm.length === 0) {
            try {
                var uIdPm = crmUser ? String(crmUser.Rep_ID || crmUser.id || crmUser.User_ID || '').trim() : '';
                if (uIdPm) {
                    var { data: rpData } = await sb.from('Rep_Products').select('Product_ID').eq('Rep_ID', uIdPm);
                    curPm = (rpData || []).map(function(r) { return String(r.Product_ID || '').trim(); }).filter(Boolean);
                    window._cachedPmProductIds = curPm;
                    sessionStorage.setItem('pmProducts', JSON.stringify(curPm));
                }
            } catch (e) {}
        }
    }

    // 2. Strictly scope active products by Role (Admin / BU Head / PM / Manager / Sales Rep)
    var filteredProds = (typeof window.filterProductsByUserScope === 'function')
        ? window.filterProductsByUserScope(masterProds, teamProdLinks, teamsList, terrList, false)
        : masterProds;

    window.VisitManagerCache.products = filteredProds;
    window.globalProductsList = filteredProds;
    if (typeof window.buildDataIndexes === 'function') window.buildDataIndexes();

    // วาด HTML Select
    var fHtml = '';
    filteredProds.forEach(function(p) {
        fHtml += '<option value="' + p.Product_ID + '">' + p.Product + '</option>';
    });
    formProdSelect.innerHTML = fHtml;

    // ผูกเข้ากับ TomSelect
    if (typeof TomSelect !== 'undefined') {
        window.safeDestroyTs(window.tomSelectProdInstance);
        var appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
        var prodPlaceholder = appLang === 'th' ? '-- เลือกผลิตภัณฑ์ --' : '-- Select Products --';
        
        window.tomSelectProdInstance = new TomSelect('#visitProductId', {
            plugins: ['remove_button'], 
            create: false, 
            sortField: { field: "text", direction: "asc" }, 
            placeholder: prodPlaceholder, 
            dropdownParent: 'body',
            onChange: function() { 
                if (typeof window.loadProductMedia === 'function') window.loadProductMedia(); 
            }
        });
    }
};
  
// ==============================================================
// 💾 ระบบบันทึกและกู้คืนสถานะ Filter (ป้องกันหน้าจอลืมค่าที่ติ๊ก)
// ==============================================================
// ==============================================================
// 🧠 ULTIMATE FILTER MEMORY SYSTEM (ระบบความจำฝังเข็ม)
// ============================================================== 

window.saveVisitFilterState = function() {
    var memory = { purpose: [], status: '', coaching: false, reps: [], ters: [] };
    
    // v7.15: Purpose moved exclusively to Purpose column header popover (keep memory.purpose empty)

    // จำค่า Employee
    document.querySelectorAll('.chk-tree-rep.chk-leaf:checked').forEach(function(c) {
        if (c.value && c.value !== 'on') memory.reps.push(c.value.trim());
    });
    
    // จำค่า Area
    document.querySelectorAll('.chk-tree-ter.chk-leaf:checked').forEach(function(c) {
        if (c.value && c.value !== 'on') memory.ters.push(c.value.trim());
    });

    if (document.getElementById('filterVisitStatus')) memory.status = document.getElementById('filterVisitStatus').value;
    if (document.getElementById('filterVisitCoaching')) memory.coaching = document.getElementById('filterVisitCoaching').checked;

    // ฝังลงในหน่วยความจำของเบราว์เซอร์
    localStorage.setItem('crm_super_memory_filter', JSON.stringify(memory));
};

window.restoreVisitFilterState = function() {
    var memStr = localStorage.getItem('crm_super_memory_filter');
    if (!memStr) return;
    try {
        var f = JSON.parse(memStr);
        
        if (f.status && document.getElementById('filterVisitStatus')) document.getElementById('filterVisitStatus').value = f.status;
        if (document.getElementById('filterVisitCoaching')) document.getElementById('filterVisitCoaching').checked = f.coaching;
        
        var expandTree = function(c) {
            try {
                // กางลูกๆ ของตัวเอง (ถ้ามี)
                var childUl = c.closest('li').querySelector(':scope > ul');
                if (childUl) childUl.classList.add('expanded');

                // กางแม่ของตัวเองขึ้นไปเรื่อยๆ จนสุด
                var parentLi = c.closest('li.tree-node-item');
                while (parentLi) {
                    var parentUl = parentLi.closest('ul');
                    if (parentUl) {
                        parentUl.classList.add('expanded');
                        var grandParentLi = parentUl.closest('li.tree-node-item');
                        if (grandParentLi) {
                            var icon = grandParentLi.querySelector('.tree-toggle-icon');
                            if (icon) {
                                icon.classList.remove('fa-chevron-right');
                                icon.classList.add('fa-chevron-down');
                            }
                        }
                    }
                    parentLi = parentUl ? parentUl.closest('li.tree-node-item') : null;
                }
            } catch(e) {}
        };

        // ล้าง Checkbox เดิมให้สะอาดทั้งหมดก่อน
        document.querySelectorAll('input[type="checkbox"].chk-tree-rep, input[type="checkbox"].chk-tree-ter, input[type="checkbox"].chk-tree-purpose').forEach(function(c) { 
            c.checked = false; 
            c.indeterminate = false;
        });

        // 🌟 คืนชีพ Checkbox 
        var types = [
            { className: 'input[type="checkbox"].chk-tree-rep', data: f.reps, typeStr: 'rep' },
            { className: 'input[type="checkbox"].chk-tree-ter', data: f.ters, typeStr: 'ter' }
        ];

        types.forEach(function(t) {
            if (t.data) {
                var arr = Array.isArray(t.data) ? t.data : [t.data]; 
                
                if (arr.length > 0) {
                    document.querySelectorAll(t.className).forEach(function(c) {
                        // ป้องกัน prefix purp_
                        var valToCheck = c.value.replace('purp_', '').trim();
                        if (arr.indexOf(valToCheck) !== -1 || arr.indexOf(c.value.trim()) !== -1) {
                            c.checked = true;
                            if (typeof window.handleTreeCheckboxChange === 'function') {
                                window.handleTreeCheckboxChange(c, t.typeStr);
                            }
                            expandTree(c);
                        }
                    });
                }
            }
        });
    } catch(e) { console.error('Memory Restore Error', e); }
};
 


// ✨ v7.18 One-Click Toolbar Reset Pill (shows ONLY when any Visit filter is active)
window.getVisitTotalActiveFilterCount = function() {
    var searchVal = document.getElementById('smartSearchInput') ? document.getElementById('smartSearchInput').value.trim() : '';
    var startDate = document.getElementById('filterStartDate') ? document.getElementById('filterStartDate').value.trim() : '';
    var endDate = document.getElementById('filterEndDate') ? document.getElementById('filterEndDate').value.trim() : '';
    var statusVal = document.getElementById('filterVisitStatus') ? document.getElementById('filterVisitStatus').value.trim() : '';
    var coachOn = !!(document.getElementById('filterVisitCoaching') && document.getElementById('filterVisitCoaching').checked);
    var quickOn = !!(window._cxVisitQuickRange && window._cxVisitQuickRange !== 'all');
    var repCnt = document.querySelectorAll('.chk-tree-rep.chk-leaf:checked').length;
    var terCnt = document.querySelectorAll('.chk-tree-ter.chk-leaf:checked').length;
    var colCnt = (typeof window.getActiveCxFilterCount === 'function') ? window.getActiveCxFilterCount('visits') : 0;

    return (searchVal ? 1 : 0)
        + ((startDate || endDate || quickOn) ? 1 : 0)
        + (statusVal ? 1 : 0)
        + (coachOn ? 1 : 0)
        + repCnt
        + terCnt
        + colCnt;
};

window.ensureVisitResetBtn = function() {
    var existing = document.getElementById('btnVisitQuickReset');
    if (existing) return existing;

    var advBtn = document.getElementById('btnAdvFilterDropdown');
    if (!advBtn) return null;

    var anchor = advBtn.closest('.dropdown, .btn-group') || advBtn;
    if (!anchor.parentNode) return null;

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'btnVisitQuickReset';
    btn.className = 'cx-btn-visit-reset d-none';
    btn.setAttribute('onclick', 'window.clearVisitFilters(event)');
    btn.innerHTML = '<i class="fa-solid fa-rotate-left"></i><span class="cx-reset-lbl">Reset</span>';

    anchor.parentNode.insertBefore(btn, anchor.nextSibling);
    return btn;
};

window.syncVisitResetBtn = function() {
    var btn = window.ensureVisitResetBtn();
    if (!btn) return;

    var lang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'en';
    var isEN = (lang === 'en');
    var totalCnt = window.getVisitTotalActiveFilterCount();

    var lbl = btn.querySelector('.cx-reset-lbl');
    var txt = isEN ? 'Reset' : 'ล้างค่า';
    if (lbl && lbl.textContent !== txt) lbl.textContent = txt;

    var tip = isEN
        ? ('Reset all filters (' + totalCnt + ' active)')
        : ('ล้างตัวกรองทั้งหมด (' + totalCnt + ' รายการ)');
    btn.setAttribute('title', tip);
    btn.setAttribute('aria-label', tip);

    btn.classList.toggle('d-none', totalCnt === 0);
};

// ✨ v7.13 Advanced Filters UI Polish & Active Counter Sync
window.syncAdvFilterUI = function(explicitCount) {
    var lang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'en';
    var isEN = (lang === 'en');

    var count = explicitCount;
    if (typeof count !== 'number' || isNaN(count)) {
        var rCnt = document.querySelectorAll('.chk-tree-rep.chk-leaf:checked').length;
        var tCnt = document.querySelectorAll('.chk-tree-ter.chk-leaf:checked').length;
        count = rCnt + tCnt;
    }

    var pill = document.getElementById('lblSelectedCount');
    if (pill) {
        pill.textContent = count > 0
            ? (isEN ? (count + ' Active') : ('ใช้งาน ' + count))
            : (isEN ? 'All Data' : 'ทั้งหมด');
        pill.classList.toggle('is-active', count > 0);
        pill.classList.toggle('is-idle', count === 0);
    }

    var advBtn = document.getElementById('btnAdvFilterDropdown');
    if (advBtn) {
        advBtn.classList.toggle('has-active-filters', count > 0);
        var badge = advBtn.querySelector('.cx-adv-cnt-badge');
        if (count > 0) {
            if (!badge) {
                badge = document.createElement('span');
                badge.className = 'cx-adv-cnt-badge';
                advBtn.appendChild(badge);
            }
            badge.textContent = String(count);
        } else if (badge) {
            badge.remove();
        }
    }

    if (typeof window.syncVisitResetBtn === 'function') {
        window.syncVisitResetBtn();
    }
};

window.polishAdvFilterPanelUI = function() {
    var panel = document.getElementById('visitFilterZoneGroup');
    if (!panel) return;
    var lang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'en';
    var isEN = (lang === 'en');

    // v7.14: Eliminate outer scrollbar on #visitFilterZoneGroup & non-tree wrappers
    panel.style.maxHeight = '';
    panel.style.height = '';
    panel.style.overflow = 'visible';
    panel.style.overflowY = 'visible';
    panel.scrollTop = 0;

    panel.querySelectorAll('div').forEach(function(divEl) {
        if (divEl.id === 'containerFilterRep' || divEl.id === 'containerFilterTer' || divEl.id === 'containerFilterPurpose') {
            if (divEl.id === 'containerFilterPurpose') {
                divEl.style.maxHeight = '';
                divEl.style.overflow = '';
                divEl.style.overflowY = '';
                divEl.scrollTop = 0;
            }
            return;
        }
        if (divEl.closest('#containerFilterRep, #containerFilterTer, #containerFilterPurpose, .ts-dropdown, .ts-control, .ts-wrapper')) return;
        var hasInlineScroll = /auto|scroll/i.test(divEl.style.overflowY || '') || /auto|scroll/i.test(divEl.style.overflow || '');
        var hasInlineMaxH = !!divEl.style.maxHeight;
        var hasBootScrollCls = divEl.classList.contains('overflow-auto') || divEl.classList.contains('overflow-y-auto');
        if (hasInlineScroll || hasInlineMaxH || hasBootScrollCls) {
            divEl.classList.add('cx-adv-no-outer-scroll');
            divEl.style.maxHeight = '';
            divEl.style.overflow = 'visible';
            divEl.style.overflowY = 'visible';
            divEl.scrollTop = 0;
        }
    });

    // Clean emoji magnifying glass inside tree search inputs (CSS renders crisp SVG icon)
    panel.querySelectorAll('input[oninput*="filterCheckboxList"]').forEach(function(inp) {
        inp.classList.add('cx-tree-search-input');
        var ph = String(inp.getAttribute('placeholder') || '');
        var cleanPh = ph.replace(/[🔍️]/g, '').trim();
        if (cleanPh && cleanPh !== ph) inp.setAttribute('placeholder', cleanPh);
    });

    // v7.15: Streamline Advanced Filters to ONLY 2 columns: Employee / Sales Rep | Area / Team
    // Hide the Status / Purpose / Show Coaching Only column (keep DOM intact for KPI cards, Coaching pill & Purpose column popover!)
    var repBox = document.getElementById('containerFilterRep');
    var terBox = document.getElementById('containerFilterTer');
    var rowEl = null;
    if (repBox && terBox) {
        rowEl = repBox.closest('.row');
        if (rowEl && !rowEl.contains(terBox)) rowEl = null;
    }

    var hideIfSafe = function(el) {
        if (!el || !panel.contains(el)) return;
        if ((repBox && el.contains(repBox)) || (terBox && el.contains(terBox))) return;
        el.classList.add('cx-adv-hidden-dup');
    };

    if (rowEl) {
        rowEl.classList.add('cx-adv-2col');
        rowEl.style.marginTop = '0px';
        rowEl.style.marginBottom = '0px';
        Array.prototype.forEach.call(rowEl.children, function(colEl) {
            var hasRep = repBox && colEl.contains(repBox);
            var hasTer = terBox && colEl.contains(terBox);
            if (!hasRep && !hasTer) {
                colEl.classList.add('cx-adv-hidden-dup');
            } else {
                colEl.classList.remove('cx-adv-hidden-dup');
                colEl.classList.add('cx-adv-keep-col');
            }
        });
    } else {
        // Fallback if layout does not use a shared .row wrapper
        ['filterVisitStatus', 'filterVisitPurpose', 'containerFilterPurpose', 'filterVisitCoaching'].forEach(function(fid) {
            var el = document.getElementById(fid);
            if (!el || !panel.contains(el)) return;
            var wrap = el.closest('.form-switch, .cx-adv-coach-row, .mb-4, .mb-3, .mb-2, .mb-1') || el.parentElement;
            hideIfSafe(wrap);
        });
    }

    // Clear any stale hidden Purpose checkbox restored from prior versions
    panel.querySelectorAll('input[type="checkbox"].chk-tree-purpose').forEach(function(c) {
        if (c.checked || c.indeterminate) {
            c.checked = false;
            c.indeterminate = false;
        }
    });

    // Live active-count preview while toggling Employee / Area checkboxes
    if (!panel.dataset.cxChkBound) {
        panel.addEventListener('change', function(ev) {
            if (ev.target && ev.target.matches('input[type="checkbox"].chk-tree-rep, input[type="checkbox"].chk-tree-ter')) {
                window.syncAdvFilterUI();
            }
        });
        panel.dataset.cxChkBound = '1';
    }

    // Concise Apply button matching Excel Popover
    var btnApply = document.getElementById('btnApplyAdvancedFilters');
    if (btnApply && !btnApply.disabled) {
        btnApply.innerHTML = '<i class="fa-solid fa-check"></i> <span>' + (isEN ? 'Apply' : 'นำไปใช้') + '</span>';
    }

    window.syncAdvFilterUI();
};

 // 🎯 ฟังก์ชันสั่ง กรองข้อมูล (ทำงานเมื่อกดปุ่ม Apply & Close หรือเปลี่ยนการค้นหาด้านบน)
window.filterVisits = function() {
    if (window.isInitialLoading) return; 
    
    // 🌟 1. สั่งให้ระบบ "จำ" สิ่งที่ติ๊กไว้ทันทีก่อนหน้าต่างปิด
    if (typeof window.saveVisitFilterState === 'function') window.saveVisitFilterState();
    
    window.currentPage = 1;
    
    // 🌟 2. เปิดหน้าจอ Loading Overlay ให้ทับตารางทันทีที่กดกรอง
    var overlay = document.getElementById('tableLoadingOverlay');
    if (overlay) {
        // ให้แน่ใจว่าหน้า List เปิดอยู่
        var listView = document.getElementById('visitListView');
        if (listView) {
            listView.classList.remove('d-none');
            listView.style.display = '';
        }
        overlay.classList.remove('d-none');
    }
    
    // 🌟 3. สั่งโหลดข้อมูลใหม่ โดยให้เป็น background mode (true, true) เพื่อข้ามส่วนที่ซ่อนหน้าตารางหลัก
    if (typeof window.loadVisits === 'function') window.loadVisits(true, true); 
};

// 🎯 ดักจับปุ่มเปิด Filter! ทันทีที่พี่กดเปิดแผง Filter โค้ดจะยัดค่ากลับให้ใน 0.05 วินาที
document.addEventListener('click', function(e) {
    var advBtn = e.target.closest('#btnAdvFilterDropdown');
    if (advBtn) {
        setTimeout(function() { if (typeof window.restoreVisitFilterState === 'function') window.restoreVisitFilterState(); if (typeof window.polishAdvFilterPanelUI === 'function') window.polishAdvFilterPanelUI(); }, 20);
    }
});
 
 
 
window.applyAdvancedFilters = function() {
  if (typeof window.filterVisits === 'function') window.filterVisits();
};

window.handleFilterChange = function(source) { 
    if (window.isInitialLoading) return; 
    window.currentPage = 1;
    if (typeof window.loadVisits === 'function') window.loadVisits(true, true); 
};

window.debouncedFilterVisits = function() {
    if (window.filterDebounceTimer) clearTimeout(window.filterDebounceTimer);
    window.filterDebounceTimer = setTimeout(function() {
        window.currentPage = 1;
        if (typeof window.loadVisits === 'function') window.loadVisits(true, true);
    }, 400);
};
 

// ==========================================
// 📝 10. FORM ACTIONS
// ==========================================

// ✨ v7.28 Visit Form Pastel Polish + Bottom-Right Cancel/Close Pill + Esc Shortcut
window.syncVisitFooterCancelBtn = function() {
  var bar = document.querySelector('#visitFormView .full-width-action-bar');
  var saveBtn = document.getElementById('saveVisitBtn');
  if (!bar || !saveBtn) return;

  var appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  var isEN = (appLang === 'en');
  var sKey = saveBtn.dataset.stateKey || saveBtn.dataset.mode || 'save';
  var isViewOnly = (sKey === 'read_only' || sKey === 'pending_unlock' || sKey === 'request_unlock' || !!saveBtn.disabled);
  var cancelTxt = isViewOnly ? (isEN ? 'Close' : 'ปิด') : (isEN ? 'Cancel' : 'ยกเลิก');
  var cancelTip = isViewOnly ? (isEN ? 'Close (Esc)' : 'ปิดหน้าต่าง (Esc)') : (isEN ? 'Cancel editing (Esc)' : 'ยกเลิกการแก้ไข (Esc)');

  // Left-side subtle keyboard hint (fills empty left footer calmly on desktop)
  var kbdHint = document.getElementById('cxVisitFormKbdHint');
  if (!kbdHint) {
    kbdHint = document.createElement('span');
    kbdHint.id = 'cxVisitFormKbdHint';
    kbdHint.className = 'cx-form-kbd-hint d-none d-lg-inline-flex';
    bar.insertBefore(kbdHint, bar.firstChild);
  }
  kbdHint.innerHTML = '<kbd>Esc</kbd><span>' + cancelTxt + '</span>';

  // Subtle vertical hairline divider before Cancel | Save cluster
  var statusField = bar.querySelector('.cx-status-field');
  if (statusField && !bar.querySelector('.cx-footer-divider')) {
    var divEl = document.createElement('span');
    divEl.className = 'cx-footer-divider';
    divEl.setAttribute('aria-hidden', 'true');
    statusField.parentNode.insertBefore(divEl, statusField.nextSibling);
  }

  // Inject Cancel / Close pill right beside Save button (no diagonal sweep to Back!)
  var cancelBtn = document.getElementById('btnFooterCancelVisit');
  if (!cancelBtn) {
    cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.id = 'btnFooterCancelVisit';
    cancelBtn.className = 'btn cx-visit-btn-cancel';
    cancelBtn.setAttribute('onclick', 'if(typeof window.cancelVisitForm === "function") window.cancelVisitForm();');
    saveBtn.parentNode.insertBefore(cancelBtn, saveBtn);
  }
  cancelBtn.setAttribute('title', cancelTip);
  cancelBtn.setAttribute('aria-label', cancelTip);
  var desiredLbl = '<span>' + cancelTxt + '</span>';
  if (cancelBtn.dataset.cxCancelTxt !== cancelTxt) {
    cancelBtn.innerHTML = desiredLbl;
    cancelBtn.dataset.cxCancelTxt = cancelTxt;
  }

  // Ensure #saveVisitBtn carries matching pill class & state modifier
  saveBtn.classList.remove('rounded-3');
  saveBtn.classList.add('cx-visit-btn-save');
  saveBtn.classList.toggle('is-warn-pill', sKey === 'request_unlock');
  saveBtn.classList.toggle('is-locked-pill', sKey === 'read_only' || sKey === 'pending_unlock');
};

window.polishVisitFormUI = function() {
  var formView = document.getElementById('visitFormView');
  if (!formView) return;

  // Harmonize top-left Back button as crisp capsule pill
  var backBtn = formView.querySelector('.cx-visit-form-topbar button[onclick*="cancelVisitForm"]');
  if (backBtn) {
    backBtn.classList.add('cx-visit-back-pill');
  }

  // Harmonize History link button beside Doctor Name + bind modal refresh
  var histBtn = formView.querySelector('a[onclick*="History"], button[onclick*="History"], button[onclick*="lastVisitHistoryModal"]');
  if (histBtn) {
    histBtn.classList.add('cx-visit-history-pill');
  }
  var histModal = document.getElementById('lastVisitHistoryModal');
  if (histModal && !histModal.dataset.cxHistBound) {
    histModal.dataset.cxHistBound = '1';
    histModal.addEventListener('show.bs.modal', function() {
      var curDoc = (window.tomSelectDocInstance && window.tomSelectDocInstance.getValue())
        || (document.getElementById('visitDocId') && document.getElementById('visitDocId').value)
        || '';
      if (typeof window.fetchLastVisitHistory === 'function') {
        window.fetchLastVisitHistory(curDoc);
      }
    });
  }

  // Clean Coaching pill wrapper detection for crisp CSS targeting
  var coachChk = document.getElementById('visitIsCoaching');
  if (coachChk) {
    var coachWrap = coachChk.closest('.form-switch, .bg-white, .border, .rounded-pill, div');
    if (coachWrap && formView.contains(coachWrap)) {
      coachWrap.classList.add('cx-visit-coach-pill');
    }
  }

  // Tag icon tiles in Visit Information / Features & Evidences / Activity Details
  formView.querySelectorAll('.cx-visit-form-grid h6, .cx-visit-form-grid .fw-bold.text-primary').forEach(function(hdr) {
    if (hdr.querySelector('i.fa-stethoscope, i.fa-sliders, i.fa-list-check')) {
      hdr.classList.add('cx-visit-sec-hdr');
    }
  });

  // Sync Cancel/Close pill + footer divider + Esc hint + Save pill state
  window.syncVisitFooterCancelBtn();

  // Bind Esc key once (safe: skips when any modal, dropdown, popover, or calendar is open)
  if (!window._cxVisitFormEscBound) {
    window._cxVisitFormEscBound = true;
    document.addEventListener('keydown', function(e) {
      if (e.key !== 'Escape') return;
      var fv = document.getElementById('visitFormView');
      if (!fv || fv.classList.contains('d-none') || fv.style.display === 'none') return;
      // Ignore if an overlay modal/dropdown/calendar/popover is currently active
      if (document.querySelector('.modal.show, .flatpickr-calendar.open, .ts-dropdown[style*="block"], #calQuickAddPopover, .dropdown-menu.show')) return;
      // Ignore if typing inside an open TomSelect input
      var ae = document.activeElement;
      if (ae && ae.closest && ae.closest('.ts-wrapper.dropdown-active')) return;
      if (typeof window.cancelVisitForm === 'function') {
        e.preventDefault();
        window.cancelVisitForm();
      }
    });
  }
};

window.toggleVisitFormEditable = function(isEditable) {
  var fields = ['visitDate', 'visitStartTime', 'visitEndTime', 'visitDetails', 'visitInsight', 'visitNextAction', 'visitStatus', 'visitIsCoaching'];
  var formView = document.getElementById('visitFormView');

  // 1. จัดการ TomSelect
  if (window.tomSelectDocInstance) { if (isEditable) window.tomSelectDocInstance.enable(); else window.tomSelectDocInstance.disable(); }
  if (window.tomSelectProdInstance) { if (isEditable) window.tomSelectProdInstance.enable(); else window.tomSelectProdInstance.disable(); }
  if (window.tomSelectPurposeInstance) { if (isEditable) window.tomSelectPurposeInstance.enable(); else window.tomSelectPurposeInstance.disable(); }

  // 2. จัดการ Flatpickr
  if (window.fpFormDateInstance) {
      if (window.fpFormDateInstance._input) window.fpFormDateInstance._input.disabled = !isEditable;
      if (window.fpFormDateInstance.altInput) window.fpFormDateInstance.altInput.disabled = !isEditable;
  }

  // 3. จัดการ FormView Class
  if (formView) { if(isEditable) formView.classList.remove('disabled-ts'); else formView.classList.add('disabled-ts'); }
  
  // 4. จัดการ Input/Select/Textarea ทั่วไป
  fields.forEach(function(id) { 
      var el = document.getElementById(id); 
      if (el) el.disabled = !isEditable; 
  });
  if (typeof window.syncVisitStatusStyle === 'function') window.syncVisitStatusStyle();
  
  // 5. จัดการปุ่มต่างๆ
  var btns = ['btnMicDoc', 'btnMicDetails', 'btnMicInsight', 'btnMicNextAction', 'btnQuickNow', 'btnQuick30', 'btnQuick60'];
  btns.forEach(function(id) { var btn = document.getElementById(id); if (btn) btn.disabled = !isEditable; });

 // 🌟 6. จัดการ Dropdown เลือก Coach
  var coachSelect = document.getElementById('visitCoachRepId');
  if (coachSelect) {
      coachSelect.disabled = !isEditable; 
      
      // 🛑 [FIX] บังคับให้พื้นหลัง select โปร่งใสเสมอ ป้องกันสี่เหลี่ยมสีเทาไปทับขอบมนของแคปซูล
      coachSelect.style.setProperty('background-color', 'transparent', 'important'); 
      
      var coachWrapper = document.getElementById('visitCoachWrapper');
      if (coachWrapper) {
          var innerDiv = coachWrapper.querySelector('.d-inline-flex');
          var icon = coachWrapper.querySelector('i.fa-user-ninja');
          
          if (innerDiv) {
              if (isEditable) {
                  // 🟢 โหมดแก้ไข: พื้นขาว, ตัวหนังสือสีฟ้า
                  innerDiv.classList.remove('bg-light');
                  innerDiv.classList.add('bg-white');
                  innerDiv.style.opacity = '1';
                  
                  if (icon) { icon.classList.remove('text-secondary'); icon.classList.add('text-primary'); }
                  coachSelect.classList.remove('text-secondary');
                  coachSelect.classList.add('text-primary');
              } else {
                  // 🔒 โหมด Read-Only: พื้นขาว, ตัวหนังสือและไอคอนสีเทา
                  innerDiv.classList.remove('bg-light');
                  innerDiv.classList.add('bg-white');
                  innerDiv.style.opacity = '1'; 
                  
                  if (icon) { icon.classList.remove('text-primary'); icon.classList.add('text-secondary'); }
                  coachSelect.classList.remove('text-primary');
                  coachSelect.classList.add('text-secondary');
              }
          }
      }
  }
};

 window.openEditVisitView = async function(visitId, overrideDocId, overridePurposeId) { 
  if (typeof window.switchVisitView === 'function') window.switchVisitView('visitFormView');
  window.applyVisitFeaturesUI();

  var fields = ['visitDocId', 'visitProductId', 'visitDate', 'visitPurpose'];
  fields.forEach(function(id) { var el = document.getElementById(id); if (el) el.classList.remove('is-invalid'); });

  if (!window.VisitManagerCache || !window.VisitManagerCache.dropdownsLoaded) {
      if (typeof window.loadDropdowns === 'function') {
          await window.loadDropdowns(true);
      }
  }

  sessionStorage.removeItem('pendingEditVisitId');
  sessionStorage.removeItem('pendingEditPurposeId');

  var v = (window.globalVisits && window.globalVisits.length > 0)
    ? window.globalVisits.find(function(x) { return String(x.Visit_ID) === String(visitId); })
    : null;

  var sbEdit = window.supabaseClient || window.supabase;
  if (!v && visitId && String(visitId).toUpperCase() !== 'NEW' && sbEdit) {
    try {
      var vFetch = await sbEdit.from('Visit_Logs')
        .select('*, Doctors(Doc_ID, Doc_Name, Doc_Name_TH, Hospital_ID, Hospitals(Hospital_ID, Hospital, Known_As))')
        .eq('Visit_ID', visitId)
        .maybeSingle();
      if (vFetch && vFetch.data) {
        v = vFetch.data;
        if (v.Doctors && v.Doc_ID) {
          window._docIndex = window._docIndex || {};
          window._docIndex[String(v.Doc_ID)] = v.Doctors;
          window._docIndex[String(v.Doc_ID).toLowerCase()] = v.Doctors;
        }
      }
      var vpKeyCheck = String(visitId).trim().toLowerCase();
      if (!window._visitProdIndex || !window._visitProdIndex[vpKeyCheck]) {
        var vpFetch = await sbEdit.from('Visit_Products').select('*').eq('Visit_ID', visitId);
        if (vpFetch && Array.isArray(vpFetch.data)) {
          window._visitProdIndex = window._visitProdIndex || {};
          window._visitProdIndex[vpKeyCheck] = vpFetch.data;
        }
      }
    } catch (eFetchV) {}
  }

  var crmUser = null; try { crmUser = JSON.parse(sessionStorage.getItem('crmUser')); } catch(e){}
  var myRole = crmUser ? String(crmUser.Role || crmUser.role || '').toLowerCase().trim() : '';
  var myRepId = crmUser ? String(crmUser.Rep_ID || crmUser.id || crmUser.User_ID || '').trim() : '';
  var myEmail = crmUser ? String(crmUser.Email || crmUser.email || '').toLowerCase().trim() : '';

  var isAdmin = (myRole.indexOf('admin') !== -1 || myRole.indexOf('system admin') !== -1 || myRole.indexOf('director') !== -1 || myRole.indexOf('executive') !== -1);
  var isPmRole = (myRole.indexOf('product manager') !== -1 || myRole === 'pm');
  var isManagerOrHead = !isPmRole && (myRole.indexOf('bu') !== -1 || myRole.indexOf('head') !== -1 || myRole.indexOf('manager') !== -1 || myRole.indexOf('lead') !== -1);
  var creatorRepId = v ? String(v.Rep_ID || v.rep_id || '').trim().toLowerCase() : '';
  var creatorWho = v ? String(v.Whoupdated || v.whoupdated || '').trim().toLowerCase() : '';
  var myName = crmUser ? String(crmUser.Rep_Name || crmUser.Name || crmUser.rep_name || '').trim().toLowerCase() : '';
  var myRepIdLower = myRepId.toLowerCase();
  var myEmailLower = myEmail.toLowerCase();

  var isCreator = false;
  if (myRepIdLower && creatorRepId && myRepIdLower === creatorRepId) {
      isCreator = true;
  } else if (creatorWho) {
      if (myEmailLower && creatorWho === myEmailLower) isCreator = true;
      if (myName && creatorWho === myName) isCreator = true;
  }
  var canEdit = (isAdmin || isCreator || isManagerOrHead);

  document.getElementById('visitId').value = visitId; 

  var appLangTitle = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'en';
  var titleTextEdit = (typeof window.t === 'function') ? window.t('title_edit_visit') : (appLangTitle === 'th' ? 'แก้ไขบันทึกเยี่ยม' : 'Edit Visit');
  document.getElementById('formVisitTitle').innerHTML = '<i class="fa-solid fa-pen-to-square text-primary me-2"></i><span data-i18n="title_edit_visit">' + titleTextEdit + '</span>';

  if (v) {
      var userList = window.globalUsersList || (window.VisitManagerCache ? window.VisitManagerCache.users : []) || [];
      var targetRepObj = userList.find(function(u) {
          var uid = String(u.Rep_ID || u.User_ID || u.id || '').trim().toLowerCase();
          var uem = String(u.Email || u.email || '').trim().toLowerCase();
          return (v.Rep_ID && uid === String(v.Rep_ID).trim().toLowerCase()) || (v.Whoupdated && uem === String(v.Whoupdated).trim().toLowerCase());
      });

      if (typeof window.updateFormUserInfo === 'function') {
          window.updateFormUserInfo(targetRepObj, v.Territory_ID, v);
      }

      if (v && v.Visit_Date) {
          var rawDate = String(v.Visit_Date).split('T')[0];
          document.getElementById('visitDate').value = rawDate;
          if (window.fpFormDateInstance) window.fpFormDateInstance.setDate(rawDate, false);
      } else {
          document.getElementById('visitDate').value = '';
          if (window.fpFormDateInstance) window.fpFormDateInstance.clear();
      }

      if (typeof window.formatTimeString === 'function') {
          document.getElementById('visitStartTime').value = window.formatTimeString(v.Start_Time);
          document.getElementById('visitEndTime').value = window.formatTimeString(v.End_Time);
      }
      document.getElementById('visitDetails').value = v.Details || '';
      document.getElementById('visitInsight').value = v.Insight || ''; 
      document.getElementById('visitNextAction').value = v.Next_Action || '';
      document.getElementById('visitStatus').value = v.Status || 'Pending';
      if (typeof window.syncVisitStatusStyle === 'function') window.syncVisitStatusStyle();
      
      var chkCoach = document.getElementById('visitIsCoaching');
      var coachWrapper = document.getElementById('visitCoachWrapper');
      var coachSelect = document.getElementById('visitCoachRepId');
      
      if (chkCoach) {
          chkCoach.checked = (v.Is_Coaching === true);
          if (coachWrapper) coachWrapper.classList.toggle('d-none', !v.Is_Coaching);
          
          if (coachSelect) {
              if (v.Coach_Rep_ID && !coachSelect.querySelector('option[value="' + v.Coach_Rep_ID + '"]')) {
                  var fallbackU = userList.find(function(u) { return String(u.Rep_ID || u.id) === String(v.Coach_Rep_ID); });
                  var fallbackName = fallbackU ? (fallbackU.Rep_Name || fallbackU.Name || v.Coach_Rep_ID) : v.Coach_Rep_ID;
                  var roleBadge = (fallbackU && fallbackU.Role) ? ' (' + fallbackU.Role + ')' : '';
                  var opt = document.createElement('option');
                  opt.value = v.Coach_Rep_ID;
                  opt.textContent =   fallbackName + roleBadge + ' [Historical]';
                  coachSelect.appendChild(opt);
              }
              coachSelect.value = v.Coach_Rep_ID || '';
          }
      }
  }

  var rawDocId = v ? String(v.Doc_ID || v.doc_id || v.id || '').trim() : null;
  var targetDocId = overrideDocId || rawDocId || sessionStorage.getItem('returnToDocId');
    
  if (targetDocId && window.tomSelectDocInstance) {
      // 🌟 [FIX] ดึงชื่อหมอที่มีอยู่แล้วในข้อมูล Visit มาเป็นตัวสำรอง (Fallback)
      var docObjForSelect = (v && v.Doctors) ? v.Doctors : ((window._docIndex && window._docIndex[String(targetDocId).toLowerCase()]) ? window._docIndex[String(targetDocId).toLowerCase()] : null);
      var fallbackDocName = (typeof window.getDoctorNameByLang === 'function') ? window.getDoctorNameByLang(docObjForSelect, targetDocId) : targetDocId;

      if (typeof window.setTomSelectValue === 'function') {
          // ส่งชื่อหมอสำรอง (fallbackDocName) เข้าไปให้ TomSelect เอาไปโชว์แทน UUID
          window.setTomSelectValue(window.tomSelectDocInstance, targetDocId, fallbackDocName);
      } else {
          window.tomSelectDocInstance.setValue(targetDocId, true);
      }
  }

  var rawPurpose = overridePurposeId || (v ? (v.Purpose_ID || v.Purpose || v.Objective) : '');
  var dbPurposeVal = String(rawPurpose || '').trim();
  if (dbPurposeVal && dbPurposeVal !== '-' && window.tomSelectPurposeInstance) {
      window.tomSelectPurposeInstance.setValue(dbPurposeVal, true);
  }

  requestAnimationFrame(async function() {
      if (targetDocId && typeof window.fetchLastVisitHistory === 'function') {
          window.fetchLastVisitHistory(targetDocId);
      }

      if (typeof window.renderFormProductDropdown === 'function') {
          await window.renderFormProductDropdown();
          
       
          var validVisitId = (visitId && String(visitId).toUpperCase() !== 'NEW') ? String(visitId).trim().toLowerCase() : null;
          var visitProdsObj = (validVisitId && window._visitProdIndex && window._visitProdIndex[validVisitId]) 
                                ? window._visitProdIndex[validVisitId] 
                                : [];
          
          var mappedVisitProds = visitProdsObj.map(function(vp) { return String(vp.Product_ID || vp.product_id); });
          
          if (window.tomSelectProdInstance && mappedVisitProds.length > 0) {
              if (typeof window.setTomSelectValue === 'function') {
                  window.setTomSelectValue(window.tomSelectProdInstance, mappedVisitProds);
              } else {
                  window.tomSelectProdInstance.setValue(mappedVisitProds, true);
              }
          }
          
          var saveBtn = document.getElementById('saveVisitBtn');
          if (saveBtn && saveBtn.dataset.mode === 'disabled' && window.tomSelectProdInstance) {
              window.tomSelectProdInstance.disable();
          }

          if (typeof window.loadProductMedia === 'function') window.loadProductMedia();
      }

      if (typeof window.loadVisitSamplesForEdit === 'function') {
          window.loadVisitSamplesForEdit(visitId);
      }

      if (typeof window.updateFeatureButtonIndicators === 'function') {
          window.updateFeatureButtonIndicators(v);
      }
  });

  var latInput = document.getElementById('visitLat');
  var lngInput = document.getElementById('visitLng');
  var btnGps = document.getElementById('btnGpsCheckin');
  var timeWrapper = document.getElementById('locationTimeWrapper');
  var timeText = document.getElementById('visitCheckinTimeText');

  if (v && v.CheckIn_Lat && v.CheckIn_Long) {
    if (latInput) latInput.value = v.CheckIn_Lat;
    if (lngInput) lngInput.value = v.CheckIn_Long;
    if (timeWrapper) timeWrapper.classList.remove('d-none');
    if (timeText && v.CheckIn_Time) {
      var cTime = new Date(v.CheckIn_Time);
      timeText.innerText = cTime.getHours().toString().padStart(2, '0') + ':' + cTime.getMinutes().toString().padStart(2, '0');
    }
    
    if (typeof window.updateGpsMapUI === 'function') window.updateGpsMapUI(v.CheckIn_Lat, v.CheckIn_Long);

    if (btnGps) {
      btnGps.className = 'btn btn-success w-100 py-3 mb-4 fw-bold fs-6 shadow-sm d-flex align-items-center justify-content-center gap-2';
      btnGps.style.removeProperty('border-radius');
      var appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
      btnGps.innerHTML = '<i class="fa-solid fa-check fs-5"></i> <span>' + (appLang === 'en' ? 'Checked-in' : 'เช็คอินแล้ว') + '</span>';
    }
  } else {
    if (latInput) latInput.value = '';
    if (lngInput) lngInput.value = '';
    if (timeWrapper) timeWrapper.classList.add('d-none');
    
    if (typeof window.updateGpsMapUI === 'function') window.updateGpsMapUI(null, null);

    if (btnGps) {
      btnGps.className = 'btn btn-premium-primary w-100 py-3 mb-4 fw-bold fs-6 shadow-sm d-flex align-items-center justify-content-center gap-2';
      btnGps.style.removeProperty('border-radius');
      var appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
      btnGps.innerHTML = '<i class="fa-solid fa-crosshairs fs-5"></i> <span>' + (appLang === 'en' ? 'Get Current Location' : 'ดึงพิกัดปัจจุบัน') + '</span>';
    }
  }

  window.currentAttachments = [];
  window.newlyUploadedFiles = [];
  window.pendingDeleteFiles = [];
  window.pendingDetailingLogs = []; 

  if (v && v.Attachments) {
    try {
      var rawArr = typeof v.Attachments === 'string' ? JSON.parse(v.Attachments) : v.Attachments;
      if (Array.isArray(rawArr)) {
        window.currentAttachments = rawArr.map(function(item) {
          var fileUrl = typeof item === 'string' ? item : (item.url || '');
          var cleanUrl = fileUrl.split('?')[0];
          var fName = (typeof item === 'object' && item.fileName) ? item.fileName : decodeURIComponent(cleanUrl.substring(cleanUrl.lastIndexOf('/') + 1));
          return { name: (typeof item === 'object' && item.name) ? item.name : fName, url: fileUrl, fileName: fName };
        });
      }
    } catch (e) { window.currentAttachments = []; }
  }
  if (typeof window.renderAttachmentPreviews === 'function') window.renderAttachmentPreviews();

  if (v && v.Doctor_Signature) {
    window.savedSignatureData = v.Doctor_Signature;
  } else {
    window.savedSignatureData = null;
  }
  if (typeof window.updateSignaturePreviewUI === 'function') window.updateSignaturePreviewUI();

  var isPendingUnlock = window.globalPendingUnlockVisits ? window.globalPendingUnlockVisits.indexOf(visitId) !== -1 : false;
  var btn = document.getElementById('saveVisitBtn');
  var currentAppLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';

  if (isPendingUnlock) {
    if (typeof window.toggleVisitFormEditable === 'function') window.toggleVisitFormEditable(false);
    if (btn) {
      btn.disabled = true;
      btn.className = 'btn btn-sm btn-premium-locked px-4 py-2 rounded-3 d-inline-flex align-items-center justify-content-center';
      btn.innerHTML = '<i class="fa-solid fa-clock me-2"></i><span>' + (currentAppLang === 'en' ? 'Pending Unlock' : 'รอแอดมินปลดล็อก') + '</span>';
      btn.dataset.mode = 'disabled';
      btn.dataset.stateKey = 'pending_unlock';
    }
  } else if (v && v.Status === 'Submitted') {
    if (typeof window.toggleVisitFormEditable === 'function') window.toggleVisitFormEditable(false);
    if (btn) {
      if (canEdit) {
        btn.disabled = false;
        btn.className = 'btn btn-sm btn-premium-warning px-4 py-2 rounded-3 d-inline-flex align-items-center justify-content-center';
        btn.innerHTML = '<i class="fa-solid fa-unlock-keyhole me-2"></i><span>' + (currentAppLang === 'en' ? 'Request Unlock' : 'ขอปลดล็อกแก้ไข') + '</span>';
        btn.dataset.mode = 'request_unlock';
        btn.dataset.stateKey = 'request_unlock';
      } else {
        btn.disabled = true;
        btn.className = 'btn btn-sm btn-premium-locked px-4 py-2 rounded-3 d-inline-flex align-items-center justify-content-center';
        btn.innerHTML = '<i class="fa-solid fa-lock me-2"></i><span>' + (currentAppLang === 'en' ? 'Read-Only' : 'ดูได้อย่างเดียว') + '</span>';
        btn.dataset.mode = 'disabled';
        btn.dataset.stateKey = 'read_only';
      }
    }
  } else {
    if (canEdit) {
      if (typeof window.toggleVisitFormEditable === 'function') window.toggleVisitFormEditable(true);
      if (btn) {
        btn.disabled = false;
        btn.className = 'btn btn-sm btn-premium-primary px-4 py-2 rounded-3 shadow-sm d-inline-flex align-items-center justify-content-center';
        btn.innerHTML = '<i class="fa-solid fa-floppy-disk me-2"></i><span data-i18n="btn_save">' + (currentAppLang === 'en' ? 'Save' : 'บันทึก') + '</span>';
        btn.dataset.mode = 'save';
        btn.dataset.stateKey = 'save';
      }
    } else {
      if (typeof window.toggleVisitFormEditable === 'function') window.toggleVisitFormEditable(false);
      if (btn) {
        btn.disabled = true;
        btn.className = 'btn btn-sm btn-premium-locked px-4 py-2 rounded-3 d-inline-flex align-items-center justify-content-center';
        btn.innerHTML = '<i class="fa-solid fa-lock me-2"></i><span>' + (currentAppLang === 'en' ? 'Read-Only' : 'ดูได้อย่างเดียว') + '</span>';
        btn.dataset.mode = 'disabled';
        btn.dataset.stateKey = 'read_only';
      }
    }
  }
  if (typeof window.syncVisitStatusStyle === 'function') window.syncVisitStatusStyle();

  var isReadOnly = true;
  if (!isPendingUnlock && v && v.Status !== 'Submitted' && canEdit) {
    isReadOnly = false;
  }
  if (typeof window.setFormComponentsReadOnly === 'function') {
    window.setFormComponentsReadOnly(isReadOnly);
  }
  if (typeof window.polishVisitFormUI === 'function') {
    window.polishVisitFormUI();
  }
};

window.openAddVisitView = async function(presetDate) {
  if (typeof window.switchVisitView === 'function') window.switchVisitView('visitFormView');
  window.applyVisitFeaturesUI();
  if (!window.VisitManagerCache || !window.VisitManagerCache.dropdownsLoaded || !window.tomSelectDocInstance) {
    if (typeof window.loadDropdowns === 'function') {
      await window.loadDropdowns(false);
    }
  }
  var fields = ['visitDocId', 'visitProductId', 'visitDate', 'visitPurpose'];
  fields.forEach(function(id) { var el = document.getElementById(id); if (el) el.classList.remove('is-invalid'); });

  document.getElementById('visitForm').reset();
  document.getElementById('visitId').value = ''; 

  var appLangTitle = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'en';
  var titleTextAdd = (typeof window.t === 'function') ? window.t('title_add_visit') : (appLangTitle === 'th' ? 'บันทึกเยี่ยมใหม่' : 'Add Visit');
  document.getElementById('formVisitTitle').innerHTML = '<i class="fa-solid fa-file-circle-plus text-primary me-2"></i><span data-i18n="title_add_visit">' + titleTextAdd + '</span>';
  
  var _nowVLocal = new Date();
  var _todayVLocal = _nowVLocal.getFullYear() + '-' + String(_nowVLocal.getMonth() + 1).padStart(2, '0') + '-' + String(_nowVLocal.getDate()).padStart(2, '0');
  var initialDate = presetDate || _todayVLocal;
  document.getElementById('visitDate').value = initialDate;
  if (window.fpFormDateInstance) {
      window.fpFormDateInstance.setDate(initialDate, false);
  }

  document.getElementById('visitStatus').value = 'Pending';
  if (typeof window.syncVisitStatusStyle === 'function') window.syncVisitStatusStyle();
  document.getElementById('visitInsight').value = ''; 
  
  document.getElementById('visitIsCoaching').checked = false; 
  var coachWrapper = document.getElementById('visitCoachWrapper');
  var coachSelect = document.getElementById('visitCoachRepId');
  if (coachWrapper) coachWrapper.classList.add('d-none');
  if (coachSelect) coachSelect.value = '';

  var sampleContainer = document.getElementById('sampleItemsContainer');
  if (sampleContainer) {
      var appLangSm = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
      sampleContainer.innerHTML = '<div class="text-muted small text-center italic" id="noSampleText">' + (appLangSm === 'en' ? 'No samples issued (Click "Add Item")' : 'ไม่มีการจ่ายสินค้าตัวอย่าง (กดปุ่ม "เพิ่มรายการ")') + '</div>';
  }

  if (typeof window.setFormComponentsReadOnly === 'function') window.setFormComponentsReadOnly(false);
  
  window.savedSignatureData = null;
  window.currentAttachments = [];
  window.newlyUploadedFiles = [];
  window.pendingDeleteFiles = [];
  window.pendingDetailingLogs = []; 
 
  if (typeof window.renderAttachmentPreviews === 'function') window.renderAttachmentPreviews();
  if (typeof window.updateSignaturePreviewUI === 'function') window.updateSignaturePreviewUI();

  if (document.getElementById('visitLat')) document.getElementById('visitLat').value = '';
  if (document.getElementById('visitLng')) document.getElementById('visitLng').value = '';
  if (document.getElementById('locationTimeWrapper')) document.getElementById('locationTimeWrapper').classList.add('d-none');
  if (typeof window.updateGpsMapUI === 'function') window.updateGpsMapUI(null, null);
  
  var btnGps = document.getElementById('btnGpsCheckin');
  if (btnGps) {
    btnGps.disabled = false;
    btnGps.className = 'btn btn-premium-primary w-100 py-3 mb-4 fw-bold fs-6 shadow-sm d-flex align-items-center justify-content-center gap-2';
    btnGps.style.removeProperty('border-radius');
    var appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
    btnGps.innerHTML = '<i class="fa-solid fa-crosshairs fs-5"></i> <span>' + (appLang === 'en' ? 'Get Current Location' : 'ดึงพิกัดปัจจุบัน') + '</span>';
  }

  if (typeof window.initUserInfo === 'function') window.initUserInfo(); 

  if (window.tomSelectDocInstance) { window.tomSelectDocInstance.clear(); window.tomSelectDocInstance.enable(); }
  if (window.tomSelectPurposeInstance) { window.tomSelectPurposeInstance.clear(); window.tomSelectPurposeInstance.enable(); }
  if (window.tomSelectProdInstance) { window.tomSelectProdInstance.clear(); window.tomSelectProdInstance.enable(); }

  if (typeof window.toggleVisitFormEditable === 'function') window.toggleVisitFormEditable(true);

  if (typeof window.updateFeatureButtonIndicators === 'function') window.updateFeatureButtonIndicators(null);

  if (typeof window.renderFormProductDropdown === 'function') {
      await window.renderFormProductDropdown();
  }

  var returnToDocId = sessionStorage.getItem('returnToDocId');
  if (returnToDocId && window.tomSelectDocInstance) {
      var lowerRetId = String(returnToDocId).trim().toLowerCase();
      var docObjForSelectAdd = (window._docIndex && (window._docIndex[lowerRetId] || window._docIndex[returnToDocId]))
          ? (window._docIndex[lowerRetId] || window._docIndex[returnToDocId])
          : null;
      if (!docObjForSelectAdd) {
          try {
              var snapStr = sessionStorage.getItem('returnToDocSnapshot');
              if (snapStr) {
                  var snapParsed = JSON.parse(snapStr);
                  if (snapParsed && String(snapParsed.Doc_ID || '').trim().toLowerCase() === lowerRetId) {
                      docObjForSelectAdd = snapParsed;
                      window._docIndex = window._docIndex || {};
                      window._docIndex[returnToDocId] = snapParsed;
                      window._docIndex[lowerRetId] = snapParsed;
                  }
              }
          } catch (eSnapAdd) {}
      }
      if (!docObjForSelectAdd && Array.isArray(window.globalDoctors)) {
          docObjForSelectAdd = window.globalDoctors.find(function(x) {
              return String(x.Doc_ID || x.id || '').trim().toLowerCase() === lowerRetId;
          }) || null;
      }

      // Format bilingual label matching Doctor Dropdown ('Name EN (Name TH)' or language-matched)
      var fallbackDocNameAdd = '';
      if (docObjForSelectAdd) {
          fallbackDocNameAdd = (typeof window.getDoctorNameByLang === 'function')
              ? window.getDoctorNameByLang(docObjForSelectAdd, '')
              : (docObjForSelectAdd.Doc_Name || docObjForSelectAdd.Doc_Name_TH || '');
      }

      if (fallbackDocNameAdd && fallbackDocNameAdd !== '-') {
          if (typeof window.setTomSelectValue === 'function') {
              window.setTomSelectValue(window.tomSelectDocInstance, returnToDocId, fallbackDocNameAdd);
          } else {
              window.tomSelectDocInstance.setValue(returnToDocId, true);
          }
      } else {
          // Never display a raw UUID while fetching doctor name!
          var loadingLbl = (appLangTitle === 'th') ? 'กำลังโหลดชื่อแพทย์...' : 'Loading doctor...';
          window.setTomSelectValue(window.tomSelectDocInstance, returnToDocId, loadingLbl);
      }
      window.tomSelectDocInstance.disable();

      if (typeof window.fetchLastVisitHistory === 'function') {
          window.fetchLastVisitHistory(returnToDocId);
      }

      if (!docObjForSelectAdd && window.supabaseClient) {
          window.supabaseClient.from('Doctors')
            .select('Doc_ID, Doc_Name, Doc_Name_TH, Hospital_ID, Hospitals(Hospital_ID, Hospital, Known_As)')
            .eq('Doc_ID', returnToDocId).maybeSingle()
            .then(function(r) {
                if (r && r.data && window.tomSelectDocInstance) {
                    window._docIndex = window._docIndex || {};
                    window._docIndex[String(returnToDocId)] = r.data;
                    window._docIndex[lowerRetId] = r.data;
                    var niceName = (typeof window.getDoctorNameByLang === 'function') ? window.getDoctorNameByLang(r.data, returnToDocId) : (r.data.Doc_Name || returnToDocId);
                    window.tomSelectDocInstance.updateOption(returnToDocId, { value: returnToDocId, text: niceName });
                    window.tomSelectDocInstance.refreshItems();
                }
            }).catch(function() {});
      }
  }

  // Only restore generic 'NEW' draft when NOT opening '+ Visit' for a specific locked doctor
  if (!returnToDocId && typeof window.restoreFormDraft === 'function') {
      window.restoreFormDraft('NEW');
  }

  var btn = document.getElementById('saveVisitBtn');
  if (btn) {
      btn.dataset.mode = 'save'; btn.dataset.stateKey = 'save'; btn.className = 'btn btn-sm btn-premium-primary px-4 py-2 rounded-3 shadow-sm d-inline-flex align-items-center justify-content-center';
      var _addSaveLbl = (typeof window.t === 'function' && window.t('btn_save') !== 'btn_save') ? window.t('btn_save') : ((typeof window.getCurrentAppLang === 'function' && window.getCurrentAppLang() === 'th') ? 'บันทึก' : 'Save');
      btn.innerHTML = '<i class="fa-solid fa-floppy-disk me-2"></i><span data-i18n="btn_save">' + _addSaveLbl + '</span>'; btn.disabled = false;
  }

  if (typeof window.switchVisitView === 'function') window.switchVisitView('visitFormView');
  if (typeof window.polishVisitFormUI === 'function') window.polishVisitFormUI();

  window.attachAutosaveListeners();
  if (!returnToDocId) {
      setTimeout(() => { window.checkAndRestoreAutosave(); }, 500);
  }
};

window.handleSaveVisit = async function(e) {
  e.preventDefault();
  var btn = document.getElementById('saveVisitBtn');
  var mode = btn ? btn.dataset.mode : '';

  if (mode === 'disabled') return;
  if (mode === 'request_unlock') { 
    if (typeof window.requestUnlockVisit === 'function') {
      window.requestUnlockVisit(document.getElementById('visitId').value); 
    }
    return; 
  }

  var docVal = window.tomSelectDocInstance ? window.tomSelectDocInstance.getValue() : '';
  var dateInput = document.getElementById('visitDate');
  var purposeVal = window.tomSelectPurposeInstance ? window.tomSelectPurposeInstance.getValue() : '';

  var selectedProducts = [];
  if (window.tomSelectProdInstance) {
      var val = window.tomSelectProdInstance.getValue();
      selectedProducts = Array.isArray(val) ? val : (val ? [val] : []);
  }
  selectedProducts = selectedProducts.filter(function(p) { return p.trim() !== ""; });

  var validateFields = ['visitDocId', 'visitProductId', 'visitDate', 'visitPurpose'];
  validateFields.forEach(function(id) { var el = document.getElementById(id); if (el) el.classList.remove('is-invalid'); });

  var appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  var missingFields = [];
  
  if (!docVal) missingFields.push(appLang === 'en' ? "• Doctor" : "• ชื่อแพทย์");
  if (selectedProducts.length === 0) missingFields.push(appLang === 'en' ? "• Products" : "• ผลิตภัณฑ์");
  if (!dateInput || !dateInput.value) missingFields.push(appLang === 'en' ? "• Date" : "• วันที่");
  if (!purposeVal) missingFields.push(appLang === 'en' ? "• Purpose" : "• วัตถุประสงค์");

  // 🌟 [เพิ่มใหม่] ตรวจสอบ Validation กรณีเปิดสวิตช์ Coaching
  var isCoaching = document.getElementById('visitIsCoaching') ? document.getElementById('visitIsCoaching').checked : false;
  var coachRepId = document.getElementById('visitCoachRepId') ? document.getElementById('visitCoachRepId').value : null;
  
  if (isCoaching && !coachRepId) {
      missingFields.push(appLang === 'en' ? "• Coach / Joint With" : "• ระบุชื่อผู้ร่วมเยี่ยม (Coach)");
  }

  if (missingFields.length > 0) {
    var warnMsg = appLang === 'en' 
        ? "⚠️ Cannot save! Please fill in the following required fields:<br>" 
        : "⚠️ ไม่สามารถบันทึกได้! กรุณากรอกข้อมูลที่จำเป็นต่อไปนี้:<br>";
        
    if (window.showToast) window.showToast(warnMsg + missingFields.join("<br>"), "warning");
    return;
  }

  if (btn) {
    btn.disabled = true; 
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin me-2"></i>Saving...';
  }

  var crmUser = null; try { crmUser = JSON.parse(sessionStorage.getItem('crmUser')); } catch(err) {}
  var whoUpdated = crmUser ? (crmUser.Email || crmUser.email || crmUser.Rep_Name || crmUser.rep_name || "User") : "Unknown";
  var repId = crmUser ? (crmUser.Rep_ID || crmUser.rep_id || crmUser.User_ID || crmUser.id || null) : null;
  var territoryId = crmUser ? (crmUser.Territory_ID || crmUser.territory_id || crmUser.territoryId || null) : null;

  var existingVisitId = document.getElementById('visitId').value;
  var targetVisitId = existingVisitId || (typeof window.generateUUID === 'function' ? window.generateUUID() : Date.now().toString());
    
  var latVal = document.getElementById('visitLat') ? document.getElementById('visitLat').value : null;
  var lngVal = document.getElementById('visitLng') ? document.getElementById('visitLng').value : null;
  var sigData = (typeof window.getSignatureDataUrl === 'function') ? window.getSignatureDataUrl() : null;

  var attachmentsData = null;
  if (window.currentAttachments && window.currentAttachments.length > 0) {
    attachmentsData = JSON.stringify(window.currentAttachments);
  }

  var payload = {
    Visit_ID: targetVisitId, 
    Rep_ID: repId, 
    Territory_ID: territoryId, 
    Doc_ID: docVal,
    Visit_Date: dateInput.value, 
    Start_Time: document.getElementById('visitStartTime').value || null, 
    End_Time: document.getElementById('visitEndTime').value || null,
    Purpose_ID: purposeVal, 
    Details: document.getElementById('visitDetails').value.trim(), 
    Insight: document.getElementById('visitInsight').value.trim(), 
    Next_Action: document.getElementById('visitNextAction').value.trim(), 
    Is_Coaching: isCoaching, // 🌟 [อัปเดต] ใช้ตัวแปรแทน
    Coach_Rep_ID: isCoaching ? coachRepId : null, // 🌟 [เพิ่มใหม่] ส่งค่า Coach เข้า Database
    Status: document.getElementById('visitStatus').value, 
    Whoupdated: whoUpdated, 
    Whenupdated: new Date().toISOString(),
    CheckIn_Lat: latVal ? parseFloat(latVal) : null, 
    CheckIn_Long: lngVal ? parseFloat(lngVal) : null,
    CheckIn_Time: latVal ? new Date().toISOString() : null, 
    Attachments: attachmentsData, 
    Doctor_Signature: sigData
  };

  // 🌟 ดึงข้อมูล Samples ล่าสุดเฉพาะแถวที่มีการเลือกสินค้าจริง
  var samplePayloads = [];
  if (window.globalVisitConfigs && window.globalVisitConfigs.samples && typeof window.getSamplesData === 'function') {
      var validSamples = window.getSamplesData();
      samplePayloads = validSamples.map(function(item) {
          return {
              Visit_ID: targetVisitId,
              Sample_ID: item.sample_id,
              Quantity: item.quantity,
              Whoupdated: whoUpdated,
              Whenupdated: new Date().toISOString()
          };
      });
  }

  var isOfflineMode = !navigator.onLine;

  try {
    if (isOfflineMode) throw new Error("OFFLINE_MODE");

    if (existingVisitId) {
      var updRes = await window.supabaseClient.from('Visit_Logs').update(payload).eq('Visit_ID', existingVisitId);
      if (updRes.error) throw new Error("Update Visit_Logs error: " + updRes.error.message);
      var delRes = await window.supabaseClient.from('Visit_Products').delete().eq('Visit_ID', existingVisitId);
      if (delRes.error) throw new Error("Delete old Visit_Products error: " + delRes.error.message);
    } else {
      var insRes = await window.supabaseClient.from('Visit_Logs').insert([payload]);
      if (insRes.error) throw new Error("Insert Visit_Logs error: " + insRes.error.message);
    }

    if (selectedProducts.length > 0) {
        var vpPayload = selectedProducts.map(function(p) { return { Visit_ID: targetVisitId, Product_ID: p, Whoupdated: whoUpdated }; });
        var vpRes = await window.supabaseClient.from('Visit_Products').insert(vpPayload);
        if (vpRes.error) throw new Error("Insert Visit_Products error: " + vpRes.error.message);
    }

    if (window.globalVisitConfigs && window.globalVisitConfigs.samples) {
        if (existingVisitId) {
            await window.supabaseClient.from('Visit_Samples').delete().eq('Visit_ID', existingVisitId);
        }

        if (samplePayloads.length > 0) {
            var insSmpRes = await window.supabaseClient.from('Visit_Samples').insert(samplePayloads);
            if (insSmpRes.error) throw new Error("Insert Visit_Samples error: " + insSmpRes.error.message);
        }

        var vidClean = String(targetVisitId).trim().toLowerCase();
        window._visitSampleIndex = window._visitSampleIndex || {};
        window._visitSampleIndex[vidClean] = samplePayloads;
    }

    if (window.pendingDetailingLogs && window.pendingDetailingLogs.length > 0) {
      for (var dIdx = 0; dIdx < window.pendingDetailingLogs.length; dIdx++) {
        var itemLog = window.pendingDetailingLogs[dIdx];
        var logPayload = { Visit_ID: targetVisitId, Media_ID: itemLog.Media_ID, Duration_Seconds: itemLog.Duration_Seconds, Whenopend: itemLog.Whenopend, Whoupdated: itemLog.Whoupdated };
        try {
          var logRes = await window.supabaseClient.from('Visit_Detailing_Logs').insert([logPayload]).select('Log_ID');
          if (!logRes.error && logRes.data && logRes.data.length > 0) {
            var createdLogId = logRes.data[0].Log_ID;
            if (itemLog.Pages && itemLog.Pages.length > 0) {
              var pagePayloads = itemLog.Pages.map(function(pLog) { return { Log_ID: createdLogId, Page_Number: pLog.Page_Number, Duration_Seconds: pLog.Duration_Second, Whenopend: pLog.Whenopend, Whoupdated: itemLog.Whoupdated }; });
              await window.supabaseClient.from('Visit_Detailing_Pages').insert(pagePayloads);
            }
          }
        } catch (detErr) { console.error("Error saving detailing log:", detErr); }
      }
    }
    window.pendingDetailingLogs = [];

    if (window.pendingDeleteFiles && window.pendingDeleteFiles.length > 0) {
      var sbClient = null;
      if (typeof supabase !== 'undefined' && supabase && supabase.storage) sbClient = supabase;
      else if (window.supabase && window.supabase.storage) sbClient = window.supabase;
      else if (window.supabaseClient && window.supabaseClient.storage) sbClient = window.supabaseClient;

      if (sbClient && sbClient.storage) {
        try { await sbClient.storage.from('visit-attachments').remove(window.pendingDeleteFiles); } catch (err) {}
      }
    }
    window.newlyUploadedFiles = []; window.pendingDeleteFiles = [];

    window.globalVisits = window.globalVisits || [];
    var existingIndex = window.globalVisits.findIndex(function(x) { return String(x.Visit_ID) === String(targetVisitId); });
    if (existingIndex !== -1) {
      window.globalVisits[existingIndex] = payload;
    } else {
      window.globalVisits.unshift(payload);
    }

    var msgSuccess = appLang === 'en' ? "Data saved successfully." : "บันทึกข้อมูลเรียบร้อยแล้ว";
    if (window.showToast) window.showToast(msgSuccess, "success");

    localStorage.removeItem('crm_visit_autosave');

    if (typeof window.clearFormDraft === 'function') window.clearFormDraft(existingVisitId || 'NEW');

    var returnDocId = sessionStorage.getItem('returnToDocId');
    if (returnDocId) {
      sessionStorage.removeItem('returnToDocId'); sessionStorage.removeItem('returnToDocSnapshot');
      if (typeof window.returnToDoctorProfile === 'function') window.returnToDoctorProfile(returnDocId); 
    } else {
      if (typeof window.switchVisitView === 'function') window.switchVisitView('visitListView');
      if (typeof window.loadVisits === 'function') await window.loadVisits(true); 
    }

  } catch(err) {
    var isNetworkError = err.message === "OFFLINE_MODE" || err.message.indexOf('Failed to fetch') !== -1 || err.message.indexOf('NetworkError') !== -1;

    if (isNetworkError) {
        var offlineData = {
            existingVisitId: existingVisitId, 
            targetVisitId: targetVisitId, 
            payload: payload,
            selectedProducts: selectedProducts, 
            samplePayloads: samplePayloads,
            pendingDetailingLogs: window.pendingDetailingLogs || [],
            timestamp: Date.now()
        };

        var queue = JSON.parse(localStorage.getItem('crmOfflineQueue') || '[]');
        queue.push(offlineData);
        localStorage.setItem('crmOfflineQueue', JSON.stringify(queue));

        window.pendingDetailingLogs = []; window.newlyUploadedFiles = []; window.pendingDeleteFiles = [];
        
        if (typeof window.clearFormDraft === 'function') window.clearFormDraft(existingVisitId || 'NEW');

        var msgOfflineSave = appLang === 'en' 
            ? "📶 No Internet Connection: Data saved locally and will auto-sync when online."
            : "📶 ไม่มีสัญญาณอินเทอร์เน็ต: ข้อมูลถูกบันทึกไว้ในเครื่องแล้ว และจะอัปเดตอัตโนมัติเมื่อออนไลน์";
        if (window.showToast) window.showToast(msgOfflineSave, "warning");

        localStorage.removeItem('crm_visit_autosave');
        
        if (typeof window.switchVisitView === 'function') window.switchVisitView('visitListView');
    } else {
        var msgError = appLang === 'en' ? "Failed to save data. Reason: " : "บันทึกข้อมูลไม่สำเร็จ: ";
        if (window.showToast) window.showToast(msgError + err.message, "error");
    }
  } finally {
    if (btn) {
      var saveText = (typeof window.getCurrentAppLang === 'function' && window.getCurrentAppLang() === 'th') ? 'บันทึก' : 'Save';
      btn.disabled = false; 
      btn.innerHTML = '<i class="fa-solid fa-floppy-disk me-2"></i><span data-i18n="btn_save">' + saveText + '</span>';
      if (typeof window.syncVisitFooterCancelBtn === 'function') window.syncVisitFooterCancelBtn();
    }
  }
};

window.requestUnlockVisit = async function(visitId) {
  var btn = document.getElementById('saveVisitBtn');
  btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin me-2"></i>Submitting request...';

  var crmUser = null; try { crmUser = JSON.parse(sessionStorage.getItem('crmUser')); } catch(err) {}
  var whoUpdated = crmUser ? (crmUser.Email || crmUser.Rep_Name || "User") : "Unknown";

  var payload = { Action: 'Unlock Visit', Ref_ID: visitId, Requested_Data: JSON.stringify({ Status: 'Pending' }), Status: 'Pending', Whoupdated: whoUpdated };
  var appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';

  try {
    var res = await window.supabaseClient.from('DCR').insert([payload]);
    if (res.error) throw res.error;
    
    var msgReqSuccess = appLang === 'en' 
        ? "✅ Unlock request submitted successfully. Waiting for Admin approval." 
        : "✅ ส่งคำขอปลดล็อกเรียบร้อยแล้ว รอผู้ดูแลระบบอนุมัติ";
    if (window.showToast) window.showToast(msgReqSuccess, "success");
    
    var returnDocId = sessionStorage.getItem('returnToDocId');
    if (returnDocId) {
      sessionStorage.removeItem('returnToDocId'); sessionStorage.removeItem('returnToDocSnapshot');
      if (typeof window.returnToDoctorProfile === 'function') window.returnToDoctorProfile(returnDocId); 
    } else {
      if (typeof window.switchVisitView === 'function') window.switchVisitView('visitListView');
      if (typeof window.loadVisits === 'function') await window.loadVisits(true); 
    }
  } catch(err) {
    var msgErr = appLang === 'en' ? "❌ Error: " : "❌ เกิดข้อผิดพลาด: ";
    if (window.showToast) window.showToast(msgErr + err.message, "error");
    btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-unlock-keyhole me-2"></i><span>' + (appLang === 'en' ? 'Request Unlock' : 'ขอปลดล็อกแก้ไข') + '</span>';
  }
};

  window.cancelVisitForm = function() {
  // 🌟 1. เช็คสถานะฟอร์มก่อน ว่าเป็น Read-Only (Submitted) หรือไม่
  const statusEl = document.getElementById('visitStatus');
  const currentStatus = statusEl ? statusEl.value : '';
  const isReadOnly = (currentStatus === 'Submitted');

  const appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  const isEN = appLang === 'en';

  // 🌟 รวบรวมโค้ดปิดหน้าต่างและเคลียร์ขยะไว้ในฟังก์ชันนี้ เพื่อเรียกใช้ทีหลัง
  const proceedToCancel = async function() {
    localStorage.removeItem('crm_visit_autosave');
    if (typeof window.clearFormDraft === 'function') {
      var vInput = document.getElementById('visitId');
      var draftKey = (vInput && vInput.value) ? vInput.value : 'NEW';
      window.clearFormDraft(draftKey);
    }

    if (window.newlyUploadedFiles && window.newlyUploadedFiles.length > 0) {
      var sbClient = null;
      if (typeof supabase !== 'undefined' && supabase && supabase.storage) sbClient = supabase;
      else if (window.supabase && window.supabase.storage) sbClient = window.supabase;
      else if (window.supabaseClient && window.supabaseClient.storage) sbClient = window.supabaseClient;

      if (sbClient && sbClient.storage) {
        try {
          await sbClient.storage.from('visit-attachments').remove(window.newlyUploadedFiles);
        } catch(err) {}
      }
    }

    window.currentAttachments = []; 
    window.newlyUploadedFiles = []; 
    window.pendingDeleteFiles = []; 
    window.pendingDetailingLogs = [];
    
    window.isVisitFormChanged = false;

    var returnDocId = sessionStorage.getItem('returnToDocId');
    if (returnDocId) {
      sessionStorage.removeItem('returnToDocId'); sessionStorage.removeItem('returnToDocSnapshot');
      if (typeof window.returnToDoctorProfile === 'function') window.returnToDoctorProfile(returnDocId); 
    } else {
      if (typeof window.switchVisitView === 'function') window.switchVisitView('visitListView');
    }
  };

  // 🌟 2. ดักแจ้งเตือน 2 ภาษาด้วย Premium Popup
  if (window.isVisitFormChanged && !isReadOnly) {
    const confirmMsg = isEN 
      ? "You have unsaved changes in the Visit Form. Are you sure you want to leave?" 
      : "คุณมีการเปลี่ยนแปลงที่ยังไม่ได้บันทึก ต้องการออกหรือไม่?";
      
    // เรียก customConfirm แล้วส่ง proceedToCancel ไปรันเมื่อกดยืนยัน
    window.customConfirm(
        confirmMsg, 
        proceedToCancel, 
        isEN ? "Unsaved Changes" : "ยังไม่ได้บันทึกข้อมูล", 
        isEN ? "Leave" : "ออก", 
        isEN ? "Stay" : "อยู่ต่อ"
    );
  } else {
    // ถ้าไม่มีการแก้ไข หรือเป็นโหมด Read-Only ให้ออกได้เลย
    proceedToCancel();
  }
};

window.returnToDoctorProfile = function(docId) {
  if (typeof window.loadComponent === 'function') window.loadComponent('doctor');
  var attempts = 0;
  var checkReady = setInterval(function() {
    attempts++;
    if (typeof window.openViewDoctorProfile === 'function' && window.globalDoctors && window.globalDoctors.length > 0) {
      clearInterval(checkReady); 
      window.openViewDoctorProfile(docId, '#tab-doc-history'); 
    } else if (attempts > 50) { clearInterval(checkReady); }
  }, 100);
};

// ==========================================
// 🎤 11. VOICE DICTATION & SEARCH
// ==========================================
window.toggleDocDictation = function() {
  if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) { 
    var appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
    var msgNoMic = appLang === 'en' ? "Sorry, your browser does not support voice dictation." : "ขออภัยครับ เบราว์เซอร์ของคุณไม่รองรับระบบสั่งงานด้วยเสียง";
    if (window.showToast) return window.showToast(msgNoMic, "error");
    return;
  }
  var btn = document.getElementById('btnMicDoc'); var icon = document.getElementById('micDocIcon');
  if (window.docRecognition) { window.docRecognition.stop(); window.docRecognition = null; if (btn && icon) { btn.classList.remove('mic-active'); icon.classList.remove('fa-fade'); } return; }

  var SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  window.docRecognition = new SpeechRecognition(); window.docRecognition.lang = 'th-TH'; window.docRecognition.continuous = false;
  if (btn && icon) { btn.classList.add('mic-active'); icon.classList.add('fa-fade'); }

  window.docRecognition.onresult = function(event) {
    var spokenText = event.results[0][0].transcript.trim().toLowerCase();
    if (window.tomSelectDocInstance) {
      if (window._rpcScopeReady && window.supabaseClient) {
          var scDict = (typeof window.getCrmRoleScope === 'function') ? window.getCrmRoleScope() : { roleMode: (window.myIsGlobalViewer ? 'GLOBAL' : 'SALES') };
          window.supabaseClient.rpc('rpc_search_doctors', {
              p_role_mode: scDict.roleMode, p_rep_id: scDict.repId || null, p_bu_id: scDict.buId || null,
              p_team_id: scDict.teamId || null, p_territory_id: scDict.territoryId || null,
              p_product_ids: scDict.productIds || null, p_query: spokenText, p_limit: 10
          }).then(function(res) {
              if (!res.error && Array.isArray(res.data) && res.data.length > 0) {
                  var d0 = res.data[0];
                  var txt0 = (d0.Doc_Name || '') + (d0.Doc_Name_TH && d0.Doc_Name_TH.indexOf('???') === -1 ? ' (' + d0.Doc_Name_TH + ')' : '');
                  if (typeof window.setTomSelectValue === 'function') window.setTomSelectValue(window.tomSelectDocInstance, d0.Doc_ID, txt0);
                  else window.tomSelectDocInstance.setValue(d0.Doc_ID);
                  window.tomSelectDocInstance.setTextboxValue(''); window.tomSelectDocInstance.blur();
              } else {
                  window.tomSelectDocInstance.focus(); window.tomSelectDocInstance.setTextboxValue(spokenText);
              }
          }).catch(function() {});
      } else {
          window.tomSelectDocInstance.focus(); window.tomSelectDocInstance.setTextboxValue(spokenText);
          var options = window.tomSelectDocInstance.options; var matchedId = null;
          for (var id in options) { var text = (options[id].text || '').toLowerCase(); if (text.indexOf(spokenText) !== -1) { matchedId = id; break; } }
          if (matchedId) { window.tomSelectDocInstance.setValue(matchedId); window.tomSelectDocInstance.setTextboxValue(''); window.tomSelectDocInstance.blur(); }
      }
    }
    if (typeof window.stopDocDictation === 'function') window.stopDocDictation();
  };
  window.docRecognition.onerror = window.stopDocDictation; window.docRecognition.onend = window.stopDocDictation; window.docRecognition.start();
};

window.stopDocDictation = function() {
  if (window.docRecognition) { window.docRecognition.stop(); window.docRecognition = null; }
  var btn = document.getElementById('btnMicDoc'); var icon = document.getElementById('micDocIcon');
  if (btn && icon) { btn.classList.remove('mic-active'); icon.classList.remove('fa-fade'); }
};

window.toggleTextDictation = function(targetInputId, btnId) {
  if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
    var appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
    var msgNoMic = appLang === 'en' ? "Sorry, your browser does not support voice dictation." : "ขออภัยครับ เบราว์เซอร์ของคุณไม่รองรับระบบสั่งงานด้วยเสียง";
    if (window.showToast) return window.showToast(msgNoMic, "error");
    return;
  }
  var btn = document.getElementById(btnId);

  if (window.textRecognition && window.currentDictTargetId === targetInputId) { if (typeof window.stopTextDictation === 'function') window.stopTextDictation(); return; }
  if (window.textRecognition && typeof window.stopTextDictation === 'function') window.stopTextDictation();

  var SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  window.textRecognition = new SpeechRecognition(); window.textRecognition.lang = 'th-TH'; window.textRecognition.continuous = true; window.textRecognition.interimResults = false;
  window.currentDictTargetId = targetInputId; window.currentDictBtnId = btnId;
  if (btn) btn.classList.add('mic-active');

  window.textRecognition.onresult = function(event) {
    var spokenText = event.results[event.results.length - 1][0].transcript.trim();
    var inputEl = document.getElementById(targetInputId);
    if (inputEl && spokenText) {
      var currentVal = inputEl.value; inputEl.value = currentVal ? (currentVal + ' ' + spokenText) : spokenText;
      if (typeof window.saveFormDraft === 'function') window.saveFormDraft(); 
    }
  };
  window.textRecognition.onerror = window.stopTextDictation; window.textRecognition.onend = window.stopTextDictation; window.textRecognition.start();
};

window.stopTextDictation = function() {
  if (window.textRecognition) { window.textRecognition.stop(); window.textRecognition = null; }
  if (window.currentDictBtnId) { var btn = document.getElementById(window.currentDictBtnId); if (btn) btn.classList.remove('mic-active'); }
  window.currentDictTargetId = null; window.currentDictBtnId = null;
};

window.toggleSpeechSearch = function(inputId, btnId, iconId) {
  if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) { 
    var appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
    var msgNoMic = appLang === 'en' ? "Sorry, your browser does not support voice dictation." : "ขออภัยครับ เบราว์เซอร์ของคุณไม่รองรับระบบสั่งงานด้วยเสียง";
    if (window.showToast) return window.showToast(msgNoMic, "error");
    return;
  }
  if (window.searchRecognition && window.currentSearchInputId === inputId) { if (typeof window.stopSearchDictation === 'function') window.stopSearchDictation(); return; }
  if (window.searchRecognition && typeof window.stopSearchDictation === 'function') window.stopSearchDictation();

  var SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  window.searchRecognition = new SpeechRecognition(); window.searchRecognition.lang = 'th-TH'; window.searchRecognition.continuous = false; window.searchRecognition.interimResults = false;
  window.currentSearchInputId = inputId; window.currentSearchBtnId = btnId; window.currentSearchIconId = iconId;

  var btn = document.getElementById(btnId); var icon = document.getElementById(iconId);
  if (btn && icon) { btn.classList.add('mic-active'); icon.classList.add('fa-fade'); }

  window.searchRecognition.onresult = function(event) {
    var spokenText = event.results[0][0].transcript.trim();
    var inputEl = document.getElementById(inputId);
    if (inputEl && spokenText) { inputEl.value = spokenText; if (typeof window.debouncedFilterVisits === 'function') window.debouncedFilterVisits(); }
    if (typeof window.stopSearchDictation === 'function') window.stopSearchDictation();
  };
  window.searchRecognition.onerror = window.stopSearchDictation; window.searchRecognition.onend = window.stopSearchDictation; window.searchRecognition.start();
};

window.stopSearchDictation = function() {
  if (window.searchRecognition) { window.searchRecognition.stop(); window.searchRecognition = null; }
  if (window.currentSearchBtnId && window.currentSearchIconId) {
    var btn = document.getElementById(window.currentSearchBtnId); var icon = document.getElementById(window.currentSearchIconId);
    if (btn && icon) { btn.classList.remove('mic-active'); icon.classList.remove('fa-fade'); }
  }
  window.currentSearchInputId = null; window.currentSearchBtnId = null; window.currentSearchIconId = null;
};

// ==========================================
// 📍 12. GPS LOCATION FUNCTIONS
// ==========================================
window.getLocationCheckin = function() {
  var btn = document.getElementById('btnGpsCheckin');
  var latInput = document.getElementById('visitLat');
  var lngInput = document.getElementById('visitLng');
  var timeWrapper = document.getElementById('locationTimeWrapper');
  var timeText = document.getElementById('visitCheckinTimeText');
  var appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';

  if (!navigator.geolocation) {
    var msgNoGPS = appLang === 'en' ? "Your browser does not support GPS." : "เบราว์เซอร์ของคุณไม่รองรับ GPS";
    if(window.showToast) window.showToast(msgNoGPS, "error");
    return;
  }

  // 🌟 ปรับ UI ตอนกำลังโหลดพิกัด
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin fs-5"></i> <span>' + (appLang === 'en' ? 'Locating...' : 'กำลังดึงพิกัด...') + '</span>';

  navigator.geolocation.getCurrentPosition(
    function(position) {
      var lat = position.coords.latitude.toFixed(6);
      var lng = position.coords.longitude.toFixed(6);
      var now = new Date();
      var timeString = now.getHours().toString().padStart(2, '0') + ':' + now.getMinutes().toString().padStart(2, '0');

      if(latInput) latInput.value = lat;
      if(lngInput) lngInput.value = lng;
      if(timeWrapper) timeWrapper.classList.remove('d-none');
      if(timeText) timeText.innerText = timeString;

      // 🌟 สั่งวาดแผนที่ทันทีที่ได้พิกัด (เพิ่มเข้ามาตรงนี้ครับ!)
      if(typeof window.updateGpsMapUI === 'function') window.updateGpsMapUI(lat, lng);

      // 🌟 อัปเกรดคลาส CSS เป็นปุ่มสีเขียวขนาดใหญ่ (Hero Button) เมื่อสำเร็จ
      btn.className = 'btn btn-success w-100 py-3 mb-4 fw-bold fs-6 shadow-sm d-flex align-items-center justify-content-center gap-2';
      btn.style.removeProperty('border-radius');
      var currentLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
      btn.innerHTML = '<i class="fa-solid fa-check fs-5"></i> <span>' + (currentLang === 'en' ? 'Checked-in' : 'เช็คอินแล้ว') + '</span>';

      if (typeof window.saveFormDraft === 'function') window.saveFormDraft();
      
      if (typeof window.updateFeatureButtonIndicators === 'function') {
          window.updateFeatureButtonIndicators({ lat: lat, lng: lng, checkinTime: timeString });
      }

      var msgSuccess = appLang === 'en' ? "Location retrieved successfully!" : "ดึงพิกัดตำแหน่งสำเร็จ!";
      if(window.showToast) window.showToast(msgSuccess, "success");
    },
    function(error) {
      btn.disabled = false;
      // 🌟 คืนค่าปุ่มกลับเป็นหน้าตาพรีเมียมสีน้ำเงินเหมือนเดิม กรณีเกิด Error (ผู้ใช้ไม่อนุญาต/ไม่มีสัญญาณ)
      btn.className = 'btn btn-premium-primary w-100 py-3 mb-4 fw-bold fs-6 shadow-sm d-flex align-items-center justify-content-center gap-2';
      btn.style.removeProperty('border-radius');
      btn.innerHTML = '<i class="fa-solid fa-crosshairs fs-5"></i> <span>' + (appLang === 'en' ? 'Get Current Location' : 'ดึงพิกัดปัจจุบัน') + '</span>';
      
      var errorMsg = appLang === 'en' ? "Cannot retrieve location." : "ไม่สามารถดึงพิกัดได้";
      if (error.code === 1) {
          errorMsg = appLang === 'en' ? "Please allow the browser to access your location." : "กรุณากดอนุญาต (Allow) ให้เบราว์เซอร์เข้าถึงตำแหน่ง (Location) ของคุณ";
      }
      if(window.showToast) window.showToast(errorMsg, "warning");
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
  );
};


// 🎯 ฟังก์ชันเปิดหน้าต่าง GPS แบบดูพิกัดอย่างเดียว (เรียกจากตาราง)
window.openViewOnlyGpsModal = function(lat, lng, checkinTime) {
    var modalEl = document.getElementById('gpsDrawerModal');
    if (!modalEl) return;

    // 1. ใส่ค่าพิกัด
    var latInput = document.getElementById('visitLat');
    var lngInput = document.getElementById('visitLng');
    if (latInput) latInput.value = lat || '';
    if (lngInput) lngInput.value = lng || '';

    // 2. จัดการเวลาเช็คอิน
    var timeWrapper = document.getElementById('locationTimeWrapper');
    var timeText = document.getElementById('visitCheckinTimeText');
    if (checkinTime && timeWrapper && timeText) {
        var cTime = new Date(checkinTime);
        timeText.innerText = cTime.getHours().toString().padStart(2, '0') + ':' + cTime.getMinutes().toString().padStart(2, '0');
        timeWrapper.classList.remove('d-none');
    } else if (timeWrapper) {
        timeWrapper.classList.add('d-none');
    }

    // 3. สั่งวาดแผนที่
    if (typeof window.updateGpsMapUI === 'function') {
        window.updateGpsMapUI(lat, lng);
    }

    // 4. เปลี่ยนปุ่มกดหลักให้กลายเป็นปุ่มแสดงสถานะ (เพราะเราแค่เข้ามาดู)
    var btnGps = document.getElementById('btnGpsCheckin');
    if (btnGps) {
        btnGps.className = 'btn btn-success w-100 py-3 mb-3 fw-bold fs-6 shadow-sm d-flex align-items-center justify-content-center gap-2 pe-none'; // ใส่ pe-none ให้กดไม่ได้
        btnGps.style.removeProperty('border-radius');
        var appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
        btnGps.innerHTML = '<i class="fa-solid fa-location-dot fs-5"></i> <span>' + (appLang === 'en' ? 'Checked-in Location' : 'พิกัดที่บันทึกไว้') + '</span>';
    }

    // 5. เปิด Modal
    if(typeof bootstrap !== 'undefined') {
        var myModal = new bootstrap.Modal(modalEl);
        myModal.show();
    }
};

window.calculateDistanceKm = function(lat1, lon1, lat2, lon2) {
  if (!lat1 || !lon1 || !lat2 || !lon2) return null;
  var R = 6371;
  var dLat = (lat2 - lat1) * Math.PI / 180;
  var dLon = (lon2 - lon1) * Math.PI / 180;
  var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  var c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

// ==========================================
// 📸 13. PHOTO ATTACHMENT HANDLING
// ==========================================
window.handleFileUpload = async function(event) {
  var files = event.target.files;
  if (!files || files.length === 0) return;

  var appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
  
  var sbClient = null;
  if (typeof supabase !== 'undefined' && supabase && supabase.storage) sbClient = supabase;
  else if (window.supabase && window.supabase.storage) sbClient = window.supabase;
  else if (window.supabaseClient && window.supabaseClient.storage) sbClient = window.supabaseClient;

  if (!sbClient) { 
      var msgNoDB = appLang === 'en' ? "Supabase Storage connection not found." : "ไม่พบการเชื่อมต่อ Supabase Storage";
      if (window.showToast) window.showToast(msgNoDB, "error"); 
      return; 
  }

  if (!navigator.onLine) {
      var msgOfflineFile = appLang === 'en' 
          ? "📶 Offline Mode: Cannot upload images/PDFs right now (but you can still sign and save other data)."
          : "📶 โหมดออฟไลน์: ไม่สามารถแนบไฟล์รูป/PDF ได้ในขณะนี้ (แต่ยังเซ็นชื่อและบันทึกข้อมูลอื่นได้ปกติ)";
      if (window.showToast) window.showToast(msgOfflineFile, "warning");
      return;
  }

  var noText = document.getElementById('noAttachmentText');
  if (noText) noText.classList.add('d-none');

  for (var i = 0; i < files.length; i++) {
    var file = files[i];
    var fileExt = file.name.split('.').pop();
    var fileName = 'visit_' + Date.now() + '_' + Math.random().toString(36).substring(7) + '.' + fileExt;

    try {
      var { data, error } = await sbClient.storage.from('visit-attachments').upload(fileName, file);
      if (error) throw error;

      var { data: publicUrlData } = sbClient.storage.from('visit-attachments').getPublicUrl(fileName);
      var fileUrl = publicUrlData.publicUrl;

      var fileObj = { name: file.name, url: fileUrl, fileName: fileName };
      if (!window.currentAttachments) window.currentAttachments = [];
      if (!window.newlyUploadedFiles) window.newlyUploadedFiles = [];

      window.currentAttachments.push(fileObj);
      window.newlyUploadedFiles.push(fileName);

      if (typeof window.renderAttachmentPreviews === 'function') window.renderAttachmentPreviews();
      
      if (typeof window.updateFeatureButtonIndicators === 'function') {
          window.updateFeatureButtonIndicators(null);
      }

      var msgSuccess = appLang === 'en' ? "File uploaded successfully." : "อัปโหลดไฟล์สำเร็จ";
      if (window.showToast) window.showToast(msgSuccess, "success");
    } catch (err) {
      console.error("Upload error:", err);
      var msgErr = appLang === 'en' ? "File upload failed: " : "อัปโหลดไฟล์ไม่สำเร็จ: ";
      if (window.showToast) window.showToast(msgErr + err.message, "error");
    }
  }
};

 window.renderAttachmentPreviews = function() {
  var container = document.getElementById('attachmentPreviewContainer');
  if (!container) return;   
  
  if (!window.currentAttachments || window.currentAttachments.length === 0) {
    var appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
    var noText = appLang === 'en' ? 'No attachments uploaded yet' : 'ยังไม่มีไฟล์แนบ';
    container.innerHTML = 
      '<div class="col-12 text-center py-4" id="noAttachmentText">' +
        '<i class="fa-regular fa-images fs-1 text-muted opacity-50 mb-2 d-block"></i>' +
        '<span class="text-muted small">' + noText + '</span>' +
      '</div>';
    return;
  } 

  var html = '';
  window.currentAttachments.forEach(function(item, idx) {
    var isImg = item.url.match(/\.(jpeg|jpg|gif|png|webp)$/i);
    var fileName = item.name || 'Attachment_' + (idx + 1);

    // 📱 ปรับการ์ดสไตล์ Grid Col (Col-4 บน iPad) การ์ดใหญ่ กดง่าย พร้อมปุ่มลบตรงมุม
    html += 
      '<div class="col-6 col-md-4">' +
        '<div class="position-relative bg-light border rounded-4 p-2 shadow-xs d-flex flex-column align-items-center h-100">' +
          '<div class="w-100 bg-white rounded-3 overflow-hidden d-flex align-items-center justify-content-center cursor-pointer mb-2" style="height: 110px;" onclick="window.open(\'' + item.url + '\', \'_blank\')">';
          
    if (isImg) {
      html += '<img src="' + item.url + '" class="w-100 h-100 object-fit-cover">';
    } else {
      html += 
        '<div class="text-center p-2">' +
          '<i class="fa-solid fa-file-pdf fs-1 text-danger mb-1"></i>' +
          '<span class="d-block fw-bold text-dark text-truncate" style="font-size: 0.75rem; max-width: 120px;">' + fileName + '</span>' +
        '</div>';
    }
    
    html += 
          '</div>' +
          '<div class="w-100 text-truncate px-1 text-center" style="font-size: 0.8rem; font-weight: 600; color: #334155;" title="' + fileName + '">' + 
            fileName + 
          '</div>' +
          
          '<button type="button" class="btn cx-att-del-btn position-absolute p-0 rounded-circle d-flex align-items-center justify-content-center" onclick="window.removeAttachment(' + idx + ')" title="Remove"><i class="fa-solid fa-xmark"></i></button>' +
        '</div>' +
      '</div>';
  });
  
  container.innerHTML = html;
};

window.removeAttachment = function(index) {
  var targetItem = window.currentAttachments[index];
  if (!targetItem) return;

  var fileUrl = targetItem.url || '';
  var cleanUrl = fileUrl.split('?')[0];
  var fileName = targetItem.fileName || decodeURIComponent(cleanUrl.substring(cleanUrl.lastIndexOf('/') + 1));

  if (!window.newlyUploadedFiles) window.newlyUploadedFiles = [];
  if (!window.pendingDeleteFiles) window.pendingDeleteFiles = [];

  var newIdx = window.newlyUploadedFiles.indexOf(fileName);
  if (newIdx !== -1) {
    window.newlyUploadedFiles.splice(newIdx, 1);
    var sbClient = typeof supabase !== 'undefined' ? supabase : (window.supabase || window.supabaseClient);
    if (sbClient && sbClient.storage) sbClient.storage.from('visit-attachments').remove([fileName]);
  } else {
    if (fileName && window.pendingDeleteFiles.indexOf(fileName) === -1) {
      window.pendingDeleteFiles.push(fileName);
    }
  }

  window.currentAttachments.splice(index, 1);
  if (typeof window.renderAttachmentPreviews === 'function') window.renderAttachmentPreviews();

  if (typeof window.updateFeatureButtonIndicators === 'function') {
      window.updateFeatureButtonIndicators(null);
  }
};

// ==========================================
// ✍️ 14. E-SIGNATURE HANDLING
// ==========================================
var mCanvas, mCtx, isDrawingSig = false;
window.savedSignatureData = null;

window.openSignatureModal = function() {
  var btnSig = document.getElementById('btnClearSig');
  if (btnSig && btnSig.style.display === 'none') return;

  var modalEl = document.getElementById('signatureModal');
  if(typeof bootstrap !== 'undefined') {
    var myModal = new bootstrap.Modal(modalEl);
    myModal.show();
  }

  modalEl.addEventListener('shown.bs.modal', function () {
    mCanvas = document.getElementById('modalSignatureCanvas');
    if (!mCanvas) return;
    
    mCanvas.width = mCanvas.offsetWidth;
    mCanvas.height = mCanvas.offsetHeight;
    mCtx = mCanvas.getContext('2d');
    mCtx.lineWidth = 3;
    mCtx.lineCap = 'round';
    mCtx.lineJoin = 'round';
    mCtx.strokeStyle = '#0f172a';

    if (window.savedSignatureData) {
      var img = new Image();
      img.onload = function() { mCtx.drawImage(img, 0, 0); };
      img.src = window.savedSignatureData;
    } else {
      mCtx.clearRect(0, 0, mCanvas.width, mCanvas.height);
    }

    mCanvas.onmousedown = startDrawingSig;
    mCanvas.onmousemove = drawSig;
    mCanvas.onmouseup = stopDrawingSig;

    mCanvas.ontouchstart = function(e) {
      e.preventDefault();
      var touch = e.touches[0];
      var rect = mCanvas.getBoundingClientRect();
      isDrawingSig = true;
      mCtx.beginPath();
      mCtx.moveTo(touch.clientX - rect.left, touch.clientY - rect.top);
    };

    mCanvas.ontouchmove = function(e) {
      e.preventDefault();
      if (!isDrawingSig) return;
      var touch = e.touches[0];
      var rect = mCanvas.getBoundingClientRect();
      mCtx.lineTo(touch.clientX - rect.left, touch.clientY - rect.top);
      mCtx.stroke();
    };

    mCanvas.ontouchend = function(e) { e.preventDefault(); isDrawingSig = false; };
  }, { once: true });
};

function startDrawingSig(e) {
  isDrawingSig = true;
  var rect = mCanvas.getBoundingClientRect();
  mCtx.beginPath();
  mCtx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
}

function drawSig(e) {
  if (!isDrawingSig) return;
  var rect = mCanvas.getBoundingClientRect();
  mCtx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
  mCtx.stroke();
}

function stopDrawingSig() { isDrawingSig = false; }

window.clearModalCanvas = function() {
  if (mCtx && mCanvas) mCtx.clearRect(0, 0, mCanvas.width, mCanvas.height);
};

window.saveSignatureFromModal = function() {
  if (!mCanvas) return;
  var blank = document.createElement('canvas');
  blank.width = mCanvas.width;
  blank.height = mCanvas.height;
  if (mCanvas.toDataURL() === blank.toDataURL()) { window.savedSignatureData = null; } 
  else { window.savedSignatureData = mCanvas.toDataURL('image/png'); }

  if(typeof window.updateSignaturePreviewUI === 'function') window.updateSignaturePreviewUI();
  
  if (typeof window.updateFeatureButtonIndicators === 'function') {
      window.updateFeatureButtonIndicators(null);
  }

  var modalEl = document.getElementById('signatureModal');
  if(typeof bootstrap !== 'undefined') {
      var modalInstance = bootstrap.Modal.getInstance(modalEl);
      if (modalInstance) modalInstance.hide();
  }
};

window.updateSignaturePreviewUI = function() {
  var img = document.getElementById('sigPreviewImg');
  var placeholder = document.getElementById('sigPlaceholder');

  if (window.savedSignatureData) {
    if (img) { img.src = window.savedSignatureData; img.classList.remove('d-none'); }
    if (placeholder) placeholder.classList.add('d-none');
  } else {
    if (img) { img.src = ''; img.classList.add('d-none'); }
    if (placeholder) placeholder.remove('d-none');
  }
};

window.clearSignature = function() {
  window.savedSignatureData = null;
  if(typeof window.updateSignaturePreviewUI === 'function') window.updateSignaturePreviewUI();
  
  if (typeof window.updateFeatureButtonIndicators === 'function') {
      window.updateFeatureButtonIndicators(null);
  }
};

window.getSignatureDataUrl = function() {
  return window.savedSignatureData || null;
};

 window.setFormComponentsReadOnly = function(isReadOnly) {
  // 1. ล็อกปุ่ม GPS
  var btnGps = document.getElementById('btnGpsCheckin');
  if (btnGps) btnGps.disabled = isReadOnly;

  // 2. ล็อกปุ่มแนบไฟล์
  var fileInput = document.getElementById('visitFileInput');
  var fileBtnLabel = fileInput ? fileInput.closest('label') : null;
  if (fileInput) fileInput.disabled = isReadOnly;
  if (fileBtnLabel) {
    if (isReadOnly) { fileBtnLabel.classList.add('disabled', 'pe-none', 'opacity-50'); } 
    else { fileBtnLabel.classList.remove('disabled', 'pe-none', 'opacity-50'); }
  }

  // ซ่อนปุ่มลบรูปภาพ
  var removeBtns = document.querySelectorAll('#attachmentPreviewContainer button');
  removeBtns.forEach(function(btn) { 
      btn.classList.toggle('d-none', isReadOnly); 
  });

  // 🌟 3. ล็อกหน้าต่างลายเซ็น (แก้ให้ใช้ d-none ชนกับ d-flex)
  var clearSigBtn = document.querySelector('button[onclick*="clearModalCanvas"]');
  var saveSigBtn = document.querySelector('button[onclick*="saveSignatureFromModal"]');
  var canvas = document.getElementById('modalSignatureCanvas'); 

  if (clearSigBtn) clearSigBtn.classList.toggle('d-none', isReadOnly);
  if (saveSigBtn) saveSigBtn.classList.toggle('d-none', isReadOnly);
  
  if (canvas) {
    canvas.style.pointerEvents = isReadOnly ? 'none' : 'auto'; // ปิดไม่ให้ใช้นิ้ววาดได้
    // เปลี่ยนสีพื้นหลังกรอบ Canvas ให้เป็นเทาอ่อนเมื่อถูกล็อก
    if (canvas.parentElement) {
        canvas.parentElement.style.backgroundColor = isReadOnly ? '#f1f5f9' : '#ffffff';
    }
  }

  // 🌟 4. ล็อกหน้าต่าง Samples (ซ่อนปุ่ม Add Item และปุ่มถังขยะ)
  var addSampleBtn = document.querySelector('button[onclick*="addSampleRow"]');
  if (addSampleBtn) addSampleBtn.classList.toggle('d-none', isReadOnly);

  var delSampleBtns = document.querySelectorAll('.btn-delete-sample');
  delSampleBtns.forEach(function(btn) { 
      btn.classList.toggle('d-none', isReadOnly); 
  });

  // ล็อกช่องเลือกสินค้าและจำนวน
  var sampleInputs = document.querySelectorAll('.sample-id-select, .sample-qty');
  sampleInputs.forEach(function(input) { input.disabled = isReadOnly; });
};
 

// ==========================================
// 📅 15. FULL CALENDAR (UPDATED FULL-HEIGHT + HEADER LEGEND + DYNAMIC REPS)
// ==========================================  
// 🌟 ตัวแปร Global จำค่าที่ถูกเลือก
window.currentCalendarRepFilter = window.currentCalendarRepFilter || '';


// ✨ v7.26 Calendar Helpers: flexible date parser (incl. Thai BE) + compact Rep tag
window.normalizeCalDateStr = function(rawVal) {
    if (rawVal === null || rawVal === undefined) return '';
    var s = String(rawVal).trim();
    if (!s) return '';
    var token = s.split(/[T\s]+/)[0];
    var mYmd = token.match(/^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})$/);
    if (mYmd) {
        var yr = parseInt(mYmd[1], 10);
        if (yr > 2400) yr -= 543;
        var mo = parseInt(mYmd[2], 10);
        var dy = parseInt(mYmd[3], 10);
        if (mo >= 1 && mo <= 12 && dy >= 1 && dy <= 31) {
            return yr + '-' + String(mo).padStart(2, '0') + '-' + String(dy).padStart(2, '0');
        }
    }
    var mDmy = token.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})$/);
    if (mDmy) {
        var dy2 = parseInt(mDmy[1], 10);
        var mo2 = parseInt(mDmy[2], 10);
        var yr2 = parseInt(mDmy[3], 10);
        if (yr2 > 2400) yr2 -= 543;
        if (mo2 >= 1 && mo2 <= 12 && dy2 >= 1 && dy2 <= 31) {
            return yr2 + '-' + String(mo2).padStart(2, '0') + '-' + String(dy2).padStart(2, '0');
        }
    }
    return '';
};

window.formatShortCalRepTag = function(repObj) {
    if (!repObj) return '';
    var raw = String(repObj.Rep_Name || repObj.Name || repObj.Email || '').trim();
    if (!raw) return 'Rep';
    var codeMatch = raw.match(/\b([A-Za-z]{1,2}\d{2,3})\b/);
    if (codeMatch) return codeMatch[1].toUpperCase();
    var pIdx = raw.indexOf('(');
    var clean = (pIdx !== -1 ? raw.slice(0, pIdx) : raw).trim();
    if (/^mgr\b|^manager\b/i.test(clean)) {
        var partsM = clean.split(/\s+/).filter(Boolean);
        if (partsM.length >= 2) return 'Mgr ' + partsM[partsM.length - 1];
        return 'Mgr';
    }
    var first = clean.split(/\s+/)[0] || clean;
    return first.length > 9 ? first.slice(0, 8) + '…' : first;
};

window.calcCalMaxEvents = function(viewObj) {
    var calEl = document.getElementById('calendar');
    var weeks = 5;
    try {
        var domRows = document.querySelectorAll('#calendar .fc-dayGridMonth-view .fc-scrollgrid-sync-table tbody tr');
        if (domRows && domRows.length >= 4 && domRows.length <= 6) {
            weeks = domRows.length;
        } else if (viewObj && viewObj.activeStart && viewObj.activeEnd) {
            var spanWeeks = Math.round((viewObj.activeEnd.getTime() - viewObj.activeStart.getTime()) / (7 * 86400000));
            if (spanWeeks >= 4 && spanWeeks <= 6) weeks = spanWeeks;
        } else {
            var refDate = (viewObj && viewObj.currentStart)
                ? viewObj.currentStart
                : ((window.globalCalendarInstance && typeof window.globalCalendarInstance.getDate === 'function')
                    ? window.globalCalendarInstance.getDate()
                    : new Date());
            if (refDate) {
                var y = refDate.getFullYear();
                var m = refDate.getMonth();
                var firstDow = new Date(y, m, 1).getDay();
                var daysInMo = new Date(y, m + 1, 0).getDate();
                weeks = Math.max(4, Math.min(6, Math.ceil((firstDow + daysInMo) / 7)));
            }
        }
    } catch (e) {}

    if (calEl) {
        calEl.style.setProperty('--cx-cal-weeks', String(weeks));
    }
    if (window.innerWidth < 768) return 2;

    var bodyEl = document.querySelector('#calendar .fc-dayGridMonth-view .fc-daygrid-body');
    var gridH = 0;
    if (bodyEl && bodyEl.clientHeight > 180) {
        gridH = bodyEl.clientHeight;
    } else {
        var availH = (calEl && calEl.clientHeight > 220) ? calEl.clientHeight : (window.innerHeight - 212);
        gridH = Math.max(220, availH - 66);
    }
    var rowH = gridH / weeks;
    // Reserve: centered day number (22px) + "N more" slot (15px) + cell padding/border (3px) = 40px
    // Each single-line event row = 19px (17px height + 2px vertical margin)
    var fit = Math.floor((rowH - 40) / 19);
    return Math.max(1, Math.min(fit, 5));
};

window._syncCalMaxEventsNow = function(viewObj) {
    if (!window.globalCalendarInstance || window._calSyncingMax) return;
    var v = viewObj || window.globalCalendarInstance.view;
    if (v && v.type !== 'dayGridMonth') return;
    var nextMax = window.calcCalMaxEvents(v);
    if (window.globalCalendarInstance.getOption('dayMaxEvents') !== nextMax) {
        window._calSyncingMax = true;
        try {
            window.globalCalendarInstance.setOption('dayMaxEvents', nextMax);
        } finally {
            window._calSyncingMax = false;
        }
    }
};

window.renderCalendarView = function() {
    var calendarEl = document.getElementById('calendar');
    if (!calendarEl) return;

    var calRepFilter = document.getElementById('calRepFilterSelect');
    if (calRepFilter) {
        window.currentCalendarRepFilter = calRepFilter.value;
    }
    var selectedRepId = window.currentCalendarRepFilter || '';
    
    var appLang = window.getCurrentAppLang();
    var isEN = (appLang === 'en');
    var crmUser = null; 
    try { crmUser = JSON.parse(sessionStorage.getItem('crmUser')); } catch(e){}
    var isManagerOrAdmin = window.myIsGlobalViewer || window.myIsBuHead || window.myIsManager;

    // ==========================================
    // 1. Visit Logs
    // ==========================================
    var visitsSource = window.globalVisits || [];
    if (selectedRepId && selectedRepId !== 'ALL') { // 🌟 ข้ามการกรองถ้าเลือก ALL
        visitsSource = visitsSource.filter(function(v) {
            // 🎯 3.1 เพิ่มการกรอง Other ในปฏิทิน
            if (selectedRepId === 'OTHER_REPS') {
                var allowedList = window.myAllowedRepIds || [];
                return allowedList.indexOf(String(v.Rep_ID).trim()) === -1;
            }
            return String(v.Rep_ID) === String(selectedRepId) || String(v.Whoupdated).toLowerCase() === String(selectedRepId).toLowerCase();
        });
    }

    var visitEvents = visitsSource.map(function(v) {
        // 🎯 อ่านข้อมูลหมอจาก Relation Join (v.Doctors) ก่อน แล้วค่อย Fallback ไปหาใน List/Index
        var rawDocId = String(v.Doc_ID || v.doc_id || v.id || '').trim();
        var docObj = v.Doctors || ((window._docIndex && rawDocId) ? (window._docIndex[rawDocId.toLowerCase()] || window._docIndex[rawDocId]) : null);
        
        if (!docObj && window.globalAssignedDoctors) {
            docObj = window.globalAssignedDoctors.find(function(d) {
                var dId = String(d.Doc_ID || d.doc_id || d.id || '').trim().toLowerCase();
                return dId === rawDocId.toLowerCase();
            });
        }

        var docName = (typeof window.getDoctorNameByLang === 'function') ? window.getDoctorNameByLang(docObj, rawDocId) : rawDocId;
        var hospName = (typeof window.getHospitalNameFromDocOrVisit === 'function') ? window.getHospitalNameFromDocOrVisit(docObj, v) : '-';
        var purposeShow = (typeof window.getPurposeText === 'function') ? window.getPurposeText(v.Purpose_ID, v.Purpose) : '-';

        var repObj = (window._userIndex && v.Rep_ID) ? window._userIndex[String(v.Rep_ID).trim().toLowerCase()] : null;
        var showRepPrefix = !!(isManagerOrAdmin && (!selectedRepId || selectedRepId === 'ALL') && repObj);
        var fullRepPrefix = showRepPrefix ? '[' + (repObj.Rep_Name || repObj.Name || 'Rep') + '] ' : '';
        var shortRepTag = showRepPrefix ? window.formatShortCalRepTag(repObj) : '';

        var dateOnly = window.normalizeCalDateStr(v.Visit_Date);
        var timePrefix = v.Start_Time ? v.Start_Time.substring(0, 5) + ' ' : '';
        var shortTitle = timePrefix + docName;
        var baseTitle = fullRepPrefix + timePrefix + docName + (hospName && hospName !== '-' ? ' (' + hospName + ')' : '');
        var fullTooltipText = baseTitle + '\n' + (appLang === 'en' ? 'Purpose: ' : 'วัตถุประสงค์: ') + purposeShow;
        if (v.Is_Coaching) fullTooltipText += (appLang === 'en' ? '\n(Joint Visit / Coaching)' : '\n(ออกเยี่ยมร่วม / โค้ชชิ่ง)');

        var isPending = (v.Status === 'Pending');
        var isPendingUnlock = (window.globalPendingUnlockVisits || []).indexOf(v.Visit_ID) !== -1;
        var evKind = isPendingUnlock ? 'unlock' : (isPending ? 'pending' : 'submitted');
        var txColor = '#1f2937';

        return {
            id: v.Visit_ID, title: (shortRepTag ? shortRepTag + ' · ' : '') + shortTitle, start: dateOnly, allDay: true,
            backgroundColor: 'transparent', borderColor: 'transparent', textColor: txColor, display: 'block',
            classNames: ['cx-cal-ev', 'cx-cal-dot-ev', 'is-' + evKind],
            order: 3, // ลำดับที่ 3 (อยู่ล่างสุด)
            extendedProps: {
                status: v.Status, isHoliday: false, isCoaching: !!v.Is_Coaching,
                evKind: evKind, repTag: shortRepTag, shortTitle: shortTitle, fullLineTitle: baseTitle,
                fullTooltip: fullTooltipText
            }
        };
    });

    // ==========================================
    // 🌟 2. Public Holidays & Company Events
    // ==========================================
    var holidayEvents = []; var companyEvents = []; 
    
    if (window.VisitManagerCache && window.VisitManagerCache.indexTypes && window.VisitManagerCache.indexes) {
        // v7.26: Check ALL matching Holiday IndexTypes ('Public Holiday' AND 'Holiday')
        var holidayTypeMap = {};
        window.VisitManagerCache.indexTypes.forEach(function(t) {
            var n = (t.Name || '').trim().toLowerCase();
            if ((n.indexOf('holiday') !== -1 || n.indexOf('วันหยุด') !== -1) &&
                n.indexOf('company') === -1 && n.indexOf('corporate') === -1) {
                holidayTypeMap[String(t.IndexType_ID).trim().toLowerCase()] = true;
            }
        });
        var seenHolKeys = {};
        window.VisitManagerCache.indexes.forEach(function(h) {
            var tid = String(h.IndexType_ID || '').trim().toLowerCase();
            if (!holidayTypeMap[tid]) return;
            var hDate = window.normalizeCalDateStr(h.Value);
            var hTitle = '';
            if (hDate) {
                hTitle = appLang === 'en' ? (h.Value2 || h.Value1 || 'Holiday') : (h.Value1 || h.Value2 || 'วันหยุด');
            } else {
                hDate = window.normalizeCalDateStr(h.Value1);
                if (!hDate) return;
                hTitle = appLang === 'en' ? (h.Value2 || h.Value || 'Holiday') : (h.Value || h.Value2 || 'วันหยุด');
            }
            var dedupKey = hDate + '|' + String(hTitle).trim().toLowerCase();
            if (seenHolKeys[dedupKey]) return;
            seenHolKeys[dedupKey] = true;
            holidayEvents.push({
                id: 'hol_' + h.Index_ID,
                title: hTitle,
                start: hDate,
                allDay: true,
                backgroundColor: '#e05260',
                borderColor: '#e05260',
                textColor: '#ffffff',
                display: 'block',
                classNames: ['cx-cal-ev', 'cx-cal-bar-ev', 'is-holiday'],
                order: 1, // ลำดับที่ 1 (ขึ้นบนสุด)
                extendedProps: { status: 'Holiday', isHoliday: true, evKind: 'holiday', shortTitle: hTitle, fullLineTitle: hTitle, fullTooltip: (appLang === 'en' ? 'Holiday: ' : 'วันหยุด: ') + hTitle }
            });
        });

        var companyTypeMap = {};
        window.VisitManagerCache.indexTypes.forEach(function(t) {
            var n = (t.Name || '').trim().toLowerCase();
            if (n.indexOf('company event') !== -1 || n.indexOf('corporate') !== -1 || n.indexOf('กิจกรรมบริษัท') !== -1) {
                companyTypeMap[String(t.IndexType_ID).trim().toLowerCase()] = true;
            }
        });
        var seenCeKeys = {};
        window.VisitManagerCache.indexes.forEach(function(c) {
            var ctid = String(c.IndexType_ID || '').trim().toLowerCase();
            if (!companyTypeMap[ctid]) return;
            var cDate = window.normalizeCalDateStr(c.Value);
            var cTitle = '';
            if (cDate) {
                cTitle = appLang === 'en' ? (c.Value2 || c.Value1 || 'Company Event') : (c.Value1 || c.Value2 || 'กิจกรรมบริษัท');
            } else {
                cDate = window.normalizeCalDateStr(c.Value1);
                if (!cDate) return;
                cTitle = appLang === 'en' ? (c.Value2 || c.Value || 'Company Event') : (c.Value || c.Value2 || 'กิจกรรมบริษัท');
            }
            var ceKey = cDate + '|' + String(cTitle).trim().toLowerCase();
            if (seenCeKeys[ceKey]) return;
            seenCeKeys[ceKey] = true;
            companyEvents.push({
                id: 'ce_' + c.Index_ID,
                title: cTitle,
                start: cDate,
                allDay: true,
                backgroundColor: '#7986cb',
                borderColor: '#7986cb',
                textColor: '#ffffff',
                display: 'block',
                classNames: ['cx-cal-ev', 'cx-cal-bar-ev', 'is-company'],
                order: 1, // ลำดับที่ 1 (ขึ้นบนสุด)
                extendedProps: { status: 'Company Event', isHoliday: true, evKind: 'company', shortTitle: cTitle, fullLineTitle: cTitle, fullTooltip: (appLang === 'en' ? 'Company Event: ' : 'กิจกรรมบริษัท: ') + cTitle }
            });
        });
    }

    // ==========================================
    // 3. TOT Logs
    // ==========================================
    var totSource = (window.globalFilteredTotLogs && window.globalFilteredTotLogs.length > 0)
        ? window.globalFilteredTotLogs
        : (window.globalTotLogs || []);
    if (!window.myIsGlobalViewer && Array.isArray(window.myAllowedRepIds) && window.myAllowedRepIds.length > 0 && (!selectedRepId || selectedRepId === 'ALL')) {
        var _allowedTotMap = {};
        window.myAllowedRepIds.forEach(function(rid) { _allowedTotMap[String(rid).trim().toLowerCase()] = true; });
        totSource = totSource.filter(function(tot) {
            var tr = String(tot.Rep_ID || '').trim().toLowerCase();
            return !tr || !!_allowedTotMap[tr];
        });
    }
    if (selectedRepId && selectedRepId !== 'ALL') {
        totSource = totSource.filter(function(tot) {
            return String(tot.Rep_ID) === String(selectedRepId) || String(tot.Whoupdated).toLowerCase() === String(selectedRepId).toLowerCase();
        });
    }

    var totEvents = totSource.map(function(t) {
        var repObj = (window._userIndex && t.Rep_ID) ? window._userIndex[String(t.Rep_ID).trim().toLowerCase()] : null;
        var showTotRep = !!(isManagerOrAdmin && (!selectedRepId || selectedRepId === 'ALL') && repObj);
        var fullTotRepPrefix = showTotRep ? '[' + (repObj.Rep_Name || repObj.Name || 'Rep') + '] ' : '';
        var shortTotRepTag = showTotRep ? window.formatShortCalRepTag(repObj) : '';

        var timePrefix = t.Start_Time ? t.Start_Time.substring(0, 5) + ' ' : '';
        var displayType = t.TOT_Type || 'Time Off';
        if (appLang === 'en' && window.VisitManagerCache.indexes) {
            var tIdx = window.VisitManagerCache.indexes.find(function(idx) { return idx.Value === t.TOT_Type; });
            if (tIdx && tIdx.Value1) displayType = tIdx.Value1;
        }
        var shortTotTitle = timePrefix + displayType;
        var baseTitle = fullTotRepPrefix + timePrefix + displayType;
        var totStatusTxt = t.Status === 'Approved' ? (appLang === 'en' ? 'Approved' : 'อนุมัติแล้ว') : (appLang === 'en' ? 'Pending' : 'รออนุมัติ');
        var fullTooltipText = 'TOT (' + totStatusTxt + '): ' + baseTitle + (t.Remark ? '\n' + (appLang === 'en' ? 'Remark: ' : 'หมายเหตุ: ') + t.Remark : '');
        var isTotAppr = (t.Status === 'Approved');
        var totKind = isTotAppr ? 'tot-approved' : 'tot-pending';
        var bgColor = isTotAppr ? '#2b95d6' : '#94a3b8';
        var bdColor = bgColor;
        var txColor = '#ffffff';

        var startDate = window.normalizeCalDateStr(t.Start_Date);
        var rawEndNorm = window.normalizeCalDateStr(t.End_Date);
        var endDateStr = '';
        if (rawEndNorm && rawEndNorm !== startDate) {
            var epParts = rawEndNorm.split('-');
            var eDate = new Date(parseInt(epParts[0], 10), parseInt(epParts[1], 10) - 1, parseInt(epParts[2], 10) + 1);
            endDateStr = eDate.getFullYear() + '-' + String(eDate.getMonth() + 1).padStart(2, '0') + '-' + String(eDate.getDate()).padStart(2, '0');
        }

        var ev = {
            id: 'tot_' + t.TOT_ID, title: (shortTotRepTag ? shortTotRepTag + ' · ' : '') + shortTotTitle, start: startDate, allDay: true,
            backgroundColor: bgColor, borderColor: bdColor, textColor: txColor, display: 'block',
            classNames: ['cx-cal-ev', 'cx-cal-bar-ev', 'is-' + totKind],
            order: 2, // ลำดับที่ 2 (อยู่ตรงกลาง)
            extendedProps: { isTot: true, totId: t.TOT_ID, evKind: totKind, repTag: shortTotRepTag, shortTitle: shortTotTitle, fullLineTitle: baseTitle, fullTooltip: fullTooltipText }
        };
        if (endDateStr) ev.end = endDateStr;
        return ev;
    });

    var allEvents = visitEvents.concat(holidayEvents).concat(totEvents).concat(companyEvents);
    
    var fcButtonText = isEN ? {
        today: 'Today', month: 'Month', week: 'Week', day: 'Day'
    } : {
        today: 'วันนี้', month: 'เดือน', week: 'สัปดาห์', day: 'วัน'
    };
    var _calMaxEv = window.calcCalMaxEvents();
    var _escFc = function(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    };
    var _renderFcEventContent = function(arg) {
        var ep = arg.event.extendedProps || {};
        var kind = ep.evKind || 'submitted';
        var icoHtml = '';
        if (kind === 'holiday') {
            icoHtml = '<i class="fa-regular fa-calendar-xmark cx-fc-ev-ico"></i>';
        } else if (kind === 'company') {
            icoHtml = '<i class="fa-solid fa-building cx-fc-ev-ico"></i>';
        } else if (kind === 'tot-approved' || kind === 'tot-pending') {
            icoHtml = '<i class="fa-solid fa-umbrella-beach cx-fc-ev-ico"></i>';
        } else if (ep.isCoaching) {
            icoHtml = '<i class="fa-solid fa-clipboard-user cx-fc-ev-ico is-coach-' + kind + '"></i>';
        } else {
            icoHtml = '<span class="cx-fc-ev-dot is-dot-' + kind + '" aria-hidden="true"></span>';
        }
        var isMonthView = arg.view && arg.view.type === 'dayGridMonth';
        var repBadgeHtml = (isMonthView && ep.repTag) ? '<span class="cx-fc-rep-tag">' + _escFc(ep.repTag) + '</span>' : '';
        var txt = isMonthView ? (ep.shortTitle || arg.event.title || '') : (ep.fullLineTitle || arg.event.title || '');
        return { html: '<div class="cx-fc-ev-inner">' + icoHtml + repBadgeHtml + '<span class="cx-fc-ev-txt">' + _escFc(txt) + '</span></div>' };
    };

    // 🌟 [ป้องกันปฏิทินแว๊บ/กระพริบ]: ถ้ามี Instance ปฏิทินอยู่แล้ว สั่งอัปเดตภาษา + เคลียร์และใส่อีเวนต์ใหม่
    if (window.globalCalendarInstance) {
        window.globalCalendarInstance.setOption('locale', isEN ? 'en' : 'th');
        window.globalCalendarInstance.setOption('buttonText', fcButtonText);
        window.globalCalendarInstance.setOption('eventOrder', 'order');
        
        // 🎯 อัปเดตภาษาข้อความ +more เมื่อสลับภาษา Realtime
        window.globalCalendarInstance.setOption('moreLinkText', function(num) {
            return isEN ? (num + ' more') : ('อีก ' + num);
        });

        window.globalCalendarInstance.setOption('fixedWeekCount', false);
        window.globalCalendarInstance.setOption('dayMaxEvents', _calMaxEv);
        window.globalCalendarInstance.setOption('eventContent', _renderFcEventContent);
        window.globalCalendarInstance.removeAllEvents();
        window.globalCalendarInstance.addEventSource(allEvents);
        setTimeout(function() {
            if (window.globalCalendarInstance) {
                if (typeof window.globalCalendarInstance.updateSize === 'function') window.globalCalendarInstance.updateSize();
                if (typeof window._syncCalMaxEventsNow === 'function') window._syncCalMaxEventsNow();
            }
        }, 60);
        return;
    }

    // 🌟 ถ้ายังไม่มี Instance ค่อยวาด FullCalendar ใหม่
    if (typeof FullCalendar !== 'undefined') {
        window.globalCalendarInstance = new FullCalendar.Calendar(calendarEl, {
            initialView: 'dayGridMonth', 
            eventOrder: 'order', // 🎯 บังคับให้ปฏิทินเรียงลำดับตามตัวแปร order (1 -> 2 -> 3)
            headerToolbar: {
              left: 'today prev,next title',
              center: '',
              right: 'dayGridMonth,timeGridWeek,timeGridDay'
            },
            buttonText: fcButtonText, 
            locale: isEN ? 'en' : 'th', 

            // 🎯 กำหนดข้อความภาษาสำหรับลิงก์แสดงอีเวนต์ที่เกิน (+more)
            moreLinkText: function(num) {
                return isEN ? (num + ' more') : ('อีก ' + num);
            },

            height: '100%',
            expandRows: true,
            fixedWeekCount: false,
            dayMaxEvents: _calMaxEv,
            moreLinkClick: 'popover',
            eventContent: _renderFcEventContent,
            events: allEvents,
        datesSet: function(info) {
            setTimeout(function() {
                if (typeof window._syncCalMaxEventsNow === 'function') window._syncCalMaxEventsNow(info.view);
            }, 0);
        },
        eventDidMount: function(info) { info.el.setAttribute('title', info.event.extendedProps.fullTooltip || info.event.title); },
        eventClick: function(info) {
            if (info.event.extendedProps.isHoliday) return; 
            if (info.event.extendedProps.isTot) {
                if (typeof window.openEditTotModal === 'function') window.openEditTotModal(info.event.extendedProps.totId);
                return;
            }
            if (typeof window.openEditVisitView === 'function') window.openEditVisitView(info.event.id);
        },
        dateClick: function(info) { 
            var isEN = window.getCurrentAppLang() === 'en';
            var existingPopover = document.getElementById('calQuickAddPopover');
            if (existingPopover) existingPopover.remove();

            // 🎯 แปลงฟอร์แมตวันที่จาก YYYY-MM-DD เป็น DD/MM/YYYY
            var displayDate = (typeof formatToDDMMYYYY === 'function') ? formatToDDMMYYYY(info.dateStr) : info.dateStr;

            var _popPlusSvg = '<span class="cx-plus-chip" aria-hidden="true">' +
              '<svg viewBox="0 0 14 14" width="11" height="11" fill="none">' +
              '<path d="M7 2.1v9.8M2.1 7h9.8" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/>' +
              '</svg></span>';
            var _visitLbl = isEN ? 'Visit' : 'เยี่ยมใหม่';
            var _visitTip = isEN ? 'Add Visit' : 'บันทึกเยี่ยมใหม่';
            var _totTip = isEN ? 'Add TOT / Leave' : 'บันทึกวันลา / TOT';

            var popoverHtml = `
              <div id="calQuickAddPopover" class="card shadow-lg border-0 position-fixed" style="z-index: 1060; min-width: 176px;">
                <div class="cx-cal-pop-date"><i class="fa-regular fa-calendar me-1 text-primary"></i>${displayDate}</div>
                <button type="button" class="cx-cal-pop-btn is-visit" title="${_visitTip}" aria-label="${_visitTip}" onclick="document.getElementById('calQuickAddPopover').remove(); if(typeof window.openAddVisitView==='function') window.openAddVisitView('${info.dateStr}');">
                  ${_popPlusSvg}<span class="cx-cal-pop-lbl">${_visitLbl}</span>
                </button>
                <button type="button" class="cx-cal-pop-btn is-tot" title="${_totTip}" aria-label="${_totTip}" onclick="document.getElementById('calQuickAddPopover').remove(); if(typeof window.openAddTotModal==='function') { window.openAddTotModal(); var _ts=document.getElementById('totStartDate'); var _te=document.getElementById('totEndDate'); if(_ts) _ts.value='${info.dateStr}'; if(_te) _te.value='${info.dateStr}'; if(window.fpTotStartInstance) window.fpTotStartInstance.setDate('${info.dateStr}', false); if(window.fpTotEndInstance) window.fpTotEndInstance.setDate('${info.dateStr}', false); }">
                  ${_popPlusSvg}<span class="cx-cal-pop-lbl">TOT</span>
                </button>
              </div>
            `;

            document.body.insertAdjacentHTML('beforeend', popoverHtml);
            var popoverEl = document.getElementById('calQuickAddPopover');
            var tapEv = info.jsEvent || {};
            var touchPt = (tapEv.touches && tapEv.touches[0]) || (tapEv.changedTouches && tapEv.changedTouches[0]) || tapEv;
            var rawX = (typeof touchPt.clientX === 'number') ? touchPt.clientX : (window.innerWidth / 2);
            var rawY = (typeof touchPt.clientY === 'number') ? touchPt.clientY : (window.innerHeight / 2);
            var popW = popoverEl.offsetWidth || 185;
            var popH = popoverEl.offsetHeight || 115;
            var minLeft = (window.innerWidth >= 768) ? 76 : 10;
            var safeLeft = Math.max(minLeft, Math.min(rawX - (popW / 2), window.innerWidth - popW - 10));
            var safeTop = Math.max(10, Math.min(rawY - 16, window.innerHeight - popH - 12));
            popoverEl.style.left = safeLeft + 'px';
            popoverEl.style.top = safeTop + 'px';

            var closeHandler = function(e) {
                if (!popoverEl.contains(e.target)) {
                    popoverEl.remove();
                    document.removeEventListener('click', closeHandler);
                }
            };
            setTimeout(function() { document.addEventListener('click', closeHandler); }, 100);
        },
        displayEventTime: false 
    });
    
    window.globalCalendarInstance.render();

    setTimeout(function() {
      var headerRight = document.querySelector('#calendar .fc-toolbar-chunk:last-child');
      if (!headerRight) return;

      var isEN = appLang === 'en';

      if (!document.getElementById('calHeaderLegendDropdown')) {
        var legendDropdownHtml = `
          <div class="dropdown d-inline-block me-2" id="calHeaderLegendDropdown">
            <button class="btn btn-sm cx-cal-legend-btn dropdown-toggle d-flex align-items-center gap-1" type="button" data-bs-toggle="dropdown" aria-expanded="false">
              <i class="fa-solid fa-palette text-info"></i>
              <span id="txtLegendBtn">${isEN ? 'Legend' : 'สัญลักษณ์สี'}</span>
            </button>
            <div class="dropdown-menu dropdown-menu-end p-3 shadow-lg border-0 rounded-3 mt-1" style="width: 220px; font-size: 0.8rem; z-index: 1055;">
              <div class="fw-bold text-dark border-bottom pb-1 mb-2" id="txtLegendHeader">${isEN ? 'Color Key' : 'คำอธิบายสัญลักษณ์สี'}</div>
              <div class="d-flex align-items-center mb-2"><span class="cx-leg-swatch is-dot-submitted"></span><span id="legTxtSubmitted">${isEN ? 'Submitted Visit' : 'บันทึกเยี่ยมแล้ว'}</span></div>
              <div class="d-flex align-items-center mb-2"><span class="cx-leg-swatch is-dot-pending"></span><span id="legTxtPending">${isEN ? 'Pending Draft' : 'ฉบับร่างรอส่ง'}</span></div>
              <div class="d-flex align-items-center mb-2"><span class="cx-leg-swatch is-dot-unlock"></span><span id="legTxtUnlock">${isEN ? 'Pending Unlock' : 'รออนุมัติปลดล็อก'}</span></div>
              <div class="d-flex align-items-center mb-2"><span class="cx-leg-swatch is-bar-holiday"></span><span id="legTxtHoliday">${isEN ? 'Public Holiday' : 'วันหยุดนักขัตฤกษ์'}</span></div>
              <div class="d-flex align-items-center mb-2"><span class="cx-leg-swatch is-bar-company"></span><span id="legTxtCompany">${isEN ? 'Company Event' : 'กิจกรรมบริษัท'}</span></div>
              <div class="d-flex align-items-center mb-1"><span class="cx-leg-swatch is-bar-tot-approved"></span><span id="legTxtTotAppr">${isEN ? 'TOT (Approved)' : 'TOT (อนุมัติแล้ว)'}</span></div>
              <div class="d-flex align-items-center"><span class="cx-leg-swatch is-bar-tot-pending"></span><span id="legTxtTotPend">${isEN ? 'TOT (Pending)' : 'TOT (รออนุมัติ)'}</span></div>
            </div>
          </div>
        `;
        headerRight.insertAdjacentHTML('afterbegin', legendDropdownHtml);
      }

      if (!document.getElementById('calRepFilterContainer')) {
        // 🌟 เรียกใช้ลอจิกที่เราสร้างไว้เพื่อวาด Dropdown
        if (typeof window.renderCalendarUserDropdown === 'function') {
            // สร้าง container ว่างๆ ไว้ก่อน แล้วให้ฟังก์ชันของเรามาเติมข้างใน
            var filterContainerHtml = `
              <div class="d-inline-block me-2" id="calRepFilterContainer">
                <select class="form-select form-select-sm cx-cal-rep-select cursor-pointer" id="calRepFilterSelect" onchange="window.currentCalendarRepFilter = this.value; window.renderCalendarView();">
                </select>
              </div>
            `;
            headerRight.insertAdjacentHTML('afterbegin', filterContainerHtml);
            
            // เรียกฟังก์ชันเพื่อวาด option ทั้งหมด
            window.renderCalendarUserDropdown('calRepFilterSelect');
            
            // ตั้งค่าเดิมที่เคยเลือกไว้กลับคืนมา
            var newSelect = document.getElementById('calRepFilterSelect');
            if (newSelect && selectedRepId) {
                newSelect.value = selectedRepId;
            }
        }
      }

      if (window.globalCalendarInstance) {
          if (typeof window.globalCalendarInstance.updateSize === 'function') window.globalCalendarInstance.updateSize();
          if (typeof window._syncCalMaxEventsNow === 'function') window._syncCalMaxEventsNow();
      }
      if (!window._calResizeBound) {
          window._calResizeBound = true;
          var _calRefit = function(delayMs) {
              clearTimeout(window._calResizeTimer);
              window._calResizeTimer = setTimeout(function() {
                  if (window.globalCalendarInstance) {
                      if (typeof window.globalCalendarInstance.updateSize === 'function') {
                          window.globalCalendarInstance.updateSize();
                      }
                      if (typeof window._syncCalMaxEventsNow === 'function') {
                          window._syncCalMaxEventsNow();
                      }
                  }
              }, delayMs);
          };
          window.addEventListener('resize', function() { _calRefit(120); });
          window.addEventListener('orientationchange', function() { _calRefit(250); });
      }

    }, 50);
  }
};


window.updateCalendarLegendLang = function() {
    var isEN = window.getCurrentAppLang() === 'en';
    
    // 🌟 สั่งวาด Dropdown พนักงานใน Calendar ใหม่ทั้งก้อน เพื่อให้แปลภาษาครบทุกโฟลเดอร์
    if (typeof window.renderCalendarUserDropdown === 'function') {
        window.renderCalendarUserDropdown('calRepFilterSelect');
    }

    var elBtn = document.getElementById('txtLegendBtn');
    var elHeader = document.getElementById('txtLegendHeader');
    var elSub = document.getElementById('legTxtSubmitted');
    var elPen = document.getElementById('legTxtPending');
    var elUnl = document.getElementById('legTxtUnlock');
    var elHol = document.getElementById('legTxtHoliday');
    var elCom = document.getElementById('legTxtCompany');
    var elTotApp = document.getElementById('legTxtTotAppr');
    var elTotPen = document.getElementById('legTxtTotPend');

    if (elBtn) elBtn.innerText = isEN ? 'Legend' : 'สัญลักษณ์สี';
    if (elHeader) elHeader.innerText = isEN ? 'Color Key' : 'คำอธิบายสัญลักษณ์สี';
    if (elSub) elSub.innerText = isEN ? 'Submitted Visit' : 'บันทึกเยี่ยมแล้ว';
    if (elPen) elPen.innerText = isEN ? 'Pending Draft' : 'ฉบับร่างรอส่ง';
    if (elUnl) elUnl.innerText = isEN ? 'Pending Unlock' : 'รออนุมัติปลดล็อก';
    if (elHol) elHol.innerText = isEN ? 'Public Holiday' : 'วันหยุดนักขัตฤกษ์';
    if (elCom) elCom.innerText = isEN ? 'Company Event' : 'กิจกรรมบริษัท';
    if (elTotApp) elTotApp.innerText = isEN ? 'TOT (Approved)' : 'TOT (อนุมัติแล้ว)';
    if (elTotPen) elTotPen.innerText = isEN ? 'TOT (Pending)' : 'TOT (รออนุมัติ)';
};

// ==========================================
// 🌟 16. DYNAMIC FEATURE BUTTON INDICATORS
// ==========================================
window.updateFeatureButtonIndicators = function(v) {
  var appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'en';
  var isEN = appLang === 'en';

  // 1. GPS Check-in (🌟 เวอร์ชันแก้บั๊ก Real-time)
  var gpsBtn = document.getElementById('sectionGpsCheckin');
  var gpsText = document.getElementById('btnGpsText');
  var latInput = document.getElementById('visitLat');
  var hasGps = (latInput && latInput.value) || (v && v.CheckIn_Lat); // เช็กจากหน้าจอก่อน ค่อยเช็กจาก DB
  
  if (gpsBtn && gpsText) {
    if (hasGps) {
      gpsBtn.classList.add('has-data-gps');
      var cTimeStr = '';
      var timeTextEl = document.getElementById('visitCheckinTimeText');
      if (timeTextEl && timeTextEl.innerText) {
          cTimeStr = timeTextEl.innerText; // ดึงเวลาจากหน้าจอถ้าเพิ่งกด
      } else if (v && v.CheckIn_Time) {
          var cTime = new Date(v.CheckIn_Time);
          cTimeStr = cTime.getHours().toString().padStart(2, '0') + ':' + cTime.getMinutes().toString().padStart(2, '0');
      }
      gpsText.innerHTML = (isEN ? 'Checked-in' : 'เช็คอินแล้ว') + (cTimeStr ? ' (' + cTimeStr + ')' : '') + ' <i class="fa-solid fa-circle-check cx-feat-chk"></i>';
    } else {
      gpsBtn.classList.remove('has-data-gps');
      gpsText.innerText = isEN ? 'GPS Check-in' : 'GPS เช็คอิน';
    }
  }

  // 2. Doctor Signature
  var sigBtn = document.getElementById('sectionSignature');
  var sigText = document.getElementById('btnSignatureText');
  var hasSig = window.savedSignatureData || (v && (v.Doctor_Signature || v.signatureImg));
  if (sigBtn && sigText) {
    if (hasSig) {
      sigBtn.classList.add('has-data-sig');
      sigText.innerHTML = (isEN ? 'Signed' : 'เซ็นแล้ว') + ' <i class="fa-solid fa-circle-check cx-feat-chk"></i>';
    } else {
      sigBtn.classList.remove('has-data-sig');
      sigText.innerText = isEN ? 'Signature' : 'ลายเซ็นแพทย์';
    }
  }

  // 3. Samples & Promo Items (🌟 FIXED BUGS: เช็กทั้ง DOM และ Cache)
  var samplesBtn = document.getElementById('sectionSamples');
  var samplesText = document.getElementById('btnSamplesText');
  if (samplesBtn && samplesText) {
    var activeSamplesCount = 0;
    
    // ก. เช็กจาก DOM ก่อน (กรณีที่มีการกดเพิ่มลดในหน้าจอ)
    var domSamples = typeof window.getSamplesData === 'function' ? window.getSamplesData() : [];
    activeSamplesCount = domSamples.length;

    // ข. ถ้า DOM ยังโหลดไม่เสร็จ (นับได้ 0) แต่ข้อมูลจากฐานข้อมูลมี (v.Visit_ID) ให้เช็กจาก Cache
    if (activeSamplesCount === 0 && v && v.Visit_ID) {
        var vidClean = String(v.Visit_ID).trim().toLowerCase();
        var cachedSamples = (window._visitSampleIndex && window._visitSampleIndex[vidClean]) 
                              ? window._visitSampleIndex[vidClean] 
                              : (v.Visit_Samples || []);
        activeSamplesCount = cachedSamples.length;
    }
    
    if (activeSamplesCount > 0) {
      samplesBtn.classList.add('has-data-samples');
      samplesText.innerHTML = (isEN ? 'Samples' : 'สินค้าตัวอย่าง') + ' (' + activeSamplesCount + ') <i class="fa-solid fa-circle-check cx-feat-chk"></i>';
    } else {
      samplesBtn.classList.remove('has-data-samples');
      samplesText.innerText = isEN ? 'Samples' : 'สินค้าตัวอย่าง';
    }
  }

  // 4. Attachments
  var attachBtn = document.getElementById('sectionAttachments');
  var attachText = document.getElementById('btnAttachmentsText');
  if (attachBtn && attachText) {
    var attachCount = window.currentAttachments ? window.currentAttachments.length : 0;
    if (attachCount > 0) {
      attachBtn.classList.add('has-data-attach');
      attachText.innerHTML = (isEN ? 'Attachments' : 'ไฟล์แนบ') + ' (' + attachCount + ') <i class="fa-solid fa-circle-check cx-feat-chk"></i>';
    } else {
      attachBtn.classList.remove('has-data-attach');
      attachText.innerText = isEN ? 'Attachments' : 'ไฟล์แนบ/รูปถ่าย';
    }
  }
};

window.quickFilterKpi = function(targetStatus) {
    var statusEl = document.getElementById('filterVisitStatus');
    var currentVal = window.tomSelectStatusInstance ? window.tomSelectStatusInstance.getValue() : (statusEl ? statusEl.value : '');

    var finalStatus = (currentVal === targetStatus && targetStatus !== '') ? '' : targetStatus;

    if (window.tomSelectStatusInstance) {
        window.tomSelectStatusInstance.setValue(finalStatus, false);
    } else if (statusEl) {
        statusEl.value = finalStatus;
    }

    var cardAll = document.getElementById('kpiCardAll');
    var cardPending = document.getElementById('kpiCardPending');
    var cardSubmitted = document.getElementById('kpiCardSubmitted');

    if (cardAll) cardAll.classList.toggle('active-kpi', finalStatus === '');
    if (cardPending) cardPending.classList.toggle('active-kpi', finalStatus === 'Pending');
    if (cardSubmitted) cardSubmitted.classList.toggle('active-kpi', finalStatus === 'Submitted');

    // 🌟 สั่ง Filter ตารางเฉพาะฝั่ง Client ห้ามสั่ง loadVisits(true) เด็ดขาด
    window.currentPage = 1;
    if (typeof window.filterVisits === 'function') {
        window.filterVisits();
    }
};

// ==========================================
// 🌐 CENTRALIZED LANGUAGE UI UPDATE
// ==========================================
window.updateLangUI = function() {
    if (window.isInitialLoading) return;

    var appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'en';
    var isEN = (appLang === 'en');

    // 1. อัปเดต Placeholder ของ Smart Search
    var searchInput = document.getElementById('smartSearchInput');
    if (searchInput) {
        if (window.i18nData && window.i18nData[appLang] && window.i18nData[appLang].opt_smart_search_ph) {
            searchInput.placeholder = window.i18nData[appLang].opt_smart_search_ph;
        } else if (typeof window.getTranslation === 'function') {
            searchInput.placeholder = window.getTranslation('opt_smart_search_ph');
        } else {
            searchInput.placeholder = isEN 
                ? 'Search Doctor, Hospital or Products...' 
                : 'ค้นหาชื่อแพทย์, โรงพยาบาล หรือผลิตภัณฑ์...';
        }
    }

    // 2. อัปเดต Placeholder ของช่องข้อความฝั่งขวา
    var detailsEl = document.getElementById('visitDetails');
    var insightEl = document.getElementById('visitInsight');
    var nextActionEl = document.getElementById('visitNextAction');

    if (detailsEl) {
        detailsEl.placeholder = isEN 
            ? 'Enter call discussion details...' 
            : 'ระบุรายละเอียดการพูดคุยหรือการเยี่ยม...';
    }
    if (insightEl) {
        insightEl.placeholder = isEN 
            ? 'Key feedback or doctor insights...' 
            : 'ระบุข้อคิดเห็นเพิ่มเติมหรือข้อมูลเชิงลึกจากแพทย์...';
    }
    if (nextActionEl) {
        nextActionEl.placeholder = isEN 
            ? 'Next follow-up plan or action items...' 
            : 'ระบุแผนการติดตามผลหรือการดำเนินการถัดไป...';
    }

    // 3. อัปเดต Date Pickers และ Calendar Legend
    if (typeof window.initVisitDatePickers === 'function') {
        window.initVisitDatePickers();
    }

    if (typeof window.updateCalendarLegendLang === 'function') {
        window.updateCalendarLegendLang();
    }

    // 🌟 4. อัปเดตข้อความปุ่มสลับมุมมอง (List / Calendar) ให้เปลี่ยนภาษา Realtime
    var listBtn = document.getElementById('btnToggleList');
    var calBtn = document.getElementById('btnToggleCal');
    if (listBtn) {
        var listSpan = listBtn.querySelector('span');
        if (listSpan) listSpan.textContent = isEN ? 'List' : 'รายการ';
    }
    if (calBtn) {
        var calSpan = calBtn.querySelector('span');
        if (calSpan) calSpan.textContent = isEN ? 'Calendar' : 'ปฏิทิน';
    }

    // 🌟 5. อัปเดตหัวข้อฟอร์ม (Form Title) ในกรณีที่เปิดหน้าฟอร์มค้างไว้
    var formView = document.getElementById('visitFormView');
    if (formView && !formView.classList.contains('d-none')) {
        var visitIdEl = document.getElementById('visitId');
        var currentVisitId = visitIdEl ? visitIdEl.value : '';
        var titleEl = document.getElementById('formVisitTitle');

        if (titleEl) {
            if (currentVisitId && currentVisitId !== 'NEW') {
                var titleTextEdit = (typeof window.t === 'function') ? window.t('title_edit_visit') : (isEN ? 'Edit Visit' : 'แก้ไขบันทึกเยี่ยม');
                titleEl.innerHTML = '<i class="fa-solid fa-pen-to-square text-primary me-2"></i><span data-i18n="title_edit_visit">' + titleTextEdit + '</span>';
            } else {
                var titleTextAdd = (typeof window.t === 'function') ? window.t('title_add_visit') : (isEN ? 'Add Visit' : 'บันทึกเยี่ยมใหม่');
                titleEl.innerHTML = '<i class="fa-solid fa-file-circle-plus text-primary me-2"></i><span data-i18n="title_add_visit">' + titleTextAdd + '</span>';
                if (typeof window.saveFormDraft === 'function') window.saveFormDraft();
            }
        }

        // Sync Quick Time buttons, Status options, Status style & ALL 4 action button states in live Visit Form
        var qNow = document.getElementById('btnQuickNow');
        var q30 = document.getElementById('btnQuick30');
        if (qNow) qNow.innerText = isEN ? 'Now' : 'ตอนนี้';
        if (q30) q30.innerText = isEN ? '+30m' : '+30 น.';

        var optPend = document.getElementById('formOptPending');
        var optSub = document.getElementById('formOptSubmitted');
        if (optPend) optPend.text = isEN ? 'Pending' : 'ฉบับร่าง';
        if (optSub) optSub.text = isEN ? 'Submitted' : 'ส่งแล้ว';
        if (typeof window.syncVisitStatusStyle === 'function') window.syncVisitStatusStyle();

        var liveSaveBtn = document.getElementById('saveVisitBtn');
        if (liveSaveBtn) {
            var sKey = liveSaveBtn.dataset.stateKey || liveSaveBtn.dataset.mode || 'save';
            if (sKey === 'save') {
                liveSaveBtn.innerHTML = '<i class="fa-solid fa-floppy-disk me-2"></i><span data-i18n="btn_save">' + (isEN ? 'Save' : 'บันทึก') + '</span>';
            } else if (sKey === 'request_unlock') {
                liveSaveBtn.innerHTML = '<i class="fa-solid fa-unlock-keyhole me-2"></i><span>' + (isEN ? 'Request Unlock' : 'ขอปลดล็อกแก้ไข') + '</span>';
            } else if (sKey === 'pending_unlock') {
                liveSaveBtn.innerHTML = '<i class="fa-solid fa-clock me-2"></i><span>' + (isEN ? 'Pending Unlock' : 'รอแอดมินปลดล็อก') + '</span>';
            } else if (sKey === 'read_only') {
                liveSaveBtn.innerHTML = '<i class="fa-solid fa-lock me-2"></i><span>' + (isEN ? 'Read-Only' : 'ดูได้อย่างเดียว') + '</span>';
            }
        }
        if (typeof window.initUserInfo === 'function' && (!currentVisitId || currentVisitId === 'NEW')) {
            window.initUserInfo();
        }
        if (typeof window.polishVisitFormUI === 'function') window.polishVisitFormUI();
    }

    // 6. โหลด Dropdowns และคืนค่า Draft/Purpose
    if (typeof window.loadDropdowns === 'function') {
        window.loadDropdowns(false).then(function() {
            if (formView && !formView.classList.contains('d-none')) {
                var vId = document.getElementById('visitId') ? document.getElementById('visitId').value : '';
                if (vId && vId !== 'NEW') {
                    if (typeof window.openEditVisitView === 'function') window.openEditVisitView(vId); 
                } else {
                    if (typeof window.restoreFormDraft === 'function') window.restoreFormDraft('NEW');
                    if (typeof window.updatePurposeDisplayLang === 'function') window.updatePurposeDisplayLang();
                }
            }
        });
    } 

    // 7. อัปเดตตาราง และ ปฏิทิน
    if (typeof window.renderVisitTableServerSide === 'function') {
        window.renderVisitTableServerSide();
    } else if (typeof window.renderVisitTable === 'function') {
        window.renderVisitTable();
    }

    if (window.VisitManagerCache && window.VisitManagerCache.currentMainView === 'calendar') {
        if (typeof window.renderCalendarView === 'function') window.renderCalendarView(); 
    }   

    // 8. อัปเดต Sample Dropdown
    if (typeof window.refreshSampleDropdownLang === 'function') {
        window.refreshSampleDropdownLang();
    }
    if (typeof window.polishAdvFilterPanelUI === 'function') {
        window.polishAdvFilterPanelUI();
    }
    if (typeof window.polishTotModalUI === 'function') {
        window.polishTotModalUI();
    }
};

if (!window._isAppLangListenerAttached) {
    window.addEventListener('appLanguageChanged', function() {
        if (typeof window.updateLangUI === 'function') window.updateLangUI();
        if (typeof window.updatePurposeDisplayLang === 'function') window.updatePurposeDisplayLang(); // 🌟 แทรกบรรทัดนี้เพิ่มเข้าไป
    });
    window._isAppLangListenerAttached = true;
}

var appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
var btnGps = document.getElementById('btnGpsCheckin');
if (btnGps) {
    if (btnGps.classList.contains('btn-success')) {
        btnGps.innerHTML = '<i class="fa-solid fa-check fs-5"></i> <span>' + (appLang === 'en' ? 'Checked-in' : 'เช็คอินแล้ว') + '</span>';
    } else {
        btnGps.innerHTML = '<i class="fa-solid fa-crosshairs fs-5"></i> <span>' + (appLang === 'en' ? 'Get Current Location' : 'ดึงพิกัดปัจจุบัน') + '</span>';
    }
}
var noAttachmentText = document.getElementById('noAttachmentText');
if (noAttachmentText) {
    noAttachmentText.innerText = appLang === 'en' ? 'No attachments yet' : 'ยังไม่มีไฟล์แนบ';
}
 
// ==========================================
// 🎯 RENDER VISIT FILTERS ENGINE
// ========================================== 
window.renderVisitFilters = function() {
    // 🌟 สั่งปลดล็อกคลาส d-none โดยไม่ยัด Inline Style เข้าไปข่มระบบ
    var filterZone = document.getElementById('visitFilterZoneGroup') || document.getElementById('visitFilterZone');
    if (filterZone) {
        filterZone.classList.remove('d-none');
        filterZone.style.display = ''; // เคลียร์ Inline Style เก่าออกให้สะอาด
    } 
};

  window.initVisitPage = async function(forceReload) {
    if (window._isInitRunning) return;

    var formView = document.getElementById('visitFormView');
    if (formView && !formView.classList.contains('d-none')) return;

    window._isInitRunning = true; 
    window.isInitialLoading = true; 
 // 🎯 1. ฟื้นความจำตาราง + ยอดต่างๆ จาก sessionStorage
    var cachedData = sessionStorage.getItem('crm_visits_cache');
    if (cachedData) {
        try { 
            var parsed = JSON.parse(cachedData); 
            if (Array.isArray(parsed)) {
                window.globalVisits = parsed; 
            } else {
                window.globalVisits = parsed.data || [];
                window.totalVisitsCount = parsed.total || 0; 
                
                // 🚨🚨 [FIX LATEST] ดึง Array ตัวต้นฉบับกลับมา เพื่อให้ระบบเอาไปสร้าง Index ต่อได้!
                window.globalVisitProducts = parsed.visitProducts || [];
                window._visitSampleIndex = parsed.sampleIndex || {};
                // 🚨🚨 ==========================================

                // 🌟 คืนค่าให้กล่อง KPI ทันที
                if (typeof window.updateStatCards === 'function') {
                    window.updateStatCards(parsed.total, parsed.pending, parsed.submitted);
                }
            }
        } catch(e) { 
            window.globalVisits = []; 
            window.totalVisitsCount = 0; 
            window.globalVisitProducts = [];
        }
    } else {
        window.globalVisits = window.globalVisits || [];
        window.globalVisitProducts = [];
    }

    var visitViewEl = document.getElementById('visitListView');
    var mainContainer = document.getElementById('visitMainContentContainer');
    var calZone = document.getElementById('visitCalendarZone');
    var loadingCard = document.getElementById('visitTableLoading');

    var crmUser = null;
    try { crmUser = JSON.parse(sessionStorage.getItem('crmUser')); } catch(e){}
    var myRepId = crmUser ? String(crmUser.Rep_ID || crmUser.id || crmUser.User_ID || '').trim() : '';

    // 🎯 2. ใช้ globalVisits ที่รอดตายมาเป็นตัวตัดสินใจว่าต้องดึง DB ไหม
    var hasCache = (window.globalVisits && window.globalVisits.length > 0);
    var shouldFetchDB = forceReload === true ? true : !hasCache;

    if (shouldFetchDB) {
        if (loadingCard) {
            loadingCard.classList.remove('d-none');
            loadingCard.classList.add('d-flex');
            loadingCard.style.setProperty('display', 'flex', 'important');
        }
        if (mainContainer) {
            mainContainer.classList.remove('d-flex');
            mainContainer.classList.add('d-none');
            mainContainer.style.setProperty('display', 'none', 'important');
        }
        if (calZone) {
            calZone.classList.remove('d-flex');
            calZone.classList.add('d-none');
            calZone.style.setProperty('display', 'none', 'important');
        }
        if (visitViewEl) visitViewEl.classList.add('is-loading');
    } else {
        if (loadingCard) {
            loadingCard.classList.remove('d-flex');
            loadingCard.classList.add('d-none');
            loadingCard.style.setProperty('display', 'none', 'important');
        }
    }

    var domWaitCount = 0;
    while (!document.getElementById('filterVisitStatus') && domWaitCount < 20) {
        await new Promise(r => setTimeout(r, 20));
        domWaitCount++;
    }

    var loadingTitleEl = document.getElementById('loadingTitleText');
    var loadingDescEl = document.getElementById('loadingDescText');

    if (shouldFetchDB && visitViewEl) {
        if (typeof window.syncVisitLoadingText === 'function') window.syncVisitLoadingText();
    }

    try {
        if (typeof window.initUserInfo === 'function') window.initUserInfo(); 
        if (typeof window.loadDropdowns === 'function') await window.loadDropdowns(shouldFetchDB); 

        // กู้ความจำ Checkbox คืนมา
        if (typeof window.restoreVisitFilterState === 'function') window.restoreVisitFilterState();

        // 🌟 [FIX 1] THE FIX: ดึง Master Data เสมอ! (ป้องกัน F5 แล้ว Dropdown ของ Samples และ Media หาย)
        var mainTasks = [];
        if (shouldFetchDB && typeof window.loadVisits === 'function') {
            mainTasks.push(window.loadVisits(true));
        }
        
        // 📌 ถึงแม้จะอ่านจาก Cache ก็ต้องเช็กว่ามี Master Data พวกนี้โหลดไว้หรือยัง ถ้ายังให้โหลดมาด้วย
        if ((!window.globalMasterSamples || window.globalMasterSamples.length === 0) && typeof window.loadMasterSamplesList === 'function') {
            mainTasks.push(window.loadMasterSamplesList());
        }
        if (typeof window.fetchVisitFeaturesConfig === 'function') {
            mainTasks.push(window.fetchVisitFeaturesConfig());
        }
        if ((!window.globalAllMediaList || window.globalAllMediaList.length === 0) && typeof window.fetchDetailingMedia === 'function') {
            mainTasks.push(window.fetchDetailingMedia());
        }
        
        // สั่งโหลดสิ่งที่จำเป็นพร้อมกัน
        if (mainTasks.length > 0) {
            await Promise.all(mainTasks);
        }

        if (!shouldFetchDB) {
            // 🎯 กรณีมี Cache: วาดตารางทันที "ไม่แตะ Database สำหรับตารางหลัก"
            if (typeof window.renderVisitTableServerSide === 'function') window.renderVisitTableServerSide();
        }

        if (typeof window.renderVisitFilters === 'function') window.renderVisitFilters();
        else if (typeof window.setupFiltersDropdowns === 'function') window.setupFiltersDropdowns(crmUser, []);

        if (typeof window.initVisitDatePickers === 'function') window.initVisitDatePickers();
        if (typeof window.bindDoctorChangeForHistory === 'function') window.bindDoctorChangeForHistory();
        if (typeof setLanguage === 'function' && typeof currentLang !== 'undefined') setLanguage(currentLang);
        if (typeof window.syncVisitLoadingText === 'function') window.syncVisitLoadingText();
        if (typeof window.syncCxTopbarActionButtons === 'function') window.syncCxTopbarActionButtons();

    } catch(err) {
        console.error("Init Visits Failed:", err);
    } finally {
        window.isInitialLoading = false; 
        window._isInitRunning = false;  

        if (visitViewEl) visitViewEl.classList.remove('is-loading');
        
        if (loadingCard) {
            loadingCard.classList.remove('d-flex');
            loadingCard.classList.add('d-none');
            loadingCard.style.setProperty('display', 'none', 'important');
        }

        var _formOpenNow = document.getElementById('visitFormView');
        var _stayInForm = !!((_formOpenNow && !_formOpenNow.classList.contains('d-none')) || sessionStorage.getItem('returnToDocId') || sessionStorage.getItem('pendingEditVisitId'));
        if (!_stayInForm) {
            var currentMainView = (window.VisitManagerCache && window.VisitManagerCache.currentMainView) ? window.VisitManagerCache.currentMainView : 'list';
            if (typeof window.toggleMainView === 'function') window.toggleMainView(currentMainView);
        }
    }
};

var btnRef = document.getElementById('btnRefreshVisits');
if (btnRef) {
    btnRef.onclick = function() { 
        // 🎯 สั่งเคลียร์ความจำทิ้ง เพื่อบังคับดึง Database ใหม่
        sessionStorage.removeItem('crm_visits_cache');
        window.globalVisits = []; 
        window.initVisitPage(true); 
    };
}
window.loadMasterDataForVisits = async function() {
    if (!window.globalTerritories || window.globalTerritories.length === 0) {
        try {
            var terrRes = await window.supabaseClient.from('Territory').select('*').eq('Status', 'Active');
            if (!terrRes.error && terrRes.data) {
                window.globalTerritories = terrRes.data;
            }
        } catch(e) { console.error("Error loading Territories:", e); }
    }

    if (!window.globalTeams || window.globalTeams.length === 0) {
        try {
            var teamRes = await window.supabaseClient.from('Team').select('*').eq('Status', 'Active');
            if (!teamRes.error && teamRes.data) {
                window.globalTeams = teamRes.data;
            }
        } catch(e) { console.error("Error loading Teams:", e); }
    }
};

window.syncOfflineVisits = async function() {
    if (!navigator.onLine) return;
    var queue = JSON.parse(localStorage.getItem('crmOfflineQueue') || '[]');
    if (queue.length === 0) return;

    var appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
    var msgSyncing = appLang === 'en' 
        ? "🔄 Back Online: Syncing offline data to server..." 
        : "🔄 กลับมาออนไลน์: กำลังซิงค์ข้อมูลออฟไลน์ไปยังเซิร์ฟเวอร์...";

    if (window.showToast) window.showToast(msgSyncing, "info");
    
    var remainingQueue = [];
    var successCount = 0;

    for (var i = 0; i < queue.length; i++) {
        var item = queue[i];
        try {
            if (item.existingVisitId) {
                await window.supabaseClient.from('Visit_Logs').update(item.payload).eq('Visit_ID', item.existingVisitId);
                await window.supabaseClient.from('Visit_Products').delete().eq('Visit_ID', item.existingVisitId);
                await window.supabaseClient.from('Visit_Samples').delete().eq('Visit_ID', item.existingVisitId);
            } else {
                await window.supabaseClient.from('Visit_Logs').insert([item.payload]);
            }

            if (item.selectedProducts && item.selectedProducts.length > 0) {
                var vpPayload = item.selectedProducts.map(function(p) { return { Visit_ID: item.targetVisitId, Product_ID: p, Whoupdated: item.payload.Whoupdated }; });
                await window.supabaseClient.from('Visit_Products').insert(vpPayload);
            }

            if (item.samplePayloads && item.samplePayloads.length > 0) {
                await window.supabaseClient.from('Visit_Samples').insert(item.samplePayloads);
            }

            successCount++;
        } catch (err) {
            console.error("Offline sync failed for item:", item, err);
            remainingQueue.push(item);
        }
    }

    localStorage.setItem('crmOfflineQueue', JSON.stringify(remainingQueue));
    if (successCount > 0) {
        var msgSuccess = appLang === 'en' 
            ? "✅ Successfully synced " + successCount + " offline records." 
            : "✅ ซิงค์ข้อมูลออฟไลน์สำเร็จ " + successCount + " รายการ";
            
        if (window.showToast) window.showToast(msgSuccess, "success");
        if (typeof window.loadVisits === 'function') window.loadVisits(true);
    }
};

window.addEventListener('online', window.syncOfflineVisits);
setTimeout(function() { window.syncOfflineVisits(); }, 2000);

window.exportVisitsToCSV = function() {
    var appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
    var sourceData = window.filteredVisits || window.globalVisits || [];
    
    if (sourceData.length === 0) {
        var msgNoData = appLang === 'en' ? "No data to export." : "ไม่มีข้อมูลสำหรับ Export";
        if (window.showToast) window.showToast(msgNoData, "warning");
        return;
    }

    if (window.showToast) {
        window.showToast(appLang === 'en' ? "Preparing export file..." : "กำลังเตรียมไฟล์ Export...", "info");
    }

    var isSamplesEnabled = window.globalVisitConfigs && window.globalVisitConfigs.samples !== false;

    var csvContent = "\uFEFF"; 
    var headers = ["Visit Date", "Start Time", "End Time", "Rep Name", "Area / Team", "Doctor Name", "Hospital", "Products", "Purpose", "Coaching", "Status", "Details", "Insight", "Next Action"];
    
    if (isSamplesEnabled) {
        headers.splice(10, 0, "Samples / Promo Items");
    }

    csvContent += headers.join(",") + "\n";

    var escapeCsv = function(str) {
        if (str === null || str === undefined) return '""';
        var safeStr = String(str).replace(/"/g, '""').replace(/\n/g, ' ').replace(/\r/g, '');
        return '"' + safeStr + '"';
    };

    sourceData.forEach(function(v) {
        var date = v.Visit_Date || "-";
        if (date.indexOf('T') !== -1) date = date.split('T')[0];

        var sTime = v.Start_Time || "-";
        var eTime = v.End_Time || "-";
        
        var repName = v.Rep_ID || "-";
        if (window._userIndex) {
            var userObj = window._userIndex[String(v.Rep_ID).trim().toLowerCase()];
            if (userObj) repName = userObj.Rep_Name || userObj.Name || userObj.Email || v.Rep_ID;
        }

        var areaName = v.Territory_ID || "-";
        if (window.globalTerritoryList) {
            var terObj = window.globalTerritoryList.find(function(t) { return String(t.Territory_ID) === String(v.Territory_ID); });
            if (terObj) areaName = terObj.Territory || terObj.Territory_Name || v.Territory_ID;
        }
        if (areaName === v.Territory_ID && window.globalTeamList) {
            var tmObj = window.globalTeamList.find(function(t) { return String(t.Team_ID) === String(v.Territory_ID); });
            if (tmObj) areaName = tmObj.Team || tmObj.Team_Name || v.Territory_ID;
        }
        if (areaName === v.Territory_ID && window.VisitManagerCache && window.VisitManagerCache.bus) {
            var buObj = window.VisitManagerCache.bus.find(function(b) { return String(b.BU_ID || b.id) === String(v.Territory_ID); });
            if (buObj) areaName = buObj.BU_Name || buObj.BU || buObj.Name_EN || v.Territory_ID;
        }

        var docIdClean = String(v.Doc_ID || v.doc_id || v.id || '').trim().toLowerCase();
        var docObj = window._docIndex ? window._docIndex[docIdClean] : null;
        
        var docName = (typeof window.getDoctorNameByLang === 'function') ? window.getDoctorNameByLang(docObj, v.Doc_ID) : (v.Doc_ID || "-");
        var hospName = (typeof window.getHospitalNameFromDocOrVisit === 'function') ? window.getHospitalNameFromDocOrVisit(docObj, v) : "-";

        var prods = "-";
        if (v.Products_List) {
            prods = v.Products_List; 
        } else if (window._visitProdIndex) {
            var visitProds = window._visitProdIndex[String(v.Visit_ID).trim().toLowerCase()] || [];
            if (visitProds.length > 0) {
                var pNames = [];
                visitProds.forEach(function(vp) {
                    var pObj = window._prodIndex ? window._prodIndex[String(vp.Product_ID).trim().toLowerCase()] : null;
                    pNames.push(pObj ? pObj.Product : vp.Product_ID);
                });
                prods = pNames.join(", ");
            }
        }

        var purpose = (typeof window.getPurposeText === 'function') ? window.getPurposeText(v.Purpose_ID, v.Purpose) : (v.Purpose_ID || "-");

        var coachingText = v.Is_Coaching ? (appLang === 'en' ? "Yes" : "ใช่") : (appLang === 'en' ? "No" : "ไม่ใช่");

        var status = v.Status || "-";
        var details = v.Details || "-";
        var insight = v.Insight || "-";
        var nextAction = v.Next_Action || "-";

        var samplesText = "-";
        if (isSamplesEnabled) {
            var vidClean = String(v.Visit_ID || '').trim().toLowerCase();
            var sampleItems = (window._visitSampleIndex && window._visitSampleIndex[vidClean]) 
                              ? window._visitSampleIndex[vidClean] 
                              : (v.Visit_Samples || []);

            if (sampleItems && sampleItems.length > 0) {
                var smpDetails = [];
                sampleItems.forEach(function(s) {
                    var sampleName = s.Sample_ID;
                    if (window.globalMasterSamples && window.globalMasterSamples.length > 0) {
                        var masterObj = window.globalMasterSamples.find(function(m) { return String(m.Index_ID) === String(s.Sample_ID); });
                        if (masterObj) {
                            sampleName = (appLang === 'en' && masterObj.Value1) ? masterObj.Value1 : masterObj.Value;
                        }
                    }
                    smpDetails.push(sampleName + " (" + (s.Quantity || 1) + ")");
                });
                samplesText = smpDetails.join(", ");
            }
        }

        var rowData = [
            escapeCsv(date),
            escapeCsv(sTime),
            escapeCsv(eTime),
            escapeCsv(repName),
            escapeCsv(areaName),
            escapeCsv(docName),
            escapeCsv(hospName),
            escapeCsv(prods),
            escapeCsv(purpose),
            escapeCsv(coachingText)
        ];

        if (isSamplesEnabled) {
            rowData.push(escapeCsv(samplesText));
        }

        rowData.push(escapeCsv(status));
        rowData.push(escapeCsv(details));
        rowData.push(escapeCsv(insight));
        rowData.push(escapeCsv(nextAction));

        csvContent += rowData.join(",") + "\n";
    });

    var blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    var link = document.createElement("a");
    var url = URL.createObjectURL(blob);
    var exportDate = new Date().toISOString().split('T')[0];
    
    link.setAttribute("href", url);
    link.setAttribute("download", "Visit_Logs_Export_" + exportDate + ".csv");
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};

// ==========================================
// 🛡️ AUTO-SAVE DRAFT ENGINE
// ==========================================
window.visitAutosaveTimer = null;

window.collectVisitFormData = function() {
    return {
        docId: document.getElementById('visitDocId') ? document.getElementById('visitDocId').value : '',
        purpose: document.getElementById('visitPurpose') ? document.getElementById('visitPurpose').value : '',
        date: document.getElementById('visitDate') ? document.getElementById('visitDate').value : '',
        startTime: document.getElementById('visitStartTime') ? document.getElementById('visitStartTime').value : '',
        endTime: document.getElementById('visitEndTime') ? document.getElementById('visitEndTime').value : '',
        details: document.getElementById('visitDetails') ? document.getElementById('visitDetails').value : '',
        insight: document.getElementById('visitInsight') ? document.getElementById('visitInsight').value : '',
        nextAction: document.getElementById('visitNextAction') ? document.getElementById('visitNextAction').value : '',
        isCoaching: document.getElementById('visitIsCoaching') ? document.getElementById('visitIsCoaching').checked : false
    };
};

window.triggerVisitAutosave = function() {
    clearTimeout(window.visitAutosaveTimer);
    
    window.visitAutosaveTimer = setTimeout(function() {
        const isFormVisible = document.getElementById('visitFormView') && !document.getElementById('visitFormView').classList.contains('d-none');
        const isEditMode = document.getElementById('visitId') && document.getElementById('visitId').value !== "";
        
        if (isFormVisible && !isEditMode) {
            const formData = window.collectVisitFormData();
            if (!formData.docId && !formData.details && !formData.insight && !formData.nextAction) return;

            localStorage.setItem('crm_visit_autosave', JSON.stringify(formData));
            
            const btnSave = document.getElementById('saveVisitBtn');
            if (btnSave && !btnSave.innerHTML.includes('Auto-saved')) {
                const originalHTML = btnSave.innerHTML;
                var _asLbl = (typeof window.getCurrentAppLang === 'function' && window.getCurrentAppLang() === 'th') ? 'บันทึกร่างแล้ว' : 'Auto-saved';
                btnSave.innerHTML = '<i class="fa-solid fa-cloud-arrow-up me-2"></i>' + _asLbl;
                setTimeout(() => { btnSave.innerHTML = originalHTML; }, 2000);
            }
        }
    }, 1500); 
};

window.attachAutosaveListeners = function() {
    const form = document.getElementById('visitForm');
    if (form && !form.hasAttribute('data-autosave-attached')) {
        form.addEventListener('input', window.triggerVisitAutosave);
        form.addEventListener('change', window.triggerVisitAutosave);
        form.setAttribute('data-autosave-attached', 'true');
    }
};

 window.checkAndRestoreAutosave = function() {
    const savedDataStr = localStorage.getItem('crm_visit_autosave');
    if (savedDataStr) {
        try {
            const savedData = JSON.parse(savedDataStr);
            if (!savedData.docId && !savedData.details && !savedData.insight && !savedData.nextAction) return;

            var appLang = window.getCurrentAppLang ? window.getCurrentAppLang() : 'en';
            var msg = appLang === 'en' 
                ? "You have an unsaved draft. Do you want to restore it?" 
                : "พบข้อมูลฟอร์มที่พิมพ์ค้างไว้รอบที่แล้ว ต้องการกู้คืนหรือไม่?";
            
            // 🌟 เรียกใช้ customConfirm แทน confirm()
            window.customConfirm(
                msg, 
                // 🟢 ฟังก์ชันนี้จะทำงานเมื่อผู้ใช้กด "ตกลง (Restore)"
                function() {
                    if (savedData.docId) {
                         const docSelect = document.getElementById('visitDocId');
                         if(docSelect && docSelect.tomselect) docSelect.tomselect.setValue(savedData.docId);
                         else if(docSelect) docSelect.value = savedData.docId;
                    }
                    if (savedData.purpose) document.getElementById('visitPurpose').value = savedData.purpose;
                    if (savedData.date) document.getElementById('visitDate').value = savedData.date;
                    if (savedData.startTime) document.getElementById('visitStartTime').value = savedData.startTime;
                    if (savedData.endTime) document.getElementById('visitEndTime').value = savedData.endTime;
                    if (savedData.details) document.getElementById('visitDetails').value = savedData.details;
                    if (savedData.insight) document.getElementById('visitInsight').value = savedData.insight;
                    if (savedData.nextAction) document.getElementById('visitNextAction').value = savedData.nextAction;
                    if (savedData.isCoaching !== undefined) document.getElementById('visitIsCoaching').checked = savedData.isCoaching;
                    
                    if (window.showToast) window.showToast(appLang === 'en' ? "Draft restored successfully." : "กู้คืนข้อมูลสำเร็จ", "success");
                },
                appLang === 'en' ? "Restore Draft" : "กู้คืนข้อมูลร่าง", 
                appLang === 'en' ? "Restore" : "กู้คืน", 
                appLang === 'en' ? "Discard" : "ทิ้งข้อมูล"
            );

            // 🔴 ดักจับการกดปุ่ม "ทิ้งข้อมูล (Cancel)" เพื่อเคลียร์ข้อมูลขยะ
            setTimeout(function() {
                var cancelBtn = document.getElementById('premiumConfirmCancelBtn');
                if (cancelBtn) {
                    cancelBtn.onclick = function() {
                        localStorage.removeItem('crm_visit_autosave');
                    };
                }
            }, 100);

        } catch(e) {}
    }
};
 
 // ==========================================
// 🔍 LAST VISIT HISTORY ENGINE
// ==========================================
window.setLastVisitHistoryModalState = function(hasHistory, emptyMsg) {
    const historyBox = document.getElementById('lastVisitHistoryBox');
    if (!historyBox) return;
    historyBox.classList.remove('d-none');
    const innerCard = historyBox.querySelector('.card');
    let emptyBox = document.getElementById('cxNoLastVisitBox');
    if (!emptyBox) {
        emptyBox = document.createElement('div');
        emptyBox.id = 'cxNoLastVisitBox';
        emptyBox.className = 'cx-hist-empty-box d-none';
        historyBox.appendChild(emptyBox);
    }
    if (hasHistory) {
        if (innerCard) innerCard.classList.remove('d-none');
        emptyBox.classList.add('d-none');
    } else {
        if (innerCard) innerCard.classList.add('d-none');
        const appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
        const fallbackMsg = (appLang === 'en')
            ? 'No previous submitted visit found for this doctor.'
            : 'ยังไม่มีประวัติการเข้าพบที่ส่งแล้วของแพทย์ท่านนี้';
        emptyBox.innerHTML =
            '<div class="cx-hist-empty-ic"><i class="fa-regular fa-calendar-xmark"></i></div>' +
            '<div class="cx-hist-empty-txt">' + (emptyMsg || fallbackMsg) + '</div>';
        emptyBox.classList.remove('d-none');
    }
};

window.fetchLastVisitHistory = async function(docId) {
    const historyBox = document.getElementById('lastVisitHistoryBox');
    if (!historyBox) return;
    const appLangInit = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';

    if (!docId) {
        window.setLastVisitHistoryModalState(false, appLangInit === 'en'
            ? 'Please select a doctor first to view previous visit history.'
            : 'กรุณาเลือกชื่อแพทย์ก่อนเพื่อดูประวัติการเข้าพบล่าสุด');
        return;
    }

    try {
        const currentVisitId = document.getElementById('visitId') ? document.getElementById('visitId').value : '';
        
        let query = window.supabaseClient
            .from('Visit_Logs')
            .select('Visit_Date, Details, Insight, Next_Action, Status')
            .eq('Doc_ID', docId)
            .eq('Status', 'Submitted')
            .order('Visit_Date', { ascending: false });

        if (currentVisitId && currentVisitId !== 'NEW') {
            query = query.neq('Visit_ID', currentVisitId);
        }

        const { data, error } = await query.limit(1);

        if (error) throw error;

        if (data && data.length > 0) {
            const lastVisit = data[0];
            const appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
            
            let formattedDate = '-';
            let relativeTimeStr = '';
            
            if (lastVisit.Visit_Date) {
                const lastDateObj = new Date(lastVisit.Visit_Date);
                
                // 🌟 [FIX 1] ปรับ Format วันที่ให้เป็น DD/MM/YYYY ตามมาตรฐานฟอร์มหลัก
                formattedDate = (typeof formatToDDMMYYYY === 'function') ? formatToDDMMYYYY(lastVisit.Visit_Date) : lastVisit.Visit_Date.split('T')[0];

                const today = new Date();
                today.setHours(0,0,0,0);
                const lastDateCompare = new Date(lastDateObj);
                lastDateCompare.setHours(0,0,0,0);
                
                const diffTime = today - lastDateCompare;
                const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
                
                // 🌟 [FIX 2] แก้ไข Grammar (Singular/Plural) ให้ถูกต้องเป๊ะๆ
                if (diffDays >= 0) {
                    if (diffDays === 0) {
                        relativeTimeStr = appLang === 'en' ? 'Today' : 'วันนี้';
                    } else if (diffDays === 1) {
                        relativeTimeStr = appLang === 'en' ? 'Yesterday' : 'เมื่อวาน';
                    } else if (diffDays < 7) {
                        relativeTimeStr = appLang === 'en' ? `${diffDays} days ago` : `${diffDays} วันที่แล้ว`;
                    } else if (diffDays < 30) {
                        var w = Math.floor(diffDays / 7);
                        relativeTimeStr = appLang === 'en' ? `${w} week${w > 1 ? 's' : ''} ago` : `${w} สัปดาห์ที่แล้ว`;
                    } else if (diffDays < 365) {
                        var m = Math.floor(diffDays / 30);
                        relativeTimeStr = appLang === 'en' ? `${m} month${m > 1 ? 's' : ''} ago` : `${m} เดือนที่แล้ว`;
                    } else {
                        var y = Math.floor(diffDays / 365);
                        relativeTimeStr = appLang === 'en' ? `${y} year${y > 1 ? 's' : ''} ago` : `${y} ปีที่แล้ว`;
                    }
                }
            }
            
            const dateBadge = document.getElementById('lastVisitDateBadge');
            const visitDateInput = document.getElementById('visitDate');
            const currentSelectedDate = visitDateInput ? new Date(visitDateInput.value) : new Date();
            currentSelectedDate.setHours(0,0,0,0);
            const lastVisitDateObj = new Date(lastVisit.Visit_Date);
            lastVisitDateObj.setHours(0,0,0,0);

            if (dateBadge) {
                const displayText = relativeTimeStr ? `${formattedDate} (${relativeTimeStr})` : formattedDate;
                
                // 🌟 [Premium UI] ปรับป้ายให้ขอบมนแบบแคปซูล และใช้สี Soft (Subtle) เพื่อความหรูหรา
                if (lastVisitDateObj > currentSelectedDate) {
                    dateBadge.className = 'badge bg-warning-subtle text-warning-emphasis border border-warning-subtle shadow-sm px-3 py-2 rounded-pill';
                    var warnText = appLang === 'en' ? 'Backdated' : 'บันทึกย้อนหลัง';
                    dateBadge.innerHTML = `<i class="fa-solid fa-clock-rotate-left me-1"></i> ${displayText} <span class="ms-1 text-danger fw-bold">[${warnText}]</span>`;
                } else {
                    dateBadge.className = 'badge bg-primary-subtle text-primary-emphasis border border-primary-subtle shadow-sm px-3 py-2 rounded-pill';
                    dateBadge.innerHTML = `<i class="fa-solid fa-calendar-check me-1"></i> ${displayText}`;
                }
            }
            
            let detailsText = lastVisit.Details || '-';
            if (lastVisit.Insight) detailsText += ` (Insight: ${lastVisit.Insight})`;
            
            document.getElementById('lastVisitDetails').innerText = detailsText;
            document.getElementById('lastVisitNextAction').innerText = lastVisit.Next_Action || '-';

            window.setLastVisitHistoryModalState(true);
        } else {
            window.setLastVisitHistoryModalState(false);
        }
    } catch (err) {
        console.error("Error fetching last visit:", err);
        window.setLastVisitHistoryModalState(false);
    }
};

window.bindDoctorChangeForHistory = function() {
    const docSelect = document.getElementById('visitDocId');
    if (docSelect && !docSelect.hasAttribute('data-history-attached')) {
        docSelect.addEventListener('change', function(e) {
            window.fetchLastVisitHistory(e.target.value);
        });
        docSelect.setAttribute('data-history-attached', 'true');
    }
};

 

window.fpStartInstance = null;
window.fpEndInstance = null;

 window.initVisitDatePickers = function() {
  var appLang = window.getCurrentAppLang();
  var isEN = appLang === 'en';
  var localeConfig = isEN ? 'default' : flatpickr.l10ns.th;
  var placeholderText = isEN ? 'dd/mm/yyyy' : 'วว/ดด/ปปปป';

  var startEl = document.getElementById('filterStartDate');
  var endEl = document.getElementById('filterEndDate');
  var formDateEl = document.getElementById('visitDate');

  // 🌟 เพิ่มตัวแปรอ้างอิง Element วันที่ของ TOT Modal
  var totStartEl = document.getElementById('totStartDate');
  var totEndEl = document.getElementById('totEndDate');

  if (window.fpStartInstance) window.fpStartInstance.destroy();
  if (window.fpEndInstance) window.fpEndInstance.destroy();

  var commonConfig = {
    dateFormat: "Y-m-d",
    altInput: true,
    altFormat: "d/m/Y", 
    locale: localeConfig,
    allowInput: false,
    onChange: function(selectedDates, dateStr) {
      // 🌟 1. เช็กว่าถ้ามีค่าวันที่ ให้โชว์ปุ่มกากบาท
      var clearBtn = document.getElementById('btnClearDateFilter');
      if (clearBtn) {
          if (dateStr) clearBtn.classList.remove('d-none');
          else clearBtn.classList.add('d-none');
      }

      // 🌟 2. โหลดข้อมูลตาราง
      if (window._isClearingFilters) return;
      if (typeof window.filterVisits === 'function') window.filterVisits();
    }
  };

  if (startEl && endEl) {
    startEl.placeholder = placeholderText;
    endEl.placeholder = placeholderText;
    window.fpStartInstance = flatpickr(startEl, commonConfig);
    window.fpEndInstance = flatpickr(endEl, commonConfig);
  }

  // 🌟 เพิ่มการผูก Flatpickr ให้ช่องวันที่ในหน้าฟอร์ม (#visitDate)
  if (formDateEl) {
    if (window.fpFormDateInstance) window.fpFormDateInstance.destroy();
    window.fpFormDateInstance = flatpickr(formDateEl, {
      dateFormat: "Y-m-d",
      altInput: true,
      altFormat: "d/m/Y",
      locale: localeConfig,
      allowInput: false,
      onChange: function() {
        if (typeof window.saveFormDraft === 'function') window.saveFormDraft();
      }
    });
  }

  // 🌟 [อัปเดตใหม่]: ผูก Flatpickr ให้กับช่องวันที่ Start Date & End Date ของ TOT Modal (#totStartDate, #totEndDate)
  var totConfig = {
    dateFormat: "Y-m-d",
    altInput: true,
    altFormat: "d/m/Y", // 👈 บังคับโชว์หน้าจอเป็น DD/MM/YYYY ให้ตรงกับ Visit Form
    locale: localeConfig,
    allowInput: false
  };

  if (totStartEl) {
    if (window.fpTotStartInstance) window.fpTotStartInstance.destroy();
    totStartEl.placeholder = placeholderText;
    window.fpTotStartInstance = flatpickr(totStartEl, totConfig);
  }

  if (totEndEl) {
    if (window.fpTotEndInstance) window.fpTotEndInstance.destroy();
    totEndEl.placeholder = placeholderText;
    window.fpTotEndInstance = flatpickr(totEndEl, totConfig);
  }
};


// 🌟 ฟังก์ชันแปลงวันที่ให้เป็น DD/MM/YYYY (วัน/เดือน/ปี)
function formatToDDMMYYYY(dateString) {
    if (!dateString) return "-";
    var d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString; // ถ้าไม่ใช่วันที่ให้คืนค่าเดิมกลับไป
    
    var day = ("0" + d.getDate()).slice(-2);
    var month = ("0" + (d.getMonth() + 1)).slice(-2);
    var year = d.getFullYear();
    
    return day + "/" + month + "/" + year; 
}
// ==========================================
// 🎁 SAMPLES & PROMO ITEMS ENGINE (NO DUPLICATE & NO EMPTY ROWS)
// ==========================================

window.globalMasterSamples = [];

window.loadMasterSamplesList = async function() {
    try {
        const { data: typeData, error: typeErr } = await window.supabaseClient
            .from('IndexType')
            .select('IndexType_ID, Name');

        if (typeErr) throw typeErr;

        const sampleType = (typeData || []).find(t => {
            const name = (t.Name || '').toLowerCase().trim();
            return name === 'samples' || name === 'sample' || name === 'promo item' || name === 'samples & promo items';
        });

        if (sampleType) {
            const { data: indexData, error: idxErr } = await window.supabaseClient
                .from('Index')
                .select('Index_ID, Value, Value1')
                .eq('IndexType_ID', sampleType.IndexType_ID)
                .order('Value', { ascending: true });

            if (!idxErr && indexData) {
                window.globalMasterSamples = indexData;
            }
        }
    } catch (e) {
        console.error("Error loading samples from Index table:", e);
    }
};

window.getSamplesData = function() {
    const container = document.getElementById('sampleItemsContainer');
    if (!container) return [];

    const rows = container.querySelectorAll('.sample-item-row');
    const samples = [];

    rows.forEach(row => {
        const selectEl = row.querySelector('.sample-id-select');
        const qtyEl = row.querySelector('.sample-qty');

        if (selectEl && selectEl.value) {
            samples.push({
                sample_id: selectEl.value,
                quantity: qtyEl ? parseInt(qtyEl.value, 10) || 1 : 1
            });
        }
    });

    return samples;
};

window.renderAllSampleDropdowns = function() {
    const allSelects = document.querySelectorAll('#sampleItemsContainer .sample-id-select');
    
    const selectedIds = Array.from(allSelects)
        .map(select => select.value)
        .filter(val => val !== '');

    var btnEN = document.getElementById('btnLangEN');
    var isEN = btnEN && btnEN.classList.contains('btn-primary');
    var placeholderText = isEN ? '-- Select Sample / Promo Item --' : '-- เลือกสินค้าตัวอย่าง / Promo --';

    allSelects.forEach(currentSelect => {
        const currentValue = currentSelect.value;
        let optionsHTML = `<option value="">${placeholderText}</option>`;

        if (window.globalMasterSamples && window.globalMasterSamples.length > 0) {
            window.globalMasterSamples.forEach(item => {
                const itemIdStr = String(item.Index_ID);
                const displayName = (isEN && item.Value1) ? item.Value1 : item.Value;
                const isCurrentSelected = itemIdStr === String(currentValue);

                if (isCurrentSelected || !selectedIds.includes(itemIdStr)) {
                    const selectedAttr = isCurrentSelected ? 'selected' : '';
                    optionsHTML += `<option value="${itemIdStr}" ${selectedAttr}>${displayName}</option>`;
                }
            });
        }

        currentSelect.innerHTML = optionsHTML;
    });
};

 window.addSampleRow = function(sampleId = '', qty = 1) {
    const container = document.getElementById('sampleItemsContainer');
    const noText = document.getElementById('noSampleText');
    if (noText) noText.style.display = 'none';

    // 🌟 ใส่เลขสุ่มเพิ่ม ป้องกัน ID แถวซ้ำกัน
    const rowId = 'sampleRow_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
    var btnEN = document.getElementById('btnLangEN');
    var isEN = btnEN && btnEN.classList.contains('btn-primary');

    // 🌟 เติมคลาส btn-delete-sample กลับเข้าไปที่ปุ่มถังขยะ เพื่อให้ฟังก์ชันล็อกสิทธิ์สั่งซ่อนได้
    const rowHTML = `
        <div class="d-flex align-items-center gap-2 sample-item-row cx-sample-row mb-2" id="${rowId}">
            <div class="flex-grow-1">
                <select class="form-select sample-id-select cx-sample-select" onchange="window.handleSampleSelectChange(this)" required>
                </select>
            </div>
            <div style="width: 88px;">
                <input type="number" class="form-control text-center sample-qty cx-sample-qty" placeholder="${isEN ? 'Qty' : 'จำนวน'}" min="1" value="${qty}">
            </div>
            <div>
                <button type="button" class="btn btn-delete-sample cx-sample-del-btn d-flex align-items-center justify-content-center" onclick="document.getElementById('${rowId}').remove(); window.handleSampleRowRemoved();" title="${isEN ? 'Remove' : 'ลบ'}">
                    <i class="fa-regular fa-trash-can"></i>
                </button>
            </div>
        </div>
    `;
    
    container.insertAdjacentHTML('beforeend', rowHTML);

    // 🌟 1. FIX: ต้องสั่งสร้าง <option> ของ Dropdown ก่อน!
    window.renderAllSampleDropdowns();

    // 🌟 2. FIX: พอมันมี <option> แล้ว ค่อยจับยัดค่าลงไป
    if (sampleId) {
        const newSelect = container.querySelector(`#${rowId} .sample-id-select`);
        if (newSelect) {
            newSelect.value = sampleId;
            window.renderAllSampleDropdowns(); // อัปเดตเพื่อซ่อนตัวเลือกนี้ออกจากแถวอื่น
        }
    }
};

window.handleSampleSelectChange = function(selectEl) {
    window.renderAllSampleDropdowns();
    if (typeof window.updateFeatureButtonIndicators === 'function') {
        window.updateFeatureButtonIndicators(null);
    }
};

window.handleSampleRowRemoved = function() {
    window.checkEmptySamples();
    window.renderAllSampleDropdowns();
    if (typeof window.updateFeatureButtonIndicators === 'function') {
        window.updateFeatureButtonIndicators(null);
    }
};

window.refreshSampleDropdownLang = function() {
    window.renderAllSampleDropdowns();
};

window.checkEmptySamples = function() {
    const container = document.getElementById('sampleItemsContainer');
    const noText = document.getElementById('noSampleText');
    const rows = container ? container.querySelectorAll('.sample-item-row') : [];
    if (rows.length === 0 && noText) noText.style.display = 'block';
};

window.cleanEmptySampleRows = function() {
    const container = document.getElementById('sampleItemsContainer');
    if (!container) return;

    const rows = container.querySelectorAll('.sample-item-row');
    rows.forEach(row => {
        const selectEl = row.querySelector('.sample-id-select');
        if (selectEl && !selectEl.value) {
            row.remove();
        }
    });

    window.checkEmptySamples();
    window.renderAllSampleDropdowns();
    if (typeof window.updateFeatureButtonIndicators === 'function') {
        window.updateFeatureButtonIndicators(null);
    }
};

window.collectVisitSamplesPayload = function(visitId, whoUpdated) {
    const validSamples = window.getSamplesData();
    return validSamples.map(item => ({
        Visit_ID: visitId,
        Sample_ID: item.sample_id,
        Quantity: item.quantity,
        Whoupdated: whoUpdated,
        Whenupdated: new Date().toISOString()
    }));
};

window._activeSampleFetch = null;
window.loadVisitSamplesForEdit = async function(visitId) {
    if (window._activeSampleFetch === visitId) return; // 🌟 ป้องกันการดึงข้อมูลซ้ำซ้อน
    window._activeSampleFetch = visitId;

    const container = document.getElementById('sampleItemsContainer');
    if (!container) { window._activeSampleFetch = null; return; }
    
    var appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
    container.innerHTML = '<div class="text-muted small text-center italic" id="noSampleText">' + (appLang === 'en' ? 'No samples issued (Click "Add Item")' : 'ไม่มีการจ่ายสินค้าตัวอย่าง (กดปุ่ม "เพิ่มรายการ")') + '</div>';

    try {
        const { data, error } = await window.supabaseClient
            .from('Visit_Samples')
            .select('Sample_ID, Quantity')
            .eq('Visit_ID', visitId);

        if (!error && data && data.length > 0) {
            data.forEach(item => {
                window.addSampleRow(item.Sample_ID, item.Quantity);
            });
            // ไม่ต้อง renderAllSampleDropdowns ซ้ำ เพราะ addSampleRow จัดการให้แล้ว
            
            // 🌟 สั่งอัปเดตปุ่มให้เป็นสีเขียว หลังจากที่โหลดข้อมูลเสร็จ
            if (typeof window.updateFeatureButtonIndicators === 'function') {
                window.updateFeatureButtonIndicators(null);
            }
        }

        // 🌟 [FIX] ดักจับสิทธิ์ Read-Only หลังจากโหลด Data เสร็จ
        var btnSave = document.getElementById('saveVisitBtn');
        if (btnSave && btnSave.dataset.mode === 'disabled' && typeof window.setFormComponentsReadOnly === 'function') {
            window.setFormComponentsReadOnly(true);
        }

    } catch (e) {
        console.error("Error loading Visit_Samples:", e);
    } finally {
        window._activeSampleFetch = null; // ปลดล็อก
    }
};

document.addEventListener('DOMContentLoaded', function() {
    const samplesModalEl = document.getElementById('samplesDrawerModal');
    if (samplesModalEl) {
        samplesModalEl.addEventListener('hidden.bs.modal', function () {
            window.cleanEmptySampleRows();
        });
    }
});

// 🌟 1. ฟังก์ชันเวลากดคลิกที่กล่อง KPI  
window.clickStatCard = function(status) {
    if (window.cxColFilters && window.cxColFilters.visits) {
        window.cxColFilters.visits.status = [];
        if (window._cxColFilterLabels && window._cxColFilterLabels.visits) delete window._cxColFilterLabels.visits.status;
    }
    if (typeof window.syncCxHeaderIndicators === 'function') window.syncCxHeaderIndicators('visits');
    if (window.tomSelectStatusInstance) {
        window.tomSelectStatusInstance.setValue(status, true); 
    } else {
        var statusEl = document.getElementById('filterVisitStatus');
        if (statusEl) statusEl.value = status;
    }

    if (typeof window.updateStatCardActiveUI === 'function') {
        window.updateStatCardActiveUI(status);
    }
    if (typeof window.syncVisitResetBtn === 'function') window.syncVisitResetBtn();

    var currentMainView = (window.VisitManagerCache && window.VisitManagerCache.currentMainView) 
        ? window.VisitManagerCache.currentMainView 
        : 'list';

    window.currentPage = 1;
    if (typeof window.loadVisits === 'function') {
        // ส่ง flag isBackground = true ไปถ้าอยู่หน้า calendar เพื่อไม่ให้ขึ้นหน้าจอ Loading
        var isBg = (currentMainView === 'calendar');
        window.loadVisits(true, isBg);
    }
};

// 🌟 2. ฟังก์ชันสลับสี Active ของกล่อง KPI
window.updateStatCardActiveUI = function(status) {
    // หากล่องผ่าน ID ของตัวเลขที่อยู่ด้านใน
    var elTotal = document.getElementById('statTotalVisits') ? document.getElementById('statTotalVisits').closest('.kpi-card-elevated') : null;
    var elPending = document.getElementById('statPendingVisits') ? document.getElementById('statPendingVisits').closest('.kpi-card-elevated') : null;
    var elSubmitted = document.getElementById('statSubmittedVisits') ? document.getElementById('statSubmittedVisits').closest('.kpi-card-elevated') : null;

    // เคลียร์คลาส active เก่าออกให้หมด
    if (elTotal) elTotal.classList.remove('active-total');
    if (elPending) elPending.classList.remove('active-pending');
    if (elSubmitted) elSubmitted.classList.remove('active-submitted');

    // เติมคลาส active ให้กล่องที่ตรงกับสถานะปัจจุบัน
    if (!status || status === '') {
        if (elTotal) elTotal.classList.add('active-total');
    } else if (status === 'Pending') {
        if (elPending) elPending.classList.add('active-pending');
    } else if (status === 'Submitted') {
        if (elSubmitted) elSubmitted.classList.add('active-submitted');
    }
};

// 🌟 1. ตัวแปรและฟังก์ชันสำหรับรับค่าจาก Dropdown ปฏิทิน
window.currentCalendarRepFilter = '';

window.changeCalendarRepFilter = function(repId) {
    window.currentCalendarRepFilter = repId;
    if (typeof window.renderCalendarView === 'function') {
        window.renderCalendarView(); // สั่งวาดปฏิทินใหม่เมื่อเลือกชื่อ
    }
};

 
// ==========================================
// 🔍 SMART AUTO-SEARCH & CLEAR ENGINE FOR IPAD (FIXED LOST FOCUS)
// ==========================================
window.searchDebounceTimer = null;

window.handleSearchInput = function(inputEl) {
    var clearBtn = document.getElementById('btnClearSmartSearch');
    var val = inputEl ? inputEl.value : '';

    // แสดง/ซ่อน ปุ่ม (x) ล้างข้อความ
    if (clearBtn) {
        if (val.trim().length > 0) {
            clearBtn.classList.remove('d-none');
        } else {
            clearBtn.classList.add('d-none');
        }
    }

    if (typeof window.syncVisitResetBtn === 'function') window.syncVisitResetBtn();

    // หน่วงเวลา 500ms ป้องกันการค้นหารัวขณะกำลังพิมพ์
    clearTimeout(window.searchDebounceTimer);
    window.searchDebounceTimer = setTimeout(function() {
        window.currentPage = 1;
        if (typeof window.loadVisits === 'function') {
            // 🌟 ส่ง flag isBackground = true เพื่อไม่ให้หน้าจอเปิดตัว Loading มาบังจน Lost Focus
            window.loadVisits(true, true);
        }
    }, 500);
};

 
// ==========================================
// 📄 PAGINATION CONTROLS ENGINE
// ==========================================
window.renderPaginationControls = function(totalPages) {
  if (typeof window.renderGlobalPagination === 'function') {
    window.renderGlobalPagination('visitPagination', window.currentPage, totalPages, 'goToPage');
  }
};

// ==========================================
// 🧑‍🏫 COACHING DROPDOWN RENDER
// ==========================================
 window.renderCoachDropdown = function() {
    var coachSelect = document.getElementById('visitCoachRepId');
    if (!coachSelect) return;

    var crmUser = null; 
    try { crmUser = JSON.parse(sessionStorage.getItem('crmUser')); } catch(e){}
    
    var myRepId = crmUser ? String(crmUser.Rep_ID || crmUser.id || '').trim() : '';
    var myRole = crmUser ? String(crmUser.Role || crmUser.role || '').toUpperCase().trim() : '';
    var myBuId = crmUser ? String(crmUser.BU_ID || crmUser.BU || '').trim().toLowerCase() : '';
    var myTeamId = crmUser ? String(crmUser.Team_ID || crmUser.Team || '').trim().toLowerCase() : '';
    var myTerrId = crmUser ? String(crmUser.Territory_ID || crmUser.Territory || '').trim().toLowerCase() : '';

    // 🎯 [Fix 1]: ถ้า Sales ไม่มี Team_ID ใน User Profile ให้เอา Territory ไปเทียบหา Team ให้อัตโนมัติ!
    if (!myTeamId && myTerrId) {
        var terrList = window.globalTerritoryList || (window.VisitManagerCache ? window.VisitManagerCache.territories : []) || [];
        var matchedTer = terrList.find(function(t) { return String(t.Territory_ID || t.id || t.Territory || '').trim().toLowerCase() === myTerrId; });
        if (matchedTer) {
            myTeamId = String(matchedTer.Team_ID || matchedTer.Team || '').trim().toLowerCase();
        }
    }

    var isProductManager = myRole.indexOf('PRODUCT MANAGER') !== -1 || myRole === 'PM';
    var isBuHead = !isProductManager && (myRole.indexOf('BU') !== -1 || myRole.indexOf('HEAD') !== -1);
    var isManager = !isProductManager && !isBuHead && (myRole.indexOf('MANAGER') !== -1 || myRole.indexOf('LEAD') !== -1);
    var isSales = !isProductManager && !isBuHead && !isManager && myRole.indexOf('ADMIN') === -1;

    var appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'en';
    var placeholder = appLang === 'en' ? '- Select Coach -' : '- เลือกผู้ร่วมเยี่ยม -';
    
    var oldVal = coachSelect.value;
    var html = '<option value="">' + placeholder + '</option>';
    
    if (window.globalUsersList && window.globalUsersList.length > 0) {
        window.globalUsersList.forEach(function(u) {
            var uId = String(u.Rep_ID || u.User_ID || u.id || '').trim();
            if (!uId || uId === myRepId) return;

            // 🎯 [Fix 2]: กรองเอาเฉพาะคนที่ Status = "Active" มาแสดงให้เลือกเท่านั้น
            var uStatus = String(u.Status || u.status || 'Active').trim().toLowerCase();
            if (uStatus !== 'active') return;

            var uRoleStr = String(u.Role || u.role || '').toUpperCase().trim();
            var uBuId = String(u.BU_ID || u.BU || '').trim().toLowerCase();
            var uTeamId = String(u.Team_ID || u.Team || '').trim().toLowerCase();
            var uTerrId = String(u.Territory_ID || u.Territory || '').trim().toLowerCase(); // <-- ดึง Territory ของคนในลิสต์มาด้วย

            // 🎯 [Fix 3]: ถ้า Manager/รายชื่อคนอื่น ไม่มี Team ให้ไปแอบดูจาก Territory แทน
            if (!uTeamId && uTerrId) {
                var uTerrList = window.globalTerritoryList || (window.VisitManagerCache ? window.VisitManagerCache.territories : []) || [];
                var uMatchedTer = uTerrList.find(function(t) { return String(t.Territory_ID || t.id || t.Territory || '').trim().toLowerCase() === uTerrId; });
                if (uMatchedTer) {
                    uTeamId = String(uMatchedTer.Team_ID || uMatchedTer.Team || '').trim().toLowerCase();
                }
            }

            var uIsPM = uRoleStr.indexOf('PRODUCT MANAGER') !== -1 || uRoleStr === 'PM';
            var uIsBuHead = uRoleStr.indexOf('BU') !== -1 || uRoleStr.indexOf('HEAD') !== -1;
            var uIsManager = !uIsBuHead && !uIsPM && (uRoleStr.indexOf('MANAGER') !== -1 || uRoleStr.indexOf('LEAD') !== -1);

            var shouldInclude = false;

            if (isSales) {
                if (uIsManager && uTeamId === myTeamId) shouldInclude = true;
                if (uIsBuHead && uBuId === myBuId) shouldInclude = true;
                if (uIsPM) shouldInclude = true;
            } else if (isBuHead) {
                if (uIsBuHead) shouldInclude = true;
            } else if (isProductManager) {
                if (uIsBuHead) shouldInclude = true;
                if (uIsManager) shouldInclude = true;
                if (uIsPM) shouldInclude = true;
            } else if (isManager) {
                if (uIsBuHead) shouldInclude = true;
                if (uIsPM) shouldInclude = true;
                if (uIsManager) shouldInclude = true;
            } else {
                shouldInclude = true; // Admin เห็นหมด
            }

            if (shouldInclude) {
                var uName = u.Rep_Name || u.Name || u.Email || uId;
                var roleBadge = u.Role ? ' (' + u.Role + ')' : '';
                html += '<option value="' + uId + '"> ' + uName + roleBadge + '</option>';
            }
        });
    }
    coachSelect.innerHTML = html;
    if (oldVal) coachSelect.value = oldVal;
};

 // 🎯 ฟังก์ชันอัปเดตแผนที่ Google Maps ในหน้าต่าง GPS
window.updateGpsMapUI = function(lat, lng) {
    var mapContainer = document.getElementById('gpsMapContainer');
    var mapIframe = document.getElementById('gpsMapIframe');
    var btnOpenMap = document.getElementById('btnOpenGoogleMaps');

    if (lat && lng) {
        // ใช้ Google Maps Embed API แบบฝังหมุด
        var mapUrl = 'https://maps.google.com/maps?q=' + lat + ',' + lng + '&t=&z=16&ie=UTF8&iwloc=&output=embed';
        var externalUrl = 'https://www.google.com/maps?q=' + lat + ',' + lng;

        if (mapIframe) mapIframe.src = mapUrl;
        if (mapContainer) mapContainer.classList.remove('d-none');
        
        if (btnOpenMap) {
            btnOpenMap.href = externalUrl;
            btnOpenMap.classList.remove('d-none');
        }
    } else {
        if (mapIframe) mapIframe.src = '';
        if (mapContainer) mapContainer.classList.add('d-none');
        if (btnOpenMap) {
            btnOpenMap.href = '#';
            btnOpenMap.classList.add('d-none');
        }
    }
}; 
 
 // 🌟 ฟังก์ชันใหม่: ดึงรายชื่อหมอตามสิทธิ์ (รองรับ PM แบบสืบจาก Product และ Admin แบบดึงทะลุ 1,000)
window.fetchDoctorsByRole = async function(crmUser) {
    var sb = window.supabaseClient || window.supabase;
    if (!sb) return;

    var userRole = crmUser ? String(crmUser.Role || crmUser.role || '').toUpperCase().trim() : '';
    var adminRoles = ['ADMIN', 'STAFF', 'DIRECTOR', 'EXECUTIVE', 'SYSTEM ADMIN'];
    var isGlobalViewer = adminRoles.indexOf(userRole) !== -1;
    var isPM = userRole.indexOf('PRODUCT MANAGER') !== -1 || userRole === 'PM';
    
    if (window._rpcScopeReady) return;
    try {
        if (isGlobalViewer) {
            // 1. Admin / Staff -> ดึงทั้งหมดทะลุกำแพง 1000 แถว (เพื่อให้มีครบตอน Add New)
            if (typeof window.fetchAllRecords === 'function') {
                window.globalAllDoctors = await window.fetchAllRecords('Doctors', function(q) { return q.eq('Status', 'Active'); });
            } else {
                // Fallback เผื่อไม่มีฟังก์ชัน fetchAllRecords: เขียนลูปดึงทีละ 1000
                var allDocs = [];
                for (var i = 0; i < 20; i++) {
                    var { data } = await sb.from('Doctors').select('*').eq('Status', 'Active').range(i * 1000, (i + 1) * 1000 - 1);
                    if (!data || data.length === 0) break;
                    allDocs = allDocs.concat(data);
                    if (data.length < 1000) break;
                }
                window.globalAllDoctors = allDocs;
            }
        } else {
            // 2. Sales, Manager, BU Head, PM -> ดึงตาม Territory ที่เกี่ยวข้อง
            var allowedTers = window.myAllowedTerIds ? [...window.myAllowedTerIds] : [];
            
            // 🎯 ลอจิกพิเศษสำหรับ PM: สืบจาก Product -> Team -> Territory
            if (isPM && crmUser) {
                var uRepId = String(crmUser.Rep_ID || crmUser.id || '').trim();
                var { data: pmProds } = await sb.from('Rep_Products').select('Product_ID').eq('Rep_ID', uRepId);
                if (pmProds && pmProds.length > 0) {
                    var prodIds = pmProds.map(p => p.Product_ID);
                    var { data: teamProds } = await sb.from('Products_Team').select('Team_ID').in('Product_ID', prodIds);
                    if (teamProds && teamProds.length > 0) {
                        var teamIds = teamProds.map(t => t.Team_ID);
                        var { data: ters } = await sb.from('Territory').select('Territory_ID').in('Team_ID', teamIds);
                        if (ters && ters.length > 0) {
                            ters.forEach(t => {
                                var tId = String(t.Territory_ID).toLowerCase();
                                if (allowedTers.indexOf(tId) === -1) allowedTers.push(tId);
                            });
                        }
                    }
                }
            }

            if (allowedTers.length > 0) {
                var { data: assignments } = await sb.from('Assignment').select('Doc_ID').in('Territory_ID', allowedTers);
                if (assignments && assignments.length > 0) {
                    var docIds = [...new Set(assignments.map(a => a.Doc_ID))];
                    var finalDocs = [];
                    // ทยอยดึงทีละ 1000 ป้องกัน URL ยาวเกินไปตอนคิวรี่ In(...)
                    for (var i = 0; i < docIds.length; i += 100) {
                        var chunk = docIds.slice(i, i + 100);
                        var { data: dData } = await sb.from('Doctors').select('*').in('Doc_ID', chunk).eq('Status', 'Active');
                        if (dData) finalDocs = finalDocs.concat(dData);
                    }
                    window.globalAllDoctors = finalDocs;
                } else {
                    window.globalAllDoctors = [];
                }
            } else {
                window.globalAllDoctors = [];
            }
        }
        
        // ให้มัน Update Index ใน RAM ทันที
        if (typeof window.buildDataIndexes === 'function') window.buildDataIndexes();
        
    } catch (error) {
        console.error("Error fetching role-based doctors:", error);
    }
};

// 🌟 ฟังก์ชันใหม่: ดึงรายชื่อสินค้าตามสิทธิ์ (Role-Based Products Filtering)
window.fetchProductsByRole = async function(crmUser) {
    var sb = window.supabaseClient || window.supabase;
    if (!sb) return;

    var userRole = crmUser ? String(crmUser.Role || crmUser.role || '').toUpperCase().trim() : '';
    var adminRoles = ['ADMIN', 'STAFF', 'DIRECTOR', 'EXECUTIVE', 'SYSTEM ADMIN'];
    var isGlobalViewer = adminRoles.indexOf(userRole) !== -1;
    var isPM = userRole.indexOf('PRODUCT MANAGER') !== -1 || userRole === 'PM';
    var isBuHead = window.myIsBuHead || (!isGlobalViewer && !isPM && (userRole.indexOf('BU') !== -1 || userRole.indexOf('HEAD') !== -1));
    var isManager = window.myIsManager || (!isGlobalViewer && !isPM && !isBuHead && (userRole.indexOf('MANAGER') !== -1 || userRole.indexOf('LEAD') !== -1));
    var isSales = !isGlobalViewer && !isPM && !isBuHead && !isManager;

    var uRepId = crmUser ? String(crmUser.Rep_ID || crmUser.id || '').trim() : '';
    var userBuId = String(crmUser.BU_ID || crmUser.BU || '').trim().toLowerCase();
    var userTeamId = String(crmUser.Team_ID || crmUser.Team || '').trim().toLowerCase();

    try {
        // 1. สำรองข้อมูลสินค้า Active ทั้งหมดของบริษัทไว้ที่ตัวแปร Backup ก่อน (ดึงแค่ครั้งเดียว)
        if (!window.globalAllProducts_Backup || window.globalAllProducts_Backup.length === 0) {
            var { data: allProds } = await sb.from('Products').select('*').eq('Status', 'Active');
            window.globalAllProducts_Backup = allProds || [];
        }
        
        var allProductsSource = window.globalAllProducts_Backup;
        var allowedProductIds = [];

        if (isGlobalViewer) {
            // 🛠️ Admin: เห็นทุกตัว ไม่ต้องกรอง โยนกลับเข้าตัวแปรหลักได้เลย
            window.globalProductsList = [...allProductsSource];
        } else {
            // กรองตาม Role
            if (isPM) {
                // 📦 PM: เช็คจากตาราง Rep_Products (เฉพาะที่ตัวเองดูแล)
                var { data: repProds } = await sb.from('Rep_Products').select('Product_ID').eq('Rep_ID', uRepId);
                if (repProds) allowedProductIds = repProds.map(p => String(p.Product_ID).toLowerCase());
            } 
            else if (isBuHead && userBuId) {
                // 👑 BU Head: เช็คจาก Team ทั้งหมดภายใต้ BU
                var { data: buTeams } = await sb.from('Team').select('Team_ID').eq('BU_ID', userBuId);
                if (buTeams && buTeams.length > 0) {
                    var tIds = buTeams.map(t => String(t.Team_ID));
                    var { data: teamProds } = await sb.from('Products_Team').select('Product_ID').in('Team_ID', tIds);
                    if (teamProds) allowedProductIds = teamProds.map(p => String(p.Product_ID).toLowerCase());
                }
            } 
            else if ((isManager || isSales) && userTeamId) {
                // 🧑‍💼 Manager / 👤 Sales: เช็คจาก Team_ID ตัวเอง
                var { data: teamProds } = await sb.from('Products_Team').select('Product_ID').eq('Team_ID', userTeamId);
                if (teamProds) allowedProductIds = teamProds.map(p => String(p.Product_ID).toLowerCase());
            }

            // 🎯 ทำการสกัด (Filter) เฉพาะสินค้าที่รหัสตรงกับสิทธิ์ แล้วทับค่าตัวแปรหลัก!
            if (allowedProductIds.length > 0) {
                window.globalProductsList = allProductsSource.filter(p => {
                    var pid = String(p.Product_ID || p.id).toLowerCase();
                    return allowedProductIds.indexOf(pid) !== -1;
                });
            } else {
                window.globalProductsList = []; // ไม่มีสิทธิ์ = ไม่ให้เลือกอะไรเลย
            }
        }

        // 🔄 อัปเดต Index เพื่อให้ระบบแปลรหัส UUID เป็นชื่อสินค้าได้อย่างถูกต้อง
        if (typeof window.buildDataIndexes === 'function') window.buildDataIndexes();
        
        // 🔄 บังคับอัปเดตตัว TomSelect Product (ถ้ามีอยู่ในหน้าจอตอนนั้น) ให้ Refresh ตัวเลือกใหม่ทันที
        if (window.tomSelectProdInstance) {
            window.tomSelectProdInstance.clearOptions();
            window.globalProductsList.forEach(p => {
                window.tomSelectProdInstance.addOption(p);
            });
        }

    } catch (error) {
        console.error("Error fetching role-based products:", error);
    }
};

 // ==========================================
// 🎯 ฟังก์ชันอัปเดต Dropdown รายชื่อพนักงานในหน้า Calendar ให้ตรงกับลอจิก Filter
// ==========================================
window.renderCalendarUserDropdown = function(selectElementId) {
    var targetId = selectElementId || 'calendarUserFilter'; 
    var selectEl = document.getElementById(targetId);
    
    if (!selectEl) return;

    // 🌟 ดึงภาษาปัจจุบัน
    var appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
    var isEN = (appLang === 'en');

    // 🌟 จำค่าเดิมที่เลือกไว้ จะได้ไม่หลุดเวลาเปลี่ยนภาษา
    var currentSelected = window.currentCalendarRepFilter || 'ALL';

    var allUsers = window.globalUsersList || [];
    var allowedRepIds = window.myAllowedRepIds || [];
    var allTms = window.globalTeamList || [];
    var allTers = window.globalTerritoryList || (window.VisitManagerCache ? window.VisitManagerCache.territories : []) || [];
    var allBus = window.globalBuList || (window.VisitManagerCache ? window.VisitManagerCache.bus : []) || [];

    var crmUser = null; 
    try { crmUser = JSON.parse(sessionStorage.getItem('crmUser')); } catch(e){}
    var myRepId = crmUser ? String(crmUser.Rep_ID || crmUser.id || '').trim().toLowerCase() : '';
    var myBuId = crmUser ? String(crmUser.BU_ID || crmUser.BU || '').trim().toLowerCase() : '';

    var allowedUsers = allUsers.filter(function(u) {
        var uid = String(u.Rep_ID || u.User_ID || u.id || '').trim().toLowerCase();
        return allowedRepIds.indexOf(uid) !== -1;
    });

    var groupedUsers = {};
    allowedUsers.forEach(function(u) {
        var uid = String(u.Rep_ID || u.User_ID || u.id || '').trim().toLowerCase();
        var teamId = String(u.Team_ID || u.Team || '').trim().toLowerCase();
        var uTerrId = String(u.Territory_ID || u.Territory || '').trim().toLowerCase();
        var uBuId = String(u.BU_ID || u.BU || '').trim().toLowerCase();

        if (!uBuId && uid === myRepId) uBuId = myBuId;

        if (!teamId && uTerrId) {
            var tmMatched = allTers.find(function(t) { return String(t.Territory_ID || t.id || t.Territory || '').trim().toLowerCase() === uTerrId; });
            if (tmMatched) teamId = String(tmMatched.Team_ID || tmMatched.Team || '').trim().toLowerCase();
        }

        if (!uBuId && teamId && teamId !== 'no_team') {
            var buMatched = allTms.find(function(tm) { return String(tm.Team_ID || tm.id || tm.Team || '').trim().toLowerCase() === teamId; });
            if (buMatched) uBuId = String(buMatched.BU_ID || buMatched.BU || '').trim().toLowerCase();
        }

        var role = String(u.Role || u.role || '').toUpperCase().trim();
        var isAdminOrStaff = role.indexOf('ADMIN') !== -1 || role.indexOf('STAFF') !== -1 || role.indexOf('SECRETARY') !== -1;
        var isNodeBuHead = !isAdminOrStaff && (role.indexOf('HEAD') !== -1 || role === 'BU' || role.indexOf('DIRECTOR') !== -1);
        var isNodePM = !isAdminOrStaff && (role.indexOf('PRODUCT MANAGER') !== -1 || role === 'PM');
        
        var groupKey = 'other';
        
        if (isAdminOrStaff) {
            groupKey = 'admin';
        } else if (isNodeBuHead || isNodePM) {
            groupKey = uBuId ? 'bu_' + uBuId : 'other';
        } else if (teamId && teamId !== 'no_team') {
            groupKey = 'team_' + teamId;
        } else if (uBuId) {
            groupKey = 'bu_' + uBuId;
        }

        if (!groupedUsers[groupKey]) groupedUsers[groupKey] = [];
        groupedUsers[groupKey].push(u);
    });

    // 🌟 แปลงภาษาข้อความ All Users
    var allUsersText = isEN ? '👥 All Users' : '👥 พนักงานทั้งหมด';
    var isAllSel = (currentSelected === 'ALL' || !currentSelected) ? 'selected' : '';
    var html = '<option value="ALL" ' + isAllSel + '>' + allUsersText + '</option>';
    
    Object.keys(groupedUsers).forEach(function(key) {
        // 🌟 แปลงภาษาชื่อโฟลเดอร์ต่างๆ
        var groupName = isEN ? 'Unassigned Team' : 'ทีมที่ไม่ได้ระบุ';
        
        if (key.startsWith('team_')) {
            var tId = key.replace('team_', '');
            var tmObj = allTms.find(function(tm) { return String(tm.Team_ID || tm.id || tm.Team).toLowerCase() === tId; });
            groupName = tmObj ? (tmObj.Team || tmObj.Team_Name || tId) : (tId.length > 15 ? (isEN ? 'Sales Team' : 'ทีมขาย') : tId);
            groupName = '👥 ' + groupName;
        } else if (key.startsWith('bu_')) {
            var bId = key.replace('bu_', '');
            var buObj = allBus.find(function(b) { return String(b.BU_ID || b.id || b.BU).toLowerCase() === bId; });
            groupName = buObj ? (buObj.BU_Name || buObj.BU) : bId;
            if (!groupName || groupName.length > 15) groupName = isEN ? 'Business Unit' : 'หน่วยธุรกิจ';
            groupName = '🏢 ' + groupName + (isEN ? ' (BU Level)' : ' (ระดับ BU)'); 
        } else if (key === 'admin') {
            groupName = isEN ? '🛡️ Admin / Global' : '🛡️ แอดมิน / ส่วนกลาง';
        } else {
            groupName = isEN ? '🌐 Other / Cross-Team' : '🌐 บุคคลอื่น / นอกทีม';
        }
        
        html += '<optgroup label="' + groupName + '">';
        
        var sortedUsers = groupedUsers[key].sort(function(a, b) {
            var getPri = function(roleStr) {
                var r = String(roleStr).toUpperCase();
                if (r.indexOf('ADMIN') !== -1 || r.indexOf('STAFF') !== -1) return 5;
                if (r.indexOf('HEAD') !== -1 || r === 'BU') return 1;
                if (r.indexOf('MANAGER') !== -1 || r.indexOf('LEAD') !== -1) return 2;
                if (r.indexOf('PRODUCT MANAGER') !== -1 || r === 'PM') return 3;
                return 4; 
            };
            return getPri(a.Role) - getPri(b.Role);
        });

        sortedUsers.forEach(function(u) {
            var id = String(u.Rep_ID || u.User_ID || u.id || '').trim();
            var name = u.Rep_Name || u.Name || u.rep_name || u.Email || id;
            var role = String(u.Role || u.role || '').toUpperCase().trim();
            
            var isAdminOrStaff = role.indexOf('ADMIN') !== -1 || role.indexOf('STAFF') !== -1 || role.indexOf('SECRETARY') !== -1;
            var isNodeBuHead = !isAdminOrStaff && (role.indexOf('HEAD') !== -1 || role === 'BU' || role.indexOf('DIRECTOR') !== -1);
            var isNodePM = !isAdminOrStaff && (role.indexOf('PRODUCT MANAGER') !== -1 || role === 'PM');
            var isNodeMgr = !isAdminOrStaff && !isNodeBuHead && !isNodePM && (role.indexOf('MANAGER') !== -1 || role.indexOf('LEAD') !== -1);

            var nodeIcon = isAdminOrStaff ? '🏢 ' : (isNodeBuHead ? '👑 ' : (isNodeMgr ? '🧑‍💼 ' : '👤 '));
            
            // 🌟 ติ๊กเลือกค่าเดิมที่ค้างไว้
            var isSel = (id === currentSelected) ? 'selected' : '';
            html += '<option value="' + id + '" ' + isSel + '>' + nodeIcon + name + '</option>';
        });
        
        html += '</optgroup>';
    });

    selectEl.innerHTML = html;
    
    if (selectEl.tomselect) {
        selectEl.tomselect.sync();
    } else if (typeof jQuery !== 'undefined' && $(selectEl).hasClass('select2-hidden-accessible')) {
        $(selectEl).trigger('change.select2');
    }
};

// ==========================================
// 📄 PAGINATION & TABLE RENDER ENGINE (ULTIMATE FIX)
// ==========================================

// 🎯 1. ฟังก์ชันเปลี่ยนจำนวนแถว (ควานหาค่าเอง ทะลวง ID ซ้ำซ้อน)
window.changeRowsPerPage = function(el) {
    var newRows = 20;
    
    // 1. ลองดึงจาก Element ที่คลิกโดยตรง
    if (el && el.value) {
        newRows = parseInt(el.value, 10);
    } 
    // 2. ลองดึงจาก Event ปัจจุบัน
    else if (window.event && window.event.target && window.event.target.value) {
        newRows = parseInt(window.event.target.value, 10);
    } 
    // 3. ไม้ตาย: ควานหา Select ทุกกล่องบนหน้าจอ ถ้ากล่องไหนเลขเปลี่ยนไปจากเดิม ให้ยึดค่านั้น!
    else {
        var allSelects = document.querySelectorAll('select[onchange*="changeRowsPerPage"]');
        for (var i = 0; i < allSelects.length; i++) {
            var v = parseInt(allSelects[i].value, 10);
            if (v && v !== window.rowsPerPage) {
                newRows = v;
                break;
            }
        }
    }

    // อัปเดตค่าให้ระบบ
    window.rowsPerPage = newRows || 20;

    // บังคับซิงค์กลับให้ Select ทุกกล่องมีเลขตรงกัน
    document.querySelectorAll('select[onchange*="changeRowsPerPage"]').forEach(function(sel) {
        sel.value = window.rowsPerPage;
    });

    window.currentPage = 1; 
    
    var overlay = document.getElementById('tableLoadingOverlay');
    if (overlay) overlay.classList.remove('d-none');

    // สั่งโหลดตาราง
    if (typeof window.loadVisits === 'function') {
        window.loadVisits(true, true);
    }
};

// 🎯 2. ฟังก์ชันเปลี่ยนหน้า
window.goToPage = function(page, event) {
    // ดักจับ Event ทันทีถ้ามีการส่งมา
    var ev = event || window.event;
    if (ev) {
        if (typeof ev.preventDefault === 'function') ev.preventDefault();
        ev.returnValue = false; 
    }
    
    var rows = parseInt(window.rowsPerPage) || 20;
    var totalPages = Math.ceil((window.totalVisitsCount || 0) / rows);
    if (page < 1 || (totalPages > 0 && page > totalPages)) return false;
    
    window.currentPage = page;
    
    var overlay = document.getElementById('tableLoadingOverlay');
    if (overlay) overlay.classList.remove('d-none');
    
    if (typeof window.loadVisits === 'function') {
        window.loadVisits(true, true);
    }
    
    return false;
};

// 🌟 v7.6: Server-Side Sort & Clear All Filters (fixes missing sortVisits / clearVisitFilters)
window.sortVisits = function(col) {
    var validCols = ['date', 'doctor', 'hospital', 'products', 'purpose', 'status'];
    var targetCol = String(col || 'date').toLowerCase();
    if (validCols.indexOf(targetCol) === -1) targetCol = 'date';

    if (String(window.currentSortCol || 'date').toLowerCase() === targetCol) {
        window.currentSortAsc = !window.currentSortAsc;
    } else {
        window.currentSortCol = targetCol;
        window.currentSortAsc = (targetCol !== 'date');
    }
    window.currentPage = 1;
    if (typeof window.syncCxHeaderIndicators === 'function') window.syncCxHeaderIndicators('visits');
    var ov = document.getElementById('tableLoadingOverlay');
    if (ov) ov.classList.remove('d-none');
    if (typeof window.loadVisits === 'function') window.loadVisits(true, true);
};

window.clearVisitFilters = function(e) {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    window._isClearingFilters = true;

    var sIn = document.getElementById('smartSearchInput');
    if (sIn) sIn.value = '';
    var btnClrS = document.getElementById('btnClearSmartSearch');
    if (btnClrS) btnClrS.classList.add('d-none');

    if (window.fpStartInstance) window.fpStartInstance.clear();
    if (window.fpEndInstance) window.fpEndInstance.clear();
    var stD = document.getElementById('filterStartDate'); if (stD) stD.value = '';
    var edD = document.getElementById('filterEndDate'); if (edD) edD.value = '';
    var btnClrD = document.getElementById('btnClearDateFilter'); if (btnClrD) btnClrD.classList.add('d-none');

    if (window.tomSelectStatusInstance) window.tomSelectStatusInstance.setValue('', true);
    var stEl = document.getElementById('filterVisitStatus'); if (stEl) stEl.value = '';
    if (window.tomSelectFilterPurposeInstance) window.tomSelectFilterPurposeInstance.clear(true);
    var purpEl = document.getElementById('filterVisitPurpose'); if (purpEl) purpEl.value = '';

    var coachEl = document.getElementById('filterVisitCoaching');
    if (coachEl) coachEl.checked = false;

    document.querySelectorAll('input[type="checkbox"].chk-tree-rep, input[type="checkbox"].chk-tree-ter, input[type="checkbox"].chk-tree-purpose').forEach(function(c) {
        c.checked = false;
        c.indeterminate = false;
    });

    window._cxVisitQuickRange = 'all';
    if (typeof window.updateStatCardActiveUI === 'function') window.updateStatCardActiveUI('');
    if (typeof window.clearCxColumnFilters === 'function') window.clearCxColumnFilters('visits', false);
    if (typeof window.saveVisitFilterState === 'function') window.saveVisitFilterState();
    if (typeof window.syncAdvFilterUI === 'function') window.syncAdvFilterUI(0);
    if (typeof window.syncVisitResetBtn === 'function') window.syncVisitResetBtn();

    window.currentPage = 1;
    setTimeout(function() {
        window._isClearingFilters = false;
        var ov = document.getElementById('tableLoadingOverlay');
        if (ov) ov.classList.remove('d-none');
        if (typeof window.loadVisits === 'function') window.loadVisits(true, true);
    }, 50);
};

// ✨ v7.17 Resolve Sales Rep name & short Area/Team for supervisor view in Visit Logs
window.resolveVisitRepMeta = function(v) {
    if (!v) return null;
    if ((!window._userIndex || Object.keys(window._userIndex).length === 0) && window.globalUsersList && window.globalUsersList.length > 0 && typeof window.buildDataIndexes === 'function') {
        window.buildDataIndexes();
    }
    var usersFallback = (window.globalUsersList && window.globalUsersList.length)
        ? window.globalUsersList
        : ((window.VisitManagerCache && window.VisitManagerCache.users && window.VisitManagerCache.users.length)
            ? window.VisitManagerCache.users
            : ((window.DocManagerCache && window.DocManagerCache.users) || []));

    var rawRepId = String(v.Rep_ID || v.rep_id || '').trim();
    var rawRepKey = rawRepId.toLowerCase();
    var rawWho = String(v.Whoupdated || v.whoupdated || '').trim();
    var rawWhoKey = rawWho.toLowerCase();

    var uObj = null;
    if (rawRepKey && window._userIndex) {
        uObj = window._userIndex[rawRepKey] || window._userIndex[rawRepId] || null;
    }
    if (!uObj && rawWhoKey && window._userEmailIndex) {
        uObj = window._userEmailIndex[rawWhoKey] || null;
    }
    if (!uObj && usersFallback.length > 0) {
        uObj = usersFallback.find(function(u) {
            var uid = String(u.Rep_ID || u.User_ID || u.id || '').trim().toLowerCase();
            var uem = String(u.Email || u.email || '').trim().toLowerCase();
            var unm = String(u.Rep_Name || u.Name || u.rep_name || '').trim().toLowerCase();
            return (rawRepKey && uid === rawRepKey) || (rawWhoKey && (uem === rawWhoKey || unm === rawWhoKey));
        }) || null;
    }

    var uuidLike = /^[0-9a-f]{8}-[0-9a-f]{4}-/i;
    var repName = '';
    if (uObj) {
        repName = String(uObj.Rep_Name || uObj.Name || uObj.rep_name || '').trim();
        if (!repName && uObj.Email) repName = String(uObj.Email).split('@')[0];
    } else if (v.Rep_Name || v.Sales_Rep_Name) {
        repName = String(v.Rep_Name || v.Sales_Rep_Name).trim();
    } else if (rawWho && !uuidLike.test(rawWho)) {
        repName = rawWho.indexOf('@') !== -1 ? rawWho.split('@')[0] : rawWho;
    } else if (rawRepId && !uuidLike.test(rawRepId)) {
        repName = rawRepId;
    }
    if (!repName) return null;

    var areaLabel = '';
    var rawTerr = String(v.Territory_ID || v.territory_id || (uObj ? (uObj.Territory_ID || uObj.territory_id || '') : '') || '').trim();
    var rawTeam = String(uObj ? (uObj.Team_ID || uObj.team_id || '') : '').trim();
    var rawBu = String(uObj ? (uObj.BU_ID || uObj.bu_id || '') : '').trim();

    var terrList = (window.globalTerritoryList && window.globalTerritoryList.length) ? window.globalTerritoryList : ((window.VisitManagerCache && window.VisitManagerCache.territories) || []);
    var teamList = (window.globalTeamList && window.globalTeamList.length) ? window.globalTeamList : ((window.VisitManagerCache && window.VisitManagerCache.teams) || []);
    var buList = (window.globalBuList && window.globalBuList.length) ? window.globalBuList : ((window.VisitManagerCache && window.VisitManagerCache.bus) || []);

    if (rawTerr) {
        var tk = rawTerr.toLowerCase();
        var tObj = terrList.find(function(t) { return String(t.Territory_ID || t.id || '').trim().toLowerCase() === tk; });
        if (tObj) areaLabel = String(tObj.Territory || tObj.Territory_Name || '').trim();
        if (!areaLabel) {
            var tmMatch = teamList.find(function(tm) { return String(tm.Team_ID || tm.id || '').trim().toLowerCase() === tk; });
            if (tmMatch) areaLabel = String(tmMatch.Team || tmMatch.Team_Name || '').trim();
        }
        if (!areaLabel) {
            var buMatch = buList.find(function(b) { return String(b.BU_ID || b.id || '').trim().toLowerCase() === tk; });
            if (buMatch) areaLabel = String(buMatch.BU || buMatch.BU_Name || '').trim();
        }
    }
    if (!areaLabel && rawTeam) {
        var tmk = rawTeam.toLowerCase();
        var tmObj = teamList.find(function(tm) { return String(tm.Team_ID || tm.id || '').trim().toLowerCase() === tmk; });
        if (tmObj) areaLabel = String(tmObj.Team || tmObj.Team_Name || '').trim();
    }
    if (!areaLabel && rawBu) {
        var buk = rawBu.toLowerCase();
        var buObj = buList.find(function(b) { return String(b.BU_ID || b.id || '').trim().toLowerCase() === buk; });
        if (buObj) areaLabel = String(buObj.BU || buObj.BU_Name || '').trim();
    }
    if (uuidLike.test(areaLabel)) areaLabel = '';

    var crmMe = null;
    try { crmMe = JSON.parse(sessionStorage.getItem('crmUser')); } catch (e) {}
    var myId = crmMe ? String(crmMe.Rep_ID || crmMe.id || crmMe.User_ID || '').trim().toLowerCase() : '';
    var myEm = crmMe ? String(crmMe.Email || crmMe.email || '').trim().toLowerCase() : '';
    var isMe = !!(
        (myId && rawRepKey && myId === rawRepKey) ||
        (myId && uObj && String(uObj.Rep_ID || uObj.id || '').trim().toLowerCase() === myId) ||
        (myEm && uObj && String(uObj.Email || '').trim().toLowerCase() === myEm)
    );

    return {
        name: repName,
        area: areaLabel,
        role: uObj ? String(uObj.Role || '').trim() : '',
        email: uObj ? String(uObj.Email || '').trim() : '',
        isMe: isMe
    };
};

// ✨ v7.11 Subtle Footer Icon Legend for Visit Logs (zero clutter on rows)
window.renderCxVisitEvidenceLegend = function() {
    var footer = document.getElementById('visitPaginationContainer');
    if (!footer) return;
    var appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
    var isEN = (appLang === 'en');
    var leg = document.getElementById('cxVisitEvLegend');
    if (!leg) {
        leg = document.createElement('div');
        leg.id = 'cxVisitEvLegend';
        leg.className = 'cx-ev-legend d-none d-xl-inline-flex';
        var navEl = footer.querySelector('nav');
        if (navEl) footer.insertBefore(leg, navEl);
        else footer.appendChild(leg);
    }
    var cfg = window.globalVisitConfigs || {};
    var parts = [];
    parts.push('<span class="cx-ev-leg-item" title="' + (isEN ? 'Coaching / Joint Visit' : 'ออกเยี่ยมร่วม / Coaching') + '"><i class="fa-solid fa-clipboard-user cx-ev-coach"></i><span>' + (isEN ? 'Coaching' : 'ร่วมเยี่ยม') + '</span></span>');
    if (cfg.att !== false) {
        parts.push('<span class="cx-ev-leg-item" title="' + (isEN ? 'Attachments' : 'ไฟล์แนบ') + '"><i class="fa-solid fa-paperclip cx-ev-att"></i><span>' + (isEN ? 'Files' : 'ไฟล์แนบ') + '</span></span>');
    }
    if (cfg.sig !== false) {
        parts.push('<span class="cx-ev-leg-item" title="' + (isEN ? 'Doctor Signed' : 'แพทย์เซ็นรับรองแล้ว') + '"><i class="fa-solid fa-signature cx-ev-sig"></i><span>' + (isEN ? 'Signed' : 'เซ็นแล้ว') + '</span></span>');
    }
    if (cfg.samples !== false) {
        parts.push('<span class="cx-ev-leg-item" title="' + (isEN ? 'Samples Given' : 'มอบตัวอย่าง') + '"><i class="fa-solid fa-gifts cx-ev-smp"></i><span>' + (isEN ? 'Samples' : 'ตัวอย่าง') + '</span></span>');
    }
    leg.innerHTML = parts.join('<span class="cx-ev-leg-sep" aria-hidden="true">&middot;</span>');
};

// 🎯 3. ฟังก์ชันวาดตาราง
window.renderVisitTableServerSide = function() {
    var tbody = document.getElementById('visitTableBody');
    if (!tbody) return;
    if (typeof window.upgradeCxTableHeaders === 'function') window.upgradeCxTableHeaders('visits');

    document.querySelectorAll('select[onchange*="changeRowsPerPage"]').forEach(function(sel) {
        if (sel.value != window.rowsPerPage) sel.value = window.rowsPerPage || 20;
    });

    var data = window.globalVisits || [];
    var totalItems = window.totalVisitsCount || 0;
    var rows = parseInt(window.rowsPerPage) || 20;
    if (rows <= 0) rows = 20; 
    var totalPages = Math.ceil(totalItems / rows);
    
    var appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';

    if (data.length === 0) {
        if (document.getElementById('visitPaginationContainer')) document.getElementById('visitPaginationContainer').classList.add('d-none');
        if (typeof window.polishAdvFilterPanelUI === 'function') window.polishAdvFilterPanelUI();
        if (typeof window.syncVisitResetBtn === 'function') window.syncVisitResetBtn();
        var msgNoData = appLang === 'en' ? 'No visit records found.' : 'ไม่พบข้อมูลบันทึกเยี่ยม';
        var _hasAnyFlt = (typeof window.getVisitTotalActiveFilterCount === 'function') ? (window.getVisitTotalActiveFilterCount() > 0) : false;
        var _emptyResetHtml = _hasAnyFlt
            ? '<div class="mt-3"><button type="button" class="cx-btn-visit-reset" onclick="window.clearVisitFilters(event)"><i class="fa-solid fa-rotate-left"></i><span>' + (appLang === 'en' ? 'Reset filters' : 'ล้างตัวกรองทั้งหมด') + '</span></button></div>'
            : '';
        tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-5"><i class="fa-solid fa-folder-open fs-3 mb-2 d-block text-muted"></i>' + msgNoData + _emptyResetHtml + '</td></tr>';
        return;
    }

    if (document.getElementById('visitPaginationContainer')) document.getElementById('visitPaginationContainer').classList.remove('d-none');

    var pageData = data.length > rows ? data.slice(0, rows) : data;

    var startIndex = ((window.currentPage - 1) * rows) + 1;
    var endIndex = Math.min(startIndex + pageData.length - 1, totalItems);
    
    var infoEl = document.getElementById('visitPageInfo');
    if (infoEl) {
        infoEl.innerText = appLang === 'en' 
            ? 'Showing ' + startIndex + ' to ' + endIndex + ' of ' + totalItems + ' entries'
            : 'แสดง ' + startIndex + ' ถึง ' + endIndex + ' จาก ' + totalItems + ' รายการ';
    }

    var smartSearchVal = document.getElementById('smartSearchInput') ? document.getElementById('smartSearchInput').value : '';
    var htmlBuffer = '';

    pageData.forEach(function(v) {
        var isPendingUnlock = (window.globalPendingUnlockVisits || []).indexOf(v.Visit_ID) !== -1;
        var badgeClass = (v.Status === 'Submitted') ? 'badge-soft-success' : 'badge-soft-pending';
        var statusShow = (v.Status === 'Submitted')
            ? '<i class="fa-solid fa-circle-check"></i><span>' + (appLang === 'en' ? 'Submitted' : 'ส่งแล้ว') + '</span>'
            : '<i class="fa-solid fa-hourglass-half"></i><span>' + (appLang === 'en' ? 'Pending' : 'รอส่ง') + '</span>';
        if (isPendingUnlock) {
            badgeClass = 'badge-soft-secondary';
            statusShow = '<i class="fa-solid fa-clock"></i><span>' + (appLang === 'en' ? 'Pending Unlock' : 'รอปลดล็อก') + '</span>';
        }

        var dateShow = (typeof formatToDDMMYYYY === 'function') ? formatToDDMMYYYY(v.Visit_Date) : (v.Visit_Date || '-');
        
        var rawDocId = String(v.Doc_ID || v.doc_id || v.Doctor_ID || v.id || '').trim();
        var docObj = v.Doctors || ((window._docIndex && rawDocId) ? (window._docIndex[rawDocId.toLowerCase()] || window._docIndex[rawDocId]) : null);
        var docNameShow = (typeof window.getDoctorNameByLang === 'function') ? window.getDoctorNameByLang(docObj, rawDocId) : rawDocId;
        
        var hospNameShow = (typeof window.getHospitalNameFromDocOrVisit === 'function') ? window.getHospitalNameFromDocOrVisit(docObj, v) : '-';
        var hospLat = docObj ? (docObj.Hospital_Lat || docObj.Lat || docObj.latitude) : null;
        var hospLng = docObj ? (docObj.Hospital_Long || docObj.Lng || docObj.longitude) : null;

        var distanceBadge = '';
        if (window.globalVisitConfigs && window.globalVisitConfigs.gps !== false && v.CheckIn_Lat && v.CheckIn_Long) {
            var onClickAction = "event.stopPropagation(); window.openViewOnlyGpsModal(" + v.CheckIn_Lat + ", " + v.CheckIn_Long + ", '" + (v.CheckIn_Time || '') + "');";
            if (hospLat && hospLng) {
                var distKm = window.calculateDistanceKm(parseFloat(hospLat), parseFloat(hospLng), parseFloat(v.CheckIn_Lat), parseFloat(v.CheckIn_Long));
                if (distKm !== null && distKm <= 0.5) {
                    distanceBadge = ' <span onclick="' + onClickAction + '" class="text-success ms-1 cursor-pointer" title="' + (appLang === 'en' ? 'Check-in verified' : 'พิกัดถูกต้อง') + '"><i class="fa-solid fa-circle-check"></i></span>';
                } else {
                    distanceBadge = ' <span onclick="' + onClickAction + '" class="text-danger ms-1 cursor-pointer" title="' + (appLang === 'en' ? 'Off-site' : 'ห่างจากจุดหมาย') + '"><i class="fa-solid fa-location-dot"></i></span>';
                }
            } else {
                distanceBadge = ' <span onclick="' + onClickAction + '" class="text-secondary opacity-75 ms-1 cursor-pointer"><i class="fa-solid fa-location-dot"></i></span>';
            }
        }

        var purposeShow = (typeof window.getPurposeText === 'function') ? window.getPurposeText(v.Purpose_ID || v.Purpose, v.Purpose) : (v.Purpose || '-'); 
        
        var applySafeHighlight = function(text, searchStr) {
            if (!text || !searchStr) return text;
            var terms = searchStr.trim().split(/\s+/).filter(function(t) { return t.length > 0; });
            if (terms.length === 0) return text;
            var escapedTerms = terms.map(function(t) { return t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); });
            var regex = new RegExp('(' + escapedTerms.join('|') + ')', 'gi');
            return String(text).replace(regex, '<mark class="highlight-search p-0" style="background-color: #fef08a; padding: 0 !important; color: inherit;">$1</mark>');
        };

        var highlightedDoc = applySafeHighlight(docNameShow, smartSearchVal); 
        var highlightedHosp = applySafeHighlight(hospNameShow, smartSearchVal);
        var highlightedPurpose = purposeShow; 

        var cleanVid = String(v.Visit_ID || v.visit_id || '').trim().toLowerCase();
        var rawVid = String(v.Visit_ID || v.visit_id || '').trim();
        var visitProds = (window._visitProdIndex) 
                            ? (window._visitProdIndex[cleanVid] || window._visitProdIndex[rawVid] || (v.Products_List ? v.Products_List.split(',') : [])) 
                            : [];

        var prodBadges = '';
        if (visitProds.length > 0) {
          visitProds.forEach(function(vp) {
              var rawPId = typeof vp === 'object' ? String(vp.Product_ID || vp.product_id || '').trim() : String(vp).trim();
              var pObj = (window._prodIndex && rawPId) ? (window._prodIndex[rawPId.toLowerCase()] || window._prodIndex[rawPId]) : null;
              var pName = pObj ? (pObj.Product || pObj.Product_TH) : rawPId;
              prodBadges += '<span class="badge badge-soft-product me-1 mb-1">' + applySafeHighlight(pName, smartSearchVal) + '</span>';
          });
        } else {
            prodBadges = '<span class="text-muted small">-</span>';
        }
     
        var evidenceBadges = '';
        if (v.Is_Coaching) {
          var coachTitle = (appLang === 'en') ? 'Coaching / Joint Visit' : 'ออกเยี่ยมร่วม / Coaching';
          evidenceBadges += '<span class="cx-ev-ico cx-ev-coach" title="' + coachTitle + '" aria-label="' + coachTitle + '"><i class="fa-solid fa-clipboard-user"></i></span>';
        }

        var rawAttStr = (v.Attachments == null) ? '' : (typeof v.Attachments === 'string' ? v.Attachments.trim() : '');
        var attCount = 0;
        if (window.globalVisitConfigs && window.globalVisitConfigs.att !== false && v.Attachments && rawAttStr !== '' && rawAttStr !== '[]' && rawAttStr !== 'null') {
          try {
            var parsedAtt = (typeof v.Attachments === 'string') ? JSON.parse(rawAttStr) : v.Attachments;
            attCount = Array.isArray(parsedAtt) ? parsedAtt.length : 1;
          } catch (eAtt) { attCount = 1; }
        }
        if (attCount > 0) {
          var attUnit = (attCount > 1) ? ' files' : ' file';
          var attTitle = (appLang === 'en')
            ? ('Attachments (' + attCount + attUnit + ')')
            : ('ไฟล์แนบ (' + attCount + ' ไฟล์)');
          evidenceBadges += '<span class="cx-ev-ico cx-ev-att" title="' + attTitle + '" aria-label="' + attTitle + '"><i class="fa-solid fa-paperclip"></i>' + (attCount > 1 ? '<span class="cx-ev-cnt">' + attCount + '</span>' : '') + '</span>';
        }

        if (window.globalVisitConfigs && window.globalVisitConfigs.sig !== false && v.Doctor_Signature && String(v.Doctor_Signature).trim() !== '' && String(v.Doctor_Signature).trim() !== 'null') {
          var sigTitle = (appLang === 'en') ? 'Doctor Signed' : 'แพทย์เซ็นรับรองแล้ว';
          evidenceBadges += '<span class="cx-ev-ico cx-ev-sig" title="' + sigTitle + '" aria-label="' + sigTitle + '"><i class="fa-solid fa-signature"></i></span>';
        }

        var sampleItems = (window._visitSampleIndex) ? (window._visitSampleIndex[cleanVid] || window._visitSampleIndex[rawVid] || []) : [];
        if (window.globalVisitConfigs && window.globalVisitConfigs.samples !== false && sampleItems && sampleItems.length > 0) {
          var smpQtyTotal = sampleItems.reduce(function(acc, s) { return acc + (parseInt(s.Quantity, 10) || 1); }, 0);
          var smpUnit = (sampleItems.length > 1) ? ' items, ' : ' item, ';
          var smpTitle = (appLang === 'en')
            ? ('Samples (' + sampleItems.length + smpUnit + smpQtyTotal + ' pcs)')
            : ('มอบตัวอย่าง (' + sampleItems.length + ' รายการ, ' + smpQtyTotal + ' ชิ้น)');
          evidenceBadges += '<span class="cx-ev-ico cx-ev-smp" title="' + smpTitle + '" aria-label="' + smpTitle + '"><i class="fa-solid fa-gifts"></i>' + (sampleItems.length > 1 ? '<span class="cx-ev-cnt">' + sampleItems.length + '</span>' : '') + '</span>';
        }

        var _escVAttr = function(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
        var isSupervisorView = !!(window.myIsGlobalViewer || window.myIsBuHead || window.myIsManager || window.myIsProductManager);
        var repSubHtml = '';
        if (isSupervisorView && typeof window.resolveVisitRepMeta === 'function') {
          var rMeta = window.resolveVisitRepMeta(v);
          if (rMeta && rMeta.name) {
            var rTipParts = [(appLang === 'en' ? 'Rep: ' : 'ผู้เข้าพบ: ') + rMeta.name];
            if (rMeta.role) rTipParts.push(rMeta.role);
            if (rMeta.area) rTipParts.push(rMeta.area);
            if (rMeta.email) rTipParts.push(rMeta.email);
            var meTag = rMeta.isMe ? '<span class="cx-rep-me-tag">' + (appLang === 'en' ? 'You' : 'คุณ') + '</span>' : '';
            var areaHtml = rMeta.area ? '<span class="cx-rep-sep" aria-hidden="true">&middot;</span><span class="cx-rep-area">' + _escVAttr(rMeta.area) + '</span>' : '';
            repSubHtml = '<div class="cx-doc-rep-sub' + (rMeta.isMe ? ' is-me' : '') + '" title="' + _escVAttr(rTipParts.join(' · ')) + '"><i class="fa-regular fa-user"></i><span class="cx-rep-name">' + _escVAttr(rMeta.name) + '</span>' + meTag + areaHtml + '</div>';
          }
        }

        var docTitleAttr = String(docNameShow || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;');
        htmlBuffer += '<tr onclick="window.openEditVisitView(\'' + v.Visit_ID + '\')" style="cursor: pointer;">' +
          '<td class="text-center fw-bold"><a href="#" class="table-visit-link" onclick="event.stopPropagation(); window.openEditVisitView(\'' + v.Visit_ID + '\'); return false;">' + dateShow + '</a></td>' +
          '<td class="text-start ps-3 cx-td-doc"><div class="cx-doc-cell-stack"><div class="cx-doc-cell-inner"><span class="table-doc-name cx-doc-name-text" title="' + docTitleAttr + '">' + highlightedDoc + '</span>' + (evidenceBadges ? '<span class="cx-ev-strip">' + evidenceBadges + '</span>' : '') + '</div>' + repSubHtml + '</div></td>' +
          '<td class="cx-td-hosp"><div class="cx-hosp-cell-inner"><span class="table-hosp-text cx-hosp-ellipsis" title="' + String(hospNameShow || '').replace(/"/g, '&quot;') + '"><span>' + highlightedHosp + '</span></span>' + distanceBadge + '</div></td>' +
          '<td>' + prodBadges + '</td>' +
          '<td><small class="text-secondary">' + highlightedPurpose + '</small></td>' +
          '<td class="text-center"><span class="badge cx-tbl-status-pill ' + badgeClass + '">' + statusShow + '</span></td>' +
          '<td class="text-center text-muted opacity-50 pe-3"><i class="fa-solid fa-chevron-right fs-6"></i></td>' +
        '</tr>';
    });

    tbody.innerHTML = htmlBuffer;
    
    if (typeof window.renderPaginationControls === 'function') {
        window.renderPaginationControls(totalPages);
    }
    if (typeof window.renderCxVisitEvidenceLegend === 'function') {
        window.renderCxVisitEvidenceLegend();
    }
    if (typeof window.syncCxTopbarActionButtons === 'function') {
        window.syncCxTopbarActionButtons();
    }
    if (typeof window.polishAdvFilterPanelUI === 'function') {
        window.polishAdvFilterPanelUI();
    }

    var searchInput = document.getElementById('smartSearchInput');
    if (searchInput && document.activeElement !== searchInput) {
        var cursorDocPos = searchInput.value.length;
        if (searchInput.value.trim() !== '') {
            searchInput.focus();
            searchInput.setSelectionRange(cursorDocPos, cursorDocPos);
        }
    }
};

// 🛑 ไม้ตายสุดท้าย: สกัดกั้น URL # ด้วย Capture Phase (ดักทางก่อนที่ Browser จะขยับตัว)
if (!window._urlHashKillerAttached) {
    window.addEventListener('click', function(e) {
        var targetA = e.target.closest('a');
        if (targetA && targetA.getAttribute('href') === '#') {
            e.preventDefault(); 
        }
    }, true); // <- ใช้ Capture Phase สั่งการก่อน Browser
    window._urlHashKillerAttached = true;
}
 
// ==========================================
// 🚀 Ultimate Pagination Override (Moved from HTML)
// ==========================================
// 🎯 เก็บไว้แค่ฟังก์ชันวาดปุ่ม (เพราะในไฟล์นี้ยังไม่มี) ส่วนที่ซ้ำซ้อนลบทิ้งหมดแล้ว
window.renderGlobalPagination = function(ulId, currentPage, totalPages, pageChangeFnName) {
    var ul = document.getElementById(ulId);
    if (!ul) return;
    var appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
    var prevText = appLang === 'en' ? '&laquo; Prev' : '&laquo; ก่อนหน้า';
    var nextText = appLang === 'en' ? 'Next &raquo;' : 'ถัดไป &raquo;';
    var html = '';

    html += '<li class="page-item ' + (currentPage === 1 ? 'disabled' : '') + '">' +
            '<a class="page-link shadow-xs" href="javascript:void(0);" onclick="window.' + pageChangeFnName + '(' + (currentPage - 1) + ', event);">' + prevText + '</a></li>';

    var startPage = Math.max(1, currentPage - 2);
    var endPage = Math.min(totalPages, currentPage + 2);

    if (startPage > 1) {
        html += '<li class="page-item"><a class="page-link shadow-xs" href="javascript:void(0);" onclick="window.' + pageChangeFnName + '(1, event);">1</a></li>';
        if (startPage > 2) html += '<li class="page-item disabled"><span class="page-link border-0 text-muted">...</span></li>';
    }

    for (var i = startPage; i <= endPage; i++) {
        html += '<li class="page-item ' + (currentPage === i ? 'active' : '') + '">' +
                '<a class="page-link shadow-xs" href="javascript:void(0);" onclick="window.' + pageChangeFnName + '(' + i + ', event);">' + i + '</a></li>';
    }

    if (endPage < totalPages) {
        if (endPage < totalPages - 1) html += '<li class="page-item disabled"><span class="page-link border-0 text-muted">...</span></li>';
        html += '<li class="page-item"><a class="page-link shadow-xs" href="javascript:void(0);" onclick="window.' + pageChangeFnName + '(' + totalPages + ', event);">' + totalPages + '</a></li>';
    }

    html += '<li class="page-item ' + (currentPage >= totalPages || totalPages === 0 ? 'disabled' : '') + '">' +
            '<a class="page-link shadow-xs" href="javascript:void(0);" onclick="window.' + pageChangeFnName + '(' + (currentPage + 1) + ', event);">' + nextText + '</a></li>';

    ul.innerHTML = html;
};


// ==========================================
// 🎨 VISIT STATUS PILL & ICON SYNC (v7.1)
// ==========================================
window.syncVisitStatusStyle = function() {
    var sel = document.getElementById('visitStatus');
    var wrap = document.getElementById('visitStatusWrap');
    var icon = document.getElementById('visitStatusIcon');
    var roText = document.getElementById('visitStatusReadonlyText');
    if (!sel) return;

    var val = String(sel.value || 'Pending').trim();
    var isSub = (val === 'Submitted');
    var isDisabled = !!sel.disabled;
    var appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'en';
    var isEN = (appLang === 'en');

    // Update status classes on both wrapper and select
    [sel, wrap].forEach(function(el) {
        if (!el) return;
        el.classList.remove('is-status-pending', 'is-status-submitted', 'is-readonly');
        el.classList.add(isSub ? 'is-status-submitted' : 'is-status-pending');
        if (isDisabled) el.classList.add('is-readonly');
    });

    // Update FontAwesome icon
    if (icon) {
        icon.className = isSub
            ? 'fa-solid fa-circle-check cx-status-icon'
            : 'fa-solid fa-hourglass-half cx-status-icon';
    }

    // Update localized label used in centered read-only pill
    var labelText = isSub
        ? ((typeof window.t === 'function' && window.t('opt_form_status_submitted') !== 'opt_form_status_submitted') ? window.t('opt_form_status_submitted') : (isEN ? 'Submitted' : 'ส่งแล้ว'))
        : ((typeof window.t === 'function' && window.t('opt_form_status_pending') !== 'opt_form_status_pending') ? window.t('opt_form_status_pending') : (isEN ? 'Pending' : 'ฉบับร่าง'));

    if (roText) roText.textContent = labelText;

    // Also keep <option> labels synced with current language
    var optP = document.getElementById('formOptPending');
    var optS = document.getElementById('formOptSubmitted');
    if (optP) optP.text = (typeof window.t === 'function' && window.t('opt_form_status_pending') !== 'opt_form_status_pending') ? window.t('opt_form_status_pending') : (isEN ? 'Pending' : 'ฉบับร่าง');
    if (optS) optS.text = (typeof window.t === 'function' && window.t('opt_form_status_submitted') !== 'opt_form_status_submitted') ? window.t('opt_form_status_submitted') : (isEN ? 'Submitted' : 'ส่งแล้ว');
};
