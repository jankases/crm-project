// =========================================
// 🌐 GLOBAL APP VERSION (Single Source of Truth: defined in index.html)
// =========================================
window.APP_VER = window.APP_VER || '';

// =========================================
// CRM System - Language Dictionary & Functions
// =========================================

// 1. ฟังก์ชันตรวจสอบ Session จังหวะเข้าใช้งาน
function checkAuthSession() {
  const userStr = sessionStorage.getItem('crmUser');
  
  if (!userStr) {
    const loginComponent = document.getElementById('loginScreen') || document.getElementById('loginComponent');
    const appContainer = document.getElementById('appContainer');
    
    if (loginComponent) {
      loginComponent.classList.remove('d-none');
      loginComponent.style.removeProperty('display');
    }
    if (appContainer) {
      appContainer.classList.add('d-none');
      appContainer.style.display = 'none';
    }
    return false;
  }
  
  try {
    return JSON.parse(userStr);
  } catch (e) {
    console.error("Invalid session data", e);
    return false;
  }
}

 

// 2. ฟังก์ชัน Logout กลาง 
function handleLogout() {
  // ลองเรียกใช้ logout() หลักก่อน (ซึ่งมีเคลียร์ Cache และ Supabase SignOut อยู่แล้ว)
  if (typeof logout === 'function') {
    logout();
  } else {
    // 🛡️ Fallback: ถ้าหาฟังก์ชันหลักไม่เจอ ต้องเคลียร์ทุกอย่างให้เกลี้ยงเหมือนเดิม
    sessionStorage.clear();
    localStorage.clear();
    
    if (window.DocManagerCache) window.DocManagerCache.isLoaded = false;
    if (window.VisitManagerCache) window.VisitManagerCache.isLoaded = false;
    if (window.HospManagerCache) window.HospManagerCache.isLoaded = false;

    window.location.href = './';
  }
}

// 3. เริ่มทำงานเมื่อโหลดหน้า index.html
document.addEventListener('DOMContentLoaded', () => {
  const currentUser = checkAuthSession();
  if (currentUser) {
    console.log('LoggedIn as:', currentUser.Email || currentUser.email);
    
    const nameEl = document.getElementById('displayUserName') || document.getElementById('navUserName');
    if (nameEl) {
      nameEl.innerText = currentUser.Rep_Name || currentUser.rep_name || currentUser.Email || currentUser.email || '-';
    }
  }
});

// ==========================================
// 🚀 APP ROUTER & LIFECYCLE MANAGEMENT (DOM STACKING VERSION)
// ==========================================

window.addEventListener('load', async () => {
    await loadLoginComponent();
    await checkSession();
    if (typeof setLanguage === 'function' && typeof currentLang !== 'undefined') {
        setLanguage(currentLang);
    }
});

async function loadLoginComponent() {
    try {
        const _loginQs = window.APP_VER ? `?v=${encodeURIComponent(window.APP_VER)}` : '';
        const response = await fetch(`Login.html${_loginQs}`);
        if (!response.ok) throw new Error("File Login.html not found");
        const htmlText = await response.text();
        const container = document.getElementById('loginComponent');
        if (container) container.innerHTML = htmlText;
        if (typeof window.syncCxVersionLabels === 'function') window.syncCxVersionLabels();
        
        const scripts = container ? container.querySelectorAll('script') : [];
        scripts.forEach(oldScript => {
            const newScript = document.createElement('script');
            if (oldScript.src) newScript.src = oldScript.src;
            if (oldScript.innerHTML) newScript.innerHTML = oldScript.innerHTML;
            document.body.appendChild(newScript);
        });
    } catch (error) {
        console.error(error);
        const container = document.getElementById('loginComponent');
        if (container) container.innerHTML = `<div class="alert alert-danger text-center m-3">❌ Failed to load Login.html</div>`;
    }
}

// 🛡️ ฟังก์ชันเช็กเตือนกรณีมีข้อมูลค้าง
function hasUnsavedChanges() {
    const appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
    const isVisible = (el) => el && (!el.classList.contains('d-none') && el.style.display !== 'none');

    const visitPageView = document.getElementById('view_page_visit');
    const visitFormView = document.getElementById('visitFormView');

    if (isVisible(visitPageView) && isVisible(visitFormView)) {
        const statusEl = document.getElementById('visitStatus');
        const saveBtn = document.getElementById('saveVisitBtn');
        const isReadOnly = (statusEl && statusEl.value === 'Submitted') || (saveBtn && saveBtn.dataset.mode === 'disabled');
        if (!isReadOnly && window.isVisitFormChanged) {
            return appLang === 'en' 
                ? "You have unsaved changes in the Visit Form. Are you sure you want to leave?" 
                : "คุณมีข้อมูลการเยี่ยมที่ยังไม่ได้บันทึก ต้องการออกจากหน้านี้หรือไม่?";
        }
    }

    const doctorPageView = document.getElementById('view_page_doctor');
    const doctorAddView = document.getElementById('doctorAddView');

    if (isVisible(doctorPageView) && isVisible(doctorAddView)) {
        const nameEn = document.getElementById('docNameEn')?.value.trim();
        const nameTh = document.getElementById('docNameTh')?.value.trim();
        if (nameEn || nameTh) {
            return appLang === 'en'
                ? "You have unsaved doctor information. Are you sure you want to leave?"
                : "คุณมีข้อมูลแพทย์ที่ยังไม่ได้บันทึก ต้องการออกจากหน้านี้หรือไม่?";
        }
    }

    return null;
} 

// 🌟 Helper: บังคับโหลด Controller JS สำหรับแต่ละหน้าแบบ Dynamic
// 🌟 1. ฟังก์ชันหลักสำหรับโหลด Script แบบไดนามิก (Lazy Loading)
window.loadScriptDynamically = function(url) {
    return new Promise(function(resolve, reject) {
        // ตัด parameter ?v=... ออกเพื่อเช็กชื่อไฟล์เพียวๆ ป้องกันการโหลดซ้ำ
        var cleanUrl = url.split('?')[0]; 
        if (document.querySelector('script[src^="' + cleanUrl + '"]')) {
            resolve();
            return;
        }
        
        var script = document.createElement('script');
        script.src = url;
        script.onload = resolve;
        script.onerror = reject;
        document.head.appendChild(script);
    });
};

// 🌟 2. Script Registry: ศูนย์รวมการโหลด Controller อัตโนมัติ
async function ensureControllerLoaded(page) {
    // กำหนดว่าหน้าไหน ต้องดึงไฟล์ JS ตัวไหนมาทำงาน (เพิ่มหน้าใหม่ในอนาคตได้ที่นี่เลย)
    const scriptMap = {
        'visit': `assets/js/controllers/visitCtrl.js?v=${window.APP_VER}`,
        'doctor': `assets/js/controllers/docCtrl.js?v=${window.APP_VER}`,
        //'hospital': `assets/js/controllers/hospCtrl.js?v=${window.APP_VER}`,
        'organization': `assets/js/controllers/orgCtrl.js?v=${window.APP_VER}`,
        //'target': `assets/js/controllers/orgCtrl.js?v=${window.APP_VER}`,
        'matrix': `assets/js/controllers/matrixCtrl.js?v=${window.APP_VER}`,
        //'assignment': `assets/js/controllers/assignmentCtrl.js?v=${window.APP_VER}`,
        'indexData': `assets/js/controllers/indexCtrl.js?v=${window.APP_VER}`
        //'dcr': `assets/js/controllers/dcrCtrl.js?v=${window.APP_VER}`,
        //'media': `assets/js/controllers/mediaCtrl.js?v=${window.APP_VER}`,
        //'user': `assets/js/controllers/userCtrl.js?v=${window.APP_VER}`
    };
 


    const targetScript = scriptMap[page];
    if (targetScript) {
        try {
            await window.loadScriptDynamically(targetScript);
        } catch (e) {
            console.error(`❌ Failed to load script for page: ${page}`, e);
        }
    }
}
 

/* =========================================
   CRM System - Main Router Engine (app.js)
   ========================================= */

