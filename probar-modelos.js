const https = require('https');
const apiKey = process.env.NVIDIA_API_KEY;

const testModels = [
  'stepfun-ai/step-5-preview',
  'z-ai/glm-5.3-flash',
  'google/gemma-4-31b-it',
  'nvidia/nemotron-3.5-super-vl-120b-a12b',
  'z-ai/glm-5.3',
  'deepseek-ai/deepseek-v4.1-flash'
];

let idx = 0;

function testModel(model) {
  console.log(`\nTesting: ${model}`);
  
  const data = JSON.stringify({
    model: model,
    messages: [{ role: 'user', content: 'h' }],
    max_tokens: 5
  });

  const req = https.request({
    hostname: 'integrate.api.nvidia.com',
    path: '/v1/chat/completions',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + apiKey
    }
  }, (res) => {
    let d = '';
    res.on('data', c => d += c);
    res.on('end', () => {
      if (res.statusCode === 200) {
        const j = JSON.parse(d);
        console.log('✅ FUNCIONA:', j.choices[0]?.message?.content?.substring(0, 30));
      } else {
        console.log('❌ Error', res.statusCode, ':', d.substring(0, 100));
      }
      idx++;
      if (idx < testModels.length) {
        setTimeout(() => testModel(testModels[idx]), 200);
      } else {
        console.log('\n--- TEST COMPLETE ---');
      }
    });
  });
  
  req.on('error', (e) => {
    console.log('❌ Error de red:', e.message);
    idx++;
    if (idx < testModels.length) {
      setTimeout(() => testModel(testModels[idx]), 200);
    }
  });
  
  req.write(data);
  req.end();
}

console.log('NVIDIA API Key presente:', apiKey ? 'SI' : 'NO');
console.log('Iniciando pruebas...\n');
testModel(testModels[idx]);