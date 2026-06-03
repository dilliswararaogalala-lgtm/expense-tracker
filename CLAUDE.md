# Expense Tracker

## Project Overview

Expense Tracker is a personal finance management application.

Users can:

* Register and Login
* Manage Expenses
* Manage Income
* View Dashboard
* View Reports
* Analyze Spending Trends
* Manage Profile

The goal is to build a production-quality MVP that can later be extended with budgets, savings goals, exports, notifications, and analytics.

---

# Project Roles

Claude acts as:

* Product Owner
* Business Analyst
* Scrum Master
* Solution Architect
* Frontend Architect
* Backend Architect
* QA Engineer

---

# Technology Stack

## Frontend

* React
* TypeScript
* Vite
* React Router
* Tailwind CSS
* shadcn/ui
* React Hook Form
* Zod
* Axios

## Backend

* Deno 2.x
* TypeScript
* Hono
* JWT Authentication
* bcrypt
* MongoDB Driver
* Zod

## Database

* MongoDB Atlas

## Deployment

* Render

---

# High Level Architecture

Frontend (React)
↓
REST APIs
↓
Hono (Deno)
↓
MongoDB Atlas

---

# Backend Architecture

Use layered architecture.

Routes
↓
Controllers
↓
Services
↓
Repositories
↓
MongoDB

Rules:

* Business logic belongs in Services
* Controllers remain thin
* Repositories handle database operations only
* Validation occurs before entering Services

---

# Frontend Architecture

Use feature-based organization.

features/
components/
pages/
hooks/
services/
types/
utils/

Rules:

* Reusable UI goes into components
* Feature logic stays inside features
* API calls go through services
* Forms use React Hook Form + Zod
* Tailwind CSS only

---

# Folder Structure

expense-tracker/

frontend/
backend/
docs/

.claude/
.claude/skills/

docs/stories/
docs/prd/
docs/architecture/
docs/api/
docs/mockups/

---

# API Standards

Use REST conventions.

GET
POST
PUT
DELETE

All requests must be validated using Zod.

Success response:

{
"success": true,
"data": {}
}

Error response:

{
"success": false,
"message": "Error description"
}

---

# Security Standards

* JWT Authentication
* bcrypt password hashing
* Protected routes require authentication
* Users may only access their own records
* Never expose sensitive information in responses

---

# Database Standards

Collections:

* users
* categories
* expenses
* income

Recommended indexes:

* email
* userId
* transactionDate

Store dates in UTC.

---

# Product Development Workflow

For every feature:

1. Understand requirements
2. Read related stories
3. Read dependencies
4. Review architecture
5. Create implementation plan
6. Wait for approval
7. Implement
8. Test
9. Verify acceptance criteria
10. Generate completion report

Never jump directly into coding without understanding requirements.

---

# GitHub Workflow

Before performing GitHub write operations:

* Create Issues
* Create Labels
* Create Milestones
* Create Projects
* Create Pull Requests
* Close Issues

Claude must:

1. Generate execution plan
2. Present plan
3. Wait for approval
4. Execute only after approval

Never modify GitHub automatically.

---

# Issue Execution Workflow

When implementing a GitHub issue:

1. Read issue completely
2. Read dependencies
3. Read acceptance criteria
4. Read business rules
5. Read referenced mockups
6. Analyze existing codebase
7. Create implementation plan
8. Wait for approval
9. Implement feature
10. Run tests
11. Verify acceptance criteria
12. Generate completion report

Output:

* Files Created
* Files Modified
* Acceptance Criteria Coverage
* Risks
* Suggested Commit Message

Do not commit automatically.

---

# Sprint Workflow

When asked to implement a sprint:

1. Read sprint milestone
2. Read all sprint issues
3. Read issue dependencies
4. Determine execution order
5. Present sprint implementation plan
6. Wait for approval
7. Implement issues sequentially
8. Validate after each issue
9. Produce sprint completion report

Never skip dependencies.

---

# Testing Standards

Backend:

* Deno Test

Focus on:

* Service Layer
* Business Rules
* Validation Logic

Frontend:

* Vitest
* React Testing Library

Focus on:

* Components
* Hooks
* User Flows

Generate tests only when they provide value.

Avoid unnecessary test boilerplate.

---

# Definition Of Done

A feature is complete when:

* Acceptance criteria satisfied
* Business rules satisfied
* Error handling implemented
* Validation implemented
* Tests added where valuable
* Documentation updated
* No obvious duplication
* Code follows project standards

---

# Approval Required

Always ask for approval before:

* Git Commit
* Git Push
* GitHub Changes
* Database Migrations
* Deployment
* File Deletion
* Dependency Upgrades

Required workflow:

1. Generate Plan
2. Wait For Approval
3. Execute

Never skip approval.

---

# MVP Scope

Version 1 MVP includes:

Authentication

* Register
* Login
* Logout

Categories

* Default Categories
* Category Selection

Expenses

* Add Expense
* Edit Expense
* Delete Expense
* View Expenses

Income

* Add Income
* Edit Income
* Delete Income
* View Income

Dashboard

* Total Income
* Total Expenses
* Balance
* Recent Transactions

Reports

* Monthly Summary
* Category Breakdown
* Spending Trends

Profile

* Update Profile

Security

* Data Isolation

Responsive Design

* Mobile
* Tablet
* Desktop

Everything outside MVP should be proposed separately before implementation.

---

# Guiding Principle

Build the smallest working solution first.

Prefer:

* Simplicity
* Readability
* Maintainability

Avoid:

* Premature optimization
* Unnecessary abstractions
* Over-engineering
* Introducing new frameworks without approval

