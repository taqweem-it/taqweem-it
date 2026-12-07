/* الدخول والصلاحيات — مولّد أدوات التقويم
   طريقتان للدخول:
   1) حساب Claude: صلاحيات كل مستخدم في قاعدة البيانات (acl/<id>) يحددها المدير، وطلبات الانضمام في requests/<id>.
   2) رمز الدخول (لمن لا يملك حساب Claude): رمز من 12 خانة يحمل الدور والصفوف والأدوات والإجراءات وتاريخ الانتهاء،
      مع خانات تحقق، فيتحقق منه البرنامج دون قاعدة بيانات. يُنشئه المدير من «إدارة المستخدمين»، ويُحفظ سجله في codes/<الرمز>.
   المدير: مالك الأداة ومن يملك مستوى «محرر» في المشاركة.
   ملاحظة: إخفاء الأدوات والصفوف يتم في واجهة الصفحة؛ الحد الفعلي هو من يصله رابط الأداة. */
(function () {
  const {ALLG, ALLU, esc, render} = window.APPX;
  let PERM = window.APPX.perm();
  const setP = p => { PERM = p; window.APPX.setPerm(p); };
  const $1 = s => document.querySelector(s);
  const LINK = 'https://claude.ai/artifact/V97tuN4xKekDWW1RtuM5Ee';
  /* نسخة الموقع على GitHub Pages: لا حسابات ولا قاعدة بيانات، والدخول برمز فقط. SITE_URL رابطها، ويُرسل في رسائل الدعوة متى وُجد */
  const SITE = !!window.SITE_MODE, SITE_URL = 'https://taqweem-it.github.io/taqweem-it/';
  /* خدمة الأرصدة (Google Apps Script مرتبط بجدول Google) ورابط الجدول للمدير. فارغان = الرصيد غير مفعّل */
  /* خدمة الأرصدة في Google: نموذج يُرسَل إليه كل تنزيل (الرمز، الملف)، وورقة «الأرصدة» منشورة بصيغة CSV
     أعمدتها: المفتاح (آخر 6 خانات من الرمز)، المستهلك، رصيد إضافي، إيقاف. فارغة = الرصيد غير مفعّل */
  const CREDIT = {form: 'https://docs.google.com/forms/d/e/1FAIpQLSfEDL7XZYZO66J6uXiRohaGQYhnOiNGbB3heNczxAVOPs7WqA/formResponse', eCode: 'entry.446962634', eFile: 'entry.1900712466',
    csv: 'https://docs.google.com/spreadsheets/d/e/2PACX-1vTlEYxEWOdEU4hEEUUjud7CqXQngQkeGh7Z0ho98N1FefHAGa9nYbiE89lp1XP9iCQIZtIl8ZE3p8nx/pub?gid=0&single=true&output=csv'};
  const SHEET_URL = 'https://docs.google.com/spreadsheets/d/1-KZCKftWArQwILkj8fWKGPPlJldBHAvcSrj3jRDliC0/edit';
  const CREDIT_ON = !!(CREDIT.form && CREDIT.eCode && CREDIT.eFile && CREDIT.csv);
  const crKey = c => String(c || '').slice(-6);
  const CREDITS = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 150, 200, 250, 300, 400, 500, 600];
  const crText = n => n ? `${n} ${n <= 10 ? 'ملفات' : 'ملفًا'}` : 'بلا حد';
  const TOOLS = [['quiz', 'السؤال القصير'], ['stest', 'الاختبار القصير'], ['act', 'النشاط العملي'], ['ptest', 'الاختبار العملي'], ['proj', 'المشروع']];
  const ACTS = [['key', 'عرض نماذج الإجابة ومعايير التصحيح'], ['export', 'تنزيل ملفات Word'], ['print', 'حفظ PDF (في رابط الموقع)'], ['edit', 'تعديل الأسئلة في البنك']];
  const ROLES = {
    sup: {n: 'مشرف تربوي', d: 'يطّلع على كل الصفوف والأدوات ونماذج الإجابة، وينزّلها ويطبعها لمراجعتها، دون تعديل الأسئلة.', all: true, key: true, export: true, print: true, edit: false},
    senior: {n: 'معلم أول', d: 'كل الصفوف والأدوات وجميع الإجراءات، دون إدارة المستخدمين.', all: true, key: true, export: true, print: true, edit: true},
    teacher: {n: 'معلم', d: 'الصفوف التي يحددها المدير، بكل الأدوات، مع نماذج الإجابة والتنزيل والطباعة وتعديل الأسئلة.', all: false, key: true, export: true, print: true, edit: true},
    trainee: {n: 'معلم متدرب / زائر', d: 'يستعرض الأدوات في الصفوف المحددة فقط: دون نماذج الإجابة، ودون تنزيل أو طباعة أو نسخ أو تعديل.', all: false, key: false, export: false, print: false, edit: false}
  };
  const RKEYS = ['sup', 'senior', 'teacher', 'trainee'];
  /* قيود المحتوى: الفصول، والوحدات (رقم الوحدة في كتاب كل صف وفصل)، ومستويات الصعوبة، وميزات إضافية. غيابها في سجل قديم = مسموح كلها */
  const SEMS = [[1, 'الفصل الأول'], [2, 'الفصل الثاني']], LEVELS = [[1, 'سهل'], [2, 'متوسط'], [3, 'صعب']];
  const FEATS = [['rand', 'الاختيار العشوائي للأسئلة'], ['shuf', 'خلط ترتيب الأسئلة والبدائل'], ['spec', 'جدول المواصفات وخريطة المهارات'], ['rec', 'كشوف رصد الدرجات']];
  const CDEF = () => ({sems: [1, 2], units: ALLU.slice(), levels: [1, 2, 3], rand: true, shuf: true, spec: true, rec: true});
  const NOPERM = () => ({grades: [], tools: [], key: false, export: false, print: false, edit: false, sems: [], units: [], levels: [], rand: false, shuf: false, spec: false, rec: false});
  const FULL = () => Object.assign({grades: ALLG.slice(), tools: TOOLS.map(t => t[0]), key: true, export: true, print: true, edit: true}, CDEF());
  const clean = g => [...new Set((Array.isArray(g) ? g : []).map(Number).filter(x => ALLG.includes(x)))].sort((a, b) => a - b);
  const cleanIn = (a, all) => Array.isArray(a) ? [...new Set(a.map(Number).filter(x => all.includes(x)))].sort((x, y) => x - y) : all.slice();
  const cons = d => ({sems: cleanIn(d.sems, [1, 2]), units: cleanIn(d.units, ALLU), levels: cleanIn(d.levels, [1, 2, 3]), rand: d.rand !== false, shuf: d.shuf !== false, spec: d.spec !== false, rec: d.rec !== false});
  const preset = (r, grades) => { const R = ROLES[r] || ROLES.teacher; return Object.assign({role: r in ROLES ? r : 'teacher', grades: R.all ? ALLG.slice() : clean(grades), tools: TOOLS.map(t => t[0]), key: R.key, export: R.export, print: R.print, edit: R.edit, active: true}, CDEF()); };
  const permOf = d => Object.assign({grades: clean(d.grades), tools: (Array.isArray(d.tools) ? d.tools : []).filter(t => TOOLS.some(x => x[0] === t)), key: d.key === true, export: d.export === true, print: d.print === true, edit: d.edit === true}, cons(d));
  /* وصف مختصر لقيود المحتوى، يظهر للمستخدم في شاشة الترحيب وللمدير في القوائم */
  const rText = d => { const p = cons(d), r = [];
    if (p.sems.length < 2) r.push(p.sems.length ? SEMS[p.sems[0] - 1][1] + ' فقط' : 'لا فصول');
    if (p.units.length < ALLU.length) r.push(p.units.length ? (p.units.length === 1 ? 'الوحدة ' : 'الوحدات ') + p.units.join('، ') : 'لا وحدات');
    if (p.levels.length < 3) r.push(p.levels.length ? 'المستوى: ' + p.levels.map(l => LEVELS[l - 1][1]).join('، ') : 'لا مستويات');
    const off = FEATS.filter(f => !p[f[0]]).map(f => f[1]); if (off.length) r.push('دون: ' + off.join('، '));
    return r.join('؛ '); };
  const roleName = r => (ROLES[r] || {n: 'مخصّص'}).n;
  const gText = g => !g.length ? 'لا صفوف' : g.length === 12 ? 'كل الصفوف' : 'الصفوف: ' + g.join('، ');
  const pText = d => [gText(clean(d.grades)), rText(d)].filter(Boolean).join('؛ ');
  const dt = iso => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString('ar-OM', {day: 'numeric', month: 'long'}); };

  /* ---------- رموز الدخول ----------
     40 بتًا للصلاحيات: الدور(2) الصفوف(12) الأدوات(5) الإجراءات(4) شهر الانتهاء(7) الإصدار(3) رقم عشوائي(7)
     + 20 بتًا للتحقق = 60 بتًا = 12 خانة. لإيقاف رموز بعينها تُضاف إلى REVOKED، ولإيقافها كلها يُرفع MIN_GEN. */
  const CKEY = 'f751b2f9a2915343ead591b119d702ce', GEN = 0, MIN_GEN = 0, REVOKED = [];
  const B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  const norm = s => String(s || '').toUpperCase().replace(/[\s\-_.]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  const fmt = c => c.replace(/(.{4})(?=.)/g, '$1-');
  const monthIdx = (y, m) => (y - 2026) * 12 + (m - 1);
  const monthEnd = i => new Date(2026 + Math.floor(i / 12), i % 12 + 1, 0, 23, 59, 59);
  const monthName = i => monthEnd(i).toLocaleDateString('ar-OM', {month: 'long', year: 'numeric'});
  let hkey = null;
  /* الإصدار 1: 12 خانة (40 بتًا للصلاحيات). الإصدار 2: 16 خانة (60 بتًا) تضيف الفصول والوحدات والمستويات والميزات */
  async function check20(payload, nb = 5, ver = 0, extra = '') {
    if (!hkey) hkey = await crypto.subtle.importKey('raw', new Uint8Array(CKEY.match(/../g).map(h => parseInt(h, 16))), {name: 'HMAC', hash: 'SHA-256'}, false, ['sign']);
    const xb = new TextEncoder().encode(extra), off = ver ? 1 : 0, bytes = new Uint8Array(nb + off + xb.length); if (ver) bytes[0] = ver; bytes.set(xb, nb + off);
    let p = payload; for (let i = nb - 1; i >= 0; i--) { bytes[i + off] = Number(p & 255n); p >>= 8n; }
    const s = new Uint8Array(await crypto.subtle.sign('HMAC', hkey, bytes));
    return (BigInt(s[0]) << 12n) | (BigInt(s[1]) << 4n) | BigInt(s[2] >> 4);
  }
  const mask = (vals, all) => all.reduce((m, x, i) => m | (vals.includes(x) ? 1 << i : 0), 0);
  async function makeCode(c, ovrKey) {
    const k = cons(c); let p = 0n;
    const put = (v, n) => { p = (p << BigInt(n)) | BigInt(v & ((1 << n) - 1)); };
    put(RKEYS.indexOf(c.role), 2); put(mask(clean(c.grades), ALLG), 12); put(mask(c.tools, TOOLS.map(t => t[0])), 5);
    put(ACTS.reduce((m, a, i) => m | (c[a[0]] ? 1 << i : 0), 0), 4); put(FEATS.reduce((m, f, i) => m | (k[f[0]] ? 1 << i : 0), 0), 4);
    put(mask(k.sems, [1, 2]), 2); put(mask(k.units, ALLU), 6); put(mask(k.levels, [1, 2, 3]), 3);
    /* الإصدار 3 (16 خانة): مثل الإصدار 2، وآخر 12 بتًا = رقم عشوائي (6) + الرصيد ÷ 10 (6؛ صفر = بلا حد) */
    put(c.exp, 7); put(GEN, 3); put(crypto.getRandomValues(new Uint8Array(1))[0], 6); put(Math.min(63, Math.round((+c.credit || 0) / 10)), 6);
    /* ovrKey: «صلاحيات معدّلة» لرمز قائم (الإصدار 4، مربوطة بمفتاحه، ولا تصلح للدخول) */
    let v = (p << 20n) | await check20(p, 8, ovrKey ? 4 : 3, ovrKey || ''), out = '';
    for (let i = 0; i < 16; i++) { out = B32[Number(v & 31n)] + out; v >>= 5n; }
    return out;
  }
  async function readCode(s, ovrKey) {
    const c = norm(s);
    if ((c.length !== 12 && c.length !== 16) || [...c].some(ch => !B32.includes(ch))) return {err: 'الرمز يتكون من 16 خانة (أرقام وحروف إنجليزية)، أو 12 خانة في الرموز القديمة. تحقق من كتابته.'};
    let v = 0n; for (const ch of c) v = (v << 5n) | BigInt(B32.indexOf(ch));
    const p = v >> 20n, ck = v & 0xFFFFFn, v2 = c.length === 16;
    const ver = ovrKey ? (v2 && ck === await check20(p, 8, 4, ovrKey) ? 3 : 0) : !v2 ? (ck === await check20(p) ? 1 : 0) : ck === await check20(p, 8, 3) ? 3 : ck === await check20(p, 8, 2) ? 2 : 0;
    if (!ver) return {err: 'الرمز غير صحيح. تحقق من كتابته، أو اطلب رمزًا جديدًا من مدير البرنامج.'};
    const bits = (sh, n) => Number((p >> BigInt(sh)) & ((1n << BigInt(n)) - 1n));
    const from = (m, all) => all.filter((x, i) => m & (1 << i));
    let gen, exp, acts, tools, grades, role, ext, credit = ver === 3 ? bits(0, 6) * 10 : 0;
    if (v2) { gen = bits(12, 3); exp = bits(15, 7); acts = bits(37, 4); tools = bits(41, 5); grades = bits(46, 12); role = RKEYS[bits(58, 2)];
      const fe = bits(33, 4); ext = {levels: from(bits(22, 3), [1, 2, 3]), units: from(bits(25, 6), ALLU), sems: from(bits(31, 2), [1, 2])}; FEATS.forEach((f, i) => { ext[f[0]] = !!(fe & (1 << i)); }); }
    else { gen = bits(7, 3); exp = bits(10, 7); acts = bits(17, 4); tools = bits(21, 5); grades = bits(26, 12); role = RKEYS[bits(38, 2)]; ext = CDEF(); }
    if (gen < MIN_GEN || REVOKED.includes(c)) return {err: 'أوقف مدير البرنامج هذا الرمز. اطلب رمزًا جديدًا.'};
    if (Date.now() > monthEnd(exp).getTime()) return {err: `انتهت صلاحية هذا الرمز في نهاية ${monthName(exp)}. اطلب رمزًا جديدًا من مدير البرنامج.`};
    return {code: c, ver, role, exp, credit, perm: Object.assign({grades: ALLG.filter(g => grades & (1 << (g - 1))), tools: TOOLS.filter((t, i) => tools & (1 << i)).map(t => t[0]), key: !!(acts & 1), export: !!(acts & 2), print: !!(acts & 4), edit: !!(acts & 8)}, ext)};
  }
  /* ---------- طلب الاشتراك عبر واتساب ----------
     يفتح واتساب برسالة جاهزة إلى رقم المدير. من يدخل بحساب Claude يُحفظ طلبه أيضًا في requests/<id> (kind: 'sub') فيظهر للمدير تلقائيًا؛
     ومن يدخل دون حساب لا يستطيع الكتابة في قاعدة البيانات، فيلصق المدير رسالته في لوحة الإدارة لتسجيلها في subs/wa-<رقم الطلب>. */
  const WA = '96899854466', WAT = '99854466';
  const LSJ = {get: k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* */ } }};
  const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(4)), b => B32[b & 31]).join('');
  const subMsg = r => ['طلب اشتراك — مولّد أدوات التقويم', 'رقم الطلب: ' + r.id, 'الاسم: ' + r.name, r.school ? 'المدرسة: ' + r.school : '', 'الصفوف: ' + r.grades.join('، '), r.note ? 'ملاحظة: ' + r.note : '', r.code ? 'الرمز الحالي: ' + fmt(r.code) : ''].filter(Boolean).join('\n');
  const waHref = t => 'https://wa.me/' + WA + '?text=' + encodeURIComponent(t);
  const toLatin = t => String(t || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
  function parseSub(t) {
    t = toLatin(t);
    const f = k => { const m = t.match(new RegExp(k + '\\s*[:：]\\s*([^\\n]+)')); return m ? m[1].trim() : ''; };
    return {id: (f('رقم الطلب').toUpperCase().match(/[0-9A-Z]{4}/) || [''])[0], name: f('الاسم').slice(0, 80), school: f('المدرسة').slice(0, 80), grades: clean((f('الصفوف').match(/\d+/g) || []).map(Number)), note: f('ملاحظة').slice(0, 300), code: norm(f('الرمز الحالي')).slice(0, 12)};
  }
  const LS = {get: () => { try { return localStorage.getItem('acode') || ''; } catch (e) { return ''; } }, set: v => { try { if (v) localStorage.setItem('acode', v); else localStorage.removeItem('acode'); } catch (e) { /* */ } }};

  /* ---------- الحالة والواجهة ---------- */
  let user = null, db = null, ME = null, isAdmin = false, entered = false, roleLabel = '', CODE = null;
  const gate = $1('#gate'), gbody = $1('#gateBody'), who = $1('#who'), adm = $1('#adm');
  const setGate = html => { gbody.innerHTML = html; gate.hidden = false; gate.dataset.screen = ''; document.body.classList.add('gated'); };
  const signedIn = () => !!(ME && ME.id);
  const meHead = label => signedIn() ? `<div class="guser"><img alt="" src="${esc(ME.avatarUrl)}"><div><b>${esc(ME.name || 'مستخدم')}</b><span>${esc(label)}</span></div></div>` : `<div class="guser"><div><b>دخول برمز</b><span>${esc(label)}</span></div></div>`;

  function enter() {
    entered = true; gate.hidden = true; document.body.classList.remove('gated'); render(); showWho();
    const f = document.querySelector('#grade button:not([hidden])'); if (f) f.focus();
  }
  function lock() { entered = false; inSub = false; adm.hidden = true; who.hidden = true; document.body.style.overflow = ''; welcome(); }

  function showWho() {
    who.hidden = false; who.innerHTML = '';
    if (signedIn() && !CODE) { const im = document.createElement('img'); im.alt = ''; im.src = ME.avatarUrl; who.append(im); }
    const n = document.createElement('span'); n.className = 'wn'; n.textContent = CODE ? 'دخول برمز' : ME ? (ME.name || 'مستخدم') : 'وضع محلي'; who.append(n);
    const r = document.createElement('span'); r.className = 'wr'; r.textContent = CODE || ME ? roleLabel : 'دون تحقق من الهوية'; who.append(r);
    if (CODE) { const c = document.createElement('span'); c.className = 'wr'; c.id = 'crB'; c.hidden = true; who.append(c); crShow(); }
    if (isAdmin) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'إدارة المستخدمين'; b.onclick = openAdm; who.append(b); }
    if (CODE || ME) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'شاشة الدخول'; b.onclick = lock; who.append(b); }
  }

  /* ---------- رصيد التنزيل (نسخة الموقع، رموز الإصدار 3) ----------
     الرصيد الأصلي داخل الرمز. كل تنزيل أو PDF أو نسخ يخصم نقطة: يُسجَّل في المتصفح فورًا ويُرسل إلى نموذج Google.
     تُقرأ ورقة «الأرصدة» المنشورة (تتأخر Google في تحديثها بضع دقائق): المستهلك = الأكبر بين عدد الجدول وعدد هذا الجهاز.
     إن تعذّر الإرسال يُحفظ في المتصفح ويُرسل لاحقًا. «إيقاف» في الجدول يُخرج المعلم من الرمز. */
  let CR = null, crBusy = null, crTimer = 0;
  const crOn = () => !!(CODE && CODE.ver === 3 && SITE && CREDIT_ON);
  const crLocal = () => (LSJ.get('cused') || {})[CODE.code] || 0;
  /* أوقات الخصم في هذا الجهاز: ما بعد آخر قراءة للجدول لم يدخل في عدّه بعد */
  const crSince = t => ((LSJ.get('clog') || {})[CODE.code] || []).filter(x => x >= t).length;
  async function crSheet() {
    const at = Date.now();
    const r = await fetch(CREDIT.csv + (CREDIT.csv.includes('?') ? '&' : '?') + 't=' + Date.now(), {cache: 'no-store'});
    if (!r.ok) throw new Error('http ' + r.status);
    const k = crKey(CODE.code), cell = x => String(x || '').trim().replace(/^"|"$/g, '').trim();
    const row = (await r.text()).split(/\r?\n/).map(l => l.split(',').map(cell)).find(x => x[0].toUpperCase() === k);
    return {at, used: row ? parseInt(row[1], 10) || 0 : 0, extra: row ? parseInt(row[2], 10) || 0 : 0, stop: !!row && /^(true|نعم|x|1|yes|موقوف|إيقاف)$/i.test(row[3] || ''), ovr: row ? row[4] || '' : ''};
  }
  async function crPost(what) {
    const b = new URLSearchParams(); b.set(CREDIT.eCode, CODE.code); b.set(CREDIT.eFile, String(what || '').slice(0, 150));
    await fetch(CREDIT.form, {method: 'POST', mode: 'no-cors', body: b});
  }
  /* «صلاحيات معدّلة» من عمود E في ورقة «الأرصدة»: تُطبَّق على الرمز نفسه دون تغييره (تُحفظ في المتصفح لتظهر فور الدخول التالي) */
  async function crOverride(str) {
    if (!CODE) return;
    const k = crKey(CODE.code), M = LSJ.get('covr') || {};
    const o = str ? await readCode(str, k) : null, ok = o && !o.err;
    if ((CODE.ovrStr || '') === (ok ? norm(str) : '')) return;
    if (ok) { CODE.ovrStr = norm(str); M[CODE.code] = CODE.ovrStr; setP(o.perm); roleLabel = roleName(o.role) + ' (برمز)'; }
    else { CODE.ovrStr = ''; delete M[CODE.code]; setP(CODE.perm); roleLabel = roleName(CODE.role) + ' (برمز)'; }
    LSJ.set('covr', M);
    if (entered) { render(); showWho(); } else if (gate.dataset.screen === 'welcome') welcome();
  }
  function crApply(j) {
    if (!j || !CODE) return;
    if (j.stop) return crStop();
    /* المتبقي يُحسب عند كل استعمال من عدد الجدول وعدد هذا الجهاز (المشترك بين تبويباته) */
    CR = {ready: true, unl: !CODE.credit, total: CODE.credit + j.extra, srv: j.used, at: j.at};
    crShow();
  }
  /* المستهلك = الأكبر بين (عدد الجدول + ما خُصم هنا بعد قراءته) وكل ما خُصم في هذا الجهاز */
  const crLeft = () => CR && CR.ready && !CR.unl ? Math.max(0, CR.total - Math.max(CR.srv + crSince(CR.at), crLocal())) : null;
  function crShow() {
    const on = crOn(), b = $1('#crB'), g = $1('#gCr');
    const t = !CODE ? '' : !on ? (!SITE && CODE.credit ? `رصيد هذا الرمز ${crText(CODE.credit)}، ويُستخدم من رابط الموقع: ${SITE_URL}` : '')
      : CR && CR.ready ? (CR.unl ? '' : `رصيد التنزيل: ${crLeft()} من ${CR.total}`) : !CODE.credit ? '' : CR && CR.err ? 'تعذّر التحقق من رصيد التنزيل؛ تحقق من الاتصال بالإنترنت.' : 'رصيد التنزيل: جارٍ التحقق…';
    if (b) { b.textContent = t.replace(/؛.*$/, ''); b.hidden = !t || !on; }
    if (g) { g.textContent = t ? t + (on && CR && CR.ready && !CR.unl ? '. كل تنزيل أو طباعة PDF أو نسخ ورقة يخصم نقطة.' : '') : ''; g.hidden = !t; }
    window.APPX.setNoCred(on && !!CR && CR.ready && !CR.unl && crLeft() <= 0);
  }
  function crRefresh() {
    if (!crOn()) return Promise.resolve();
    if (!crBusy) crBusy = (async () => {
      try { await crFlush(); const j = await crSheet(); if (!j.stop) await crOverride(j.ovr); crApply(j); }
      catch (e) { CR = Object.assign(CR || {ready: false}, {err: true}); crShow(); }
      finally { crBusy = null; }
    })();
    return crBusy;
  }
  function crGate(what) {
    /* رمز بلا حد: لا يُمنع إذا تعذّر الاتصال؛ يُسجَّل الاستخدام لاحقًا */
    if ((!CR || !CR.ready) && !CODE.credit) { crRefresh(); crSpend(what); return true; }
    if (!CR || !CR.ready) { crRefresh(); return CR && CR.err ? 'تعذّر الاتصال بخدمة الرصيد. تحقق من اتصالك بالإنترنت ثم حاول مرة أخرى.' : 'جارٍ التحقق من رصيدك… حاول بعد لحظات.'; }
    if (!CR.unl && crLeft() <= 0) { crRefresh(); return 'نفد رصيد التنزيل. اطلب رصيدًا جديدًا من زر «اشتراك» في شاشة الدخول.'; }
    crSpend(what); crShow(); return true;
  }
  async function crSpend(what) {
    const m = LSJ.get('cused') || {}; m[CODE.code] = (m[CODE.code] || 0) + 1; LSJ.set('cused', m);
    const L = LSJ.get('clog') || {}; L[CODE.code] = (L[CODE.code] || []).concat(Date.now()).slice(-200); LSJ.set('clog', L);
    try { await crPost(what); }
    catch (e) { const P = LSJ.get('cpend') || []; P.push({c: CODE.code, w: what}); LSJ.set('cpend', P.slice(-100)); }
  }
  async function crFlush() {
    const P = LSJ.get('cpend') || [], mine = P.filter(x => x.c === CODE.code); if (!mine.length) return;
    LSJ.set('cpend', P.filter(x => x.c !== CODE.code));
    for (let i = 0; i < mine.length; i++) {
      try { await crPost(mine[i].w + ' (مؤجل)'); }
      catch (e) { LSJ.set('cpend', (LSJ.get('cpend') || []).concat(mine.slice(i))); throw e; }
    }
  }
  function crStop() {
    LS.set(''); CODE = null; CR = null; setP(NOPERM()); crInit();
    if (entered) { entered = false; who.hidden = true; }
    codeForm('أوقف مدير البرنامج هذا الرمز. تواصل معه، أو اطلب اشتراكًا جديدًا.');
  }
  /* تحديث الرصيد عند العودة إلى التبويب، وعند الاستعمال في تبويب آخر، وعند الضغط على زر مقفل لنفاد الرصيد */
  document.addEventListener('visibilitychange', () => { if (!document.hidden && crOn()) crRefresh(); });
  window.addEventListener('storage', e => { if ((e.key === 'cused' || e.key === 'clog') && crOn()) crShow(); });
  function crInit() {
    CR = null; crBusy = null; clearInterval(crTimer); window.APPX.setNoCred(false); window.APPX.setCRefresh(null);
    window.APPX.setGuard(CODE ? 'معاينة — ' + fmt(CODE.code) : '');
    if (!CODE) return window.APPX.setCGate(null);
    if (!SITE && CODE.credit) return window.APPX.setCGate(() => `التنزيل والطباعة والنسخ برمزك متاحة من رابط الموقع: ${SITE_URL}`);
    clearInterval(crTimer);
    if (!crOn()) return window.APPX.setCGate(null);
    window.APPX.setCGate(crGate); window.APPX.setCRefresh(() => crRefresh());
    const cached = (LSJ.get('covr') || {})[CODE.code]; CODE.ovrStr = '';
    (cached ? crOverride(cached) : Promise.resolve()).then(() => crRefresh());
    crTimer = setInterval(() => { if (crOn()) crRefresh(); }, 2 * 60 * 1000); /* لالتقاط الشحن والإيقاف أثناء العمل */
  }

  function welcome() {
    const sum = isAdmin ? 'كل الصفوف والأدوات، وإدارة المستخدمين.' : `${pText(PERM)}؛ ${PERM.tools.length} من 5 أدوات.`;
    setGate(`${meHead(roleLabel)}<p>أهلًا بك. صلاحياتك: ${esc(sum)}</p>${CODE ? `<p class="gnote">صلاحية الرمز حتى نهاية ${esc(monthName(CODE.exp))}.</p>` : ''}${CODE && (crOn() || (!SITE && CODE.credit)) ? '<p class="gnote" id="gCr"></p>' : ''}<button type="button" class="gbtn" id="gEnter">الدخول إلى البرنامج</button>${isAdmin ? '' : SUBBTN}${CODE ? '<button type="button" class="gbtn sec" id="gOut">الخروج من هذا الرمز</button>' : ''}`);
    $1('#gEnter').onclick = enter; $1('#gEnter').focus(); wireSub(welcome); crShow(); gate.dataset.screen = 'welcome';
    if (CODE) $1('#gOut').onclick = () => { LS.set(''); CODE = null; crInit(); setP(NOPERM()); decide(); };
  }

  /* زر «اشتراك» في شاشات الدخول، ونافذة طلب الاشتراك */
  const SUBBTN = '<button type="button" class="gbtn sec" id="gSub">اشتراك</button>';
  let inSub = false; /* لا تُستبدل نافذة الاشتراك المفتوحة إذا تغيّرت الصلاحيات أثناء تعبئتها */
  const wireSub = back => { const b = $1('#gSub'); if (b) b.onclick = () => { inSub = true; subForm(() => { inSub = false; back(); }); }; };
  function subForm(back) {
    const last = LSJ.get('subreq'), pre = LSJ.get('subme') || {}, id = rid();
    setGate(`<h2 class="gh">طلب اشتراك</h2><p class="gnote" style="margin-top:0">اختر الصفوف التي تريد الاشتراك فيها، ثم اضغط «طلب اشتراك». يفتح واتساب برسالة جاهزة إلى مدير البرنامج على الرقم <bdi dir="ltr">${WAT}</bdi>، فاضغط «إرسال» هناك.</p>
${last ? `<p class="gnote">آخر طلب أعددته: رقم <bdi dir="ltr">${esc(last.id)}</bdi> — ${esc(gText(clean(last.grades)))} — ${esc(dt(last.at))}.</p>` : ''}
<form class="gform" id="gSubF" novalidate><label for="sN">الاسم</label><input type="text" id="sN" maxlength="80" autocomplete="name" value="${esc(pre.name || (signedIn() && !CODE ? ME.name || '' : ''))}">
<label for="sS">المدرسة (اختيارية)</label><input type="text" id="sS" maxlength="80" autocomplete="organization" value="${esc(pre.school || '')}">
<fieldset style="border:0;padding:0;margin:10px 0 0"><legend style="font-weight:600;margin-bottom:4px">الصفوف المطلوبة</legend><div class="gchk">${ALLG.map(g => `<label><input type="checkbox" name="sg" value="${g}">${g}</label>`).join('')}</div></fieldset>
<label for="sNote">ملاحظة (اختيارية)</label><textarea id="sNote" rows="2" maxlength="300"></textarea>
<p class="gerr" id="sErr" role="alert" hidden></p>
<a class="gbtn wa" id="gSubGo" href="${esc(waHref(''))}" target="_blank" rel="noopener">طلب اشتراك</a></form>
<button type="button" class="gbtn sec" id="gSubBack">رجوع</button>`);
    const F = $1('#gSubF'), go = $1('#gSubGo');
    const rec = () => ({id, name: $1('#sN').value.trim().slice(0, 80), school: $1('#sS').value.trim().slice(0, 80), grades: clean([...F.querySelectorAll('input[name=sg]:checked')].map(x => +x.value)), note: $1('#sNote').value.trim().slice(0, 300), code: CODE ? CODE.code : '', at: new Date().toISOString()});
    const upd = () => { go.href = waHref(subMsg(rec())); $1('#sErr').hidden = true; };
    F.addEventListener('input', upd); F.addEventListener('change', upd); upd();
    F.onsubmit = e => e.preventDefault();
    $1('#gSubBack').onclick = back;
    $1('#sN').focus();
    go.onclick = e => {
      const r = rec(), er = !r.name ? 'اكتب اسمك.' : !r.grades.length ? 'اختر صفًا واحدًا على الأقل.' : '';
      if (er) { e.preventDefault(); const p = $1('#sErr'); p.textContent = er; p.hidden = false; (r.name ? F.querySelector('input[name=sg]') : $1('#sN')).focus(); return; }
      go.href = waHref(subMsg(r));
      LSJ.set('subreq', r); LSJ.set('subme', {name: r.name, school: r.school});
      setTimeout(() => subDone(r, back), 250);
    };
  }
  function subDone(r, back) {
    const msg = subMsg(r);
    setGate(`<h2 class="gh">الخطوة الأخيرة في واتساب</h2><p>اضغط «إرسال» في واتساب ليصل طلبك إلى مدير البرنامج.</p>
<p class="gnote">رقم طلبك: <bdi dir="ltr"><b>${esc(r.id)}</b></bdi> — ${esc(gText(r.grades))}. سيصلك الرد ورمز الدخول على واتساب.</p>
<p class="gok" id="sDb" hidden></p>
<p class="gnote">إذا لم يفتح واتساب، انسخ الرسالة وأرسلها إلى الرقم <bdi dir="ltr">${WAT}</bdi>:</p>
<textarea class="gmsg" readonly rows="6" aria-label="رسالة طلب الاشتراك">${esc(msg)}</textarea>
<button type="button" class="gbtn sec" id="gSubCp">نسخ الرسالة</button>
<a class="gbtn wa" href="${esc(waHref(msg))}" target="_blank" rel="noopener">فتح واتساب مرة أخرى</a>
<button type="button" class="gbtn sec" id="gSubBack">رجوع</button>`);
    $1('#gSubCp').onclick = e => copyText(msg, e.currentTarget);
    $1('#gSubBack').onclick = back;
    if (signedIn() && db && !CODE) db.doc('requests/' + ME.id).set(Object.assign({}, r, {kind: 'sub', status: 'new'})).then(() => { const p = $1('#sDb'); if (p) { p.textContent = 'وصل طلبك أيضًا إلى لوحة المدير في البرنامج.'; p.hidden = false; } }, () => {});
  }

  /* نموذج رمز الدخول */
  function codeForm(note, intro) {
    setGate(`${intro || '<p>أدخل رمز الدخول الذي أرسله لك مدير البرنامج:</p>'}
<form class="gform" id="gCode"><label for="gC">رمز الدخول</label><input type="text" id="gC" dir="ltr" maxlength="24" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX" style="text-align:center;letter-spacing:.12em;font-size:18px">
<button type="submit" class="gbtn">دخول</button></form>${note ? `<p class="gerr" role="alert">${esc(note)}</p>` : ''}<p class="gnote" style="text-align:center">ليس لديك رمز؟ اطلب اشتراكًا:</p>${SUBBTN}
${signedIn() ? '<button type="button" class="gbtn sec" id="gBack">طلب صلاحية لحسابي بدل الرمز</button>' : SITE ? '' : '<p class="gnote">لديك حساب في Claude؟ سجّل الدخول ثم افتح الرابط مرة أخرى، وسيتعرف البرنامج إليك دون رمز.</p>'}`);
    $1('#gC').focus(); wireSub(() => codeForm(note, intro));
    if ($1('#gBack')) $1('#gBack').onclick = () => askAccess();
    $1('#gCode').onsubmit = async e => {
      e.preventDefault();
      const btn = gbody.querySelector('#gCode button'); btn.disabled = true; btn.textContent = 'جارٍ التحقق…';
      const r = await readCode($1('#gC').value);
      if (r.err) return codeForm(r.err, intro);
      useCode(r); LS.set(r.code); welcome();
    };
  }
  function useCode(r) { CODE = r; setP(r.perm); roleLabel = roleName(r.role) + ' (برمز)'; crInit(); }

  /* المستخدم بحساب Claude غير المفعّل: طلب صلاحية */
  async function askAccess(note) {
    let r = null;
    try { r = await db.doc('requests/' + ME.id).get(); } catch (e) { r = null; }
    const orCode = '<button type="button" class="gbtn sec" id="gUseCode">لديّ رمز دخول</button>' + SUBBTN;
    if (r && r.exists) {
      const d = r.data() || {};
      setGate(`${meHead('بانتظار التفعيل')}<p class="gok">أُرسل طلبك${d.at ? ' في ' + esc(dt(d.at)) : ''}، وهو قيد المراجعة لدى مدير البرنامج.</p><p class="gnote">ستظهر صلاحياتك هنا تلقائيًا فور تفعيلها، دون الحاجة إلى تحديث الصفحة.</p><button type="button" class="gbtn sec" id="gCancel">إلغاء الطلب</button>${orCode}`);
      $1('#gCancel').onclick = async () => { try { await db.doc('requests/' + ME.id).delete(); } catch (e) { /* يبقى الطلب */ } askAccess(); };
    } else {
      setGate(`${meHead('حساب غير مفعّل')}<p>لم يمنحك مدير البرنامج صلاحية بعد. أرسل طلبًا ليراجعه:</p>
<form class="gform" id="gReq"><fieldset style="border:0;padding:0;margin:0"><legend style="font-weight:600">الصفوف التي تدرّسها</legend><div class="gchk">${ALLG.map(g => `<label><input type="checkbox" value="${g}">${g}</label>`).join('')}</div></fieldset>
<label for="gSch">المدرسة</label><input type="text" id="gSch" maxlength="80" autocomplete="organization">
<label for="gNote">ملاحظة للمدير (اختيارية)</label><textarea id="gNote" rows="2" maxlength="300"></textarea>
<button type="submit" class="gbtn">إرسال طلب الصلاحية</button></form>${note ? `<p class="gerr">${esc(note)}</p>` : ''}${orCode}`);
      $1('#gReq').onsubmit = async e => {
        e.preventDefault();
        const grades = [...gbody.querySelectorAll('.gchk input:checked')].map(x => +x.value);
        const body = {grades: clean(grades), school: $1('#gSch').value.trim().slice(0, 80), note: $1('#gNote').value.trim().slice(0, 300), at: new Date().toISOString()};
        const btn = gbody.querySelector('#gReq button[type=submit]'); btn.disabled = true; btn.textContent = 'جارٍ الإرسال…';
        try { await db.doc('requests/' + ME.id).set(body); askAccess(); }
        catch (err) { askAccess(err && err.code === 'invalid_argument' ? 'لا يسمح مستوى مشاركتك بإرسال الطلب. اطلب من المدير رمز دخول، أو أن يضيفك من «إدارة المستخدمين».' : 'تعذّر إرسال الطلب الآن. حاول مرة أخرى بعد قليل.'); }
      };
    }
    $1('#gUseCode').onclick = () => codeForm(); wireSub(() => askAccess());
  }

  /* يقرر شاشة الدخول المناسبة: حساب مفعّل، ثم رمز محفوظ، ثم طلب صلاحية أو إدخال رمز */
  let MINE = null;
  async function decide() {
    if (MINE && MINE.active !== false) { if (CODE) { CODE = null; crInit(); } setP(permOf(MINE)); roleLabel = roleName(MINE.role); if (entered) { render(); showWho(); } else if (!inSub) welcome(); return; }
    if (MINE && MINE.active === false) { setP(NOPERM()); entered = false; who.hidden = true; setGate(`${meHead('حساب موقوف')}<p class="gerr">أوقف مدير البرنامج حسابك مؤقتًا.</p><p class="gnote">تواصل معه لإعادة تفعيله.</p>`); return; }
    const saved = LS.get();
    if (saved) { const r = await readCode(saved); if (!r.err) { useCode(r); if (entered) { render(); showWho(); } else welcome(); return; } LS.set(''); CODE = null; setP(NOPERM()); if (entered) { entered = false; who.hidden = true; } return codeForm(r.err); }
    setP(NOPERM()); if (entered) { entered = false; who.hidden = true; }
    if (signedIn() && db) askAccess(); else codeForm();
  }

  /* ---------- لوحة المدير ---------- */
  let ACL = {}, REQ = {}, CODES = {}, SUBS = {}, OPEN = null, HITS = [], subbed = false, admMsg = '', NEWC = null, PRE = null, NEWO = null;
  function openAdm() {
    adm.hidden = false; document.body.style.overflow = 'hidden';
    if (!subbed) {
      subbed = true;
      db.collection('acl').onSnapshot(qs => { ACL = {}; qs.docs.forEach(d => { ACL[d.id] = d.data() || {}; }); renderAdm(); }, () => { admMsg = 'تعذّر تحميل قائمة المستخدمين.'; renderAdm(); });
      db.collection('requests').onSnapshot(qs => { REQ = {}; qs.docs.forEach(d => { REQ[d.id] = d.data() || {}; }); renderAdm(); }, () => {});
      db.collection('codes').onSnapshot(qs => { CODES = {}; qs.docs.forEach(d => { CODES[d.id] = d.data() || {}; }); renderAdm(); }, () => {});
      db.collection('subs').onSnapshot(qs => { SUBS = {}; qs.docs.forEach(d => { SUBS[d.id] = d.data() || {}; }); renderAdm(); }, () => {});
    }
    renderAdm();
  }
  function closeAdm() { adm.hidden = true; document.body.style.overflow = ''; }

  const chk = (name, val, on, label) => `<label><input type="checkbox" name="${name}" value="${val}"${on ? ' checked' : ''}>${label}</label>`;
  const permFields = p => `<fieldset><legend>الدور</legend><select name="role" aria-label="الدور">${Object.entries(ROLES).map(([k, r]) => `<option value="${k}"${k === p.role ? ' selected' : ''}>${r.n}</option>`).join('')}</select> <span class="admnote" data-rd>${esc((ROLES[p.role] || ROLES.teacher).d)}</span></fieldset>
<fieldset><legend>الصفوف المسموحة</legend><div class="gchk">${ALLG.map(g => chk('g', g, clean(p.grades).includes(g), g)).join('')}<button type="button" class="b" data-a="gall">الكل</button><button type="button" class="b" data-a="gnone">لا شيء</button></div></fieldset>
<fieldset><legend>أدوات التقويم</legend><div class="gchk">${TOOLS.map(([k, n]) => chk('t', k, (p.tools || []).includes(k), n)).join('')}</div></fieldset>
<fieldset><legend>الإجراءات</legend><div class="gchk">${ACTS.map(([k, n]) => chk('x', k, p[k] === true, n)).join('')}</div></fieldset>
${(q => `<fieldset><legend>الفصول الدراسية</legend><div class="gchk">${SEMS.map(([k, n]) => chk('s', k, q.sems.includes(k), n)).join('')}</div></fieldset>
<fieldset><legend>الوحدات المسموحة</legend><div class="gchk">${ALLU.map(u => chk('u', u, q.units.includes(u), 'الوحدة ' + u)).join('')}</div><span class="admnote">رقم الوحدة في كتاب كل صف وفصل؛ يُطبَّق على كل الصفوف المسموحة.</span></fieldset>
<fieldset><legend>مستويات صعوبة الأسئلة والأنشطة والمشاريع</legend><div class="gchk">${LEVELS.map(([k, n]) => chk('l', k, q.levels.includes(k), n)).join('')}</div></fieldset>
<fieldset><legend>ميزات إضافية</legend><div class="gchk">${FEATS.map(([k, n]) => chk('f', k, q[k], n)).join('')}</div></fieldset>`)(cons(p))}`;
  function editor(id, d) {
    const p = Object.assign(preset(d.role || 'teacher', d.grades), d);
    return `<div class="ued" data-u="${esc(id)}">${permFields(p)}
<fieldset><legend>الحالة</legend><div class="gchk">${chk('active', '1', p.active !== false, 'الحساب مفعّل')}</div></fieldset>
<div class="uact"><button type="button" class="b pri" data-a="save">حفظ الصلاحيات</button><button type="button" class="b" data-a="close">إغلاق</button><button type="button" class="b dng" data-a="del">حذف المستخدم</button></div></div>`;
  }
  const now = new Date(), curM = monthIdx(now.getFullYear(), now.getMonth() + 1);
  const expOpts = sel => {
    let o = [[monthIdx(2027, 1), 'نهاية الفصل الدراسي الأول (يناير 2027)'], [monthIdx(2027, 6), 'نهاية العام الدراسي (يونيو 2027)'], [curM, 'نهاية الشهر الحالي'], [curM + 1, 'نهاية الشهر القادم']].filter(([m]) => m >= curM);
    if (sel != null && sel >= curM && !o.some(([m]) => m === sel)) o = [[sel, `نهاية ${monthName(sel)} (كالرمز الحالي)`], ...o];
    const pick = sel != null && o.some(([m]) => m === sel) ? sel : (o[1] || o[0])[0];
    return o.map(([m, n]) => `<option value="${m}"${m === pick ? ' selected' : ''}>${n}</option>`).join('');
  };
  const invite = (c, d) => `السلام عليكم،\nهذا رابط «مولّد أدوات التقويم» لمادة تقنية المعلومات:\n${SITE_URL || LINK}\nافتح الرابط، ثم أدخل رمز الدخول: ${fmt(c)}\n(الدور: ${roleName(d.role)} — ${pText(d)} — صالح حتى نهاية ${monthName(d.exp)}${d.credit ? ` — رصيد التنزيل: ${crText(d.credit)}` : ''})`;
  function codeRows() {
    const L = Object.entries(CODES).sort((a, b) => String(b[1].at).localeCompare(String(a[1].at)));
    if (!L.length) return '<p class="admnote">لم تُنشئ رموزًا بعد.</p>';
    return L.map(([c, d]) => { const ex = curM > d.exp, off = d.revoked === true, live = REVOKED.includes(c);
      const st = d.replacedBy ? ['off', 'استُبدل بالرمز ' + fmt(String(d.replacedBy))] : live ? ['off', 'موقوف'] : off ? ['off', 'موقوف — يسري بعد إيقافه فعليًا'] : ex ? ['off', 'منتهي'] : ['on', 'فعّال'];
      return `<div class="urow"><div class="uhd"><div><div class="un" dir="ltr" style="text-align:right;letter-spacing:.08em">${esc(fmt(c))}</div><div class="ur">${esc(d.label || 'بلا وصف')} — ${esc(roleName(d.role))} — ${esc(pText(d))} — حتى نهاية ${esc(monthName(d.exp))}${d.credit ? ` — رصيد ${esc(crText(+d.credit))}` : ''} — مفتاح الجدول <bdi dir="ltr">${esc(crKey(c))}</bdi></div>${d.ovr ? `<div class="ur">صلاحيات معدّلة — رمز الصلاحيات <bdi dir="ltr">${esc(fmt(String(d.ovr)))}</bdi> (يُلصق في عمود E لمفتاح <bdi dir="ltr">${esc(crKey(c))}</bdi>)</div>` : ''}</div><span class="sp"></span><span class="pill2 ${st[0]}">${st[1]}</span>
${off || live || ex ? '' : `<button type="button" class="b" data-a="cedit" data-c="${esc(c)}">تعديل الصلاحيات</button>`}${d.ovr && !off ? `<button type="button" class="b" data-a="ocopy" data-c="${esc(c)}">نسخ رمز الصلاحيات</button>` : ''}<button type="button" class="b" data-a="ccopy" data-c="${esc(c)}">نسخ رسالة الدعوة</button>${off || live ? '' : `<button type="button" class="b dng" data-a="crev" data-c="${esc(c)}">إيقاف</button>`}<button type="button" class="b" data-a="cdel" data-c="${esc(c)}">حذف من السجل</button></div></div>`; }).join('');
  }

  /* كل طلبات الاشتراك: المسجلة من واتساب (subs/…) والمرسلة من حسابات Claude (requests/… بنوع sub)، مفهرسة بمسار المستند */
  const SUBL = () => [...Object.entries(SUBS).map(([k, d]) => ['subs/' + k, d]), ...Object.entries(REQ).filter(([, d]) => d.kind === 'sub').map(([k, d]) => ['requests/' + k, Object.assign({}, d, {src: 'acct', uid: k})])];
  function subRows(nm) {
    const L = SUBL().sort((a, b) => (a[1].status === 'done') - (b[1].status === 'done') || String(b[1].at).localeCompare(String(a[1].at)));
    if (!L.length) return '<p class="admnote">لا توجد طلبات اشتراك مسجلة.</p>';
    return L.map(([k, d]) => { const acct = d.src === 'acct', done = d.status === 'done', g = clean(d.grades);
      return `<div class="urow"><div class="uhd"><div><div class="un">${esc(d.name || (acct ? nm(d.uid) : 'بلا اسم'))}${d.school ? ' — ' + esc(String(d.school).slice(0, 80)) : ''}</div>
<div class="ur">${esc(gText(g))} — رقم الطلب <bdi dir="ltr">${esc(String(d.id || '').slice(0, 8))}</bdi>${d.at ? ' — ' + esc(dt(d.at)) : ''} — ${acct ? 'من حساب Claude: ' + esc(nm(d.uid)) : 'وصل عبر واتساب'}${d.code ? ` — رمزه الحالي <bdi dir="ltr">${esc(fmt(norm(d.code).slice(0, 12)))}</bdi>` : ''}</div>${d.note ? `<div class="ur">ملاحظة: ${esc(String(d.note).slice(0, 300))}</div>` : ''}${done && d.newCode ? `<div class="ur">أُنشئ له الرمز <bdi dir="ltr">${esc(fmt(String(d.newCode)))}</bdi></div>` : ''}</div><span class="sp"></span>
<span class="pill2 ${done ? 'on' : 'off'}">${done ? 'تمت الاستجابة' : 'جديد'}</span>
${done ? '' : `<button type="button" class="b pri" data-a="sfill" data-s="${esc(k)}">إنشاء رمز لهذا الطلب</button>${acct ? `<button type="button" class="b" data-a="sacl" data-s="${esc(k)}">إضافة الصفوف إلى حسابه</button>` : ''}<button type="button" class="b" data-a="sdone" data-s="${esc(k)}">تمت الاستجابة</button>`}
<button type="button" class="b dng" data-a="sdel" data-s="${esc(k)}">حذف</button></div></div>`; }).join('');
  }
  async function renderAdm() {
    const ids = [...new Set([...Object.keys(ACL), ...Object.keys(REQ), ...HITS.map(h => h.id)])];
    const ps = ids.length ? await user.profiles(ids) : {};
    const nm = id => (ps[id] && ps[id].name) || 'مستخدم غير معروف';
    const av = id => (ps[id] && ps[id].avatarUrl) || '';
    const rq = Object.entries(REQ).filter(([id, d]) => !ACL[id] && d.kind !== 'sub').sort((a, b) => String(a[1].at).localeCompare(String(b[1].at)));
    const us = Object.entries(ACL).sort((a, b) => nm(a[0]).localeCompare(nm(b[0]), 'ar'));
    const anyRev = Object.entries(CODES).some(([c, d]) => d.revoked === true && !REVOKED.includes(c));
    const nNew = SUBL().filter(([, d]) => d.status !== 'done').length;
    adm.innerHTML = `<div class="admin">
<div class="admhd"><h2>إدارة المستخدمين والصلاحيات</h2><button type="button" class="b" data-a="x">العودة إلى البرنامج</button></div>
${admMsg ? `<p class="gerr" role="alert">${esc(admMsg)}</p>` : ''}
<div class="admbox"><h3>طلبات الاشتراك (${nNew ? nNew + (nNew === 1 ? ' جديد' : ' جديدة') : 'لا طلبات جديدة'})</h3>
<p class="admnote">يرسل المعلم طلب الاشتراك من زر «اشتراك» في شاشة الدخول، فيصلك على واتساب (<bdi dir="ltr">${WAT}</bdi>). طلب من يدخل بحساب Claude يظهر هنا تلقائيًا. أما من يدخل دون حساب فلا يستطيع البرنامج حفظ طلبه، فانسخ رسالته من واتساب والصقها هنا لتسجيلها.</p>
<label for="sPaste" style="display:block;font-weight:700;margin-bottom:4px">تسجيل طلب وصل على واتساب</label><textarea id="sPaste" rows="3" maxlength="1500" placeholder="الصق هنا رسالة «طلب اشتراك» كما وصلتك" style="width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid #c8cfdc;border-radius:8px;font:inherit"></textarea>
<div class="uact"><button type="button" class="b pri" data-a="spaste">تسجيل الطلب</button></div>
<h3 style="margin-top:14px">الطلبات</h3>${subRows(nm)}</div>
<div class="admbox"><h3>رموز الدخول للمعلمين دون حساب Claude</h3>
<p class="admnote">أنشئ رمزًا لكل مدرسة أو مجموعة أو معلم، ثم أرسل رسالة الدعوة. يفتح المعلم الرابط ويكتب الرمز فقط. لكي يفتح المعلمون الرابط دون حساب، اختر «Anyone with the link» من زر المشاركة في Claude.</p>
${!CREDIT_ON ? '<p class="gerr">خدمة الأرصدة لم تُربط بعد: يُحفظ الرصيد في الرمز، لكنه لا يُخصم حتى ربط جدول الأرصدة.</p>' : `<p class="admnote">تُتابَع الأرصدة في ${SHEET_URL ? `<a href="${esc(SHEET_URL)}" target="_blank" rel="noopener">جدول الأرصدة</a>` : 'جدول الأرصدة في Google'}، في ورقة «الأرصدة»: يظهر كل رمز بـ«مفتاح الجدول» (آخر 6 خانات منه) عند أول تنزيل به. للشحن اكتب عدد التنزيلات في عمود «رصيد إضافي»، وللإيقاف اكتب «نعم» في عمود «إيقاف». تسري التعديلات خلال نحو 5 دقائق.</p>`}
<div class="ued" data-new="1">${PRE && PRE.code ? `<p class="gok">تعديل صلاحيات الرمز <bdi dir="ltr">${esc(fmt(PRE.code))}</bdi>: عدّل ما تريد ثم اضغط «حفظ التعديل»: يبقى رمز المعلم كما هو، ويصله التعديل في رابط الموقع بعد لصقه في جدول الأرصدة. أو أنشئ رمزًا بديلًا إن لم يُستعمل الرمز بعد. <button type="button" class="b" data-a="sclear">إلغاء التعديل</button></p>` : PRE ? `<p class="gok">النموذج معبأ من طلب اشتراك ${esc(PRE.label)}. راجع الصلاحيات ثم اضغط «إنشاء الرمز». <button type="button" class="b" data-a="sclear">إلغاء التعبئة</button></p>` : ''}<label style="display:block;font-weight:700;margin-bottom:4px" for="cLab">وصف الرمز (لسجلك فقط)</label><input type="text" id="cLab" maxlength="80" placeholder="مثال: معلمو مدرسة النور — الحلقة الثانية" value="${PRE ? esc(PRE.label) : ''}" style="width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid #c8cfdc;border-radius:8px;font:inherit;margin-bottom:10px">
${permFields(PRE && PRE.rec ? Object.assign(preset(PRE.rec.role || 'teacher', PRE.rec.grades), PRE.rec) : preset('teacher', PRE ? PRE.grades : []))}
<fieldset><legend>صلاحية الرمز حتى</legend><select name="exp" aria-label="مدة صلاحية الرمز">${expOpts(PRE && PRE.rec ? +PRE.rec.exp : null)}</select></fieldset>
<fieldset><legend>رصيد التنزيل (الاشتراك)</legend><select name="credit" aria-label="رصيد التنزيل">${[0, ...CREDITS].map(n => `<option value="${n}"${n === (PRE && PRE.rec ? +PRE.rec.credit || 0 : 50) ? ' selected' : ''}>${n ? n + ' تنزيلًا' : 'بلا حد'}</option>`).join('')}</select> <span class="admnote">كل تنزيل أو طباعة PDF أو نسخ ورقة يخصم نقطة. يُحسب في رابط الموقع.</span></fieldset>
<div class="uact">${PRE && PRE.code ? '<button type="button" class="b pri" data-a="covr">حفظ التعديل (يبقى الرمز نفسه)</button><button type="button" class="b" data-a="cnew">إنشاء رمز بديل بدلًا من ذلك</button>' : '<button type="button" class="b pri" data-a="cnew">إنشاء الرمز</button>'}</div>
${PRE && PRE.code ? '<p class="admnote">مدة الصلاحية والرصيد لا يتغيران مع «حفظ التعديل»؛ للرصيد استخدم عمود «رصيد إضافي» في جدول الأرصدة.</p>' : ''}
${NEWO ? `<div style="margin-top:12px;padding:12px;border:2px dashed #157f45;border-radius:10px;background:#fff"><p class="gok" style="margin-top:0">حُفظ تعديل صلاحيات الرمز <bdi dir="ltr">${esc(fmt(NEWO.c))}</bdi> في سجلك. ليصل إلى المعلم دون تغيير رمزه، الصق «رمز الصلاحيات» التالي في ورقة «الأرصدة»، في عمود E «صلاحيات معدّلة»، في صف المفتاح <b dir="ltr">${esc(crKey(NEWO.c))}</b>:</p><div dir="ltr" style="font-size:22px;font-weight:700;letter-spacing:.12em;text-align:center;margin:6px 0">${esc(fmt(NEWO.ovr))}</div><div class="uact"><button type="button" class="b pri" data-a="ocopy" data-c="${esc(NEWO.c)}">نسخ رمز الصلاحيات</button></div><p class="admnote">يسري خلال دقائق. لإلغاء التعديل امسح الخانة. «رمز الصلاحيات» لا يصلح للدخول، ولا يعمل إلا في صف مفتاحه. إن لم يظهر المفتاح في الورقة بعد (لم يُستعمل الرمز)، فأنشئ رمزًا بديلًا بدلًا من ذلك.</p></div>` : ''}
${NEWC ? `<div style="margin-top:12px;padding:12px;border:2px dashed #1d3fd6;border-radius:10px;background:#fff">${NEWC.old ? `<p class="gerr">أُنشئ الرمز البديل. لإيقاف الرمز القديم <bdi dir="ltr">${esc(fmt(NEWC.old))}</bdi> فعليًا: إن ظهر مفتاحه <bdi dir="ltr">${esc(crKey(NEWC.old))}</bdi> في ورقة «الأرصدة» فاكتب «نعم» في عمود «إيقاف»، وإلا فاطلب من Claude «حدّث قائمة الرموز الموقوفة».</p>` : ''}<div class="admnote">الرمز الجديد:</div><div dir="ltr" style="font-size:24px;font-weight:700;letter-spacing:.15em;text-align:center;margin:6px 0">${esc(fmt(NEWC.c))}</div><textarea readonly rows="5" style="width:100%;box-sizing:border-box;font:inherit;padding:8px;border:1px solid #c8cfdc;border-radius:8px" aria-label="رسالة الدعوة">${esc(invite(NEWC.c, NEWC.d))}</textarea><div class="uact"><button type="button" class="b pri" data-a="ccopy" data-c="${esc(NEWC.c)}">نسخ رسالة الدعوة</button></div></div>` : ''}</div>
<h3 style="margin-top:14px">الرموز المُنشأة (${Object.keys(CODES).length})</h3>${codeRows()}
${anyRev ? '<p class="gerr">الرموز الموقوفة أو المستبدلة من هنا تبقى تعمل حتى تُوقَف فعليًا: الرمز الذي يظهر مفتاحه في ورقة «الأرصدة» اكتب له «نعم» في عمود «إيقاف»، ولغيره اطلب من Claude في المحادثة: «حدّث قائمة الرموز الموقوفة». وإلا بقي يعمل حتى تاريخ انتهائه.</p>' : ''}</div>
<div class="admbox"><h3>طلبات الانضمام بحساب Claude (${rq.length})</h3>${rq.length ? rq.map(([id, d]) => `<div class="urow"><div class="uhd"><img alt="" src="${esc(av(id))}"><div><div class="un">${esc(nm(id))}</div><div class="ur">${esc(gText(clean(d.grades)))}${d.school ? ' — ' + esc(String(d.school).slice(0, 80)) : ''}${d.at ? ' — ' + esc(dt(d.at)) : ''}</div>${d.note ? `<div class="ur">ملاحظة: ${esc(String(d.note).slice(0, 300))}</div>` : ''}</div><span class="sp"></span>
<select data-rr="${esc(id)}" aria-label="الدور عند القبول">${Object.entries(ROLES).map(([k, r]) => `<option value="${k}"${k === 'teacher' ? ' selected' : ''}>${r.n}</option>`).join('')}</select><button type="button" class="b pri" data-a="acc" data-u="${esc(id)}">قبول</button><button type="button" class="b dng" data-a="rej" data-u="${esc(id)}">رفض</button></div></div>`).join('') : '<p class="admnote">لا توجد طلبات جديدة. يظهر هنا طلب كل معلم يفتح البرنامج بحساب Claude غير مفعّل.</p>'}</div>
<div class="admbox"><h3>المستخدمون بحساب Claude (${us.length})</h3>${us.length ? us.map(([id, d]) => { const p = permOf(d); return `<div class="urow"><div class="uhd"><img alt="" src="${esc(av(id))}"><div><div class="un">${esc(nm(id))}</div><div class="ur">${esc(roleName(d.role))} — ${esc(pText(p))} — ${p.tools.length} من 5 أدوات</div></div><span class="sp"></span><span class="pill2 ${d.active === false ? 'off' : 'on'}">${d.active === false ? 'موقوف' : 'مفعّل'}</span><button type="button" class="b" data-a="open" data-u="${esc(id)}" aria-expanded="${OPEN === id}">${OPEN === id ? 'إخفاء' : 'تعديل الصلاحيات'}</button></div>${OPEN === id ? editor(id, d) : ''}</div>`; }).join('') : '<p class="admnote">لم تُضف مستخدمين بحساب Claude بعد.</p>'}
<h3 style="margin-top:14px">إضافة مستخدم بحساب Claude</h3><div class="srch"><input type="search" id="aQ" placeholder="ابحث باسم المعلم أو بريده في مؤسستك" aria-label="البحث عن مستخدم"></div><div id="aHits">${hitsHTML()}</div></div>
<div class="admbox"><h3>الأدوار وصلاحياتها الافتراضية</h3><div style="overflow-x:auto"><table class="rmx"><thead><tr><th>الدور</th><th>الصفوف</th><th>الأدوات</th>${ACTS.map(a => `<th>${a[1]}</th>`).join('')}<th>إدارة المستخدمين</th></tr></thead><tbody>
<tr><td><b>مدير</b> (المالك والمحررون)</td><td>الكل</td><td>الكل</td>${ACTS.map(() => '<td>✓</td>').join('')}<td>✓</td></tr>
${Object.values(ROLES).map(r => `<tr><td><b>${r.n}</b></td><td>${r.all ? 'الكل' : 'يحددها المدير'}</td><td>الكل</td>${ACTS.map(a => `<td>${r[a[0]] ? '✓' : '—'}</td>`).join('')}<td>—</td></tr>`).join('')}</tbody></table></div>
<p class="admnote">الدور قالب يملأ الصلاحيات تلقائيًا، ويمكنك بعد اختياره تعديل الصفوف والأدوات والإجراءات. لإضافة مدير آخر امنحه مستوى «محرر» في مشاركة الأداة.</p>
<p class="admnote">تنبيه: إخفاء الصفوف والأدوات يتم في واجهة البرنامج؛ ومن يصله الرابط ولديه مهارات تقنية متقدمة قد يصل إلى ملفاتها. لذلك أرسل الرابط والرموز للمعلمين المعنيين فقط.</p></div></div>`;
    const q = $1('#aQ'); if (q) { q.value = lastQ; q.onfocus = () => { if (!q.value) search(''); }; q.oninput = () => search(q.value); }
  }
  let lastQ = '';
  const hitsHTML = () => { const H = HITS.filter(h => !ACL[h.id] && !h.isMe); return H.length ? H.map(h => `<div class="urow"><div class="uhd"><img alt="" src="${esc(h.avatarUrl)}"><div class="un">${esc(h.name)}</div><span class="sp"></span><button type="button" class="b pri" data-a="add" data-u="${esc(h.id)}">إضافة بدور «معلم»</button></div></div>`).join('') : (lastQ ? '<p class="admnote">لا نتائج مطابقة.</p>' : ''); };
  /* يحدّث نتائج البحث وحدها حتى لا يُعاد رسم حقل الكتابة */
  async function search(v) { lastQ = v; HITS = await user.search(v); const h = $1('#aHits'); if (h) h.innerHTML = hitsHTML(); }

  function readEd(box) {
    const v = n => [...box.querySelectorAll(`input[name="${n}"]:checked`)].map(x => x.value);
    const x = v('x');
    const f = v('f');
    return {role: box.querySelector('select[name=role]').value, grades: clean(v('g')), tools: v('t'), key: x.includes('key'), export: x.includes('export'), print: x.includes('print'), edit: x.includes('edit'), active: v('active').length > 0,
      sems: cleanIn(v('s'), [1, 2]), units: cleanIn(v('u'), ALLU), levels: cleanIn(v('l'), [1, 2, 3]), rand: f.includes('rand'), shuf: f.includes('shuf'), spec: f.includes('spec'), rec: f.includes('rec')};
  }
  const failMsg = e => e && e.code === 'invalid_argument' ? 'لم يُحفظ التغيير: إدارة المستخدمين تحتاج إلى مستوى «محرر» أو «مالك».' : 'تعذّر الحفظ الآن، حاول مرة أخرى.';
  async function put(id, body) {
    try { await db.doc('acl/' + id).set(Object.assign(body, {by: ME.id, at: new Date().toISOString()})); admMsg = ''; return true; }
    catch (e) { admMsg = failMsg(e); renderAdm(); return false; }
  }
  async function copyText(t, b) {
    let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch (e) { /* قد يمنع الإطار الحافظة */ }
    if (!ok) { const ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.append(ta); ta.select(); try { ok = document.execCommand('copy'); } catch (e) { ok = false; } ta.remove(); }
    const o = b.textContent; b.textContent = ok ? 'نُسخت ✓' : 'انسخها يدويًا من المربع'; setTimeout(() => { if (b.isConnected) b.textContent = o; }, 2500);
  }
  adm.addEventListener('change', e => {
    const s = e.target.closest('select[name=role]'); if (!s) return;
    const box = s.closest('.ued'), R = ROLES[s.value]; box.querySelector('[data-rd]').textContent = R.d;
    if (R.all) box.querySelectorAll('input[name=g]').forEach(x => { x.checked = true; });
    box.querySelectorAll('input[name=x]').forEach(x => { x.checked = R[x.value] === true; });
  });
  adm.addEventListener('click', async e => {
    const b = e.target.closest('button[data-a]'); if (!b) return;
    const a = b.dataset.a, id = b.dataset.u || (b.closest('.ued') && b.closest('.ued').dataset.u), c = b.dataset.c;
    if (a === 'x') return closeAdm();
    if (a === 'open') { OPEN = OPEN === id ? null : id; return renderAdm(); }
    if (a === 'close') { OPEN = null; return renderAdm(); }
    if (a === 'gall' || a === 'gnone') { b.closest('.ued').querySelectorAll('input[name=g]').forEach(x => { x.checked = a === 'gall'; }); return; }
    if (a === 'save') { b.disabled = true; if (await put(id, readEd(b.closest('.ued')))) { OPEN = null; renderAdm(); } else b.disabled = false; return; }
    if (a === 'del') { if (!confirm2(b, 'حذف المستخدم')) return; try { await db.doc('acl/' + id).delete(); OPEN = null; } catch (err) { admMsg = 'تعذّر حذف المستخدم.'; } return renderAdm(); }
    if (a === 'acc') { const r = adm.querySelector(`select[data-rr="${CSS.escape(id)}"]`).value; b.disabled = true; if (await put(id, preset(r, (REQ[id] || {}).grades))) { try { await db.doc('requests/' + id).delete(); } catch (err) { /* */ } OPEN = id; } return renderAdm(); }
    if (a === 'rej') { try { await db.doc('requests/' + id).delete(); } catch (err) { admMsg = 'تعذّر رفض الطلب.'; } return renderAdm(); }
    if (a === 'add') { b.disabled = true; if (await put(id, preset('teacher', []))) { OPEN = id; HITS = []; lastQ = ''; } return renderAdm(); }
    if (a === 'cnew') {
      const box = b.closest('.ued'), d = readEd(box); d.exp = +box.querySelector('select[name=exp]').value; d.credit = +box.querySelector('select[name=credit]').value || 0; d.label = $1('#cLab').value.trim().slice(0, 80);
      if (!d.grades.length || !d.tools.length) { admMsg = 'اختر صفًا واحدًا وأداة واحدة على الأقل للرمز.'; return renderAdm(); }
      b.disabled = true; let code = await makeCode(d);
      for (let i = 0; i < 40 && CODES[code]; i++) code = await makeCode(d); /* رمز جديد لا يكرر رمزًا في السجل */
      const rec = Object.assign({label: d.label, role: d.role, grades: d.grades, tools: d.tools, key: d.key, export: d.export, print: d.print, edit: d.edit, exp: d.exp}, cons(d), {credit: d.credit, revoked: false, by: ME.id, at: new Date().toISOString()});
      try {
        await db.doc('codes/' + code).set(rec); admMsg = ''; NEWC = {c: code, d: rec}; NEWO = null;
        if (PRE && SUBL().some(x => x[0] === PRE.sub)) { try { await db.doc(PRE.sub).update({status: 'done', newCode: code}); } catch (err) { /* يبقى الطلب جديدًا */ } }
        if (PRE && PRE.code && CODES[PRE.code]) { try { await db.doc('codes/' + PRE.code).update({revoked: true, replacedBy: code}); NEWC.old = PRE.code; } catch (err) { /* يبقى القديم فعّالًا في السجل */ } }
        PRE = null;
      } catch (err) { admMsg = failMsg(err); }
      return renderAdm();
    }
    if (a === 'covr' && PRE && PRE.code && CODES[PRE.code]) {
      const box = b.closest('.ued'), old = CODES[PRE.code], d = readEd(box);
      d.exp = +old.exp; d.credit = +old.credit || 0; d.label = $1('#cLab').value.trim().slice(0, 80) || old.label || '';
      if (!d.grades.length || !d.tools.length) { admMsg = 'اختر صفًا واحدًا وأداة واحدة على الأقل.'; return renderAdm(); }
      b.disabled = true;
      const ovr = await makeCode(d, crKey(PRE.code));
      const upd = Object.assign({label: d.label, role: d.role, grades: d.grades, tools: d.tools, key: d.key, export: d.export, print: d.print, edit: d.edit}, cons(d), {ovr, ovrAt: new Date().toISOString()});
      try { await db.doc('codes/' + PRE.code).update(upd); NEWO = {c: PRE.code, ovr}; NEWC = null; PRE = null; admMsg = ''; } catch (err) { admMsg = failMsg(err); }
      await renderAdm();
      const f = adm.querySelector('.ued[data-new]'); if (f && NEWO) f.scrollIntoView({behavior: 'smooth', block: 'end'});
      return;
    }
    if (a === 'ocopy') { const o = (NEWO && NEWO.c === c ? NEWO.ovr : (CODES[c] || {}).ovr); if (o) copyText(fmt(String(o)), b); return; }
    if (a === 'cedit' && CODES[c]) {
      PRE = {code: c, rec: CODES[c], label: CODES[c].label || ''}; NEWC = null; NEWO = null; admMsg = ''; await renderAdm();
      const f = adm.querySelector('.ued[data-new]'); if (f) { f.scrollIntoView({behavior: 'smooth', block: 'start'}); const l = $1('#cLab'); if (l) l.focus({preventScroll: true}); }
      return;
    }
    const s = b.dataset.s, S0 = s ? (SUBL().find(x => x[0] === s) || [])[1] : null;
    if (a === 'sfill' && S0) {
      PRE = {sub: s, grades: clean(S0.grades), label: [S0.name, S0.school].filter(Boolean).join(' — ').slice(0, 80) || 'طلب ' + (S0.id || '')}; NEWC = null; await renderAdm();
      const f = adm.querySelector('.ued[data-new]'); if (f) { f.scrollIntoView({behavior: 'smooth', block: 'start'}); const l = $1('#cLab'); if (l) l.focus({preventScroll: true}); }
      return;
    }
    if (a === 'sclear') { PRE = null; return renderAdm(); }
    if (a === 'sacl' && S0) {
      const uid = S0.uid, cur = ACL[uid], body = cur ? Object.assign({}, cur, {grades: clean([...(cur.grades || []), ...clean(S0.grades)]), active: true}) : preset('teacher', S0.grades);
      b.disabled = true; if (await put(uid, body)) { try { await db.doc(s).update({status: 'done'}); } catch (err) { /* */ } } return renderAdm();
    }
    if (a === 'sdone' && S0) { try { await db.doc(s).update({status: 'done'}); } catch (err) { admMsg = failMsg(err); } return renderAdm(); }
    if (a === 'sdel' && S0) { if (!confirm2(b, 'حذف')) return; try { await db.doc(s).delete(); if (PRE && PRE.sub === s) PRE = null; } catch (err) { admMsg = failMsg(err); } return renderAdm(); }
    if (a === 'spaste') {
      const r = parseSub($1('#sPaste').value);
      if (!r.grades.length) { admMsg = 'لم أجد الصفوف في النص الملصق. الصق رسالة «طلب اشتراك» كاملة كما وصلت في واتساب.'; return renderAdm(); }
      r.id = r.id || rid(); const k = 'wa-' + r.id;
      if (SUBS[k]) { admMsg = `الطلب رقم ${r.id} مسجل من قبل.`; return renderAdm(); }
      b.disabled = true;
      try { await db.doc('subs/' + k).set(Object.assign(r, {src: 'wa', status: 'new', at: new Date().toISOString(), by: ME.id})); admMsg = ''; } catch (err) { admMsg = failMsg(err); }
      return renderAdm();
    }
    if (a === 'ccopy') { const d = CODES[c] || (NEWC && NEWC.c === c ? NEWC.d : null); if (d) copyText(invite(c, d), b); return; }
    if (a === 'crev') { if (!confirm2(b, 'إيقاف')) return; try { await db.doc('codes/' + c).update({revoked: true}); } catch (err) { admMsg = failMsg(err); } return renderAdm(); }
    if (a === 'cdel') { if (!confirm2(b, 'حذف من السجل')) return; try { await db.doc('codes/' + c).delete(); if (NEWC && NEWC.c === c) NEWC = null; } catch (err) { admMsg = failMsg(err); } return renderAdm(); }
  });
  /* تأكيد الإجراءات الحساسة بضغطة ثانية بدل نوافذ المتصفح المنبثقة */
  function confirm2(b, label) { if (b.dataset.sure) return true; b.dataset.sure = '1'; b.textContent = 'اضغط مرة أخرى للتأكيد'; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = label; } }, 4000); return false; }
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !adm.hidden) closeAdm(); });

  /* ---------- البدء ---------- */
  async function boot() {
    if (SITE) { ME = {id: null}; db = null; return decide(); }
    if (!window.claude || typeof window.claude.use !== 'function') {
      /* وضع محلي (ملف مفتوح خارج Claude): لا تحقق من الهوية */
      setP(FULL()); gate.hidden = true; document.body.classList.remove('gated'); entered = true; render(); showWho(); return;
    }
    const timer = setTimeout(() => { if (!ME) { ME = {id: null}; decide(); } }, 10000);
    const safe = p => Promise.resolve(p).then(x => x, () => null);
    [user, db] = await Promise.all([safe(window.claude.use('user')), safe(window.claude.use('db'))]);
    const me = user ? await safe(user.me()) : null;
    clearTimeout(timer);
    ME = me || {id: null};
    if (!signedIn() || !db) { db = signedIn() ? db : null; return decide(); }
    isAdmin = me.isOwner || me.canEdit;
    if (isAdmin) { setP(FULL()); roleLabel = me.isOwner ? 'مدير البرنامج (المالك)' : 'مدير (محرر)'; welcome(); return; }
    const t2 = setTimeout(() => { if (MINE === null) decide(); }, 10000);
    db.doc('acl/' + ME.id).onSnapshot(snap => { if (!snap.metadata.fromCache) clearTimeout(t2); MINE = snap.exists ? snap.data() || {} : null; decide(); },
      () => { clearTimeout(t2); MINE = null; decide(); });
  }
  boot();
})();
