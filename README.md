# LeadSquared Form Submission Automation

Google Apps Script automation that connects a Google Form/Google Sheet workflow with LeadSquared.

The script:

1. Detects a new Google Form submission.
2. Reads the submitted phone number, score, and reason.
3. Searches a prospect dataset in another Google Sheet.
4. Matches the submitted phone number with either a phone number with or without country code.
5. Retrieves the LeadSquared Prospect ID, booking amount, and referral form information.
6. Creates a LeadSquared activity through the LeadSquared API.
7. Updates the Google Form response row with the processing status.
8. Prevents an already processed row from being submitted again.

## Architecture

```text
Google Form
     |
     v
Form Responses 1
     |
     | onFormSubmit()
     v
Phone Number Matching
     |
     v
Sheet1 / Prospect Data
     |
     +---- Prospect ID
     +---- Booking Amount
     +---- Referral Form
     |
     v
LeadSquared API
     |
     v
Activity Created
     |
     v
Status → Form Responses 1
```

## Files

```text
leadsquared-form-automation/
├── Code.gs
├── README.md
├── .gitignore
└── LICENSE
```

## Google Sheet Structure

### Form Responses 1

The script expects:

| Column | Data |
|---|---|
| B | Form Number / Phone Number |
| C | Form Score |
| D | Form Reason |
| E | Processing Status |

### Sheet1

The script expects:

| Column | Data |
|---|---|
| A | LeadSquared Prospect ID |
| B | Phone Number Without Country Code |
| C | Phone Number With Country Code |
| I | Booking Amount |
| O | Referral Form |

Adjust the column indexes in `Code.gs` if your sheet structure is different.

## LeadSquared Activity

The script creates a LeadSquared activity using:

```text
Activity Event Code: 254
```

The following custom fields are sent:

| LeadSquared Field | Value |
|---|---|
| mx_Custom_1 | Form Number |
| mx_Custom_2 | Form Score |
| mx_Custom_3 | Form Reason |
| mx_Custom_4 | Booking Amount |
| mx_Custom_5 | Referral Form |

## Security

**API credentials are intentionally NOT included in this repository.**

The script reads the credentials from Google Apps Script Script Properties:

```text
LS_ACCESS_KEY
LS_SECRET_KEY
```

### Add credentials in Apps Script

Open:

```text
Google Apps Script
→ Project Settings
→ Script Properties
→ Add Script Property
```

Add:

```text
LS_ACCESS_KEY = YOUR_LEADSQUARED_ACCESS_KEY
LS_SECRET_KEY = YOUR_LEADSQUARED_SECRET_KEY
```

Do not add these credentials directly to `Code.gs`.

Do not commit API credentials to GitHub.

## Setup

### 1. Open Apps Script

Open the Google Sheet that contains your form responses.

Go to:

```text
Extensions → Apps Script
```

Replace the existing script with the contents of `Code.gs`.

### 2. Configure Script Properties

Add:

```text
LS_ACCESS_KEY
LS_SECRET_KEY
```

with your actual LeadSquared API credentials.

### 3. Configure the trigger

Create an installable trigger:

```text
Function:
onFormSubmit

Event source:
From spreadsheet

Event type:
On form submit
```

### 4. Test

Submit a test form response.

The script should:

```text
Form submission
      ↓
Phone number matched
      ↓
Prospect ID found
      ↓
LeadSquared activity created
      ↓
Column E = Success
```

If no prospect is found:

```text
Column E = No Match Found
```

If LeadSquared returns an error:

```text
Column E = API Failed: <HTTP CODE>
```

## Duplicate Protection

Before processing a row, the script checks Column E.

If Column E already contains a value, the row is skipped.

This prevents the same form submission from being processed repeatedly.

## Important Implementation Detail

The script uses:

```javascript
var row = e.range.getRow();
```

when the trigger provides the event object.

This is safer than relying only on:

```javascript
sheetForm.getLastRow();
```

because multiple submissions can occur close together.

## Phone Matching

The script checks both:

```text
Phone number without country code
Phone number with country code
```

against the submitted form number.

Example:

```text
9876543210
919876543210
```

If either value matches the submitted number, the prospect is selected.

## Error Handling

The LeadSquared request uses `muteHttpExceptions: true` so the script can capture the API response and update the spreadsheet status.

Examples:

```text
Success
No Match Found
API Failed: 400
API Failed: 401
Error
```

## Customization

You can modify:

- LeadSquared activity code
- Google Sheet names
- Column mappings
- LeadSquared custom fields
- Phone matching logic
- Status messages
- API endpoint

## Technologies

- Google Apps Script
- JavaScript
- Google Sheets
- Google Forms
- LeadSquared API
- REST API
- Spreadsheet Automation

## Portfolio Description

This project demonstrates an end-to-end operational automation that integrates Google Forms, Google Sheets, and LeadSquared. It automatically identifies the relevant prospect using phone-number matching, enriches the submission with operational data, creates a LeadSquared activity through the API, and records the processing result back in the source sheet.

## License

MIT License
