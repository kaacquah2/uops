# 👥 User Training Guide - Approval Workflows

**Version:** 1.0.0  
**Date:** January 24, 2026  
**Platform:** UOP Platform (Enterprise)

---

## 📚 Table of Contents

1. [Introduction](#introduction)
2. [User Roles Overview](#user-roles-overview)
3. [Leave Request Workflow](#leave-request-workflow)
4. [Expense Report Workflow](#expense-report-workflow)
5. [Fund Request Workflow](#fund-request-workflow)
6. [Manager Approval Guide](#manager-approval-guide)
7. [Department Manager Guide](#department-manager-guide)
8. [FAQ & Troubleshooting](#faq--troubleshooting)

---

## 1. Introduction

The UOP Platform uses **multi-level approval workflows** to ensure proper oversight, budget control, and compliance with corporate policies.

### 🎯 Key Concepts

**Approval Chain:** A series of approvers who must review and approve a request before it's finalized.

**State Machine:** Each request moves through predefined stages. You cannot skip stages.

**Segregation of Duties (SoD):** You **cannot approve your own requests**. The system will block this automatically.

**Budget Controls:** All financial requests check budget availability before approval.

**Escalation:** If an approver doesn't act within the deadline, the request automatically escalates to the next level.

---

## 2. User Roles Overview

### 👤 Contributor/Employee
**What you can do:**
- Submit leave requests
- Create expense reports
- Request funds
- View your own requests
- Track approval status

**What you CANNOT do:**
- Approve requests (except as manager/approver)
- View other employees' requests
- Modify budgets

### 👔 Manager
**What you can do:**
- Everything a Contributor can do
- Approve/reject team member requests (first level)
- View team dashboard
- Monitor team metrics

**Key responsibility:** First-line approval for your direct reports

### 👥 Department Managers (HR, Finance, IT, etc.)
**What you can do:**
- Everything a Manager can do
- Second/third level approvals for your department
- View department-wide data
- Manage department resources

**Key responsibility:** Department-level oversight and final approvals

### 🎖️ Executive
**What you can do:**
- View organization-wide data
- High-level approvals (large amounts)
- Strategic oversight

### ⚙️ Admin
**What you can do:**
- Everything
- Manage users, roles, permissions
- Configure workflows
- System administration

---

## 3. Leave Request Workflow

### 📝 For Employees: How to Submit a Leave Request

**Step 1: Navigate to Leave Requests**
1. Log in to UOP Platform
2. Click **"HR"** in the sidebar
3. Click **"Leave Management"** or navigate to `/hr/leave`

**Step 2: Create New Request**
1. Click **"New Leave Request"** button
2. Fill in the form:
   - **Leave Type:** Select from dropdown (Annual, Sick, Personal, etc.)
   - **Start Date:** First day of leave
   - **End Date:** Last day of leave
   - **Days:** Auto-calculated (excluding weekends)
   - **Reason:** Brief explanation (optional for some types)
3. Click **"Submit Request"**

**Step 3: Track Your Request**
- You'll see your request in the "My Requests" tab
- Status will show current stage (e.g., "Pending Manager Approval")
- You'll receive notifications at each stage

### 🔄 Leave Approval Flow

```
You Submit → Manager → HR → Finance → Operations → Approved & Scheduled
```

**Timeline:**
- **Manager:** 48 hours (escalates to HR if delayed)
- **HR:** 48 hours (escalates to Finance if delayed)
- **Finance:** 24 hours (for paid leave only)
- **Operations:** 24 hours (final approval)

### 📊 What Each Approver Checks

**Manager:**
- Team coverage during absence
- Business impact
- Leave balance availability

**HR:**
- Policy compliance
- Leave balance verification
- Documentation (if required)

**Finance:**
- Budget impact (for paid leave)
- Payroll adjustments needed

**Operations:**
- Staffing levels across organization
- Critical period conflicts
- Final authorization

### ❌ Rejection Scenarios

Your leave may be rejected if:
- Insufficient leave balance
- Critical business period
- Team understaffed
- Missing required documentation
- Budget constraints

**What happens:** You'll receive notification with rejection reason and can submit a revised request.

### 🔔 Notifications You'll Receive

- ✅ "Request submitted successfully"
- ✅ "Manager approved your request"
- ✅ "HR approved your request"
- ✅ "Finance approved your request"
- ✅ "Leave scheduled successfully"
- ❌ "Request rejected" (with reason)

---

## 4. Expense Report Workflow

### 💰 For Employees: How to Submit an Expense Report

**Step 1: Navigate to Expenses**
1. Click **"Finance"** in sidebar (if you have access)
2. Click **"Expense Reports"** or navigate to `/finance/expenses`

**Step 2: Create Expense Report**
1. Click **"New Expense Report"**
2. Fill in details:
   - **Title:** Brief description (e.g., "Client dinner - ABC Corp")
   - **Total Amount:** Sum of all expenses
   - **Currency:** USD, EUR, etc.
   - **Category:** Travel, Meals, Supplies, etc.
   - **Description:** Detailed explanation
   - **Receipts:** Upload receipt images/PDFs
3. Save as **Draft** (you can edit later)

**Step 3: Submit for Approval**
1. Review your expense report
2. Ensure all receipts are attached
3. Click **"Submit for Approval"**

### ✅ Budget Check

**Before submission, the system checks:**
- Is there a budget for your department + category?
- Is there enough available budget?
- Available = Allocated - Spent - Encumbered

**If insufficient budget:**
- ❌ Submission blocked
- 📧 Notification sent to Finance Manager
- 💡 You can request budget increase

### 🔄 Expense Approval Flow

```
You Submit → Budget Check → Manager → Finance Manager → Approved → Payment
```

**What Finance Manager Checks:**
- Budget availability
- Receipt validity
- Policy compliance
- Appropriate categorization

**⚠️ Important:** You **CANNOT** approve your own expense report, even if you're a Finance Manager.

### 💳 Payment Process

After approval:
1. Finance creates payment record
2. Second approver reviews (dual approval for >$1,000)
3. Payment processed via bank API
4. Funds transferred to your account
5. Transaction reconciled automatically

---

## 5. Fund Request Workflow

### 💵 For Employees: How to Request Funds

**Step 1: Create Fund Request**
1. Navigate to **Finance → Fund Requests**
2. Click **"New Fund Request"**
3. Fill in:
   - **Request Number:** Auto-generated
   - **Amount:** Requested funds
   - **Purpose:** Clear explanation
   - **Justification:** Business case
   - **Budget Category:** Which budget to draw from

**Step 2: Submit**
- Click **"Submit Request"**
- System checks budget availability
- Request enters approval chain

### 🔄 Fund Request Approval Flow

```
You Submit → Budget Check → Manager → Finance Manager → Approved → Disbursed
```

**Manager Stage:**
- Reviews business justification
- Checks department priorities
- Approves/rejects

**Finance Manager Stage:**
- Validates budget impact
- Reviews financial justification
- Final approval decision
- Disburses funds if approved

**Timeline:**
- Manager: 72 hours
- Finance: 48 hours
- Total: ~5 business days

### 💸 Disbursement

After approval:
- Finance creates payment record
- Funds transferred per your specifications
- You receive notification when complete

---

## 6. Manager Approval Guide

### 👔 For Managers: Reviewing Team Requests

**Access Your Approval Queue:**
1. Log in to UOP Platform
2. Click **"Manager Approvals"** in sidebar
3. Or click notification bell for pending items

**What You'll See:**
- List of all pending requests from your team
- Request type (leave, expense, fund)
- Requester name
- Amount (if financial)
- Submission date
- Days pending

### ✅ How to Approve a Request

**Step 1: Review Details**
1. Click on the request to view full details
2. Review:
   - **Leave:** Dates, reason, team coverage
   - **Expense:** Amount, category, receipts
   - **Fund:** Purpose, justification, budget impact

**Step 2: Make Decision**
- Click **"Approve"** if satisfied
- Or click **"Reject"** if not (provide reason)
- Or click **"Request More Info"** (returns to requester)

**Step 3: Confirmation**
- System moves request to next stage
- Requester receives notification
- Audit log created

### ⚠️ Important Manager Rules

**1. Cannot Approve Your Own Requests**
- If you submit a leave request, your manager must approve
- System enforces this automatically

**2. Must Act Within Deadline**
- 48-72 hours depending on request type
- After deadline, request escalates automatically
- You'll receive reminder notifications

**3. Rejection Must Include Reason**
- Required field
- Helps employee understand and resubmit

**4. Cannot Skip Stages**
- Even if you have higher-level access
- Each stage must complete in order

### 📊 Manager Dashboard

**Key Metrics:**
- Pending approvals count
- Team leave calendar
- Budget utilization
- Recent activities

**Quick Actions:**
- Bulk approve (if multiple similar requests)
- View team metrics
- Export reports

---

## 7. Department Manager Guide

### 🏢 For HR/Finance/Operations Managers

You are **second or third level approvers** in the workflow.

### HR Manager Responsibilities

**Leave Requests (Second Stage):**

**What to check:**
1. ✅ Policy compliance
2. ✅ Leave balance sufficient
3. ✅ Documentation uploaded (if required)
4. ✅ No policy violations

**Actions:**
1. Review request details
2. Check employee's leave balance
3. Verify against HR policies
4. Approve or reject with comments

**Your approval triggers:**
- Move to Finance stage (if paid leave)
- Or move to Operations stage (if unpaid)
- Notification sent to next approver

### Finance Manager Responsibilities

**Leave Requests (Third Stage):**

**What to check:**
1. ✅ Budget impact
2. ✅ Payroll processing requirements
3. ✅ Financial policy compliance

**Expense Reports:**

**What to check:**
1. ✅ Budget availability
2. ✅ Receipt validity
3. ✅ Categorization accuracy
4. ✅ Amount reasonableness
5. ✅ Policy compliance

**Fund Requests:**

**What to check:**
1. ✅ Budget availability
2. ✅ Business justification strength
3. ✅ Alternative funding sources
4. ✅ ROI potential

### Operations Manager Responsibilities

**Leave Requests (Final Stage):**

**What to check:**
1. ✅ Organization-wide staffing impact
2. ✅ Critical period conflicts
3. ✅ Multiple leaves on same dates
4. ✅ Operational continuity

**Your approval:**
- **Schedules the leave** (final approval)
- Triggers leave activation on start date
- Updates organizational calendar

---

## 8. FAQ & Troubleshooting

### ❓ Frequently Asked Questions

**Q: Can I cancel a request after submission?**
A: Yes, if it hasn't been approved yet. Click "Withdraw Request" button.

**Q: What if my manager is on leave?**
A: Requests automatically route to the backup approver or acting manager set up by admin.

**Q: Can I expedite urgent requests?**
A: Contact your manager directly. They can prioritize in their approval queue.

**Q: Why was my expense rejected?**
A: Check the rejection reason in the notification. Common reasons: missing receipts, budget exceeded, incorrect category.

**Q: Can I see who approved my request?**
A: Yes! Click on your request to see complete approval history with timestamps.

**Q: What if budget is exceeded?**
A: Contact Finance Manager to request budget increase or choose a different category.

**Q: Can I approve requests while on leave?**
A: You can delegate approval authority to a colleague. Contact admin to set up delegation.

**Q: How long does the full approval take?**
A: Typically 3-5 business days for multi-stage approvals, assuming no delays.

**Q: Can I track my request status?**
A: Yes! Dashboard shows real-time status: Pending, In Progress, Approved, Rejected.

**Q: What if I made a mistake in my request?**
A: Withdraw the request and submit a corrected one. You cannot edit after submission.

### 🛠️ Troubleshooting

**Issue:** Cannot submit request

**Solutions:**
- Check all required fields are filled
- Verify you have permission (hr:leave:write)
- Ensure dates are valid (start < end)
- Check leave balance if applicable

**Issue:** Request stuck in approval

**Solutions:**
- Wait for deadline (48-72 hours)
- Contact approver directly
- Request will auto-escalate after deadline
- Contact admin if urgent

**Issue:** Budget check fails

**Solutions:**
- Check budget availability in Finance dashboard
- Choose different category
- Request budget increase
- Adjust amount

**Issue:** "Permission Denied" error

**Solutions:**
- Verify you're logged in
- Check you have correct role assigned
- Contact admin to grant permissions
- Clear cache and re-login

---

## 📋 Quick Reference Cards

### For Employees

**Submitting Leave:**
1. HR → Leave → New Request
2. Fill form (type, dates, reason)
3. Submit
4. Wait for approvals (3-5 days)
5. Check status in "My Requests"

**Submitting Expense:**
1. Finance → Expenses → New Report
2. Add line items + receipts
3. Submit for approval
4. Finance manager reviews
5. Payment processed after approval

### For Managers

**Approving Requests:**
1. Check notification bell
2. Or visit "Manager Approvals"
3. Review request details
4. Click Approve/Reject
5. Add comments if rejecting

**Deadlines:**
- Leave: 48 hours
- Expense: 48 hours
- Fund: 72 hours
- Auto-escalates if missed

### For Department Managers

**Your Approval Stage:**
- **HR Manager:** 2nd stage (after direct manager)
- **Finance Manager:** 3rd stage (after HR) or 1st stage (for expenses)
- **Operations Manager:** Final stage (before scheduling)

**What to check:**
- Policy compliance
- Budget impact
- Documentation
- Business justification

---

## 🎓 Training Exercises

### Exercise 1: Submit a Test Leave Request

**Scenario:** You need vacation days for March 15-20, 2026.

**Steps:**
1. Navigate to HR → Leave Management
2. Click "New Leave Request"
3. Select "Annual Leave"
4. Enter dates: March 15 - March 20
5. Enter reason: "Family vacation"
6. Submit
7. Track status in "My Requests"

**Expected outcome:** Request shows "Pending Manager Approval"

### Exercise 2: Approve a Team Request (Managers Only)

**Scenario:** Your team member submitted a leave request.

**Steps:**
1. Check notification bell (red badge)
2. Or navigate to "Manager Approvals"
3. Find the pending request
4. Click to view details
5. Review dates and team coverage
6. Click "Approve" (or "Reject" with reason)
7. Verify request moved to next stage

**Expected outcome:** Request status changes to "Manager Approved" and moves to HR stage.

### Exercise 3: Submit and Track an Expense Report

**Scenario:** You had a business lunch costing $85.

**Steps:**
1. Navigate to Finance → Expenses
2. Click "New Expense Report"
3. Title: "Business lunch - Client ABC"
4. Amount: 85.00
5. Category: Meals
6. Upload receipt photo
7. Save as draft
8. Review and submit for approval
9. Track status

**Expected outcome:** Finance Manager receives notification, reviews, and approves. Payment processed within 5 business days.

---

## 📞 Support & Help

### Getting Help

**In-App Support:**
- Click the **"?"** icon in top-right corner
- Access knowledge base
- Search for help articles

**Contact IT Support:**
- Submit IT ticket via IT → Tickets
- Email: itsupport@yourcompany.com
- Phone: ext. 5555 (during business hours)

**Training Sessions:**
- New hire onboarding includes system training
- Quarterly refresher training available
- On-demand training videos in Knowledge Base

### Approval Workflow Training Videos

1. **"Submitting Your First Leave Request"** (5 min)
2. **"Manager Approval Best Practices"** (8 min)
3. **"Expense Reports 101"** (10 min)
4. **"Understanding Approval Chains"** (12 min)
5. **"Budget Controls Explained"** (7 min)

---

## 🔐 Security Best Practices

### For All Users

**Passwords:**
- ✅ Use strong, unique passwords
- ✅ Enable MFA (multi-factor authentication)
- ✅ Never share your credentials
- ✅ Change password every 90 days

**Data Security:**
- ✅ Log out when leaving your desk
- ✅ Don't share sensitive data via unsecure channels
- ✅ Only access data you need for your role
- ✅ Report suspicious activity to IT

**Approvals:**
- ✅ Never approve requests you didn't review
- ✅ Verify amounts and details carefully
- ✅ Ask questions if something seems wrong
- ✅ Don't circumvent approval processes

---

## 📈 Advanced Features

### Delegation (For Managers on Leave)

**Setting Up Delegation:**
1. Navigate to "Delegations"
2. Click "Create Delegation"
3. Select:
   - **Delegate To:** Colleague who will approve in your absence
   - **Start Date:** When you leave
   - **End Date:** When you return
   - **Scope:** What they can approve (leave, expense, etc.)
4. Submit

**Result:** During your absence, your approval tasks automatically route to your delegate.

### Bulk Approvals (Department Managers)

**When to use:** Multiple similar requests (e.g., 10 team members requesting same holiday)

**How to:**
1. Navigate to approval queue
2. Select multiple requests (checkboxes)
3. Click "Bulk Approve" or "Bulk Reject"
4. Add comments (applied to all)
5. Confirm

**Caution:** Review each request is appropriate for bulk action.

---

## 📊 Dashboard Insights

### Understanding Your Dashboard

**Contributor Dashboard:**
- Your pending requests
- Your leave balance
- Recent activities
- Upcoming deadlines

**Manager Dashboard:**
- Team pending approvals (count)
- Team leave calendar
- Team budget utilization
- Quick approve actions

**Department Dashboard:**
- Department-wide metrics
- Budget status
- Approval pipeline
- Performance indicators

### Key Metrics Explained

**Leave Balance:**
- **Total Entitled:** Annual allowance
- **Used:** Days already taken
- **Pending:** Days in pending requests
- **Available:** What you can still request

**Budget Status:**
- **Allocated:** Total budget for year
- **Spent:** Already paid out
- **Encumbered:** Held for pending approvals
- **Available:** Can be spent now

---

## 🎯 Success Tips

### For Employees

1. **Plan ahead:** Submit leave requests 2-3 weeks in advance
2. **Be detailed:** Clear reasons help approvers make decisions
3. **Attach receipts:** Always include documentation
4. **Check balance:** Know your available leave balance
5. **Follow up:** If delayed, contact your manager

### For Managers

1. **Act promptly:** Review within 24 hours to avoid escalation
2. **Be fair:** Consistent decision-making builds trust
3. **Communicate:** If rejecting, provide clear feedback
4. **Plan ahead:** Consider team coverage before approving
5. **Delegate:** Set up backup approver before your leave

### For Department Managers

1. **Monitor pipeline:** Check approval queues daily
2. **Set expectations:** Train your team on policies
3. **Budget awareness:** Track spending vs. budget regularly
4. **Audit compliance:** Ensure all approvals are documented
5. **Improve processes:** Suggest workflow improvements to admin

---

## 🎓 Certification

After completing training, you should be able to:

- ✅ Submit leave requests correctly
- ✅ Create and submit expense reports
- ✅ Track request status
- ✅ Understand approval timelines
- ✅ Approve requests (if manager)
- ✅ Handle rejections appropriately
- ✅ Use delegation when needed
- ✅ Follow security best practices

**Managers should additionally be able to:**
- ✅ Review team requests efficiently
- ✅ Make informed approval decisions
- ✅ Manage team leave calendar
- ✅ Monitor budget utilization
- ✅ Handle escalations

**Department Managers should additionally be able to:**
- ✅ Understand department-wide impact
- ✅ Enforce policies consistently
- ✅ Manage department budgets
- ✅ Generate compliance reports
- ✅ Configure approval rules (with admin)

---

## 📝 Training Completion

**Sign-off (print and sign):**

I, _________________________ (name), have completed the UOP Platform Approval Workflow Training.

I understand:
- How to submit requests
- The approval process and timelines
- My responsibilities as [role]
- Security and compliance requirements

**Signature:** _____________________  
**Date:** _____________________  
**Role:** _____________________  
**Department:** _____________________

---

**Questions?** Contact your manager or IT support.

**Version:** 1.0.0  
**Last Updated:** January 24, 2026
