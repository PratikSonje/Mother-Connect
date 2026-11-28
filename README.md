# MOM'S CONNECT

> **"Even when a mother cannot be there, MOM'S CONNECT keeps her connected to her child's safety."**

**MOM'S CONNECT** is a role-separated child safety and school transport web platform built with **Next.js 15**, **TypeScript**, **Tailwind CSS**, and **Leaflet**. It connects working mothers/parents, school gate administrators, and school bus drivers through real-time road-following GPS tracking, pre-approved caregiver identity verification, and OTP-based school gate pickup authorization.

---

## Core Portals & Strict Role Separation

The platform enforces strict portal isolation across three distinct user roles:

| Portal | Route | Authentication | Primary Responsibilities |
| :--- | :--- | :--- | :--- |
| **Parent / Mother Portal** | `/dashboard`, `/children`, `/caregivers`, `/emergency-pickup`, `/tracking`, `/notifications` | Secure Email/OAuth User Auth | Manage child profiles, pinpoint home/school GPS stops, register trusted caregivers with ID proof, dispatch emergency pickup OTPs, and track the school bus live. |
| **School Admin Portal** | `/school-admin` | Admin Credentials (`/api/admin-auth`) | Verify caregiver pickup OTPs at the gate to reveal registered photo & ID proof, approve/reject caregivers, manage student bus assignments & driver logins, audit handovers, and broadcast notices. |
| **Bus Driver GPS Portal** | `/driver` | Admin-Issued Driver Credentials (SHA-256 hashed) | View assigned student pickup manifest, broadcast live phone GPS or multi-stop road routes, and mark boarding/school arrival events. |

---

## System Architecture

```mermaid
flowchart TB
    subgraph Clients["Client Portals (Next.js App Router)"]
        P["Parent Portal<br/>(/dashboard, /children, /caregivers,<br/>/emergency-pickup, /tracking, /notifications)"]
        A["School Admin Portal<br/>(/school-admin)"]
        D["Bus Driver Portal<br/>(/driver)"]
    end

    subgraph Guard["Access & Auth Layer"]
        MW["Middleware & RoleGuard"]
        AUTH["User Session Auth"]
        AA["/api/admin-auth<br/>(Passcode Verification)"]
    end

    subgraph API["Next.js Server API Routes"]
        BT["/api/bus-tracking<br/>(Live Telemetry Store)"]
        GEO["/api/geocode<br/>(Server Geocode & Nearby Schools)"]
    end

    subgraph External["Mapping & Routing Services"]
        OSM["OpenStreetMap Tiles<br/>(Leaflet UI)"]
        OSRM["OSRM Driving Router<br/>(Multi-Stop Road Geometry)"]
        NOM["Nominatim + Photon + Overpass<br/>(India & Mumbai School Lookup)"]
    end

    subgraph State["Client State & Real-Time Sync"]
        ZS["Zustand Persisted Store"]
        BC["BroadcastChannel<br/>(Low-Latency Tab Sync)"]
    end

    P --> MW --> AUTH
    A --> MW --> AA
    D --> MW --> ZS

    P <--> ZS
    A <--> ZS
    D <--> ZS
    D --> BC --> P

    D -->|POST GPS Telemetry| BT
    P -->|Poll Live Bus Coordinates| BT
    P -->|Location Search & Schools| GEO --> NOM
    P -->|Road Route Polyline| OSRM
    D -->|Road Route Polyline| OSRM
    P --> OSM
```

---

## Emergency Caregiver OTP Gate Flow

When a mother/parent cannot reach school on time, an authorized relative or caregiver collects the child only after passing school-verified OTP and identity checks:

```mermaid
sequenceDiagram
    actor Parent as Mother / Parent
    participant Store as MOM'S CONNECT Portal
    actor Caregiver as Approved Caregiver
    actor Admin as School Admin (Gate Desk)

    Parent->>Store: Register caregiver (photo + Aadhaar/PAN/DL/Passport)
    Store-->>Admin: Alert: New caregiver pending review
    Admin->>Store: Verify ID proof & approve caregiver
    Parent->>Store: Create Emergency Pickup Request (child + caregiver + time)
    Store->>Caregiver: Dispatch 4-digit Pickup OTP & Digital Gate Pass
    Store-->>Admin: Alert: Active pickup request notified
    Caregiver->>Admin: Present 4-digit OTP at school gate
    Admin->>Store: Lookup & verify OTP
    Store-->>Admin: Display registered caregiver photo, ID number & child details
    Admin->>Store: Confirm Identity & Record Child Handover
    Store-->>Parent: Live alert: Child safely handed over & OTP pass cleared
```

---

## Live School Bus GPS & Multi-Stop Route Flow

```mermaid
flowchart LR
    D["Driver Console (/driver)"] -->|Phone Geolocation or<br/>Road Route Broadcast| R["OSRM Road Waypoints<br/>(Stops 1..N -> School)"]
    R -->|Live Coordinates + Speed| API["/api/bus-tracking"]
    R -->|Instant Same-Browser Sync| BC["BroadcastChannel"]
    API --> MAP["Parent Live Bus Map (/tracking)"]
    BC --> MAP
    D -->|Stop Reached / School Arrival| NOTIF["Parent Safety Alerts &<br/>Interactive Bell Events"]
```

