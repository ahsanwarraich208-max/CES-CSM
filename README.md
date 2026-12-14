# CES Community Engagement Society

The Community Engagement Society website for GIFT University, with a public site and a protected admin area. MongoDB Atlas is the only database provider used by the app.

## Create your MongoDB database

1. Open the official [MongoDB Atlas registration page](https://www.mongodb.com/cloud/atlas/register) and create/sign in to your MongoDB account.
2. Create a project and create a free shared cluster. Atlas configures the replica set required by Prisma.
3. In **Security → Database Access**, create a database user and save its password privately.
4. In **Security → Network Access**, add your current IP address so your computer can reach the cluster. Avoid allowing access from every IP address unless you understand the security tradeoff.
5. Open **Database → Connect → Drivers**, select Node.js, and copy the connection string. Replace `<password>` with the database user's password (URL-encode special characters), and add the database name `ces_csm` before the query string. It should look like:

   ```text
   mongodb+srv://USERNAME:PASSWORD@cluster-name.example.mongodb.net/ces_csm?retryWrites=true&w=majority
   ```

6. Copy the project environment template and edit `.env` in the project root:

   ```powershell
   Copy-Item .env.example .env
   ```

   Set `MONGODB_URI` to the Atlas string. Set `INITIAL_ADMIN_PASSWORD` for the legacy seeded accounts and `SUPERADMIN_PASSWORD` to the requested 11-character password (or a stronger unique password) for the `superadmin` account. Generate `SESSION_SECRET` locally:

   ```powershell
   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
   ```

   Paste the generated value into `.env`. Never share or commit `.env` or the MongoDB URI.

## Set up and run

Requirements: Node.js 20.9 or later.

```powershell
npm install
npm run db:generate
npm run db:push
npm run db:super-admin
npm run db:seed
npm run db:default-admin-permissions
npm run db:team-leaders
npm run db:home-content
npm run db:page-media
npm run dev:local
```

Open [http://localhost:3000](http://localhost:3000). `dev:local` runs the full site, including admin and database-backed features, and requires a reachable, initialized MongoDB database. If you only need a public-site preview without MongoDB, run `npm run dev:demo`; it uses sample content and disables admin sign-in and database changes.

`db:push` creates/updates collections and indexes from the Prisma schema; MongoDB does not use Prisma SQL migration files. `db:super-admin` safely creates or resets only the Super Admin account and can be used on an existing database. Run the full seed once for a fresh database; it initializes event records, roster members, timetable slots, and legacy admin accounts. `db:team-leaders` adds the separate Patron and Supervisor profiles used by the public roster; it is safe to run on an existing database.

`db:default-admin-permissions` grants all module permissions, including page-media access, to `superadmin`, Muhammad Ahsan, Hafsa Talib, and Sana. It removes only page-media permissions from Wahaj Dar and Areeba Manzoor, preserving any of their other permissions. Run it after seeding or when applying the default access policy; later Super Admin permission changes are preserved by the normal seed.

Seeded administrator usernames:

- superadmin (set `SUPERADMIN_PASSWORD` privately)
- Muhammad Ahsan
- Hafsa Talib
- Sana
- Wahaj Dar
- Areeba Manzoor

The legacy accounts use `INITIAL_ADMIN_PASSWORD`; the Super Admin uses `SUPERADMIN_PASSWORD`. Passwords are read only during seeding and the database stores bcrypt hashes. Never hardcode credentials or commit `.env`. Use the Super Admin's Admin Accounts tab to create and manage limited-access accounts.

## Admin and data

- `/admin` — protected shared CMS with Super Admin account management and granular module permissions, the public Website Event Editor, a private Event Calendar, Home/About/Achievements media tools, homepage/gallery editing, applications, timetable tools, team roster, grouped responsibilities, and Excel resources.
- Timetable data is private to authenticated admins; the public `/timetable` page has been removed.
- Event descriptions support a formatting toolbar and preview for headings, bold, italic, links, and lists.
- `/team` — reads the Patron, Supervisor, and member roster from MongoDB so admin changes appear without a redeploy.
- `/events` — reads event records from MongoDB and renders event detail pages with event descriptions and photo/video galleries.
- Join CES applications are saved to MongoDB and appear in the admin Applications section. Contact messages are composed in WhatsApp and are not stored or emailed by the site.

Admin changes are stored centrally in MongoDB and are shared across admin accounts. Internal calendar documents and responsibility files are stored byte-for-byte as Base64 data URLs in MongoDB for this prototype (maximum 8 MB each); private file links require the relevant read permission. Team, event, and page-media tools accept small photo/video uploads stored as data URLs in MongoDB (maximum 2 MB for portraits/covers/posters, 4 MB for gallery/page/event images, and 6 MB for videos) and served to public pages via `/api/public-media/...` with HTTP range and cache headers. Existing Home, About, and Achievements media is included in the initial seed and is editable in the corresponding page-media tabs; `npm run db:page-media` is a one-time, non-destructive initializer that preserves later CMS edits and deletions. Home media has placements for the hero, story videos, involvement image, and gallery; video posters and story-section copy are editable. Deleting a database-managed asset removes it from its public placement without restoring the static preview. For a production launch with larger media, use an object-storage service such as Vercel Blob and store only its URL in MongoDB.

The seeded homepage hero video is a Mixkit stock clip, served from Mixkit's CDN under its free stock video license: [university campus video](https://mixkit.co/free-stock-video/students-walking-on-a-university-campus-4519/). The hero honors reduced-motion preferences.

The full seed is intended for first-time setup. It recreates initial roster, timetable, and responsibility data if run again; back up admin-edited data before reseeding. The separate `db:super-admin` command only updates the Super Admin account. The `db:team-leaders` command only inserts missing Patron/Supervisor records. `db:home-content` creates homepage statistics and gallery records only when those collections are empty.

## Deploy

1. Create a private GitHub repository in the correct account and push the project. `.env` and local Excel exports are ignored; keep database credentials out of GitHub.
2. Import the repository into Vercel. Add `MONGODB_URI` and a unique, random `SESSION_SECRET` (at least 32 characters) as environment variables before deploying. `INITIAL_ADMIN_PASSWORD` and `SUPERADMIN_PASSWORD` are only used by local seed scripts and should not be added to GitHub.
3. In Atlas Network Access, allow connections from the deployment. Prefer a Vercel static egress IP or a secured network policy where available; review the security implications before allowing all IP addresses.
4. For a new database, run `npx prisma db push` and the initial seed once against the intended Atlas database. For an existing database, back it up first and do not rerun the destructive seed just to deploy; it can recreate admin-edited records.
5. Test sign-in, permissions, uploads, downloads, imports and exports on a preview deployment before making it public.

### Vercel file-size limitation

Vercel normally limits function requests to 4.5 MB. Admin file uploads are therefore split into 1 MB requests and temporarily stored in MongoDB under the signed-in account before the existing save action runs. Each feature's existing file-size limit still applies (up to 8 MB); this does not enable unlimited uploads. Temporary uploads expire after one hour and are cleaned up during later uploads. If saving fails, select the file again. This uses the existing database, so database storage quotas and traffic still apply.

Uploaded public photos and videos are stored in MongoDB and served separately through `/api/public-media/...` (with 2 MB byte-range streaming for videos and cache headers) so page HTML/RSC payloads stay small on Vercel. For larger media libraries or heavier traffic, direct object storage such as Vercel Blob would be a more scalable production option. Test uploads, media playback, and public pages on a Vercel preview before launch.

Private admin documents are downloaded in authorized 2 MB ranges when clicked in the admin interface. Existing files remain in MongoDB; each range request checks the user's permissions. Verify this on the deployed site, including PDFs and spreadsheets. Direct access to the original file URL without the admin interface may still hit Vercel's response limit for large files.

## Scripts

- `npm run dev` — local development server
- `npm run dev:local` — full local site, bound to localhost:3000
- `npm run dev:demo` — public preview using sample content without database access
- `npm run build` — production build
- `npm run start` — production server
- `npm run lint` — ESLint
- `npm run db:generate` — generate Prisma Client
- `npm run db:push` — sync Prisma schema to MongoDB
- `npm run db:seed` — seed initial CMS data and legacy accounts
- `npm run db:super-admin` — create/reset only the Super Admin account
- `npm run db:default-admin-permissions` — grant initial full module access to the three designated admins
- `npm run db:team-leaders` — add missing Patron/Supervisor roster records without reseeding other content
- `npm run db:home-content` — add default homepage stats and gallery media only when the corresponding collections are empty
- `npm run db:page-media` — add missing default Home, About, and Achievements media plus story-section copy without overwriting edits

Prototype event text, imagery, and contact information should be reviewed by CES/CSM before public launch.
