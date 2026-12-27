# MediLink API

Backend that connects patients with doctors. School project for the NestJS course (SESAME).

## Features

Available now:

- Registration, login and refresh tokens (JWT), passwords hashed with bcrypt
- Roles (`PATIENT`, `DOCTOR`, `ADMIN`) and routes protected by default
- Doctor profile, weekly availability, slots per day
- Doctor search with filters, sorting and pagination
- Patient medical profile
- Appointments: request, confirm, reject, cancel, complete, no double booking
- Admin: list users, verify doctors

Planned: conversations, messages, medical files, medical history, prescriptions, certificates.

## Tech stack

NestJS, TypeScript (ESM), MongoDB with Mongoose, Passport JWT, class-validator, Swagger, Helmet, Vitest.

## Requirements

- Node.js 24 LTS
- MongoDB Community running locally
- Git

## Installation

```powershell
git clone https://github.com/madhimoomen-collab/WEB-PROJECT.git
cd WEB-PROJECT
git checkout develop
npm install
Copy-Item .env.example .env
```

Then replace the two JWT secrets in `.env` with long random values. To generate one:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

| Variable | Meaning |
|---|---|
| `PORT` | HTTP port |
| `MONGO_URI` | MongoDB connection string |
| `JWT_ACCESS_SECRET` | Signs access tokens |
| `JWT_REFRESH_SECRET` | Signs refresh tokens |
| `JWT_ACCESS_EXPIRES` | Access token lifetime |
| `JWT_REFRESH_EXPIRES` | Refresh token lifetime |

## Run

```powershell
Start-Service MongoDB   # needs PowerShell as administrator
npm run start:dev
```

## API documentation

Swagger UI: http://localhost:3000/api

1. Register with `POST /auth/register` or log in with `POST /auth/login`.
2. Copy the `accessToken`.
3. Click **Authorize** and paste it.

## Endpoints

| Method | Route | Access |
|---|---|---|
| POST | `/auth/register`, `/auth/login`, `/auth/refresh` | Public |
| GET, PATCH | `/users/me` | Logged in |
| GET | `/doctors`, `/doctors/:id`, `/doctors/:id/slots?date=` | Logged in |
| PATCH | `/doctors/me` | Doctor |
| PUT | `/doctors/me/availability` | Doctor |
| GET, PATCH | `/patients/me/profile` | Patient |
| POST | `/appointments` | Patient |
| GET | `/appointments`, `/appointments/:id` | Logged in |
| PATCH | `/appointments/:id/confirm`, `/reject`, `/complete` | Doctor |
| PATCH | `/appointments/:id/cancel` | Patient or doctor |
| GET | `/admin/users` | Admin |
| PATCH | `/admin/doctors/:id/verify` | Admin |

`:id` is the doctor **profile** id on `/doctors` and `/admin/doctors`. When booking, `doctorId` is the doctor **user** id.

## Creating the first admin

Nobody can register as admin. Register a normal account, then run in `mongosh`:

```js
use medilink
db.users.updateOne({ email: "admin@example.com" }, { $set: { role: "ADMIN" } })
```

Log in again to get a token with the new role.

## Demo scenario

1. Register a doctor, a patient and an admin.
2. Doctor: `PATCH /doctors/me`, then `PUT /doctors/me/availability`.
3. Admin: `PATCH /admin/doctors/:id/verify`. A doctor cannot be booked before this.
4. Patient: `GET /doctors`, `GET /doctors/:id/slots`, then `POST /appointments`.
5. Doctor: `PATCH /appointments/:id/confirm`.

## Tests

```powershell
npm test
npm run test:cov
```

## Project structure

```
src/
  common/    decorators, guards, pipes, shared DTOs, utilities
  modules/   one folder per feature (controller, service, DTOs, schemas)
  app.module.ts
  main.ts
```

## Team and Git workflow

- Farouk ([@faroukbenslimen](https://github.com/faroukbenslimen))
- Moomen ([@madhimoomen-collab](https://github.com/madhimoomen-collab))

Branches: `feature/<module>-<name>` from `develop`, merged with a pull request.
