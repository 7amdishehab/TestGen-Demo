# TestGen UI Static Data And Backend Alignment Plan

This document reviews the frontend pages that still contain static UI data or UI concepts that are not fully aligned with the current backend API.

The goal is not to redesign the app. The goal is to keep the current visual layout mostly the same, but adjust labels, data models, empty states, and small UI behavior so the backend can return realistic data that fits the current project logic.

Reviewed pages:

- Dashboard
- Test Suites
- Export & Connect
- User Profile

Current backend domain:

- User signs in.
- User owns projects.
- Each project has requirements.
- Each requirement can generate test cases.
- Test cases belong to requirements.

Any UI data should ideally fit this chain:

```text
User -> Projects -> Requirements -> Generated Test Cases
```

## 1. Dashboard Page

Current route:

```text
/dashboard
```

Current UI purpose:

Dashboard shows analytics cards, charts, and recent generations.

### Static Data Currently In The UI

The dashboard currently contains hardcoded values:

```text
Total Test Cases: 12,450
Automation Saved: 850 Hrs
AI Confidence Score: 98.5%
Test Coverage: 85%
Test Case Types:
  Positive: 45%
  Negative: 30%
  Boundary: 25%
Test Cases per Feature:
  Auth, Search, Profile, Cart, API
Recent Generations:
  Authentication, Payment Gateway, User Profile
Dates:
  Feb 24, 2026
  Oct 24, 2023
  Oct 23, 2023
```

### What Is Not Fully Logical Yet

Some metrics are reasonable, but the backend needs a clear way to calculate them.

`Total Test Cases` is logical. It can be counted from all generated test cases owned by the current user.

`Automation Saved` is not directly available in the current backend. The backend does not know how many manual hours were saved unless we define a formula.

`AI Confidence Score` is not currently returned by the generate endpoint. The backend must either return confidence per generation/test case, or the UI should remove/rename this metric.

`Test Coverage` is vague. Coverage of what? It needs a defined formula. A practical formula for this project is:

```text
coverage = requirements_with_test_cases / total_requirements * 100
```

`Test Cases per Feature` uses feature names like Auth/Search/Profile/Cart/API. The backend currently has no `feature` or `module` field. It only has projects, requirements, and test cases.

`Recent Generations` uses module names that are not guaranteed to exist in backend data.

### Minimal UI Adjustments Recommended

Keep the dashboard layout exactly as it is, but adjust the meaning of the cards.

Recommended card mapping:

```text
Total Test Cases -> count of all saved test cases for current user
Automation Saved -> estimated hours saved using a backend formula
AI Confidence Score -> average AI confidence only if backend returns confidence
Test Coverage -> percentage of requirements that have at least one test case
Test Case Types -> distribution of positive/negative/boundary test cases
Test Cases per Feature -> test cases per project or per requirement category
Recent Generations -> latest generation jobs/events
```

If backend cannot support `AI Confidence Score`, change the label to:

```text
Generation Success Rate
```

This is easier to calculate:

```text
successful_generation_jobs / total_generation_jobs * 100
```

If backend cannot support `Automation Saved`, define a simple formula:

```text
estimatedHoursSaved = totalTestCases * 0.15
```

Example: if one manual test case takes around 9 minutes, then each generated test case saves 0.15 hours.

### Backend Data Needed

Endpoint:

```http
GET /testcasegenerator/analytics/api/dashboard-summary
Authorization: Bearer <token>
```

Suggested response:

```json
{
  "dateRange": {
    "from": "2026-05-02",
    "to": "2026-06-01",
    "label": "Last 30 Days"
  },
  "totalTestCases": 12450,
  "testCasesDeltaPercent": 12,
  "estimatedHoursSaved": 850,
  "generationSuccessRate": 98.5,
  "requirementsCoveragePercent": 85,
  "testCaseTypeDistribution": {
    "positive": 45,
    "negative": 30,
    "boundary": 25
  },
  "testCasesPerProject": [
    {
      "label": "Auth API",
      "count": 240
    },
    {
      "label": "Checkout",
      "count": 330
    }
  ]
}
```