async function loadComponent(page, _skipUnsavedCheck) {
    if (!_skipUnsavedCheck) {
        const confirmMsg = hasUnsavedChanges();
        if (confirmMsg) {
            const appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
            const isEN = appLang === 'en';
            if (typeof window.customConfirm === 'function') {
                window.customConfirm(
                    confirmMsg,
                    function() {
                        window.isVisitFormChanged = false;
                        loadComponent(page, true);
                    },
                    isEN ? "Unsaved Changes" : "ยังไม่ได้บันทึกข้อมูล",
                    isEN ? "Leave" : "ออก",
                    isEN ? "Stay" : "อยู่ต่อ"
                );
                return;
            }
        }
    }

    const adminOnlyPages = ['organization', 'target', 'matrix', 'assignment', 'indexData', 'dcr', 'media', 'user'];
    if (adminOnlyPages.indexOf(page) !== -1 && !window.myIsGlobalViewer) {
        const appLangGuard = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
        const denyMsg = appLangGuard === 'en'
            ? 'Access restricted to Administrators.'
            : 'เฉพาะผู้ดูแลระบบ (Admin) เท่านั้นที่เข้าถึงเมนูนี้ได้';
        if (typeof window.showToast === 'function') window.showToast(denyMsg, 'warning');
        page = 'visit';
    }

    let url = '';
    switch(page) {
        case 'dashboard': url = './pages/Dashboard.html'; break;
        case 'visit': url = './pages/ManageVisits.html'; break;
        case 'doctor': url = './pages/ManageDoctors.html'; break;
        case 'hospital': url = './pages/ManageHospitals.html'; break;
        case 'organization': url = './pages/ManageOrganization.html'; break; 
        case 'target': url = './pages/ManageTarget.html'; break;
        case 'matrix': url = './pages/ManageMatrix.html'; break; 
        case 'assignment': url = './pages/ManageAssignment.html'; break;
        case 'indexData': url = './pages/ManageIndex.html'; break;
        case 'dcr': url = './pages/ManageDCR.html'; break;
        case 'media': url = './pages/ManageMedia.html'; break;
        case 'user': url = './pages/ManageUsers.html'; break;
        default: page = 'visit'; url = './pages/ManageVisits.html'; 
    }

    window._activeSpaPage = page;

    if (typeof window.updateCrmShellActiveState === 'function') {
        window.updateCrmShellActiveState(page);
    }

    const mainContent = document.getElementById('mainContent');
    if (!mainContent) return;

    const initialLoading = mainContent.querySelector('.text-center.py-5.text-muted');
    if (initialLoading) initialLoading.remove();

    const allViews = mainContent.querySelectorAll('.spa-page-view');
    allViews.forEach(v => v.classList.add('d-none'));

    let pageView = document.getElementById(`view_page_${page}`);

    const enforceLoadingState = () => {
        const langNow = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
        const isEnNow = (langNow === 'en');
        if (page === 'visit') {
            if (typeof window.syncVisitLoadingText === 'function') {
                window.syncVisitLoadingText();
            } else {
                const lt = document.getElementById('loadingTitleText');
                const ld = document.getElementById('loadingDescText');
                if (lt) { lt.removeAttribute('data-i18n'); lt.textContent = isEnNow ? 'Loading visits...' : 'กำลังโหลดข้อมูลการเยี่ยม...'; }
                if (ld) { ld.removeAttribute('data-i18n'); ld.textContent = isEnNow ? 'Checking access rights and retrieving visit logs.' : 'กำลังตรวจสอบสิทธิ์และดึงข้อมูลการเยี่ยม...'; }
            }
            const vList = document.getElementById('visitListView');
            const vMain = document.getElementById('visitMainContentContainer');
            const vCal = document.getElementById('visitCalendarZone');
            if (vList) vList.classList.add('is-loading');
            if (vMain) vMain.style.setProperty('display', 'none', 'important');
            if (vCal) vCal.style.setProperty('display', 'none', 'important');
        } else if (page === 'doctor') {
            if (typeof window.syncDocLoadingText === 'function') {
                window.syncDocLoadingText();
            } else {
                const dlt = document.getElementById('docLoadingTitleText');
                const dld = document.getElementById('docLoadingDescText');
                if (dlt) { dlt.removeAttribute('data-i18n'); dlt.textContent = isEnNow ? 'Loading doctors...' : 'กำลังโหลดข้อมูลแพทย์...'; }
                if (dld) { dld.removeAttribute('data-i18n'); dld.textContent = isEnNow ? 'Checking access rights and retrieving doctor profiles.' : 'กำลังตรวจสอบสิทธิ์และดึงข้อมูลแพทย์...'; }
            }
        }
        // Prevent '+ Add New Doctor' / '+ Add New Visit' flash during first paint
        if (typeof window.syncCxTopbarActionButtons === 'function') {
            window.syncCxTopbarActionButtons();
        }
    };

    // 🌟 โหลด Controller Script ล่วงหน้าก่อนรัน Logic หน้าจอ
    await ensureControllerLoaded(page);

    if (window._activeSpaPage !== page) return;
    mainContent.querySelectorAll('.spa-page-view').forEach(v => v.classList.add('d-none'));

    if (pageView) {
        pageView.classList.remove('d-none');
        enforceLoadingState();

        if (typeof window.syncCxTopbarActionButtons === 'function') window.syncCxTopbarActionButtons();
        if (page === 'doctor') {
            if (typeof window.switchDoctorView === 'function') window.switchDoctorView('doctorListView');
            if (typeof window.upgradeCxTableHeaders === 'function') window.upgradeCxTableHeaders('doctors');
            if (typeof window.initDoctorPage === 'function') await window.initDoctorPage(false);
        } else if (page === 'visit') {
            const _jumpingToVisitForm = !!(sessionStorage.getItem('returnToDocId') || sessionStorage.getItem('pendingEditVisitId'));
            if (_jumpingToVisitForm) {
                if (typeof window.switchVisitView === 'function') window.switchVisitView('visitFormView');
            } else {
                if (typeof window.switchVisitView === 'function') window.switchVisitView('visitListView');
                enforceLoadingState();
            }
            if (typeof window.upgradeCxTableHeaders === 'function') window.upgradeCxTableHeaders('visits');
            if (typeof window.initVisitPage === 'function') await window.initVisitPage(false);
        } else if (page === 'matrix') {
            if (typeof window.switchMatrixView === 'function') window.switchMatrixView('matrixListView');
            if (typeof window.initManageMatrixPage === 'function') await window.initManageMatrixPage();
        } else if (page === 'organization') { // 🌟 เรียกรีโหลดข้อมูล Organization เมื่อเปลี่ยนกลับมาหน้านี้
            if (typeof window.forceReloadOrgData === 'function') await window.forceReloadOrgData();
        }

        return;
    }

    try {
        const _pageQs = window.APP_VER ? `?v=${encodeURIComponent(window.APP_VER)}` : '';
        const response = await fetch(`${url}${_pageQs}`);
        if (!response.ok) throw new Error('File not found at ' + url);
        const html = await response.text();

        if (window._activeSpaPage !== page) return;
        mainContent.querySelectorAll('.spa-page-view').forEach(v => v.classList.add('d-none'));

        const existingView = document.getElementById(`view_page_${page}`);
        if (existingView) {
            existingView.classList.remove('d-none');
            return;
        }
        
        pageView = document.createElement('div');
        pageView.id = `view_page_${page}`;
        pageView.className = 'spa-page-view';
        pageView.innerHTML = html;

        mainContent.appendChild(pageView);
        
        enforceLoadingState(); 

        const scriptElements = pageView.querySelectorAll('script');
        scriptElements.forEach(s => {
            if (s.src && s.src.includes('controllers/')) return;
            const code = s.textContent || s.innerText;
            const newScript = document.createElement('script');
            if (s.src) newScript.src = s.src;
            else if (code) newScript.text = code;
            document.head.appendChild(newScript).parentNode.removeChild(newScript);
        });

        // 🌟 Exec Lifecycle สำหรับหน้าที่เพิ่งฉีด HTML ครั้งแรก
        if (page === 'doctor') {
            if (typeof window.syncDocLoadingText === 'function') window.syncDocLoadingText();
            if (typeof window.syncCxTopbarActionButtons === 'function') window.syncCxTopbarActionButtons();
            if (typeof window.switchDoctorView === 'function') window.switchDoctorView('doctorListView');
            if (typeof window.upgradeCxTableHeaders === 'function') window.upgradeCxTableHeaders('doctors');
            if (typeof window.initDoctorPage === 'function') await window.initDoctorPage(false);
            if (typeof window.syncDoctorResetBtn === 'function') window.syncDoctorResetBtn();
        } else if (page === 'visit') {
            const _jumpingToVisitFormFirst = !!(sessionStorage.getItem('returnToDocId') || sessionStorage.getItem('pendingEditVisitId'));
            if (_jumpingToVisitFormFirst) {
                if (typeof window.switchVisitView === 'function') window.switchVisitView('visitFormView');
            } else {
                if (typeof window.switchVisitView === 'function') window.switchVisitView('visitListView');
                enforceLoadingState();
            }
            if (typeof window.initVisitPage === 'function') await window.initVisitPage(false);
        } else if (page === 'matrix') {
            if (typeof window.switchMatrixView === 'function') window.switchMatrixView('matrixListView');
            if (typeof window.initManageMatrixPage === 'function') await window.initManageMatrixPage();
        } else if (page === 'organization') {
            if (typeof window.forceReloadOrgData === 'function') await window.forceReloadOrgData();
        }
        
        
        if (typeof setLanguage === 'function' && typeof currentLang !== 'undefined') setLanguage(currentLang);
        if (typeof window.syncDocLoadingText === 'function') window.syncDocLoadingText();
        if (typeof window.syncVisitLoadingText === 'function') window.syncVisitLoadingText();
        if (typeof window.syncCxTopbarActionButtons === 'function') window.syncCxTopbarActionButtons();

    } catch (error) {
        console.error('Error loading component:', error);
        if (window._activeSpaPage !== page) return;
        mainContent.querySelectorAll('.spa-page-view').forEach(v => v.classList.add('d-none'));
        const errDiv = document.createElement('div');
        errDiv.className = 'spa-page-view';
        errDiv.innerHTML = `<div class="alert alert-danger m-4 text-center fw-bold">❌ Failed to load page (${url}) - Please check file path.</div>`;
        mainContent.appendChild(errDiv);
    }
}
  
