# /backend/app.py

from flask import Flask, jsonify, request, abort, send_file
from flask_cors import CORS
import pymongo
from pymongo import MongoClient
import os
import json
from datetime import datetime, timedelta
from bson import ObjectId, json_util
from functools import wraps
import jwt
from werkzeug.security import generate_password_hash, check_password_hash
import sys
import os

# Add the project root to Python path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# Import project modules
from backend.db_manager import DatabaseManager
from crawler.config import CONFIG
from crawler.crawler_manager import CrawlerManager

# initialize Flask app
app = Flask(__name__)
CORS(app)  # Enable CORS for all routes

# Configuration from CONFIG
app.config.update(
    SECRET_KEY=os.environ.get('SECRET_KEY', 'dev-secret-key'),
    MONGODB_URI=CONFIG['mongodb_uri'],
    DB_NAME=CONFIG['db_name'],
    JWT_EXPIRATION=86400  # 24 hours in seconds
)

# Custom JSON encoder for MongoDB ObjectId
class MongoJSONEncoder(json.JSONEncoder):
    def default(self, obj):
        try:
            if isinstance(obj, ObjectId):
                return str(obj)
            if isinstance(obj, datetime):
                return obj.isoformat()
            return json_util.default(obj)
        except TypeError:
            return str(obj)

app.json_encoder = MongoJSONEncoder

# Create a function to safely serialize MongoDB documents
def serialize_to_json(obj):
    """Convert MongoDB BSON to JSON-serializable format."""
    return json.loads(json_util.dumps(obj))

# Create database manager instance
db_manager = DatabaseManager()

# If MongoDB is not available, connect directly for auth functions
try:
    client = MongoClient(app.config['MONGODB_URI'], serverSelectionTimeoutMS=5000)
    client.admin.command('ping')
    db = client[app.config['DB_NAME']]
    users_collection = db['users']
    mongodb_available = True
except Exception as e:
    print(f"Warning: Direct MongoDB connection failed for auth: {str(e)}")
    print("User authentication features may be limited")
    mongodb_available = False
    # Set up a placeholder for users collection
    class MockCollection:
        def find_one(self, *args, **kwargs):
            return None
        def insert_one(self, *args, **kwargs):
            class MockResult:
                @property
                def inserted_id(self):
                    return "mock-id"
            return MockResult()
    users_collection = MockCollection()

# Authentication decorator
def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None
        
        # Check if token is in headers
        if 'Authorization' in request.headers:
            auth_header = request.headers['Authorization']
            if auth_header.startswith('Bearer '):
                token = auth_header.split(' ')[1]
        
        if not token:
            return jsonify({'message': 'Token is missing'}), 401
        
        try:
            # Decode token
            data = jwt.decode(token, app.config['SECRET_KEY'], algorithms=["HS256"])
            current_user = users_collection.find_one({'_id': ObjectId(data['user_id'])})
            
            if not current_user:
                return jsonify({'message': 'User not found'}), 401
            
        except jwt.ExpiredSignatureError:
            return jsonify({'message': 'Token has expired'}), 401
        except jwt.InvalidTokenError:
            return jsonify({'message': 'Invalid token'}), 401
        
        return f(current_user, *args, **kwargs)
    
    return decorated

# User registration
@app.route('/api/register', methods=['POST'])
def register():
    if not mongodb_available:
        return jsonify({'message': 'MongoDB not available for user registration'}), 503
        
    data = request.get_json()
    
    # Check if required fields are present
    if not data or not data.get('email') or not data.get('password'):
        return jsonify({'message': 'Email and password are required'}), 400
    
    # Check if user already exists
    if users_collection.find_one({'email': data['email']}):
        return jsonify({'message': 'User already exists'}), 409
    
    # Create new user
    hashed_password = generate_password_hash(data['password'])
    new_user = {
        'email': data['email'],
        'password': hashed_password,
        'created_at': datetime.now(),
        'preferences': {
            'notification_enabled': True,
            'topics_of_interest': [],
            'followed_institutions': []
        }
    }
    
    # Insert user to database
    result = users_collection.insert_one(new_user)
    
    return jsonify({
        'message': 'User registered successfully',
        'user_id': str(result.inserted_id)
    }), 201

