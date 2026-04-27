// Test which Gemini model works with SDK 0.24.1
const fs = require("fs");
const envContent = fs.readFileSync(".env.local", "utf-8");
envContent.split("\n").forEach(line => {
  const [key, ...val] = line.split("=");
  if (key && val.length) process.env[key.trim()] = val.join("=").trim();
});

const apiKey = process.env.GEMINI_API_KEY;
console.log("API Key:", apiKey ? apiKey.substring(0, 10) + "..." : "MISSING");

const { GoogleGenerativeAI } = require("@google/generative-ai");
const genAI = new GoogleGenerativeAI(apiKey);

const models = [
  "gemini-1.5-flash-latest",
  "gemini-1.5-flash",
  "gemini-1.5-pro-latest",
  "gemini-1.5-pro",
  "gemini-pro",
  "gemini-1.0-pro",
  "gemini-2.0-flash",
];

async function testModel(modelName) {
  try {
    const model = genAI.getGenerativeModel({ model: modelName });
    const result = await model.generateContent("Say hello in 3 words");
    const text = result.response?.candidates?.[0]?.content?.parts?.[0]?.text || result.response?.text?.() || "";
    console.log(`✅ ${modelName}: "${text.trim().substring(0, 50)}"`);
    return true;
  } catch (err) {
    console.log(`❌ ${modelName}: ${err.message?.substring(0, 80)}`);
    return false;
  }
}

async function main() {
  console.log("\nTesting models with SDK v0.24.1 (v1beta API)...\n");
  for (const m of models) {
    const ok = await testModel(m);
    if (ok) {
      console.log(`\n🎯 USE THIS: "${m}"\n`);
      break;
    }
  }
}

main();
