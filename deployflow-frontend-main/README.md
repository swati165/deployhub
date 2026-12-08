# 🚀 DeployFlow — Production-Ready Automated Deployment System

A modern, full-featured DevOps SaaS dashboard for managing deployments, monitoring infrastructure, and streaming live logs — inspired by Vercel, Railway, GitHub, and Grafana.

> Final Year Project | Frontend built with React 19 + Vite + Tailwind CSS

---

## ✨ Features

- 🔐 **Authentication** — API-backed sign-up and sign-in with session persistence
- 📊 **Dashboard** — Real-time stats, deployment history charts, recent activity
- 📁 **Projects Management** — Searchable/filterable project grid with detailed views
- 🚀 **Deployment Tracking** — Full deployment history with status filters
- 📟 **Live Log Streaming** — Terminal-style log viewer with real-time simulation
- 📈 **Infrastructure Monitoring** — CPU/Memory usage charts, Kubernetes-style pod status
- ⚙️ **Settings** — Profile management, notification preferences, API key management
- 🎨 **Modern UI/UX** — Dark theme, glassmorphism, smooth animations, fully responsive

---

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| **React 19** | UI library |
| **Vite** | Build tool & dev server |
| **Tailwind CSS v4** | Utility-first styling |
| **React Router DOM** | Client-side routing |
| **Framer Motion** | Animations & transitions |
| **Recharts** | Data visualization (charts) |
| **Lucide React** | Icon library |
| **Fetch API** | HTTP client for authentication |

---

## 📂 Folder Structure



---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18 or higher recommended)
- npm

### Installation

For a local sign-up/sign-in demo without PostgreSQL, open two terminals from
the repository root:

```bash
# Terminal 1: temporary, loopback-only auth API
cd deployflow-backend-main
npm run dev:auth
```

```bash
# Terminal 2: frontend and same-origin /api proxy
cd deployflow-frontend-main
npm run dev -- --host 127.0.0.1
```

Open `http://127.0.0.1:5173`. The public landing page is `/`, account creation
is `/signup`, and sign-in is `/login`. Keep both processes running while using
the demo. The local auth API uses an in-memory database, so accounts and
sessions are erased when it stops; GitHub integration, customer builds,
execution, and image publishing are disabled.

### Build for Production

```bash
npm run build
```

---

## 🔑 Authentication

Sign-up and sign-in use the DeployHub API. For persistent development or
production, configure the backend with PostgreSQL and its required environment
settings instead of `npm run dev:auth`. New accounts require a password of at
least 12 characters. There is no mock/demo login; the old
`demo@deployflow.app` credentials no longer apply.

---

## 📄 Pages Overview

| Page | Route | Description |
|---|---|---|
| Login | `/login` | Authentication entry point |
| Landing | `/` | Public product introduction |
| Sign up | `/signup` | Create an account through the API |
| Login | `/login` | Authenticate through the API |
| Dashboard | `/app` | Overview stats, charts, recent deployments |
| Projects | `/app/projects` | Grid of all projects with search/filter |
| Project Details | `/app/projects/:id` | Project overview, deployments, env vars, settings |
| Deployments | `/app/deployments` | All deployments across projects |
| Deployment Details | `/app/deployments/:id` | Timeline + build logs for a deployment |
| Logs | `/app/logs` | Live-streaming logs across all services |
| Monitoring | `/app/monitoring` | CPU/Memory charts + pod status |
| Settings | `/app/settings` | Profile, notifications, API keys |

---

## 🔮 Future Enhancements

- [ ] Connect to real backend API (Node.js/Express + PostgreSQL)
- [ ] Real-time logs via WebSocket instead of simulated intervals
- [ ] JWT-based authentication with refresh tokens
- [ ] Role-based access control (RBAC)
- [ ] CI/CD pipeline integration (GitHub Actions / Jenkins webhooks)
- [ ] Dark/Light theme toggle

---

## 👨‍💻 Author

Built as a Final Year DevOps Project — **DeployFlow**

---

## 📝 License

This project is for academic/educational purposes.