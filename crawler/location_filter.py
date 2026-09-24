import re

# Comprehensive list of Indian states, Union Territories, cities, and regions
INDIAN_LOCATIONS = {
    # Country / Nationwide
    "india", "bharat", "in",
    
    # States & Union Territories
    "andhra pradesh", "arunachal pradesh", "assam", "bihar", "chhattisgarh", 
    "goa", "gujarat", "haryana", "himachal pradesh", "jharkhand", "karnataka", 
    "kerala", "madhya pradesh", "maharashtra", "manipur", "meghalaya", "mizoram", 
    "nagaland", "odisha", "orissa", "punjab", "rajasthan", "sikkim", "tamil nadu", 
    "telangana", "tripura", "uttar pradesh", "uttarakhand", "west bengal", 
    "delhi", "delhi ncr", "ncr", "chandigarh", "puducherry", "pondicherry", 
    "jammu and kashmir", "j&k", "ladakh", "andaman and nicobar", "dadra and nagar haveli",
    
    # Tier 1 Metros & Major IT Hubs
    "bangalore", "bengaluru", "mumbai", "new delhi", "gurgaon", "gurugram", 
    "noida", "greater noida", "hyderabad", "pune", "chennai", "kolkata", 
    "ahmedabad", "jaipur", "surat", "lucknow", "indore", "kochi", "cochin", 
    "coimbatore", "nagpur", "vadodara", "bhopal", "visakhapatnam", "vizag", 
    "thiruvananthapuram", "trivandrum", "thane", "navi mumbai", "ghaziabad", "faridabad",

    # Tier 2 & Tier 3 Cities & Regions
    "kanpur", "agra", "varanasi", "allahabad", "prayagraj", "nashik", "aurangabad", 
    "rajkot", "dehradun", "bhubaneswar", "guwahati", "ranchi", "patna", "raipur", 
    "mysore", "mysuru", "mangalore", "mangaluru", "shimla", "srinagar", "jammu", 
    "amritsar", "ludhiana", "jalandhar", "udaipur", "jodhpur", "kota", "tiruchirappalli", 
    "trichy", "madurai", "salem", "kozhikode", "calicut", "thrissur", "hubli", 
    "hubballi", "belgaum", "belagavi", "vijayawada", "guntur", "warangal", 
    "tirupati", "kakinada", "rajahmundry", "nellore", "anantapur", "davangere", 
    "bellary", "ballari", "gulbarga", "kalaburagi", "shimoga", "shivamogga", 
    "tumkur", "tumakuru", "erode", "vellore", "thoothukudi", "dindigul", "thanjavur", 
    "nagercoil", "kannur", "palakkad", "alappuzha", "kollam", "siliguri", "durgapur", 
    "asansol", "howrah", "kolhapur", "solapur", "sangli", "nanded", "amravati", 
    "bareilly", "moradabad", "aligarh", "gorakhpur", "jamshedpur", "dhanbad", 
    "bokaro", "cuttack", "rourkela", "gangtok", "imphal", "shillong", "aizawl", 
    "kohima", "itanagar", "agartala", "dispur", "port blair", "silvassa", "daman", "leh",
    "gwalior", "ajmer", "bathinda", "mandi", "gaya", "katni", "chapra", "gumla",
    "tiruvannamalai", "arcot", "jhalawar", "mandsaur", "kishangarh"
}

# Explicit foreign country, city, and province indicators to reject
FOREIGN_LOCATIONS = {
    # Countries
    "netherlands", "united states", "usa", "us", "united kingdom", "uk", "great britain",
    "germany", "deutschland", "canada", "australia", "france", "singapore", "japan", 
    "china", "united arab emirates", "uae", "dubai", "saudi arabia", "qatar", 
    "kuwait", "ireland", "switzerland", "sweden", "norway", "denmark", "finland", 
    "spain", "italy", "poland", "new zealand", "south africa", "brazil", "mexico", 
    "philippines", "indonesia", "malaysia", "thailand", "vietnam", "turkey", "samsun",

    # Dutch Cities & Provinces
    "amsterdam", "rotterdam", "the hague", "den haag", "utrecht", "eindhoven", "arnhem",
    "nijmegen", "enschede", "haarlem", "leiden", "maastricht", "tilburg", "zwolle",
    "apeldoorn", "breda", "alkmaar", "deventer", "venlo", "gelderland", "north brabant",
    "south holland", "north holland", "oosterhout", "rosmalen", "barneveld", "dordrecht",
    "hillegom", "lelystad", "veenendaal", "heerde", "delft", "horssen", "nieuwegein",
    "schagen", "diemen", "amersfoort", "overijssel", "friesland", "groningen", "drenthe",
    "flevoland", "zeeland", "limburg",

    # Major International Cities
    "london", "berlin", "munich", "frankfurt", "paris", "toronto", "vancouver", 
    "sydney", "melbourne", "new york", "san francisco", "seattle", "austin", 
    "chicago", "boston", "los angeles", "silicon valley", "tokyo", "seoul", 
    "bangkok", "manila", "kuala lumpur", "jakarta", "dublin", "zurich"
}

# Remote keywords
REMOTE_KEYWORDS = {"remote", "work from home", "wfh", "anywhere"}

# Domestic Indian platforms whose listings are guaranteed to be in India unless foreign keyword present
DOMESTIC_SOURCES = {"naukri", "internshala", "unstop", "cutshort", "apna"}

def is_indian_job(job: dict) -> bool:
    """
    Determines if a job listing is located in India or Remote (for India).
    Returns True if valid Indian/Remote job, False if foreign.
    """
    city = (job.get("city") or job.get("location") or "").strip().lower()
    title = (job.get("title") or "").strip().lower()
    description = (job.get("description") or "")[:500].lower()
    combined_text = f"{title} {city} {description}"
    source = (job.get("source") or "").lower()

    # 1. ALWAYS Reject if any explicit foreign location is present
    for foreign in FOREIGN_LOCATIONS:
        pattern = r'\b' + re.escape(foreign) + r'\b'
        if re.search(pattern, city) or re.search(pattern, title):
            # Exception: If explicitly mentions India (e.g. 'Amsterdam or Remote - India')
            if "india" in city or "india" in title:
                return True
            return False

    # 2. Check for domestic Indian platforms (Naukri, Internshala, Apna, Unstop, Cutshort)
    if source in DOMESTIC_SOURCES:
        return True

    # 3. Check for explicit Indian locations in city or title
    for ind in INDIAN_LOCATIONS:
        pattern = r'\b' + re.escape(ind) + r'\b'
        if re.search(pattern, city) or re.search(pattern, title):
            return True

    # 4. Check for remote work
    if any(rem in city for rem in REMOTE_KEYWORDS) or any(rem in title for rem in REMOTE_KEYWORDS):
        return True

    # 5. Check state abbreviations (IN, KA, MH, DL, TS, TN, UP, GJ, HR, PB, MP)
    if re.search(r'\b(in|ka|mh|dl|ts|tn|up|gj|hr|pb|mp|wb|ap|kl|rj)\b', city):
        return True

    # 6. If city has comma "City, Country" and country is not India, reject
    if "," in city:
        parts = [p.strip() for p in city.split(",")]
        last_part = parts[-1].lower()
        if last_part not in INDIAN_LOCATIONS and last_part not in REMOTE_KEYWORDS and last_part != "india":
            return False

    # Default for unknown global scraped sources (LinkedIn, Ashby, Greenhouse, Lever, JSearch):
    # If it contains "India" anywhere in title, city, or description, keep; otherwise reject.
    if "india" in combined_text:
        return True

    return False
