/**
 * Learning Gate website inbox: saves "Request free access" and "Partner with us" messages to this Google Sheet
 * and emails you a copy. Runs in YOUR Google account; nobody else sees the data.
 *
 * Set up (about 5 minutes, once):
 *  1. Create a new Google Sheet (for example "Learning Gate website requests").
 *  2. Extensions → Apps Script. Delete what's there, paste this whole file, Save.
 *  3. Deploy → New deployment → type "Web app". Execute as: Me. Who has access: Anyone. Deploy, allow access.
 *  4. Copy the Web app URL (ends in /exec) into website/config.js as formEndpoint, then publish the website.
 * After changing this script: Deploy → Manage deployments → Edit → Version: New version → Deploy (the URL stays the same).
 */
// Leave empty when the script is opened from the Sheet (Extensions → Apps Script). For a standalone script, paste the Sheet's id.
var SHEET_ID = '';   // the deployed copy has the Sheet's id here
// Shared by learninggate.app and mobilizedecampus.org; 'site' says which website a row came from. New fields go at the end.
var FIELDS = ['sent', 'kind', 'name', 'email', 'organization', 'orgsite', 'type', 'country', 'children', 'devices', 'grades', 'message', 'page', 'site', 'phone', 'based', 'roles'];
var MAX_PER_HOUR = 30;   // simple flood guard

function doPost(e) {
  try {
    var data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (!data.name || !data.email || String(data.email).indexOf('@') < 1) return out_('missing');
    if (data.website) return out_('ok');   // bot trap

    var cache = CacheService.getScriptCache(), n = Number(cache.get('n') || 0);
    if (n >= MAX_PER_HOUR) return out_('busy');
    cache.put('n', String(n + 1), 3600);

    var sheet = (SHEET_ID ? SpreadsheetApp.openById(SHEET_ID) : SpreadsheetApp.getActiveSpreadsheet()).getSheets()[0];
    if (sheet.getLastRow() === 0) sheet.appendRow(FIELDS);
    else if (sheet.getLastColumn() < FIELDS.length) sheet.getRange(1, 1, 1, FIELDS.length).setValues([FIELDS]);
    sheet.appendRow(FIELDS.map(function (k) { return clean_(data[k]); }));

    var lines = FIELDS.filter(function (k) { return data[k]; }).map(function (k) { return k + ': ' + clean_(data[k]); });
    var siteName = /mobilizedecampus/.test(String(data.site)) ? 'Mobilized e-Campus' : 'Learning Gate website';
    MailApp.sendEmail(Session.getEffectiveUser().getEmail(), siteName + ': ' + clean_(data.kind || 'message'),
      lines.join('\n') + '\n\nReply to: ' + clean_(data.email));
    return out_('ok');
  } catch (err) {
    return out_('error');
  }
}

function doGet() { return out_('Learning Gate website inbox is running.'); }

// Text only, short, and never a spreadsheet formula.
function clean_(v) {
  var s = String(v == null ? '' : v).slice(0, 2000);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}
function out_(s) { return ContentService.createTextOutput(String(s)).setMimeType(ContentService.MimeType.TEXT); }
