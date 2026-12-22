# PaySplit — Web App

PaySplit is a fintech app that automatically routes a user's incoming salary into purpose-based Wallets and transfers to other people, using rules the user defines. It runs those rules each pay cycle, after salary is confirmed and available.

This repository contains the **frontend web app**, built against the hosted PaySplit API.

- API base (default): `https://paysplit-be-dev-14573850302.europe-west1.run.app/api/v1`
- API docs: `https://paysplit-be-dev-14573850302.europe-west1.run.app/docs`
- Figma design: `https://www.figma.com/design/lvhOGOmnrBQYJDRNdbIP9D/PaySplit?node-id=1-8`

---

## 1. Executive Summary

PaySplit helps salaried users automatically distribute confirmed salary payments into purpose-based Wallets and external Beneficiaries using rules they configure. Each eligible user receives a dedicated salary collection account. When salary is confirmed and available, PaySplit executes the user's active split rules in priority order, then leaves any unallocated remainder in the salary account. Users can track Wallet balances and optional savings targets, manage Beneficiaries and split rules, and review transaction history and receipts. PaySplit launches in Nigeria, with required identity verification and financial controls enforced before restricted transactions are permitted.

## 2. Problem Statement

People often receive their salary into a single account and then manually distribute it across savings, bills, rent, family support and other commitments. This repeated effort can make saving inconsistent, cause users to miss obligations, and leave them with limited visibility into how much of their salary has been allocated or remains available. Users also need a reliable way to understand whether their instructions were executed, what happened when funds were insufficient, and whether a transfer is pending, failed or complete. PaySplit addresses these problems by letting users configure salary allocation rules in advance and providing clear records of the resulting financial movements.

## 3. Product Opportunity

PaySplit combines salary allocation, destination management and payment automation in one product. Each eligible user receives a dedicated virtual collection account intended to receive salary. When a salary payment is confirmed and available, PaySplit evaluates the user's active split rules and distributes funds according to their configured priorities.

Users can create internal Wallets for financial goals and save external Beneficiaries for payments. A Wallet may optionally have a target amount, allowing the user to track progress toward that target. Each Wallet or Beneficiary can have no more than one split rule; users who want to allocate funds to multiple destinations create separate rules for those destinations.

Users can review salary received, allocations, Wallet balances, Beneficiary transfers and the amount remaining in their salary account. PaySplit must make the outcome of each salary split understandable and traceable.

## 4. Product Goals and Success Metrics

### 4.1 Product Goals

- Make registration and required identity verification straightforward.
- Provide each eligible user with a dedicated virtual salary collection account.
- Allow users to organise salary allocations into purpose-based Wallets, with optional target amounts.
- Allow users to save and manage external Beneficiaries.
- Enable users to create understandable fixed-amount and percentage split rules.
- Execute eligible salary splits automatically and support a manual Run Now action without allocating the same funds twice.
- Allow users to reconfigure a destination's existing split rule from its detail view.
- Allow users to move eligible funds from a Wallet back to their salary account, subject to provider support.
- Give users a clear overview of salary received, allocations, remaining salary and Wallet balances.
- Maintain a reliable, searchable history of financial transactions.
- Provide downloadable transaction receipts and account statements.
- Prevent unauthorised transfers, duplicate execution, inaccurate balances and misleading transaction statuses.
- Give authorized administrators visibility into users, salary transactions, destinations, split rules and split execution outcomes, and allow them to initiate test salary pay-ins.

### 4.2 Success Metrics

Proposed launch metrics. Numerical targets should be agreed after baseline data and operating constraints are understood.

| Metric | What it measures |
| --- | --- |
| Signup completion rate | Percentage of users who successfully create an account |
| Email verification rate | Percentage of registered users who verify their email |
| KYC completion rate | Percentage of users who complete the required verification process |
| Virtual account provisioning rate | Percentage of eligible users successfully assigned a salary account |
| Wallet creation rate | Percentage of users who create at least one Wallet |
| Beneficiary setup rate | Percentage of users who successfully add a Beneficiary |
| Split-rule activation rate | Percentage of users who create and activate at least one rule |
| Successful split execution rate | Percentage of eligible split executions completed successfully |
| Duplicate execution rate | Number of duplicate split executions or transfers; target is zero |
| Transaction reconciliation rate | Percentage of financial transactions reconciled against authoritative records |
| Transfer failure rate | Percentage of attempted external transfers that fail |
| Receipt and statement availability | Percentage of eligible transactions for which receipts and statements are available |
| Active user retention | Percentage of users who continue using PaySplit over a defined period |
| Support contact rate | Frequency of support contacts related to onboarding, salary payments, rules and transfers |

## 5. Target Users and Core Use Cases

### 5.1 Salaried Employees
A user receives a monthly salary into their dedicated PaySplit collection account and wants portions allocated to savings, bills, rent and family support.

### 5.2 Users with Multiple Financial Goals
A user wants to create separate Wallets for savings, emergencies, rent, education or other personal goals and automatically allocate salary to them. They may optionally set a target amount for a Wallet and track progress toward it.

### 5.3 Family Supporters
A user regularly sends money to parents, siblings or other people and wants to save their details as Beneficiaries and automate supported transfers.

### 5.4 Users Managing Monthly Commitments
A user wants to configure salary allocations in advance, track the next expected salary date and review the outcome of each monthly split.

## 6. Scope and Product Boundaries

### 6.1 Included in v1

- Account registration and email verification.
- Dashboard access after successful email verification.
- Country and phone-number setup.
- Nigeria identity verification using either BVN or NIN.
- International identity-verification fields configured for supported jurisdictions.
- Liveness verification where required.
- Restricted access to financial actions until required verification is approved.
- Dedicated virtual salary collection account for each eligible user.
- Salary account details and account balance display.
- Expected monthly salary date setup and management.
- Wallet creation, categories, optional target amount, details and balance views.
- Beneficiary creation, categories, details and management.
- Split-rule creation using fixed amounts or percentages.
- One split rule per Wallet or Beneficiary.
- Split-rule priority, activation, editing, pausing and deletion.
- Reconfiguration of a destination's existing rule from its detail view.
- Monthly automatic salary split.
- Manual Run Now action.
- Insufficient-funds and remainder handling.
- Supported movement of money from a Wallet back to the salary account.
- Dashboard and financial summaries.
- Transaction history and transaction detail views.
- Downloadable transaction receipts.
- Downloadable CSV and PDF statements.
- Settings, account management and notification preferences.
- Admin authentication, password reset and profile settings.
- Admin visibility into users, verification status, salary transactions, Wallets, Beneficiaries, split rules and execution outcomes.
- Admin-initiated salary pay-ins to verified users' salary accounts for testing.
- Financial controls, reconciliation, error handling and auditability.
- Transactional email notifications.

### 6.2 Excluded from v1

- Linking existing personal bank accounts as an alternative salary funding method.
- Receiving and automatically splitting other incoming payment types as a separate product use case.
- Manual funding of Wallets from external bank accounts.
- Direct external withdrawals from Wallets, unless separately approved.
- Sender-specific and minimum-incoming-amount split conditions.
- Weekly, fortnightly or arbitrary split schedules.
- Automatic movement of the remaining salary into a Wallet or Beneficiary.
- Investment, lending and credit products.
- Unsupported payment rails or unapproved cross-border transfers.
- Any financial capability not supported by the approved operating model and provider arrangements.