# User login
@app.route('/api/login', methods=['POST'])
def login():
    if not mongodb_available:
        return jsonify({'message': 'MongoDB not available for user login'}), 503
        
    data = request.get_json()
    
    # Check if required fields are present
    if not data or not data.get('email') or not data.get('password'):
        return jsonify({'message': 'Email and password are required'}), 400
    
    # Find user
    user = users_collection.find_one({'email': data['email']})
    
    # Check if user exists and password is correct
    if not user or not check_password_hash(user['password'], data['password']):
        return jsonify({'message': 'Invalid credentials'}), 401
    
    # Generate token
    token = jwt.encode({
        'user_id': str(user['_id']),
        'exp': datetime.utcnow() + timedelta(seconds=app.config['JWT_EXPIRATION'])
    }, app.config['SECRET_KEY'], algorithm="HS256")
    
    return jsonify({
        'message': 'Login successful',
        'token': token,
        'user_id': str(user['_id']),
        'email': user['email']
    }), 200

# Get all announcements from database
@app.route('/api/announcements', methods=['GET'])
def get_announcements():
    # Get query parameters
    page = int(request.args.get('page', 1))
    per_page = int(request.args.get('per_page', 10))
    source = request.args.get('source')
    keyword = request.args.get('keyword')
    announcement_type = request.args.get('type')
    
    # Get announcements from database manager
    if source:
        announcements = db_manager.get_announcements_by_source(source)
    else:
        announcements = db_manager.get_recent_announcements(limit=100)  # Get more to filter
    
    # Filter by keyword if provided
    if keyword:
        keyword = keyword.lower()
        announcements = [
            a for a in announcements if (
                keyword in a.get('title', '').lower() or 
                keyword in a.get('content', '').lower()
            )
        ]
    
    # Filter by type if provided
    if announcement_type:
        announcements = [a for a in announcements if a.get('type') == announcement_type]
    
    # Pagination
    total = len(announcements)
    start_idx = (page - 1) * per_page
    end_idx = start_idx + per_page
    announcements_page = announcements[start_idx:end_idx]
    
    return jsonify({
        'announcements': announcements_page,
        'total': total,
        'page': page,
        'per_page': per_page,
        'total_pages': (total + per_page - 1) // per_page
    })

# Get combined announcements JSON file
@app.route('/api/announcements-file', methods=['GET'])
def get_announcements_file():
    combined_file_path = f"{CONFIG['output_dir']}/all_announcements.json"
    
    if os.path.exists(combined_file_path):
        # Load JSON to modify before sending
        try:
            with open(combined_file_path, 'r') as f:
                data = json.load(f)
                
            # Get query parameters for filtering
            source = request.args.get('source')
            keyword = request.args.get('keyword')
            announcement_type = request.args.get('type')
            
            # Filter announcements if parameters provided
            if source or keyword or announcement_type:
                filtered = data["announcements"]
                
                if source:
                    filtered = [a for a in filtered if a.get('source_name') == source]
                
                if keyword:
                    keyword = keyword.lower()
                    filtered = [
                        a for a in filtered if (
                            keyword in a.get('Title', '').lower() or 
                            keyword in a.get('Content', '').lower()
                        )
                    ]
                
                if announcement_type:
                    filtered = [a for a in filtered if a.get('Type') == announcement_type]
                
                data["announcements"] = filtered
                data["filtered"] = True
            
            return jsonify(data)
        except (json.JSONDecodeError, FileNotFoundError):
            return jsonify({"error": "Could not parse announcements file"}), 500
    else:
        return jsonify({"error": "Announcements file not found"}), 404

# Get a specific announcement
@app.route('/api/announcements/<announcement_id>', methods=['GET'])
def get_announcement(announcement_id):
    try:
        # Find announcement in MongoDB
        announcement = None
        if mongodb_available:
            announcement = db_manager.announcements_collection.find_one({"_id": ObjectId(announcement_id)})
        
        if announcement:
            return jsonify(announcement)
        else:
            # If not in MongoDB, try to find in the JSON file
            combined_file_path = f"{CONFIG['output_dir']}/all_announcements.json"
            
            if os.path.exists(combined_file_path):
                with open(combined_file_path, 'r') as f:
                    data = json.load(f)
                
                # Look for announcement with matching ID (this is approximate since IDs in JSON might differ)
                for ann in data.get("announcements", []):
                    if str(ann.get("_id", "")) == announcement_id:
                        return jsonify(ann)
            
            return jsonify({"error": "Announcement not found"}), 404
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# Get all sources
@app.route('/api/sources', methods=['GET'])
def get_sources():
    sources = db_manager.get_all_sources()
    return jsonify([s.to_dict() for s in sources])

