# Frontend — React 19 + Vite + TypeScript + Tailwind v4

## Structure (MVC)

```
frontend/src/
├── views/              # V — route pages
│   ├── HomePage.tsx        # portfolio (/)
│   ├── CvPage.tsx          # CV (/cv)
│   └── admin/
│       ├── AdminLayout.tsx # /admin shell — themed frame (top bar + sidebar)
│       └── routes.tsx      # 15 admin section routes
├── components/
│   ├── portfolio/      # Portfolio.tsx (poora public site, apni CSS ke saath)
│   ├── admin/          # tabs (ConfigTabs, ProjectsTab, CvTab, MessagesTab...)
│   └── ui/             # shadcn-style primitives
├── context/
│   └── SiteContext.tsx # C — data fetch + 15s live polling + SEO title
├── lib/
│   ├── types.ts        # M — shared TypeScript types
│   ├── adminTheme.ts   # getAdminTokens() — admin theme token engine
│   ├── shade.ts        # hex/hsl shade helpers
│   └── utils.ts        # cn()
└── index.css           # Tailwind v4 + admin token styles
```

## Admin Theme System

- **Single source of truth**: `config.theme.acc` (sidebar ke "Theme Colors" picker se)
- `getAdminTokens(hex, mode)` — tokens banata hai:
  - `--admin-accent` (selected color), `--admin-accent-dark` (~16% darker)
  - `--admin-accent-fg` (WCAG 4.5:1 ke hisaab se auto white/dark)
  - `--admin-fg-muted` (65%), `--admin-fg-soft` (88%), `--admin-hover` (12%),
    `--admin-active` (20%), `--admin-badge` (22%)
- Top bar + sidebar + primary buttons — sab isi accent se colored
- Tokens localStorage me persist hote hain; `index.html` ke inline script se
  first paint se pehle apply — purane color ka flash nahi hota

## Run

```bash
bunx vite --port 3000   # /api proxy → http://localhost:5001
```