## 7. End-to-End User Journey

1. Create an account: the user enters first name, last name, email address, password and confirm password.
2. Verify email: PaySplit sends an email verification link or code. The user must successfully verify their email before proceeding.
3. Access dashboard or continue onboarding: after email verification, the user can access the dashboard or continue with profile setup and identity verification. The dashboard clearly prompts the user to complete remaining onboarding steps.
4. Set up profile: the user selects their country and enters their phone number.
5. Complete identity verification: if the selected country is Nigeria, the user chooses either BVN or NIN and completes the applicable verification process. Users in other supported countries follow the configured regional process.
6. Complete liveness: the user completes the liveness check where required.
7. Unlock financial functionality: once mandatory verification and eligibility requirements are approved, the user can access the full financial functionality available in their market.
8. Obtain salary account: PaySplit provisions a dedicated virtual collection account through its banking or payment partner, subject to eligibility and provider requirements.
9. Set expected salary date: the user enters the expected day of the month their salary normally arrives.
10. Create destinations: the user creates Wallets and saves Beneficiaries. When creating a Wallet, the user may optionally enter a target amount. After entering destination details, the user can either save the destination or save it and proceed directly to create its split rule.
11. Create split rules: the user creates a separate fixed-amount or percentage rule for each destination and assigns each rule a priority. A destination can have only one rule.
12. Receive salary: the user's employer pays salary into their dedicated PaySplit collection account.
13. Execute split: once the salary payment is confirmed and available, PaySplit automatically executes the active rules according to their priority.
14. Review and manage money: the user views allocations, Wallet balances and target progress where configured, Beneficiary transfers and salary remaining in the collection account. Where supported, the user can move money from a Wallet back to the salary account.
15. Review records: the user accesses transaction details, receipts and statements.
16. Manage preferences: the user manages their profile, security and notification preferences.

## 8. Functional Requirements

### 8.1 Registration, Email Verification and Onboarding

**FR-01 — Register an account and verify email** (Must have)
- Registration form: first name (required), last name (required), email (required, validated), password (required, requirements displayed and enforced), confirm password (required, must match). Duplicate registration handled safely.
- After successful registration, PaySplit sends an email verification link or code.
- Email verification uses a valid, unexpired link or code; invalid/expired attempts do not verify. User can request another message subject to rate limits. User cannot proceed to profile setup until email is verified.

**FR-02 — Access the dashboard and continue onboarding** (Must have)
- After email verification, user can access the dashboard or continue to profile setup.
- Dashboard indicates when profile setup or identity verification is incomplete.
- User can resume onboarding without restarting completed steps.
- User can access permitted dashboard and configuration features while verification is incomplete.
- Restricted financial actions remain blocked until required verification and eligibility checks are approved.
- Interface clearly explains which actions are unavailable and what the user must do to unlock them.

**FR-03 — Set up profile and country** (Must have)
- Profile setup form: Country and Phone number, both required.
- Phone numbers validated according to the selected country's format.
- Country and phone number saved against the user's profile.

**FR-04 — Complete regional identity verification and liveness** (Must have)
- Nigeria: two options BVN and NIN; user selects one; required field for selected option; submitted to approved provider; verification code entry where required; invalid/expired codes do not advance; successful identity verification advances to liveness where required.
- International: displays identity fields configured for that jurisdiction (legal name, date of birth, residential address, identity document details, document capture, verification code or additional challenge). Only applicable and supported fields displayed. Required fields clearly identified and validated. User informed if further information or manual review is required.
- Liveness: common stage where required; clear instructions; camera permissions requested; retry when permitted; pending review displayed as pending, not approved; not marked successful until required provider result received. Overall KYC status becomes Approved only after all mandatory checks pass.
- Completion: user can return to incomplete verification without repeating completed steps; system maintains correct status and eligibility restrictions.

**FR-05 — Display and maintain verification status** (Must have)
- Statuses: Not started, In progress, Pending review, Action required, Approved, Rejected, Re-verification required where applicable.
- Displayed status reflects authoritative provider result.
- Clear next step when action is required.
- Provider-specific statuses mapped consistently.
- Status change updates eligibility for applicable financial actions.
- Sensitive identity information masked and protected.

### 8.2 Financial Eligibility and Restrictions

**FR-06 — Enforce verification and financial eligibility** (Must have)
- After email verification but before KYC approval: user may log in and access dashboard, view profile/settings, view verification status and continue onboarding, view product explanations/onboarding guidance, create or edit Wallet configurations, add or edit Beneficiary details, create or edit draft split rules. These are configuration/viewing permissions; they do not authorise financial execution.
- Restricted before KYC approval (unless explicitly permitted): activate or execute financial split rules, receive funds through a virtual account where approved verification required, initiate external Beneficiary transfers, move money from a Wallet to the salary account, other restricted financial actions.
- Every restricted action checked by backend; cannot bypass via direct API request; interface explains restriction and required next step; saved configurations do not execute while eligibility missing; once conditions satisfied, permitted actions become available; KYC approval alone does not bypass available-balance, transaction-limit or payment-authorisation controls.

### 8.3 Dedicated Salary Collection Account and Expected Salary Date

**FR-07 — Provision a dedicated salary collection account** (Must have)
- Each eligible user assigned a dedicated virtual collection account through PaySplit's approved banking/payment partner.
- Account intended to receive the user's salary.
- Provisioning initiated after required eligibility and verification conditions satisfied.
- Users not required to manually open an external bank account.
- On success: account name, account number and bank name displayed.
- Users can copy and share salary account details.
- Account associated with correct user and financial records.
- Incoming salary payments recorded against correct user.
- Funds not treated as available for splitting until required provider and ledger confirmations received.
- Duplicate payment notifications do not create duplicate incoming transactions or split executions.
- If provisioning fails or pending, user sees correct status and next step.
- Users can access salary account details after setup.

**FR-08 — Set and manage expected salary date** (Must have)
- User can set expected salary date using a day of the month, 1 to 31.
- Date represents expected monthly salary payment date.
- User can edit from relevant account or salary settings.
- Dashboard displays next expected salary date.
- Split section displays next expected split date based on expected salary date.
- If selected day does not exist in a month, uses last calendar day of that month.
- Expected date is an estimate, not confirmation that salary received.
- PaySplit must not execute an automatic split solely because expected date arrived.
- Automatic execution only begins after qualifying salary payment confirmed and funds available.
- If salary has not arrived by expected date, interface shows salary still awaited rather than displaying successful/completed split.
- User can update expected salary date if employer changes payroll schedule.

### 8.4 Wallets and Beneficiaries

**FR-09 — Create and manage Wallets** (Must have)
- Wallet creation form: Wallet name (required), Wallet category (required), Target amount (optional), Description (optional).
- Supported categories: Savings, Emergency, Rent, Bills, Education, Travel, Investment, Other.
- Target amount must be valid positive amount in supported currency if entered.
- Newly created Wallet starts with zero balance.
- Successfully created Wallet appears in Wallet list and available as split-rule destination.
- After entering details, user can choose: Save Wallet (create and return; can create rule later) or Save Wallet and Create Split Rule (create and proceed to split-rule flow with that Wallet preselected).
- A Wallet can have no more than one split rule; if rule exists, user directed to reconfigure rather than create another.
- Users can edit supported Wallet details including target amount.
- A Wallet with non-zero balance or pending transactions cannot be silently deleted.
- Wallets linked to correct user.