# Add a new source (admin only)
@app.route('/api/sources', methods=['POST'])
@token_required
def add_source(current_user):
    # Check if user is admin (you might want to add a role field to users)
    
    data = request.get_json()
    
    # Validate required fields
    if not data or not data.get('name') or not data.get('url'):
        return jsonify({'message': 'Name and URL are required'}), 400
    
    # Create new source
    from crawler.sources import WebsiteSource
    new_source = WebsiteSource(
        name=data['name'],
        url=data['url']
    )
    
    # Save to database
    source_id = db_manager.save_source(new_source)
    
    return jsonify({
        'message': 'Source added successfully',
        'source_id': source_id
    }), 201

# Get user preferences
@app.route('/api/preferences', methods=['GET'])
@token_required
def get_preferences(current_user):
    return jsonify(current_user.get('preferences', {}))

# Update user preferences
@app.route('/api/preferences', methods=['PUT'])
@token_required
def update_preferences(current_user):
    data = request.get_json()
    
    if not data:
        return jsonify({'message': 'No data provided'}), 400
    
    # Update preferences
    users_collection.update_one(
        {'_id': current_user['_id']},
        {'$set': {'preferences': data}}
    )
    
    return jsonify({'message': 'Preferences updated successfully'})

# Run crawler (admin only)
@app.route('/api/crawler/run', methods=['POST'])
@token_required
def run_crawler(current_user):
    # Check if user is admin
    # if not current_user.get('is_admin', False):
    #     return jsonify({'message': 'Admin access required'}), 403
    
    # Run crawler in a background thread
    import threading
    def run_crawler_task():
        manager = CrawlerManager()
        manager.run_crawler_pipeline()
        manager.close()
    
    thread = threading.Thread(target=run_crawler_task)
    thread.start()
    
    return jsonify({'message': 'Crawler started successfully'})

# Search announcements
@app.route('/api/search', methods=['GET'])
def search_announcements():
    query = request.args.get('q', '')
    if not query:
        return jsonify({'message': 'Search query is required'}), 400
    
    # Search in MongoDB if available
    if mongodb_available:
        result = db_manager.announcements_collection.find({
            '$or': [
                {'title': {'$regex': query, '$options': 'i'}},
                {'content': {'$regex': query, '$options': 'i'}}
            ]
        }).limit(100)
        
        return jsonify({
            'results': list(result),
            'count': len(list(result))
        })
    else:
        # Search in JSON file
        combined_file_path = f"{CONFIG['output_dir']}/all_announcements.json"
        
        if os.path.exists(combined_file_path):
            with open(combined_file_path, 'r') as f:
                data = json.load(f)
            
            # Filter announcements by query
            query = query.lower()
            results = [
                a for a in data.get("announcements", []) if (
                    query in a.get('Title', '').lower() or 
                    query in a.get('Content', '').lower()
                )
            ]
            
            return jsonify({
                'results': results,
                'count': len(results)
            })
        else:
            return jsonify({'results': [], 'count': 0})

# Get database status
@app.route('/api/status', methods=['GET'])
def database_status():
    status = {
        'mongodb_connected': db_manager.using_mongodb,
        'sources_count': len(db_manager.get_all_sources()),
        'combined_json_exists': os.path.exists(f"{CONFIG['output_dir']}/all_announcements.json"),
        'timestamp': datetime.now().isoformat()
    }
    
    # Get combined JSON info if it exists
    combined_file_path = f"{CONFIG['output_dir']}/all_announcements.json"
    if os.path.exists(combined_file_path):
        try:
            with open(combined_file_path, 'r') as f:
                data = json.load(f)
            status['announcements_count'] = len(data.get('announcements', []))
            status['last_updated'] = data.get('last_updated')
        except:
            status['announcements_count'] = 0
    
    return jsonify(status)

# Health check endpoint
@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({
        'status': 'ok',
        'timestamp': datetime.now().isoformat()
    })

# College and Course endpoints

