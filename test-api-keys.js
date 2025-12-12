// ⚠️ CẢNH BÁO: XÓA FILE NÀY NGAY SAU KHI SỬ DỤNG
// File này chứa API keys nhạy cảm - KHÔNG BAO GIỜ commit lên Git

const apiKeys = [
  "AIzaSyDPUi7yQB6oro3b6IYApHA-6DqNoPzgwCA",
  "AIzaSyDFsRnvlmf42HQqOU_scW1H2sDAMcQDLyM",
  "AIzaSyCy0qlqEB9HgdJMhtFjMVzr-6UnIe-no3U",
  "AIzaSyBP4JXgyFwW9N90RozRXlkhC22CNsSeE5U",
  "AIzaSyCm3nS_Mzcd8SLbpvkloc1e2TSzIIwdCNE",
  "AIzaSyDWuoeERJi-TiNiImtD9kZAVc7r0_d5n8k",
  "AIzaSyAt04nXsWSTvinONdTv-YFc8RncHVZTb70",
  "AIzaSyAOV13nCkv5LJIFhflBADthfDuo-WQLKZA",
  "AIzaSyDfZeJbbZGEGKuPmiaRlNuxQqSL2JRspiU"
];

async function testApiKey(apiKey, index) {
  const keyPreview = apiKey.slice(0, 20) + "...";
  
  try {
    // Test với Gemini API - model: gemini-2.5-flash-lite
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: "Hi"
            }]
          }]
        })
      }
    );

    const data = await response.json();
    
    if (response.ok && data.candidates) {
      console.log(`✅ Key ${index + 1} HOẠT ĐỘNG: ${keyPreview}`);
      return { index: index + 1, key: apiKey, status: 'working' };
    } else {
      console.log(`❌ Key ${index + 1} KHÔNG HOẠT ĐỘNG: ${keyPreview}`);
      console.log(`   Lỗi: ${data.error?.message || 'Unknown error'}`);
      return { index: index + 1, key: apiKey, status: 'failed', error: data.error?.message };
    }
  } catch (error) {
    console.log(`❌ Key ${index + 1} LỖI KẾT NỐI: ${keyPreview}`);
    console.log(`   Lỗi: ${error.message}`);
    return { index: index + 1, key: apiKey, status: 'error', error: error.message };
  }
}

async function testAllKeys() {
  console.log('🔍 Bắt đầu kiểm tra API keys...\n');
  
  const results = [];
  
  for (let i = 0; i < apiKeys.length; i++) {
    const result = await testApiKey(apiKeys[i], i);
    results.push(result);
    
    // Đợi 1 giây giữa các request để tránh rate limit
    if (i < apiKeys.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
  
  console.log('\n' + '='.repeat(50));
  console.log('📊 KẾT QUẢ TỔNG HỢP:');
  console.log('='.repeat(50));
  
  const workingKeys = results.filter(r => r.status === 'working');
  const failedKeys = results.filter(r => r.status === 'failed');
  const errorKeys = results.filter(r => r.status === 'error');
  
  console.log(`\n✅ Keys hoạt động: ${workingKeys.length}`);
  workingKeys.forEach(r => {
    console.log(`   - Key ${r.index}: ${r.key.slice(0, 20)}...`);
  });
  
  console.log(`\n❌ Keys không hoạt động: ${failedKeys.length}`);
  failedKeys.forEach(r => {
    console.log(`   - Key ${r.index}: ${r.error || 'Unknown error'}`);
  });
  
  console.log(`\n⚠️  Keys lỗi kết nối: ${errorKeys.length}`);
  errorKeys.forEach(r => {
    console.log(`   - Key ${r.index}: ${r.error || 'Unknown error'}`);
  });
  
  console.log('\n' + '='.repeat(50));
  console.log('⚠️  NHẮC NHỞ: XÓA FILE test-api-keys.js NGAY BÂY GIỜ!');
  console.log('='.repeat(50));
}

testAllKeys();