Endpoint:

```http
GET /testcasegenerator/analytics/api/recent-generations?limit=10
Authorization: Bearer <token>
```

Suggested response:

```json
[
  {
    "id": 1,
    "status": "generated",
    "projectId": 10,
    "projectName": "Ecommerce API",
    "requirementId": 21,
    "requirementTitle": "User login",
    "dominantType": "boundary",
    "coveragePercent": 92,
    "testCasesCount": 12,
    "createdAt": "2026-06-01T10:00:00Z"
  }
]
```

### UI Changes To Make Later

Keep the same table, but rename columns slightly:

```text
Module -> Requirement / Project
Coverage -> Requirement Coverage
Date -> Generated At
```

The visual table remains the same. Only the meaning becomes backend-friendly.

## 2. Test Suites Page

Current route:

```text
/upload-requirements
```

Sidebar label:

```text
Test Suites
```

Current UI purpose:

The page currently works as a project requirement workspace:

- Shows selected project name and description.
- Lets user create/edit/delete requirements.
- Lets user generate test cases for a selected requirement.
- Shows saved/generated test cases.
- Shows upload tiles for PDF, Word, Excel.

### Static Or Not Fully Connected UI

The following parts are not fully supported by backend yet:

```text
Upload PDF
Upload Word
Upload Excel
AI Model: TestGen-v4 (Latest)
Import Guidelines link
Test Suites label
Clear test cases button
```

### What Is Not Fully Logical Yet

The label `Test Suites` is slightly misleading with the current backend.

The backend does not have a `Suite` entity. It has:

```text
Project -> Requirement -> Test Cases
```

So the current page is not really a test suite page. It is a requirement/test case workspace.

Also, the route can be opened without a project id:

```text
/upload-requirements
```

But the page cannot do useful backend work without:

```text
?projectId=...
```

The upload buttons open a file picker, but there is no backend endpoint to upload and parse requirement files.

The `AI Model: TestGen-v4 (Latest)` text is static. The backend does not return model metadata.

The generate endpoint returns test cases, but the API contract must clearly say whether generated test cases are automatically saved or just returned as drafts.

### Minimal UI Adjustments Recommended

Option A, recommended with current backend:

Keep route and layout, but rename the sidebar label from:

```text
Test Suites
```

to:

```text
Requirements
```

or:

```text
Requirements & Test Cases
```

This matches the current backend better.

Option B, if the product really needs `Test Suites`:

Add a backend `TestSuite` entity later. Do not use the term `Test Suite` until backend supports it.

Recommended small UI change if no project is selected:

Instead of only showing validation text, show a clear empty state:

```text
Select a project first
Open the Projects page and choose a project to manage its requirements.
Button: Go to Projects
```

Recommended small UI change for upload tiles:

Until backend supports file import, keep the tiles but disable them or show:

```text
Coming soon
```

If backend will support upload soon, keep them enabled but wire them to an import endpoint.

Recommended small UI change for AI model:

Replace:

```text
AI Model: TestGen-v4 (Latest)
```

with:

```text
Generation Mode: Standard
```

This is less dependent on a real model name.

Or make it backend-driven:

```text
AI Model: {modelName}
```

### Backend Data Needed

Existing endpoints already used:

```http
GET /testcasegenerator/projects/api/fetch/{projectId}
GET /testcasegenerator/requirements/api/fetch-all?projectId={projectId}
POST /testcasegenerator/requirements/api/create
PUT /testcasegenerator/requirements/api/update/{requirementId}
DELETE /testcasegenerator/requirements/api/delete/{requirementId}
POST /testcasegenerator/requirements/api/{requirementId}/generate-testcases
GET /testcasegenerator/requirements/api/{requirementId}/testcases
DELETE /testcasegenerator/requirements/api/{requirementId}/testcases
```