# Get all colleges with optional filtering
@app.route('/api/colleges', methods=['GET'])
def get_colleges():
    try:
        # Get query parameters
        page = int(request.args.get('page', 1))
        per_page = int(request.args.get('limit', 10))
        location = request.args.get('location')
        category = request.args.get('category')
        rating = request.args.get('rating')
        
        # Get colleges from database
        colleges = db_manager.get_colleges(limit=100)  # Get more than needed for filtering
        
        # Convert ObjectId to string for serialization
        colleges = serialize_to_json(colleges)
        
        # Apply filters if provided
        if location:
            colleges = [c for c in colleges if c.get('location', '').lower() == location.lower()]
        
        if category:
            colleges = [c for c in colleges if category.lower() in [cat.lower() for cat in c.get('categories', [])]]
        
        if rating:
            min_rating = float(rating)
            colleges = [c for c in colleges if c.get('rating', 0) >= min_rating]
            
        # Sort by rating descending by default
        colleges.sort(key=lambda x: x.get('rating', 0), reverse=True)
        
        # Pagination
        total = len(colleges)
        start_idx = (page - 1) * per_page
        end_idx = start_idx + per_page
        colleges_page = colleges[start_idx:end_idx]
        
        return jsonify({
            'colleges': colleges_page,
            'total': total,
            'page': page,
            'per_page': per_page,
            'total_pages': (total + per_page - 1) // per_page
        })
        
    except Exception as e:
        print(f"Error fetching colleges: {str(e)}")
        return jsonify({"error": str(e)}), 500

