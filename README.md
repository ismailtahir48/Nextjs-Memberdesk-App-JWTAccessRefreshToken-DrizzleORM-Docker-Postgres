# MemberDesk — Multi-Tenant Membership & Sales Platform

A production-ready multi-tenant Next.js application with RBAC (Role-Based Access Control) and secure token rotation.

## Features

- 🔐 **Multi-Tenant Architecture** - Businesses register and manage their own data
- 🎫 **JWT Authentication** - Short-lived Access Tokens (15min) + Rotating Refresh Tokens (14 days)
- 🔒 **RBAC** - Role-based permissions (owner, manager, cashier, auditor)
- 🔄 **Token Rotation** - Refresh tokens rotate on use with reuse detection
- 🛡️ **Edge Middleware** - Fast route protection
- 📊 **Dashboard** - Products, Sales, Reports, Team Management

## Overview

![App Overview](1appoverview.gif)

![Token Demonstration](2tokendemonstration.gif)

## Tech Stack

- **Next.js 16** (App Router, React Server Components)
- **PostgreSQL** + **Drizzle ORM**
- **JWT** (jose library)
- **Zod** for validation
- **Shadcn UI** + **Tailwind CSS**
- **TypeScript**

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Database Setup with Docker

This project uses **Docker Compose** to run PostgreSQL locally. This is the recommended approach as it requires no manual PostgreSQL installation.

#### Step 1: Install Docker Desktop

If you don't have Docker installed:

1. Download [Docker Desktop](https://www.docker.com/products/docker-desktop/)
2. Install and restart your computer
3. Open Docker Desktop and ensure it's running (icon in system tray)

#### Step 2: Start PostgreSQL Container

The project includes a `docker-compose.yml` file that configures PostgreSQL. Start it with:

```bash
docker-compose up -d
```

This will:
- Download the PostgreSQL 16 image (first time only)
- Create and start the `memberdesk-postgres` container
- Create the `memberdesk` database
- Expose PostgreSQL on port **5433** (to avoid conflicts with existing PostgreSQL installations)

#### Step 3: Verify PostgreSQL is Running

Check container status:

```bash
docker-compose ps
```

You should see:
```
NAME                  STATUS          PORTS
memberdesk-postgres   Up (healthy)    0.0.0.0:5433->5432/tcp
```

#### Step 4: Configure Environment Variables

Create `.env.local` in the project root:

```bash
DATABASE_URL="postgresql://postgres:postgres@localhost:5433/memberdesk"
ACCESS_TOKEN_SECRET="change-me-in-production-access-token-secret"
REFRESH_TOKEN_SECRET="change-me-in-production-refresh-token-secret"
ACCESS_TOKEN_EXPIRES_IN="15m"
REFRESH_TOKEN_EXPIRES_IN="14d"
NODE_ENV="development"
```

**Note:** The default password is `postgres`. For production, change it in `docker-compose.yml` and update `.env.local` accordingly.

#### Step 5: Push Database Schema

```bash
npm run db:push
```

This creates all tables defined in `lib/db/schema.ts`.

![Database Setup](3database.gif)

#### Useful Docker Commands

```bash
# Start PostgreSQL
docker-compose up -d

# Stop PostgreSQL (keeps data)
docker-compose stop

# Start again
docker-compose start

# Stop and remove container (keeps data volume)
docker-compose down

# Stop and remove container + data volume (⚠️ deletes all data!)
docker-compose down -v

# View logs
docker-compose logs postgres

# View logs in real-time
docker-compose logs -f postgres

# Connect to database via psql
docker-compose exec postgres psql -U postgres -d memberdesk
```

#### Troubleshooting

**Port 5433 already in use:**
- Change the port mapping in `docker-compose.yml`: `"5434:5432"`
- Update `.env.local`: `DATABASE_URL="postgresql://postgres:postgres@localhost:5434/memberdesk"`

**Container keeps restarting:**
- Check logs: `docker-compose logs postgres`
- Ensure Docker Desktop is running
- Verify port 5433 is not in use by another service

**Cannot connect to database:**
- Ensure Docker Desktop is running
- Check container status: `docker-compose ps`
- Verify `.env.local` has correct `DATABASE_URL`

**Data persistence:**
- Data is stored in a Docker volume named `postgres_data`
- Data persists even if you stop the container
- To completely reset: `docker-compose down -v` (⚠️ deletes all data)

### 3. Set JWT Secrets

The JWT secrets should already be in your `.env.local` from Step 2. If you need to change them:

```bash
ACCESS_TOKEN_SECRET="your-super-secret-access-token-key"
REFRESH_TOKEN_SECRET="your-super-secret-refresh-token-key"
ACCESS_TOKEN_EXPIRES_IN="15m"
REFRESH_TOKEN_EXPIRES_IN="14d"
```

### 4. Run Development Server

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000)

## Project Structure

```
app/
  ├── api/auth/          # Authentication endpoints
  ├── dashboard/         # Protected dashboard pages
  ├── login/            # Public login page
  └── register/         # Public registration page

lib/
  ├── auth/             # Auth utilities (tokens, permissions)
  └── db/               # Database schema and connection

components/
  ├── ui/               # Shadcn UI components
  ├── perm-guard.tsx    # Permission-based UI gating
  ├── role-badge.tsx    # Role display component
  ├── session-timer.tsx # Access token countdown
  ├── sidebar.tsx       # Navigation sidebar
  └── topbar.tsx        # Top navigation bar
```

## Core Concepts

### Authentication Flow

1. **Register/Login** → Creates/validates user → Sets Access Token (15min) + Refresh Token (14 days, HttpOnly)
2. **Access Token** → Stored in non-HttpOnly cookie (or memory) → Used for API calls
3. **Refresh Token** → Stored in HttpOnly cookie → Used to rotate Access Token
4. **Token Rotation** → On refresh, old RT revoked, new RT issued → Reuse detection revokes all tokens

### RBAC System

**Roles:**
- `owner` - Full control (role/permission admin, billing)
- `manager` - Manage products/members, view reports, invite users
- `cashier` - Create sales, verify memberships
- `auditor` - Read-only reports

**Permissions:**
- `product:read`, `product:write`
- `sale:create`
- `report:read`
- `user:invite`
- `role:manage`

### Route Protection

- **Middleware** - Checks Access Token on protected routes
- **API Routes** - Verify token and check permissions
- **UI Components** - `PermGuard` gates UI based on permissions

## Development

### Database Commands

```bash
npm run db:generate  # Generate migrations
npm run db:push     # Push schema to database
npm run db:studio   # Open Drizzle Studio
```

### Environment Variables

See `.env.example` for all required variables.

## Demo Scenarios

### 1. RBAC Gating
- Login as `auditor` → Products page shows disabled "New Product" button
- Login as `manager` → Button enabled, can create products

### 2. Token Expiry & Refresh
- Watch topbar countdown → At 0:00, auto-refreshes
- No page reload, seamless experience

### 3. Token Rotation
- Login in Browser A → Copy refresh token
- Refresh in Browser A → Token rotates
- Use old token in Browser B → Reuse detected, all sessions revoked

### 4. Role Changes
- Owner removes `product:write` from manager role
- Manager's next refresh → Button disables, API returns 403

## License

MIT
