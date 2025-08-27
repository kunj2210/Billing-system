# Textile Business Billing System

A comprehensive billing system built with the MERN stack for managing textile business operations.

## Features

- Create and manage bills for sales and purchases
- Track customer information and GST details
- Product management with pricing
- Dynamic bill generation with PDF export
- Dashboard for sales and purchase analytics
- Responsive design for all devices

## Tech Stack

- Frontend: React.js
- Backend: Node.js with Express
- Database: MongoDB
- Additional Libraries:
  - Material-UI for components
  - React-to-PDF for bill export
  - Chart.js for analytics

## Project Structure

```
textile-billing/
├── client/                 # React frontend
├── server/                 # Node.js backend
├── .gitignore
└── README.md
```

## Setup Instructions

### Prerequisites

- Node.js (v14 or higher)
- MongoDB
- npm or yarn

### Installation

1. Clone the repository
2. Install backend dependencies:
   ```bash
   cd server
   npm install
   ```
3. Install frontend dependencies:
   ```bash
   cd client
   npm install
   ```

### Running the Application

1. Start the backend server:
   ```bash
   cd server
   npm run dev
   ```

2. Start the frontend development server:
   ```bash
   cd client
   npm start
   ```

The application will be available at `http://localhost:3000`

## Environment Variables

Create a `.env` file in the server directory with the following variables:

```
MONGODB_URI=your_mongodb_connection_string
PORT=5000
JWT_SECRET=your_jwt_secret
```

## License

MIT 