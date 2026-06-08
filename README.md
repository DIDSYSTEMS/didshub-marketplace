# DIDSHub - Premium Sports Sneaker eCommerce Marketplace

DIDSHub is a premium, full-stack eCommerce marketplace for sports shoes and sneakers. It consists of a Kotlin-based Android mobile client, a Node.js/Express.js REST API backend, a MySQL database, an interactive Admin Web Dashboard with analytics, and a Gemini AI-powered shopping assistant.

---

## 📂 Project Architecture

```
DIDS HUB/
├── backend/                  # Node.js/Express.js REST API
│   ├── database/             # MySQL Schema (schema.sql) and Seed data (seed.js)
│   ├── controllers/          # Business logic controllers (Auth, Products, Cart, Orders, AI, Admin)
│   ├── routes/               # API endpoints
│   ├── middleware/           # JWT and Admin authorization gates
│   └── server.js             # Express.js entry point
├── admin-dashboard/          # HTML5, CSS, and Vanilla JS Web Admin Dashboard
│   ├── index.html            # Core layout (Analytics, Products, Orders, Coupons, Users, Reviews)
│   ├── css/styles.css        # Premium Dark Luxury Styling
│   └── js/app.js             # API integrations & Chart.js logic
└── android/                  # Android Native Mobile Application (Kotlin/MVVM)
    ├── app/build.gradle.kts  # App level gradle configs (Retrofit, Coil, Material 3, DataStore)
    └── src/main/
        ├── AndroidManifest.xml # Declares permissions, local cleartext network settings, & routing
        ├── res/              # Layout XMLs, Vector Drawables, Colors, Themes, and Nav graph
        └── java/com/didshub/app/
            ├── App.kt        # Global Application initialization class
            ├── MainActivity.kt # Navigation hub hosts bottom tabs
            ├── data/         # Models, Retrofit service, local session management (DataStore)
            └── ui/           # Splash, Onboarding, Auth, Home, Detail, Cart, Wishlist, Profile, AI
```

---

## 🛠️ Setup & Installation

### 1. Database Configuration (MySQL)
1. Ensure a local or cloud MySQL database instance is running.
2. Log into MySQL and create a database called `didshub`:
   ```sql
   CREATE DATABASE didshub;
   ```
3. Configure the environment variables in the `backend/.env` file with your database hostname, user credentials, and port.

### 2. Backend API Setup (Express.js)
1. Open a terminal and navigate to the `backend/` directory:
   ```bash
   cd "C:\Users\hall of faith\Desktop\DIDS HUB\backend"
   ```
2. Install the Node.js packages:
   ```bash
   npm install
   ```
3. Run the database seeding script to automatically load the schema tables and inject pre-configured sneakers, brands, categories, and test users:
   ```bash
   npm run seed
   ```
4. Start the Express development server:
   ```bash
   npm run dev
   ```
   *The server will start running on `http://localhost:5000`.*

### 3. Admin Web Dashboard
The web admin dashboard runs entirely on standard web technologies without needing any build tools.
1. Simply double-click and open `admin-dashboard/index.html` in your browser.
2. Sign in using the pre-seeded administrator credentials:
   - **Email:** `admin@didshub.com`
   - **Password:** `admin123`
3. Verify sales analytics graphs, update shipping statuses, create discount coupons, or add new sneakers.

---

## 📱 Android Client Build Guidelines

The Android app is built using **Kotlin**, following the **MVVM (Model-View-ViewModel)** architectural pattern. It integrates Material Design 3 components, Coil for image loading, Jetpack Navigation, and DataStore for persistent user sessions.

### 1. Prerequisites
- **Android Studio (Ladybug or newer)**
- **JDK 17** configured in your path
- An Android Emulator (configured with API level 24+) or a physical testing device

### 2. Backend URL Configuration
For testing inside the Android Emulator, the app is pre-configured to point to `http://10.0.2.2:5000/api/` (the host loopback IP mapping to the local machine).
*If you are testing on a physical device over Wi-Fi, change the `BASE_URL` in `android/app/build.gradle.kts` to point to your development machine's local IP address (e.g. `http://192.168.1.100:5000/api/`).*

### 3. Compilation & Building the APK
1. Open Android Studio and choose **Open**, then select the `android/` directory.
2. Let Gradle sync and download all dependencies (Retrofit, DataStore, Coil, Navigation).
3. To build the debug APK via CLI:
   ```bash
   cd android
   ./gradlew assembleDebug
   ```
4. The generated APK will be available under:
   `android/app/build/outputs/apk/debug/app-debug.apk`

---

## 🤖 Gemini AI Shopping Assistant

DIDSHub integrates an interactive AI shopping assistant designed to help customers with size recommendations, product comparisons, styling advice, and catalog search.
- **API Key Configuration:** If you wish to use live Gemini AI models, generate an API key on Google AI Studio and place it in the backend `.env` file under `GEMINI_API_KEY`.
- **Simulation Fallback:** If no `GEMINI_API_KEY` is provided, the backend automatically falls back to an offline simulated AI response system which will still respond to sneaker questions dynamically.

---

## 🔑 Pre-Seeded Accounts for Testing

| Account Type | Email Address | Password |
| :--- | :--- | :--- |
| **Store Administrator** | `admin@didshub.com` | `admin123` |
| **Regular Customer** | `customer@didshub.com` | `customer123` |

---

## 🔌 API Endpoints Reference

### Authentication
- `POST /api/auth/register` — Create client account
- `POST /api/auth/login` — Login client & get JWT token
- `GET /api/auth/profile` — Get logged-in user profile
- `PUT /api/auth/profile` — Update name or phone number
- `GET /api/auth/addresses` — List saved shipping locations
- `POST /api/auth/addresses` — Add shipping location

### Product Catalog
- `GET /api/products` — Search, page, brand, size, and category filter catalog
- `GET /api/products/:id` — Details of a specific sneaker
- `GET /api/products/categories` — List shoe categories (Running, Basketball, etc.)
- `GET /api/products/brands` — List sneaker brands (Nike, Adidas, Puma, etc.)

### Shopping & Wishlist
- `GET /api/shop/cart` — List item in cart
- `POST /api/shop/cart` — Add product variant to cart
- `PUT /api/shop/cart/:itemId` — Modify item quantity
- `DELETE /api/shop/cart/:itemId` — Remove item from cart
- `DELETE /api/shop/cart` — Empty cart
- `GET /api/shop/wishlist` — View favorites
- `POST /api/shop/wishlist` — Add to favorites
- `DELETE /api/shop/wishlist/:itemId` — Remove from favorites

### Checkout & Order Logistics
- `POST /api/orders` — Place order (validates coupon, clears cart, deducts inventory)
- `GET /api/orders` — List order history
- `GET /api/orders/:id` — View shipping details & tracking milestones

### Reviews & AI Co-Pilot
- `POST /api/reviews` — Write sneaker review
- `GET /api/reviews/product/:productId` — List product reviews
- `POST /api/ai/ask` — Query the Gemini assistant