Needed for upload:

```http
POST /testcasegenerator/requirements/api/import
Authorization: Bearer <token>
Content-Type: multipart/form-data
```

Form data:

```text
projectId: number
file: PDF | DOCX | XLSX
```

Suggested response:

```json
{
  "createdRequirements": [
    {
      "id": 101,
      "title": "User login",
      "userStory": "As a user, I want to log in using email and password...",
      "projectId": 1,
      "createdAt": "2026-06-01T10:00:00Z",
      "lastModifiedAt": null
    }
  ]
}
```

Needed for generation metadata:

```http
GET /testcasegenerator/generation/api/settings
Authorization: Bearer <token>
```

Suggested response:

```json
{
  "mode": "standard",
  "modelName": "TestGen-v4",
  "rateLimitRemaining": 52
}
```

### UI Changes To Make Later

Recommended table/card fields for generated test cases:

```text
Title
Type
Steps
Expected Result
Status: draft/saved/approved
Created At
Actions: Edit/Delete
```

This requires single test case update/delete endpoints later.

## 3. Export & Connect Page

Current route:

```text
/export
```

Current UI purpose:

The page shows:

- Export to Excel
- Export to PDF
- Recent Activity
- Documentation button
- Download icon button

### Static Data Currently In The UI

Hardcoded recent activity:

```text
Excel / Full Suite
Requested By: Alex Designer
Date: Oct 24, 2023, 10:42 AM
Status: Completed

PDF / Executive Summary
Requested By: Sarah Lead
Date: Oct 23, 2023, 04:15 PM
Status: Completed
```

Hardcoded export cards:

```text
Export to Excel
Export to PDF
Generate XLSX
Generate PDF
```

### What Is Not Fully Logical Yet

The page title is still:

```text
Export & Integrations
```

But integrations were removed because the backend does not support Jira/Azure/etc.

The sidebar label is:

```text
Export & Connect
```

But there is no connect/integration functionality anymore.

`Requested By` uses random names that are not tied to the logged-in user.

`Full Suite` is not currently a backend entity. The backend has projects and requirements, not suites.

The export buttons do not ask what project or requirement to export.

The top download icon button is ambiguous. It is not clear what it downloads.

### Minimal UI Adjustments Recommended

Rename page title from:

```text
Export & Integrations
```

to:

```text
Export Center
```

Rename sidebar label from:

```text
Export & Connect
```

to:

```text
Exports
```

Keep the two export cards visually the same, but add a small project selector above them:

```text
Project: [Select project]
Scope: [Entire Project | Selected Requirement]
```

This makes the export action meaningful to the backend.

Change card copy:

Current:

```text
Download full test case repository...
```

Recommended:

```text
Download saved test cases for the selected project.
```

Current:

```text
Executive summary report
```

Recommended:

```text
Generate a project report with requirement counts, generated test cases, and type distribution.
```

Change Recent Activity columns:

```text
Format / Context -> Format / Scope
Requested By -> Created By
Date -> Created At
Action -> Download
```

Change `Full Suite` to:

```text
Project: Ecommerce API
```

or:

```text
Requirement: User login
```

Remove or hide the top download icon unless it has a clear action like:

```text
Download Latest Export
```

### Backend Data Needed

List projects for dropdown:

```http
GET /testcasegenerator/projects/api/fetch-all
```

Create export:

```http
POST /testcasegenerator/exports/api/create
Authorization: Bearer <token>
Content-Type: application/json
```

Request:

```json
{
  "projectId": 1,
  "requirementId": null,
  "format": "xlsx",
  "scope": "project"
}
```

Response:

```json
{
  "id": 501,
  "format": "xlsx",
  "scope": "project",
  "projectId": 1,
  "projectName": "Ecommerce API",
  "requirementId": null,
  "status": "completed",
  "downloadUrl": "/testcasegenerator/exports/api/501/download",
  "createdBy": "7amdishehab@gmail.com",
  "createdAt": "2026-06-01T10:00:00Z"
}
```

