# ShopSphere 🛒

**ShopSphere** is a full-stack e-commerce web application built with React, Node.js, Express.js, and MongoDB. It provides a modern shopping experience with secure authentication, product discovery, cart management, order processing, and a comprehensive admin dashboard.

The project demonstrates full-stack development, REST API integration, database management, authentication, authorization, and responsive UI development.

## 🌐 Live Demo

- **Live Website:** https://shop-sphere-five-phi.vercel.app/
- **GitHub Repository:** https://github.com/Aman9523/ShopSphere

## 📸 Screenshots

### Homepage
![ShopSphere Homepage](screenshots/homepage.png)

### All Products
![All Products](screenshots/all-products.png)

### Product Details
![Product Details](screenshots/product-details.png)

### Shopping Cart
![Shopping Cart](screenshots/cart.png)

### Admin Dashboard
![Admin Dashboard](screenshots/admin-dashboard.png)

## ✨ Features

### 🛍️ Customer Features
- User registration and login
- JWT-based authentication
- Browse and search products
- Product filtering and sorting
- Product pagination
- Detailed product pages
- Shopping cart management
- Secure checkout workflow
- Cash on Delivery
- Simulated online payment
- Order history and tracking
- Order cancellation
- Customer notifications
- Responsive design for mobile, tablet, and desktop

### ⚙️ Admin Features
- Admin dashboard and analytics
- Add, edit, and delete products
- Manage product inventory
- Manage customer orders
- Update order statuses
- Customer management
- Customer details and order history
- Returns and refunds management
- Admin notifications
- Activity tracking

### 🔐 Security & Backend
- Password hashing with bcrypt
- JWT authentication
- Protected routes
- Role-based authorization
- Helmet security headers
- API rate limiting
- Input validation
- MongoDB database integration
- CORS configuration
- RESTful API architecture

### 🔔 Additional Functionality
- Real-time notifications using Socket.IO
- Inventory updates during order processing
- Stock restoration when eligible orders are cancelled
- Centralized API communication using Axios

## 🛠️ Tech Stack

| Category | Technologies |
|---|---|
| Frontend | React, JavaScript, HTML5, CSS3 |
| UI & Styling | Tailwind CSS, Bootstrap |
| Routing | React Router |
| HTTP Client | Axios |
| Icons | Lucide React |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcrypt |
| Real-time | Socket.IO |
| Security | Helmet, Express Rate Limit |
| Deployment | Vercel, Render, MongoDB Atlas |

## 📁 Project Structure

```text
ShopSphere/
│
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   └── server.js
│
├── src/
│   ├── components/
│   ├── pages/
│   ├── services/
│   ├── context/
│   └── ...
│
├── public/
├── screenshots/
├── vercel.json
└── README.md
```

## ⚙️ Installation & Setup

### Prerequisites

Make sure you have installed:

- Node.js
- npm
- MongoDB Atlas account or a local MongoDB instance
- Git

### 1. Clone the repository

```bash
git clone https://github.com/Aman9523/ShopSphere.git
cd ShopSphere
```

### 2. Install frontend dependencies

```bash
npm install
```

### 3. Install backend dependencies

```bash
cd server
npm install
```

### 4. Configure environment variables

Create a `.env` file inside the `server` directory:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
CLIENT_URL=http://localhost:5173
```

Create a frontend `.env` file in the project root if your API configuration uses this variable:

```env
VITE_API_URL=http://localhost:5000/api
```

**Important:** Never commit your actual `.env` files, database credentials, or JWT secrets to GitHub.

### 5. Start the backend

From the `server` directory:

```bash
npm start
```

### 6. Start the frontend

Open another terminal in the project root:

```bash
npm run dev
```

Open the application in your browser:

```text
http://localhost:5173
```

## 🔐 Environment Variables

### Backend

| Variable | Description |
|---|---|
| PORT | Backend server port |
| NODE_ENV | Application environment |
| MONGO_URI | MongoDB connection string |
| JWT_SECRET | Secret used for signing JWTs |
| CLIENT_URL | Frontend URL allowed by CORS |

### Frontend

| Variable | Description |
|---|---|
| VITE_API_URL | Backend API base URL |

## 🚀 Deployment

ShopSphere is deployed using:

- **Frontend:** Vercel
- **Backend:** Render
- **Database:** MongoDB Atlas

## 💳 Payment Information

ShopSphere supports Cash on Delivery and a simulated online payment workflow for educational purposes.

**Note:** The online payment feature is a demo simulation. The application does not process real financial transactions.

## 👨‍💻 Developer

**Aman Kumar Ojha**

Full-Stack Web Development

Built as a learning and portfolio project to demonstrate practical full-stack development skills.

## 📄 License

This project is developed for educational and portfolio 
purposes.