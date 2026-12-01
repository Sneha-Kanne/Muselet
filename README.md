# Muselet

<h3 align="left">Where words find their way into the world.</h3>

<p align="left">
  A literary creation and publishing platform for writing, AI-assisted inspiration, visual storytelling, and sharing creative work.
</p>

---

## Overview

Muselet is a web application that brings writing, creative exploration, visual content creation, and literary publishing together in one platform.

It provides a writing editor for managing drafts, AI-powered tools for generating writing inspiration and analyzing literary content, a carousel editor for creating visual content, and reading pages for publishing and sharing written work.

The application also includes mood-based music recommendations, ambient soundscapes, a template gallery, writer profiles, collections, and analytics for published works.

---

## Features

### 1. Writing Studio

A dedicated editor for creating and managing written content.

- Create and edit poems, stories, quotes, and notes.
- Organize drafts into folders.
- Automatically save draft changes.
- Customize font family, font size, font weight, text color, and background color.
- Adjust text alignment, line height, and letter spacing.
- Use Focus Mode for distraction-free writing.
- View and restore previous draft versions.
- Archive drafts.

### 2. AI Inspiration Studio

Generates creative ideas based on a user-provided seed.

Four inspiration categories are available:

- Emotion
- Scene
- Phrase
- Object

The generated results include:

- Writing prompts.
- Character ideas with traits, conflicts, and backstories.
- Color palettes with hexadecimal color values.
- Book recommendations with Goodreads links.
- Movie recommendations with IMDb links.
- Song recommendations with Spotify links.

Users can save generated inspiration to their personal collection.

### 3. AI Writing Analysis

Analyzes a selected writing draft using the Gemini API.

The analysis provides:

- Emotional tone.
- Primary themes.
- Imagery.
- Memorable lines extracted from the supplied text.
- Constructive feedback.

### 4. Mood & Music Studio

Generates mood-based recommendations using writing excerpts, themes, or emotional descriptions.

Features include:

- Mood identification.
- Mood tags.
- Song recommendations.
- Spotify links.
- Caption generation in different styles:
  - Short and minimalist.
  - Reflective and long-form.
  - Aesthetic and abstract.
- Hashtag generation.
- Ambient soundscape playback.
- Volume and mute controls.

The ambient soundscapes are generated programmatically in the browser rather than streamed from external audio services.

Available ambient tracks include:

- Window Rain
- Felt Piano
- Hearth Crackles
- Distant Tide
- Forest Canopy

### 5. Carousel Studio

A visual editor for creating carousel designs from written content.

Features include:

- AI-assisted manuscript-to-slide splitting.
- Slide creation, duplication, deletion, and reordering.
- Editable text and graphic elements.
- Background customization.
- Image uploads.
- Typography and layout customization.
- Preset selection.
- Slide filmstrip and grid overview.
- Undo and redo.
- Zoom controls.
- Safe-zone guides.
- Custom canvas dimensions.
- Save and load carousel designs.
- Save designs as reusable templates.

**Export formats:**

- PNG
- JPEG
- PDF
- ZIP containing exported slides

The export interface also includes QR-code functionality.

### 6. Template Gallery

A gallery for browsing and managing carousel templates.

- Browse community templates.
- View personal templates.
- Filter templates by category.
- Like and unlike templates.
- Create reusable templates from carousel designs.
- Load templates into the Carousel Studio.

### 7. Reading Pages

Allows users to publish written work as individual reading pages.

- Publish poems, stories, and quotes.
- Edit and unpublish existing works.
- Customize reading themes.
- Configure ambient audio.
- Set publication visibility:
  - Public
  - Unlisted
  - Private
- Access published works through shareable reading URLs.

Published reading pages also support reader interactions:

- Highlight lines from published writing.
- Generate quote cards from selected text.
- Play ambient soundscapes.
- Access Spotify soundtrack embeds where available.

### 8. Writer Space

A personal workspace for managing writer profiles and published content.

- Edit writer profile information.
- Manage profile images and banners.
- Add a tagline and biography.
- Manage social links.
- View published works.
- Feature selected works.
- Create and manage collections.
- Configure collection visibility.
- Manage personal templates.

Public author profiles display published works and public collections.

### 9. Creator Analytics

Displays engagement information associated with published works.

The analytics dashboard includes:

- Total page views.
- Unique signed-in readers (distinct profile IDs; anonymous views count toward total views, not this metric).
- Total reader highlights.
- Quote-card sharing activity.
- Published work view counts.
- Reader-highlighted passages.

### 10. Progressive Web App

Muselet includes Progressive Web App functionality.

The repository contains:

- Web app manifest.
- Application icons.
- Maskable PWA icon.
- Service worker.
- Offline fallback page.
- Installation prompt handling.
- Online/offline status handling.

---

## Technology Stack

