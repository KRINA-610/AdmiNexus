# crawler/webcrawler.py
import time
from datetime import datetime
from typing import Dict, Optional
from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.chrome.service import Service
from selenium.common.exceptions import TimeoutException
from selenium.webdriver.support.ui import WebDriverWait
from webdriver_manager.chrome import ChromeDriverManager
from crawler.config import CONFIG
from crawler.sources import WebsiteSource

class WebCrawler:
    """Handles web crawling for educational announcements."""
    def __init__(self):
        self.setup_webdriver()
    
    def setup_webdriver(self):
        chrome_options = Options()
        chrome_options.add_argument("--headless")
        chrome_options.add_argument("--disable-gpu")
        chrome_options.add_argument("--no-sandbox")
        chrome_options.add_argument("--disable-dev-shm-usage")
        chrome_options.add_argument('--ignore-certificate-errors')
        chrome_options.add_argument('--ignore-ssl-errors')
        # Performance improvements
        chrome_options.add_argument("--disable-extensions")
        chrome_options.add_argument("--disable-notifications")
        # Block images to improve loading times
        chrome_options.add_argument("--blink-settings=imagesEnabled=false")
        # Disable the TensorFlow warning by adding this flag
        chrome_options.add_argument("--disable-features=BlinkGenPropertyTrees")
        
        self.driver = webdriver.Chrome(
            service=Service(ChromeDriverManager().install()),
            options=chrome_options
        )
        # Set page load timeout
        self.driver.set_page_load_timeout(CONFIG["page_load_timeout"])
    
    def crawl_website(self, source: WebsiteSource) -> Optional[Dict]:
        print(f"Crawling {source.name} at {source.url}")
        
        # Special handling for known problematic sites
        if "viteee.vit.ac.in" in source.url:
            # Try an alternative URL for VIT
            alternative_url = "https://vit.ac.in/admissions"
            print(f"Using alternative URL for VIT: {alternative_url}")
            source.url = alternative_url
        
        # Three attempts to load the page
        for attempt in range(3):
            try:
                self.driver.get(source.url)
                
                # Wait for page to load (but don't wait for all resources)
                WebDriverWait(self.driver, 30).until(
                    lambda d: d.execute_script('return document.readyState') != 'loading'
                )
                
                # Give a small delay to let critical elements render
                time.sleep(CONFIG["crawler_delay"])
                
                # Get the page title and full HTML
                page_title = self.driver.title
                page_html = self.driver.page_source
                
                return {
                    "source_name": source.name,
                    "source_url": source.url,
                    "page_title": page_title,
                    "full_html": page_html,
                    "crawled_at": datetime.now().isoformat()
                }
                
            except TimeoutException:
                print(f"Timeout on attempt {attempt+1} for {source.name}")
                if attempt < 2:  # If this is not the last attempt
                    print("Retrying with a higher timeout...")
                    self.driver.set_page_load_timeout(CONFIG["page_load_timeout"] * 2)  # Double the timeout
                else:
                    print(f"All attempts failed for {source.name}")
                    # Try to at least get partial content if available
                    try:
                        page_title = self.driver.title
                        page_html = self.driver.page_source
                        
                        return {
                            "source_name": source.name,
                            "source_url": source.url,
                            "page_title": page_title,
                            "full_html": page_html,
                            "crawled_at": datetime.now().isoformat(),
                            "partial_load": True
                        }
                    except:
                        pass
            except Exception as e:
                print(f"Error crawling {source.name} on attempt {attempt+1}: {str(e)}")
                if attempt < 2:
                    print("Retrying...")
                    time.sleep(5)  # Wait a bit before retrying
        
        return None
    
    def close(self):
        if hasattr(self, 'driver'):
            self.driver.quit()
