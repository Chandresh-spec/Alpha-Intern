# Alpha Intern

The student side of Alpha Intern V1: the landing page, sign up, log in, dashboard, subjects, learning sheets,
roadmaps and profile. It's a Next.js 15 app in plain JavaScript with one CSS file, and it's frontend only for now.

## Running it

```
npm install
npm run dev
```

Then open http://localhost:3011. If you don't want to sign up, go to /demo and you'll land on a sample student's
dashboard with some progress already filled in.

## How it's put together

The landing page is app/page.js. The logged-in pages live under app/(app), and the layout there sends you back to
the login page if you aren't signed in.

All the content (subjects, topics, sheets, resources and roadmaps) is in app/data/catalog.js. In the real product
this comes from the admin panel, so the file is shaped the way we expect the API to return it.

Accounts and progress are saved in the browser for now, in app/lib/store.js. Each function has a comment saying
which API call should replace it. Login only asks for an email until we decide between passwords and OTP.

The hand-drawn bits on the landing page are plain SVG in app/components/Sketch.js and the notebook in
app/components/NotebookPages.js. Nothing on the site animates. The screenshots in public/screens are real ones
from the app, so retake them if the dashboard or sheet pages change.

## A few decisions we made

You tick each resource yourself, and a sheet is done when everything on it is ticked. A day shows up on the
heatmap if you ticked at least one thing that day. Roadmap steps are done when their sheets are. Resources open in
a new tab.

The older gamified version with XP and pixel characters is on the gamified branch.
