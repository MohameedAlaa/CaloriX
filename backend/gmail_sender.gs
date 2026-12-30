// Sends CaloriX's emails from your own Gmail. Setup steps are in DEPLOY.md.
function doPost(event) {
  const mail = JSON.parse(event.postData.contents);
  MailApp.sendEmail({
    to: mail.to,
    subject: mail.subject,
    body: mail.text,
    htmlBody: mail.html,
    name: mail.name,
  });
  return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(
    ContentService.MimeType.JSON
  );
}
