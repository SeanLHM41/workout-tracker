# Workout Tracker

A full-stack app for logging gym workouts and seeing your progress over time. I built the REST API with Node, Express and PostgreSQL, and the phone-friendly web app with React Native and Expo.

## Features

- **Log workouts:** record weight, reps, rest time and a comment for each set, and see what you lifted last time.
- **Repeat a past workout:** start a new one with the previous numbers already filled in.
- **See your progress:** view your best set, a chart of your top weights and recent sessions for any exercise, over a month, three months, a year or all time.
- **Manage exercises:** use the built-in list or add, edit and delete your own, which only you can see.
- **Time your rest:** the timer keeps the right time across tabs and page reloads.
- **Keep unsaved work:** the web app stores sets and notes on the device as you type, in case the phone closes the page.
- **Accounts:** each person logs in and sees only their own workouts. Sign-up can be limited with an invite code.

## Prototypes

I used prototypes to plan the layout and look of the app before building the changes. They show sample workouts, and the finished app differs in places.

### Main screens

This prototype was for working out a clear, consistent style on a phone. Colours show the type of workout: lime for push, blue for pull and orange for legs.

![Prototype of the Today, Logging sets, One workout and Progress screens](docs/prototype-main.png)

- **Today:** start a workout and see your week, last session and personal bests.
- **Logging sets:** enter weight, reps and rest, then tick off each set.
- **One workout:** look back at the time, total weight and sets from a past session.
- **Progress:** follow how your top weight for an exercise changes over time.

### Repeating a workout

This prototype was for planning how to repeat a past workout without typing everything in again.

![Prototype of the Today, Start workout and Your new workout screens for repeating a workout](docs/prototype-repeat.png)

- **Today:** repeat the workout you did on the same day last week.
- **Start workout:** choose a recent push, pull or leg day to repeat, or start a new one.
- **Your new workout:** last time's numbers are filled in, so you only change what's different.

## Built with

| Part | Tools |
| --- | --- |
| App | React Native, React Native Web, Expo Router |
| API | Node.js, Express 5 |
| Database | PostgreSQL, using SQL through `pg` |
| Hosting | Vercel, with the database on Neon |

## What I worked on

- **API structure:** routes, controllers and models are kept separate, with shared error handling and input validation.
- **Database design:** tables for users, sessions, exercises, workouts and sets, with constraints that reject invalid data. Summaries, personal bests and progress are calculated in SQL.
- **Login security:** passwords are hashed with scrypt, only hashes of session tokens are stored, and login and sign-up attempts are rate limited.
- **Speed:** pages you have already visited appear instantly while fresh data loads.

## Run it locally

You need Node.js and PostgreSQL.

1. Create the database. The schema includes a starter list of exercises.

   ```sh
   createdb workout_tracker
   psql workout_tracker -v ON_ERROR_STOP=1 -f server/db/schema.sql
   ```

2. Create `server/.env`, changing the connection string to match your PostgreSQL setup:

   ```
   DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/workout_tracker
   ```

3. Start the API on port 3000:

   ```sh
   cd server
   npm install
   npm run dev
   ```

4. In a second terminal, start the web app, then open http://localhost:8081:

   ```sh
   cd client
   npm install
   npm run web
   ```

### Optional settings

| Variable | Where | What it does |
| --- | --- | --- |
| `PORT` | server | Port for the API (default `3000`) |
| `CLIENT_ORIGIN` | server | Web address allowed to call the API (default `http://localhost:8081`) |
| `INVITE_CODE` | server | Requires this code to sign up |
| `EXPO_PUBLIC_API_URL` | client | Address of the API, needed when it isn't running locally |

## API

Everything except `/health`, `/auth/options`, `/auth/register` and `/auth/login` needs an `Authorization: Bearer <token>` header.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | Check the API and database |
| GET | `/auth/options` | Check whether sign-up needs an invite code |
| POST | `/auth/register`, `/auth/login`, `/auth/logout` | Sign up, log in, log out |
| GET | `/auth/me` | Get the logged-in user |
| GET, POST | `/exercises` | List or add exercises |
| GET, PATCH, DELETE | `/exercises/:id` | View an exercise, or edit or delete your own |
| GET | `/exercises/personal-bests` | Heaviest set for each exercise |
| GET | `/exercises/:id/progress` | Past sessions for one exercise |
| GET, POST | `/workouts` | List or start workouts |
| GET, PATCH, DELETE | `/workouts/:id` | View, edit, finish or delete a workout |
| POST | `/workouts/:id/sets` | Add a set |
| PUT, DELETE | `/sets/:id` | Edit or delete a set |
