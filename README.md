# Sezhiyam Foundation - Official Website & Admin Panel

A comprehensive, state-of-the-art replication of [Sezhiyam Foundation](https://sezhiyam-foundation.web.app/) with full design fidelity, identical theme colors, typography, media assets, and a **complete Admin Panel**.

---

## 🔐 Admin Panel Credentials

- **Portal URL**: [http://localhost:3000/admin.html](http://localhost:3000/admin.html)
- **Email ID**: `sezhiyamfoundation@gmail.com`
- **Password**: `Sezhiyam@2026`

---

## 🖥️ Admin Panel Features & Structure

The Admin Panel features a modern floating sidebar layout with 9 operational modules:

### 1. 📁 Projects Management (Reference UI Replica)
- **Exact Visual Match**: Cover photo preview, Title with Wing category, Date, Status badges (`Ongoing` in orange, `Completed` in green), Beneficiaries count, Funds Used (in ₹), `Live` status badge, and Action buttons (Edit & Delete).
- **Search Bar**: Real-time filtering across titles, wings, status, and dates.
- **+ Add Project Modal**: Form to add new initiatives with custom cover photo, title, wing category, date, beneficiaries, funds used, and status.
- **Edit & Delete**: Full in-browser persistence using `localStorage`.

### 2. 📊 Executive Overview
- **Metric Cards**: Total Beneficiaries (8,150+), Funds Deployed (₹23.40 Lakhs), Active Projects (6), Active Volunteers (85+).
- **Recent Milestones & Activity Feed**: Field updates from the health, education, and relief wings.
- **Quick Administrator Actions**: Direct shortcuts to project tools and live editing.

### 3. 💖 NALAM Fest Management
- Dedicated control for annual flagship community health and wellness festival editions (NALAM 2024 & NALAM 2025).
- Track participating doctors, medical screenings, and patient wellness metrics.

### 4. 👥 Team Directory Management
- Visual directory of all 11 core leadership members (President, VP, General Secretary, Treasurer, Coordinators).
- Displays member photos, designations, and wings.

### 5. 📰 News & Press Releases
- News feed and announcements publisher for official dispatches and field milestones.

### 6. 📍 Operational Locations
- Regional hubs overview:
  - **Tambaram & Chennai HQ**: Primary Coordination Hub
  - **Kanchipuram & Tiruvallur**: Rural Education & Water Purification Field Operations
  - **Madurai & Kallikudi**: Village Environmental & Afforestation Center

### 7. ✉️ Citizen Enquiries & Volunteers
- Live table of received volunteer sign-ups and contact requests.
- Filter by status (`Verified`, `Under Review`).
- **Export to CSV**: Download volunteer data in spreadsheet format.

### 8. 🛡️ Audit & Transparency Reports
- Download links for certified Annual Audit Reports (FY 2024-2025), official 80G Tax Exemption Certificates, and Impact Metrics workbooks.

### 9. ⚙️ Organization Settings
- Quick editor for official phone number (`+91 63825 60775`), official email (`sezhiyamfoundation@gmail.com`), UPI handle (`sezhiyamfoundation@sbi`), and announcement banner text.

### 10. 🚪 Sign Out
- One-click secure sign out that clears session state and returns to the authentication portal.

---

## 🌐 Public Website Pages

1. **[index.html](file:///c:/Users/surhe/Downloads/Sezhiyam%20New/index.html)**: Main landing page with:
   - Luxury intro preloader animation
   - Sticky announcement bar & navigation with mobile drawer
   - Hero section with ethical pillars
   - About Us & animated stat counters
   - Interactive Where We Work regional explorer
   - Timeline of milestones
   - Journey & Impact grid with category filters and search
   - Organizational Wings switcher (Education, Women, Health, Youth)
   - Team & Leadership cards
   - NALAM Fest spotlight
   - Multi-step Donation modal (UPI, QR, Bank details)
   - Volunteer registration modal
   - Full-screen photo lightbox with keyboard & gesture navigation
2. **[gallery.html](file:///c:/Users/surhe/Downloads/Sezhiyam%20New/gallery.html)**: Photographic impact gallery with category filters and slideshow.

---

## 🚀 How to Run Locally

The server is already running on port **3000**:
- **Public Site**: [http://localhost:3000](http://localhost:3000)
- **Gallery**: [http://localhost:3000/gallery.html](http://localhost:3000/gallery.html)
- **Admin Panel**: [http://localhost:3000/admin.html](http://localhost:3000/admin.html)

To restart the server in any terminal:
```bash
npm start
# or
node server.js
```
