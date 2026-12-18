
# Nexora – Advanced E-Commerce Platform

Nexora is a full-stack e-commerce platform focused on secure customer account management, authentic product reviews, and role-based administration.

---

## Technology Stack

### Frontend
- React.js
- Vite
- JavaScript
- CSS
- React Router
- Lucide React

### Backend
- Python
- FastAPI
- SQLAlchemy
- Pydantic

### Database
- PostgreSQL
- Alembic

### Authentication and Security
- JWT Authentication
- Argon2 Password Hashing
- Email OTP Verification
- Role-Based Access Control (RBAC)

### Development and Deployment
- Git and GitHub
- Docker
- Docker Compose

---

## Unique Customer Features

### 1. Secure Email Change System

A multi-step email change process designed to protect customer accounts.

- Current password verification as one verification method.
- Registered email OTP verification as an alternative method.
- Separate OTP verification for the new email address.
- Temporary verification tokens.
- One-time token usage.
- Verification token expiration.
- New email uniqueness verification.

### 2. Secure Product Review System

A purchase-based review system that maintains review authenticity.

- Only customers who have purchased a product can submit a review.
- Each customer can submit only one review per product.
- Customers cannot edit their submitted reviews.
- Customers can delete their own reviews.
- Administrators cannot delete customer-submitted reviews.

### 3. Contact Us

A customer communication feature that allows customers to contact the platform for enquiries and assistance.

---

## Advanced Admin Features

### 1. Review Protection

- Administrators cannot delete customer-submitted product reviews.
- Maintains the integrity and authenticity of customer feedback.

### 2. Role-Based Access Control

- Separate customer and administrator permissions.
- Protected administrative routes.
- Backend authorization for restricted operations.

### 3. Dashboard Analytics

- Order status statistics.
- Pending, delivered, cancelled, and returned order information.
- Category and product statistics.

---

## Security Architecture

- JWT-based authentication.
- Argon2 password hashing.
- Role-based authorization.
- Backend-side request validation.
- OTP expiration and attempt restrictions.
- OTP resend cooldown.
- One-time verification tokens.
- Temporary verification token expiration.
- Protected customer and admin APIs.

### Email Change Verification Limits

| Security Rule | Configuration |
|---|---|
| OTP Length | 6 Digits |
| OTP Expiration | 5 Minutes |
| Maximum OTP Attempts | 5 |
| Resend Cooldown | 60 Seconds |
| Verification Token Expiration | 5 Minutes |
| Verification Token Usage | One-Time |

---

## Project Structure

```text
Nexora/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── admin/
│   │   ├── customer/
│   │   ├── components/
│   │   ├── context/
│   │   ├── assets/
│   │   ├── App.jsx
│   │   └── main.jsx
│   │
│   ├── package.json
│   └── .env
│
├── backend/
│   ├── app/
│   │   ├── core/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── routes/
│   │   └── services/
│   │
│   ├── alembic/
│   ├── requirements.txt
│   └── Dockerfile
│
├── docker-compose.yml
└── README.md
```

---

## Installation and Setup

### 1. Clone Repository

```bash
git clone https://github.com/fenil121/Nexora.git
cd Nexora
```

### 2. Frontend Setup

```bash
cd frontend
npm install
```

Create a `.env` file inside the frontend directory:

```env
VITE_API_URL=http://localhost:8000
```

Start the frontend development server:

```bash
npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

### 3. Backend Setup

Open a separate terminal and navigate to the backend directory:

```bash
cd backend
python -m venv venv
```

Activate the virtual environment on Windows:

```powershell
venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure the backend `.env` file with the required database and security settings.

Start the FastAPI server:

```bash
uvicorn app.main:app --reload
```

Backend URL:

```text
http://localhost:8000
```

API Documentation:

```text
http://localhost:8000/docs
```

### 4. Database Migrations

After configuring the database connection, apply migrations:

```bash
alembic upgrade head
```

---

## Project Objective

The objective of Nexora is to develop a scalable e-commerce platform that goes beyond basic shopping functionality by focusing on:

- Secure customer account management.
- Authentic purchase-based product reviews.
- Customer feedback protection.
- Role-based administration.
- Reliable backend security architecture.

---

## Developer

**Project:** Nexora

**Type:** Full-Stack E-Commerce Platform

**Repository:** https://github.com/fenil121/Nexora
