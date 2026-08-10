# crawler/llm_processor.py
import json
import re
from bs4 import BeautifulSoup
from tenacity import retry, stop_after_attempt, wait_exponential
import google.generativeai as genai
from crawler.config import CONFIG
import os

class LLMProcessor:
    """Processes crawled content using LLM to extract structured data."""
    
    def __init__(self):
        self.api_key = CONFIG["gemini_api_key"]
        if not self.api_key:
            print("Warning: No Gemini API key found. Using mock responses.")
            self.api_available = False
        else:
            try:
                # Configure the Gemini API
                genai.configure(api_key=self.api_key)
                self.model = genai.GenerativeModel(CONFIG["gemini_model"])
                # Test API with a simple request
                self.model.generate_content("Hello")
                self.api_available = True
                print("Successfully connected to Gemini API")
            except Exception as e:
                print(f"Error initializing Gemini API: {str(e)}")
                self.api_available = False
    
    def _extract_text_from_html(self, html_content):
        """Extract readable text from HTML to send to LLM."""
        soup = BeautifulSoup(html_content, 'html.parser')
        
        # Remove script and style elements
        for script in soup(["script", "style", "nav", "footer", "header"]):
            script.extract()
        
        # Get text
        text = soup.get_text(separator='\n', strip=True)
        
        # Clean up text (multiple newlines, etc.)
        lines = (line.strip() for line in text.splitlines())
        chunks = (phrase.strip() for line in lines for phrase in line.split("  "))
        text = '\n'.join(chunk for chunk in chunks if chunk)
        
        # Trim if too long (to fit LLM context)
        if len(text) > 15000:
            text = text[:15000] + "...[truncated]"
            
        return text
    
    @retry(stop=stop_after_attempt(3), wait=wait_exponential(multiplier=1, min=4, max=10))
    def extract_announcements(self, crawled_data: dict) -> dict:
        # Extract text content from the HTML
        text_content = self._extract_text_from_html(crawled_data["full_html"])
        
        # If API is not available, use mock data
        if not self.api_available:
            extracted_data = self._generate_mock_announcements(
                crawled_data["source_name"], 
                crawled_data["page_title"]
            )
            crawled_data["extracted_announcements"] = extracted_data
            return crawled_data
        
        # Prepare the prompt for Gemini
        prompt = f"""
You are an AI assistant specialized in extracting educational institution information and course offerings from university websites.

Extract ALL relevant information from the following university website:

1. First, extract college/institution details:
   - institution_name: The full name of the university/institution
   - state: The state where the institution is located
   - city: The city where the institution is located
   - affiliation: Type of institution (e.g., "Deemed University", "State University", "Private University")
   - description: A brief description of the institution

2. Then, extract each course offered by this institution with the following information:
   - program: The program name (e.g., "B.Tech Computer Science", "MBA Finance", etc.)
   - admission_level: Either "UG" for undergraduate or "PG" for postgraduate
   - admission_type: Either "Entrance-based" or "Merit-based"
   - data_source_url: The URL of the announcement
   - duration: Course duration (e.g., "4 years", "2 years")
   - seats: Number of available seats (if mentioned)
   - admission_schedule: 
     * application_start_date: When applications open (YYYY-MM-DD format)
     * application_end_date: When applications close (YYYY-MM-DD format)
     * exam_date: When the entrance exam is (if applicable)
   - eligibility_criteria: The eligibility requirements
   - form_fee: The application form fee (as a number)
   - payment_modes: Array of payment methods (e.g., ["Credit Card", "UPI"])
   - form_submission_url: The URL where the form can be submitted

Website: {crawled_data["source_name"]}
Page Title: {crawled_data["page_title"]}

Text content:
{text_content}

Return your response as a JSON object with two keys:
1. "college_info" - containing the college details
2. "course_offerings" - an array of courses offered

If no relevant information is found, provide best-guess values for college_info and an empty array for course_offerings.
Output as JSON only with no additional text.
"""
        try:
            # Generate content using Gemini
            response = self.model.generate_content(prompt)
            
            # Extract response text
            response_text = response.text
            
            # Find the JSON part in the response (the LLM might wrap it in markdown code blocks)
            json_match = re.search(r'```json\n(.*?)\n```', response_text, re.DOTALL)
            if json_match:
                extracted_data = json.loads(json_match.group(1))
            else:
                # Try to extract as plain JSON
                extracted_data = json.loads(response_text)
            
            # Convert the new format to be compatible with the rest of the system
            # Map the course offerings to the "extracted_announcements" field
            if "course_offerings" in extracted_data:
                courses = extracted_data["course_offerings"]
                # For each course, make sure it has required fields from college_info
                if "college_info" in extracted_data:
                    college_info = extracted_data["college_info"]
                    for course in courses:
                        course["institution_name"] = college_info.get("institution_name", crawled_data["source_name"])
                        course["state"] = college_info.get("state", "")
                        
                crawled_data["extracted_announcements"] = courses
                crawled_data["college_info"] = extracted_data.get("college_info", {})
            else:
                # Fall back to old format if the new one isn't available
                crawled_data["extracted_announcements"] = extracted_data
            
            return crawled_data
            
        except Exception as e:
            print(f"LLM processing error: {str(e)}")
            # Use mock data as fallback
            extracted_data = self._generate_mock_announcements(
                crawled_data["source_name"], 
                crawled_data["page_title"]
            )
            crawled_data["extracted_announcements"] = extracted_data
            crawled_data["error"] = str(e)
            return crawled_data
    
    def _generate_mock_announcements(self, source_name: str, page_title: str) -> list:
        """Generate mock announcements for testing."""
        # Create a mock response that matches our new format
        college_info = {
            "institution_name": source_name,
            "state": "Test State",
            "city": "Test City",
            "affiliation": "Deemed University",
            "description": page_title or f"Description for {source_name}"
        }
        
        courses = [{
            "program": "B.Tech Computer Science",
            "admission_level": "UG",
            "admission_type": "Entrance-based",
            "data_source_url": "http://test.edu/",
            "duration": "4 years",
            "seats": 120,
            "admission_schedule": {
                "application_start_date": "2025-03-01",
                "application_end_date": "2025-05-15",
                "exam_date": "2025-06-10"
            },
            "eligibility_criteria": "Minimum 60% in 12th grade",
            "form_fee": 1500,
            "payment_modes": ["Credit Card", "UPI"],
            "form_submission_url": "http://test.edu/form"
        }]
        
        # For compatibility with the old system, we need to return the courses array
        return courses
