import os
from google import genai
from dotenv import load_dotenv

load_dotenv("crawler/.env")

client = genai.Client(api_key=os.environ["GEMINI_API_KEY"])

def list_models():
    print("Available models:")
    for model in client.models.list():
        print(f"- {model.name}")

if __name__ == "__main__":
    list_models()
