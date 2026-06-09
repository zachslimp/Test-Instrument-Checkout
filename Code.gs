// ============================================================
// LCHS Band Instrument Checkout — Google Apps Script Backend
// Paste this entire file into Google Apps Script (script.google.com)
// then click Deploy > New deployment > Web App
// ============================================================

// ── CONFIGURATION ── update these values ──────────────────
const SHEET_ID        = "YOUR_GOOGLE_SHEET_ID_HERE";     // From your Sheet URL
const DIRECTOR_EMAIL  = "youremail@school.edu";           // Gets CC'd on every checkout
const SCHOOL_NAME     = "LCHS";
const DIRECTOR_NAME   = "Mr./Ms. [Your Name]";
const RENTAL_FEE      = "$15";                            // Shown in parent email
// ──────────────────────────────────────────────────────────

function doPost(e) {
  const data = JSON.parse(e.postData.contents);

  if (data.action === "checkout") {
    return handleCheckout(data);
  } else if (data.action === "return") {
    return handleReturn(data);
  }

  return ContentService.createTextOutput(JSON.stringify({ status: "error", message: "Unknown action" }))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  // Allows the sheet CSV to be fetched by the front-end
  return ContentService.createTextOutput("LCHS Band Checkout API is running.")
    .setMimeType(ContentService.MimeType.TEXT);
}

// ── CHECKOUT ────────────────────────────────────────────────
function handleCheckout(data) {
  const ss    = SpreadsheetApp.openById(SHEET_ID);
  const sheet = ss.getSheetByName("Instrument Inventory");

  // Find the instrument row and update it
  const rows = sheet.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    const rowInstrument = rows[i][0];
    const rowCase       = String(rows[i][1]).trim();
    if (rowInstrument === data.instrument && rowCase === String(data.caseNumber).trim()) {
      sheet.getRange(i + 1, 8).setValue("Rented");                              // Status
      sheet.getRange(i + 1, 9).setValue(`${data.firstName} ${data.lastName}`);  // Checked Out To
      sheet.getRange(i + 1, 10).setValue(data.parentEmail);                     // Parent Email
      sheet.getRange(i + 1, 11).setValue(getCurrentSemester());                 // Semester
      break;
    }
  }

  // Log to checkout history sheet
  const history = ss.getSheetByName("Checkout History") || ss.insertSheet("Checkout History");
  if (history.getLastRow() === 0) {
    history.appendRow(["Timestamp","Instrument","Case #","Brand","Serial","Student Name","Grade","Student Email","Parent Email","Action"]);
  }
  history.appendRow([
    new Date(),
    data.instrument,
    data.caseNumber,
    data.brand || "",
    data.serial || "",
    `${data.firstName} ${data.lastName}`,
    data.grade,
    data.studentEmail,
    data.parentEmail,
    "Checkout"
  ]);

  // Send parent email
  sendParentEmail(data);

  return ContentService.createTextOutput(JSON.stringify({ status: "ok" }))
    .setMimeType(ContentService.MimeType.JSON);
}

// ── RETURN ──────────────────────────────────────────────────
function handleReturn(data) {
  const ss    = SpreadsheetApp.openById(SHEET_ID);
  const sheet = ss.getSheetByName("Instrument Inventory");

  const rows = sheet.getDataRange().getValues();
  for (let i = 1; i < rows.length; i++) {
    if (rows[i][0] === data.instrument && String(rows[i][1]).trim() === String(data.caseNumber).trim()) {
      const newStatus = (data.condition === "Needs repair" || data.condition === "Damaged") ? "In Repair" : "Available";
      sheet.getRange(i + 1, 8).setValue(newStatus);   // Status
      sheet.getRange(i + 1, 9).setValue("");           // Clear checked out to
      sheet.getRange(i + 1, 10).setValue("");          // Clear parent email
      sheet.getRange(i + 1, 11).setValue("");          // Clear semester
      if (data.notes) {
        sheet.getRange(i + 1, 7).setValue(data.notes); // Update condition notes
      }
      break;
    }
  }

  // Log return
  const history = ss.getSheetByName("Checkout History");
  if (history) {
    history.appendRow([new Date(), data.instrument, data.caseNumber, "", "", "", "", "", "", `Return — ${data.condition}`]);
  }

  // Notify director of return
  MailApp.sendEmail({
    to: DIRECTOR_EMAIL,
    subject: `[Band] Instrument Returned: ${data.instrument} #${data.caseNumber}`,
    body: `An instrument has been returned:\n\n${data.instrument} — Case #${data.caseNumber}\nCondition: ${data.condition}\n${data.notes ? "Notes: " + data.notes : ""}\n\nReturned at: ${new Date().toLocaleString()}`
  });

  return ContentService.createTextOutput(JSON.stringify({ status: "ok" }))
    .setMimeType(ContentService.MimeType.JSON);
}

// ── PARENT EMAIL ─────────────────────────────────────────────
function sendParentEmail(data) {
  const studentName = `${data.firstName} ${data.lastName}`;
  const instrumentLabel = `${data.instrument} (Case #${data.caseNumber})`;

  const subject = `${SCHOOL_NAME} Band: Instrument Rental Confirmation for ${studentName}`;

  const body = `
Dear Parent/Guardian,

This email confirms that ${studentName} (${data.grade}) has checked out a school-owned instrument from the ${SCHOOL_NAME} Band program.

INSTRUMENT DETAILS
──────────────────
Instrument:  ${data.instrument}
Case Number: ${data.caseNumber}
Brand:       ${data.brand || "On file"}
Serial #:    ${data.serial || "On file"}
Semester:    ${getCurrentSemester()}

RENTAL AGREEMENT
──────────────────
By accepting this instrument, the student and family agree to:
• Return the instrument at the end of the semester in the same condition
• Report any damage or issues to the director promptly
• A rental fee of ${RENTAL_FEE} per semester applies — your director will follow up with payment details

If you have any questions or concerns, please contact:
${DIRECTOR_NAME}
${DIRECTOR_EMAIL}

Thank you for supporting the ${SCHOOL_NAME} Band program!

${DIRECTOR_NAME}
${SCHOOL_NAME} Band Director
  `.trim();

  // Email parent
  MailApp.sendEmail({
    to: data.parentEmail,
    cc: DIRECTOR_EMAIL,
    subject: subject,
    body: body
  });
}

// ── HELPERS ──────────────────────────────────────────────────
function getCurrentSemester() {
  const now   = new Date();
  const month = now.getMonth() + 1;
  const year  = now.getFullYear();
  return month >= 8 ? `Fall ${year}` : `Spring ${year}`;
}
