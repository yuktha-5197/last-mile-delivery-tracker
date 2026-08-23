# 🚚 Last-Mile Delivery Tracker

A full-stack web application for managing last-mile delivery operations.

The system supports three types of users:

- Customer
- Admin
- Delivery Agent

It provides order creation, delivery pricing, automatic agent assignment, order tracking, delivery status management, notifications, and failed-delivery rescheduling.

---

## ✨ Features

### 👤 Customer

- Register and login
- Create delivery orders
- Select pickup and drop areas
- Enter package dimensions and weight
- Choose B2B or B2C delivery
- Choose PREPAID or COD payment
- Calculate delivery charges
- View previous orders
- Track order status
- Receive notifications
- Reschedule failed deliveries

### ⚙️ Admin

- Login with admin access
- View all orders
- Create delivery zones
- Create areas
- Create delivery agents
- View agent availability
- Configure B2B/B2C rate cards
- Configure COD surcharge
- Automatically assign the nearest available agent

### 🚚 Delivery Agent

- Login as delivery agent
- View assigned deliveries
- View pickup and drop details
- Add delivery remarks
- Update delivery status
- Mark deliveries as failed

---

## 🔄 Delivery Lifecycle

The normal delivery lifecycle is:

```text
CREATED
   ↓
ASSIGNED
   ↓
PICKED_UP
   ↓
IN_TRANSIT
   ↓
OUT_FOR_DELIVERY
   ↓
DELIVERED
```

If delivery fails:

```text
OUT_FOR_DELIVERY
   ↓
FAILED
   ↓
RESCHEDULED
   ↓
ASSIGNED
```

---

## 💰 Pricing System

The application calculates both actual weight and volumetric weight.

### Volumetric Weight

```text
Volumetric Weight =
Length × Breadth × Height / Volumetric Divisor
```

### Billable Weight

```text
Billable Weight =
max(Actual Weight, Volumetric Weight)
```

### Delivery Charge

```text
Base Charge =
Billable Weight × Rate Per Kg
```

For COD orders:

```text
Total Charge =
Base Charge + COD Surcharge
```

Rates are configurable based on:

- Order type
- Pickup zone
- Drop zone

---

## 📍 Automatic Agent Assignment

The system can automatically assign an available delivery agent.

The algorithm:

1. Finds the pickup area's coordinates.
2. Finds available delivery agents.
3. Calculates the distance between the pickup location and each agent.
4. Selects the nearest available agent.
5. Creates an active assignment.
6. Marks the order as `ASSIGNED`.
7. Marks the selected agent unavailable.

Distance is calculated using geographical latitude and longitude coordinates.

---

## 🗺️ Zones and Areas

The system uses two geographical levels:

```text
Zone
  ↓
Area
```

Example:

```text
Hyderabad Zone
  └── Gachibowli

Vijayawada Zone
  └── Benz Circle
```

Each area can store latitude and longitude coordinates for delivery assignment.

---

## 🔔 Notifications

Customers can receive notifications when important delivery events occur.

Examples include:

- Order created
- Agent assigned
- Package picked up
- Package in transit
- Out for delivery
- Delivered
- Delivery failed
- Delivery rescheduled

---

## 🔁 Failed Delivery and Rescheduling

When an agent cannot complete a delivery, the order can be marked:

```text
FAILED
```

The customer can then select a new delivery date.

The order changes to:

```text
RESCHEDULED
```

The admin can then assign an available agent again.

---

## 🛠️ Technology Stack

### Frontend

- React
- Vite
- React Router
- Axios
- CSS

### Backend

- Node.js
- Express.js
- bcryptjs
- JWT authentication

### Database

- PostgreSQL

### Development Tools

- VS Code
- Git
- GitHub
- PowerShell
- npm
- nodemon

---

## 🏗️ System Architecture

```text
┌─────────────────────────────┐
│        React Frontend       │
│                             │
│ Customer | Admin | Agent    │
└──────────────┬──────────────┘
               │
               │ REST API
               ▼
┌─────────────────────────────┐
│       Express Backend       │
│                             │
│ Authentication              │
│ Orders                      │
│ Pricing                     │
│ Assignments                 │
│ Tracking                    │
│ Notifications               │
│ Rescheduling                │
└──────────────┬──────────────┘
               │
               ▼
┌─────────────────────────────┐
│         PostgreSQL          │
│                             │
│ Users                       │
│ Orders                      │
│ Zones / Areas               │
│ Agents                      │
│ Assignments                 │
│ Rate Cards                  │
│ Tracking History            │
│ Notifications               │
└─────────────────────────────┘
```

---

## 📂 Project Structure

```text
last-mile-delivery-tracker/
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   └── server.js
│   │
│   ├── package.json
│   └── .env
│
├── frontend/
│   ├── src/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.jsx
│   │   └── App.css
│   │
│   └── package.json
│
├── database/
│   └── migrations/
│
└── README.md
```

---

## 🔐 Role-Based Access

The application supports three roles:

| Role | Access |
|---|---|
| CUSTOMER | Create and track orders |
| ADMIN | Manage delivery operations |
| AGENT | Handle assigned deliveries |

Protected backend routes use JWT authentication and role-based authorization.

---

## 🚀 Running the Project

### 1. Clone the repository

```bash
git clone <repository-url>
cd last-mile-delivery-tracker
```

### 2. Install backend dependencies

```bash
cd backend
npm install
```

### 3. Configure environment variables

Create:

```text
backend/.env
```

Example:

```env
PORT=5000

DB_HOST=localhost
DB_PORT=5432
DB_NAME=last_mile_delivery
DB_USER=postgres
DB_PASSWORD=your_postgres_password

JWT_SECRET=your_secret_key
```

Do not commit the real `.env` file to GitHub.

### 4. Prepare PostgreSQL

Create the database:

```sql
CREATE DATABASE last_mile_delivery;
```

Run the SQL migrations contained in:

```text
database/migrations/
```

### 5. Start backend

```bash
cd backend
npm run dev
```

Backend runs on:

```text
http://localhost:5000
```

### 6. Install frontend dependencies

Open another terminal:

```bash
cd frontend
npm install
```

### 7. Start frontend

```bash
npm run dev
```

Vite normally runs on:

```text
http://localhost:5173
```

---

## 🧪 Testing the Main Flow

A complete system test can be performed as follows:

```text
Customer Login
      ↓
Calculate Price
      ↓
Create Order
      ↓
Admin Login
      ↓
Auto Assign Agent
      ↓
Agent Login
      ↓
PICKED_UP
      ↓
IN_TRANSIT
      ↓
OUT_FOR_DELIVERY
      ↓
DELIVERED
      ↓
Customer Tracking
```

Also test the failure flow:

```text
Agent
  ↓
FAILED
  ↓
Customer Reschedules
  ↓
RESCHEDULED
  ↓
Admin Reassigns
```

---

## 🔒 Security

The project includes:

- Password hashing using bcrypt
- JWT-based authentication
- Role-based route protection
- Parameterized PostgreSQL queries
- Environment variables for sensitive configuration

---

## 🔮 Future Improvements

Possible future improvements include:

- Live GPS tracking
- Interactive delivery maps
- Email/SMS notifications
- Proof-of-delivery image upload
- OTP delivery confirmation
- Online payment integration
- Admin analytics dashboard
- Route optimization
- Real-time updates using WebSockets
- Docker deployment

---

## 👩‍💻 Author

**Yukthamalya Natuva**

B.Tech Computer Science and Engineering