**FR-10 — View Wallet details and activity** (Must have)
- Wallet detail displays: name and category; target amount and progress where target set; available balance; total amount allocated; total amount moved back to salary account; pending or unavailable amounts where applicable; linked split rule if exists; recent Wallet activity and access to full transaction history.
- When target set, progress calculated using current balance vs target. Target informational: does not lock funds, prevent transfers or change split execution. User can edit or remove target. If no target, target progress not displayed.
- User can access supported Wallet settings. Balances and activity agree with authoritative financial records.

**FR-11 — Move money from a Wallet back to the salary account** (Should have, subject to provider support)
- User can initiate move from eligible Wallet to own dedicated salary account.
- Action labelled clearly, e.g. Move to Salary Account.
- User enters amount to move.
- Confirmation screen shows source Wallet, destination salary account, amount and applicable fees.
- System validates Wallet's available balance, pending transactions, user eligibility and provider permissions.
- Amount exceeding available Wallet balance rejected.
- Transaction recorded as internal movement from Wallet to salary account, not external Beneficiary transfer.
- Wallet balance and salary account balance updated according to authoritative transaction state.
- Pending, failed and successful movements displayed accurately.
- Duplicate requests cannot move same funds more than once.
- If provider does not support this movement, capability must not be presented as available until approved alternative established.

**FR-12 — Add and manage Beneficiaries** (Must have)
- Beneficiary creation form: Beneficiary name (required), Beneficiary category (required), Bank name (required), Account number (required), Account name (populated via account lookup where supported), Payment narration/reference (optional).
- Supported categories: Family, Personal, Rent, Utilities, Education, Bills, Other.
- User selects supported bank and enters account number. PaySplit validates account details through approved provider where account lookup supported. Where lookup returns account name, displayed for confirmation before saving. Invalid/unsupported details prevent creation with actionable message.
- After entering details, user can choose: Save Beneficiary (create and return; can create rule later) or Save Beneficiary and Create Split Rule (create and proceed to split-rule flow with that Beneficiary preselected).
- A Beneficiary can have no more than one split rule; if exists, directed to reconfigure rather than create another.
- Creating a Beneficiary does not initiate a transfer. Saved Beneficiary appears in list and available as split-rule destination.
- Sensitive account details protected and masked where appropriate. Users can edit supported details. Critical changes to bank/account details revalidated where required. Removing a Beneficiary does not delete historical transactions.

**FR-13 — View Beneficiary details** (Must have)
- Detail view displays: category, bank name, account number masked by default, account name where available, payment narration/reference where provided, date added, linked split rule if exists.
- User can edit or remove Beneficiary where permitted. If no rule exists, user can create one from detail view. If rule exists, user can view and reconfigure from detail view.
- Page shows recent transfers and access to full transfer history. Each transfer can be opened to view transaction details and receipt.
- Beneficiaries do not display an internal PaySplit Wallet balance. Separate verification-status section not required in Beneficiary detail view.

### 8.5 Split Rules and Execution

