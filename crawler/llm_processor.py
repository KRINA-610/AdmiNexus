
import json
import re
import google.generativeai as genai
from bs4 import BeautifulSoup
from crawler.config import CONFIG


class LLMProcessor:

    def __init__(self):
        self.api_available = False
        self.model = None

        api_key = CONFIG.get("gemini_api_key", "").strip()
        model_name = CONFIG.get("gemini_model", "gemini-3.8-flash")

        if not api_key:
            print("Gemini API key is missing.")
            return

        try:
            genai.configure(api_key=api_key)
            self.model = genai.GenerativeModel(model_name)
            self.api_available = True
            print(f"Gemini model initialized: {model_name}")
        except Exception as error:
            print(f"Gemini initialization failed: {error}")

    def _extract_text_from_html(self, html):
        if not html:
            return ""

        soup = BeautifulSoup(html, "html.parser")

        for element in soup([
            "script", "style", "nav", "footer",
            "header", "noscript", "svg"
        ]):
            element.decompose()

        return soup.get_text(separator=" ", strip=True)[:40000]

    def _extract_json(self, response_text):
        if not response_text:
            raise ValueError("Empty Gemini response.")

        response_text = response_text.strip()
        response_text = re.sub(
            r"^```(?:json)?\s*", "", response_text,
            flags=re.IGNORECASE
        )
        response_text = re.sub(r"\s*```$", "", response_text)

        start = response_text.find("{")
        end = response_text.rfind("}")

        if start == -1 or end == -1:
            raise ValueError("Valid JSON object not found.")

        return json.loads(response_text[start:end + 1])

    def _generate_content(self, prompt):
        if not self.model:
            raise RuntimeError("Gemini model is not initialized.")

        try:
            response = self.model.generate_content(prompt)

            if not response or not response.text:
                raise ValueError("Gemini returned an empty response.")

            return response.text

        except Exception as error:
            if (
                "ResourceExhausted" in str(error)
                or "429" in str(error)
                or "quota" in str(error).lower()
            ):
                print("Gemini API quota exceeded.")

            print(f"Gemini API Error: {repr(error)}")
            raise

    def extract_announcements(self, crawled_data):
        source_name = crawled_data.get("source_name", "Unknown")
        source_url = crawled_data.get("source_url", "")
        html = crawled_data.get("full_html", "")

        if not html:
            return {
                "source_name": source_name,
                "source_url": source_url,
                "college_info": {},
                "extracted_announcements": [],
                "status": "failed",
                "error": "No HTML content available."
            }

        if not self.api_available or not self.model:
            return {
                "source_name": source_name,
                "source_url": source_url,
                "college_info": {},
                "extracted_announcements": [],
                "status": "failed",
                "error": "Gemini API is not available."
            }

        website_text = self._extract_text_from_html(html)

        if not website_text:
            return {
                "source_name": source_name,
                "source_url": source_url,
                "college_info": {},
                "extracted_announcements": [],
                "status": "failed",
                "error": "Could not extract website text."
            }

        prompt = f"""
You are an official college website data extraction assistant.

Extract information ONLY when it is explicitly supported by
the supplied official website content.

Never guess, estimate, assume, or invent any value.
Do not use general knowledge to fill missing information.
If a value is unavailable, return an empty string.
For yes/no fields, return true, false, or null only when
the website clearly confirms the information.

Return ONLY valid JSON in this structure:

{{
  "college_info": {{
    "name": "",
    "location": "",
    "state": "",
    "city": "",
    "affiliation": "",
    "description": "",
    "website": "",
    "established": "",
    "accreditation": "",
    "ranking": "",
    "nirf_ranking": "",
    "awards": "",
    "annual_fees": "",
    "scholarship_available": null,
    "scholarship_details": "",
    "avg_placement_package": "",
    "campus_size": "",
    "hostel_available": null,
    "hostel_details": "",
    "library": null,
    "library_details": "",
    "sports_facility": null,
    "sports_details": "",
    "computer_labs": null,
    "computer_labs_details": "",
    "wifi_campus": null,
    "wifi_details": "",
    "student_faculty_ratio": "",
    "acceptance_rate": "",
    "admission_process": "",
    "entrance_exams": ""
  }},
  "course_offerings": [
    {{
      "course_name": "",
      "category": "",
      "sub_category": "",
      "duration": "",
      "seats": null,
      "fee": null,
      "eligibility": "",
      "admission_type": "",
      "application_start_date": "",
      "application_end_date": "",
      "announcement_date": "",
      "payment_modes": [],
      "link": ""
    }}
  ]
}}

Important rules:
1. Preserve original units and currency for fees and campus size.
2. Placement package must be clearly identified as average,
   not highest package.
3. Do not confuse institution ranking with course ranking.
4. Include the ranking organization and year if available.
5. Do not treat an unmentioned facility as unavailable.
6. Do not treat scholarship details as proof that all students
   receive scholarships.
7. Use only information about this institution.
8. Extract courses only when they are explicitly listed.
9. Do not create fictional course records.
10. Use the supplied source URL as website when appropriate.
11. For unavailable information, use empty strings or null.

SOURCE NAME: {source_name}
SOURCE URL: {source_url}

OFFICIAL WEBSITE CONTENT:
{website_text}
"""

        try:
            response_text = self._generate_content(prompt)
            extracted_data = self._extract_json(response_text)

            college_info = extracted_data.get("college_info", {})
            courses = extracted_data.get("course_offerings", [])

            if not isinstance(college_info, dict):
                college_info = {}

            if not isinstance(courses, list):
                courses = []

            valid_courses = []

            for course in courses:
                if not isinstance(course, dict):
                    continue

                if str(course.get("course_name", "")).strip():
                    valid_courses.append(course)

            college_info["name"] = (
                college_info.get("name") or source_name
            )
            college_info["website"] = (
                college_info.get("website") or source_url
            )

            return {
                "source_name": source_name,
                "source_url": source_url,
                "page_title": crawled_data.get("page_title", ""),
                "crawled_at": crawled_data.get("crawled_at", ""),
                "college_info": college_info,
                "extracted_announcements": valid_courses,
                "status": "success",
                "error": None
            }

        except Exception as error:
            print(f"Data extraction failed for {source_name}: {error}")

            return {
                "source_name": source_name,
                "source_url": source_url,
                "college_info": {},
                "extracted_announcements": [],
                "status": "failed",
                "error": str(error)
            }