// 🔐 v7.38 Unified Role-Based Product & Visit Scope Engine (Single Source of Truth)
window.filterProductsByUserScope = function(allProducts, teamProdLinks, teamsList, territoriesList, includeInactive) {
    const prods = Array.isArray(allProducts) ? allProducts : [];
    const activeProds = includeInactive
        ? prods.slice()
        : prods.filter(function(p) {
            const st = String((p && (p.Status !== undefined ? p.Status : p.status)) || 'Active').trim().toLowerCase();
            return st !== 'inactive' && st !== 'false' && st !== '0';
        });

    let crmUser = null;
    try { crmUser = JSON.parse(sessionStorage.getItem('crmUser')); } catch (e) {}
    const roleUpper = String((crmUser && (crmUser.Role || crmUser.role)) || window.myUserRole || '').toUpperCase().trim();
    const adminRoles = ['ADMIN', 'STAFF', 'DIRECTOR', 'EXECUTIVE', 'SYSTEM ADMIN'];

    const isGlobal = !!(window.myIsGlobalViewer || adminRoles.indexOf(roleUpper) !== -1);
    if (isGlobal) {
        window.myAllowedProductIds = activeProds.map(function(p) { return String(p.Product_ID || p.id || '').trim().toLowerCase(); }).filter(Boolean);
        window._teamProductsScopedReady = true;
        return activeProds;
    }

    const isPM = !!(window.myIsProductManager || roleUpper.indexOf('PRODUCT MANAGER') !== -1 || roleUpper === 'PM');
    const isBuHead = !!(window.myIsBuHead || (!isPM && (roleUpper.indexOf('BU') !== -1 || roleUpper.indexOf('HEAD') !== -1)));
    const isManager = !!(window.myIsManager || (!isPM && !isBuHead && (roleUpper.indexOf('MANAGER') !== -1 || roleUpper.indexOf('LEAD') !== -1)));

    const allowedSet = new Set();

    if (isPM) {
        let pmIds = [];
        try {
            const raw = sessionStorage.getItem('pmProducts');
            const parsed = raw ? JSON.parse(raw) : [];
            if (Array.isArray(parsed)) pmIds = parsed;
        } catch (e) {}
        if (Array.isArray(window._cachedPmProductIds) && window._cachedPmProductIds.length > 0) {
            pmIds = pmIds.concat(window._cachedPmProductIds);
        }
        pmIds.forEach(function(id) {
            const clean = String(id || '').trim().toLowerCase();
            if (clean) allowedSet.add(clean);
        });
    } else {
        const tms = Array.isArray(teamsList) ? teamsList : (window.globalTeamList || (window.DocManagerCache && window.DocManagerCache.teamList) || []);
        const trs = Array.isArray(territoriesList) ? territoriesList : (window.globalTerritoryList || window.globalTerritories || []);
        const links = Array.isArray(teamProdLinks) ? teamProdLinks : ((window.VisitManagerCache && window.VisitManagerCache.teamProdLinks) || (window.DocManagerCache && window.DocManagerCache.teamProdLinks) || []);

        const userBu = String((crmUser && (crmUser.BU_ID || crmUser.BU || crmUser.bu_id)) || window.myUserBuId || '').trim().toLowerCase();
        const userTeam = String((crmUser && (crmUser.Team_ID || crmUser.Team || crmUser.team_id)) || window.myUserTeamId || '').trim().toLowerCase();
        const userTerr = String((crmUser && (crmUser.Territory_ID || crmUser.Territory || crmUser.territory_id)) || window.myUserTerritoryId || '').trim().toLowerCase();

        const targetTeamSet = new Set();

        if (isBuHead && userBu) {
            tms.forEach(function(tm) {
                const bId = String(tm.BU_ID || tm.BU || '').trim().toLowerCase();
                const tId = String(tm.Team_ID || tm.id || tm.Team || '').trim().toLowerCase();
                if (bId === userBu && tId) targetTeamSet.add(tId);
            });
        } else {
            if (userTeam) targetTeamSet.add(userTeam);
            if (userTerr && trs.length > 0) {
                const mTer = trs.find(function(t) {
                    return String(t.Territory_ID || t.id || t.Territory || '').trim().toLowerCase() === userTerr;
                });
                if (mTer) {
                    const pTeam = String(mTer.Team_ID || mTer.Team || '').trim().toLowerCase();
                    if (pTeam) targetTeamSet.add(pTeam);
                }
            }
            if (isManager && Array.isArray(window.myAllowedTeamIds)) {
                window.myAllowedTeamIds.forEach(function(tid) {
                    const cleanT = String(tid || '').trim().toLowerCase();
                    if (cleanT) targetTeamSet.add(cleanT);
                });
            }
        }

        links.forEach(function(lk) {
            const lkTeam = String(lk.Team_ID || lk.Team || '').trim().toLowerCase();
            if (targetTeamSet.has(lkTeam)) {
                const pId = String(lk.Product_ID || lk.Product || '').trim().toLowerCase();
                if (pId) allowedSet.add(pId);
            }
        });
    }

    const scoped = activeProds.filter(function(p) {
        const pid = String(p.Product_ID || p.id || '').trim().toLowerCase();
        const pnm = String(p.Product || p.Product_Name || '').trim().toLowerCase();
        return (pid && allowedSet.has(pid)) || (pnm && allowedSet.has(pnm));
    });

    window.myAllowedProductIds = scoped.map(function(p) { return String(p.Product_ID || p.id || '').trim().toLowerCase(); }).filter(Boolean);
    window._teamProductsScopedReady = true;
    return scoped;
};

window.isVisitInUserRoleScope = function(visitRow, visitProductIds, allowedProdIdsOverride) {
    if (!visitRow) return false;
    if (window.myIsGlobalViewer) return true;

    let crmUser = null;
    try { crmUser = JSON.parse(sessionStorage.getItem('crmUser')); } catch (e) {}
    const myRepId = String((crmUser && (crmUser.Rep_ID || crmUser.id || crmUser.User_ID)) || '').trim().toLowerCase();
    const myEmail = String((crmUser && (crmUser.Email || crmUser.email)) || '').trim().toLowerCase();
    const myName = String((crmUser && (crmUser.Rep_Name || crmUser.Name)) || '').trim().toLowerCase();

    const vRepId = String(visitRow.Rep_ID || visitRow.rep_id || '').trim().toLowerCase();
    const vWho = String(visitRow.Whoupdated || visitRow.whoupdated || '').trim().toLowerCase();
    const isOwnVisit = (myRepId && vRepId === myRepId) || (myEmail && vWho === myEmail) || (myName && vWho === myName);
    if (isOwnVisit) return true;

    const allowedReps = (Array.isArray(window.myAllowedRepIds) ? window.myAllowedRepIds : []).map(function(r) { return String(r || '').trim().toLowerCase(); }).filter(Boolean);
    const allowedProds = (Array.isArray(allowedProdIdsOverride) ? allowedProdIdsOverride : (window.myAllowedProductIds || [])).map(function(p) { return String(p || '').trim().toLowerCase(); }).filter(Boolean);
    const vpIds = (Array.isArray(visitProductIds) ? visitProductIds : []).map(function(p) { return String(p || '').trim().toLowerCase(); }).filter(Boolean);

    const hasScopedProduct = (allowedProds.length > 0 && vpIds.some(function(pid) { return allowedProds.indexOf(pid) !== -1; }));
    const isAllowedRep = (vRepId && allowedReps.indexOf(vRepId) !== -1);

    if (window.myIsProductManager) {
        return hasScopedProduct;
    }
    if (window.myIsBuHead) {
        return isAllowedRep || hasScopedProduct;
    }
    if (window.myIsManager) {
        return isAllowedRep;
    }
    return false;
};

// 🌐 Helper กลางสำหรับส่งข้อมูลสิทธิ์เข้าสู่ Supabase RPC (v7.5)
window.getCrmRoleScope = function() {
    let crmUser = null;
    try { crmUser = JSON.parse(sessionStorage.getItem('crmUser')); } catch (e) {}
    let pmProdIds = [];
    try {
        const raw = sessionStorage.getItem('pmProducts');
        const parsed = raw ? JSON.parse(raw) : [];
        if (Array.isArray(parsed)) pmProdIds = parsed.map(x => String(x).trim()).filter(Boolean);
    } catch (e) {}

    let roleMode = 'SALES';
    if (window.myIsGlobalViewer) roleMode = 'GLOBAL';
    else if (window.myIsProductManager) roleMode = 'PRODUCT_MANAGER';
    else if (window.myIsBuHead) roleMode = 'BU_HEAD';
    else if (window.myIsManager) roleMode = 'MANAGER';

    return {
        roleMode: roleMode,
        repId: crmUser ? (String(crmUser.Rep_ID || crmUser.id || crmUser.uid || '').trim() || null) : null,
        buId: window.myUserBuId ? String(window.myUserBuId).trim() : null,
        teamId: window.myUserTeamId ? String(window.myUserTeamId).trim() : null,
        territoryId: window.myUserTerritoryId ? String(window.myUserTerritoryId).trim() : null,
        productIds: pmProdIds.length > 0 ? pmProdIds : null
    };
};

