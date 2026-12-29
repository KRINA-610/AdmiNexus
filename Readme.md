# AdmiNexus - Educational Announcements Crawler

AdmiNexus is a web crawler and API server for educational institution announcements. It retrieves announcements from university websites, processes them using Gemini AI, and stores them in both MongoDB and a combined JSON file.

## Live Demo

[Adminexus Website](https://adminexus-frontend.onrender.com)

**Backend API:** https://adminexus.onrender.com
## Features

- Web crawling of university websites for announcements
- AI-powered extraction of structured data from web pages
- MongoDB database for persistent storage
- RESTful API for accessing announcement data
- Single combined JSON file for easy frontend integration
- User authentication system
- Search functionality

## Project Structure

```bash
AdmiNexus/
├── backend/            # Flask API and database code
├── crawler/            # Web crawler and LLM processor
├── frontend_web/       # Web frontend (React)
├── frontend_mobile/    # Mobile frontend (React Native)
├── data/               # Fallback file-based storage
├── crawled_data/       # JSON output from crawler
├── main.py             # Script to run crawler
└── README.md           # Project documentation
```

## Setup Instructions

### 1. Environment Setup

```bash
# Clone the repository
git clone https://github.com/saomyaraj/AdmiNexus.git
cd AdmiNexus

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt
```

### 2. Configuration

Create a `.env` file in the project root with the following variables:

```bash
GEMINI_API_KEY=your_gemini_api_key
MONGODB_URI=mongodb://localhost:27017/
MONGODB_USERNAME=your_mongodb_username
MONGODB_PASSWORD=your_mongodb_password
SECRET_KEY=your_secret_key_for_flask
```

For cloud-based MongoDB:

```bash
MONGODB_URI=mongodb+srv://youruser:yourpass@cluster0.mongodb.net/
```

### 3. Running the Crawler

```bash
# Run crawler to fetch announcements
python main.py
```

### 4. Running the API

```bash
# Start Flask API server
python run_api.py
```

## MongoDB Setup

### Local MongoDB

1. Install MongoDB Community Edition locally
2. Start MongoDB server: `mongod --dbpath=/path/to/data/db`
3. Connect to MongoDB using the default URI: `mongodb://localhost:27017/`

### Cloud MongoDB

1. Create a MongoDB Atlas account
2. Create a new cluster
3. Configure network access and database users
4. Get your connection string from the MongoDB Atlas dashboard
5. Update your `.env` file with the connection details

## API Endpoints

### Announcements

- `GET /api/announcements` - Get all announcements (with pagination)
- `GET /api/announcements-file` - Get the combined JSON file
- `GET /api/announcements/<id>` - Get a specific announcement

### Sources

- `GET /api/sources` - Get all sources
- `POST /api/sources` - Add a new source (requires authentication)

### Authentication

- `POST /api/register` - Register a new user
- `POST /api/login` - Login and get JWT token

### User Preferences

- `GET /api/preferences` - Get user preferences (requires authentication)
- `PUT /api/preferences` - Update user preferences (requires authentication)

### Operations

- `POST /api/crawler/run` - Trigger crawler (requires authentication)
- `GET /api/search?q=<query>` - Search announcements
- `GET /api/status` - Get system status
- `GET /api/health` - Health check endpoint

## 👩‍💻 My Contribution

This was a collaborative group project where different team members contributed to different modules.

My primary contribution was focused on the **React.js web application**. I also contributed to the **Python/Flask backend, REST API integration, and MongoDB-related functionality**. Some backend modules were developed collaboratively with my teammate.

- Mainly worked on the **React.js web frontend**.
- Contributed to **Python/Flask backend development**.
- Contributed to **REST API integration** between frontend and backend.
- Worked with **MongoDB** for database-related functionality.
- Worked on frontend-backend data flow, integration, and testing.

### Team Contribution

The project includes a **Flutter/Dart mobile application**, which was primarily developed by another team member.

Some backend and other project modules were also developed collaboratively by the team. The complete project was initially developed and tested locally by the team and was later uploaded to GitHub through my account. Therefore, the GitHub contributor history may primarily show my account, while the repository represents the complete collaborative group project.

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Commit your changes: `git commit -m 'Add some feature'`
4. Push to the branch: `git push origin feature-name`
5. Submit a pull request



## License

This project is licensed under the MIT License - see the LICENSE file for details.