Export history:

```http
GET /testcasegenerator/exports/api/history
Authorization: Bearer <token>
```

Download:

```http
GET /testcasegenerator/exports/api/{exportId}/download
Authorization: Bearer <token>
```

Clear history:

```http
DELETE /testcasegenerator/exports/api/history
Authorization: Bearer <token>
```

Retry:

```http
POST /testcasegenerator/exports/api/{exportId}/retry
Authorization: Bearer <token>
```

### UI Changes To Make Later

Keep the cards and table, but add:

```text
Loading state
Empty state: No exports yet
Disabled export buttons until project is selected
Toast on export success/failure
```

## 4. User Profile Page

Current route:

```text
/user-profile
```

Current UI purpose:

The page shows user profile, recent activity, test specializations, AI generation settings, and this month stats.

### Static Data Currently In The UI

Hardcoded user:

```text
Name: Ayman Nasr
Role: QA Engineer
Email: ayman.nasr@example.com
Joined March 2024
Bio text
Avatar initials: AN
```

Hardcoded stats:

```text
1,247 Test Cases Generated
89 Test Suites
94% Success Rate
143 Tests Created
27 Bugs Found
48 Hours Saved
96% AI Accuracy
```

Hardcoded recent activities:

```text
Generated API test suite
Created UI automation tests
Generated security test cases
Created performance tests
```

Hardcoded specializations:

```text
API Testing
UI Automation
Performance Testing
Security Testing
Regression Testing
Integration Testing
```

Hardcoded settings:

```text
Preferred AI Model: GPT-4
Test Coverage Level: Comprehensive
Auto-generation: Enabled
```

### What Is Not Fully Logical Yet

The current backend sign-in response gives:

```json
{
  "email": "string",
  "role": "CUSTOMER",
  "token": "string",
  "userId": 1
}
```

It does not return:

```text
Full name
Bio
Avatar
Joined date
Plan
Specializations
Profile stats
Recent activity
Generation settings
```

`Test Suites` stat is not logical unless backend has a `Suite` entity. The current backend does not.

`Bugs Found` is not supported by current backend. Generated test cases do not contain execution results or bugs.

`AI Accuracy` is not supported unless backend tracks accepted/rejected test cases or confidence scores.

`Preferred AI Model: GPT-4` may be misleading because the backend may not use GPT-4 or may not expose model choice.

### Minimal UI Adjustments Recommended

Keep the profile layout, but map fields to realistic backend data.

Recommended profile fields:

```text
Name -> username from backend
Role -> role from backend
Joined At -> createdAt from user account
Bio -> optional profile field
Avatar -> optional avatarUrl or initials
```

Recommended top stats:

Replace:

```text
Test Suites
```

with:

```text
Projects
```

Replace:

```text
Success Rate
```

with:

```text
Generation Success Rate
```

Recommended this month stats:

Replace:

```text
Bugs Found
```

with:

```text
Requirements Added
```

Replace:

```text
AI Accuracy
```

with:

```text
Generation Success
```

Recommended activities:

Use backend events from real actions:

```text
Created project
Added requirement
Generated test cases
Exported test cases
Deleted requirement
```

Recommended specializations:

Either remove this card or make it editable profile tags. It is not necessary for the current backend.

Recommended AI settings:

If backend does not support model selection, change this section to read-only generation preferences:

```text
Generation Mode: Standard
Default Coverage: Comprehensive
Auto-save Generated Cases: Enabled
```

This is easier to support than exposing real model names.

### Backend Data Needed

Current user profile:

```http
GET /testcasegenerator/users/api/me
Authorization: Bearer <token>
```

Response:

```json
{
  "id": 1,
  "username": "7amdishehab",
  "email": "7amdishehab@gmail.com",
  "role": "CUSTOMER",
  "avatarUrl": null,
  "bio": "",
  "createdAt": "2026-06-01T10:00:00Z",
  "plan": "Free"
}
```

