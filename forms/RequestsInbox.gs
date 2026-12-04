/**
 * Learning Gate website inbox: saves "Request free access", "Partner with us", e-Campus volunteer sign-ups and
 * e-Campus "Request a visit" forms to this Google Sheet
 * and emails you a copy. It also sends the visitor a short thank-you email with "get the app" buttons.
 * Runs in YOUR Google account; nobody else sees the data.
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
var FIELDS = ['sent', 'kind', 'name', 'email', 'organization', 'orgsite', 'type', 'country', 'children', 'devices', 'grades', 'message', 'page', 'site', 'phone', 'based', 'roles',
              'role', 'county', 'town', 'services', 'date', 'when', 'power', 'internet'];   // last 8: e-Campus visit requests
var MAX_PER_HOUR = 30;   // simple flood guard

// "Get the app" buttons in the emails. Paste the store links once the app is live in each store:
// the official "Download on the App Store" / "Get it on Google Play" badges then appear automatically.
// Until then the emails show plain beta buttons (Apple and Google allow their badges only for real store listings).
var APP_STORE_URL = '';     // e.g. https://apps.apple.com/app/learning-gate/id0000000000
var PLAY_STORE_URL = '';    // e.g. https://play.google.com/store/apps/details?id=com.learninggate.family
var IOS_BETA_URL = 'https://testflight.apple.com/join/ef1TUVPk';
var ANDROID_BETA_URL = 'https://learninggate.app/#free';
var BADGE_BASE = 'https://learninggate.app/img/badges/';   // app-store.png, google-play.png (official artwork)
var SEND_THANK_YOU = true;  // false = only you get an email
var SITES = {
  lg: {name: 'Learning Gate', url: 'https://learninggate.app/', replyTo: 'hello@learninggate.app'},
  ec: {name: 'Mobilized e-Campus', url: 'https://mobilizedecampus.org/', replyTo: 'hello@mobilizedecampus.org'}
};

function doPost(e) {
  try {
    var data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var hasEmail = EMAIL_RE.test(String(data.email || '').trim());
    // Visit requests may come from a school with only a phone or WhatsApp number; everything else needs an email.
    var isVisit = /visit/i.test(String(data.kind || ''));
    var hasPhone = String(data.phone || '').replace(/\D/g, '').length >= 9;
    if (!data.name || !(hasEmail || (isVisit && hasPhone))) return out_('missing');
    if (data.website) return out_('ok');   // bot trap

    var cache = CacheService.getScriptCache(), n = Number(cache.get('n') || 0);
    if (n >= MAX_PER_HOUR) return out_('busy');
    cache.put('n', String(n + 1), 3600);

    var sheet = (SHEET_ID ? SpreadsheetApp.openById(SHEET_ID) : SpreadsheetApp.getActiveSpreadsheet()).getSheets()[0];
    if (sheet.getLastRow() === 0) sheet.appendRow(FIELDS);
    else if (sheet.getLastColumn() < FIELDS.length) sheet.getRange(1, 1, 1, FIELDS.length).setValues([FIELDS]);
    sheet.appendRow(FIELDS.map(function (k) { return clean_(data[k]); }));

    var lines = FIELDS.filter(function (k) { return data[k]; }).map(function (k) { return k + ': ' + clean_(data[k]); });
    var isEc = /mobilizedecampus/.test(String(data.site)), site = isEc ? SITES.ec : SITES.lg;
    var siteName = isEc ? 'Mobilized e-Campus' : 'Learning Gate website';
    var text = lines.join('\n') + '\n\nReply to: ' + (hasEmail ? clean_(data.email) : 'phone/WhatsApp ' + clean_(data.phone));
    var subject = siteName + ': ' + clean_(data.kind || 'message') + (isVisit && data.organization ? ' from ' + clean_(data.organization).slice(0, 80) : '');
    var notice = {
      to: Session.getEffectiveUser().getEmail(),
      subject: subject,
      body: text,
      htmlBody: '<pre style="font:14px/1.5 Arial,sans-serif;white-space:pre-wrap;margin:0 0 8px">' + esc_(text) + '</pre>' + appBlock_()
    };
    if (hasEmail) notice.replyTo = String(data.email).trim().slice(0, 200);
    MailApp.sendEmail(notice);

    if (SEND_THANK_YOU && hasEmail) {
      try { sendThankYou_(data, site, isEc); } catch (mailErr) { /* the request is saved even if this email fails */ }
    }
    return out_('ok');
  } catch (err) {
    return out_('error');
  }
}

function doGet() { return out_('Learning Gate website inbox is running.'); }

