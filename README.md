# Edwin Incorporation Web Portal

[![React](https://img.shields.io/badge/React-19.2-blue?logo=react)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8.0-646CFF?logo=vite)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.0-38B2AC?logo=tailwindcss)](https://tailwindcss.com/)
[![Vitest](https://img.shields.io/badge/Vitest-4.1-76E1FE?logo=vitest)](https://vitest.dev/)

A modern, high-performance web platform for **Edwin Incorporation**, providing global research publication support, journal indexing assistance, conference management, editorial services, academic consulting, and institutional support.

---

## 🚀 Key Modules & Features

The portal is designed for multiple academic and professional stakeholders, structured into dedicated directories:

- **🏠 Home & Company Profile**: About Us, Scheduler for Meetings, Careers/Jobs page, and Partnership Programs.
- **🎓 Academicians**: Portal for fellowships, patent registrations, academic awards, book publication support, editorial board membership, and MOOC supports.
- **🏛️ University & College Support**: Institutional memberships, NAAC/NBA assistance, resource person matching, sponsorship support for organizing conferences, and printing proceedings.
- **🔬 R&D & EBI (Research and Development / Editorial Board Integration)**: Plagiarism checkers, API calculators, research grant applications, citation improvement tools, and writing assistance.
- **📚 Educational Services**: Academic news channel, NGO support, UG/PG/PhD program guides, international educational tours, and online learning modules.
- **💼 Editors, NGOs, & Business**: Digital marketing, journal automation (DOIs via Crossref, ISSN allotments, indexing), CSR funding assistant, and customized Android/iOS applications.
- **💳 Payment & Client Care**: FAQ, unified payment checkout options, and a client feedback/complaint box.
- **📸 Media & Press**: Galleries for celebrations/birthdays/conferences, and news releases.

---

## 🛠️ Technology Stack

* **Frontend Framework**: React 19 (using Functional Components & Hooks)
* **Routing**: React Router DOM (v7)
* **Build Tool & Server**: Vite 8
* **Styling**: Tailwind CSS v4 (with modern grid layouts & responsive design)
* **Animations**: Framer Motion
* **Testing Suite**: Vitest, React Testing Library, and jsdom for comprehensive component/page testing
* **SEO**: Built-in dynamic sitemap generation script (`generate-sitemap.cjs`) that automatically updates SEO tags on build

---

## 📁 Directory Structure

```text
edwinnew/
├── .gitignore                      # Workspace-level git ignore rules
├── package.json                    # Root package configuration
├── vite-project/
│   ├── public/                     # Static assets (images, sitemaps, robots.txt)
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/             # Reusable UI elements (Buttons, Floating WhatsApp, SEO Managers)
│   │   │   └── layout/             # Structure components (Navbar, TopBar, Footer)
│   │   ├── pages/                  # Route-based page views
│   │   │   ├── Academicians/
│   │   │   ├── Editors_NGO_Business/
│   │   │   ├── Educational/
│   │   │   ├── Gallery/
│   │   │   ├── Home/
│   │   │   ├── Pay_Now/
│   │   │   ├── RnD_EBI/
│   │   │   └── University_College/
│   │   ├── utils/                  # Helper modules & routing lists
│   │   ├── App.jsx                 # Core App wrapper
│   │   └── router.jsx              # Application router registry
│   ├── eslint.config.js            # Linter configuration
│   ├── generate-sitemap.cjs        # Automated SEO sitemap builder
│   ├── index.html                  # HTML template entry
│   ├── render.yaml                 # Render deployment configuration
│   ├── vite.config.js              # Vite server & tailwind plugin configurations
│   └── vite.config.js.backup       # Backup configuration
```

---

## 💻 Getting Started

### 📋 Prerequisites
Ensure you have [Node.js](https://nodejs.org/) installed (v18+ recommended).

### 🔧 Installation
1. Clone the repository:
   ```bash
   git clone https://github.com/Kaushikrudra/Edwin_Website_Official.git
   cd Edwin_Website_Official
   ```

2. Navigate to the project directory and install dependencies:
   ```bash
   cd vite-project
   npm install
   ```

### 🏃 Running locally
Start the local development server:
```bash
npm run dev
```
Open your browser and navigate to `http://localhost:5173` to view the application.

---

## 🧪 Testing

The codebase includes a fully-configured testing suite using **Vitest** to ensure code reliability across components, utilities, and page routing.

* Run tests once:
  ```bash
  npm run test
  ```
* Run tests in watch/development mode:
  ```bash
  npm run test:watch
  ```
* Run tests with a verbose output report:
  ```bash
  npm run test:report
  ```

---

## 🚀 Building & Deployment

### Build for Production
To build the application for deployment:
```bash
npm run build
```
This script will:
1. Run the `generate-sitemap.cjs` script to create an updated `sitemap.xml` in your public folder.
2. Compile and optimize the project assets into the `dist/` directory.

### Render Deployment
This project is configured for one-click hosting on [Render](https://render.com/). The build settings and redirect patterns are managed in [render.yaml](file:///home/rudra/Documents/edwinnew/vite-project/render.yaml).