Profile stats:

```http
GET /testcasegenerator/users/api/me/stats
Authorization: Bearer <token>
```

Response:

```json
{
  "totalProjects": 8,
  "totalRequirements": 42,
  "totalTestCases": 1247,
  "generationSuccessRate": 94,
  "thisMonth": {
    "testCasesCreated": 143,
    "requirementsAdded": 27,
    "estimatedHoursSaved": 48,
    "generationSuccessRate": 96
  }
}
```

User activity:

```http
GET /testcasegenerator/users/api/me/activity?limit=10
Authorization: Bearer <token>
```

Response:

```json
[
  {
    "id": 1,
    "type": "generated_test_cases",
    "label": "Generated test cases",
    "detail": "User login requirement",
    "projectName": "Ecommerce API",
    "createdAt": "2026-06-01T10:00:00Z"
  }
]
```

Generation settings:

```http
GET /testcasegenerator/users/api/me/generation-settings
Authorization: Bearer <token>
```

Response:

```json
{
  "generationMode": "standard",
  "defaultCoverageLevel": "comprehensive",
  "autoSaveGeneratedCases": true
}
```

Update generation settings:

```http
PUT /testcasegenerator/users/api/me/generation-settings
Authorization: Bearer <token>
Content-Type: application/json
```

Request:

```json
{
  "generationMode": "standard",
  "defaultCoverageLevel": "comprehensive",
  "autoSaveGeneratedCases": true
}
```

## 5. Projects Page

Current route:

```text
/projects
```

Current UI purpose:

This page is the correct place for:

- Fetch all projects
- Search projects
- Create project
- Update project
- Delete project
- Open project requirements

### Alignment Status

This page is already aligned with the current backend better than the other pages.

Existing backend supports:

```http
POST /testcasegenerator/projects/api/create
GET /testcasegenerator/projects/api/fetch-all
GET /testcasegenerator/projects/api/search?keyword={keyword}
PUT /testcasegenerator/projects/api/update/{projectId}
DELETE /testcasegenerator/projects/api/delete/{projectId}
```

### Small UI Improvements Recommended

When opening requirements, the page currently routes to:

```text
/upload-requirements?projectId={id}
```

If we rename the Test Suites page to Requirements, keep the route if needed, but update labels:

```text
Open requirements
```

is correct.

The project card could show:

```text
Requirements count
Test cases count
Last modified date
```

But this requires backend to include counts in project list.

Recommended optional project list response:

```json
[
  {
    "id": 1,
    "name": "Ecommerce API",
    "description": "Checkout and authentication flows",
    "createdAt": "2026-06-01T10:00:00Z",
    "lastModifiedAt": "2026-06-01T12:00:00Z",
    "requirementsCount": 12,
    "testCasesCount": 84
  }
]
```

## 6. Global UI Data Rules

These rules should be followed when converting static UI to backend data.

### Rule 1: Avoid Data That Backend Cannot Know

Do not show:

```text
Bugs Found
AI Accuracy
GPT-4
Test Suites
Automation Saved
```

unless backend has a clear source or formula for them.

If keeping them, define formulas:

```text
Automation Saved = totalTestCases * estimatedMinutesPerTestCase / 60
AI Accuracy = acceptedGeneratedTestCases / reviewedGeneratedTestCases * 100
Generation Success Rate = successfulGenerationJobs / totalGenerationJobs * 100
```

### Rule 2: Use Project And Requirement Terms

The backend is centered around:

```text
Projects
Requirements
Test Cases
Generation
Exports
User
```

UI labels should use these words unless a new backend entity is created.

### Rule 3: Every Button Should Have A Backend Meaning

Buttons that need backend support:

```text
Upload PDF
Upload Word
Upload Excel
Generate XLSX
Generate PDF
Download Again
Retry
Clear History
Export Report
Notifications bell
View All
Documentation
```

