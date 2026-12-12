# BeanPoints

Café loyalty app: members, purchases, points, rewards and redemptions.

**Stack:** Spring Boot 4 (Java 21, MySQL 8) · React + Vite

## Run locally

### Backend
1. Create a MySQL database named `beanpoints`.
2. Set environment variables: `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`.
3. `cd backend` then `./mvnw spring-boot:run` (Windows: `mvnw.cmd spring-boot:run`).
   Runs on http://localhost:8080.

### Frontend
1. `cd frontend`
2. Copy `.env.example` to `.env`.
3. `npm install` then `npm run dev`.
   Runs on http://localhost:5173.

The first account to register becomes the Owner; later staff join with invite codes.