**FR-14 — Create a split rule** (Must have)
- Rule-creation form: Rule name (required), Destination type (Wallet or Beneficiary), Destination (required selection from user's saved destinations), Allocation method (Fixed amount or Percentage), Allocation value (required), Priority (required).
- Each rule has exactly one destination and one allocation method. Each Wallet/Beneficiary can have no more than one split rule. System prevents creating a second rule for a destination that already has one.
- If user starts rule creation from a Wallet or Beneficiary detail view, that destination preselected.
- Form validates required fields and invalid allocation values. User can review complete rule before activation. Rule saved against correct user. A rule cannot execute until required financial eligibility and payment conditions satisfied.

**FR-15 — Configure allocation and priority** (Must have)
- User can choose Fixed amount or Percentage.
- Fixed amount rules specify an amount. Percentage rules specify a percentage of the original confirmed salary payment.
- Percentage calculations use the original eligible salary amount before any split rules executed.
- Percentage calculation base does not reduce after a higher-priority rule executes.
- Priority determines execution order: Priority 1 highest, Priority 10 lowest. Rules execute in ascending priority order. If two rules same priority, earlier-created executes first.
- User can change a rule's priority. Rule list displays current priority order.
- Priority cannot override KYC, payment authorisation, available-funds or transaction-limit restrictions.
- System prevents total successful allocations from exceeding funds available for distribution.

**FR-16 — Review and activate a split rule** (Must have)
- Review displays rule name, destination, category where applicable, allocation method, allocation value and priority.
- User must explicitly confirm activation.
- Missing fields and invalid allocation values prevent activation.
- If required KYC or payment authorisation incomplete, system blocks financial execution and explains why.
- Saving a draft does not initiate a financial transaction.
- User can edit or cancel before activation.

**FR-17 — View and manage split rules** (Must have)
- Rules list displays: rule name, destination, allocation method and value, priority, status.
- User can view All, Active, Paused and Draft rules where applicable.
- User can open a rule to inspect complete configuration and execution history.
- User can edit, pause, resume or delete a rule where permitted.
- User can reconfigure a destination's existing rule from that destination's detail view.
- Pausing a rule prevents future executions after pause takes effect.
- Deleting a rule does not delete historical execution records or transactions.
- A rule that cannot execute due to verification, funds or provider issues is not misleadingly displayed as fully operational.

**FR-18 — Execute automatic and manual splits** (Must have)
- Automatic execution: a confirmed and available salary payment triggers automatic split process for applicable pay cycle; only active rules considered; rules evaluated in priority order; same salary payment/pay cycle cannot trigger duplicate split execution; system checks available funds, eligibility, limits and payment permissions before execution; system records each rule execution and resulting transaction; pending or failed allocations not counted as successful; provider timeouts reconciled before potentially duplicate retries.
- Manual Run Now: user can initiate a split using Run Now; evaluates active rules against eligible salary funds currently available and not previously allocated; system must not allocate same funds more than once; user shown review of rules and expected allocations before confirming; system validates available funds and other applicable restrictions; manual execution recorded separately from automatic; manual execution must not cause same salary payment to be split again; user receives clear result showing successful, pending, failed and skipped allocations.

**FR-19 — Handle insufficient funds and remaining salary** (Must have)
- PaySplit evaluates rules in priority order.
- Each rule checked against funds remaining after previous successful allocations.
- Fixed-amount rule executed only if full requested amount available.
- If full amount unavailable, rule skipped rather than partially fulfilled.
- Skipped rule recorded as "Skipped — Insufficient Funds", with requested and available amounts.
- System continues evaluating subsequent rules against remaining available funds.
- Percentage-based rules calculate requested amount from original confirmed salary payment, but must still pass available-funds check when their turn arrives.
- Overall split marked: Successful when all applicable allocations succeed; Partially Completed when at least one allocation succeeds but another skipped or fails; Failed when no allocation succeeds and execution cannot complete; Pending when relevant transactions awaiting confirmation.
- Any salary remaining after execution stays in dedicated salary collection account.
- Remaining amount not automatically moved to a Wallet or Beneficiary.
- Rounding follows consistent rule and never causes allocations to exceed available funds.

**FR-20 — View split execution history and details** (Must have)
- Split History displays each execution with: execution date, salary amount received or used, total allocated to Wallets, total transferred to Beneficiaries, remaining salary, overall execution status.
- User can open an execution to view full breakdown.
- Breakdown shows each rule, destination, requested amount, actual amount, priority and status. Skipped rules show reason. Pending and failed transfers show latest available status.
- User can access related transaction details and receipts.
- Historical split records remain available even if a rule or destination later edited or deleted.

### 8.6 Dashboard and Transaction History

**FR-21 — View the dashboard** (Must have)
- Dashboard provides summary of: dedicated salary account details and current balance; salary received over a clearly labelled period; total amount successfully allocated; total Wallet balance; salary remaining in collection account; next expected salary date and split date; recent split activity; Wallets and available balances; recent transactions and statuses; verification or setup prompts when action required.
- Salary account details can be copied or shared.
- Expected salary date clearly labelled as expected, not confirmed.
- Dashboard distinguishes salary received from internal Wallet allocations and external Beneficiary transfers. Internal allocations not counted as new incoming money.
- Dashboard values agree with authoritative financial records.
- Pending and failed transactions not represented as successful balance increases.
- Users without salary account or required setup receive appropriate prompt.
- Relevant Run Now action available when user has eligible, unallocated salary funds.

**FR-22 — View transaction history** (Must have)
- Central transaction history includes: salary received, automatic Wallet allocations, Beneficiary transfers, Wallet-to-salary-account movements, applicable fees, refunds and reversals, failed, pending and retrying transactions.
- Each transaction displays: transaction reference, description, transaction type, category or destination, source, destination, date and time, amount, status.
- Users can filter by transaction type, status, Wallet or Beneficiary, date range; search available descriptions and transaction references; open a transaction to inspect full details; access receipts for supported completed transactions; download account statements in CSV or PDF.
- Failed and reversed transactions remain visible for traceability. Duplicate provider events must not create duplicate transaction records.

**FR-23 — View transaction details and receipts** (Must have)
- Transaction detail displays: transaction reference, transaction type, amount, current status, date and time, source account or Wallet, destination account/Wallet/Beneficiary where applicable, related split rule or execution where applicable, payment provider reference where available, applicable fees.
- Failed transactions display reason or next step where supported. Uncertain provider response not presented as definitive failure.
- Receipt available for successful transactions where supported. Receipt contains relevant transaction reference, amount, date, source, destination, status.
- Users can download or share available receipts. Receipts reflect authoritative transaction record.
- Users can download account statements in CSV or PDF for selected period. Statement totals reconcile with underlying transaction records.

### 8.7 Settings and Notifications

**FR-24 — Manage notification preferences** (Must have)
- Settings includes Notification Preferences section.
- Supported channels may include email, push notifications and SMS depending on launch capabilities.
- Transactional email notifications supported: welcome and email verification; verification result; salary received; receipt for each successful disbursement; failed-transfer alert; monthly split summary.
- Users can manage optional notification preferences where supported.
- Mandatory security, legal, compliance and service notices distinguished from optional notifications.
- Duplicate notifications for same event avoided.
- Sensitive identity and account information not unnecessarily exposed in notifications.
- Notification preferences do not change execution or status of financial transactions.

**FR-25 — Manage profile, salary account and settings** (Must have)
- Users can view and update supported profile information, view verification status and required next steps, view and copy dedicated salary account details, set or change expected salary date.
- Sensitive changes require appropriate confirmation or authentication.
- Interface explains impact of consequential account changes.
- Account closure follows applicable policy and preserves required financial records.

### 8.8 Security, Ledger and Reliability

**FR-26 — Protect user data and enforce access controls** (Must have)
- Users can access only resources they are authorised to view or change.
- Backend access controls apply to Wallets, Beneficiaries, split rules, salary accounts and transactions.
- Sensitive identity and payment details masked where appropriate.
- Secrets and provider credentials not exposed in client applications or ordinary logs.
- Sensitive operations auditable. Unauthorised access attempts rejected.

**FR-27 — Maintain an accurate double-entry ledger** (Must have)
- Every financial movement represented in ledger.
- Ledger uses double-entry accounting model.
- Every transaction has unique reference.
- Salary receipts, internal Wallet allocations, Wallet-to-salary-account movements and external Beneficiary transfers distinguishable.
- Ledger entries balance according to accounting model.
- Pending, successful, failed and reversed transactions represented accurately.
- Reversals and refunds create appropriate corresponding ledger entries rather than silently overwriting historical records.
- Wallet balances and salary account balances derived from authoritative ledger records.
- Transaction history, dashboard balances and split execution records remain consistent.
- Financial records retained according to applicable policies.

**FR-28 — Prevent duplicate execution and handle transfer failures safely** (Must have)
- Each salary payment has unique reference.
- Same salary payment cannot trigger duplicate automatic split executions.
- Same pay-cycle execution cannot be processed twice.
- Each external transfer has unique idempotency reference.
- Retrying a transfer must not create a second payment to same Beneficiary for same instruction.
- Pending or uncertain provider responses reconciled before retrying.
- Failed transfers handled without leaving incorrect permanent balance deductions.
- System records retry attempts and outcomes.
- Provider delays and outages do not result in misleading transaction statuses.
- Every execution and transfer traceable to originating salary payment and split rule.

### 8.9 Admin

**FR-29 — Authenticate and manage admin access** (Must have)
- Admin dashboard separate from customer-facing dashboard, accessible only to authorized administrators.
- Administrators can sign in using admin credentials.
- Administrators can initiate forgot-password flow and securely reset password.
- System protects admin access using appropriate authentication, session and access-control measures.
- Admin access and sensitive administrative actions logged.
- Customer accounts cannot access admin functionality.

**FR-30 — View platform users and user details** (Must have)
- Admin dashboard displays: total registered users; number of verified users; number of unverified users; total salary paid through PaySplit based on confirmed salary receipts.
- Administrator can search for and open a registered user. User list clearly distinguishes verification status.
- Only users who are verified and have successfully provisioned salary account eligible for admin-initiated salary pay-in. Users not eligible not selectable; reason clear.
- User detail view displays user's profile and verification status, salary account details, salary transactions, Wallets, Beneficiaries, split rules and split execution history, subject to administrator's permissions.

**FR-31 — View salary transactions and destination configuration** (Must have)
- Administrator can view all salary transactions across platform.
- Administrator can filter or search salary transactions by user, date and status where supported.
- Administrator can open a salary transaction to inspect details and provider reference where available.
- For selected user, administrator can view all their Wallets and Beneficiaries.
- Administrator can view each destination's category and relevant details, with sensitive account data appropriately masked.
- Administrator can view each destination's linked split rule, including allocation method, value, priority and status.
- Administrator can see whether each rule was executed for a salary payment and inspect result, including successful, pending, failed or skipped status and applicable reason.
- Historical transactions and execution records remain available if user later edits or removes a destination or rule.

**FR-32 — Initiate and review salary pay-ins** (Must have)
- Administrator can select only a verified user with successfully provisioned salary account.
- Before initiating pay-in, administrator can review selected user's salary account and active split rules, including destination, allocation method, value and priority.
- Administrator can enter salary amount and initiate pay-in to selected user's salary account through payment provider.
- Pay-in must exercise provider event flow used to confirm incoming salary payment.
- Once pay-in confirmed, PaySplit processes user's active split rules using same split logic as customer flow.
- Dashboard displays amount submitted and confirmed, each rule's requested and allocated amount, destination, allocation status, skipped-rule reason where applicable, remaining salary, overall split status.
- Administrator can open a run to inspect its details and outcome.
- Each run recorded with selected user, amount, administrator, timestamp, provider reference and result.
- Dashboard must not imply pay-in or split succeeded until relevant provider and PaySplit processing results confirmed.
- Administrative test activity isolated according to configured provider environment and must not be represented as live customer salary receipt unless it is one.

**FR-33 — Manage admin profile and settings** (Must have)
- Admin settings area allows: view and edit first name; view and edit last name; view and edit phone number; change or reset password through approved password-management flow.
- Sensitive changes require appropriate confirmation or authentication.
- Changes to admin account settings recorded in audit log.

## 9. Core Business Rules

### 9.1 Salary Account and Expected Salary Date

Each eligible user receives a dedicated virtual collection account intended for salary payments. The salary collection account is the primary funding source for PaySplit v1. Users provide account details to their employer or payroll department. The expected salary date is a user-provided estimate of when monthly salary normally arrives. It helps PaySplit display the next expected salary and split date; it does not trigger a financial transaction. Automatic splitting begins only after a salary payment is confirmed and funds are available for distribution. Salary received, allocated funds and remaining salary must be displayed separately.

### 9.2 Split Rules, Priority and Fund Availability

- Rule configuration: each rule has one destination, one allocation method (Fixed amount or Percentage), an allocation value and a priority.
- One rule per destination: each Wallet or Beneficiary can have no more than one split rule. To allocate salary to multiple destinations, users create a separate rule for each destination. Users reconfigure an existing destination's rule rather than creating another one for the same destination.
- Rule priority: Priority 1 is highest. Rules execute in ascending priority order. Where priorities equal, earlier-created rule executes first.
- Percentage calculation: percentage-based rules calculate allocations from the original confirmed salary amount before any rules are executed.
- Available funds: each rule evaluated against funds remaining after previous successful allocations. Total allocations must never exceed available funds.
- Insufficient funds: if remaining funds cannot cover a rule's full requested allocation, that rule is skipped rather than partially executed. System records requested and available amounts and continues evaluating subsequent rules.
- Execution status: a split is Partially Completed when some allocations succeed and others skipped or fail. A split is Successful when all applicable allocations succeed.
- Remainder: any salary remaining after split execution stays in the dedicated salary collection account. It is not automatically allocated elsewhere.
- Rounding: amount calculations must use a consistent rounding method and must never cause allocations to exceed available funds.
- Pending transfers: an external transfer with pending or uncertain outcome must be reconciled before retrying or making potentially committed funds available for another allocation.
- Duplicate prevention: a salary payment or pay cycle must not trigger duplicate executions.

### 9.3 Wallets, Beneficiaries and Money Movement

- Wallets are internal PaySplit destinations. Beneficiaries are external recipients.
- Wallets receive money through automatic salary allocations in v1.
- Manual external funding of Wallets is not included in v1.
- A Wallet may optionally have a target amount.
- When a target is set, progress based on Wallet's current balance compared with target.
- A Wallet target is informational and does not lock funds or change split execution.
- Each Wallet and Beneficiary can have no more than one split rule.
- Users can save a Wallet or Beneficiary without creating a split rule, or save it and proceed directly to rule creation.
- Users may move eligible Wallet funds back to their own salary account only where approved provider and operating model support this movement.
- Moving funds from a Wallet to the salary account recorded as internal movement, not external Beneficiary transfer.
- Beneficiary transfers are external payments and must be reconciled against provider results.
- Removing a Wallet or Beneficiary must not delete its financial history or silently redirect existing rules.

### 9.4 Automatic and Manual Split Execution

Automatic splits run when confirmed salary funds are available for the applicable pay cycle. The expected salary date does not independently trigger execution. Run Now evaluates active rules against eligible, unallocated salary funds currently available. Funds already allocated or committed to pending transactions must not be allocated again. Each execution must have a unique reference and be traceable to its source funds. Manual execution must not cause the same salary funds to be split twice.

### 9.5 Verification and Eligibility

Email verification and KYC are separate processes. Email verification allows account access but does not automatically grant permission to perform restricted financial actions. The backend enforces all applicable verification and transaction restrictions. Overall KYC status cannot be Approved until mandatory identity and liveness stages, where required, have passed. A user may create permitted configurations before KYC approval, but restricted financial execution remains blocked.

## 10. UX and Content Requirements

The design should be clear and consistent across desktop and mobile without prescribing a rigid navigation layout.

### 10.1 Dashboard

The dashboard should provide a clear summary of dedicated salary account details, salary account balance, salary received for the selected period, total successfully allocated, total Wallet balance, salary remaining in the collection account, next expected salary and split date, recent split activity, Wallet balances, recent transactions and statuses, and verification or setup prompts where action is required. The dashboard must distinguish expected values from confirmed transactions and must not double-count internal allocations as new income.

### 10.2 Split Rules and Split History

The Split experience should allow users to view and manage configured rules; see each rule's destination, allocation method, amount or percentage, priority and status; create, edit, pause and delete rules; see the next expected salary and split date; initiate Run Now when eligible funds are available; and review past split executions. A split rule is the user's instruction. A split execution is the actual processing of those instructions against available salary funds. These must be presented as distinct records. An individual split execution should show the salary amount, successful Wallet allocations, Beneficiary transfers, skipped rules, pending or failed transactions and salary remaining.

### 10.3 Wallets

Wallets should display their name, category, available balance and relevant activity. Wallet creation should allow the user to optionally set a target amount. An individual Wallet view should show its balance, target and progress where configured, total allocations received, movements back to the salary account, linked split rule and transaction history. The Wallet detail view should let the user create a rule if none exists, or reconfigure the existing rule if one exists. Users should be able to edit or remove the Wallet target. Manual external funding and direct external withdrawals are not part of v1.

### 10.4 Beneficiaries

The Beneficiary experience should display the recipient's name, category, bank and masked account number. The individual Beneficiary view should show payment details, linked split rule and transfer history. It should allow rule creation when no rule exists and reconfiguration when one already exists. A separate verification-status section is not required.

### 10.5 Transactions, Receipts and Statements

The transaction history should clearly distinguish salary received, Wallet allocations, Beneficiary transfers and Wallet-to-salary-account movements. Users should be able to search, filter and inspect transactions. Each supported completed transaction should have an accessible receipt. Users should also be able to download account statements in CSV or PDF.

### 10.6 Admin Dashboard

The admin dashboard should be separate from the customer-facing PaySplit dashboard and available only to authorized administrators. The admin experience should provide:
- Admin sign-in and forgot-password flow.
- Overview of total registered users, verified users, unverified users and total confirmed salary paid.
- Searchable user list with verification status.
- Eligibility indication for salary pay-in testing; only verified users with a provisioned salary account can be selected.
- User details showing salary transactions, Wallets, Beneficiaries, split rules and execution outcomes.
- Platform-wide salary transaction history with search and filters.
- A salary pay-in flow for a selected eligible user.
- A resulting split breakdown showing each rule's destination, requested and allocated amount, status or skip reason, and remaining salary.
- A history of admin-initiated runs, with the ability to open each run and inspect its details.
- Admin settings for first name, last name, phone number and password management.

The dashboard must show confirmed outcomes and distinguish pending, failed and successful activity. Administrative actions must be auditable.

### 10.7 Forms and Empty States

Wallet creation should use a short form with name, category and optional target amount and description. After entering details, the user can save the Wallet or save and create a split rule. Beneficiary creation should use a short form with name, category, bank, account number, optional narration and account-name lookup where supported. After entering details, the user can save the Beneficiary or save and create a split rule. Split-rule creation should collect the rule name, destination, fixed amount or percentage, priority and review confirmation. The destination should be preselected when the user starts from a Wallet or Beneficiary detail view. If the destination already has a rule, the user should be taken to that rule for reconfiguration.

Major screens should provide useful empty, loading and error states, including:
- No Wallets created.
- No Beneficiaries saved.
- No split rules created.
- No salary received yet.
- Salary account provisioning pending.
- Salary expected but not received.
- No transactions available.
- KYC action required.
- Provider temporarily unavailable.
- Split pending, partially completed or failed.
- Transfer pending or failed.
- No admin test runs yet.

Messages should explain what happened and the next permitted action without promising that a retry will always succeed.

## 11. Non-Functional Requirements

### 11.1 Security and Privacy
Sensitive data must be protected in transit and at rest as appropriate. Access to identity and financial records must follow least-privilege principles. Sensitive identifiers must be masked where appropriate. Identity and biometric data must follow applicable retention, access and deletion policies. Sensitive actions must be auditable. Payment credentials and provider secrets must be protected from client-side exposure. Admin access and actions must be restricted to authorized administrators.

### 11.2 Financial Reliability and Consistency
Financial events and execution requests must be idempotent. The system must handle delayed, duplicated and out-of-order provider events. Transaction states must not regress incorrectly after finalisation. Uncertain transfer outcomes must be reconciled before retrying. Balances, split records and transaction history must use consistent authoritative ledger records. The system must prevent the same salary funds from being allocated more than once.

### 11.3 Performance and Accessibility
Screens should load responsively and provide clear loading feedback. Forms must provide accessible labels, validation and error messages. Desktop transaction tables should adapt to compact mobile transaction lists. Dates and amounts must be formatted consistently. Users should be able to identify pending, completed, partially completed, failed and reversed transactions clearly.

### 11.4 Regional Adaptability
The product should support configuration of supported countries and currencies, KYC fields and providers, identity documents and verification challenges, liveness requirements, payment rails, limits and fees, virtual account capabilities, notification channels, and required legal and regulatory disclosures.

## 12. Dependencies

- An approved identity-verification provider for Nigeria.
- Regional KYC providers for each international market launched.
- A liveness-check provider or supported capability.
- A provider capable of provisioning dedicated virtual salary collection accounts.
- A provider-supported way to identify and confirm incoming salary payments.
- A supported payout or transfer provider for Beneficiary payments.
- Provider support and an approved operating model for moving Wallet funds back to the salary account.
- An approved operating model for receiving, holding, allocating and paying out funds.
- Regulatory and compliance review for each jurisdiction.
- A double-entry financial ledger and reconciliation process.
- Email delivery and supported notification services.
- Receipt and statement generation capability.
- Admin authentication and role-based access controls.
- Provider capabilities, production eligibility, fees, account structures, fund availability and legal requirements must be confirmed before committing to launch.

## 13. Risks and Mitigations

| Risk | Potential impact | Mitigation |
| --- | --- | --- |
| Salary account provisioning unavailable | Users cannot receive salary through PaySplit | Confirm provider eligibility and account provisioning before launch |
| Incoming salary events delayed or duplicated | Incorrect or duplicate allocations | Use unique payment references, idempotency and reconciliation |
| Salary arrives later than expected | Users may misunderstand the expected split date | Clearly distinguish expected dates from confirmed salary receipts |
| Conflicting split rules | Requested allocations exceed available salary | Enforce one rule per destination and apply explicit priority and insufficient-funds rules |
| Percentage calculation ambiguous | Allocations differ from user expectations | Use the original confirmed salary payment as the percentage base |
| Insufficient salary | Some rules cannot be fulfilled | Skip rules that cannot be fully funded and record the reason |
| Beneficiary transfer fails or delayed | Incorrect balances or duplicate payments | Reconcile provider status before retrying |
| Wallet-to-salary movement unsupported | Users may be unable to move allocated funds back | Confirm provider support before promising the feature |
| KYC provider or liveness failure | Users cannot complete verification | Provide accurate statuses, safe retries and support guidance |
| Restricted actions enforced only in interface | Unverified users may initiate restricted actions | Enforce eligibility on the backend |
| Ledger and balance mismatch | Users lose confidence in financial records | Use double-entry accounting and reconciliation |
| Wallet target misunderstood as locked savings | Users may expect funds to be unavailable for spending or movement | Clearly state that the target is informational and does not lock funds |
| Unauthorized admin access | Exposure of user and financial information | Restrict admin access |
| International requirements differ | Incorrect identity fields or unsupported methods | Use jurisdiction-specific configuration and launch only supported markets |

## 14. Open Decisions Before Production Release

- Salary account provider: which provider will provision dedicated virtual salary accounts for users?
- Salary confirmation: what exact provider state confirms that salary is available for allocation?
- Salary identification: how will PaySplit distinguish the user's salary payment from other credits if other credits reach the collection account?
- Wallet-to-salary movement: does the provider support an internal transfer from a Wallet balance back to the user's dedicated salary account? What fees, limits and settlement times apply?
- Equal priority: confirm whether earlier-created rules remain the tie-breaker when two rules have equal priority.
- KYC provider configuration: confirm the exact Nigeria BVN/NIN verification and code-delivery process, and the supported liveness integration.
- International launch markets: confirm which countries and identity documents are supported at launch.
- Transaction limits and fees: confirm applicable limits, fees and additional authentication requirements for each payment rail.
- Statements: confirm the statement periods, CSV/PDF format and required transaction fields.

## 15. Definition of Done

PaySplit v1 is ready for release when:
- Users can register with first name, last name, email, password and confirm password.
- Email verification works reliably.
- Users can access the dashboard after email verification and resume onboarding.
- Country and phone number are collected during profile setup.
- Nigeria supports the configured BVN-or-NIN flow and common liveness stage where required.
- International KYC fields are configured for supported jurisdictions.
- Users cannot perform restricted financial actions before completing required verification and eligibility checks.
- Eligible users can obtain a dedicated virtual salary collection account.
- Salary account details are displayed accurately and can be copied or shared.
- Users can set and edit their expected monthly salary date.
- The expected date does not independently trigger a split.
- Users can create and manage categorised Wallets and Beneficiaries.
- Wallets support an optional target amount, and target progress is correctly calculated and displayed when configured.
- Users can save a Wallet or Beneficiary without creating a rule, or save it and proceed directly to rule creation.
- Each Wallet or Beneficiary can have no more than one split rule.
- Users can create, view and reconfigure the existing rule from the destination's detail view.
- Users can create and manage fixed-amount and percentage split rules with priorities.
- Percentage calculations use the original confirmed salary payment as their base.
- Automatic salary splits and manual Run Now work without duplicate allocation.
- Insufficient funds, skipped rules and salary remainder are handled as documented.
- Remaining salary stays in the salary collection account.
- Supported Wallet-to-salary-account movements are recorded accurately.
- The dashboard displays consistent salary, allocation and balance information.
- Transaction history includes all relevant financial movements with accurate statuses and traceable references.
- Users can inspect transaction details and access downloadable receipts.
- Users can download CSV and PDF statements.
- Wallet and Beneficiary detail pages show the correct information, linked rule and activity.
- Transactional email notifications work for the agreed events.
- Authorized administrators can sign in, reset their password and manage their profile.
- Admins can view registered users, verification status and confirmed salary totals.
- Admins can inspect salary transactions, user destinations, split rules and execution outcomes.
- Admins can initiate a salary pay-in only for a verified user with a provisioned salary account and inspect the resulting split.
- Admin-initiated runs are traceable and their outcomes are accurately represented.
- The double-entry ledger maintains accurate, auditable records.
- Duplicate events, provider timeouts, failed transfers and reversals are handled safely.
- Security, access control, privacy, reconciliation and applicable compliance reviews are complete.
- Success metrics have defined instrumentation, reporting windows and accountable owners; reliability metrics have passed launch thresholds.
- All Must-have functional requirements and acceptance criteria have passed the applicable functional, integration and end-to-end tests.

---

## Quick start

Requirements: Node.js 20+ and npm.

```bash
npm install
cp .env.example .env      # optional — the default API base already works
npm run dev               # http://localhost:3000
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Vite dev server on `0.0.0.0:3000` |
| `npm run build` | Typecheck (`tsc -b`) and production build to `dist/` |
| `npm run preview` | Serve the production build on `0.0.0.0:3000` |
| `npm run typecheck` | Typecheck only |

### Environment

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_BASE_URL` | hosted dev API (includes `/api/v1`) | Point the app at another backend deployment |

No other environment variables are needed. There are no secrets in the frontend.

---

## What is implemented

### Authentication and onboarding
- **Landing page** with product overview and sign-in / sign-up entry points.
- **Sign up** (`/signup`) → **verify email** with a 6-digit code (`/verify-email`) → **set password** (`/set-password`). The short-lived setup token is held in `sessionStorage` (`paysplit.setupToken`) and cleared when the flow ends.
- **Sign in** (`/login`) with remember-me, error handling for incomplete accounts (`ACCOUNT_SETUP_INCOMPLETE`), and redirect back to the page the user originally requested.
- **Forgot password** (`/forgot-password`): request code → verify code → set a new password.
- **Protected routes** under `/app/*`: the app checks the stored session with `GET /auth/me` before rendering, and returns the user to `/login` when the session expires.

### Core app screens
- **Dashboard** (`/app`): greeting, verification banner, setup checklist progress, dedicated salary account card, next expected salary & split date, allocation summary (rules, to wallets, to beneficiaries, remaining), wallet cards, cash-flow chart (from `/dashboard/cash-flow`), recent split runs and recent transactions.
- **Setup checklist modal**: steps (salary income, wallet, beneficiary, split rule) with the same reusable forms used on the dedicated pages. Steps that need verification show the KYC gate.
- **Run Now modal**: reviews active rules before calling `POST /split-runs`, then shows the normalised result (allocations, skipped rules, remainder).
- **Wallets** (`/app/wallets`): list, target progress, wallet activity tab, create / edit (`/app/wallets/new`, `/app/wallets/:id/edit`), wallet detail with stats, linked split rule, transactions, move funds back to salary account (`POST /wallets/:id/move`), and delete.
- **Beneficiaries** (`/app/beneficiaries`): list with status filters, bank account resolution (`POST /beneficiaries/resolve`) before saving, add / edit / pause / resume, detail page with transactions and linked rule.
- **Split rules** (`/app/split-rules`): monthly allocation summary with stacked bar, next expected salary & split, rule list with All / Active / Paused filters and search, priorities, activate / pause, delete, and a builder (`/app/split-rules/new`, `/app/split-rules/:id/edit`).
  - Fixed (₦) or percentage rules; destination is a wallet or a beneficiary; priority 1–100 (1 runs first).
  - **Validation**: required fields, amount limits, percentage 1–100, and an **over-allocation check** against the baseline salary (expected salary, or the original confirmed salary when one exists). The builder shows the allocated total, remaining amount and percent before saving, and blocks saving when the total would exceed the baseline. Rules can be saved as paused or active. One rule per destination is enforced by the API and surfaced in the form.
- **Split history** (`/app/split-runs`): automatic and manual runs with status, totals and per-rule detail (`/app/split-runs/:id`).
- **Transactions** (`/app/transactions`): filter by type, direction, status, search, date range, pagination, CSV export from the API (`/transactions/export`) and client-side PDF statement (jsPDF). Detail page (`/app/transactions/:id`) with recipient, provider/settlement references, narration, and a downloadable PDF receipt.
- **Notifications** (`/app/notifications`): All / Unread filters, mark one or all as read, unread badge in the shell.
- **Verification (KYC)** (`/app/kyc`): 3-step flow — profile (country + phone), identity (BVN or NIN for Nigeria; country-appropriate methods from `/kyc/countries`), liveness (selfie capture/upload) — with attempt counts, masked ID, failure reasons, retry availability and pending / approved states. Only the steps and methods the API lists as available are enabled.
- **Settings** (`/app/settings`): tabbed via `?tab=profile|salary|notifications|security`.
  - Profile: avatar upload/remove, personal details (`PATCH /users/me`), name lock after approval, account info, verification summary.
  - Salary & income: dedicated salary account details with copy buttons and action-required notice; salary income form (`PUT /setup/income`).
  - Notifications: channel × topic switch grid (`PUT /users/me/notification-preferences`) with information on which channels are delivered today.
  - Security: change password (`POST /auth/password/change`), sign out of all devices.
- **404 page** and a mobile drawer navigation for `/app/*`.

### Verification gating
The hosted API returns `403 KYC_REQUIRED` for several actions before identity approval (creating beneficiaries, resolving accounts, creating split rules, moving wallet funds, running splits, simulating a salary credit). The UI gates these actions up front with a shared `KycGate` component that explains why verification is needed and links to `/app/kyc`, rather than failing at submit time.

---

## Architecture and design choices

### Stack and tools
| Choice | Why |
| --- | --- |
| **Vite 6 + React 18 + TypeScript** | Fast dev server and small config; strict TypeScript (`strict`, `noUnusedLocals`, `noUnusedParameters`) catches integration mistakes early. |
| **Tailwind CSS 3.4** (custom theme) | The design system (Inter, brand blue `#33A7F5`, ink greys `#101828/#667085/#D0D5DD/#EAECF0`, white rounded-2xl cards, soft tinted badges) is encoded once in `tailwind.config.js` and `src/index.css` component classes (`.card`, `.btn`, focus rings, etc.). No component library — the pieces needed (buttons, inputs, modals, tabs, switches, toasts, etc.) are small and specific to this visual language. |
| **react-router-dom 6** | Nested layout routes for the app shell and simple protected-route wrapper. |
| **TanStack Query 5** | Server state, caching, background refetch and cache invalidation after mutations. No global client store is needed. |
| **lucide-react** | Consistent 1.75px icon set matching the design. |
| **jsPDF** | Client-side PDF receipts and statements without a backend dependency. |
| **@fontsource-variable/inter** | Self-hosted Inter variable font (no external font request). |

### Folder structure
```
src/
  App.tsx                 routes, protected route, scroll-to-top
  main.tsx                QueryClient + AuthProvider + ToastProvider + Router
  index.css               Tailwind layers, base styles, reusable component classes
  lib/
    api.ts                fetch wrapper, ApiError, errorMessage, token storage, download helpers
    auth.tsx              AuthProvider / useAuth (session, onboarding, kycApproved, signOut)
    types.ts              API response/request types
    format.ts             money (kobo → NGN), dates (Africa/Lagos), labels, helpers
    validation.ts         password rules, digitsOnly, naira parsing, etc.
    splitRuns.ts          normalises the split-run payload into one UI shape
    useKycGate.ts         small helper for verification state
    pdf.ts                receipt and statement PDF builders
    cn.ts                 className helper
  components/
    layout/               AuthLayout, AppShell (sidebar, mobile drawer, top bar, profile menu)
    ui/                   Button, Input/Select/Textarea, Badge, Modal, ConfirmDialog, Toast,
                          Tabs, Switch, Progress, States (Skeleton/Empty/Error/InlineAlert),
                          OtpInput, Avatar, CopyButton, Pagination, Logo
    forms/                IncomeForm, WalletForm, BeneficiaryForm, SplitRuleForm
    common.tsx            AmountText, StatusBadge, KycGate, TransactionTypeIcon, etc.
    PageHeader, CashFlowChart, RunNowModal, SetupChecklistModal
  pages/                  Landing, Login, Signup, VerifyEmail, SetPassword, ForgotPassword,
                          Dashboard, Wallets, WalletDetail, WalletEditor, Beneficiaries,
                          BeneficiaryEditor, BeneficiaryDetail, SplitRules, SplitRuleEditor,
                          SplitRuns, SplitRunDetail, Transactions, TransactionDetail,
                          Notifications, Settings, Kyc, NotFound
```

Reusable forms (`IncomeForm`, `WalletForm`, `BeneficiaryForm`, `SplitRuleForm`) are shared between the setup checklist modal and the dedicated pages so validation and API behaviour stay identical.

### API integration
- All requests go through `api<T>()` in `src/lib/api.ts`:
  - prefixes the base URL, attaches `Authorization: Bearer <accessToken>` when present,
  - serialises `query` objects (omitting empty values), JSON bodies, or `FormData` for uploads,
  - turns non-2xx responses into `ApiError` with the backend `message`/`code` and field errors, and formats them with `errorMessage()`,
  - dispatches a `paysplit:auth-expired` event on 401 for normal requests; `AuthProvider` listens and clears the session, sending the user to sign in. Auth-flow calls that expect 401 (e.g. login, setup) pass `skipAuthRedirect`.
- The access token is stored in `localStorage` under `paysplit.accessToken`; the login form passes `rememberMe` to the API, which controls the token lifetime. The short-lived setup token lives in `sessionStorage` under `paysplit.setupToken`.
- **Signed-in state is never trusted from storage alone**: on load, `AuthProvider` calls `GET /auth/me` and keeps `onboarding` (checklist, KYC status) in context so gates and banners stay in sync after refreshes.
- Mutations use TanStack Query invalidation of the relevant keys (`dashboard`, `wallets`, `wallet`, `beneficiaries`, `split-rules`, `split-rules-summary`, `split-runs`, `transactions`, `notifications`, `profile`, `setup-income`, `onboarding`).
- **Money** is handled as integer kobo everywhere; naira inputs are parsed to kobo (`parseNairaToKobo`) and displayed with `Intl.NumberFormat('en-NG', { currency: 'NGN' })` (e.g. `₦600,000.00`). PDFs use `NGN` text because jsPDF's built-in fonts do not contain `₦`.
- **Dates** are displayed in `Africa/Lagos` with `Intl.DateTimeFormat`; expected payday is always described as an estimate, never as a confirmed salary.

### Loading, empty, error and success states
Every data screen renders:
- `Skeleton` placeholders while loading,
- `EmptyState` with a clear next action when there is no data,
- `ErrorState` with the backend message and a **Try again** button on request failures,
- toast confirmations on successful mutations, plus inline field errors on forms.

Destructive actions (delete wallet/beneficiary/rule, pause, sign out everywhere) use a `ConfirmDialog` with a loading state.

### Accessibility (target WCAG 2.2 AA)
- Semantic landmarks (`header`, `nav`, `main#main-content`, footer), a "Skip to main content" link, and one `h1` per page.
- Visible focus rings (`focus-visible:ring-4 ring-brand-500/25`) on all interactive controls; native buttons/links/inputs are used throughout rather than clickable `div`s.
- Modals: `role="dialog"`, `aria-modal`, labelled titles, Escape to close, focus trap and focus restore, background scroll lock.
- Toasts announce via `aria-live`; form errors are linked with `aria-describedby`, `aria-invalid`, and `role="alert"` where needed.
- Colour is never the only signal — statuses pair colour with text and/or icons; body text colours meet contrast on white and tinted surfaces.
- Touch targets are at least 40–44px on primary controls; tables scroll horizontally on small screens.
- Password fields have show/hide toggles, `autocomplete` hints, and a live requirement checklist.

### Responsiveness
- Below `lg`, the sidebar becomes a slide-over drawer opened from the top bar; the bottom of the drawer holds verification status and sign out.
- Auth pages use a centered card with a brand panel on large screens.
- Grids collapse from 2–4 columns to one; filter bars wrap; tables get horizontal scroll containers.

---

## Verification performed

Checks run on this branch:
- `npx tsc -b` and `npm run build` pass with no TypeScript errors.
- The dev server was run against the hosted API and driven in a real browser (Chrome via Playwright) with a live test customer account:
  - landing page, sign-in, dashboard (real summary, wallets, allocations, empty activity states), transactions, wallets list, beneficiaries, split rules, split history, notifications, settings (all four tabs), KYC page, 404 page, and the gated create pages (`/app/split-rules/new`, `/app/beneficiaries/new`) all render without console errors.
  - wallet creation through the UI (`POST /wallets`) validated required fields, created a wallet and showed the success toast and updated list.
  - profile update (`PATCH /users/me`), salary income save (`PUT /setup/income`) and notification preference save (`PUT /users/me/notification-preferences`) succeeded and the values were confirmed on the API.
  - KYC profile step save succeeded; the identity and liveness steps beyond that require a valid provider identity, so the approved-state UI (funded wallets, transfers, split runs with data) was not exercised end-to-end with live data.

## Known limitations

- **Figma fidelity**: the Figma file could not be inspected pixel-by-pixel from this environment; the visual system was derived from the PaySplit admin design system referenced in the brief and the accessible parts of the Figma overview. Layout and components follow the structure described there, but spacing, illustration and exact screen layouts may differ from the final Figma frames.
- **Verification beyond identity submission**: liveness capture and approved-KYC states depend on the Dojah test provider; a valid test identity was not available, so flows unlocked by approval (beneficiary creation, split rule activation, Run Now, wallet moves) were verified only at the API/contract level and through the gating UI.
- **Salary simulation**: the salary-credit simulation endpoint exists in the API but is not exposed as a user-facing action in the app (it is a sandbox/testing utility).
- **Deployment and demo video**: not included in this branch — no hosting credentials were provided. The app builds to static files (`dist/`) and can be deployed to any static host; set `VITE_API_BASE_URL` if needed and rewrite unknown paths to `index.html` for client-side routing. `vercel.json` adds this rewrite for Vercel.
- **Bundle size**: the production JS bundle is ~957 kB (~273 kB gzipped); jsPDF and html2canvas load with the transactions pages. Route-level code splitting would be the next optimisation if needed.