// 🛡️ ฟังก์ชันตรวจสอบ Session และคำนวณ ID สิทธิ์ล่วงหน้า
async function checkSession() {
    const userStr = sessionStorage.getItem('crmUser');
    const loginScreen = document.getElementById('loginScreen') || document.getElementById('loginComponent'); 
    const appContainer = document.getElementById('appContainer');

    if (userStr) {
        const user = JSON.parse(userStr);
        
        if (loginScreen) {
            loginScreen.classList.remove('d-flex');
            loginScreen.classList.add('d-none');
            loginScreen.style.setProperty('display', 'none', 'important');
        }
        const loginWrapEl = document.getElementById('loginComponent');
        if (loginWrapEl) {
            loginWrapEl.classList.add('d-none');
            loginWrapEl.style.setProperty('display', 'none', 'important');
        }
        if (appContainer) {
            appContainer.classList.remove('d-none');
            appContainer.style.display = 'block';
        }
        
        const nameDisplay = document.getElementById('displayUserName');
        const roleDisplay = document.getElementById('displayUserRole');
        const dName = user.Rep_Name || user.rep_name || user.name || user.Email || user.email;
        const uRole = user.Role || user.role || 'User';
        
        if(nameDisplay) nameDisplay.innerText = dName; 
        if(roleDisplay) roleDisplay.innerText = uRole;
        
        const roleUpper = String(uRole).toUpperCase().trim();
        const sb = window.supabaseClient || window.supabase;
        
        window.myUserRole = roleUpper;
        window.myUserBuId = user.BU_ID || user.bu_id || null;
        window.myUserTeamId = user.Team_ID || user.team_id || null;
        window.myUserTerritoryId = user.Territory_ID || user.territory_id || user.Area_ID || null;
        
        const adminRoles = ['ADMIN', 'STAFF', 'DIRECTOR', 'EXECUTIVE', 'SYSTEM ADMIN'];
        window.myIsGlobalViewer = adminRoles.indexOf(roleUpper) !== -1;
        window.myIsProductManager = roleUpper.indexOf('PRODUCT MANAGER') !== -1 || roleUpper === 'PM';
        window.myIsBuHead = !window.myIsGlobalViewer && !window.myIsProductManager && 
                            (roleUpper.indexOf('BU') !== -1 || roleUpper.indexOf('HEAD') !== -1);
        window.myIsManager = !window.myIsGlobalViewer && !window.myIsProductManager && !window.myIsBuHead && 
                             (roleUpper.indexOf('MANAGER') !== -1 || roleUpper.indexOf('LEAD') !== -1);
        window.myIsSalesRole = !window.myIsGlobalViewer && !window.myIsProductManager && !window.myIsBuHead && !window.myIsManager;

        var myAllowedRepIds = [String(user.Rep_ID || user.id || user.uid || '').trim()];
        var myAllowedTerIds = [];
        var myAllowedDocIds = [];

        if (sb && window.myIsProductManager) {
            let existingPm = [];
            try { existingPm = JSON.parse(sessionStorage.getItem('pmProducts') || '[]'); } catch (e) {}
            if (!Array.isArray(existingPm) || existingPm.length === 0) {
                try {
                    const myUid = String(user.Rep_ID || user.id || user.uid || '').trim();
                    if (myUid) {
                        const { data: rpRows } = await sb.from('Rep_Products').select('Product_ID').eq('Rep_ID', myUid);
                        const fetchedPm = (rpRows || []).map(r => String(r.Product_ID || '').trim()).filter(Boolean);
                        window._cachedPmProductIds = fetchedPm;
                        sessionStorage.setItem('pmProducts', JSON.stringify(fetchedPm));
                    }
                } catch (pmErr) {}
            } else {
                window._cachedPmProductIds = existingPm;
            }
        }

        window._rpcScopeReady = false;
        if (sb && typeof window.getCrmRoleScope === 'function') {
            try {
                const sc = window.getCrmRoleScope();
                const { data: scopeData, error: scopeErr } = await sb.rpc('rpc_get_user_scope', {
                    p_role_mode: sc.roleMode,
                    p_rep_id: sc.repId,
                    p_bu_id: sc.buId,
                    p_team_id: sc.teamId,
                    p_territory_id: sc.territoryId,
                    p_product_ids: sc.productIds
                });
                if (!scopeErr && scopeData) {
                    if (Array.isArray(scopeData.rep_ids) && scopeData.rep_ids.length > 0) {
                        myAllowedRepIds = scopeData.rep_ids;
                    }
                    myAllowedTerIds = Array.isArray(scopeData.territory_ids) ? scopeData.territory_ids : [];
                    window._rpcScopeReady = true;
                }
            } catch (rpcErr) {
                console.warn("rpc_get_user_scope fallback:", rpcErr);
            }
        }

        if (!window._rpcScopeReady && !window.myIsGlobalViewer && sb) {
            try {
                if (window.myIsProductManager) {
                    var pmProdsRaw = sessionStorage.getItem('pmProducts');
                    var pmProdIds = pmProdsRaw ? JSON.parse(pmProdsRaw) : [];

                    if (pmProdIds.length > 0) {
                        const { data: vpDocs } = await sb.from('Visit_Products').select('Visit_ID').in('Product_ID', pmProdIds);
                        const vIds = [...new Set((vpDocs || []).map(vp => vp.Visit_ID).filter(Boolean))];
                        const vChunks = (typeof window.chunkArray === 'function') ? window.chunkArray(vIds, 100) : [vIds];
                        for (let ci = 0; ci < vChunks.length; ci++) {
                            if (vChunks[ci].length === 0) continue;
                            const { data: vLogs } = await sb.from('Visit_Logs').select('Doc_ID').in('Visit_ID', vChunks[ci]);
                            (vLogs || []).forEach(v => {
                                var did = String(v.Doc_ID).trim();
                                if (did && myAllowedDocIds.indexOf(did) === -1) myAllowedDocIds.push(did);
                            });
                        }
                    }
                } else if (window.myIsBuHead && window.myUserBuId) {
                    const { data: teams } = await sb.from('Team').select('Team_ID').eq('BU_ID', window.myUserBuId);
                    const teamIds = (teams || []).map(t => String(t.Team_ID));
                    
                    if (teamIds.length > 0) {
                        const { data: terrs } = await sb.from('Territory').select('Territory_ID').in('Team_ID', teamIds);
                        myAllowedTerIds = (terrs || []).map(t => String(t.Territory_ID));
                        
                        const { data: users } = await sb.from('Rep_Users').select('Rep_ID, Role').in('BU_ID', [window.myUserBuId]);
                        (users || []).forEach(u => {
                            var uid = String(u.Rep_ID).trim();
                            var uRoleStr = String(u.Role || '').toUpperCase();
                            var isExclRole = uRoleStr.indexOf('ADMIN') !== -1 || uRoleStr.indexOf('STAFF') !== -1 || uRoleStr.indexOf('DIRECTOR') !== -1;
                            if (uid && !isExclRole && myAllowedRepIds.indexOf(uid) === -1) myAllowedRepIds.push(uid);
                        });
                    }
                } else if (window.myIsManager && window.myUserTeamId) {
                    const { data: terrs } = await sb.from('Territory').select('Territory_ID').eq('Team_ID', window.myUserTeamId);
                    myAllowedTerIds = (terrs || []).map(t => String(t.Territory_ID));

                    const { data: users } = await sb.from('Rep_Users').select('Rep_ID, Role').eq('Team_ID', window.myUserTeamId);
                    (users || []).forEach(u => {
                        var uid = String(u.Rep_ID).trim();
                        var uRoleStr = String(u.Role || '').toUpperCase();
                        var isExclRole = uRoleStr.indexOf('ADMIN') !== -1 || uRoleStr.indexOf('STAFF') !== -1 || uRoleStr.indexOf('DIRECTOR') !== -1;
                        if (uid && !isExclRole && myAllowedRepIds.indexOf(uid) === -1) {
                            myAllowedRepIds.push(uid);
                        }
                    });
                } else if (window.myIsSalesRole && window.myUserTerritoryId) {
                    myAllowedTerIds = [String(window.myUserTerritoryId)];
                }

                if (!window.myIsProductManager && myAllowedTerIds.length > 0) {
                    const { data: assignRes } = await sb.from('Assignment').select('Account_ID, Type, Territory_ID').in('Territory_ID', myAllowedTerIds);
                    (assignRes || []).forEach(a => {
                        if (a.Type === 'Doctor') {
                            var docId = String(a.Account_ID).trim();
                            if (docId && myAllowedDocIds.indexOf(docId) === -1) {
                                myAllowedDocIds.push(docId);
                            }
                        }
                    });
                }
            } catch(err) {
                console.warn("Pre-calculate permission IDs warning:", err);
            }
        }

        window.myAllowedRepIds = myAllowedRepIds;
        window.myAllowedTerIds = myAllowedTerIds;
        window.myAllowedDocIds = myAllowedDocIds;
        if (sb && window.myIsBuHead && window.myUserBuId) {
            try {
                const { data: buRow } = await sb.from('BU').select('*').eq('BU_ID', window.myUserBuId).maybeSingle();
                if (buRow) {
                    const bNm = buRow.BU || buRow.BU_Name || buRow.Name || '';
                    if (bNm) {
                        sessionStorage.setItem('cxCachedBuId', String(window.myUserBuId).toLowerCase());
                        sessionStorage.setItem('cxCachedBuName', bNm);
                    }
                }
            } catch (buErr) {}
        } else if (sb && window.myIsManager && window.myUserTeamId) {
            try {
                const { data: tmRow } = await sb.from('Team').select('*').eq('Team_ID', window.myUserTeamId).maybeSingle();
                if (tmRow) {
                    const tNm = tmRow.Team || tmRow.Team_Name || tmRow.Name || '';
                    if (tNm) {
                        sessionStorage.setItem('cxCachedTeamId', String(window.myUserTeamId).toLowerCase());
                        sessionStorage.setItem('cxCachedTeamName', tNm);
                    }
                }
            } catch (tmErr) {}
        }
        if (typeof window.updateCxHeaderScopeChip === 'function') window.updateCxHeaderScopeChip();
        if (typeof window.updateCxHeaderDateChip === 'function') window.updateCxHeaderDateChip();

        const adminItems = document.querySelectorAll('.admin-only');
        adminItems.forEach(el => {
            if (window.myIsGlobalViewer) {
                el.classList.remove('d-none');
            } else {
                el.classList.add('d-none');
            }
            el.style.display = '';
        });

        await loadComponent('visit');

    } else {
        const loginWrapEl = document.getElementById('loginComponent');
        if (loginWrapEl) {
            loginWrapEl.classList.remove('d-none');
            loginWrapEl.style.removeProperty('display');
        }
        if (loginScreen) {
            loginScreen.classList.remove('d-none');
            loginScreen.classList.add('d-flex');
            loginScreen.style.removeProperty('display');

            const expireReason = sessionStorage.getItem('session_expired_reason');
            const alertBanner = document.getElementById('loginAlertBanner');

            if (expireReason === 'idle_timeout' && alertBanner) {
                const appLang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'th';
                const msgText = appLang === 'en'
                    ? 'Session expired due to 30 mins of inactivity. Please log in again.'
                    : 'หมดเวลาการเชื่อมต่อเนื่องจากไม่มีการใช้งานระบบเกิน 30 นาที กรุณาเข้าสู่ระบบใหม่อีกครั้ง';

                alertBanner.className = 'login-alert-banner is-warning text-start mb-3 fade-in-up';
                alertBanner.removeAttribute('style');
                alertBanner.innerHTML = `<i class="fa-solid fa-clock-rotate-left"></i><span>${msgText}</span>`;

                sessionStorage.removeItem('session_expired_reason');
            }
        }
        if (appContainer) {
            appContainer.classList.add('d-none');
            appContainer.style.display = 'none';
        }
    }
}