| Category | Technology |
|---|---|
| Frontend | React 19 |
| Language | TypeScript |
| Build Tool | Vite 8 |
| Styling | Tailwind CSS 4, CSS |
| Backend | Node.js, Express 4 |
| AI Integration | Google Gemini API |
| AI SDK | Google GenAI SDK |
| Database | Supabase PostgreSQL |
| Authentication | Supabase Auth |
| Storage | Supabase Storage |
| Routing | React Router 7 |
| State Management | Zustand |
| UI Icons | Lucide React |
| Animations | Motion |
| Form Handling | React Hook Form |
| Validation | Zod |
| Carousel Export | html-to-image, jsPDF, JSZip |
| File Downloads | FileSaver |
| QR Codes | qrcode |
| Drag and Resize | react-rnd |
| Color Editing | react-color |

---

## Project Architecture

Muselet uses a React frontend with an Express backend.

**Frontend**

The React application handles the user interface, navigation, authentication context, writing editor, carousel editor, publishing interface, and application state.

**Backend**

The Express server handles AI API requests, request validation, response processing, rate limiting, caching, Gemini connectivity checks, and page-view recording.

**AI Integration**

The Google Gemini API is accessed through the Google GenAI SDK. AI-related operations are implemented in separate modules for inspiration, writing analysis, and carousel slide generation.

**Database and Authentication**

Supabase provides PostgreSQL database functionality, authentication, and storage.

---

## Project Structure

```text
Muselet/
├── public/                 # logo, icons (PWA), manifest, service worker, offline page
│   ├── icon.svg
│   ├── logo.svg
│   ├── manifest.json
│   ├── offline.html
│   ├── sw.js
│   ├── apple-touch-icon.png
│   ├── pwa-192x192.png
│   ├── pwa-512x512.png
│   └── pwa-maskable-512x512.png
├── server/
│   ├── app.ts             # Express API
│   └── lib/
│       ├── gemini.ts      # Gemini client + retry + model fallback
│       ├── mediaEnricher.ts
│       └── supabaseServer.ts
├── src/
│   ├── components/        # brand, ui, layout, auth, pwa, features/*
│   ├── contexts/
│   ├── hooks/
│   ├── lib/
│   │   ├── ai/            # inspire, analyze, splitSlides
│   │   ├── audio/
│   │   ├── carousel/
│   │   ├── editor/
│   │   ├── fonts.ts
│   │   ├── reading/
│   │   ├── supabase/
│   │   └── utils/
│   ├── pages/             # app, auth, public
│   ├── stores/            # zustand
│   ├── types/
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── .env.example
├── index.html
├── package.json
├── server.ts
├── tsconfig.json
└── vite.config.ts
```

---

## Getting Started

### Prerequisites

- Node.js 20.19–20.x or 22.12+ for Vite development/build. To run the locked Vitest/jsdom test suite, use Node.js 22.13–22.x, 24.x, or 26+.
- npm
- A Supabase project
- A Google Gemini API key

### 1. Clone the Repository

```bash
git clone https://github.com/Sneha-Kanne/Muselet.git
```

### 2. Navigate to the Project Directory

```bash
cd Muselet
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the project root and configure the following variables:

```env
GEMINI_API_KEY=your_gemini_api_key

VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

The server also accepts an optional `PORT` environment variable. If it is not set, the server listens on port `3000`.

These variables correspond to entries in the repository's `.env.example` file. That file also describes `APP_URL` as an application URL, but the current application source does not read it; setting it has no effect.

The `.env.example` file also contains optional variables:

```env
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
SPOTIFY_CLIENT_ID=
SPOTIFY_CLIENT_SECRET=
```

- `SUPABASE_URL` is an optional server alias for `VITE_SUPABASE_URL`; the server page-view recorder accepts either name.
- `SUPABASE_SERVICE_ROLE_KEY` is used for server-side page-view recording. The server falls back to the Supabase anonymous key when it is not supplied.
- `SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET` are present in `.env.example` but are not referenced by the current application code.

**Environment variable descriptions:**

| Variable | Description |
|---|---|
| `GEMINI_API_KEY` | API key used for Google Gemini requests. |
| `APP_URL` | Listed in `.env.example`, but not referenced by current application code. |
| `VITE_SUPABASE_URL` | Supabase project URL. |
| `VITE_SUPABASE_ANON_KEY` | Supabase client key. |
| `PORT` | Optional HTTP port for the Express server. Defaults to `3000`. |
| `SUPABASE_URL` | Optional server alias for `VITE_SUPABASE_URL` in page-view recording. |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional server-side key for page-view recording. |
| `SPOTIFY_CLIENT_ID` | Optional placeholder present in `.env.example`; not used by current code. |
| `SPOTIFY_CLIENT_SECRET` | Optional placeholder present in `.env.example`; not used by current code. |

Do not expose service-role credentials in frontend code or commit secret keys to the repository.

### 5. Configure Supabase

The project includes a database schema at:

```text
src/lib/supabase/schema.sql
```

To configure the database:

1. Open your Supabase project.
2. Navigate to the SQL Editor.
3. Open the repository's `schema.sql` file.
4. Copy and execute its SQL statements.

The schema defines the application's tables for:

