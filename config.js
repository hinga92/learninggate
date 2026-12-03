// Learning Gate website settings. Fill these in, then publish. Nothing here is secret: this file is public.
window.LG_SITE = {
  // Where the "Request free access" and "Partner with us" forms go.
  // Best: the /exec link of your own Google Apps Script (see forms/RequestsInbox.gs). Requests land in your Google Sheet.
  formEndpoint: 'https://script.google.com/macros/s/AKfycbyWu27lNkfL9XjgvDwXUuGoAzD1kez1_bK7FFDAALVSQ6jHp1uP6yr0pBKqoIWOzqAD/exec',
  // Used only if formEndpoint is empty: the forms open the visitor's email app, addressed to this inbox.
  contactEmail: 'hello@learninggate.app',
  // Your donation page (for example GitHub Sponsors, Ko-fi, Buy Me a Coffee, PayPal or Givebutter). Empty = "coming soon".
  donateUrl: 'https://ko-fi.com/J3A52BNT30',
  // Extra ways to give, shown under the Donate button only when filled in. Anything here is public.
  // Example: [{label: 'Venmo', value: '@your-handle', url: 'https://venmo.com/u/your-handle'}, {label: 'Zelle', value: 'name@example.com'}]
  otherWays: [],
  donateNote: 'Learning Gate is a personal project, not a registered charity, so gifts are not tax-deductible.',

  // Mobilized e-Campus website (the van program). Empty = the section says "opens soon".
  ecampusUrl: 'https://mobilizedecampus.org/',

  testflightUrl: 'https://testflight.apple.com/join/ef1TUVPk',
  webAppUrl: 'https://hinga92.github.io/learninggate-beta/',
  privacyUrl: 'https://hinga92.github.io/learninggate-beta/privacy.html',
  feedbackUrl: 'https://forms.gle/FtekNAuj3vEQEro48'
};