async function logout() {
    window._rpcScopeReady = false;
    if (typeof window.resetCxTableFilterCache === 'function') window.resetCxTableFilterCache();
    try {
        var btn = document.getElementById('logoutBtn');
        if (btn) btn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Logging out...';

        sessionStorage.clear();
        localStorage.clear();

        if (window.DocManagerCache) window.DocManagerCache.isLoaded = false;
        if (window.VisitManagerCache) window.VisitManagerCache.isLoaded = false;
        if (window.HospManagerCache) window.HospManagerCache.isLoaded = false;

        const sb = window.supabaseClient || window.supabase;
        if (sb && sb.auth) {
            await sb.auth.signOut();
        }
    } catch (e) {
        console.error("Logout Error:", e);
    } finally {
        window.location.reload(true);
    }
}

// ==========================================
// 🛡️ IDLE TIMEOUT SECURITY (Auto Logout)
// ==========================================

let idleLastActivity = Date.now();
const IDLE_TIMEOUT_MINUTES = 30;
const IDLE_TIMEOUT_MS = IDLE_TIMEOUT_MINUTES * 60 * 1000;

function resetIdleTimer() {
    idleLastActivity = Date.now();
}

function checkIdleStatus() {
    const userStr = sessionStorage.getItem('crmUser');
    if (!userStr) return; 

    const currentTime = Date.now();
    if (currentTime - idleLastActivity > IDLE_TIMEOUT_MS) {
        console.log('Session expired due to inactivity.');
        
        sessionStorage.setItem('session_expired_reason', 'idle_timeout');
        
        if (typeof logout === 'function') {
            logout();
        } else {
            sessionStorage.clear();
            window.location.reload();
        }
    }
}

function initIdleTimeout() {
    const activeEvents = ['mousemove', 'keydown', 'mousedown', 'click', 'scroll', 'touchstart'];
    
    activeEvents.forEach(event => {
        document.addEventListener(event, resetIdleTimer, { passive: true });
    });

    setInterval(checkIdleStatus, 60000);
}

initIdleTimeout();

 

// ==========================================
// 🧭 CX SMART PLANNER LEFT APP RAIL CONTROLLER (v6.7)
// ==========================================
window._crmSubtitleFallback = {
    visit:        'Field Activity, Doctor Visit Logs & Relationship Tracker',
    doctor:       'Doctor Profiles, Workplaces & Target Visits Management',
    hospital:     'Hospital Directory, Provinces & Affiliated Doctors',
    organization: 'Organization — Business Units, Teams, Products & Territory Structure',
    target:       'Manage Targets — Target Call Frequency Rules by Classification',
    matrix:       'Matrix — Adoption & Potential Classification Rating Matrix',
    assignment:   'Assignment — Doctor & Hospital Territory Mapping',
    indexData:    'Settings — System Master Data, Categories & Visit Form Config',
    dcr:          'DCR Approvals — Review & Approve Data Change Requests',
    media:        'Media Management — e-Detailing Slides, PDFs & Video Library',
    user:         'Users Management — User Accounts, Roles & Territory Access Scopes'
};

window.updateCrmHeaderSubtitle = function(page) {
    const subEl = document.getElementById('crmHeaderSubtitle');
    if (!subEl) return;
    const keyPage = (page && window._crmSubtitleFallback[page]) ? page : 'visit';
    const i18nKey = 'sub_' + keyPage;
    let text = '';
    if (typeof t === 'function') {
        const translated = t(i18nKey);
        if (translated && translated !== i18nKey) text = translated;
    }
    subEl.innerText = text || window._crmSubtitleFallback[keyPage];
};



// ✨ v7.8 Header Live Context Strip, Scope Chip, Density Toggle & Topbar Insights
window.updateCxHeaderDateChip = function() {
    var el = document.getElementById('cxHdrDateText');
    if (!el) return;
    var lang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'en';
    var now = new Date();
    try {
        el.textContent = now.toLocaleDateString(lang === 'th' ? 'th-TH' : 'en-GB', {
            day: '2-digit', month: 'short', year: 'numeric'
        });
    } catch (e) {
        el.textContent = now.toISOString().slice(0, 10);
    }
};

window.updateCxHeaderScopeChip = function() {
    var chip = document.getElementById('cxHdrScopeChip');
    if (!chip) return;
    var role = String(window.myUserRole || '').toUpperCase();
    var iconCls = 'fa-solid fa-layer-group';
    var label = 'All Scope';
    var tone = 'scope-blue';

    if (window.myIsGlobalViewer) {
        iconCls = 'fa-solid fa-globe';
        label = 'All BUs';
        tone = 'scope-indigo';
    } else if (window.myIsProductManager) {
        iconCls = 'fa-solid fa-pills';
        label = 'PM Scope';
        tone = 'scope-violet';
    } else if (window.myIsBuHead) {
        var buId = String(window.myUserBuId || '').toLowerCase();
        var buArr = (window.globalBUs && window.globalBUs.length) ? window.globalBUs : ((window.globalBuList && window.globalBuList.length) ? window.globalBuList : ((window.VisitManagerCache && window.VisitManagerCache.bus && window.VisitManagerCache.bus.length) ? window.VisitManagerCache.bus : ((window.DocManagerCache && window.DocManagerCache.bus) || [])));
        var buObj = buArr.find(function(b) { return String(b.BU_ID || b.id || '').toLowerCase() === buId; });
        var buName = buObj ? (buObj.BU || buObj.BU_Name || buObj.Name || '') : '';
        if (buName && buId) {
            try {
                sessionStorage.setItem('cxCachedBuId', buId);
                sessionStorage.setItem('cxCachedBuName', buName);
            } catch (e) {}
        } else if (buId) {
            try {
                if (sessionStorage.getItem('cxCachedBuId') === buId) {
                    buName = sessionStorage.getItem('cxCachedBuName') || '';
                }
            } catch (e) {}
        }
        iconCls = 'fa-solid fa-building-user';
        label = buName ? ('BU: ' + buName) : 'BU Head';
        tone = 'scope-sky';
    } else if (window.myIsManager) {
        var tmId = String(window.myUserTeamId || '').toLowerCase();
        var tmArr = (window.globalTeamList && window.globalTeamList.length) ? window.globalTeamList : ((window.VisitManagerCache && window.VisitManagerCache.teams && window.VisitManagerCache.teams.length) ? window.VisitManagerCache.teams : ((window.DocManagerCache && window.DocManagerCache.teamList) || []));
        var tmObj = tmArr.find(function(t) { return String(t.Team_ID || t.id || '').toLowerCase() === tmId; });
        var tmName = tmObj ? (tmObj.Team || tmObj.Team_Name || tmObj.Name || '') : '';
        if (tmName && tmId) {
            try {
                sessionStorage.setItem('cxCachedTeamId', tmId);
                sessionStorage.setItem('cxCachedTeamName', tmName);
            } catch (e) {}
        } else if (tmId) {
            try {
                if (sessionStorage.getItem('cxCachedTeamId') === tmId) {
                    tmName = sessionStorage.getItem('cxCachedTeamName') || '';
                }
            } catch (e) {}
        }
        iconCls = 'fa-solid fa-people-group';
        label = tmName || 'Team Scope';
        tone = 'scope-teal';
    } else {
        iconCls = 'fa-solid fa-location-dot';
        label = role ? 'My Territory' : 'Field Scope';
        tone = 'scope-mint';
    }

    chip.className = 'cx-scope-badge d-none d-md-inline-flex ' + tone;
    chip.innerHTML = '<i class="' + iconCls + '"></i><span>' + label + '</span>';
};

