# Chat Application with Default Chats

## Project Overview
This is a real-time chat application with automatic responses using random quotes from Quotable API. Built with React and Express.js, featuring MongoDB for data persistence. The application includes default chats that are loaded when no existing chats are found.

## Project Structure
```
myProject/
├── backend/           # Backend server code
│   └── project/      # Main backend application
├── frontend/         # Frontend application
│   └── chat-quotable-spark-main/  # React frontend
├── main-chat.jpg     # Main application screenshot
└── README.md         # This documentation file
```

## Prerequisites
- Node.js (v14 or higher)
- npm or yarn
- Python (for backend, if applicable)

## How It Works

On first launch or when there's no server connection, the application loads default chats from local storage. This ensures the app remains functional even with server connectivity issues.

## Getting Started

### Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend/project
   ```
2. Install dependencies:
   ```bash
   npm install
   # or
   yarn install
   ```
3. Set up environment variables (create a .env file if needed)
4. Start the development server:
   ```bash
   npm start
   # or
   yarn start
   ```

### Frontend Setup
1. Navigate to the frontend directory:
   ```bash
   cd frontend/chat-quotable-spark-main
   ```
2. Install dependencies:
   ```bash
   npm install
   # or
   yarn install
   ```
3. Start the development server:
   ```bash
   npm start
   # or
   yarn start
   ```
4. Open your browser and navigate to `http://localhost:3000`

## Features
- **Core Functionality**
  - 3 predefined chats
  - Create new chat (with first and last name validation)
  - Update existing chat names
  - Delete chats with confirmation
  - Send messages with 3-second auto-response
  - Toast notifications for new messages
  - Chat search functionality
  - All data persisted in MongoDB
  
- **Authentication**
  - Third-party login (Google OAuth)
  
- **Advanced Features**
  - WebSocket for real-time updates
  - Automatic message sending to random chats
  - Message editing
  - Responsive design for all devices
  - Offline functionality with local data
  - Protected routes and authentication
  - Media file upload support

## License
This project is licensed under the MIT License.
