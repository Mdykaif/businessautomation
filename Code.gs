function onFormSubmit(e) {

  // =========================================
  // CONFIGURATION
  // =========================================

  var host = "https://api-in21.leadsquared.com";
  var activityCode = 254;

  // Credentials are stored securely in Apps Script:
  // Project Settings → Script Properties
  var scriptProperties = PropertiesService.getScriptProperties();
  var accessKey = scriptProperties.getProperty("LS_ACCESS_KEY");
  var secretKey = scriptProperties.getProperty("LS_SECRET_KEY");

  if (!accessKey || !secretKey) {
    throw new Error(
      "LeadSquared API credentials are missing. " +
      "Set LS_ACCESS_KEY and LS_SECRET_KEY in Script Properties."
    );
  }

  // =========================================
  // SHEETS
  // =========================================

  var ss = SpreadsheetApp.getActiveSpreadsheet();

  var sheetForm = ss.getSheetByName("Form Responses 1");
  var sheetProspects = ss.getSheetByName("Sheet1");

  if (!sheetForm || !sheetProspects) {
    throw new Error("Required sheet(s) not found.");
  }

  // Use the submitted event row instead of getLastRow()
  // to safely identify the exact form submission.
  var row = e && e.range ? e.range.getRow() : sheetForm.getLastRow();

  // =========================================
  // CHECK IF ALREADY PROCESSED
  // =========================================

  var existingStatus = String(
    sheetForm.getRange(row, 5).getValue()
  ).trim();

  if (existingStatus !== "") {
    Logger.log("Row already processed. Skipping.");
    return;
  }

  // =========================================
  // FORM VALUES
  // =========================================

  var formNumber = String(
    sheetForm.getRange(row, 2).getValue()
  ).trim();

  var formScore = sheetForm.getRange(row, 3).getValue();
  var formReason = sheetForm.getRange(row, 4).getValue();

  Logger.log("Form Number: " + formNumber);

  // =========================================
  // SEARCH MATCHING PROSPECT
  // =========================================

  var data = sheetProspects.getDataRange().getValues();

  var prospectId = null;
  var bookingPaid = null;
  var referralform = null;

  for (var i = 1; i < data.length; i++) {

    // Column B
    var phoneWithoutCC = String(data[i][1]).trim();

    // Column C
    var phoneWithCC = String(data[i][2]).trim();

    Logger.log(
      "Checking: " + phoneWithoutCC + " | " + phoneWithCC
    );

    if (
      phoneWithoutCC === formNumber ||
      phoneWithCC === formNumber
    ) {

      // Column A = Prospect ID
      prospectId = data[i][0];

      // Column I = Booking Amount
      bookingPaid = data[i][8];

      // Column O = Referral Form
      referralform = data[i][14];

      Logger.log("Matched Prospect ID: " + prospectId);

      break;
    }
  }

  // =========================================
  // DEFAULT STATUS
  // =========================================

  var status = "No Match Found";

  // =========================================
  // SEND ACTIVITY TO LEADSQUARED
  // =========================================

  if (prospectId) {

    var url =
      host +
      "/v2/ProspectActivity.svc/Create" +
      "?accessKey=" + encodeURIComponent(accessKey) +
      "&secretKey=" + encodeURIComponent(secretKey);

    var payload = {

      "RelatedProspectId": prospectId,

      "ActivityEvent": activityCode,

      // Send activity time 5 minutes in the past
      // to avoid future datetime validation issues.
      "ActivityDateTime": Utilities.formatDate(
        new Date(Date.now() - 5 * 60 * 1000),
        "GMT",
        "yyyy-MM-dd HH:mm:ss"
      ),

      "Fields": [

        {
          "SchemaName": "mx_Custom_1",
          "Value": formNumber
        },

        {
          "SchemaName": "mx_Custom_2",
          "Value": formScore
        },

        {
          "SchemaName": "mx_Custom_3",
          "Value": formReason
        },

        {
          "SchemaName": "mx_Custom_4",
          "Value": bookingPaid
        },

        {
          "SchemaName": "mx_Custom_5",
          "Value": referralform
        }

      ]
    };

    Logger.log("Payload: " + JSON.stringify(payload));

    var options = {
      method: "post",
      contentType: "application/json",
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    };

    try {

      var response = UrlFetchApp.fetch(url, options);

      var responseCode = response.getResponseCode();
      var responseText = response.getContentText();

      Logger.log("Response Code: " + responseCode);
      Logger.log("Response Body: " + responseText);

      if (responseCode >= 200 && responseCode < 300) {
        status = "Success";
      } else {
        status = "API Failed: " + responseCode;
      }

    } catch (err) {

      Logger.log("ERROR: " + err);
      status = "Error";
    }
  }

  // =========================================
  // UPDATE STATUS IN COLUMN E
  // =========================================

  sheetForm.getRange(row, 5).setValue(status);
}
