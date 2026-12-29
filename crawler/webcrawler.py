
import time
from datetime import datetime, timezone
from urllib.parse import urljoin, urlparse

from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.common.exceptions import (
    TimeoutException,
    WebDriverException
)

from bs4 import BeautifulSoup
from crawler.config import CONFIG


class WebCrawler:

    PAGE_KEYWORDS = [
        "admission", "fee", "fees", "placement",
        "scholarship", "campus", "facility",
        "facilities", "hostel", "library",
        "ranking", "about", "infrastructure",
        "student", "academic"
    ]

    MAX_PAGES = 6

    def __init__(self):
        self.driver = None

    def _initialize_driver(self):
        if self.driver is not None:
            return True

        try:
            options = Options()
            options.add_argument("--headless=new")
            options.add_argument("--no-sandbox")
            options.add_argument("--disable-dev-shm-usage")
            options.add_argument("--disable-gpu")
            options.add_argument("--disable-extensions")
            options.add_argument("--disable-notifications")
            options.add_argument("--ignore-certificate-errors")
            options.add_argument("--window-size=1920,1080")

            options.add_experimental_option(
                "prefs",
                {
                    "profile.managed_default_content_settings.images": 2
                }
            )

            self.driver = webdriver.Chrome(options=options)

            self.driver.set_page_load_timeout(
                CONFIG.get("page_load_timeout", 60)
            )

            print("Chrome WebDriver initialized successfully.")
            return True

        except Exception as error:
            print(f"Chrome initialization failed: {error}")
            self.driver = None
            return False

    def _is_same_domain(self, base_url, candidate_url):
        base_domain = urlparse(base_url).netloc.lower().replace("www.", "")
        candidate_domain = urlparse(candidate_url).netloc.lower().replace("www.", "")

        return (
            candidate_domain == base_domain
            and urlparse(candidate_url).scheme in ("http", "https")
        )

    def _find_relevant_links(self, html, base_url):
        soup = BeautifulSoup(html, "html.parser")
        links = []

        for anchor in soup.find_all("a", href=True):
            href = anchor.get("href", "").strip()
            label = anchor.get_text(" ", strip=True)

            combined = f"{href} {label}".lower()

            if not any(word in combined for word in self.PAGE_KEYWORDS):
                continue

            full_url = urljoin(base_url, href).split("#")[0]

            if not self._is_same_domain(base_url, full_url):
                continue

            if full_url not in links and full_url != base_url:
                links.append(full_url)

        return links

    def crawl_website(self, source):
        source_name = getattr(source, "name", "Unknown")
        original_url = getattr(source, "url", "")

        if not original_url:
            print("Source URL is missing.")
            return None

        crawl_url = original_url

        if "viteee.vit.ac.in" in original_url.lower():
            crawl_url = "https://vit.ac.in/admissions"

        if not self._initialize_driver():
            return None

        for attempt in range(1, 4):
            try:
                print(
                    f"Crawling {source_name}, attempt {attempt}/3"
                )

                try:
                    self.driver.get(crawl_url)
                except TimeoutException:
                    print("Homepage timeout. Reading available content.")

                time.sleep(CONFIG.get("crawler_delay", 5))

                homepage_html = self.driver.page_source

                if not homepage_html:
                    raise ValueError("Website returned empty HTML.")

                page_title = self.driver.title
                pages = [(crawl_url, homepage_html)]

                relevant_links = self._find_relevant_links(
                    homepage_html,
                    crawl_url
                )

                for page_url in relevant_links[:self.MAX_PAGES - 1]:
                    try:
                        print(f"Crawling related page: {page_url}")
                        self.driver.get(page_url)
                        time.sleep(2)

                        page_html = self.driver.page_source

                        if page_html:
                            pages.append((page_url, page_html))

                    except (TimeoutException, WebDriverException) as error:
                        print(f"Related page skipped: {error}")
                        continue

                combined_html = ""

                for page_url, page_html in pages:
                    combined_html += (
                        f"\n<!-- OFFICIAL PAGE: {page_url} -->\n"
                        f"{page_html}\n"
                    )

                print(
                    f"Successfully crawled {source_name}: "
                    f"{len(pages)} pages"
                )

                return {
                    "source_name": source_name,
                    "source_url": original_url,
                    "page_title": page_title,
                    "full_html": combined_html,
                    "crawled_pages": [
                        url for url, _ in pages
                    ],
                    "crawled_at": datetime.now(
                        timezone.utc
                    ).isoformat()
                }

            except Exception as error:
                print(
                    f"Crawling attempt {attempt} failed: {error}"
                )

                if attempt < 3:
                    time.sleep(2)
                else:
                    print(f"Failed to crawl website: {source_name}")
                    return None

        return None

    def close(self):
        if self.driver is not None:
            try:
                self.driver.quit()
                print("Chrome WebDriver closed.")
            except Exception as error:
                print(f"Error closing WebDriver: {error}")
            finally:
                self.driver = None
