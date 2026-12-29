
from flask import Flask, jsonify, request
from flask_cors import CORS
from pymongo import MongoClient
from pymongo.errors import PyMongoError
from bson import ObjectId, json_util
from datetime import datetime, timedelta
from functools import wraps
from werkzeug.security import generate_password_hash, check_password_hash
from bson.errors import InvalidId
import os
import sys
import json
import jwt
import threading
import logging

# Add project root to Python path
PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if PROJECT_ROOT not in sys.path:
    sys.path.append(PROJECT_ROOT)

from backend.db_manager import DatabaseManager
from crawler.config import CONFIG
from crawler.crawler_manager import CrawlerManager

# --------------------------------------------------
# Flask configuration
# --------------------------------------------------

app = Flask(__name__)
CORS(app)

app.config.update(
    SECRET_KEY=os.environ.get("SECRET_KEY", "dev-secret-key"),
    MONGODB_URI=CONFIG.get("mongodb_uri"),
    DB_NAME=CONFIG.get("db_name"),
    JWT_EXPIRATION=86400
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# --------------------------------------------------
# JSON serialization
# --------------------------------------------------

def serialize_to_json(data):
    """Convert MongoDB BSON objects into JSON-compatible data."""
    return json.loads(json_util.dumps(data))


# --------------------------------------------------
# Database initialization
# --------------------------------------------------

try:
    db_manager = DatabaseManager()
    logger.info("DatabaseManager initialized")
except Exception as e:
    logger.exception("DatabaseManager initialization failed")
    db_manager = None


# Separate connection for user authentication
client = None
users_collection = None
mongodb_available = False

try:
    if not app.config["MONGODB_URI"]:
        raise ValueError("MONGODB_URI is missing")

    client = MongoClient(
        app.config["MONGODB_URI"],
        serverSelectionTimeoutMS=5000
    )
    client.admin.command("ping")

    db = client[app.config["DB_NAME"]]
    users_collection = db["users"]
    mongodb_available = True

    logger.info("Authentication MongoDB connected successfully")

except Exception as e:
    logger.error("Authentication MongoDB connection failed: %s", e)


# --------------------------------------------------
# Helpers
# --------------------------------------------------

def get_page_params():
    try:
        page = max(1, int(request.args.get("page", 1)))
        limit = max(1, min(100, int(request.args.get("limit",
                                                    request.args.get("per_page", 10)))))
        return page, limit
    except (ValueError, TypeError):
        return 1, 10


def mongo_available():
    return (
        db_manager is not None
        and getattr(db_manager, "using_mongodb", False)
    )


def database_error():
    return jsonify({
        "error": "Database is not available",
        "message": "Please check the MongoDB connection."
    }), 503


def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        auth_header = request.headers.get("Authorization", "")
        token = None

        if auth_header.startswith("Bearer "):
            token = auth_header.split(" ", 1)[1].strip()

        if not token:
            return jsonify({"message": "Token is missing"}), 401

        try:
            payload = jwt.decode(
                token,
                app.config["SECRET_KEY"],
                algorithms=["HS256"]
            )

            user_id = payload.get("user_id")
            if not user_id or not ObjectId.is_valid(user_id):
                return jsonify({"message": "Invalid token"}), 401

            current_user = users_collection.find_one({
                "_id": ObjectId(user_id)
            })

            if not current_user:
                return jsonify({"message": "User not found"}), 401

        except jwt.ExpiredSignatureError:
            return jsonify({"message": "Token has expired"}), 401
        except (jwt.InvalidTokenError, InvalidId, PyMongoError):
            return jsonify({"message": "Invalid token or database error"}), 401
        except Exception:
            logger.exception("Authentication error")
            return jsonify({"message": "Authentication failed"}), 401

        return f(current_user, *args, **kwargs)

    return decorated


# --------------------------------------------------
# Authentication APIs
# --------------------------------------------------

@app.route("/api/register", methods=["POST"])
def register():
    if not mongodb_available:
        return jsonify({
            "message": "MongoDB not available for registration"
        }), 503

    data = request.get_json(silent=True) or {}
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not email or not password:
        return jsonify({
            "message": "Email and password are required"
        }), 400

    if len(password) < 6:
        return jsonify({
            "message": "Password must contain at least 6 characters"
        }), 400

    try:
        if users_collection.find_one({"email": email}):
            return jsonify({"message": "User already exists"}), 409

        new_user = {
            "email": email,
            "password": generate_password_hash(password),
            "created_at": datetime.utcnow(),
            "preferences": {
                "notification_enabled": True,
                "topics_of_interest": [],
                "followed_institutions": []
            }
        }

        result = users_collection.insert_one(new_user)

        return jsonify({
            "message": "User registered successfully",
            "user_id": str(result.inserted_id)
        }), 201

    except PyMongoError:
        logger.exception("Registration failed")
        return jsonify({"message": "Registration failed"}), 500


@app.route("/api/login", methods=["POST"])
def login():
    if not mongodb_available:
        return jsonify({
            "message": "MongoDB not available for login"
        }), 503

    data = request.get_json(silent=True) or {}
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not email or not password:
        return jsonify({
            "message": "Email and password are required"
        }), 400

    try:
        user = users_collection.find_one({"email": email})

        if not user or not check_password_hash(
            user.get("password", ""), password
        ):
            return jsonify({"message": "Invalid credentials"}), 401

        token = jwt.encode({
            "user_id": str(user["_id"]),
            "exp": datetime.utcnow() + timedelta(
                seconds=app.config["JWT_EXPIRATION"]
            )
        }, app.config["SECRET_KEY"], algorithm="HS256")

        return jsonify({
            "message": "Login successful",
            "token": token,
            "user_id": str(user["_id"]),
            "email": user["email"]
        }), 200

    except PyMongoError:
        logger.exception("Login failed")
        return jsonify({"message": "Login failed"}), 500


# --------------------------------------------------
# Announcements APIs
# --------------------------------------------------

@app.route("/api/announcements", methods=["GET"])
def get_announcements():
    if not mongo_available():
        return database_error()

    page, per_page = get_page_params()
    source = request.args.get("source")
    keyword = request.args.get("keyword", "").lower()
    announcement_type = request.args.get("type")

    try:
        collection = db_manager.announcements_collection

        query = {}

        if source:
            query["$or"] = [
                {"source_name": source},
                {"institution_name": source}
            ]

        if keyword:
            query["$and"] = query.get("$and", []) + [{
                "$or": [
                    {"title": {"$regex": keyword, "$options": "i"}},
                    {"content": {"$regex": keyword, "$options": "i"}},
                    {"program": {"$regex": keyword, "$options": "i"}}
                ]
            }]

        if announcement_type:
            query["type"] = announcement_type

        total = collection.count_documents(query)
        results = list(
            collection.find(query)
            .sort("_id", -1)
            .skip((page - 1) * per_page)
            .limit(per_page)
        )

        return jsonify({
            "announcements": serialize_to_json(results),
            "total": total,
            "page": page,
            "per_page": per_page,
            "total_pages": (total + per_page - 1) // per_page
        })

    except Exception as e:
        logger.exception("Announcement fetch failed")
        return jsonify({"error": str(e)}), 500


@app.route("/api/announcements-file", methods=["GET"])
def get_announcements_file():
    output_dir = CONFIG.get("output_dir", "crawled_data")
    file_path = os.path.join(output_dir, "all_announcements.json")

    if not os.path.exists(file_path):
        return jsonify({"error": "Announcements file not found"}), 404

    try:
        with open(file_path, "r", encoding="utf-8") as file:
            data = json.load(file)

        announcements = data.get("announcements", [])

        source = request.args.get("source")
        keyword = request.args.get("keyword", "").lower()
        announcement_type = request.args.get("type")

        if source:
            announcements = [
                a for a in announcements
                if a.get("source_name") == source
            ]

        if keyword:
            announcements = [
                a for a in announcements
                if keyword in str(a.get("Title", a.get("title", ""))).lower()
                or keyword in str(a.get("Content", a.get("content", ""))).lower()
            ]

        if announcement_type:
            announcements = [
                a for a in announcements
                if a.get("Type", a.get("type")) == announcement_type
            ]

        data["announcements"] = announcements
        return jsonify(data)

    except Exception as e:
        logger.exception("Announcements file read failed")
        return jsonify({"error": str(e)}), 500


@app.route("/api/announcements/<announcement_id>", methods=["GET"])
def get_announcement(announcement_id):
    if not ObjectId.is_valid(announcement_id):
        return jsonify({"error": "Invalid announcement ID"}), 400

    if not mongo_available():
        return database_error()

    try:
        announcement = db_manager.announcements_collection.find_one({
            "_id": ObjectId(announcement_id)
        })

        if not announcement:
            return jsonify({"error": "Announcement not found"}), 404

        return jsonify(serialize_to_json(announcement))

    except Exception as e:
        logger.exception("Announcement lookup failed")
        return jsonify({"error": str(e)}), 500


# --------------------------------------------------
# Sources APIs
# --------------------------------------------------

@app.route("/api/sources", methods=["GET"])
def get_sources():
    if not mongo_available():
        return database_error()

    try:
        sources = db_manager.get_all_sources()
        return jsonify([s.to_dict() for s in sources])
    except Exception as e:
        logger.exception("Sources fetch failed")
        return jsonify({"error": str(e)}), 500


@app.route("/api/sources", methods=["POST"])
@token_required
def add_source(current_user):
    if not mongo_available():
        return database_error()

    data = request.get_json(silent=True) or {}
    name = data.get("name", "").strip()
    url = data.get("url", "").strip()

    if not name or not url:
        return jsonify({
            "message": "Name and URL are required"
        }), 400

    if not url.startswith(("http://", "https://")):
        return jsonify({
            "message": "Please provide a valid HTTP or HTTPS URL"
        }), 400

    try:
        from crawler.sources import WebsiteSource

        source = WebsiteSource(name=name, url=url)
        source_id = db_manager.save_source(source)

        return jsonify({
            "message": "Source added successfully",
            "source_id": str(source_id)
        }), 201

    except Exception as e:
        logger.exception("Source save failed")
        return jsonify({"error": str(e)}), 500


# --------------------------------------------------
# User preferences
# --------------------------------------------------

@app.route("/api/preferences", methods=["GET"])
@token_required
def get_preferences(current_user):
    return jsonify(current_user.get("preferences", {}))


@app.route("/api/preferences", methods=["PUT"])
@token_required
def update_preferences(current_user):
    if not mongodb_available:
        return jsonify({"message": "MongoDB is not available"}), 503

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({"message": "Invalid preferences data"}), 400

    try:
        users_collection.update_one(
            {"_id": current_user["_id"]},
            {"$set": {"preferences": data}}
        )

        return jsonify({
            "message": "Preferences updated successfully"
        })

    except PyMongoError:
        logger.exception("Preferences update failed")
        return jsonify({"message": "Could not update preferences"}), 500


# --------------------------------------------------
# Crawler API
# --------------------------------------------------

crawler_lock = threading.Lock()
crawler_status = {
    "running": False,
    "message": "Crawler has not been started",
    "last_started": None,
    "last_finished": None,
    "error": None
}


def run_crawler_task():
    global crawler_status

    manager = None

    try:
        with crawler_lock:
            crawler_status["running"] = True
            crawler_status["message"] = "Crawler is running"
            crawler_status["last_started"] = datetime.utcnow().isoformat()
            crawler_status["error"] = None

        manager = CrawlerManager()
        manager.run_crawler_pipeline()

        crawler_status["message"] = "Crawler completed"

    except Exception as e:
        logger.exception("Crawler execution failed")
        crawler_status["message"] = "Crawler failed"
        crawler_status["error"] = str(e)

    finally:
        if manager:
            try:
                manager.close()
            except Exception:
                logger.exception("Crawler cleanup failed")

        crawler_status["running"] = False
        crawler_status["last_finished"] = datetime.utcnow().isoformat()


@app.route("/api/crawler/run", methods=["POST"])
@token_required
def run_crawler(current_user):
    if not mongo_available():
        return database_error()

    if crawler_status["running"]:
        return jsonify({
            "message": "Crawler is already running"
        }), 409

    thread = threading.Thread(
        target=run_crawler_task,
        daemon=True
    )
    thread.start()

    return jsonify({
        "message": "Crawler started successfully"
    }), 202


@app.route("/api/crawler/status", methods=["GET"])
def get_crawler_status():
    return jsonify(crawler_status)


# --------------------------------------------------
# Search announcements
# --------------------------------------------------

@app.route("/api/search", methods=["GET"])
def search_announcements():
    query = request.args.get("q", "").strip()

    if not query:
        return jsonify({
            "message": "Search query is required"
        }), 400

    if not mongo_available():
        return database_error()

    try:
        collection = db_manager.announcements_collection

        results = list(collection.find({
            "$or": [
                {"title": {"$regex": query, "$options": "i"}},
                {"content": {"$regex": query, "$options": "i"}},
                {"program": {"$regex": query, "$options": "i"}}
            ]
        }).limit(100))

        return jsonify({
            "results": serialize_to_json(results),
            "count": len(results)
        })

    except Exception as e:
        logger.exception("Announcement search failed")
        return jsonify({"error": str(e)}), 500


# --------------------------------------------------
# Database status and health
# --------------------------------------------------

@app.route("/api/status", methods=["GET"])
def database_status():
    try:
        connected = mongo_available()
        sources_count = (
            len(db_manager.get_all_sources()) if connected else 0
        )

        output_dir = CONFIG.get("output_dir", "crawled_data")
        combined_path = os.path.join(
            output_dir, "all_announcements.json"
        )

        status = {
            "mongodb_connected": connected,
            "auth_mongodb_connected": mongodb_available,
            "sources_count": sources_count,
            "combined_json_exists": os.path.exists(combined_path),
            "crawler": crawler_status,
            "timestamp": datetime.utcnow().isoformat()
        }

        if os.path.exists(combined_path):
            try:
                with open(combined_path, "r", encoding="utf-8") as file:
                    data = json.load(file)

                status["announcements_count"] = len(
                    data.get("announcements", [])
                )
                status["last_updated"] = data.get("last_updated")

            except Exception:
                status["announcements_count"] = 0

        if connected:
            status["colleges_count"] = len(
                db_manager.get_colleges(limit=10000)
            )
            status["courses_count"] = len(
                db_manager.get_recent_courses(limit=10000)
            )

        return jsonify(status)

    except Exception as e:
        logger.exception("Status check failed")
        return jsonify({
            "mongodb_connected": False,
            "error": str(e)
        }), 500


@app.route("/api/health", methods=["GET"])
def health_check():
    return jsonify({
        "status": "ok",
        "timestamp": datetime.utcnow().isoformat()
    })


# --------------------------------------------------
# College APIs
# --------------------------------------------------

@app.route("/api/colleges", methods=["GET"])
def get_colleges():
    if not mongo_available():
        return database_error()

    try:
        page, limit = get_page_params()
        location = request.args.get("location")
        category = request.args.get("category")
        rating = request.args.get("rating")

        colleges = serialize_to_json(
            db_manager.get_colleges(limit=10000)
        )

        if location:
            colleges = [
                c for c in colleges
                if location.lower() in str(c.get("location", "")).lower()
            ]

        if category:
            colleges = [
                c for c in colleges
                if category.lower() in [
                    str(cat).lower()
                    for cat in c.get("categories", [])
                ]
            ]

        if rating:
            try:
                min_rating = float(rating)
                colleges = [
                    c for c in colleges
                    if float(c.get("rating", 0) or 0) >= min_rating
                ]
            except ValueError:
                return jsonify({"error": "Invalid rating"}), 400

        colleges.sort(
            key=lambda c: float(c.get("rating", 0) or 0),
            reverse=True
        )

        total = len(colleges)
        start = (page - 1) * limit

        return jsonify({
            "colleges": colleges[start:start + limit],
            "total": total,
            "page": page,
            "per_page": limit,
            "total_pages": (total + limit - 1) // limit
        })

    except Exception as e:
        logger.exception("Colleges fetch failed")
        return jsonify({"error": str(e)}), 500


@app.route("/api/colleges/<college_id>", methods=["GET"])
def get_college(college_id):
    if not mongo_available():
        return database_error()

    try:
        colleges = serialize_to_json(
            db_manager.get_colleges(limit=10000)
        )

        college = next(
            (
                c for c in colleges
                if str(c.get("college_id")) == college_id
            ),
            None
        )

        if not college:
            return jsonify({"error": "College not found"}), 404

        courses = db_manager.get_courses_by_college(college_id)
        college["courses"] = serialize_to_json(courses)

        return jsonify(college)

    except Exception as e:
        logger.exception("College lookup failed")
        return jsonify({"error": str(e)}), 500


@app.route("/api/colleges/search", methods=["GET"])
def search_colleges():
    if not mongo_available():
        return database_error()

    try:
        page, limit = get_page_params()
        query = request.args.get("query", "").strip().lower()

        colleges = serialize_to_json(
            db_manager.get_colleges(limit=10000)
        )

        if query:
            colleges = [
                c for c in colleges
                if query in str(c.get("institute_name", c.get("name", ""))).lower()
                or query in str(c.get("location", "")).lower()
                or any(
                    query in str(cat).lower()
                    for cat in c.get("categories", [])
                )
            ]

        total = len(colleges)
        start = (page - 1) * limit

        return jsonify({
            "colleges": colleges[start:start + limit],
            "total": total,
            "page": page,
            "per_page": limit,
            "total_pages": (total + limit - 1) // limit
        })

    except Exception as e:
        logger.exception("College search failed")
        return jsonify({"error": str(e)}), 500


@app.route("/api/colleges/filters", methods=["GET"])
def get_college_filters():
    if not mongo_available():
        return database_error()

    try:
        colleges = db_manager.get_colleges(limit=10000)

        locations = sorted(set(
            c.get("location")
            for c in colleges
            if c.get("location")
        ))

        categories = sorted(set(
            category
            for c in colleges
            for category in c.get("categories", [])
            if category
        ))

        return jsonify({
            "locations": locations,
            "categories": categories,
            "ratings": [
                {"value": "3", "label": "3★ & above"},
                {"value": "4", "label": "4★ & above"}
            ]
        })

    except Exception as e:
        logger.exception("College filters failed")
        return jsonify({"error": str(e)}), 500


# --------------------------------------------------
# Course APIs
# --------------------------------------------------

@app.route("/api/courses", methods=["GET"])
def get_courses():
    if not mongo_available():
        return database_error()

    try:
        page, limit = get_page_params()

        category = request.args.get("category")
        admission_type = request.args.get("admission_type")
        duration = request.args.get("duration")
        fees = request.args.get("fees")

        courses = serialize_to_json(
            db_manager.get_recent_courses(limit=10000)
        )

        if category:
            courses = [
                c for c in courses
                if str(c.get("category", "")).lower() == category.lower()
            ]

        if admission_type:
            courses = [
                c for c in courses
                if str(c.get("admission_type", "")).lower()
                == admission_type.lower()
            ]

        if duration:
            courses = [
                c for c in courses
                if str(c.get("duration", "")).lower() == duration.lower()
            ]

        if fees:
            try:
                min_fee, max_fee = map(float, fees.split("-"))
                courses = [
                    c for c in courses
                    if min_fee <= float(
                        c.get("fees", c.get("Fee", 0)) or 0
                    ) <= max_fee
                ]
            except (ValueError, AttributeError):
                return jsonify({"error": "Invalid fee range"}), 400

        total = len(courses)
        start = (page - 1) * limit

        return jsonify({
            "courses": courses[start:start + limit],
            "total": total,
            "page": page,
            "per_page": limit,
            "total_pages": (total + limit - 1) // limit
        })

    except Exception as e:
        logger.exception("Courses fetch failed")
        return jsonify({"error": str(e)}), 500


@app.route("/api/courses/<course_id>", methods=["GET"])
def get_course(course_id):
    if not mongo_available():
        return database_error()

    try:
        courses = serialize_to_json(
            db_manager.get_recent_courses(limit=10000)
        )

        course = next(
            (
                c for c in courses
                if str(c.get("course_id", c.get("_id", ""))) == course_id
            ),
            None
        )

        if not course:
            return jsonify({"error": "Course not found"}), 404

        college_id = course.get("college_id")

        if college_id:
            colleges = serialize_to_json(
                db_manager.get_colleges(limit=10000)
            )

            college = next(
                (
                    c for c in colleges
                    if str(c.get("college_id")) == str(college_id)
                ),
                None
            )

            if college:
                course["college"] = college

        return jsonify(course)

    except Exception as e:
        logger.exception("Course lookup failed")
        return jsonify({"error": str(e)}), 500


@app.route("/api/colleges/<college_id>/courses", methods=["GET"])
def get_college_courses(college_id):
    if not mongo_available():
        return database_error()

    try:
        page, limit = get_page_params()

        courses = serialize_to_json(
            db_manager.get_courses_by_college(college_id)
        )

        total = len(courses)
        start = (page - 1) * limit

        return jsonify({
            "courses": courses[start:start + limit],
            "total": total,
            "page": page,
            "per_page": limit,
            "total_pages": (total + limit - 1) // limit
        })

    except Exception as e:
        logger.exception("College courses fetch failed")
        return jsonify({"error": str(e)}), 500


@app.route("/api/courses/search", methods=["GET"])
def search_courses():
    if not mongo_available():
        return database_error()

    try:
        page, limit = get_page_params()
        query = request.args.get("query", "").strip().lower()

        courses = serialize_to_json(
            db_manager.get_recent_courses(limit=10000)
        )

        if query:
            courses = [
                c for c in courses
                if query in str(c.get("course_name", c.get("name", ""))).lower()
                or query in str(c.get("category", "")).lower()
                or query in str(c.get("description", "")).lower()
            ]

        total = len(courses)
        start = (page - 1) * limit

        return jsonify({
            "courses": courses[start:start + limit],
            "total": total,
            "page": page,
            "per_page": limit,
            "total_pages": (total + limit - 1) // limit
        })

    except Exception as e:
        logger.exception("Course search failed")
        return jsonify({"error": str(e)}), 500


@app.route("/api/courses/filters", methods=["GET"])
def get_course_filters():
    if not mongo_available():
        return database_error()

    try:
        courses = db_manager.get_recent_courses(limit=10000)

        categories = sorted(set(
            c.get("category")
            for c in courses
            if c.get("category")
        ))

        admission_types = sorted(set(
            c.get("admission_type")
            for c in courses
            if c.get("admission_type")
        ))

        durations = sorted(set(
            c.get("duration")
            for c in courses
            if c.get("duration")
        ))

        return jsonify({
            "categories": categories,
            "admission_types": admission_types,
            "durations": durations,
            "fee_ranges": [
                {"value": "0-50000", "label": "Under ₹50,000"},
                {"value": "50000-100000", "label": "₹50,000 - ₹1,00,000"},
                {"value": "100000-200000", "label": "₹1,00,000 - ₹2,00,000"},
                {"value": "200000-500000", "label": "₹2,00,000 - ₹5,00,000"},
                {"value": "500000-1000000", "label": "Above ₹5,00,000"}
            ]
        })

    except Exception as e:
        logger.exception("Course filters failed")
        return jsonify({"error": str(e)}), 500



@app.route('/', methods=['GET'])
def home():
    return {
        "message": "Adminexus Backend is Running Successfully!",
        "status": "success"
    }, 200

# --------------------------------------------------
# Error handlers
# --------------------------------------------------

@app.errorhandler(404)
def not_found(error):
    return jsonify({"message": "Resource not found"}), 404


@app.errorhandler(500)
def server_error(error):
    logger.exception("Internal server error")
    return jsonify({"message": "Internal server error"}), 500


# --------------------------------------------------
# Run application
# --------------------------------------------------

if __name__ == "__main__":
    app.run(
        host=CONFIG.get("flask_host", "0.0.0.0"),
        port=CONFIG.get("flask_port", 5000),
        debug=CONFIG.get("flask_debug", True)
    )