If an endpoint does not exist yet:

- Hide the button.
- Disable it with a clear tooltip.
- Or keep it but mark it as coming soon.

Do not leave active-looking buttons that do nothing.

### Rule 4: Dates Should Come From Backend

Remove hardcoded dates like:

```text
Feb 24, 2026
Oct 24, 2023
Oct 23, 2023
```

Use backend fields:

```text
createdAt
lastModifiedAt
generatedAt
exportedAt
```

### Rule 5: Replace Fake People With Current User

Remove names like:

```text
Alex Designer
Sarah Lead
Ayman Nasr
```

Unless they come from backend data.

Use:

```text
currentUser.username
currentUser.email
export.createdBy
activity.actorName
```

## 7. Recommended UI Changes Summary

### Dashboard

Keep the visual design.

Change only data mapping:

```text
AI Confidence Score -> Generation Success Rate, unless backend returns confidence
Test Coverage -> Requirements Coverage
Test Cases per Feature -> Test Cases per Project or per Requirement Category
Recent Generations Module -> Requirement / Project
```

### Test Suites

Recommended label change:

```text
Test Suites -> Requirements
```

or:

```text
Test Suites -> Requirements & Test Cases
```

Keep the page layout.

Add an empty state when no project is selected.

Disable upload tiles until import API exists, or wire them to import API.

### Export & Connect

Recommended label change:

```text
Export & Connect -> Exports
```

Recommended title change:

```text
Export & Integrations -> Export Center
```

Add project/scope selector before export cards.

Recent Activity should show real export jobs.

### User Profile

Replace static profile with `GET /users/api/me`.

Replace:

```text
Test Suites -> Projects
Bugs Found -> Requirements Added
AI Accuracy -> Generation Success
GPT-4 -> Generation Mode
```

Use real user activity events.

## 8. Suggested Backend Endpoint List After UI Cleanup

Dashboard:

```http
GET /testcasegenerator/analytics/api/dashboard-summary
GET /testcasegenerator/analytics/api/recent-generations
```

Requirements/Test Cases:

```http
POST /testcasegenerator/requirements/api/import
GET /testcasegenerator/generation/api/settings
PUT /testcasegenerator/testcases/api/update/{testCaseId}
DELETE /testcasegenerator/testcases/api/delete/{testCaseId}
PATCH /testcasegenerator/testcases/api/{testCaseId}/status
```

Exports:

```http
POST /testcasegenerator/exports/api/create
GET /testcasegenerator/exports/api/history
GET /testcasegenerator/exports/api/{exportId}/download
POST /testcasegenerator/exports/api/{exportId}/retry
DELETE /testcasegenerator/exports/api/history
```

User Profile:

```http
GET /testcasegenerator/users/api/me
PUT /testcasegenerator/users/api/me
GET /testcasegenerator/users/api/me/stats
GET /testcasegenerator/users/api/me/activity
GET /testcasegenerator/users/api/me/generation-settings
PUT /testcasegenerator/users/api/me/generation-settings
```

Projects:

```http
GET /testcasegenerator/projects/api/fetch-all
```

Recommended enhancement:

```text
Include requirementsCount and testCasesCount in project responses.
```

## 9. Implementation Priority

### Priority 1

Make the UI terminology consistent with backend:

```text
Test Suites -> Requirements or Requirements & Test Cases
Export & Connect -> Exports
AI Confidence Score -> Generation Success Rate
Bugs Found -> Requirements Added
Test Suites stat -> Projects
```

### Priority 2

Add project/scope selector to export page.

Add no-project-selected empty state to requirements page.

Disable upload tiles until import endpoint exists.

### Priority 3

Wire dashboard analytics to backend summary.

Wire user profile to backend profile/stats/activity.

Wire export history to backend export jobs.

### Priority 4

Add editable generation settings and test case review workflow after backend supports them.