# Get college by ID
@app.route('/api/colleges/<college_id>', methods=['GET'])
def get_college(college_id):
    try:
        # Find college in MongoDB
        colleges = db_manager.get_colleges()
        colleges = serialize_to_json(colleges)
        college = next((c for c in colleges if str(c.get('college_id')) == college_id), None)
        
        if college:
            # Get courses for this college
            courses = db_manager.get_courses_by_college(college_id)
            courses = serialize_to_json(courses)
            college['courses'] = courses
            return jsonify(college)
        else:
            return jsonify({"error": "College not found"}), 404
            
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# Search colleges
@app.route('/api/colleges/search', methods=['GET'])
def search_colleges():
    try:
        # Get query parameters
        page = int(request.args.get('page', 1))
        per_page = int(request.args.get('limit', 10))
        query = request.args.get('query', '').lower()
        
        # Get colleges from database
        colleges = db_manager.get_colleges(limit=100)
        
        # Filter by search query
        if query:
            colleges = [c for c in colleges if (
                query in c.get('institute_name', '').lower() or
                query in c.get('location', '').lower() or
                any(query in cat.lower() for cat in c.get('categories', []))
            )]
            
        # Pagination
        total = len(colleges)
        start_idx = (page - 1) * per_page
        end_idx = start_idx + per_page
        colleges_page = colleges[start_idx:end_idx]
        
        return jsonify({
            'colleges': colleges_page,
            'total': total,
            'page': page,
            'per_page': per_page,
            'total_pages': (total + per_page - 1) // per_page
        })
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# Get college filter options
@app.route('/api/colleges/filters', methods=['GET'])
def get_college_filters():
    try:
        # Get colleges from database to extract filter values
        colleges = db_manager.get_colleges(limit=100)
        
        # Extract unique locations
        locations = sorted(list(set(c.get('location') for c in colleges if c.get('location'))))
        
        # Extract unique categories
        all_categories = []
        for college in colleges:
            categories = college.get('categories', [])
            all_categories.extend(categories)
        categories = sorted(list(set(all_categories)))
        
        # Create rating options
        ratings = [
            {"value": "3", "label": "3★ & above"},
            {"value": "4", "label": "4★ & above"}
        ]
        
        return jsonify({
            'locations': locations,
            'categories': categories,
            'ratings': ratings
        })
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# Get all courses with optional filtering
@app.route('/api/courses', methods=['GET'])
def get_courses():
    try:
        # Get query parameters
        page = int(request.args.get('page', 1))
        per_page = int(request.args.get('limit', 10))
        category = request.args.get('category')
        admission_type = request.args.get('admission_type')
        duration = request.args.get('duration')
        fees = request.args.get('fees')
        
        # Get courses from database
        courses = db_manager.get_recent_courses(limit=100)  # Get more than needed for filtering
        
        # Convert ObjectId to string for serialization
        courses = serialize_to_json(courses)
        
        # Apply filters
        if category:
            courses = [c for c in courses if c.get('category', '').lower() == category.lower()]
        
        if admission_type:
            courses = [c for c in courses if c.get('admission_type', '').lower() == admission_type.lower()]
        
        if duration:
            courses = [c for c in courses if c.get('duration', '').lower() == duration.lower()]
        
        if fees:
            # Parse fee range (format: min-max)
            try:
                min_fee, max_fee = map(float, fees.split('-'))
                courses = [c for c in courses if min_fee <= float(c.get('fees', 0)) <= max_fee]
            except (ValueError, AttributeError):
                pass
        
        # Pagination
        total = len(courses)
        start_idx = (page - 1) * per_page
        end_idx = start_idx + per_page
        courses_page = courses[start_idx:end_idx]
        
        return jsonify({
            'courses': courses_page,
            'total': total,
            'page': page,
            'per_page': per_page,
            'total_pages': (total + per_page - 1) // per_page
        })
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# Get course by ID
@app.route('/api/courses/<course_id>', methods=['GET'])
def get_course(course_id):
    try:
        # Get courses from database
        all_courses = db_manager.get_recent_courses(limit=100)
        course = next((c for c in all_courses if str(c.get('course_id')) == course_id), None)
        
        if course:
            # Get college information
            colleges = db_manager.get_colleges()
            college = next((c for c in colleges if str(c.get('college_id')) == course.get('college_id')), None)
            
            if college:
                course['college'] = college
                
            return jsonify(course)
        else:
            return jsonify({"error": "Course not found"}), 404
            
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# Get courses by college ID
@app.route('/api/colleges/<college_id>/courses', methods=['GET'])
def get_college_courses(college_id):
    try:
        # Get query parameters
        page = int(request.args.get('page', 1))
        per_page = int(request.args.get('limit', 10))
        
        # Get courses from database
        courses = db_manager.get_courses_by_college(college_id)
        
        # Pagination
        total = len(courses)
        start_idx = (page - 1) * per_page
        end_idx = start_idx + per_page
        courses_page = courses[start_idx:end_idx]
        
        return jsonify({
            'courses': courses_page,
            'total': total,
            'page': page,
            'per_page': per_page,
            'total_pages': (total + per_page - 1) // per_page
        })
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# Search courses
@app.route('/api/courses/search', methods=['GET'])
def search_courses():
    try:
        # Get query parameters
        page = int(request.args.get('page', 1))
        per_page = int(request.args.get('limit', 10))
        query = request.args.get('query', '').lower()
        
        # Get courses from database
        courses = db_manager.get_recent_courses(limit=100)
        
        # Filter by search query
        if query:
            courses = [c for c in courses if (
                query in c.get('name', '').lower() or
                query in c.get('category', '').lower() or
                query in c.get('description', '').lower()
            )]
            
        # Pagination
        total = len(courses)
        start_idx = (page - 1) * per_page
        end_idx = start_idx + per_page
        courses_page = courses[start_idx:end_idx]
        
        return jsonify({
            'courses': courses_page,
            'total': total,
            'page': page,
            'per_page': per_page,
            'total_pages': (total + per_page - 1) // per_page
        })
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# Get course filter options
@app.route('/api/courses/filters', methods=['GET'])
def get_course_filters():
    try:
        # Get courses from database to extract filter values
        courses = db_manager.get_recent_courses(limit=100)
        
        # Extract unique categories
        categories = sorted(list(set(c.get('category') for c in courses if c.get('category'))))
        
        # Extract unique admission types
        admission_types = sorted(list(set(c.get('admission_type') for c in courses if c.get('admission_type'))))
        
        # Extract unique durations
        durations = sorted(list(set(c.get('duration') for c in courses if c.get('duration'))))
        
        # Create fee ranges
        fee_ranges = [
            {"value": "0-50000", "label": "Under ₹50,000"},
            {"value": "50000-100000", "label": "₹50,000 - ₹1,00,000"},
            {"value": "100000-200000", "label": "₹1,00,000 - ₹2,00,000"},
            {"value": "200000-500000", "label": "₹2,00,000 - ₹5,00,000"},
            {"value": "500000-1000000", "label": "Above ₹5,00,000"}
        ]
        
        return jsonify({
            'categories': categories,
            'admission_types': admission_types,
            'durations': durations,
            'fee_ranges': fee_ranges
        })
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# Error handlers
@app.errorhandler(404)
def not_found(e):
    return jsonify({'message': 'Resource not found'}), 404

@app.errorhandler(500)
def server_error(e):
    return jsonify({'message': 'Internal server error'}), 500

if __name__ == '__main__':
    app.run(
        host=CONFIG.get('flask_host', '0.0.0.0'),
        port=CONFIG.get('flask_port', 5000),
        debug=CONFIG.get('flask_debug', True)
    )