// v7.9: Duplicate header Pending/DCR pills removed (shown on KPI cards directly below)
window.updateCxHeaderCounters = function() {
    window.markCxSyncedNow();
};

window.markCxSyncedNow = function() {
    var el = document.getElementById('cxHdrSyncTime');
    var chip = document.getElementById('cxHdrDateChip');
    var now = new Date();
    var hh = String(now.getHours()).padStart(2, '0');
    var mm = String(now.getMinutes()).padStart(2, '0');
    var lang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'en';
    if (el) {
        el.textContent = '· ' + hh + ':' + mm;
    }
    if (chip) {
        chip.title = (lang === 'th' ? 'อัปเดตล่าสุด ' : 'Last synced ') + hh + ':' + mm;
    }
};

window.cxJumpPendingVisits = async function() {
    if (window._activeSpaPage !== 'visit') {
        await loadComponent('visit');
    }
    setTimeout(function() {
        if (typeof window.clickStatCard === 'function') window.clickStatCard('Pending');
    }, 100);
};

window.cxJumpDcrDoctors = async function() {
    if (window._activeSpaPage !== 'doctor') {
        await loadComponent('doctor');
    }
    setTimeout(function() {
        if (typeof window.clickDocStatCard === 'function') window.clickDocStatCard('DCR_PENDING');
    }, 120);
};

window.applyCxTableDensity = function(mode) {
    var isComfy = (mode === 'comfy');
    document.body.classList.toggle('cx-density-comfy', isComfy);
    var lbl = document.getElementById('cxDensityLabel');
    var btn = document.getElementById('cxDensityToggleBtn');
    var lang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'en';
    if (lbl) {
        lbl.textContent = isComfy ? (lang === 'th' ? 'โปร่ง' : 'Comfy') : (lang === 'th' ? 'กระชับ' : 'Compact');
    }
    if (btn) {
        btn.classList.toggle('is-comfy', isComfy);
    }
};

window.toggleCxTableDensity = function() {
    var cur = localStorage.getItem('crmTableDensity') === 'comfy' ? 'comfy' : 'compact';
    var next = (cur === 'comfy') ? 'compact' : 'comfy';
    localStorage.setItem('crmTableDensity', next);
    window.applyCxTableDensity(next);
};

// Inject sleek Submission Rate / Quick-Filter strip right into the blank middle of .cx-page-topbar
window.renderCxVisitTopbarInsight = function(total, pending, submitted) {
    var topbar = document.querySelector('#visitListView .cx-page-topbar');
    if (!topbar) return;
    var strip = document.getElementById('cxVisitTopbarInsight');
    if (!strip) {
        strip = document.createElement('div');
        strip.id = 'cxVisitTopbarInsight';
        strip.className = 'cx-topbar-insight d-none d-xl-flex';
        var kids = topbar.children;
        if (kids.length >= 2) topbar.insertBefore(strip, kids[1]);
        else topbar.appendChild(strip);
    }
    var tVal = Math.max(0, parseInt(total, 10) || 0);
    var sVal = Math.max(0, parseInt(submitted, 10) || 0);
    var pVal = Math.max(0, parseInt(pending, 10) || 0);
    var pct = tVal > 0 ? Math.round((sVal / tVal) * 100) : 0;
    var lang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'en';
    var activeQ = window._cxVisitQuickRange || 'all';
    var coachOn = !!(document.getElementById('filterVisitCoaching') && document.getElementById('filterVisitCoaching').checked);

    strip.innerHTML =
        '<div class="cx-rate-box" title="' + (lang === 'th' ? 'สัดส่วนบันทึกที่ส่งแล้ว' : 'Submitted Completion Rate') + '">' +
            '<div class="cx-rate-top">' +
                '<span class="cx-rate-lbl">' + (lang === 'th' ? 'อัตราการส่ง' : 'Submitted Rate') + '</span>' +
                '<span class="cx-rate-pct">' + pct + '%</span>' +
                '<span class="cx-rate-sub">(' + sVal.toLocaleString() + '/' + tVal.toLocaleString() + ')</span>' +
            '</div>' +
            '<div class="cx-rate-track"><div class="cx-rate-fill cx-fill-emerald" style="width:' + pct + '%;"></div></div>' +
        '</div>' +
        '<div class="cx-qf-group" role="group" aria-label="Quick Filters">' +
            '<button type="button" class="cx-qf-pill' + (activeQ === 'all' ? ' active' : '') + '" onclick="window.applyCxVisitQuickRange(\'all\')">' + (lang === 'th' ? 'ทั้งหมด' : 'All') + '</button>' +
            '<button type="button" class="cx-qf-pill' + (activeQ === 'month' ? ' active' : '') + '" onclick="window.applyCxVisitQuickRange(\'month\')">' + (lang === 'th' ? 'เดือนนี้' : 'This Month') + '</button>' +
            '<button type="button" class="cx-qf-pill' + (activeQ === '30d' ? ' active' : '') + '" onclick="window.applyCxVisitQuickRange(\'30d\')">' + (lang === 'th' ? '30 วัน' : 'Last 30d') + '</button>' +
            '<button type="button" class="cx-qf-pill cx-qf-coach' + (coachOn ? ' active' : '') + '" onclick="window.toggleCxCoachingQuickFilter()">' +
                '<i class="fa-solid fa-clipboard-user"></i><span>Coaching</span>' +
            '</button>' +
        '</div>';

    window.updateCxHeaderCounters('drafts', pVal);
};

