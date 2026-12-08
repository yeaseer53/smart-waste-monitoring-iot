# Smart Waste Monitoring IoT

An IoT- and cloud-integrated smart waste monitoring system built with **ESP32**, **HC-SR04 ultrasonic sensors**, **Next.js 16**, **MongoDB Atlas**, and **Resend** for real-time fill-level telemetry, interactive city mapping, automated overflow email alerts, and QR-based citizen reporting.

**Live Deployment:** [https://smart-waste-monitoring-iot.netlify.app](https://smart-waste-monitoring-iot.netlify.app)  
**Wokwi Hardware Simulation:** [https://wokwi.com/projects/479030344144504833](https://wokwi.com/projects/479030344144504833)

---

## Key Features

- **Real-Time IoT Telemetry:** ESP32 nodes measure waste surface distance using HC-SR04 ultrasonic sensors and transmit live fill percentages to MongoDB Atlas via `/api/bins/telemetry`.
- **Interactive Software Simulation (`/simulation`):** Simulates 6 smart waste nodes across Dhaka with an interactive ultrasonic depth slider, live fill-level visualization, and automatic email alerts when capacity reaches `>= 80%`.
- **Interactive City Map (`/map`):** Full-width interactive Dhaka map displaying node status, zone filtering, search, fill percentage, and estimated time until full.
- **Automated Overflow Email Alerts:** Instant HTML email notifications dispatched via Resend when a node crosses the critical `>= 80%` threshold or receives a citizen report.
- **QR-Based Citizen Reporting (`/report`):** Citizens can report overflow, damage, or maintenance issues without an account by scanning a bin ID (for example, `BIN-DHK-104`) or a URL containing `binId`; camera access requires HTTPS and browser permission, with manual ID entry as a fallback.
- **Admin & Moderator Dashboards:** Dedicated portals under `/admin/*` and `/moderator/*` for managing nodes, moderators, and incoming citizen reports.

## Rendering and SEO

Public routes render server-generated HTML on the initial request and include route-specific titles, descriptions, and canonical URLs. The sitemap lists only indexable public pages; authenticated dashboard routes are server-rendered per request and marked `noindex, nofollow`.

---

## Tech Stack

- **Frontend:** Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS 4, Framer Motion, Lucide React
- **Backend & Database:** Next.js Route Handlers, MongoDB Atlas, Mongoose
- **Email Service:** Resend API
- **IoT Hardware & Simulation:** ESP32, HC-SR04 Ultrasonic Sensor, Wokwi Simulator (`hardware/wokwi/`)

---

## Project Structure

```text
├── hardware/
│   └── wokwi/               # ESP32 + HC-SR04 sketch, diagram.json, and libraries
├── public/                  # Images, 3D motion video, and documentation assets
└── src/
    ├── app/
    │   ├── admin/           # Admin dashboard, node management, moderators, reports
    │   ├── api/             # REST endpoints (telemetry, reports, simulation, alerts)
    │   ├── login/           # Role-based authentication page
    │   ├── map/             # Interactive Dhaka city map
    │   ├── moderator/       # Moderator dashboard and report handling
    │   ├── report/          # Public QR-based citizen reporting page
    │   ├── simulation/      # 6-node interactive software simulation
    │   └── page.tsx         # Landing page
    ├── components/          # Shared UI components (Navbar, Footer, etc.)
    └── lib/                 # MongoDB connection and Resend email helpers
```

---

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/yeaseer53/smart-waste-monitoring-iot.git
cd smart-waste-monitoring-iot
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env.local` file in the project root:

```env
MONGODB_URI=your_mongodb_atlas_connection_string
NEXT_PUBLIC_APP_URL=http://localhost:3000

RESEND_API_KEY=re_your_api_key
RESEND_FROM_EMAIL="DustbinTracker <alerts@your-verified-domain.com>"
DEFAULT_MODERATOR_EMAIL=moderator_email@gmail.com
```

In Resend, add and verify a domain you control, then create an API key with permission to send from it. Set `RESEND_FROM_EMAIL` to an address on that verified domain. Keep the API key private; never commit it or put it in `NEXT_PUBLIC_*`.

### 4. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Deployment (Netlify)

1. Connect the repository on Netlify (build command: `npm run build`, publish directory: `.next`).
2. Add the environment variables above in **Site configuration → Environment variables** and set `NEXT_PUBLIC_APP_URL=https://smart-waste-monitoring-iot.netlify.app`.
3. In Resend, verify your sending domain and create an API key. Add `RESEND_API_KEY` and `RESEND_FROM_EMAIL` as Netlify environment variables. The sender must belong to the verified domain.
4. Remove obsolete `EMAIL_USER`, `EMAIL_PASS`, `SMTP_USER`, `SMTP_PASS`, `SMTP_HOST`, and `SMTP_FROM` variables from Netlify; the app now sends mail through Resend.
5. Add `SECRETS_SCAN_OMIT_KEYS` in Netlify (including non-secret public keys like the public app URL and default moderator email) so Netlify's secrets scanner does not flag public values in the build output.
6. Also set `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL` (plus Google OAuth keys if enabled) in Netlify environment variables for authentication.
7. After changing environment variables, trigger a new deploy so the running functions receive the updated values. Never add `RESEND_API_KEY` to `SECRETS_SCAN_OMIT_KEYS`.
