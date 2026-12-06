/**
 * خدمة أرصدة «مولّد أدوات التقويم»
 * تُلصق في Apps Script المرتبط بجدول Google (الإضافات ← Apps Script)، ثم تُنشر تطبيقَ ويب.
 *
 * تنشئ الخدمة ورقتين تلقائيًا:
 *  - «الأرصدة»: سطر لكل رمز دخول. عدّل عمود «الرصيد» لشحن الرصيد،
 *    وضع علامة في عمود «إيقاف» لإيقاف الرمز فورًا.
 *  - «السجل»: سطر لكل تنزيل.
 *
 * لا تعدّل شيئًا تحت هذا السطر.
 */
var CKEY = 'f751b2f9a2915343ead591b119d702ce';
var B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
var ROLES = ['مشرف تربوي', 'معلم أول', 'معلم', 'معلم متدرب / زائر'];
var HEAD = ['الرمز', 'الوصف (اختياري)', 'الدور', 'الصفوف', 'الرصيد', 'المستهلك', 'المتبقي', 'إيقاف', 'أول استخدام', 'آخر استخدام'];

function doGet(e) {
  var p = (e && e.parameter) || {};
  var res;
  try { res = handle(p); } catch (err) { res = {ok: false, err: 'server'}; }
  return ContentService.createTextOutput(JSON.stringify(res)).setMimeType(ContentService.MimeType.JSON);
}

function handle(p) {
  var info = verify(p.c);
  if (!info) return {ok: false, err: 'bad'};
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var sh = sheet('الأرصدة', HEAD), now = new Date();
    var data = sh.getDataRange().getValues(), row = -1;
    for (var i = 1; i < data.length; i++) if (String(data[i][0]) === info.code) { row = i + 1; break; }
    if (row < 0) {
      sh.appendRow([info.code, '', ROLES[info.role] || '', info.grades.join('، '), info.credit || '', 0, '', false, now, '']);
      row = sh.getLastRow();
      sh.getRange(row, 7).setFormula('=IF(E' + row + '="","بلا حد",E' + row + '-F' + row + ')');
      sh.getRange(row, 8).insertCheckboxes();
    }
    var r = sh.getRange(row, 1, 1, 10).getValues()[0];
    var credit = r[4] === '' ? 0 : Number(r[4]) || 0, used = Number(r[5]) || 0, stopped = r[7] === true || /^(نعم|موقوف|yes|true)$/i.test(String(r[7]));
    var unl = r[4] === '';
    if (stopped) return {ok: false, stopped: true};
    if (p.a === 'use') {
      var n = Math.max(1, Math.min(20, parseInt(p.n, 10) || 1));
      if (!unl && used >= credit) return {ok: false, unl: false, credit: credit, used: used, left: 0};
      used += unl ? n : Math.min(n, credit - used);
      sh.getRange(row, 6).setValue(used);
      sh.getRange(row, 10).setValue(now);
      sheet('السجل', ['الوقت', 'الرمز', 'الملف', 'المتبقي']).appendRow([now, info.code, String(p.w || '').slice(0, 150), unl ? 'بلا حد' : credit - used]);
    }
    return {ok: true, unl: unl, credit: credit, used: used, left: unl ? null : Math.max(0, credit - used)};
  } finally {
    lock.releaseLock();
  }
}

function sheet(name, head) {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(head);
    sh.getRange(1, 1, 1, head.length).setFontWeight('bold').setBackground('#e8eefc');
    sh.setFrozenRows(1);
    sh.setRightToLeft(true);
  }
  return sh;
}

/* التحقق من رمز الدخول (الإصدار 3: 16 خانة، فيه الرصيد) بالمفتاح نفسه الذي يستخدمه البرنامج */
function verify(s) {
  var c = String(s || '').toUpperCase().replace(/[\s\-_.]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  if (c.length !== 16) return null;
  var bits = [];
  for (var i = 0; i < 16; i++) {
    var v = B32.indexOf(c.charAt(i)); if (v < 0) return null;
    for (var b = 4; b >= 0; b--) bits.push((v >> b) & 1);
  }
  var pay = bits.slice(0, 60), chk = num(bits.slice(60, 80));
  var full = [0, 0, 0, 0].concat(pay), bytes = [3];
  for (var k = 0; k < 8; k++) bytes.push(toSigned(num(full.slice(k * 8, k * 8 + 8))));
  var key = [];
  for (var h = 0; h < CKEY.length; h += 2) key.push(toSigned(parseInt(CKEY.substr(h, 2), 16)));
  var sig = Utilities.computeHmacSignature(Utilities.MacAlgorithm.HMAC_SHA_256, bytes, key);
  var s0 = sig[0] & 255, s1 = sig[1] & 255, s2 = sig[2] & 255;
  if (((s0 << 12) | (s1 << 4) | (s2 >> 4)) !== chk) return null;
  var f = function (from, n) { return num(pay.slice(60 - from - n, 60 - from)); };
  var gm = f(46, 12), grades = [];
  for (var g = 0; g < 12; g++) if (gm & (1 << g)) grades.push(g + 1);
  return {code: c, role: f(58, 2), grades: grades, credit: f(0, 6) * 10};
}
function num(a) { var n = 0; for (var i = 0; i < a.length; i++) n = n * 2 + a[i]; return n; }
function toSigned(b) { return b > 127 ? b - 256 : b; }
