// Script para probar modelos de OpenCode
// Ejecutar con: npx tsx test-models.js

const modelsToTest = [
  // NVIDIA Providers
  "nvidia/deepseek-v4.1-flash-free",
  "nvidia/stepfun-ai/step-5-preview",
  "nvidia/deepseek-ai/deepseek-v4.1-flash",
  "nvidia/z-ai/glm-5.3-flash",
  "nvidia/nvidia/nemotron-3.5-super-vl-120b-a12b",
  "nvidia/z-ai/glm-5.3",
  "nvidia/google/gemma-4-31b-it",
  
  // Google Providers  
  "google/gemini-2.5-pro",
  "google/gemini-3.8-flash",
  "google/gemini-3.6-flash",
  "google/gemini-3-flash-preview",
  "google/gemini-3.5-flash-lite",
  "google/gemini-3.1-flash-lite",
  "google/gemma-4-31b-it",
  "google/gemma-4-26b-a4b-it",
];

const testMessage = "Hola, ¿me podés responder con un saludo corto? Solo necesito confirmar que el modelo responde.";

async function testModel(model) {
  console.log(`\n🧪 Probando: ${model}`);
  console.log("─".repeat(50));
  
  try {
    const response = await fetch("http://localhost:3000/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer test-key"
      },
      body: JSON.stringify({
        model: model,
        messages: [{ role: "user", content: testMessage }],
        max_tokens: 50
      })
    });
    
    if (response.ok) {
      console.log("✅ ✅ ✅ FUNCIONA!");
      const data = await response.json();
      console.log("Respuesta:", data?.choices?.[0]?.message?.content?.substring(0, 100));
    } else {
      const err = await response.text();
      console.log("❌ NO FUNCIONA:", err.substring(0, 200));
    }
  } catch (error) {
    console.log("❌ ERROR:", error.message);
  }
}

async function main() {
  console.log("Iniciando pruebas de modelos...");
  console.log("=".repeat(60));
  
  for (const model of modelsToTest) {
    await testModel(model);
  }
  
  console.log("\n" + "=".repeat(60));
  console.log("Pruebas completadas!");
}

main();