window.renderCxDoctorTopbarInsight = function(total, active, pendingDcr, inactive, extraStats) {
    var topbar = document.querySelector('#doctorListView .cx-page-topbar');
    if (!topbar) return;
    var strip = document.getElementById('cxDocTopbarInsight');
    if (!strip) {
        strip = document.createElement('div');
        strip.id = 'cxDocTopbarInsight';
        strip.className = 'cx-topbar-insight d-none d-xl-flex';
        var kids = topbar.children;
        if (kids.length >= 2) topbar.insertBefore(strip, kids[1]);
        else topbar.appendChild(strip);
    }
    var stats = extraStats || (window.DocManagerCache && window.DocManagerCache.kpiStats) || {};
    var tVal = Math.max(0, parseInt(total, 10) || 0);
    var aVal = Math.max(0, parseInt(active, 10) || 0);
    var dVal = Math.max(0, parseInt(pendingDcr, 10) || 0);
    var iVal = Math.max(0, parseInt(inactive, 10) || 0);
    var lang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'en';
    var isTH = (lang === 'th');

    // Sync Missing Consent KPI card label & Total Doctors breakdown tooltip
    var mcLbl = document.getElementById('docKpiMissingConsentLbl');
    if (mcLbl) mcLbl.textContent = isTH ? 'ขาด Consent' : 'Missing Consent';
    var cardAll = document.getElementById('docKpiCardAll');
    if (cardAll) {
        cardAll.setAttribute('title', isTH
            ? ('แพทย์ทั้งหมด ' + tVal.toLocaleString() + ' (ใช้งาน ' + aVal.toLocaleString() + ' · ไม่ใช้งาน ' + iVal.toLocaleString() + ')')
            : ('Total Doctors: ' + tVal.toLocaleString() + ' (Active: ' + aVal.toLocaleString() + ' · Inactive: ' + iVal.toLocaleString() + ')'));
    }

    // Rate Bar: 6-Month Visit Coverage among Active Doctors
    var hasCov = (stats.visited6m !== undefined && stats.visited6m !== null);
    var denom = aVal > 0 ? aVal : tVal;
    var numer = hasCov ? Math.max(0, parseInt(stats.visited6m, 10) || 0) : aVal;
    var pct = denom > 0 ? Math.min(100, Math.round((numer / denom) * 100)) : 0;
    var rateLbl = hasCov ? (isTH ? 'เข้าพบ (6 ด.)' : 'Coverage (6m)') : (isTH ? 'แพทย์ใช้งาน' : 'Active Rate');
    var rateTip = hasCov
        ? (isTH ? 'สัดส่วนแพทย์ Active ที่เข้าพบแล้วในรอบ 180 วันล่าสุด' : 'Active doctors visited within the last 180 days')
        : (isTH ? 'สัดส่วนแพทย์ที่ใช้งานอยู่' : 'Active Doctors Rate');
    var fillCls = hasCov ? 'cx-fill-emerald' : 'cx-fill-blue';
    var pctCls = hasCov ? '' : ' is-blue';

    // 4 Clear, Mutually-Exclusive Coverage Pills (All | Visited <=6m | Overdue >6m | Never Visited)
    var stF = window.docStatusFilter || '';
    var conF = window.docConsentFilter || '';
    var recF = window.docVisitRecencyFilter || '';
    var isAllAct = (!stF && !conF && !recF);

    var visCnt = hasCov ? numer : null;
    var ovdCnt = (stats.overdue6m !== undefined && stats.overdue6m !== null)
        ? Math.max(0, parseInt(stats.overdue6m, 10) || 0)
        : null;
    var nevCnt = (stats.neverVisited !== undefined && stats.neverVisited !== null)
        ? Math.max(0, parseInt(stats.neverVisited, 10) || 0)
        : ((ovdCnt === null && stats.noVisit6m !== undefined && stats.noVisit6m !== null)
            ? Math.max(0, parseInt(stats.noVisit6m, 10) || 0)
            : null);

    var visBadge = (visCnt !== null) ? ('<span class="cx-qf-cnt">' + visCnt.toLocaleString() + '</span>') : '';
    var ovdBadge = (ovdCnt !== null) ? ('<span class="cx-qf-cnt">' + ovdCnt.toLocaleString() + '</span>') : '';
    var nevBadge = (nevCnt !== null) ? ('<span class="cx-qf-cnt">' + nevCnt.toLocaleString() + '</span>') : '';

    var visTip = isTH
        ? ('แพทย์ Active ที่เข้าพบแล้วในรอบ 180 วันล่าสุด (เรียงตามวันที่พบล่าสุด)')
        : ('Active doctors visited within the last 180 days (sorted by Last Visit)');
    var ovdTip = isTH
        ? ('แพทย์ Active ที่เคยเข้าพบมาก่อน แต่ห่างเกิน 180 วันแล้ว (เรียงจากห่างนานสุด)')
        : ('Previously visited Active doctors whose last visit was over 180 days ago');
    var nevTip = isTH
        ? ('แพทย์ Active ที่ยังไม่มีประวัติบันทึกเข้าพบในระบบ (Last Visit = —)')
        : ('Active doctors with no submitted visit history yet (Last Visit = —)');

    strip.innerHTML =
        '<div class="cx-rate-box" title="' + rateTip + '">' +
            '<div class="cx-rate-top">' +
                '<span class="cx-rate-lbl">' + rateLbl + '</span>' +
                '<span class="cx-rate-pct' + pctCls + '">' + pct + '%</span>' +
                '<span class="cx-rate-sub">(' + numer.toLocaleString() + '/' + denom.toLocaleString() + ')</span>' +
            '</div>' +
            '<div class="cx-rate-track"><div class="cx-rate-fill ' + fillCls + '" style="width:' + pct + '%;"></div></div>' +
        '</div>' +
        '<div class="cx-qf-group" role="group" aria-label="Doctor Coverage Filters">' +
            '<button type="button" class="cx-qf-pill' + (isAllAct ? ' active' : '') + '" onclick="if(typeof window.applyCxDoctorQuickFilter===\'function\') window.applyCxDoctorQuickFilter(\'ALL\');">' + (isTH ? 'ทั้งหมด' : 'All') + '</button>' +
            '<button type="button" class="cx-qf-pill cx-qf-coach' + (recF === 'VISITED_6M' ? ' active' : '') + '" title="' + visTip + '" onclick="if(typeof window.applyCxDoctorQuickFilter===\'function\') window.applyCxDoctorQuickFilter(\'VISITED_6M\');">' +
                '<i class="fa-regular fa-calendar-check"></i><span>' + (isTH ? 'พบใน 6 ด.' : 'Visited ≤6m') + '</span>' + visBadge +
            '</button>' +
            '<button type="button" class="cx-qf-pill cx-qf-novisit' + (recF === 'OVERDUE_6M' ? ' active' : '') + '" title="' + ovdTip + '" onclick="if(typeof window.applyCxDoctorQuickFilter===\'function\') window.applyCxDoctorQuickFilter(\'OVERDUE_6M\');">' +
                '<i class="fa-solid fa-clock-rotate-left"></i><span>' + (isTH ? 'ห่าง >6 ด.' : 'Overdue >6m') + '</span>' + ovdBadge +
            '</button>' +
            '<button type="button" class="cx-qf-pill' + (recF === 'NEVER_VISITED' ? ' active' : '') + '" title="' + nevTip + '" onclick="if(typeof window.applyCxDoctorQuickFilter===\'function\') window.applyCxDoctorQuickFilter(\'NEVER_VISITED\');">' +
                '<span>' + (isTH ? 'ยังไม่เคยพบ' : 'Never Visited') + '</span>' + nevBadge +
            '</button>' +
        '</div>';

    window.updateCxHeaderCounters('dcr', dVal);
};

window._cxVisitQuickRange = window._cxVisitQuickRange || 'all';
window.applyCxVisitQuickRange = function(mode) {
    window._cxVisitQuickRange = mode || 'all';
    var fmt = function(dt) {
        var y = dt.getFullYear();
        var m = String(dt.getMonth() + 1).padStart(2, '0');
        var d = String(dt.getDate()).padStart(2, '0');
        return y + '-' + m + '-' + d;
    };
    var now = new Date();
    var startStr = '';
    var endStr = '';
    if (mode === 'month') {
        startStr = fmt(new Date(now.getFullYear(), now.getMonth(), 1));
        endStr = fmt(new Date(now.getFullYear(), now.getMonth() + 1, 0));
    } else if (mode === '30d') {
        var past = new Date(now);
        past.setDate(now.getDate() - 29);
        startStr = fmt(past);
        endStr = fmt(now);
    }

    window._isClearingFilters = true;
    var stEl = document.getElementById('filterStartDate');
    var edEl = document.getElementById('filterEndDate');
    if (window.fpStartInstance) {
        if (startStr) window.fpStartInstance.setDate(startStr, false, 'Y-m-d');
        else window.fpStartInstance.clear(false);
    }
    if (window.fpEndInstance) {
        if (endStr) window.fpEndInstance.setDate(endStr, false, 'Y-m-d');
        else window.fpEndInstance.clear(false);
    }
    if (stEl) stEl.value = startStr;
    if (edEl) edEl.value = endStr;
    var btnClrD = document.getElementById('btnClearDateFilter');
    if (btnClrD) btnClrD.classList.toggle('d-none', !(startStr || endStr));

    if (typeof window.syncVisitResetBtn === 'function') window.syncVisitResetBtn();
    setTimeout(function() {
        window._isClearingFilters = false;
        if (typeof window.filterVisits === 'function') window.filterVisits();
    }, 30);
};

window.toggleCxCoachingQuickFilter = function() {
    var coachEl = document.getElementById('filterVisitCoaching');
    if (!coachEl) return;
    coachEl.checked = !coachEl.checked;
    if (typeof window.syncVisitResetBtn === 'function') window.syncVisitResetBtn();
    if (typeof window.filterVisits === 'function') window.filterVisits();
};


// ✨ v7.12 Concise Topbar Action Pills (+ Visit / + TOT / + Doctor) with Playful Circular Plus Chip
window.syncCxTopbarActionButtons = function() {
    var lang = (typeof window.getCurrentAppLang === 'function') ? window.getCurrentAppLang() : 'en';
    var isEN = (lang === 'en');
    var plusSvg = '<span class="cx-plus-chip" aria-hidden="true">' +
        '<svg viewBox="0 0 14 14" width="11" height="11" fill="none">' +
        '<path d="M7 2.1v9.8M2.1 7h9.8" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/>' +
        '</svg></span>';

    var specs = [
        {
            selector: '.cx-page-topbar button[onclick*="openAddVisitView"]',
            cls: 'cx-btn-plus-primary',
            label: isEN ? 'Visit' : 'เยี่ยมใหม่',
            title: isEN ? 'Add Visit' : 'บันทึกเยี่ยมใหม่'
        },
        {
            selector: '.cx-page-topbar button[onclick*="openAddTotModal"]',
            cls: 'cx-btn-plus-soft',
            label: 'TOT',
            title: isEN ? 'Add TOT / Leave' : 'บันทึกวันลา / TOT'
        },
        {
            selector: '.cx-page-topbar button[onclick*="openAddDoctorView"]',
            cls: 'cx-btn-plus-primary',
            label: isEN ? 'Doctor' : 'แพทย์ใหม่',
            title: isEN ? 'Add Doctor' : 'เพิ่มแพทย์ใหม่'
        }
    ];

    specs.forEach(function(sp) {
        document.querySelectorAll(sp.selector).forEach(function(btn) {
            btn.classList.add('cx-btn-plus-pill', sp.cls);
            btn.setAttribute('title', sp.title);
            btn.setAttribute('aria-label', sp.title);

            var desiredKey = lang + ':' + sp.label;
            var hasChip = !!btn.querySelector('.cx-plus-chip');
            var hasI18nChild = !!btn.querySelector('[data-i18n]');
            if (!hasChip || hasI18nChild || btn.dataset.cxPlusKey !== desiredKey) {
                btn.innerHTML = plusSvg + '<span class="cx-act-lbl">' + sp.label + '</span>';
                btn.dataset.cxPlusKey = desiredKey;
            }
        });
    });
};

// ✨ v7.7 Left Rail Quick Actions, Live Count Badges & Network Status Dot
window.cxRailQuickAddVisit = async function() {
    if (window._activeSpaPage !== 'visit') {
        await loadComponent('visit');
    }
    setTimeout(function() {
        if (typeof window.openAddVisitView === 'function') window.openAddVisitView();
    }, 120);
};