- Profiles
- Drafts
- Draft versions
- Folders
- Published works
- Collections
- Collection items
- Saved inspiration
- Carousel designs
- Templates
- Template likes
- Page views
- Line highlights
- Quote shares

The schema also creates the `carousel-assets` and `template-previews` storage buckets with their associated storage policies.

Avatar uploads used by onboarding and Writer Space are stored in the `carousel-assets` bucket under an `avatars/` path prefix; no separate `avatars` bucket is created by the supplied SQL schema.

### 6. Start the Development Server

```bash
npm run dev
```

Open the application at:

```text
http://localhost:3000
```

The development script starts the Express server with Vite middleware.

---

## Available Scripts

The following commands are defined in `package.json`.

| Command | Description |
|---|---|
| `npm install` | Installs project dependencies. |
| `npm run dev` | Starts the development server. |
| `npm run build` | Builds the frontend (Vite) **and** the Express API bundle (`api/index.js`). |
| `npm run build:api` | Builds only the Express API bundle (`api/index.js`). |
| `npm start` | Starts the Express server in production mode using the built `dist` output. |
| `npm run preview` | Runs Vite's production build preview. |
| `npm run lint` | Runs TypeScript type checking using `tsc --noEmit`. |
| `npm test` | Runs the Vitest test suite. |
| `npm run test:watch` | Runs Vitest in watch mode. |
| `npm run clean` | Removes the `dist` directory and `server.js` if present. |

### Production Build

```bash
npm run build
```

Start the Express server:

```bash
npm start
```

The production server serves the generated frontend from the `dist` directory.

---

## API Endpoints

The Express backend defines the following API endpoints.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/ai-health` | Checks Gemini API connectivity. |
| POST | `/api/inspire` | Generates writing inspiration. |
| POST | `/api/analyze` | Analyzes written content. |
| POST | `/api/mood` | Generates mood and music recommendations. |
| POST | `/api/mood-captions` | Handles mood and caption generation. |
| POST | `/api/split-slides` | Splits manuscript text into carousel slides. |
| POST | `/api/log-view` | Records reading-page views. |

AI request payloads are validated using Zod schemas.

The server also implements:

- IP-based rate limiting for AI endpoints.
- In-memory response caching with a 10-minute TTL.
- Gemini model fallback handling.
- Error handling for AI requests.

---

## Application Routes

| Route | Page |
|---|---|
| `/` | Landing Page |
| `/auth/signup` | Sign Up |
| `/auth/signin` | Sign In |
| `/onboarding` | Writer Onboarding |
| `/dashboard` | Dashboard |
| `/studio/writing` | Writing Studio |
| `/studio/writing/:id` | Edit a Draft |
| `/studio/inspiration` | Inspiration Studio |
| `/studio/analysis` | Writing Analysis |
| `/studio/analysis/:id` | Analyze a Selected Draft |
| `/studio/carousel` | Carousel Studio |
| `/studio/carousel/:draftId` | Carousel Studio for a Draft |
| `/studio/mood` | Mood & Music Studio |
| `/templates` | Template Gallery |
| `/gallery` | Redirects to Template Gallery |
| `/reading` | Reading Pages |
| `/reading-pages` | Reading Pages (alias) |
| `/space` | Writer Space |
| `/writer-space` | Writer Space (alias) |
| `/analytics` | Creator Analytics |
| `/settings` | Settings |
| `/read/:username/:slug` | Public Reading Page |
| `/:username` | Public Author Profile |

The application uses protected routes for authenticated workspace pages and separate routes for public reading pages and author profiles.

---

## Database

Muselet uses Supabase PostgreSQL for application data.

The database schema is maintained in:

```text
src/lib/supabase/schema.sql
```

The main database tables are:

| Table | Description |
|---|---|
| `profiles` | User profile information. |
| `drafts` | Writing drafts. |
| `draft_versions` | Draft version history. |
| `folders` | Draft folders. |
| `published_works` | Published writing. |
| `collections` | Writer collections. |
| `collection_items` | Works added to collections. |
| `inspiration_saves` | Saved inspiration items. |
| `carousel_designs` | Saved carousel designs. |
| `templates` | Carousel templates. |
| `template_likes` | Template likes. |
| `page_views` | Reading-page view records. |
| `line_highlights` | Highlighted text from published works. |
| `quote_shares` | Quote-card sharing records. |

---

## User Interface

The application uses a literary visual design with typography-focused layouts, paper-inspired surfaces, and light and dark appearance modes.

The application theme toggle supports the following appearances:

- Parchment
- Oxblood Noir

The application also includes reusable interface components, animated transitions, loading states, notifications, a command palette, and keyboard shortcuts.

---

## Testing

The project uses Vitest with React Testing Library.

Run the test suite:

```bash
npm test
```

Run tests in watch mode:

```bash
npm run test:watch
```

Run TypeScript type checking:

```bash
npm run lint
```

---

## License

This project is licensed under the MIT License. See `LICENSE` for details.

<p align="center">
  <strong>Muselet</strong>
  <br />
  <em>Where every unfinished thought finds a place to begin.</em>
</p>
