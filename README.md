# AnnSetu - Smart Surplus Food Management & Redistribution System

"Setu" means bridge. AnnSetu is a bridge between places that cook too much (restaurants, hotels, hostels,
colleges, event caterers) and the NGOs and volunteers who can get that food to people before it expires.

## Stack
React + Vite + Tailwind CSS, Redux Toolkit, Recharts, Socket.IO client, Google Maps JS API |
Node.js + Express, MongoDB Atlas (Mongoose), JWT + bcrypt, Socket.IO, node-cron, Cloudinary |
Postman for API testing | Vercel (client) + Render (server) | GitHub

## Folder layout
```
annsetu/
  server/
    server.js            app + Socket.IO + routes
    seed.js              demo data
    config/db.js
    models/              User, Organization, FoodListing, Reservation, Delivery,
                         Notification, Review, ActivityLog
    routes/              auth, listings, reservations, deliveries, notifications,
                         reviews, analytics, admin
    middleware/auth.js   JWT protect + role guard
    utils/               geo (haversine, nearby users), notify (DB + socket), cron,
                         otp, upload (Cloudinary), logger
  client/
    src/pages/           Home, Login, Register, Browse, DonorPanel, NgoPanel,
                         VolunteerPanel, Admin, Analytics, Profile
    src/components/      Navbar, ListingCard, MapView, ReserveModal, Countdown ...
    src/store/           authSlice, notifSlice, listingSlice
  postman/AnnSetu.postman_collection.json
```

## Run it locally
You need Node 18+ and a free MongoDB Atlas cluster.

```bash
# 1. server
cd server
cp .env.example .env        # fill MONGO_URI and JWT_SECRET
npm install
npm run seed                # optional demo data
npm run dev                 # http://localhost:5000

# 2. client (new terminal)
cd client
cp .env.example .env        # add VITE_GOOGLE_MAPS_KEY if you have one
npm install
npm run dev                 # http://localhost:5173
```
Cloudinary and Google Maps keys are optional while developing: listings work without photos, and the
Map tab shows a hint instead of a map. Distances are calculated on the server either way.

Maps key: enable **Maps JavaScript API** and **Directions API** in Google Cloud.

### Demo logins (after `npm run seed`, password `password123`)
| Role | Email |
|---|---|
| Admin | admin@annsetu.com |
| Donor | donor1@annsetu.com, donor2@annsetu.com, donor3@annsetu.com |
| NGO | ngo1@annsetu.com, ngo2@annsetu.com |
| Volunteer | vol1@annsetu.com, vol2@annsetu.com |

### Try the full flow (use 3 browser windows or profiles)
1. Donor posts food -> NGOs within 10 km get a live notification.
2. NGO opens **Find food**, reserves some portions (another NGO can reserve the rest).
3. Volunteers within 15 km get an alert, one accepts the run.
4. Donor sees a 4-digit **pickup code**; the volunteer enters it -> status "picked up".
5. NGO sees a 4-digit **delivery code**; the volunteer enters it -> "delivered".
6. NGO leaves a review. Impact numbers update on the Impact page.

## How the main features work
| Feature | Where | Idea |
|---|---|---|
| Role-based auth | `middleware/auth.js`, `routes/auth.js` | bcrypt hashes, 7-day JWT, `allow('ngo')` style guards |
| Smart matching | `routes/listings.js` | MongoDB `$geoNear` gives distance; score = distance minus an urgency bonus for food expiring in under 6 h. Lowest score = "Best match" |
| New-food alerts | `routes/listings.js` | NGOs within 10 km notified through Socket.IO + stored in Notifications |
| Partial reservation | `routes/reservations.js` | atomic `findOneAndUpdate` with `availableQuantity >= qty`, so two NGOs can never oversell |
| Expiry alerts | `utils/cron.js` | every 5 min: warn donor, nearby NGOs and pending reservations 60 min before expiry; auto-expire listings after |
| OTP verification | `routes/deliveries.js` | donor holds the pickup OTP, NGO holds the delivery OTP; the volunteer never sees either until they ask |
| Route + distance | `routes/reservations.js`, `MapView.jsx` | haversine for the run length on the server, Google Directions for the drawn route |
| Demand prediction | `routes/analytics.js` | weighted average of the same weekday over 8 weeks (recent weeks weigh more) |
| Analytics | `routes/analytics.js`, `Analytics.jsx` | listed vs delivered vs expired, 14-day trend, saved % |

## Deploy
**Server on Render:** new Web Service, root `server`, build `npm install`, start `npm start`.
Add env vars from `.env.example`; set `CLIENT_URL` to your Vercel URL. In Atlas, allow Render's IPs
(or `0.0.0.0/0` for a college demo).

**Client on Vercel:** root `client`, framework Vite. Set `VITE_API_URL` to your Render URL and
`VITE_GOOGLE_MAPS_KEY`. `vercel.json` already handles page refresh on routes.

Render's free tier sleeps after inactivity, so the first request can take ~30 s and cron jobs pause while asleep.
For the demo, ping `/` before presenting, or use a paid instance.

## API cheat sheet
```
POST   /api/auth/register | /login          GET /api/auth/me      PUT /api/auth/me
POST   /api/listings (donor, multipart)     GET /api/listings?lat&lng&radius&foodType&q
GET    /api/listings/mine (donor)           DELETE /api/listings/:id
POST   /api/reservations (ngo)              GET /api/reservations/mine   PATCH /api/reservations/:id/cancel
GET    /api/deliveries/open | /mine | /donor
POST   /api/deliveries/:id/accept | /verify-pickup | /verify-delivery
GET    /api/notifications                   PATCH /api/notifications/read-all
POST   /api/reviews                         GET /api/reviews/user/:id
GET    /api/analytics/public | /summary | /trend | /prediction
GET    /api/admin/stats | /users | /organizations | /logs
```
Import `postman/AnnSetu.postman_collection.json` into Postman. Run **Login** first; it saves the token.

## 8-week plan (suggested)
1. Requirements, ER diagram, repo setup, Atlas, auth + roles
2. Donor module: listings, image upload
3. NGO module: browse, search, reservation with partial quantities
4. Google Maps: location capture, distance, matching score, map view
5. Volunteer module + OTP pickup/delivery flow
6. Socket.IO notifications + node-cron expiry jobs
7. Admin dashboard, reviews, analytics + prediction
8. Testing with Postman, bug fixing, deployment, report and demo

## Known limitations (good "future scope" slide)
- OTPs are stored in plain text for demo simplicity; hash them or send via SMS (Twilio/MSG91) in production.
- Notifications are in-app only; no email / SMS / push yet.
- Demand prediction is a weighted average, not machine learning. Swap in a regression model once there is more data.
- No food-safety photo check. Admin verification of organizations is the only trust layer.
- No automated tests; the Postman collection is the test aid.