---

## Key Features

- **Interactive Landing & Portal Switcher (`/`)** — Scroll-animated overview, role-specific entry for Parent, School Admin, and Bus Driver portals, and direct route guidance.
- **Child Profiles & Smart Location Picker (`/children`)** — Zod-validated child profiles supporting GPS accuracy refinement, interactive Leaflet pin picking, India-wide search, and clickable school pins (including Mumbai & MMR schools via `/api/geocode`).
- **Trusted Caregiver Verification (`/caregivers`)** — Upload caregiver photo and government ID details (`Aadhaar`, `PAN`, `Driving Licence`, `Passport`) with Permanent, Scheduled, or One-Time authorization modes pending school approval.
- **Emergency Pickup & Auto-Clearing OTP Gate Pass (`/emergency-pickup`)** — Generates a 4-digit OTP and QR gate pass; automatically clears from active status once the School Admin completes the handover while preserving audit history.
- **Live Road-Following Bus Map (`/tracking`)** — Renders multi-stop OSRM driving routes on OpenStreetMap with numbered pickup stops, school drop pin, live ETA/distance, and bus telemetry updates.
- **School Admin Operations Desk (`/school-admin`)** — Gate OTP verification, real-time notification popover, student directory with bus driver assignment, driver login management, caregiver approval queue, handover audit log, and targeted student/parent notices.
- **Dedicated Bus Driver Console (`/driver`)** — Displays assigned pickup stops (with flexible bus/route matching), live phone GPS streaming, one-click boarding/arrival updates, and simulated road route playback.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Framework & Language** | Next.js 15 (App Router, Turbopack), React 18, TypeScript |
| **Styling & UI** | Tailwind CSS, Lucide Icons, custom responsive shell & mobile bottom nav |
| **State & Validation** | Zustand (persisted client store + `BroadcastChannel`), React Hook Form, Zod |
| **Maps, Routing & Geocoding** | Leaflet, OpenStreetMap, OSRM Driving API, Server Geocode API (Nominatim, Photon, Overpass) |
| **Security & Auth** | `@clerk/nextjs` (Parent session management), `SCHOOL_ADMIN_PASSCODE` server route, Web Crypto SHA-256 driver credentials |
| **Utilities** | `qrcode.react`, `nanoid`, `date-fns` |

---

## Project Structure

```text
src/
├── app/
│   ├── (parent)/                  # Authenticated Parent Portal pages
│   │   ├── dashboard/             # Family overview & quick actions
│   │   ├── children/              # Child profiles & map location pickers
│   │   ├── caregivers/            # Trusted caregiver registration
│   │   ├── emergency-pickup/      # Pickup OTP dispatch & gate tracker
│   │   ├── tracking/              # Live school bus map & ETA
│   │   └── notifications/         # Safety alerts feed
│   ├── school-admin/              # School Admin operations & OTP gate desk
│   ├── driver/                    # Dedicated Bus Driver GPS console
│   ├── sign-in/ & sign-up/        # Hosted sign-in / registration routes
│   └── api/
│       ├── admin-auth/            # School Admin passcode verification
│       ├── bus-tracking/          # Live bus telemetry endpoint
│       └── geocode/               # Location search, reverse geocode & schools lookup
├── components/
│   ├── auth/                      # Landing page, role guards, auth controls
│   ├── caregivers/                # Caregiver forms & approval cards
│   ├── children/                  # Child forms, Leaflet map & location picker
│   ├── dashboard/                 # Stats, child cards & quick actions
│   ├── emergency/                 # Pickup request form, QR & status tracker
│   ├── layout/                    # AppShell, Sidebar, Topbar events dropdown
│   ├── providers/                 # AuthProvider theme wrapper
│   └── tracking/                  # BusMap, TrackingView & DriverConsole
├── lib/                           # Constants, utilities & auth config helpers
├── store/                         # Zustand store & state actions
├── types/                         # TypeScript domain models
└── middleware.ts                  # Route & session middleware
```

---

## Deployment & Environment Configuration

When deploying **MOM'S CONNECT** (for example, on **Vercel** or another Next.js hosting platform):

1. **End users do not need any keys.** Once deployed, parents simply sign up and sign in directly using the website's **Sign In / Get Started** flows.
2. **Configure environment variables privately in your hosting dashboard** (never commit `.env` or `.env.local` files to Git):

| Variable | Visibility | Purpose |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Public client key | Connects your deployed app to your authentication instance so users can sign in. |
| `CLERK_SECRET_KEY` | Private server secret | Verifies authenticated sessions on Next.js middleware and server routes. |
| `SCHOOL_ADMIN_PASSCODE` | Private server secret | Sets the School Admin desk sign-in passcode checked by `/api/admin-auth`. |

3. **Build & Run Commands:**

```bash
pnpm install
pnpm build
pnpm start
```

> **Security Note:** All `.env*` files, private keys (`*.pem`, `*.key`), and build artifacts are excluded via `.gitignore`. Always rotate secrets immediately if they are ever exposed outside your hosting environment.