// The visitor's thank-you email.
function sendThankYou_(data, site, isEc) {
  var first = String(data.name).trim().split(/\s+/)[0].slice(0, 40);
  var kind = String(data.kind || '');
  var isVisit = /visit/i.test(kind);
  var said = isVisit
    ? 'Thank you for inviting the Mobilized e-Campus van to ' + String(data.organization || 'your school').slice(0, 120) +
      '. We have your request and will contact you within about a week to talk about your learners, dates and what is possible.'
    : isEc
    ? 'Thank you for offering to help Mobilized e-Campus bring learning tablets to children in Nakuru County, Kenya. We have your details and will be in touch soon.'
    : /partner/i.test(kind)
      ? 'Thank you for your interest in partnering with Learning Gate. We have your message and will reply soon.'
      : 'Thank you for asking for Learning Gate. We have your request and will reply soon with everything you need to get started.';
  var rows = isVisit ? visitSummary_(data) : [];
  var plain = 'Hi ' + first + ',\n\n' + said +
    (rows.length ? '\n\nYour request:\n' + rows.map(function (r) { return r[0] + ': ' + r[1]; }).join('\n') +
      '\n\nWe are getting the first van ready for our pilot in Nakuru County, so we cannot promise every date yet. Reply to this email if anything changes.' : '') +
    '\n\nGet the Learning Gate app:\n' + appLinksText_() +
    '\n\nWith thanks,\n' + site.name + '\n' + site.url;
  var html =
    '<div style="background:#f4f6f8;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#1f2933">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px">' +
    '<tr><td style="padding:28px 28px 8px;font-size:16px;line-height:1.6">' +
    '<p style="margin:0 0 14px">Hi ' + esc_(first) + ',</p>' +
    '<p style="margin:0 0 14px">' + esc_(said) + '</p>' + (rows.length ? summaryHtml_(rows) +
      '<p style="margin:0 0 14px;font-size:14px;color:#52606d">We are getting the first van ready for our pilot in Nakuru County, so we cannot promise every date yet. Reply to this email if anything changes.</p>' : '') +
    '</td></tr>' +
    '<tr><td style="padding:0 28px">' + appBlock_() + '</td></tr>' +
    '<tr><td style="padding:8px 28px 28px;font-size:14px;line-height:1.6;color:#52606d">' +
    'With thanks,<br>' + esc_(site.name) + '<br><a href="' + site.url + '" style="color:#2f855a">' + site.url.replace(/^https:\/\/|\/$/g, '') + '</a></td></tr>' +
    '</table></div>';
  MailApp.sendEmail({
    to: String(data.email).trim(),
    subject: isVisit ? 'We have your visit request: Mobilized e-Campus' : isEc ? 'Thank you for signing up to help Mobilized e-Campus' : 'Thank you for contacting Learning Gate',
    body: plain, htmlBody: html, name: site.name, replyTo: site.replyTo
  });
}

// The visit request, read back to the school in the confirmation email.
function visitSummary_(d) {
  var place = [d.town, d.county].filter(function (x) { return x; }).join(', ');
  var when = [d.date, d.when].filter(function (x) { return x; }).join('; ');
  return [
    ['Organisation', [d.organization, d.type ? '(' + d.type + ')' : ''].join(' ').trim()],
    ['Where', place], ['Learners', d.children], ['Grades or ages', d.grades],
    ['You asked for', d.services], ['Preferred dates', when],
    ['Electricity', d.power], ['Internet', d.internet], ['Phone or WhatsApp', d.phone]
  ].filter(function (r) { return r[1]; }).map(function (r) { return [r[0], String(r[1]).slice(0, 300)]; });
}
function summaryHtml_(rows) {
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6f8;border-radius:8px;margin:0 0 14px;font-size:14px;line-height:1.5">' +
    rows.map(function (r) {
      return '<tr><td style="padding:6px 12px;color:#52606d;width:38%;vertical-align:top">' + esc_(r[0]) +
        '</td><td style="padding:6px 12px;color:#1f2933;vertical-align:top">' + esc_(r[1]) + '</td></tr>';
    }).join('') + '</table>';
}

// "Get the app" block: official store badges once store links are set, beta buttons until then.
function appBlock_() {
  var ios = APP_STORE_URL
    ? badge_(APP_STORE_URL, BADGE_BASE + 'app-store.png', 'Download on the App Store', 144)
    : button_(IOS_BETA_URL, 'iPad &amp; iPhone beta (TestFlight)');
  var android = PLAY_STORE_URL
    ? badge_(PLAY_STORE_URL, BADGE_BASE + 'google-play.png', 'Get it on Google Play', 162)
    : button_(ANDROID_BETA_URL, 'Ask for the Android app');
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #d9dee3;border-bottom:1px solid #d9dee3;margin:8px 0 16px">' +
    '<tr><td align="center" style="padding:24px 8px;font-family:Arial,Helvetica,sans-serif">' +
    '<div style="font-size:20px;font-weight:bold;color:#1f2933;margin:0 0 8px">Learning Gate at your fingertips!</div>' +
    '<div style="font-size:15px;line-height:1.5;color:#52606d;margin:0 0 18px">Fun, free K&ndash;5 learning for children on tablets and phones.</div>' +
    '<div style="margin:0 0 10px">' + ios + '</div><div>' + android + '</div>' +
    '</td></tr></table>';
}
function badge_(href, src, alt, width) {
  return '<a href="' + href + '" target="_blank" style="display:inline-block;text-decoration:none">' +
    '<img src="' + src + '" alt="' + alt + '" width="' + width + '" height="48" style="display:block;border:0;height:48px;width:' + width + 'px"></a>';
}
function button_(href, label) {
  return '<a href="' + href + '" target="_blank" style="display:inline-block;background:#111111;color:#ffffff;text-decoration:none;' +
    'font:bold 15px Arial,Helvetica,sans-serif;padding:13px 22px;border-radius:10px;min-width:220px;text-align:center">' + label + '</a>';
}
function appLinksText_() {
  return 'iPad and iPhone: ' + (APP_STORE_URL || IOS_BETA_URL) + '\nAndroid: ' + (PLAY_STORE_URL || ANDROID_BETA_URL);
}
var EMAIL_RE = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;
function esc_(v) {
  return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Text only, short, and never a spreadsheet formula.
function clean_(v) {
  var s = String(v == null ? '' : v).slice(0, 2000);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}
function out_(s) { return ContentService.createTextOutput(String(s)).setMimeType(ContentService.MimeType.TEXT); }