window.cxRailQuickRefresh = async function() {
    var btn = document.getElementById('cxHdrSyncBtn');
    if (btn) {
        btn.classList.add('is-syncing');
        btn.disabled = true;
    }
    try {
        var pg = window._activeSpaPage || 'visit';
        if (pg === 'doctor' && typeof window.forceReloadDoctors === 'function') {
            await window.forceReloadDoctors();
        } else if (pg === 'visit' && typeof window.initVisitPage === 'function') {
            sessionStorage.removeItem('crm_visits_cache');
            await window.initVisitPage(true);
        } else if (typeof loadComponent === 'function') {
            await loadComponent(pg, true);
        }
        window.markCxSyncedNow();
    } catch (e) {
        console.warn('Sync warning:', e);
    } finally {
        setTimeout(function() {
            if (btn) {
                btn.classList.remove('is-syncing');
                btn.disabled = false;
            }
        }, 450);
    }
};

window.updateCxRailBadges = function(type, count) {
    var elId = (type === 'doctor') ? 'railBadgeDoctor' : 'railBadgeVisit';
    var el = document.getElementById(elId);
    if (!el) return;
    var n = parseInt(count, 10) || 0;
    if (n > 0) {
        el.textContent = (n > 99) ? '99+' : String(n);
        el.classList.remove('d-none');
    } else {
        el.textContent = '0';
        el.classList.add('d-none');
    }
};

window.syncCxVersionLabels = function() {
    var ver = String(window.APP_VER || '').trim();
    var shortTxt = ver ? ('v' + ver) : '';
    var railShort = document.querySelector('#cxRailStatusChip .cx-rail-meta-short');
    if (railShort) railShort.textContent = shortTxt;
    var loginVer = document.getElementById('loginAppVer');
    var loginDot = document.getElementById('loginAppVerDot');
    if (loginVer) loginVer.textContent = shortTxt;
    if (loginDot) loginDot.style.display = ver ? '' : 'none';
};

window.syncCxRailNetStatus = function() {
    var dot = document.getElementById('cxRailNetDot');
    var full = document.querySelector('#cxRailStatusChip .cx-rail-meta-full');
    var isOn = (typeof navigator !== 'undefined' && navigator.onLine !== false);
    if (dot) {
        dot.classList.toggle('is-online', isOn);
        dot.classList.toggle('is-offline', !isOn);
    }
    window.syncCxVersionLabels();
    if (full) {
        var ver = String(window.APP_VER || '').trim();
        full.textContent = (isOn ? 'Online' : 'Offline') + (ver ? (' · v' + ver) : '');
    }
};

window.addEventListener('online', window.syncCxRailNetStatus);
window.addEventListener('offline', window.syncCxRailNetStatus);

window.updateRailCollapseLabel = function() {
    const rail = document.getElementById('crmLeftRail');
    const ic = document.getElementById('crmRailCollapseIcon');
    const txt = document.getElementById('crmRailCollapseText');
    const isExpanded = !!(rail && rail.classList.contains('expanded'));

    if (ic) {
        ic.innerHTML = isExpanded
            ? '<i class="fa-solid fa-chevron-left"></i>'
            : '<i class="fa-solid fa-chevron-right"></i>';
    }
    if (txt) {
        const key = isExpanded ? 'btn_collapse' : 'btn_expand';
        const fallback = isExpanded ? 'Collapse' : 'Expand';
        const translated = (typeof t === 'function') ? t(key) : '';
        txt.innerText = (translated && translated !== key) ? translated : fallback;
    }
};

window.toggleCrmLeftRail = function(forceState) {
    const rail = document.getElementById('crmLeftRail');
    if (!rail) return;
    const willExpand = typeof forceState === 'boolean' ? forceState : !rail.classList.contains('expanded');
    rail.classList.toggle('expanded', willExpand);
    localStorage.setItem('crmLeftRailExpanded', willExpand ? '1' : '0');
    window.updateRailCollapseLabel();
    if (typeof window.updateCxHeaderDateChip === 'function') window.updateCxHeaderDateChip();
    if (typeof window.updateCxHeaderScopeChip === 'function') window.updateCxHeaderScopeChip();
    if (typeof window.applyCxTableDensity === 'function') {
        window.applyCxTableDensity(localStorage.getItem('crmTableDensity') === 'comfy' ? 'comfy' : 'compact');
    }
    if (typeof window.syncCxTopbarActionButtons === 'function') window.syncCxTopbarActionButtons();
    setTimeout(function() {
        if (window.globalCalendarInstance && typeof window.globalCalendarInstance.updateSize === 'function') {
            window.globalCalendarInstance.updateSize();
        }
    }, 240);
};

window.updateCrmShellActiveState = function(page) {
    const adminPages = ['organization', 'target', 'matrix', 'assignment', 'indexData', 'dcr', 'media', 'user'];
    const isAdminPage = adminPages.includes(page);

    document.querySelectorAll('.cx-rail-btn').forEach(btn => {
        btn.classList.remove('active', 'active-visit', 'active-doctor', 'active-hospital', 'active-admin');
    });

    if (page === 'visit') {
        const b = document.querySelector('.cx-rail-btn.menu-visit');
        if (b) b.classList.add('active', 'active-visit');
    } else if (page === 'doctor') {
        const b = document.querySelector('.cx-rail-btn.menu-doctor');
        if (b) b.classList.add('active', 'active-doctor');
    } else if (page === 'hospital') {
        const b = document.querySelector('.cx-rail-btn.menu-hospital');
        if (b) b.classList.add('active', 'active-hospital');
    } else if (isAdminPage) {
        const b = document.querySelector('.cx-rail-btn.menu-admin');
        if (b) b.classList.add('active', 'active-admin');
    }

    window.updateCrmHeaderSubtitle(page);
};

// Switch Admin menu direction cleanly: dropup on mobile bottom bar (< 768px), dropend on iPad/Desktop
window.syncAdminDropdownDirection = function() {
    const wrap = document.querySelector('.cx-rail-admin-wrap');
    if (!wrap) return;
    const menu = wrap.querySelector('.admin-dropdown-menu');
    const isMobile = window.innerWidth < 768;

    if (isMobile) {
        wrap.classList.remove('dropend');
        wrap.classList.add('dropup');
        if (menu) {
            menu.classList.remove('ms-2');
            menu.classList.add('dropdown-menu-end', 'mb-2');
        }
    } else {
        wrap.classList.remove('dropup');
        wrap.classList.add('dropend');
        if (menu) {
            menu.classList.remove('dropdown-menu-end', 'mb-2');
            menu.classList.add('ms-2');
        }
    }
};

// Warn user before refreshing/closing browser tab with unsaved Visit/Doctor changes
window.addEventListener('beforeunload', function(e) {
    const confirmMsg = (typeof hasUnsavedChanges === 'function') ? hasUnsavedChanges() : null;
    if (confirmMsg) {
        e.preventDefault();
        e.returnValue = confirmMsg;
        return confirmMsg;
    }
});

// Keep header subtitle & rail toggle text synced when EN/TH language changes
window.addEventListener('appLanguageChanged', function() {
    window.updateCrmHeaderSubtitle(window._activeSpaPage || 'visit');
    window.updateRailCollapseLabel();
    if (typeof window.updateCxHeaderDateChip === 'function') window.updateCxHeaderDateChip();
    if (typeof window.updateCxHeaderScopeChip === 'function') window.updateCxHeaderScopeChip();
    if (typeof window.applyCxTableDensity === 'function') {
        window.applyCxTableDensity(localStorage.getItem('crmTableDensity') === 'comfy' ? 'comfy' : 'compact');
    }
    if (typeof window.syncCxTopbarActionButtons === 'function') {
        window.syncCxTopbarActionButtons();
        setTimeout(window.syncCxTopbarActionButtons, 0);
    }
    if (typeof window.syncDocLoadingText === 'function') window.syncDocLoadingText();
    if (typeof window.syncVisitLoadingText === 'function') window.syncVisitLoadingText();
    if (typeof window.syncDoctorResetBtn === 'function') window.syncDoctorResetBtn();
    if (typeof window.syncVisitResetBtn === 'function') window.syncVisitResetBtn();
});

document.addEventListener('DOMContentLoaded', () => {
    // Only auto-expand left rail on Desktop / iPad Landscape (>= 1024px) to preserve space on iPad Portrait
    if (localStorage.getItem('crmLeftRailExpanded') === '1' && window.innerWidth >= 1024) {
        window.toggleCrmLeftRail(true);
    } else {
        window.updateRailCollapseLabel();
    }
    window.updateCrmHeaderSubtitle(window._activeSpaPage || 'visit');
    window.syncAdminDropdownDirection();
    if (typeof window.syncCxRailNetStatus === 'function') window.syncCxRailNetStatus();
    if (typeof window.updateCxHeaderDateChip === 'function') window.updateCxHeaderDateChip();
    if (typeof window.applyCxTableDensity === 'function') {
        window.applyCxTableDensity(localStorage.getItem('crmTableDensity') === 'comfy' ? 'comfy' : 'compact');
    }

    const adminBtn = document.getElementById('adminToolsDropdown');
    if (adminBtn) {
        adminBtn.addEventListener('show.bs.dropdown', window.syncAdminDropdownDirection);
    }
});

window.addEventListener('resize', window.syncAdminDropdownDirection);
window.addEventListener('orientationchange', function() {
    setTimeout(function() {
        window.syncAdminDropdownDirection();
        if (window.globalCalendarInstance && typeof window.globalCalendarInstance.updateSize === 'function') {
            window.globalCalendarInstance.updateSize();
        }
    }, 250);
});
