# QueuSC

An enrollment portal for USC students. CIS 2102 final project.

- **Frontend:** React and Vite
- **Backend:** Node.js and Express
- **Database:** MariaDB (MySQL)

## What it does

**Students**
- Sign in, check their enrollment window and downpayment, and advise the courses they'll take.
- Enroll in a block (a fixed schedule) or non-block (a group for each course).
- Download their class schedule, study load and receipt as PDFs.

**Faculty** see the groups they teach and who enrolled in each.

**The registrar** manages:
- courses and the prospectus
- groups, rooms and enrollment windows
- downpayments
- the enrollment line

**Rules the server checks**, so they can't be bypassed from the browser:
- **Prerequisites:** from each student's grades, plus year standing.
- **Load limits:** a 30-unit cap and no time conflicts.
- **Seats:** two students can't take the last seat, because each seat is taken inside a database transaction.
- **Preconditions:** the student's window must be open and their downpayment paid.
- **Enrollment line:** only a set number of students can enroll at once. Everyone else waits in line and gets a turn in order.

## Try the demo

**https://matthewgolez.github.io/queusc-mockup/**

The demo has the same app, data and rules, but needs no server. The API runs inside your browser (`src/demo/server.js`), so:
- Every account's password is `queusc2026`.
- Changes are saved only in your browser. "Reset demo data" on the sign-in page starts over.
- Open a second tab to sign in as someone else at the same time, for example to try the enrollment line.

Every push to `main` publishes it with `npm run build:demo`. The real version, with the database, runs on DCISM (below).

## Sample accounts

Every account uses the `SEED_PASSWORD` from `.env`.

| Account | Email |
| --- | --- |
| Caroline Gobonseng (student, downpayment not yet paid) | 25100872@usc.edu.ph |
| Sebastian Subang (student, downpayment not yet paid) | 25100916@usc.edu.ph |
| Matthew Golez (student, paid) | 22103502@usc.edu.ph |
| Chris Ray Belarmino (faculty) | chrisray.belarmino@usc.edu.ph |
| Registrar | registrar@usc.edu.ph |

## Run it on your computer (with the real backend)

This runs the full app with the server and a MariaDB database, without DCISM. These steps are for Windows with XAMPP. Mac and Linux work the same way with MariaDB or MySQL.

1. **Install** [Node.js](https://nodejs.org) (the LTS version) and [XAMPP](https://www.apachefriends.org).
2. **Start the database.** Open the XAMPP Control Panel and click **Start** next to **MySQL**. XAMPP's MySQL is MariaDB, the same database DCISM uses.
3. **Get the code.** On GitHub, click **Code**, then **Download ZIP**, and unzip it. Or run `git clone https://github.com/MatthewGolez/queusc-mockup.git`.
4. **Install packages.** Open a terminal (Command Prompt or PowerShell) in that folder and run:
   ```bash
   npm install
   copy .env.example .env
   ```
   On Mac or Linux, use `cp .env.example .env`.
5. **Fill in `.env`.** Open it in Notepad and set:
   ```
   DB_NAME=queusc
   DB_USER=root
   DB_PASSWORD=
   SEED_PASSWORD=pick-any-password
   ```
   XAMPP's `root` user has no password, so leave `DB_PASSWORD` empty. `SEED_PASSWORD` becomes every sample account's password, and it needs 8 characters or more.
6. **Set up and start:**
   ```bash
   npm run db:setup
   npm run build
   npm start
   ```
   `db:setup` creates the `queusc` database and loads the sample data.
7. **Open** http://localhost:3000 and sign in with any sample account and your `SEED_PASSWORD`.

To sign in as two people at once, use a normal window and a private window.

Other useful commands:
- `npm run db:setup -- --reset` starts over with fresh sample data.
- To see the data, start **Apache** in XAMPP too, then open http://localhost/phpmyadmin.
- When changing code, run `npm run dev:server` and `npm run dev` in two terminals. That reloads changes automatically.

## Deploy on the DCISM server

This follows the DCISM guides: Git deploy, PM2 and the MySQL/MariaDB connection guide.

1. On **webadmin.dcism.org**:
   - Create a subdomain, for example `queusc`. Its folder is `~/queusc`.
   - Create a MariaDB database, and note its name/username and password.
   - Note the port assigned to your app.
2. Connect over SSH, then sign in to GitHub once with `gh auth login` (choose HTTPS, and answer Yes to authenticating Git).
3. Clone the project into the subdomain folder:
   ```bash
   cd ~/queusc
   ls -A                                     # must be empty; remove any placeholder files first
   gh repo clone MatthewGolez/queusc-mockup .
   ```
4. Create `.env` and fill it in with your database details, port and a sample password:
   ```bash
   cp .env.example .env
   nano .env
   ```
5. Install, build, and set up the database:
   ```bash
   npm ci
   npm run build
   npm run db:setup
   ```
6. Start it with PM2. Replace 4000 with your assigned port.
   ```bash
   pm2 start server/index.js --name queusc -- -p 4000
   pm2 save
   ```
7. Open `https://queusc.dcism.org`.
8. Check that `https://queusc.dcism.org/.env` shows "Not found". If it downloads a file instead, the subdomain isn't pointing at the app yet. Stop and fix that in the subdomain settings.

### Updating after you push changes

```bash
cd ~/queusc
git pull
npm ci
npm run build
pm2 restart queusc
```

Use `pm2 logs queusc` to see errors.

## Project structure

```
server/
  index.js        starts the server (port from -p, or PORT in .env)
  app.js          Express app: /api routes, serves the built React app
  auth.js         passwords (scrypt), sessions, roles, sign-in limits
  student.js      catalog, advising, enrollment line, seats, enrolling
  staff.js        faculty class lists, registrar tools
  db.js           MariaDB connection pool
  schema.sql      the tables
  setup.js        creates the tables and loads the sample data
  seed-data.js    sample students, BS Information Systems prospectus, groups, blocks
src/
  App.jsx         routes
  components/     layout (sidebar, session checks), timetable, seats, icons
  pages/          one component per page
  state/          sign-in, enrollment data and state, toasts
  lib/            API calls, schedule helpers, enrollment rules, PDFs (jsPDF)
  demo/server.js  in-browser stand-in for the API, used only by the GitHub Pages demo
  styles.css      all styles
```
