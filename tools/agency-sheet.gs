/**
 * YST agency log: receives the agency question from the screener's results
 * page and adds one row per answer to the "Log" tab of this Google Sheet.
 *
 * Setup (once): Extensions → Apps Script in the Sheet, paste this file,
 * Deploy → New deployment → Web app, Execute as: Me, Who has access: Anyone.
 * Copy the web app URL into ENDPOINT in screener/agency-gate.js.
 *
 * Stored per answer: date (Toronto time) and agency. Nothing else.
 */

var TAB = 'Log';
var TZ = 'America/Toronto';

function doPost(e) {
  var agency = '';
  try {
    agency = String(JSON.parse(e.postData.contents).agency || '');
  } catch (err) {
    return ContentService.createTextOutput('bad request');
  }
  agency = agency.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 100);
  if (!agency) return ContentService.createTextOutput('bad request');
  // Stop a typed "Other" name from being read as a spreadsheet formula.
  if (/^[=+\-@]/.test(agency)) agency = "'" + agency;

  var sheet = getLog_();
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    sheet.appendRow([Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'), agency]);
  } finally {
    lock.releaseLock();
  }
  return ContentService.createTextOutput('ok');
}

function getLog_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(TAB);
  if (!sheet) {
    sheet = ss.insertSheet(TAB);
    sheet.appendRow(['Date', 'Agency']);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

/** Optional: run once from the editor to add a "Counts" tab that tallies uses per agency. */
function setupCounts() {
  getLog_();
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var counts = ss.getSheetByName('Counts') || ss.insertSheet('Counts');
  counts.clear();
  counts.getRange('A1').setFormula(
    "=QUERY(Log!A:B, \"select B, count(A) where B is not null group by B " +
    "order by count(A) desc label B 'Agency', count(A) 'Uses'\", 1)");
}
