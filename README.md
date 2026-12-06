# CampusHub — Connected Ecosystem for Campus Life

CampusHub is a multi-college digital ecosystem bringing **Students**, **College Clubs**, **Local Businesses**, and **Platform Administrators** together with distinct, role-based workspaces.

## Architecture & Tech Stack
- **Frontend (`client/`)**: React 19, Vite, TypeScript, Tailwind CSS v4, React Router v7, Lucide Icons.
- **Backend (`server/`)**: Node.js, Express.js, REST APIs, Zod validation, JWT authentication, Multer file uploads, Helmet & Rate Limiting.
- **Database**: Prisma ORM (`server/prisma/schema.prisma`) configured for local SQLite (`dev.db`) and easily switchable to PostgreSQL.

## Workspaces & Data Scoping
- **Student Workspace** (`/student/*`): Home, Academic Resource Hub (college/branch/semester-scoped notes, PYQs, lab manuals, 6-step upload, preview, usefulness Karma), Campus Pulse (college-scoped Events, Official Announcements, Privacy-protected Lost & Found, Discussions & Live Polls), Discover (Platform-wide Shared Business Directory, College Clubs, Karma Leaderboard), and Profile (Karma Ledger, Badges, Bookmarks, Editable Academic Profile).
- **Club Workspace** (`/club/*`): Overview, Event Lifecycle & Registrations, Official Announcements, Membership & Club Role RBAC (`Owner`, `Administrator`, `Event Manager`, `Content Manager`) with Audit Trail, and Club Profile.
- **Business Workspace** (`/business/*`): Platform-wide shared business listing management, Student Offers & Coupon Promotions (auto-hides expired offers, clearly labels Sponsored/Featured items), Engagement Analytics, and Subscriptions (`Free Listing`, `Business Plus`, `Business Premium`).
- **Platform Admin Console** (`/admin/*`): Moderation queue (reporter identity protected from reported users), Verification queue (Clubs & Businesses), and Multi-College Directory management.

## Getting Started

```bash
pnpm install
pnpm db:setup
pnpm dev
```

- **Web App**: http://localhost:5173
- **API Server**: http://localhost:4000

### Demo Accounts (Password: `Campus@2026`)
- **Student (LNCT, CSE Year 2 Sem 4)**: `aarav@lnct.ac.in`
- **Student (MANIT, ECE Year 3 Sem 5)**: `meera@manit.ac.in`
- **Verified Club (LNCT ACM)**: `acm@lnct.ac.in`
- **Shared Business (Brew & Byte Cafe)**: `brewandbyte@local.biz`
- **Platform Admin**: `admin@campushub.app`
