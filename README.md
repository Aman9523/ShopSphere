
# ShopSphere 🛒

A full-stack e-commerce web application built using React, Node.js, Express, and MongoDB. ShopSphere provides a modern shopping experience with authentication, product management, cart functionality, order processing, and an admin dashboard.

## 🌐 Live Demo

- **Website:** https://shop-sphere-five-phi.vercel.app/
- **GitHub:** https://github.com/Aman9523/ShopSphere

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

### Customer Features
- User registration and login
- JWT-based authentication
- Browse and search products
- Product filtering and sorting
- Pagination
- Product details
- Shopping cart
- Checkout
- Cash on Delivery
- Demo online payment
- Order history
- Responsive design

### Admin Features
- Admin dashboard
- Add, edit and delete products
- Manage products
- Manage customer orders
- Update order status
- Role-based access control

### Security & Backend
- Password hashing using bcrypt
- JWT authentication
- Protected routes
- Admin authorization
- Helmet security headers
- Rate limiting
- Input validation
- MongoDB Atlas
- CORS configuration

## 🛠️ Tech Stack

### Frontend
- React
- JavaScript
- HTML5
- CSS3
- Tailwind CSS
- Bootstrap
- Axios
- React Router
- Lucide React

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT
- bcrypt

### Deployment
- Vercel – Frontend
- Render – Backend
- MongoDB Atlas – Database

## 📁 Project Structure

ShopSphere/
├── server/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── config/
│   └── server.js
├── src/
│   ├── components/
│   ├── pages/
│   ├── services/
│   └── context/
├── public/
├── vercel.json
└── README.md

## ⚙️ Installation & Setup

### 1. Clone the repository

```bash
git clone https://github.com/Aman9523/ShopSphere.git
cd ShopSphere
```

### 2. Install frontend dependencies

```bash
npm install
```

### 3. Setup backend

```bash
cd server
npm install
```

Create a `.env` file inside the server directory:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
CLIENT_URL=http://localhost:5173
```

### 4. Start backend

```bash
npm start
```

### 5. Start frontend

Open another terminal in the project root:

```bash
npm run dev
```

Open http://localhost:5173 in your browser.

## 🔐 Environment Variables

### Backend

| Variable | Description |
|---|---|
| PORT | Backend server port |
| NODE_ENV | Application environment |
| MONGO_URI | MongoDB connection string |
| JWT_SECRET | JWT signing secret |
| CLIENT_URL | Frontend URL |

### Frontend

| Variable | Description |
|---|---|
| VITE_API_URL | Backend API URL |

## 💳 Payment

This project includes Cash on Delivery and a simulated online payment workflow for learning purposes. It does not process real payments.

## 👨‍💻 Developer

Aman Kumar Ojha

Full-Stack Web Development

## 📄 License

This project is developed for educational and portfolio purposes.
